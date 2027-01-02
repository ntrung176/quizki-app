import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import FuriganaText from './FuriganaText';
import { fetchJotobaWordData, accentNumberToPitchParts } from '../../utils/pitchAccent';
import { getPosLabel, getPosShortLabel } from '../../config/constants';
import { isLeechCard } from '../../utils/srs';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { formatIPA, isEnglishCard as checkIsEnglishCard } from '../../utils/englishVocab';
import InlineMnemonicEditor from './InlineMnemonicEditor';
import { Volume2, X, Lightbulb } from 'lucide-react';
import {
    speakJapanese,
    speakExampleSentence,
    ENGLISH_ACCENTS,
    getEnglishAccent,
    setEnglishAccent,
    speakEnglishWithAccent
} from '../../utils/audio';
import {
    splitExampleLines,
    getJapaneseExampleSegments,
    getVietnameseExampleSegments,
} from '../../utils/vocabHighlightHelper';

const parseWordAndReading = (text) => {
    if (!text) return { word: '', reading: '' };
    const match = text.match(/^([^\s（([）)\]]+)[（([]([\u3040-\u309F\u30A0-\u30FF\s]+)[）)\]]$/);
    if (match) {
        return {
            word: match[1].trim(),
            reading: match[2].trim(),
        };
    }
    const word = text.replace(/\s*[（(][^）)]*[）)]/g, '').trim();
    const parenMatch = text.match(/[（(]([^）)]+)[）)]/);
    const reading = parenMatch ? parenMatch[1].trim() : '';
    return { word, reading };
};

const getCardTypography = (card, settings, hasFrontExamples) => {
    if (!card) return {};
    const isSwap = Boolean(settings?.swapSides);
    const frontText = isSwap ? (card.back || '') : (card.front || '');
    const frontLen = frontText.length;

    let frontWordSize = hasFrontExamples
        ? 'text-4xl sm:text-5xl md:text-[54px] font-black leading-tight'
        : 'text-5xl sm:text-6xl font-black leading-tight';

    if (isSwap) {
        if (frontLen > 100) frontWordSize = 'text-base sm:text-lg font-bold leading-snug';
        else if (frontLen > 55) frontWordSize = 'text-lg sm:text-xl font-bold leading-snug';
        else if (frontLen > 28) frontWordSize = 'text-xl sm:text-2xl font-extrabold leading-snug';
        else if (frontLen > 14) frontWordSize = 'text-2xl sm:text-3xl font-extrabold leading-snug';
        else frontWordSize = 'text-3xl sm:text-4xl font-black leading-snug';
    } else {
        if (frontLen > 28) frontWordSize = 'text-xl sm:text-2xl font-bold leading-snug';
        else if (frontLen > 16) frontWordSize = 'text-2xl sm:text-3xl font-extrabold leading-snug';
        else if (frontLen > 9) frontWordSize = 'text-3xl sm:text-4xl font-black leading-snug';
        else if (frontLen > 5) frontWordSize = 'text-4xl sm:text-5xl font-black leading-tight';
    }

    const meaningLen = (card.back || '').length;
    let meaningSize = 'text-2xl sm:text-3xl font-black leading-snug';
    if (meaningLen > 100) meaningSize = 'text-base sm:text-lg font-bold leading-snug';
    else if (meaningLen > 55) meaningSize = 'text-lg sm:text-xl font-extrabold leading-snug';
    else if (meaningLen > 28) meaningSize = 'text-xl sm:text-2xl font-extrabold leading-snug';

    const readingLen = (card.reading || '').length;
    let readingSize = 'text-xl sm:text-2xl md:text-3xl font-extrabold leading-snug';
    if (readingLen > 14) readingSize = 'text-base sm:text-lg font-bold leading-snug';
    else if (readingLen > 8) readingSize = 'text-lg sm:text-xl font-extrabold leading-snug';

    return { frontWordSize, meaningSize, readingSize };
};

