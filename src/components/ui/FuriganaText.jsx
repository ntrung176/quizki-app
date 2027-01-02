import React, { useState, useEffect } from 'react';
import { generateFuriganaText, getCachedFuriganaSync } from '../../utils/furiganaHelper';
import {
    KANJI_CHAR_REGEX,
    parseFuriganaText,
    stripOnlyFuriganaBrackets,
} from '../../utils/furiganaParser';

export { parseFuriganaText, stripOnlyFuriganaBrackets };

const getInitialProcessedText = (txt, reading) => {
    if (!txt) return '';
    const trimmed = String(txt).trim();
    if (reading && String(reading).trim()) {
        const rawWord = trimmed.split('（')[0].split('(')[0].split('[')[0].trim();
        const hasKanji = /[\u4E00-\u9FAF\u3400-\u4DBF]/.test(rawWord);
        if (hasKanji) {
            return `${rawWord}（${String(reading).trim()}）`;
        }
        return rawWord;
    }
    return trimmed;
};

/**
 * FuriganaText - Renders Japanese text with ruby (furigana) annotations
 *
 * @param {string} text - Japanese text (with or without brackets)
 * @param {string} className - Optional CSS class for the container
 */
const FuriganaText = ({ text, knownReading = '', className = '', forceHide = false, showReadingOnly = false, compact = false, nowrap = false }) => {
    const trimmedInput = text ? String(text).trim() : '';
    const inputKey = `${trimmedInput}||${knownReading || ''}`;
    const syncInitialText = getInitialProcessedText(trimmedInput, knownReading);
    const cachedAsyncText = (!knownReading && trimmedInput) ? getCachedFuriganaSync(trimmedInput) : null;
    const [asyncResolved, setAsyncResolved] = useState(null);
    const [furiganaColor, setFuriganaColor] = useState(() => {
        try {
            const saved = localStorage.getItem('quizki-settings');
            if (saved) {
                const parsed = JSON.parse(saved);
                return parsed.furiganaColor || '#2563eb';
            }
        } catch (_) {}
        return '#2563eb';
    });
    const [furiganaFontSize, setFuriganaFontSize] = useState(() => {
        try {
            const saved = localStorage.getItem('quizki-settings');
            if (saved) {
                const parsed = JSON.parse(saved);
                return parsed.furiganaFontSize || '0.6em';
            }
        } catch (_) {}
        return '0.6em';
    });

    const furiganaEnabled = !forceHide;

    useEffect(() => {
        const loadSettings = () => {
            try {
                const savedObj = localStorage.getItem('quizki-settings');
                if (savedObj) {
                    const parsed = JSON.parse(savedObj);
                    if (parsed.furiganaColor) {
                        setFuriganaColor(parsed.furiganaColor);
                    }
                    if (parsed.furiganaFontSize) {
                        setFuriganaFontSize(parsed.furiganaFontSize);
                    }
                }
            } catch (e) { }
        };

        const handleSettingsChange = () => loadSettings();
        window.addEventListener('quizki-settings-changed', handleSettingsChange);
        return () => window.removeEventListener('quizki-settings-changed', handleSettingsChange);
    }, []);

    useEffect(() => {
        if (!trimmedInput || (knownReading && String(knownReading).trim()) || cachedAsyncText) {
            return undefined;
        }

        const hasKanji = KANJI_CHAR_REGEX.test(trimmedInput);
        // Only treat as pre-annotated furigana if at least one genuine ruby pair exists (not merely optional particles like 際(に))
        const hasRealFurigana = parseFuriganaText(trimmedInput).some(p => p.type === 'ruby');
        const needsFuriganaGeneration = (furiganaEnabled || showReadingOnly) && hasKanji && !hasRealFurigana;

        if (!needsFuriganaGeneration) {
            return undefined;
        }

        let isMounted = true;
        generateFuriganaText(trimmedInput, '').then((res) => {
            if (isMounted && res) {
                setAsyncResolved({ key: inputKey, value: res });
            }
        }).catch(() => {});
        return () => { isMounted = false; };
    }, [trimmedInput, knownReading, cachedAsyncText, inputKey, furiganaEnabled, showReadingOnly]);

    const isFromKnownReading = Boolean(knownReading && String(knownReading).trim());
    const kuroResult = !isFromKnownReading
        ? (cachedAsyncText || (asyncResolved?.key === inputKey ? asyncResolved.value : null))
        : null;
    const isFromKuroshiro = Boolean(kuroResult && kuroResult !== trimmedInput);
    const processedText = isFromKnownReading
        ? syncInitialText
        : (kuroResult || syncInitialText);

    if (!processedText) return null;

    const parts = parseFuriganaText(processedText, {
        strictKanjiOnly: isFromKuroshiro,
        isKnownReading: isFromKnownReading,
    });
    const isNowrap = nowrap || (typeof className === 'string' && className.includes('whitespace-nowrap'));
    const wrapClass = isNowrap ? 'whitespace-nowrap' : 'break-words whitespace-normal overflow-wrap-anywhere';
    const containerWrapClass = isNowrap ? 'inline-block whitespace-nowrap align-baseline' : 'inline break-words whitespace-normal overflow-wrap-anywhere';

    if (parts.length === 0 || (parts.length === 1 && parts[0].type === 'text')) {
        const plainText = parts.length === 1 ? parts[0].content : processedText;
        return <span className={`${isNowrap ? 'whitespace-nowrap' : 'break-words whitespace-normal overflow-wrap-anywhere'} ${className}`}>{plainText}</span>;
    }

    return (
        <span className={`${containerWrapClass} ${className}`}>
            {parts.map((part, idx) => {
                if (part.type === 'ruby') {
                    if (showReadingOnly) {
                        return <span key={idx} className={`${wrapClass} align-baseline`}>{part.reading}</span>;
                    }
                    if (!furiganaEnabled) {
                        return <span key={idx} className={`${wrapClass} align-baseline`}>{part.kanji}</span>;
                    }
                    return (
                        <ruby
                            key={idx}
                            style={{
                                rubyPosition: 'over',
                                lineHeight: compact ? '1.15' : '2.4',
                                overflowWrap: isNowrap ? 'normal' : 'anywhere',
                                wordBreak: isNowrap ? 'keep-all' : 'break-word',
                                whiteSpace: isNowrap ? 'nowrap' : 'normal',
                                verticalAlign: 'baseline'
                            }}
                        >
                            {part.kanji}
                            <rp>(</rp>
                            <rt
                                style={{
                                    fontSize: compact ? '0.55em' : furiganaFontSize,
                                    paddingBottom: compact ? '0px' : '3px',
                                    letterSpacing: 'normal',
                                    color: furiganaColor,
                                    whiteSpace: 'nowrap',
                                    lineHeight: '1',
                                    overflowWrap: 'normal',
                                    wordBreak: 'keep-all'
                                }}
                            >
                                {part.reading}
                            </rt>
                            <rp>)</rp>
                        </ruby>
                    );
                }
                return (
                    <span
                        key={idx}
                        className={`${wrapClass} align-baseline`}
                        style={{ verticalAlign: 'baseline' }}
                    >
                        {part.content}
                    </span>
                );
            })}
        </span>
    );
};

export default FuriganaText;
