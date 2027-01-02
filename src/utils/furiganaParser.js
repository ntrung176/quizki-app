/**
 * Furigana Parser & Alignment Utility
 * Accurately splits Japanese text with inline or whole-word furigana annotations
 * into `{ type: 'text', content }` and `{ type: 'ruby', kanji, reading }` tokens
 * without falsely consuming preceding particles/okurigana (e.g. `は犯罪(はんざい)` -> `犯罪(はんざい)`).
 */

export const KANJI_CHAR_REGEX = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006]/;

// Helper to normalize Katakana to Hiragana for alignment comparisons
export const toHiragana = (str) => {
    if (!str) return '';
    return str.replace(/[\u30A1-\u30F6]/g, (match) => {
        const chr = match.charCodeAt(0) - 0x60;
        return String.fromCharCode(chr);
    });
};

// Exclude small counter abbreviations ヵ (\u30F5) and ヶ (\u30F6) used in ヶ月/ヶ所/ヶ国
const isKana = (char) => /[\u3040-\u309F\u30A0-\u30F4\u30F7-\u30FF]/.test(char);

const OPTIONAL_PARTICLES = new Set([
    'に', 'で', 'を', 'が', 'は', 'の', 'と', 'も', 'へ', 'か', 'て', 'だ', 'な', 'よ', 'ね', 'ば'
]);

const GRAMMAR_OPTIONAL_PARTICLE_KANJI = new Set([
    '際', '上', '中', '前', '後', '度', '毎', '元', '下', '為', '様', '程', '位', '折', '訳', '筈', '機', '末', '先', '内', '外'
]);

// Single leading kana that are particles/inflections and never part of a following Kanji's reading
const NEVER_INLINE_LEADING_SINGLE_KANA = new Set([
    'は', 'が', 'に', 'で', 'と', 'も', 'の', 'へ',
    'い', 'な', 'た', 'て', 'く', 'し', 'か', 'ば', 'だ', 'や'
]);

// Common multi-kana grammatical prefixes/particles that precede words rather than belonging to a Kanji's reading
const COMMON_NON_WORD_KANA_PREFIXES = new Set([
    'から', 'まで', 'ので', 'のに', 'した', 'して', 'には', 'では', 'とは',
    'にも', 'でも', 'とも', 'への', 'また', 'とても', 'かなり', 'もっと',
    'すごく', 'ちょっと', 'ずっと', 'もう', 'まだ', 'ただ', 'すぐ', 'よく',
    'まず', 'なぜ', 'どう', 'いつ', 'どこ', 'だれ', 'なに', 'なん',
    'これ', 'それ', 'あれ', 'どれ', 'この', 'その', 'あの', 'どの',
    'ここ', 'そこ', 'あそこ'
]);

// Clause particles across which an inline reading must never span two unrelated Kanji words
const INLINE_CLAUSE_PARTICLES = new Set(['は', 'が', 'を', 'で', 'と', 'も', 'へ']);

// Patterns that naturally follow a complete word (as opposed to okurigana split outside the bracket like `お教(おし)え`)
const WORD_FOLLOWING_SUFFIX_REGEX = /^(?:$|[\s、。.,!?;:！？「」『』（）()[\]【】・/／]|します|しまし|しませ|する|して|した|され|させ|さん|さま|様|ください|下さい|です|でし|だ|だった|では|の|は|が|を|に|で|へ|と|も|か|や|から|まで|より|など|って|という)/;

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
 * (e.g. `サイン（さいん）`, `コーヒー（こーひー）`, `ありがとう（ありがとう）`)
 * while never touching genuine grammar optional particles like `うち(に)` or `ない(で)`.
 */
