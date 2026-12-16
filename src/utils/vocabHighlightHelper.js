/**
 * Vocab Highlight Helper
 * Intelligently highlights:
 * 1) The target vocabulary word inside Japanese (or English) example sentences
 *    without breaking inline furigana brackets like `俊(しゅん)足(そく)` or `俊足[しゅんそく]`.
 * 2) The translated vocabulary meaning inside Vietnamese example translations.
 */

const KANJI_REGEX = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/;
const KANA_ONLY_REGEX = /^[\u3040-\u309F\u30A0-\u30FFー・\s]+$/;
const INLINE_FURIGANA_REGEX = /[（([]([\u3040-\u309F\u30A0-\u30FFー\s]+?)[）)\]]/g;

// Godan verb ending -> conjugated kana column
const GODAN_CONJUGATION_MAP = {
    'う': '[わいうえおっ]',
    'く': '[かきくけこい]',
    'ぐ': '[がぎぐげごい]',
    'す': '[さしすせそ]',
    'つ': '[たちつてとっ]',
    'ぬ': '[なにぬねのん]',
    'ぶ': '[ばびぶべぼん]',
    'む': '[まみむめもん]',
    'る': '[らりるれろっ]',
};

const JP_COMMON_SUFFIXES = '(?:ます|ました|ません|ませんでした|ている|ていた|てい|て|た|ない|なかった|なく|れる|られる|せる|させる|よう|ば|たら|たり|ながら|たい|たく|かった|ければ|く|さ|すぎ|すぎる|過ぎる)?';

// Vietnamese & English stop words (never highlighted on their own during fallback matching)
const VI_STOP_WORDS = new Set([
    'và', 'hoặc', 'là', 'của', 'có', 'không', 'trong', 'ngoài', 'trên', 'dưới',
    'với', 'cho', 'từ', 'đến', 'về', 'tại', 'ở', 'khi', 'nếu', 'thì', 'mà',
    'để', 'bằng', 'vì', 'do', 'nên', 'nhưng', 'tuy', 'rất', 'quá', 'lắm',
    'đã', 'đang', 'sẽ', 'cũng', 'vẫn', 'còn', 'đều', 'chỉ', 'mới', 'lại',
    'bị', 'được', 'làm', 'ra', 'vào', 'lên', 'xuống', 'đi', 'lại', 'qua',
    'một', 'hai', 'ba', 'các', 'những', 'mọi', 'tất', 'cả', 'này', 'đó', 'kia',
    'nào', 'gì', 'ai', 'đâu', 'sao', 'như', 'thế', 'vậy', 'thật', 'cách',
    'sự', 'việc', 'tính', 'điều', 'cái', 'con', 'người', 'chiếc', 'bản', 'nỗi',
    'anh', 'em', 'tôi', 'bạn', 'họ', 'chúng', 'mình', 'ấy', 'ông', 'bà', 'cô',
    'nhau', 'hơn', 'nhất', 'hay', 'rồi', 'thôi', 'nữa', 'quả', 'hãy', 'đừng',
    // Common English stop words (for JA -> EN example translation highlighting)
    'the', 'and', 'for', 'that', 'with', 'from', 'this', 'into', 'have', 'been',
    'will', 'are', 'was', 'were', 'one', 'you', 'your', 'his', 'her', 'its',
    'our', 'not', 'but', 'can', 'all', 'has', 'had', 'did', 'does', 'she',
    'they', 'them', 'their', 'out', 'about', 'who', 'what', 'when', 'where',
    'which', 'very', 'just', 'some', 'than', 'then', 'there', 'also', 'more',
    'most', 'make', 'get', 'being', 'thing', 'something', 'someone'
]);

const VI_LEADING_PREFIX_REGEX = /^(?:sự|việc|tính|độ|cách|lời|người|kẻ|con|cái|chiếc|bản|nỗi|niềm|tình trạng|trạng thái|hành động|hiện tượng|to|a|an|the|be)\s+/iu;

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Strip leading bullet/numbering from an example sentence line so we don't duplicate "1. 1. ..."
 */
export const stripExampleLinePrefix = (line = '') => {
    return String(line)
        .trim()
        .replace(/^(?:\d+\s*[.):-]\s*|[①-⑳]\s*|[•・\-–—]\s*)/, '')
        .trim();
};

