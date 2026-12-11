import React, { useState, useEffect } from 'react';
import { generateFuriganaText, getCachedFuriganaSync } from '../../utils/furiganaHelper';

// Helper to normalize Katakana to Hiragana for alignment comparisons
const toHiragana = (str) => {
    if (!str) return '';
    return str.replace(/[\u30A1-\u30F6]/g, (match) => {
        const chr = match.charCodeAt(0) - 0x60;
        return String.fromCharCode(chr);
    });
};

const isKana = (char) => /[\u3040-\u309F\u30A0-\u30FF]/.test(char);

// Precise alignment helper to link base kanji with corresponding kana reading
const alignFuriganaCore = (base, reading) => {
    let b = base.trim();
    let r = reading.trim();
    
    let prefixParts = [];
    let suffixParts = [];
    
    // 1. Strip non-matching kana prefixes first
    // E.g. if b = "の客", r = "きゃく", b[0] = "の" is kana but doesn't match r[0] = "き"
    while (b.length > 0 && isKana(b[0]) && (r.length === 0 || toHiragana(b[0]) !== toHiragana(r[0]))) {
        prefixParts.push({ type: 'text', content: b[0] });
        b = b.substring(1);
    }
    
    // 2. Strip non-matching kana suffixes first
    // E.g. if b = "立派だ", r = "りっぱ", b[b.length-1] = "だ" is kana but doesn't match r[r.length-1] = "ぱ"
    while (b.length > 0 && isKana(b[b.length - 1]) && (r.length === 0 || toHiragana(b[b.length - 1]) !== toHiragana(r[r.length - 1]))) {
        suffixParts.unshift({ type: 'text', content: b[b.length - 1] });
        b = b.substring(0, b.length - 1);
    }
    
    // 3. Strip matching kana prefixes
    while (b.length > 0 && r.length > 0 && 
           toHiragana(b[0]) === toHiragana(r[0]) && isKana(b[0])) {
        prefixParts.push({ type: 'text', content: b[0] });
        b = b.substring(1);
        r = r.substring(1);
    }
    
    // 4. Strip matching kana suffixes
    while (b.length > 0 && r.length > 0 && 
           toHiragana(b[b.length - 1]) === toHiragana(r[r.length - 1]) && 
           isKana(b[b.length - 1])) {
        suffixParts.unshift({ type: 'text', content: b[b.length - 1] });
        b = b.substring(0, b.length - 1);
        r = r.substring(0, r.length - 1);
    }
    
    // Handle edge cases where stripping leaves one or both empty
    if (b.length === 0) {
        if (r.length === 0) {
            return { success: true, parts: [...prefixParts, ...suffixParts] };
        }
        return { success: false };
    }
    if (r.length === 0) {
        const hasKanji = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/.test(b);
        if (hasKanji) return { success: false };
        return { success: true, parts: [...prefixParts, { type: 'text', content: b }, ...suffixParts] };
    }
    
    const hasKanji = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/.test(b);
    if (!hasKanji) {
        return { success: false };
    }
    
    // Parse the remaining middle base into alternate blocks of Kanji and Kana
    let middleParts = [];
    let currentKanji = "";
    let currentKana = "";
    let blocks = [];
    
    for (let i = 0; i < b.length; i++) {
        const char = b[i];
        if (isKana(char)) {
            if (currentKanji) {
                blocks.push({ type: 'kanji', text: currentKanji });
                currentKanji = "";
            }
            currentKana += char;
        } else {
            if (currentKana) {
                blocks.push({ type: 'kana', text: currentKana });
                currentKana = "";
            }
            currentKanji += char;
        }
    }
    if (currentKanji) blocks.push({ type: 'kanji', text: currentKanji });
    if (currentKana) blocks.push({ type: 'kana', text: currentKana });
    
    let readingIdx = 0;
    let success = true;
    const normReading = toHiragana(r);
    
    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        if (block.type === 'kana') {
            const normBlockText = toHiragana(block.text);
            const idx = normReading.indexOf(normBlockText, readingIdx);
            if (idx !== -1) {
                const prevKanjiBlock = blocks[i - 1];
                if (prevKanjiBlock && prevKanjiBlock.type === 'kanji') {
                    const kanjiReading = r.substring(readingIdx, idx);
                    if (!kanjiReading) {
                        success = false;
                        break;
                    }
                    middleParts.push({ type: 'ruby', kanji: prevKanjiBlock.text, reading: kanjiReading });
                }
                middleParts.push({ type: 'text', content: block.text });
                readingIdx = idx + block.text.length;
            } else {
                success = false;
                break;
            }
        }
    }
    
    // Process final kanji block if any
    if (success) {
        const lastBlock = blocks[blocks.length - 1];
        if (lastBlock && lastBlock.type === 'kanji') {
            const kanjiReading = r.substring(readingIdx);
            if (kanjiReading) {
                middleParts.push({ type: 'ruby', kanji: lastBlock.text, reading: kanjiReading });
            } else {
                success = false;
            }
        } else if (readingIdx < r.length) {
            success = false;
        }
    }
    
    if (success && middleParts.length > 0) {
        return { success: true, parts: [...prefixParts, ...middleParts, ...suffixParts] };
    }
    
    // Last resort: if the remaining base is one single block of Kanji, map the entire remaining reading to it
    if (b.length > 0 && /^[\u4E00-\u9FAF\u3400-\u4DBF\u3005]+$/.test(b)) {
        return { success: true, parts: [...prefixParts, { type: 'ruby', kanji: b, reading: r }, ...suffixParts] };
    }
    
    return { success: false };
};