export const isRedundantKanaFurigana = (base, reading) => {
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
export const isOptionalParticleNotation = (base, reading) => {
    const b = (base || '').trim();
    const r = (reading || '').trim();
    if (!b || !r) return true;
    if (!KANJI_CHAR_REGEX.test(b)) return true;

    const rHira = toHiragana(r);
    if (!OPTIONAL_PARTICLES.has(rHira)) return false;

    // 1. If base ends in kana (e.g., 通り(に), 代わり(に), 限り(で)), a 1-kana particle in parens is NEVER its reading
    if (isKana(b[b.length - 1])) return true;

    // 2. A multi-kanji compound (e.g., 途端(に), 次第(に), 以上(は), 中心(に)) can NEVER have a 1-kana reading
    const kanjiCount = (b.match(/[\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006]/g) || []).length;
    if (kanjiCount >= 2) return true;

    // 3. Common 1-kanji grammar nouns followed by an optional particle (e.g. 際(に), 上(で), 中(で), 度(に))
    const lastChar = b[b.length - 1];
    if (GRAMMAR_OPTIONAL_PARTICLE_KANJI.has(lastChar)) return true;

    return false;
};

/**
 * Determine whether leading kana before the first Kanji in `base` genuinely belongs
 * to `reading` (e.g., `お金（おかね）`, `ご注文（ごちゅうもん）`, `びしょ濡れ（びしょぬれ）`)
 * versus being an unrelated preceding particle/inflection (e.g., `は犯罪（はんざい）`, `い糸（いと）`, `とした態度[たいど]`).
 */
const shouldAllowLeadingKana = (
    base,
    reading,
    { isKnownReading = false, isStandalone = false, beforeChar = '', afterText = '' } = {}
) => {
    const b = (base || '').trim();
    const r = (reading || '').trim();
    if (!b || !r) return false;

    const firstKanjiIdx = b.search(KANJI_CHAR_REGEX);
    if (firstKanjiIdx <= 0) return false;
    if (isKnownReading) return true;

    const leadKana = b.slice(0, firstKanjiIdx);
    const restBase = b.slice(firstKanjiIdx);
    const leadHira = toHiragana(leadKana);
    const readHira = toHiragana(r);

    // Leading kana must match the start of reading in full (never just a coincidental tail like `とした` -> `た`)
    if (!readHira.startsWith(leadHira) || readHira.length <= leadHira.length) {
        return false;
    }

    const restKanjiCount = (restBase.match(/[\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006]/g) || []).length;
    const remainingReadingLen = readHira.length - leadHira.length;

    // Guard against saved okurigana-split strings like `お教(おし)え` or `ご合格(ごうかく)`
    const hasSplitOkuriganaAfter = afterText && !WORD_FOLLOWING_SUFFIX_REGEX.test(afterText);
    const isGouOnYomi = leadHira === 'ご' && readHira.startsWith('ごう') && !readHira.startsWith('ごうん');

    if (isStandalone) {
        if (leadHira === 'お' || leadHira === 'ご') {
            if (isGouOnYomi) return false;
            return remainingReadingLen >= restKanjiCount;
        }
        if (leadHira.length >= 2) {
            return !COMMON_NON_WORD_KANA_PREFIXES.has(leadHira) && remainingReadingLen >= restKanjiCount;
        }
        if ((leadHira === 'い' || leadHira === 'な') && restBase.startsWith('形容詞')) {
            return true;
        }
        return !NEVER_INLINE_LEADING_SINGLE_KANA.has(leadHira) && remainingReadingLen >= restKanjiCount;
    }

    // Inline inside a sentence: NEVER strip leading kana immediately after a previous furigana bracket
    // (e.g., `行為(こうい)は犯罪(はんざい)`, `彼[かれ]は入[はい]`, `赤(あか)い糸(いと)`).
    if (beforeChar && /[)）\]]/.test(beforeChar)) {
        return false;
    }

    // Only allow leading kana at a non-Japanese word boundary (start of string, space, quote, punctuation, Latin/VN text)
    const isWordBoundary = !beforeChar || !/[\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006\u3040-\u309F\u30A0-\u30FF\u30FC]/.test(beforeChar);
    if (!isWordBoundary) return false;

    if (leadHira === 'お' || leadHira === 'ご') {
        if (hasSplitOkuriganaAfter || isGouOnYomi) return false;
        return remainingReadingLen >= restKanjiCount;
    }
    if (leadHira.length >= 2 && !COMMON_NON_WORD_KANA_PREFIXES.has(leadHira)) {
        if (hasSplitOkuriganaAfter) return false;
        return remainingReadingLen >= restKanjiCount;
    }
    return false;
};