/**
 * Split multi-line example or translation text into clean non-empty lines.
 */
export const splitExampleLines = (text = '') => {
    if (!text) return [];
    return String(text)
        .split('\n')
        .map(line => stripExampleLinePrefix(line))
        .filter(Boolean);
};

/**
 * Strip inline furigana brackets from Japanese text: `俊(しゅん)足(そく)` -> `俊足`
 */
export const stripInlineFurigana = (text = '') => {
    if (!text) return '';
    return String(text).replace(INLINE_FURIGANA_REGEX, '').trim();
};

/**
 * Parse explicit `**highlighted**` markup if present.
 */
const parseExplicitBoldSegments = (text) => {
    if (!text || !text.includes('**')) return null;
    const regex = /\*\*([^*]+?)\*\*/g;
    const segments = [];
    let lastIdx = 0;
    let match;
    let found = false;

    while ((match = regex.exec(text)) !== null) {
        found = true;
        if (match.index > lastIdx) {
            segments.push({ text: text.slice(lastIdx, match.index), highlighted: false });
        }
        if (match[1]) {
            segments.push({ text: match[1], highlighted: true });
        }
        lastIdx = match.index + match[0].length;
    }

    if (!found) return null;
    if (lastIdx < text.length) {
        segments.push({ text: text.slice(lastIdx), highlighted: false });
    }
    return segments;
};

/**
 * Merge overlapping/adjacent highlight intervals `[start, end)` and slice text into segments.
 */
export const buildSegmentsFromRanges = (text, ranges) => {
    if (!text) return [];
    if (!ranges || ranges.length === 0) {
        return [{ text, highlighted: false }];
    }

    const sorted = ranges
        .filter(r => r && r.end > r.start)
        .map(r => ({ start: Math.max(0, r.start), end: Math.min(text.length, r.end) }))
        .sort((a, b) => a.start - b.start || b.end - a.end);

    if (sorted.length === 0) {
        return [{ text, highlighted: false }];
    }

    const merged = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
        const prev = merged[merged.length - 1];
        const curr = sorted[i];
        if (curr.start <= prev.end) {
            prev.end = Math.max(prev.end, curr.end);
        } else {
            merged.push(curr);
        }
    }

    const segments = [];
    let cursor = 0;
    for (const r of merged) {
        if (r.start > cursor) {
            segments.push({ text: text.slice(cursor, r.start), highlighted: false });
        }
        if (r.end > r.start) {
            segments.push({ text: text.slice(r.start, r.end), highlighted: true });
        }
        cursor = r.end;
    }
    if (cursor < text.length) {
        segments.push({ text: text.slice(cursor), highlighted: false });
    }
    return segments;
};

/**
 * Project a Japanese string that may contain inline furigana annotations like `俊(しゅん)足(そく)`
 * into `{ plain, map }`, where `map[i]` records `{ start, end }` in the original raw string
 * (with `end` extended past any furigana annotation immediately following that surface char).
 */
const projectFuriganaSurface = (raw) => {
    const plainChars = [];
    const map = [];
    let i = 0;

    while (i < raw.length) {
        const ch = raw[i];
        // Handle optional space before inline furigana bracket (e.g. `サイン （さいん）`)
        let bracketStart = i;
        if ((ch === ' ' || ch === '\u3000') && map.length > 0 && i + 1 < raw.length && (raw[i + 1] === '(' || raw[i + 1] === '（' || raw[i + 1] === '[')) {
            bracketStart = i + 1;
        }
        const bCh = raw[bracketStart];
        if (bCh === '(' || bCh === '（' || bCh === '[') {
            const closeChar = bCh === '(' ? ')' : bCh === '（' ? '）' : ']';
            const closeIdx = raw.indexOf(closeChar, bracketStart + 1);
            if (closeIdx !== -1) {
                const inside = raw.slice(bracketStart + 1, closeIdx);
                if (inside.length > 0 && KANA_ONLY_REGEX.test(inside) && map.length > 0) {
                    // Attach trailing furigana annotation to the preceding surface character
                    map[map.length - 1].end = closeIdx + 1;
                    i = closeIdx + 1;
                    continue;
                }
            }
        }
        plainChars.push(ch);
        map.push({ start: i, end: i + 1 });
        i += 1;
    }

    return { plain: plainChars.join(''), map };
};

/**
 * Extract clean base word variants from a vocab card's front/reading fields.
 */