const alignFurigana = (base, reading) => {
    const b = base.trim();
    const r = reading.trim();
    
    // Try to align the entire string first
    const result = alignFuriganaCore(b, r);
    if (result.success) {
        return result.parts;
    }
    
    // Try to find the longest suffix of the base that aligns successfully
    for (let i = 1; i < b.length; i++) {
        const suffix = b.substring(i);
        const subResult = alignFuriganaCore(suffix, r);
        if (subResult.success) {
            const prefixContent = b.substring(0, i);
            return [
                { type: 'text', content: prefixContent },
                ...subResult.parts
            ];
        }
    }
    
    // Fallback if no alignment succeeded
    return [{ type: 'ruby', kanji: b, reading: r }];
};

const KANJI_CHAR_REGEX = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/;
const OPTIONAL_PARTICLES = new Set(['に', 'で', 'を', 'が', 'は', 'の', 'と', 'も', 'へ', 'か', 'て', 'だ', 'な', 'よ', 'ね', 'ば']);
const GRAMMAR_OPTIONAL_PARTICLE_KANJI = new Set([
    '際', '上', '中', '前', '後', '度', '毎', '元', '下', '為', '様', '程', '位', '折', '訳', '筈', '機', '末', '先', '内', '外'
]);

const expandLongVowels = (hira) => {
    if (!hira) return '';
    let out = '';
    for (let i = 0; i < hira.length; i++) {
        const ch = hira[i];
        if (ch === 'ー' && i > 0) {
            const prev = out[out.length - 1] || '';
            if (/[あかさたなはまやらわがざだばぱぁゃ]/.test(prev)) out += 'あ';
            else if (/[いきしちにひみりぎじぢびぴぃ]/.test(prev)) out += 'い';
            else if (/[うくすつぬふむゆるぐずづぶぷぅゅ]/.test(prev)) out += 'う';
            else if (/[えけせてねへめれげぜでべぺぇ]/.test(prev)) out += 'え';
            else if (/[おこそとのほもよろをごぞどぼぽぉょ]/.test(prev)) out += 'う';
            else out += ch;
        } else {
            out += ch;
        }
    }
    return out;
};

/**
 * Detect old-AI redundant furigana brackets attached to Kana/Katakana words
 * (e.g. `サイン（さいん）`, `にサイン（さいん）`, `コーヒー（こーひー）`, `カード（かあど）`, `ありがとう（ありがとう）`)
 * so we strip the noisy bracket cleanly while NEVER touching genuine grammar particles like `うち(に)` or `ない(で)`.
 */
const isRedundantKanaFurigana = (base, reading) => {
    const b = (base || '').trim();
    const r = (reading || '').trim();
    if (!b || !r || KANJI_CHAR_REGEX.test(b)) return false;

    const bNorm = toHiragana(b.replace(/\s+/g, ''));
    const rNorm = toHiragana(r.replace(/\s+/g, ''));
    if (!rNorm) return false;

    if (rNorm.length === 1) {
        const lastBase = b[b.length - 1];
        return /[\u30A1-\u30F6]/.test(lastBase) && toHiragana(lastBase) === rNorm;
    }

    if (bNorm.endsWith(rNorm)) return true;

    const bExp = expandLongVowels(bNorm);
    const rExp = expandLongVowels(rNorm);
    if (bExp.endsWith(rExp)) return true;

    const kataTailMatch = b.match(/[\u30A1-\u30F6\u30FC]+$/);
    if (kataTailMatch && rNorm.length >= 2) {
        const tailHira = toHiragana(kataTailMatch[0]);
        if (tailHira === rNorm || expandLongVowels(tailHira) === rExp) return true;
        const stripVowels = (s) => s.replace(/ー/g, '').replace(/[あいうえお]/g, '');
        const tailCons = stripVowels(tailHira);
        if (Math.abs(tailHira.length - rNorm.length) <= 1 && tailCons.length >= 1 && tailCons === stripVowels(rNorm)) {
            return true;
        }
    }

    return false;
};