// Precise alignment helper to link base kanji with corresponding kana reading
const alignFuriganaCore = (base, reading, { allowLeadingKana = false, isWholeWord = false } = {}) => {
    let b = base.trim();
    let r = reading.trim();

    const prefixParts = [];
    const suffixParts = [];

    if (allowLeadingKana) {
        // 1a. Strip non-matching kana prefixes first (e.g. `お金` with reading `かね`)
        while (b.length > 0 && isKana(b[0]) && (r.length === 0 || toHiragana(b[0]) !== toHiragana(r[0]))) {
            prefixParts.push({ type: 'text', content: b[0] });
            b = b.substring(1);
        }
    } else {
        // 1b. Leading kana does NOT belong to `reading`: preserve ALL leading kana as plain text
        // without consuming any characters from `reading` (prevents `は犯罪(はんざい)` -> `犯罪(んざい)`).
        while (b.length > 0 && isKana(b[0])) {
            prefixParts.push({ type: 'text', content: b[0] });
            b = b.substring(1);
        }
    }

    // 2. Strip non-matching kana suffixes first
    // E.g. if b = "立派だ", r = "りっぱ", b[b.length-1] = "だ" is kana but doesn't match r[r.length-1] = "ぱ"
    while (b.length > 0 && isKana(b[b.length - 1]) && (r.length === 0 || toHiragana(b[b.length - 1]) !== toHiragana(r[r.length - 1]))) {
        suffixParts.unshift({ type: 'text', content: b[b.length - 1] });
        b = b.substring(0, b.length - 1);
    }

    // 3. Strip matching kana prefixes ONLY when leading kana is verified to belong to `reading`
    if (allowLeadingKana) {
        while (b.length > 0 && r.length > 0 &&
            toHiragana(b[0]) === toHiragana(r[0]) && isKana(b[0])) {
            prefixParts.push({ type: 'text', content: b[0] });
            b = b.substring(1);
            r = r.substring(1);
        }
    }

    // 4. Strip matching kana suffixes (okurigana, e.g. `食べる` + `たべる` -> `食(た)` + `べる`)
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
        if (KANJI_CHAR_REGEX.test(b)) return { success: false };
        return { success: true, parts: [...prefixParts, { type: 'text', content: b }, ...suffixParts] };
    }

    if (!KANJI_CHAR_REGEX.test(b)) {
        return { success: false };
    }

    // Parse the remaining middle base into alternate blocks of Kanji and Kana
    const middleParts = [];
    let currentKanji = '';
    let currentKana = '';
    const blocks = [];

    for (let i = 0; i < b.length; i++) {
        const char = b[i];
        if (isKana(char)) {
            if (currentKanji) {
                blocks.push({ type: 'kanji', text: currentKanji });
                currentKanji = '';
            }
            currentKana += char;
        } else {
            if (currentKana) {
                blocks.push({ type: 'kana', text: currentKana });
                currentKana = '';
            }
            currentKanji += char;
        }
    }
    if (currentKanji) blocks.push({ type: 'kanji', text: currentKanji });
    if (currentKana) blocks.push({ type: 'kana', text: currentKana });

    let readingIdx = 0;
    let success = true;
    const normReading = toHiragana(r);
    const hasMultipleBlocks = blocks.length > 1;

    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        if (block.type === 'kana') {
            const normBlockText = toHiragana(block.text);
            // In inline sentences, never split a single word's reading across a clause particle
            // (prevents `犬が笑顔(えがお)` -> `犬(え)が笑顔(お)` or `車が東(ひがし)` -> `車(ひ)が東(し)`).
            if (!isWholeWord && INLINE_CLAUSE_PARTICLES.has(normBlockText)) {
                success = false;
                break;
            }
            const prevKanjiBlock = blocks[i - 1];
            // A preceding Kanji block must consume at least 1 char per Kanji (fixes `言い訳(いいわけ)` / `聞き手(ききて)`)
            const minStartIdx = (prevKanjiBlock && prevKanjiBlock.type === 'kanji')
                ? readingIdx + prevKanjiBlock.text.length
                : readingIdx;
            const idx = normReading.indexOf(normBlockText, minStartIdx);
            if (idx !== -1) {
                if (prevKanjiBlock && prevKanjiBlock.type === 'kanji') {
                    const kanjiReading = r.substring(readingIdx, idx);
                    if (!kanjiReading || (hasMultipleBlocks && kanjiReading.length < prevKanjiBlock.text.length)) {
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
            if (kanjiReading && (!hasMultipleBlocks || kanjiReading.length >= lastBlock.text.length)) {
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
    if (b.length > 0 && /^[\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006\u30F5\u30F6]+$/.test(b)) {
        return { success: true, parts: [...prefixParts, { type: 'ruby', kanji: b, reading: r }, ...suffixParts] };
    }

    return { success: false };
};

const alignFurigana = (base, reading, options = {}) => {
    const b = base.trim();
    const r = reading.trim();
    const allowLeadingKana = shouldAllowLeadingKana(b, r, options);
    const isWholeWord = Boolean(options.isKnownReading || options.isStandalone);

    // Try to align the entire string first
    const result = alignFuriganaCore(b, r, { allowLeadingKana, isWholeWord });
    if (result.success) {
        return result.parts;
    }

    // Try to find the longest suffix of the base that aligns successfully
    for (let i = 1; i < b.length; i++) {
        const suffix = b.substring(i);
        const subResult = alignFuriganaCore(suffix, r, { allowLeadingKana: false, isWholeWord: false });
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

/**
 * Strict parser for Kuroshiro `mode: "okurigana"` output where `(reading)` ALWAYS belongs
 * exclusively to the immediately preceding Kanji token (including 々, 〆, ヶ/ヵ in ヶ月/ヶ所).
 */
export const parseKuroshiroFurigana = (text) => {
    if (!text) return [];
    const rx = /([\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006\u30F5\u30F6]+)\(([\u3040-\u309F\u30A0-\u30FF\u30FC]+)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = rx.exec(text)) !== null) {
        const base = match[1];
        const reading = match[2];
        if (!KANJI_CHAR_REGEX.test(base) || isOptionalParticleNotation(base, reading)) continue;
        if (match.index > lastIndex) {
            parts.push({ type: 'text', content: text.substring(lastIndex, match.index) });
        }
        parts.push({ type: 'ruby', kanji: base, reading });
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push({ type: 'text', content: text.substring(lastIndex) });
    }

    return parts.length > 0 ? parts : [{ type: 'text', content: text }];
};

/**
 * Main parser to tokenize text into plain text blocks and aligned ruby annotations.
 */
export const parseFuriganaText = (text, options = {}) => {
    if (!text) return [];
    if (options.strictKanjiOnly) {
        return parseKuroshiroFurigana(text);
    }

    const isKnownReading = Boolean(options.isKnownReading);

    // 1. Match single words with parentheses at the end: e.g. "食べる（たべる）", "消しゴム（けしごむ）", "サイン（さいん）"
    const singleWordRegex = /^([^\s（([）)\]]+)\s*[（([]([\u3040-\u309F\u30A0-\u30FF\u30FC\s]+)[）)\]]$/;
    const singleMatch = text.match(singleWordRegex);
    if (singleMatch) {
        if (isRedundantKanaFurigana(singleMatch[1], singleMatch[2])) {
            return [{ type: 'text', content: singleMatch[1].trim() }];
        }
        if (!isOptionalParticleNotation(singleMatch[1], singleMatch[2])) {
            return alignFurigana(singleMatch[1], singleMatch[2], { isKnownReading, isStandalone: true });
        }
    }

    // 2. Parse inline words or multi-word annotations: e.g. "顔(かお)認証(にんしょう)", "契約書（けいやくしょ）にサイン（さいん）する"
    const blockRegex = /([\u4E00-\u9FAF\u3400-\u4DBF\u3005\u3006\u3040-\u309F\u30A0-\u30FF\u30FC]+?)\s*[（([]([\u3040-\u309F\u30A0-\u30FF\u30FC\s]+?)[）)\]]/g;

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
        const beforeChar = match.index > 0 ? text[match.index - 1] : '';
        const afterText = text.substring(match.index + match[0].length, match.index + match[0].length + 6);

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
            const aligned = alignFurigana(base, reading, {
                isKnownReading: false,
                isStandalone: false,
                beforeChar,
                afterText,
            });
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