const extractJapanesePatterns = (card) => {
    if (!card) return [];
    const rawSources = [
        card.front,
        card.frontWithFurigana,
    ].filter(Boolean);

    const exactTerms = new Set();
    const stemRegexes = [];

    const processBase = (rawTerm) => {
        const cleaned = stripInlineFurigana(rawTerm)
            .replace(/[（([][^）)\]]*[）)\]]/g, '')
            .replace(/[〜～・\s]+/g, ' ')
            .trim();
        if (!cleaned) return;

        const parts = cleaned.split(/[／/,、;；|]+/).map(p => p.trim()).filter(Boolean);
        for (let term of parts) {
            term = term.replace(/^[〜～]+|[〜～]+$/g, '').trim();
            if (!term) continue;
            exactTerms.add(term);

            // Handle する verbs & な/だ adjectives
            if (term.endsWith('する') && term.length > 2) {
                const base = term.slice(0, -2);
                exactTerms.add(base);
                stemRegexes.push(new RegExp(`${escapeRegExp(base)}(?:する|し|さ|せ|でき)${JP_COMMON_SUFFIXES}`, 'g'));
            } else if ((term.endsWith('だ') || term.endsWith('な')) && term.length > 1) {
                exactTerms.add(term.slice(0, -1));
            }

            // Handle i-adjectives (ends with い, has Kanji or length >= 3)
            if (term.endsWith('い') && term.length >= 2) {
                const stem = term.slice(0, -1);
                if (stem.length >= 2 || KANJI_REGEX.test(stem)) {
                    stemRegexes.push(new RegExp(`${escapeRegExp(stem)}(?:い|く|かった|ければ|くな|さ|すぎ)${JP_COMMON_SUFFIXES}`, 'g'));
                }
            }

            // Handle Ichidan & Godan verbs (ending in u-row kana)
            const lastChar = term.slice(-1);
            if (GODAN_CONJUGATION_MAP[lastChar] && term.length >= 2) {
                const stem = term.slice(0, -1);
                if (KANJI_REGEX.test(stem) || stem.length >= 2) {
                    const conjCol = GODAN_CONJUGATION_MAP[lastChar];
                    // Ichidan (e.g. 食べる -> 食べ + ます/た/て/ない/られる; 見る -> 見 + た/て/ます)
                    if (lastChar === 'る' && (stem.length >= 2 || KANJI_REGEX.test(stem))) {
                        stemRegexes.push(new RegExp(`${escapeRegExp(stem)}(?:る|た|て|ない|なかった|ます|ました|ません|ませんでした|られる|させる|よう|ろ|よ|たい|ながら|すぎ)`, 'g'));
                    }
                    // Godan (e.g. 書く -> 書 + [かきくけこい] + suffix)
                    stemRegexes.push(new RegExp(`${escapeRegExp(stem)}${conjCol}${JP_COMMON_SUFFIXES}`, 'g'));
                }
            }
        }
    };

    rawSources.forEach(processBase);

    // Build sorted list: exact longest-first, then stem regexes, then reading fallback (if >= 2 chars)
    const exactRegexes = Array.from(exactTerms)
        .filter(t => t.length >= 1)
        .sort((a, b) => b.length - a.length)
        .map(t => new RegExp(escapeRegExp(t), 'g'));

    const readingRegexes = [];
    if (card.reading) {
        const cleanReading = String(card.reading)
            .replace(/[（([][^）)\]]*[）)\]]/g, '')
            .split(/[／/,、;；|・]+/)
            .map(s => s.replace(/^[〜～]+|[〜～]+$/g, '').trim())
            .filter(s => s.length >= 2);
        cleanReading.sort((a, b) => b.length - a.length);
        for (const r of cleanReading) {
            readingRegexes.push(new RegExp(escapeRegExp(r), 'g'));
            if (r.endsWith('する') && r.length > 2) {
                readingRegexes.push(new RegExp(escapeRegExp(r.slice(0, -2)), 'g'));
            }
        }
    }

    return { primary: [...stemRegexes, ...exactRegexes], fallback: readingRegexes };
};

/**
 * Highlight non-Japanese (English) vocabulary word inside an example sentence.
 */