/**
 * Detect whether a `base(reading)` token is actually a grammar optional particle
 * (e.g. `〜際(に)`, `〜途端(に)`, `〜通り(に)`, `〜うち(に)`, `V-ない(で)`, `N(の)`)
 * rather than a genuine Kanji furigana annotation.
 */
const isOptionalParticleNotation = (base, reading) => {
    const b = (base || '').trim();
    const r = (reading || '').trim();
    if (!b || !r) return true;
    // Must contain at least one Kanji to have furigana
    if (!KANJI_CHAR_REGEX.test(b)) return true;

    const rHira = toHiragana(r);
    if (!OPTIONAL_PARTICLES.has(rHira)) return false;

    // 1. If base ends in kana (e.g., 通り(に), 代わり(に), 限り(で)), a 1-kana particle in parens is NEVER its reading
    if (isKana(b[b.length - 1])) return true;

    // 2. A multi-kanji compound (e.g., 途端(に), 次第(に), 以上(は), 中心(に)) can NEVER have a 1-kana reading
    const kanjiCount = (b.match(/[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/g) || []).length;
    if (kanjiCount >= 2) return true;

    // 3. Common 1-kanji grammar nouns followed by an optional particle (e.g. 際(に), 上(で), 中(で), 度(に))
    const lastChar = b[b.length - 1];
    if (GRAMMAR_OPTIONAL_PARTICLE_KANJI.has(lastChar)) return true;

    return false;
};

// Main parser to tokenize text into text blocks and aligned ruby annotations
export const parseFuriganaText = (text) => {
    if (!text) return [];
    
    // 1. Match single words with parentheses at the end: e.g. "食べる（たべる）", "消しゴム（けしごむ）", "サイン（さいん）"
    const singleWordRegex = /^([^\s（([）)\]]+)\s*[（([]([\u3040-\u309F\u30A0-\u30FF\u30FC\s]+)[）)\]]$/;
    const singleMatch = text.match(singleWordRegex);
    if (singleMatch) {
        if (isRedundantKanaFurigana(singleMatch[1], singleMatch[2])) {
            return [{ type: 'text', content: singleMatch[1].trim() }];
        }
        if (!isOptionalParticleNotation(singleMatch[1], singleMatch[2])) {
            return alignFurigana(singleMatch[1], singleMatch[2]);
        }
    }
    
    // 2. Parse inline words or multi-word annotations: e.g. "顔(かお)認証(にんしょう)", "契約書（けいやくしょ）にサイン（さいん）する"
    // Require base segment to consist of Japanese chars only (never absorb ASCII formula tokens like V-る / N / いA)
    const blockRegex = /([\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3040-\u309F\u30A0-\u30FF\u30FC]+?)\s*[（([]([\u3040-\u309F\u30A0-\u30FF\u30FC\s]+?)[）)\]]/g;
    
    const parts = [];
    let lastIndex = 0;
    let match;
    
    while ((match = blockRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push({
                type: 'text',
                content: text.substring(lastIndex, match.index)
            });
        }
        
        const base = match[1];
        const reading = match[2];
        
        if (isRedundantKanaFurigana(base, reading)) {
            parts.push({
                type: 'text',
                content: base
            });
        } else if (isOptionalParticleNotation(base, reading)) {
            parts.push({
                type: 'text',
                content: match[0]
            });
        } else {
            const aligned = alignFurigana(base, reading);
            parts.push(...aligned);
        }
        
        lastIndex = match.index + match[0].length;
    }
    
    if (lastIndex < text.length) {
        parts.push({
            type: 'text',
            content: text.substring(lastIndex)
        });
    }
    
    if (parts.length === 0) {
        return [{ type: 'text', content: text }];
    }
    
    return parts;
};

/**
 * Strip ONLY genuine Kanji furigana brackets (`漢字(かんじ)`) while preserving
 * grammar optional particles like `際(に)` and formula explanations like `(Naだ→な)`.
 */
export const stripOnlyFuriganaBrackets = (text) => {
    if (!text) return '';
    return parseFuriganaText(String(text))
        .map(p => (p.type === 'ruby' ? p.kanji : p.content))
        .join('')
        .trim();
};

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

    const processedText = (knownReading && String(knownReading).trim())
        ? syncInitialText
        : (cachedAsyncText || (asyncResolved?.key === inputKey ? asyncResolved.value : syncInitialText));

    if (!processedText) return null;

    const parts = parseFuriganaText(processedText);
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