const Flashcard = ({
    card,
    cardSettings,
    isFlipped,
    onFlip,
    onSaveCardAudio,
    onEditMnemonic,
    onSaveMnemonic,
    onGeminiAssist,
    variant = 'default', // 'default' | 'emerald' | 'review'
    transitionEnabled = true,
    showFlipHint = false,
    hasCheckedTyping = undefined,
    mobileTyping = false,
}) => {
    const { isEnglishMode } = useTargetLanguage();
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [enAccent, setEnAccentState] = useState(() => getEnglishAccent());
    const [pitchData, setPitchData] = useState(null);
    const [isEditingMnemonic, setIsEditingMnemonic] = useState(false);
    const [showMnemonicView, setShowMnemonicView] = useState(false);
    const [showImageZoom, setShowImageZoom] = useState(false);
    const [localMnemonicOverride, setLocalMnemonicOverride] = useState(null);
    const backTextColRef = useRef(null);
    const [backTextHeight, setBackTextHeight] = useState(0);

    const isEnglishCard = card ? checkIsEnglishCard(card, isEnglishMode) : false;
    const hasCardImage = Boolean(card?.imageUrl || card?.imageBase64);

    // Resolve primary & secondary meaning for English cards across VI / EN / JA explanation settings
    const primaryEnglishMeaning = (() => {
        if (!card) return '';
        if (!isEnglishCard) return card.back || '';
        if (isEnglishExplanation && card.definitionEn) return card.definitionEn;
        if (isJapaneseExplanation && card.meaningJa) return card.meaningJa;
        return card.back || card.definitionEn || '';
    })();
    const secondaryEnglishHint = (() => {
        if (!card || !isEnglishCard) return '';
        if (isEnglishExplanation && card.definitionEn && card.back && card.back !== card.definitionEn) {
            return card.back;
        }
        if (isJapaneseExplanation && card.meaningJa && card.back && card.back !== card.meaningJa) {
            return card.back;
        }
        return '';
    })();

    const handleCycleEnglishAccent = (e) => {
        e.stopPropagation();
        const ids = ENGLISH_ACCENTS.map(a => a.id);
        const curIdx = ids.indexOf(enAccent);
        const nextId = ids[(curIdx + 1) % ids.length];
        setEnglishAccent(nextId);
        setEnAccentState(nextId);
        if (card?.front) {
            speakEnglishWithAccent(card.front, nextId);
        }
    };

    useEffect(() => {
        if (!hasCardImage || !backTextColRef.current) {
            setBackTextHeight(0);
            return undefined;
        }
        const el = backTextColRef.current;
        const measure = () => {
            const h = Math.round(el.getBoundingClientRect().height);
            if (h > 0) setBackTextHeight(h);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [hasCardImage, card?.id, card?.back, card?.reading, card?.sinoVietnamese, card?.synonym, isFlipped, mobileTyping]);

    useEffect(() => {
        setIsEditingMnemonic(false);
        setShowMnemonicView(false);
        setLocalMnemonicOverride(null);
    }, [card]);

    useEffect(() => {
        if (!card) return;

        const frontText = card.frontWithFurigana || card.front || '';
        const { reading } = parseWordAndReading(frontText);
        const hasLocalReading = card.reading || reading;
        const hasLocalPitch = card.pitch || (card.accent !== undefined && card.accent !== '' && card.accent !== null);

        if (hasLocalReading && hasLocalPitch) {
            setPitchData(null);
            return;
        }

        const cleanWord = frontText.split('（')[0].split('(')[0].replace(/\s*[（(][^）)]*[）)]/g, '').trim();
        if (isEnglishCard || !cleanWord) {
            setPitchData(null);
            return;
        }

        let isMounted = true;
        const fetchTimer = setTimeout(() => {
            const fetchPitch = async () => {
                try {
                    const data = await fetchJotobaWordData(cleanWord);
                    if (isMounted) setPitchData(data);
                } catch (e) {
                    console.warn('Error fetching pitch in Flashcard:', e);
                    if (isMounted) setPitchData(null);
                }
            };
            fetchPitch();
        }, 250);

        return () => {
            isMounted = false;
            clearTimeout(fetchTimer);
        };
    }, [card, isEnglishCard]);

    if (!card) return null;

    const isGradientVariant = variant === 'review' || variant === 'emerald';
    const isSwap = Boolean(cardSettings?.swapSides);
    const isTypingMode = (cardSettings?.reviewType === 'typing' || cardSettings?.reviewType === 'multiple_choice') && hasCheckedTyping !== undefined;
    const isTypingBlocked = isTypingMode && hasCheckedTyping === false;

    // Front example lines (Japanese / English) — ON by default unless explicitly false or swapSides
    const frontExampleLines = (!isSwap && cardSettings?.front?.example !== false)
        ? splitExampleLines(card.example)
        : [];
    const hasFrontExamples = frontExampleLines.length > 0;

    // Back example lines — STRICTLY Vietnamese translation only (Japanese examples removed on back)
    const backMeaningLines = (cardSettings?.back?.example !== false && cardSettings?.back?.exampleMeaning !== false)
        ? splitExampleLines(card.exampleMeaning)
        : [];
    const hasBackMeanings = backMeaningLines.length > 0;

    // Image is mandatory on back whenever the card has one
    const hasImage = Boolean(card?.imageUrl || card?.imageBase64);
    const posLang = isEnglishCard ? 'en' : 'ja';
    const shortPosText = card?.pos ? getPosShortLabel(card.pos, posLang) : '';
    const fullPosText = card?.pos ? getPosLabel(card.pos, posLang) : '';
    const isLeech = isLeechCard(card) || Boolean(card?.isLeech) || (card?.srsLapseCount >= 3) || (card?.lapseCount >= 3);
    const mnemonicText = localMnemonicOverride !== null
        ? localMnemonicOverride
        : (card?.userMnemonic || card?.customMnemonic || card?.mnemonic || '');
    const hasMnemonic = Boolean(mnemonicText);

    const typo = getCardTypography(card, cardSettings, hasFrontExamples);

    const handlePlayWordAudio = (e) => {
        e.stopPropagation();
        speakJapanese(
            card,
            null,
            onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null
        );
    };

    const cefrBadgeText = isEnglishCard
        ? (card?.cefr || (/^(A1|A2|B1|B2|C1|C2)$/i.test(String(card?.level || '').trim()) ? String(card.level).trim().toUpperCase() : ''))
        : '';

    const renderTopCenterPosBadge = () => {
        if (!shortPosText && !cefrBadgeText) return null;
        return (
            <div className="inline-flex items-center justify-center gap-1.5 max-w-[190px] sm:max-w-[260px]">
                {cefrBadgeText && (
                    <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-black tracking-wide select-none ${isGradientVariant
                            ? 'bg-white/25 text-white border border-white/30'
                            : 'bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                            }`}
                    >
                        {cefrBadgeText}
                    </span>
                )}
                {shortPosText && (
                    <span
                        title={fullPosText}
                        className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-black tracking-wide truncate select-none ${isGradientVariant
                            ? 'bg-white/20 text-white border border-white/25'
                            : 'bg-slate-100/95 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-2xs'
                            }`}
                    >
                        {shortPosText}
                    </span>
                )}
            </div>
        );
    };

    const renderSpeakerButton = () => {
        if (cardSettings?.audioEnabled === false) return null;
        const activeEnAccent = ENGLISH_ACCENTS.find(a => a.id === enAccent) || ENGLISH_ACCENTS[0];
        return (
            <div className="inline-flex items-center gap-1.5 shrink-0">
                <button
                    type="button"
                    onClick={handlePlayWordAudio}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer shadow-2xs ${isGradientVariant
                        ? 'bg-white/20 hover:bg-white/30 text-white border border-white/25'
                        : 'bg-sky-100/90 hover:bg-sky-200/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 text-sky-500 dark:text-sky-400 border border-sky-200/60 dark:border-sky-500/30'
                        }`}
                    title="Phát âm từ vựng"
                    aria-label="Phát âm từ vựng"
                >
                    <Volume2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                </button>
                {isEnglishCard && (
                    <button
                        type="button"
                        onClick={handleCycleEnglishAccent}
                        onTouchStart={(e) => e.stopPropagation()}
                        onTouchEnd={(e) => e.stopPropagation()}
                        title={`Đổi giọng phát âm Anh/Mỹ/Úc/Canada (đang dùng: ${activeEnAccent.label})`}
                        className={`px-2 py-1 rounded-full text-[10px] font-black tracking-wide transition-all active:scale-95 cursor-pointer ${isGradientVariant
                            ? 'bg-white/20 hover:bg-white/30 text-white border border-white/25'
                            : 'bg-slate-100 hover:bg-sky-100 dark:bg-slate-900/90 dark:hover:bg-sky-950/60 text-slate-600 dark:text-sky-300 border border-slate-200/80 dark:border-slate-700'
                            }`}
                    >
                        {activeEnAccent.short}
                    </button>
                )}
            </div>
        );
    };

    const renderCardHeaderBar = (side) => {
        const speakerEl = renderSpeakerButton();
        const posEl = renderTopCenterPosBadge();
        const rightEl = side === 'back' ? (
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    if (hasMnemonic) setShowMnemonicView(true);
                    else setIsEditingMnemonic(true);
                }}
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl shrink-0 transition-all cursor-pointer active:scale-95 shadow-xs ${hasMnemonic
                    ? (isGradientVariant
                        ? 'bg-amber-400 text-amber-950 font-bold border border-amber-300'
                        : 'bg-amber-500 hover:bg-amber-600 text-white font-bold')
                    : isLeech
                        ? (isGradientVariant
                            ? 'bg-amber-400/25 text-amber-100 border border-amber-300/40 animate-pulse font-semibold'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 animate-pulse font-semibold')
                        : (isGradientVariant
                            ? 'bg-white/15 hover:bg-white/25 text-white/90 border border-white/20 font-medium'
                            : 'bg-slate-100/90 hover:bg-amber-50 dark:bg-slate-900/80 dark:hover:bg-amber-950/40 text-slate-600 hover:text-amber-700 dark:text-slate-300 dark:hover:text-amber-300 border border-slate-200/80 dark:border-slate-700 font-medium')
                    }`}
                title={hasMnemonic ? `Mẹo nhớ: ${mnemonicText}` : 'Thêm mẹo nhớ cá nhân'}
            >
                <Lightbulb className={`w-3.5 h-3.5 ${hasMnemonic && !isGradientVariant ? 'text-white' : 'text-amber-500 dark:text-amber-400'} shrink-0`} />
                <span className="text-[11px] sm:text-xs whitespace-nowrap">{hasMnemonic ? 'Mẹo nhớ' : '+ Mẹo'}</span>
            </button>
        ) : (
            isLeech ? (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/90 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10.5px] font-bold shadow-xs whitespace-nowrap">
                    <span>🩸 Khó ({card.lapseCount || card.srsLapseCount || 3})</span>
                </div>
            ) : null
        );

        if (!speakerEl && !posEl && !rightEl) return null;

        return (
            <div className="w-full shrink-0 px-3.5 sm:px-4 pt-3 sm:pt-3.5 pb-1 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 z-20">
                <div className="justify-self-start flex items-center min-w-0">
                    {speakerEl}
                </div>
                <div className="justify-self-center flex items-center justify-center min-w-0">
                    {posEl}
                </div>
                <div className="justify-self-end flex items-center min-w-0">
                    {rightEl}
                </div>
            </div>
        );
    };

    const renderHighlightedJapanese = (sentence) => {
        const segments = getJapaneseExampleSegments(sentence, card);
        const showExampleFuri = Boolean(cardSettings?.front?.exampleFurigana || cardSettings?.front?.furigana);
        const highlightClass = isGradientVariant
            ? 'text-amber-200 font-black'
            : 'text-orange-500 dark:text-amber-400 font-black';

        return segments.map((seg, sIdx) => {
            // Never reveal furigana on the tested target vocabulary word inside example sentences
            const hideSegmentFuri = !showExampleFuri || Boolean(seg.highlighted);
            const content = isEnglishCard
                ? seg.text
                : <FuriganaText text={seg.text} forceHide={hideSegmentFuri} />;

            if (seg.highlighted) {
                return (
                    <span key={sIdx} className={highlightClass}>
                        {content}
                    </span>
                );
            }
            return <React.Fragment key={sIdx}>{content}</React.Fragment>;
        });
    };

    const renderHighlightedVietnamese = (translation) => {
        const segments = getVietnameseExampleSegments(translation, card);
        const highlightClass = isGradientVariant
            ? 'text-amber-200 font-black underline decoration-amber-200/50 underline-offset-2'
            : 'text-orange-600 dark:text-amber-400 font-extrabold';

        return segments.map((seg, sIdx) => (
            seg.highlighted
                ? <span key={sIdx} className={highlightClass}>{seg.text}</span>
                : <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
        ));
    };

    const renderReadingWithPitchAccent = (readingColorClass) => {
        const text = card.frontWithFurigana || card.front || '';
        const { word, reading } = parseWordAndReading(text);
        const jotobaReading = pitchData?.reading || null;
        const finalReading = (card.reading && String(card.reading).trim()) || reading || jotobaReading || word;

        const cardPitchParts = card.pitch || (card.accent !== undefined && card.accent !== null && card.accent !== '' ? accentNumberToPitchParts(finalReading, card.accent) : null);
        const pitchParts = cardPitchParts || pitchData?.pitch || null;

        if (!finalReading) {
            return <FuriganaText text={text} showReadingOnly={true} className="break-words whitespace-normal text-center" />;
        }

        const showPitchAccent = cardSettings?.back?.pitchAccent !== false;
        const showPitchLines = showPitchAccent && pitchParts && pitchParts.length > 0;

        if (!showPitchLines) {
            return (
                <span className={`font-japanese ${readingColorClass} break-words whitespace-normal`}>
                    {finalReading}
                </span>
            );
        }

        const readingChars = [...finalReading];
        const charPitchMap = [];
        for (const pp of pitchParts) {
            for (const c of [...pp.part]) {
                charPitchMap.push({ char: c, high: pp.high });
            }
        }

        const lineColor = '#ef4444';
        return (
            <span className="font-japanese inline-flex items-end gap-0 flex-wrap justify-center break-words max-w-full">
                {readingChars.map((char, ci) => {
                    const pm = charPitchMap[ci];
                    const isHigh = pm ? pm.high : false;
                    const nextHigh = ci + 1 < charPitchMap.length ? charPitchMap[ci + 1]?.high : isHigh;
                    const showTransition = ci + 1 < charPitchMap.length && isHigh !== nextHigh;

                    return (
                        <span key={ci} className="relative inline-block">
                            <span
                                className="block animate-fade-in"
                                style={{
                                    borderTop: `2px solid ${isHigh ? lineColor : 'transparent'}`,
                                    borderBottom: `2px solid ${!isHigh ? lineColor : 'transparent'}`,
                                    paddingLeft: '1.5px',
                                    paddingRight: '1.5px',
                                    lineHeight: '1.15',
                                }}
                            >
                                <span className={readingColorClass}>{char}</span>
                            </span>
                            {showTransition && (
                                <span
                                    className="absolute -right-[1px] top-0 bottom-0 w-[2px]"
                                    style={{ backgroundColor: lineColor }}
                                />
                            )}
                        </span>
                    );
                })}
            </span>
        );
    };

    const renderFrontContent = () => {
        const wordColorClass = isGradientVariant ? 'text-white' : 'text-slate-900 dark:text-white';
        const hanvietColorClass = isGradientVariant ? 'text-amber-200' : 'text-slate-600 dark:text-slate-400';

        // Swapped mode: Vietnamese meaning prompt on front
        if (isSwap) {
            return (
                <div className={`flex-1 min-h-0 flex flex-col items-center text-center w-full px-5 sm:px-7 ${mobileTyping ? 'py-2' : 'pt-2 pb-5'} overflow-y-auto no-scrollbar`}>
                    <div className="my-auto w-full flex flex-col items-center space-y-2">
                        <div className={`${mobileTyping ? 'text-xl sm:text-3xl font-extrabold leading-snug' : typo.frontWordSize} ${wordColorClass} select-none break-words max-w-full w-full text-center`}>
                            {isEnglishCard ? primaryEnglishMeaning : card.back}
                        </div>
                        {isEnglishCard && formatIPA(card.ipa, card.front) && (cardSettings?.front?.ipa !== false) && (
                            <span className="text-sm font-mono font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-0.5 rounded-full border border-sky-200/60 dark:border-sky-800/60">
                                {formatIPA(card.ipa, card.front)}
                            </span>
                        )}
                        {!isEnglishCard && cardSettings?.front?.hanviet && card.sinoVietnamese && (
                            <p className={`${hanvietColorClass} text-sm font-bold break-words`}>
                                <span className="opacity-70 font-normal">Hán Việt: </span>
                                {card.sinoVietnamese}
                            </p>
                        )}
                    </div>
                </div>
            );
        }

        // Standard mode: Dungmori square style — centered big vocab (always mandatory) + bottom-left Ví dụ
        const mobileWordSizeClass = hasFrontExamples && (card.front || '').length > 10
            ? 'text-2xl sm:text-4xl font-black leading-tight'
            : 'text-3xl sm:text-4xl font-black leading-tight';

        return (
            <div className="flex flex-col flex-1 w-full min-h-0">
                {/* Upper / Center Vocab Stage */}
                <div className={`flex-1 ${mobileTyping && hasFrontExamples ? 'min-h-[68px]' : 'min-h-0'} flex flex-col items-center text-center ${mobileTyping ? 'px-4' : 'px-5 sm:px-8'} ${mobileTyping ? (hasFrontExamples ? 'py-1' : 'py-1.5') : hasFrontExamples ? 'py-2' : 'pt-2 pb-5'} overflow-y-auto no-scrollbar`}>
                    <div className={`my-auto w-full flex flex-col items-center ${mobileTyping && hasFrontExamples ? 'space-y-1' : 'space-y-2'}`}>
                        <div className={`${mobileTyping ? mobileWordSizeClass : typo.frontWordSize} ${wordColorClass} select-none break-words max-w-full w-full text-center flex flex-col items-center justify-center gap-2`}>
                            {isEnglishCard ? (
                                <>
                                    <span>{card.front}</span>
                                    {formatIPA(card.ipa, card.front) && (cardSettings?.front?.ipa !== false) && (
                                        <span className="text-sm sm:text-base font-mono font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-0.5 rounded-full border border-sky-200/60 dark:border-sky-800/60">
                                            {formatIPA(card.ipa, card.front)}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <FuriganaText
                                    text={card.frontWithFurigana || card.front}
                                    knownReading={card.reading}
                                    forceHide={!cardSettings?.front?.furigana}
                                    className="font-japanese break-words whitespace-normal text-center"
                                />
                            )}
                        </div>

                        {!isEnglishCard && cardSettings?.front?.hanviet && card.sinoVietnamese && (
                            <p className={`${hanvietColorClass} text-sm font-bold break-words`}>
                                <span className="opacity-70 font-normal">Hán Việt: </span>
                                {card.sinoVietnamese}
                            </p>
                        )}
                    </div>
                </div>

                {/* Bottom Ví dụ Section (Dungmori-inspired: green pill badge + audio + numbered sentences + highlighted vocab) */}
                {hasFrontExamples && (
                    <div className={`w-full shrink-0 text-left ${mobileTyping ? 'px-3.5 pb-3 max-h-[58%] flex flex-col min-h-0' : 'px-4 sm:px-6 pb-4 sm:pb-5'}`}>
                        <div className={mobileTyping ? 'mb-1.5 shrink-0' : 'mb-2'}>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold tracking-wide ${isGradientVariant
                                ? 'bg-white/20 text-white'
                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                }`}>
                                Ví dụ
                            </span>
                        </div>

                        <div
                            className={`${mobileTyping
                                ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y custom-scrollbar space-y-1.5 pr-1'
                                : 'max-h-[155px] sm:max-h-[195px] overflow-y-auto custom-scrollbar space-y-2 pr-1'
                                }`}
                            onTouchStart={(e) => e.stopPropagation()}
                            onTouchMove={(e) => e.stopPropagation()}
                            onTouchEnd={(e) => e.stopPropagation()}
                        >
                            {frontExampleLines.map((ex, idx) => (
                                <div key={idx} className={`flex items-baseline ${mobileTyping ? 'gap-1.5' : 'gap-2 sm:gap-2.5'}`}>
                                    <span className={`relative inline-block shrink-0 leading-none select-none ${mobileTyping ? 'w-6 text-[13.5px]' : 'w-7 text-[15px] sm:text-[17px]'}`}>
                                        &#8203;
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                speakExampleSentence(ex);
                                            }}
                                            onTouchStart={(e) => e.stopPropagation()}
                                            onTouchEnd={(e) => e.stopPropagation()}
                                            className={`absolute left-0 top-1/2 -translate-y-1/2 ${mobileTyping ? 'w-6 h-6' : 'w-7 h-7'} rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${isGradientVariant
                                                ? 'bg-white/20 hover:bg-white/30 text-white'
                                                : 'bg-sky-100/80 hover:bg-sky-200 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 text-sky-500 dark:text-sky-400'
                                                }`}
                                            title="Nghe câu ví dụ"
                                            aria-label="Phát âm câu ví dụ"
                                        >
                                            <Volume2 className={`${mobileTyping ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0`} />
                                        </button>
                                    </span>
                                    <span className={`${mobileTyping ? 'text-[13.5px] leading-snug' : 'text-[15px] sm:text-[17px] leading-relaxed'} font-bold shrink-0 font-mono tabular-nums ${isGradientVariant ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                                        }`}>
                                        {idx + 1}.
                                    </span>
                                    <div className={`${mobileTyping ? 'text-[13.5px] leading-snug' : 'text-[15px] sm:text-[17px] leading-relaxed'} font-medium break-words flex-1 min-w-0 ${isEnglishCard ? 'font-sans' : 'font-japanese'} ${isGradientVariant ? 'text-white' : 'text-slate-700 dark:text-slate-100'
                                        }`}>
                                        {renderHighlightedJapanese(ex)}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {!mobileTyping && (
                            <div className={`mt-3 border-t ${isGradientVariant ? 'border-white/20' : 'border-slate-100 dark:border-slate-700/80'}`} />
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderBackContent = () => {
        const wordColorClass = isGradientVariant ? 'text-white' : 'text-slate-900 dark:text-white';
        const readingColorClass = isGradientVariant ? 'text-white' : 'text-slate-800 dark:text-slate-100';
        const meaningColorClass = isGradientVariant ? 'text-white' : 'text-emerald-700 dark:text-emerald-400';

        const showReading = Boolean(cardSettings?.back?.reading);
        const showMeaning = !isSwap; // Meaning is always mandatory on the answer face
        const showHanviet = Boolean(cardSettings?.back?.hanviet);
        const showSynonym = Boolean(cardSettings?.back?.synonym);
        const showSynonymFurigana = cardSettings?.back?.synonymFurigana !== false;

        // Scale natural-ratio image smoothly based on the adjacent text content height
        const dynamicImgMaxHeight = mobileTyping
            ? Math.min(108, Math.max(78, Math.round((backTextHeight || 86) * 1.02)))
            : hasBackMeanings
                ? Math.min(176, Math.max(96, Math.round((backTextHeight || 108) * 1.08)))
                : Math.min(248, Math.max(138, Math.round((backTextHeight || 140) * 1.25)));

        const textAlignClass = hasImage ? 'items-start text-left' : 'items-center text-center';
        const flexJustifyClass = hasImage ? 'justify-start' : 'justify-center';

        return (
            <div className="flex flex-col flex-1 w-full min-h-0">
                {/* Upper / Center Answer Stage (safe my-auto centering — never clips top when overflowing) */}
                <div className={`flex-1 min-h-0 flex flex-col px-4 sm:px-7 ${hasBackMeanings ? 'pt-1.5 sm:pt-2 pb-2' : 'pt-2 pb-5'} overflow-y-auto no-scrollbar`}>
                    <div className={`my-auto w-full ${hasImage
                        ? 'flex flex-row items-center justify-between gap-3 sm:gap-5'
                        : 'flex flex-col items-center justify-center'
                        }`}>
                        {/* Text Content Column (Centered when no image; Left-aligned beside image when image exists) */}
                        <div
                            ref={backTextColRef}
                            className={`flex flex-col ${textAlignClass} justify-center space-y-1 sm:space-y-1.5 ${hasImage ? 'flex-1 min-w-0' : 'w-full'
                                }`}
                        >
                            {/* Target Word on Back (if swapSides or back.word enabled) */}
                            {(isSwap || cardSettings?.back?.word) && (
                                <div className={`${typo.readingSize} font-black ${wordColorClass} select-none break-words max-w-full`}>
                                    {isEnglishCard ? (
                                        <span>{card.front}</span>
                                    ) : (
                                        <FuriganaText
                                            text={card.frontWithFurigana || card.front}
                                            knownReading={card.reading}
                                            forceHide={cardSettings?.back?.furigana === false}
                                            className={`font-japanese break-words whitespace-normal ${hasImage ? 'text-left' : 'text-center'}`}
                                        />
                                    )}
                                </div>
                            )}

                            {/* Reading / IPA (POS badge moved cleanly to top-center of card!) */}
                            {isEnglishCard ? (
                                formatIPA(card.ipa, card.front) && (cardSettings?.back?.ipa !== false) && (
                                    <div className={`flex items-center ${flexJustifyClass} gap-1.5 flex-wrap`}>
                                        <span className="text-sm sm:text-base font-mono font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-0.5 rounded-full border border-sky-200/60 dark:border-sky-800/60">
                                            {card.ipaUk ? `US ${formatIPA(card.ipa, card.front)}` : formatIPA(card.ipa, card.front)}
                                        </span>
                                        {card.ipaUk && (
                                            <span className="text-xs sm:text-sm font-mono font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 rounded-full border border-teal-200/60 dark:border-teal-800/60">
                                                UK {card.ipaUk}
                                            </span>
                                        )}
                                    </div>
                                )
                            ) : (
                                showReading && (
                                    <div className={`${typo.readingSize} ${readingColorClass} font-japanese select-none flex items-center ${flexJustifyClass} flex-wrap max-w-full`}>
                                        {renderReadingWithPitchAccent(readingColorClass)}
                                    </div>
                                )
                            )}

                            {/* Main Meaning (supports EN→VI, EN→EN, EN→JA dynamically on English cards) */}
                            {showMeaning && (
                                <div className="space-y-0.5 max-w-full">
                                    <div className={`${typo.meaningSize} ${meaningColorClass} break-words whitespace-pre-line max-w-full`}>
                                        {isEnglishCard ? primaryEnglishMeaning : card.back}
                                    </div>
                                    {secondaryEnglishHint && (
                                        <p className={`text-xs font-semibold ${isGradientVariant ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'}`}>
                                            {secondaryEnglishHint}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Hán Việt & Synonym */}
                            {((!isEnglishCard && showHanviet && card.sinoVietnamese) || (showSynonym && card.synonym)) && (
                                <div className={`flex items-baseline ${flexJustifyClass} gap-x-2 gap-y-0.5 text-xs sm:text-sm font-bold flex-wrap pt-0.5`}>
                                    {!isEnglishCard && showHanviet && card.sinoVietnamese && (
                                        <span className={isGradientVariant ? 'text-amber-200' : 'text-slate-700 dark:text-slate-300'}>
                                            <span className={isGradientVariant ? 'text-emerald-100 font-normal mr-1' : 'text-slate-400 dark:text-slate-500 font-normal mr-1'}>
                                                Hán Việt:
                                            </span>
                                            <span className="uppercase">{card.sinoVietnamese}</span>
                                        </span>
                                    )}
                                    {!isEnglishCard && showHanviet && card.sinoVietnamese && showSynonym && card.synonym && (
                                        <span className={isGradientVariant ? 'text-white/30' : 'text-slate-300 dark:text-slate-700'}>|</span>
                                    )}
                                    {showSynonym && card.synonym && (
                                        <span className={`inline-flex items-baseline gap-1 ${isGradientVariant ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                                            <span className={isGradientVariant ? 'text-emerald-100 font-normal' : 'text-slate-400 dark:text-slate-500 font-normal'}>
                                                {isEnglishCard ? 'Paraphrase / Đồng nghĩa:' : 'Đồng nghĩa:'}
                                            </span>
                                            {isEnglishCard ? (
                                                <span className="font-semibold">{card.synonym}</span>
                                            ) : (
                                                <FuriganaText text={card.synonym} forceHide={!showSynonymFurigana} className="font-japanese font-semibold" />
                                            )}
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* English Word Family (TOEIC Part 5 / IELTS Academic) */}
                            {isEnglishCard && card.wordFamily && (
                                <div className={`flex items-baseline ${flexJustifyClass} gap-1.5 text-[11px] sm:text-xs font-semibold flex-wrap pt-0.5`}>
                                    <span className={isGradientVariant ? 'text-amber-200 font-bold' : 'text-amber-600 dark:text-amber-400 font-extrabold'}>
                                        Word Family:
                                    </span>
                                    <span className={isGradientVariant ? 'text-white/95' : 'text-slate-600 dark:text-slate-300'}>
                                        {card.wordFamily}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Right-side Natural Aspect-Ratio Image (never cropped to square; scales with content height; tap to zoom) */}
                        {hasImage && (
                            <div
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowImageZoom(true);
                                }}
                                className="shrink-0 max-w-[44%] sm:max-w-[46%] flex items-center justify-end group/img cursor-zoom-in active:scale-95 transition-transform"
                                title="Chạm để phóng to ảnh"
                            >
                                <div className="inline-flex w-fit h-fit overflow-hidden rounded-xl sm:rounded-2xl border-2 border-slate-200/80 dark:border-slate-700/80 shadow-sm bg-white dark:bg-slate-800">
                                    <img
                                        src={card.imageUrl || card.imageBase64}
                                        alt={card.front}
                                        style={{ maxHeight: `${dynamicImgMaxHeight}px` }}
                                        className="block w-auto h-auto max-w-full object-contain group-hover/img:scale-[1.03] transition-transform duration-200"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom Vietnamese-ONLY Example Translations Section (Japanese removed on back, translated vocab highlighted!) */}
                {hasBackMeanings && (
                    <div className="w-full shrink-0 text-left px-4 sm:px-6 pb-4 sm:pb-5">
                        <div className="mb-2">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-extrabold tracking-wide ${isGradientVariant
                                ? 'bg-white/20 text-white'
                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                }`}>
                                Dịch ví dụ
                            </span>
                        </div>

                        <div
                            className="max-h-[160px] sm:max-h-[200px] overflow-y-auto custom-scrollbar space-y-2 pr-1"
                            onTouchStart={(e) => e.stopPropagation()}
                            onTouchMove={(e) => e.stopPropagation()}
                            onTouchEnd={(e) => e.stopPropagation()}
                        >
                            {backMeaningLines.map((meaningLine, idx) => (
                                <div key={idx} className="flex items-baseline gap-1.5">
                                    <span className={`text-[14.5px] sm:text-[16px] leading-relaxed font-bold shrink-0 font-mono tabular-nums ${isGradientVariant ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                                        }`}>
                                        {idx + 1}.
                                    </span>
                                    <p className={`text-[14.5px] sm:text-[16px] leading-relaxed font-medium break-words flex-1 min-w-0 ${isGradientVariant ? 'text-emerald-50' : 'text-slate-700 dark:text-slate-200'
                                        }`}>
                                        {renderHighlightedVietnamese(meaningLine)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className={`mt-3 border-t ${isGradientVariant ? 'border-white/20' : 'border-slate-100 dark:border-slate-700/80'}`} />
                    </div>
                )}
            </div>
        );
    };

    const frontCardClass = isGradientVariant
        ? 'absolute inset-0 bg-gradient-to-br from-sky-600 to-cyan-500 rounded-[28px] sm:rounded-[32px] border-2 border-white/80 shadow-xl w-full h-full'
        : 'absolute inset-0 bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] border border-slate-200/90 dark:border-slate-700/90 shadow-lg dark:shadow-black/30 w-full h-full';

    const backCardClass = isGradientVariant
        ? 'absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[28px] sm:rounded-[32px] border-2 border-white/80 shadow-xl w-full h-full'
        : 'absolute inset-0 bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] border border-slate-200/90 dark:border-slate-700/90 shadow-lg dark:shadow-black/30 w-full h-full';

    const frontFaceStyle = {
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        transform: 'rotateY(0deg)',
        WebkitTransform: 'rotateY(0deg)',
        pointerEvents: isFlipped ? 'none' : 'auto',
    };

    const backFaceStyle = {
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        transform: 'rotateY(180deg)',
        WebkitTransform: 'rotateY(180deg)',
        pointerEvents: isFlipped ? 'auto' : 'none',
    };

    // Square bigger proportions: spacious height so header bar + answer stage + examples never crowd or clip
    const stageSizeClass = mobileTyping
        ? (isFlipped ? 'h-full min-h-[210px]' : 'h-full min-h-[160px]')
        : isTypingMode
            ? 'h-[395px] sm:h-[450px] md:h-[475px]'
            : 'aspect-[0.98/1] min-h-[425px] sm:min-h-[520px] max-h-[min(600px,calc(100dvh-175px))]';

    return (
        <div className={`w-full max-w-[600px] mx-auto relative select-none ${mobileTyping ? 'h-full flex flex-col justify-center' : ''} ${isTypingBlocked ? 'cursor-default' : 'cursor-pointer'}`}>
            {/* Outer Deck Wrapper with stacked shadow layers behind */}
            <div className={`relative ${mobileTyping ? 'h-full pb-1 flex flex-col justify-center' : 'pb-3.5'}`}>
                {!mobileTyping && (
                    <>
                        <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute bottom-0 left-6 right-6 h-10 rounded-b-[28px] border transition-colors ${isGradientVariant
                                ? 'bg-sky-400/35 border-white/40'
                                : 'bg-slate-100/90 dark:bg-slate-900/75 border-slate-200/80 dark:border-slate-700/60 shadow-sm'
                                }`}
                        />
                        <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute bottom-1.5 left-3 right-3 h-10 rounded-b-[28px] border transition-colors ${isGradientVariant
                                ? 'bg-sky-500/45 border-white/55'
                                : 'bg-white/95 dark:bg-slate-800/85 border-slate-200/90 dark:border-slate-700/80 shadow-md'
                                }`}
                        />
                    </>
                )}

                {/* 3D Perspective Stage — DIRECT parent of the rotating card */}
                <div
                    className={`relative z-10 w-full ${stageSizeClass}`}
                    style={{ perspective: '1600px', WebkitPerspective: '1600px' }}
                >
                    {/* Main Rotating 3D Pivot (Slow, smooth 0.72s flip — zero flicker/disappear) */}
                    <div
                        className="relative w-full h-full"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isTypingBlocked) return;
                            if (onFlip) onFlip();
                        }}
                        style={{
                            transformStyle: 'preserve-3d',
                            WebkitTransformStyle: 'preserve-3d',
                            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                            WebkitTransform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                            transition: transitionEnabled
                                ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
                                : 'none',
                            WebkitTransition: transitionEnabled
                                ? '-webkit-transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
                                : 'none',
                            willChange: 'transform',
                        }}
                    >
                        {/* Front Side */}
                        <div className={frontCardClass} style={frontFaceStyle}>
                            <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col">
                                {renderCardHeaderBar('front')}
                                {renderFrontContent()}
                            </div>
                        </div>

                        {/* Back Side */}
                        <div className={backCardClass} style={backFaceStyle}>
                            <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col">
                                {renderCardHeaderBar('back')}
                                {renderBackContent()}

                                {/* Mnemonic View Popup Overlay */}
                                {showMnemonicView && !isEditingMnemonic && (
                                    <div
                                        className="absolute inset-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-[28px] sm:rounded-[32px] p-4 sm:p-5 flex flex-col justify-between animate-fade-in text-left shadow-2xl border border-amber-200/60 dark:border-amber-800/60"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex items-center justify-between border-b border-amber-200 dark:border-amber-800/60 pb-2">
                                            <span className="text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                                                <Lightbulb className="w-4 h-4 text-amber-500" />
                                                Mẹo nhớ cá nhân
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setShowMnemonicView(false)}
                                                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                                                title="Đóng"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div className="flex-1 overflow-y-auto no-scrollbar py-3 text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-medium leading-relaxed whitespace-pre-line">
                                            {mnemonicText}
                                        </div>
                                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowMnemonicView(false);
                                                    setIsEditingMnemonic(true);
                                                }}
                                                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                                            >
                                                Chỉnh sửa
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Inline Mnemonic Editor Overlay */}
                                {isEditingMnemonic && (
                                    <div
                                        className="absolute inset-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-[28px] sm:rounded-[32px] p-3 sm:p-4 flex flex-col justify-center animate-fade-in text-left shadow-2xl border border-amber-200/60 dark:border-amber-800/60"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <InlineMnemonicEditor
                                            initialText={mnemonicText}
                                            card={card}
                                            onSave={async (newText) => {
                                                setLocalMnemonicOverride(newText);
                                                setIsEditingMnemonic(false);
                                                if (onSaveMnemonic) await onSaveMnemonic(card, newText);
                                                else if (onEditMnemonic) await onEditMnemonic(card, newText);
                                            }}
                                            onCancel={() => setIsEditingMnemonic(false)}
                                            onGeminiAssist={onGeminiAssist}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Flip Hint OUTSIDE flashcard */}
            {showFlipHint && !isTypingMode && (
                <div className="w-full text-center pt-1.5 pb-1 pointer-events-none z-20 flex justify-center">
                    <span className={`px-3.5 py-1 rounded-full text-xs font-semibold shadow-xs tracking-wide ${variant === 'review'
                        ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-300/40 dark:border-sky-800/40 backdrop-blur-sm'
                        : 'bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-400'
                        }`}>
                        Nhấn để lật thẻ
                    </span>
                </div>
            )}

            {/* Image Zoom Lightbox Modal */}
            {showImageZoom && hasImage && typeof document !== 'undefined' && createPortal(
                <div
                    onClick={(e) => {
                        e.stopPropagation();
                        setShowImageZoom(false);
                    }}
                    className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-sm sm:max-w-md md:max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-3 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
                    >
                        <button
                            type="button"
                            onClick={() => setShowImageZoom(false)}
                            className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors cursor-pointer"
                            title="Đóng"
                        >
                            <X className="w-4 h-4" />
                        </button>
                        <img
                            src={card.imageUrl || card.imageBase64}
                            alt={card.front}
                            className="w-full h-auto max-h-[70vh] object-contain rounded-2xl"
                        />
                        <div className="flex items-center justify-between mt-3 px-2">
                            <span className="font-bold text-base text-slate-800 dark:text-slate-200 truncate">{card.front}</span>
                            {card.back && <span className="text-xs text-slate-500 dark:text-slate-400 truncate ml-2">{card.back}</span>}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default Flashcard;