const getLatinSegments = (sentence, card) => {
    const rawTerm = String(card?.front || '').replace(/\([^)]*\)/g, '').trim();
    if (!rawTerm) return [{ text: sentence, highlighted: false }];

    const terms = rawTerm
        .split(/[/,;]+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2)
        .sort((a, b) => b.length - a.length);

    const ranges = [];
    for (const term of terms) {
        const isAscii = /^[A-Za-z0-9\s\-']+$/.test(term);
        const pattern = isAscii
            ? new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?:s|es|ed|d|ing|er|est)?(?![\\p{L}\\p{N}])`, 'giu')
            : new RegExp(escapeRegExp(term), 'giu');
        let match;
        while ((match = pattern.exec(sentence)) !== null) {
            ranges.push({ start: match.index, end: match.index + match[0].length });
        }
        if (ranges.length > 0) break;
    }

    return buildSegmentsFromRanges(sentence, ranges);
};

/**
 * Highlight the target vocabulary word inside a front-side example sentence.
 * Safely preserves inline furigana markup so `<FuriganaText>` renders ruby properly.
 *
 * @param {string} sentence
 * @param {object} card
 * @returns {Array<{ text: string, highlighted: boolean }>}
 */
export const getJapaneseExampleSegments = (sentence, card) => {
    if (!sentence) return [];
    const text = String(sentence);

    const explicit = parseExplicitBoldSegments(text);
    if (explicit) return explicit;
    if (!card || !card.front) return [{ text, highlighted: false }];

    // If card is English (no Japanese characters in front or sentence)
    const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(String(card.front) + text);
    if (!hasJapanese) {
        return getLatinSegments(text, card);
    }

    const { plain, map } = projectFuriganaSurface(text);
    const { primary, fallback } = extractJapanesePatterns(card);

    const findMatchesInPlain = (regexList) => {
        const found = [];
        for (const rx of regexList) {
            rx.lastIndex = 0;
            let match;
            while ((match = rx.exec(plain)) !== null) {
                if (match[0].length === 0) {
                    rx.lastIndex += 1;
                    continue;
                }
                found.push({ start: match.index, end: match.index + match[0].length });
            }
            if (found.length > 0) break;
        }
        return found;
    };

    let plainRanges = findMatchesInPlain(primary);
    if (plainRanges.length === 0 && fallback.length > 0) {
        plainRanges = findMatchesInPlain(fallback);
    }

    if (plainRanges.length === 0) {
        return [{ text, highlighted: false }];
    }

    const rawRanges = plainRanges
        .map(r => {
            const firstMap = map[r.start];
            const lastMap = map[r.end - 1];
            if (!firstMap || !lastMap) return null;
            return { start: firstMap.start, end: lastMap.end };
        })
        .filter(Boolean);

    return buildSegmentsFromRanges(text, rawRanges);
};

/**
 * Extract ranked Vietnamese meaning candidates from `card.back`.
 */
const extractVietnameseMeaningTiers = (meaningStr) => {
    if (!meaningStr) return { phrases: [], ngrams: [], words: [] };

    const cleaned = String(meaningStr)
        // Strip numbered markers like "1." or "(1)"
        .replace(/(?:^|\s)\d+\.\s*/g, '; ')
        // Extract parenthetical content separately rather than merging into phrase
        .replace(/[(（[【][^）)\]】]*[)）\]】]/g, '; ')
        .trim();

    const rawParts = cleaned
        .split(/[,;/•|\n]+/)
        .map(s => s.replace(/^[\s\-–—:~]+|[\s\-–—:~.!?]+$/g, '').trim())
        .filter(Boolean);

    const phraseSet = new Set();
    const ngramSet = new Set();
    const wordSet = new Set();

    for (const part of rawParts) {
        if (part.length >= 2) phraseSet.add(part);

        // Also add variant without leading Vietnamese noun prefix ("sự suy giảm" -> "suy giảm")
        const stripped = part.replace(VI_LEADING_PREFIX_REGEX, '').trim();
        if (stripped && stripped !== part && stripped.length >= 2) {
            phraseSet.add(stripped);
        }

        // Tokenize into words for n-gram & content-word fallback
        const tokens = (stripped || part)
            .split(/\s+/)
            .map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
            .filter(Boolean);

        // 3-word and 2-word meaningful n-grams
        for (let size = Math.min(3, tokens.length - 1); size >= 2; size--) {
            for (let i = 0; i <= tokens.length - size; i++) {
                const slice = tokens.slice(i, i + size);
                const nonStopCount = slice.filter(w => !VI_STOP_WORDS.has(w.toLowerCase())).length;
                if (nonStopCount >= 1) {
                    ngramSet.add(slice.join(' '));
                }
            }
        }

        // Single meaningful content words (length >= 3, not stop word)
        for (const w of tokens) {
            const lower = w.toLowerCase();
            if (w.length >= 3 && !VI_STOP_WORDS.has(lower)) {
                wordSet.add(w);
            }
        }
    }

    const byLenDesc = (a, b) => b.length - a.length;
    return {
        phrases: Array.from(phraseSet).sort(byLenDesc),
        ngrams: Array.from(ngramSet).sort(byLenDesc),
        words: Array.from(wordSet).sort(byLenDesc),
    };
};

/**
 * Build an English inflection-tolerant regex fragment for a single ASCII word (length >= 4),
 * e.g., "experience" -> "experienc(?:e|es|ed|ing)", "study" -> "stud(?:y|ies|ied|ying)".
 */
const buildEnglishInflectionPattern = (word) => {
    const clean = word.trim();
    if (!/^[a-zA-Z]{4,}$/.test(clean)) return escapeRegExp(clean);
    const lower = clean.toLowerCase();
    if (lower.endsWith('y') && !/[aeiou]y$/.test(lower)) {
        return `${escapeRegExp(clean.slice(0, -1))}(?:y|ies|ied|ying)`;
    }
    if (lower.endsWith('e') && !lower.endsWith('ee')) {
        return `${escapeRegExp(clean.slice(0, -1))}(?:e|es|ed|ing)`;
    }
    return `${escapeRegExp(clean)}(?:s|es|ed|ing)?`;
};

/**
 * Find Unicode-word-boundary case-insensitive matches of `candidates` in `text`.
 */
const matchVietnameseCandidates = (text, candidates, stopAtFirstMatch = false, allowEnglishInflection = false) => {
    const ranges = [];
    for (const cand of candidates) {
        if (!cand || cand.length < 2) continue;
        // Allow flexible whitespace between words
        const parts = cand.split(/\s+/);
        const patternStr = parts
            .map((part, idx) => (allowEnglishInflection && idx === parts.length - 1)
                ? buildEnglishInflectionPattern(part)
                : escapeRegExp(part))
            .join('\\s+');
        const rx = new RegExp(`(?<![\\p{L}\\p{N}])${patternStr}(?![\\p{L}\\p{N}])`, 'giu');
        let match;
        let matchedThis = false;
        while ((match = rx.exec(text)) !== null) {
            matchedThis = true;
            ranges.push({ start: match.index, end: match.index + match[0].length });
        }
        if (matchedThis && stopAtFirstMatch) break;
    }
    return ranges;
};

/**
 * Highlight the translated vocabulary meaning inside a Vietnamese or English example translation.
 *
 * @param {string} translation
 * @param {object} card
 * @returns {Array<{ text: string, highlighted: boolean }>}
 */
export const getVietnameseExampleSegments = (translation, card) => {
    if (!translation) return [];
    const text = String(translation);

    const explicit = parseExplicitBoldSegments(text);
    if (explicit) return explicit;

    const meaningStr = card?.back || card?.meaning || '';
    if (!meaningStr) return [{ text, highlighted: false }];

    const { phrases, ngrams, words } = extractVietnameseMeaningTiers(meaningStr);

    // Tier 1: Exact meaning phrases (highest accuracy)
    let ranges = matchVietnameseCandidates(text, phrases, false);

    // Tier 1b: English-inflected phrases (e.g., "To experience" -> "experienced")
    if (ranges.length === 0) {
        ranges = matchVietnameseCandidates(text, phrases, false, true);
    }

    // Tier 2: Meaningful 2-3 word n-grams from meaning
    if (ranges.length === 0 && ngrams.length > 0) {
        ranges = matchVietnameseCandidates(text, ngrams, true);
    }

    // Tier 3: Meaningful single content word from meaning (exact, then English inflection)
    if (ranges.length === 0 && words.length > 0) {
        ranges = matchVietnameseCandidates(text, words, true);
        if (ranges.length === 0) {
            ranges = matchVietnameseCandidates(text, words, true, true);
        }
    }

    return buildSegmentsFromRanges(text, ranges);
};
