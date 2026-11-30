/**
 * JLPT Explanation & Reading Passage Parser Utility
 * Cleanly parses raw explanations, extracts structured grammar, vocabulary,
 * sentence translations, option breakdowns, and builds interactive sentence breakdowns.
 */

/**
 * Strips HTML tags and normalizes whitespace
 */
export function cleanHtmlText(str) {
    if (!str) return '';
    return String(str)
        .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
        .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
        .replace(/<\/?[a-z][^>]*>/gi, '')
        .replace(/[ \t]+/g, ' ')
        .trim();
}

const stripTagsKeepingPlainText = (html = '') => String(html || '')
    .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
    .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
    .replace(/<\/?[a-z][\s\S]*?>/gi, '')
    .replace(/\u3000/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();

const preserveSafeInlinePassageHtml = (str = '') => {
    if (!str) return '';
    return String(str)
        .replace(/<(?:u|ins)\b[^>]*>/gi, '<u>')
        .replace(/<\/(?:u|ins)>/gi, '</u>')
        .replace(/<span\b[^>]*text-decoration\s*:\s*underline[^>]*>([\s\S]*?)<\/span>/gi, '<u>$1</u>')
        .replace(/<(?!\/?(?:u|b|strong|em|i|mark|ruby|rt|rp)\b)[a-z][^>]*>/gi, ' ')
        .replace(/[ \t]+/g, ' ')
        .trim();
};

const isMeaningfulUnderlineTarget = (text = '') => {
    const clean = String(text || '').trim();
    if (!clean) return false;
    if (/^[★☆\s\u3000_＿ー\-0-9０-９()（）]+$/.test(clean)) return false;
    return clean.length >= 2 || /[\u3040-\u30FF\u4E00-\u9FAF]/.test(clean);
};

const REFERENCE_QUOTE_FOLLOWERS = '(?:とあるが|とある|と書いてある|と書かれている|と書かれてある|を指している|とはどういう意味|とは何|はなぜか|はどれか)';

/**
 * Extracts underlined phrases (or explicit quoted JLPT reading references) from a question list.
 */
export function extractUnderlineTargetsFromQuestions(questions = [], rawPassageHtml = '') {
    const seen = new Set();
    const targets = [];
    const plainPassage = rawPassageHtml ? stripTagsKeepingPlainText(rawPassageHtml) : '';

    const pushTarget = (rawCandidate) => {
        const clean = stripTagsKeepingPlainText(rawCandidate);
        if (!isMeaningfulUnderlineTarget(clean) || seen.has(clean)) return;
        seen.add(clean);
        targets.push(clean);
    };

    const inspectQuestionText = (qHtml = '') => {
        const str = String(qHtml || '');
        if (!str) return;

        // 1. Explicit underline markup (<u>, <ins>, or inline underline style)
        const uRegex = /<(?:u|ins)\b[^>]*>([\s\S]*?)<\/(?:u|ins)>|<span\b[^>]*text-decoration\s*:\s*underline[^>]*>([\s\S]*?)<\/span>/gi;
        let m;
        let foundExplicit = false;
        while ((m = uRegex.exec(str)) !== null) {
            const inner = m[1] ?? m[2] ?? '';
            if (inner) {
                foundExplicit = true;
                pushTarget(inner);
            }
        }

        // 2. Quoted Japanese phrase right before standard JLPT reference stems
        const quoteRefRegex = new RegExp(`[「『]([^」』]{2,48})[」』]\\s*${REFERENCE_QUOTE_FOLLOWERS}`, 'g');
        while ((m = quoteRefRegex.exec(stripTagsKeepingPlainText(str))) !== null) {
            pushTarget(m[1]);
        }

        // 3. Fallback when question omitted <u> tags completely, but verbatim prefix before "とあるが" appears in passage
        if (!foundExplicit && plainPassage) {
            const plainQ = stripTagsKeepingPlainText(str);
            const rawPrefixMatch = plainQ.match(new RegExp(`(?:^|[\\s　、。:：(（])([^\\n。、？！「」『』]{3,42})${REFERENCE_QUOTE_FOLLOWERS}`));
            if (rawPrefixMatch?.[1]) {
                const candidate = rawPrefixMatch[1].trim();
                if (candidate.length >= 3 && plainPassage.includes(candidate)) {
                    pushTarget(candidate);
                }
            }
        }
    };

    (Array.isArray(questions) ? questions : [questions]).forEach((q) => {
        if (!q) return;
        inspectQuestionText(q.question || q.paperPrompt || '');
        if (Array.isArray(q.subQuestions)) {
            q.subQuestions.forEach((sq) => inspectQuestionText(sq?.question || ''));
        }
    });

    return targets.sort((a, b) => b.length - a.length);
}

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Safely wraps matching target phrases in `<u>...</u>` inside HTML/text without touching tag attributes or double-wrapping existing `<u>` tags.
 */
export function injectUnderlinesIntoHtml(htmlOrText = '', targets = []) {
    const source = String(htmlOrText || '');
    const list = (Array.isArray(targets) ? targets : []).filter(Boolean);
    if (!source || list.length === 0) return source;

    const pattern = new RegExp(`(${list.map(escapeRegex).join('|')})`, 'g');
    const tokens = source.split(/(<[^>]+>)/g);
    let underlineDepth = 0;
    let skipDepth = 0;

    return tokens.map((token) => {
        if (!token) return '';
        if (token.startsWith('<') && token.endsWith('>')) {
            if (/^<(?:u|ins)\b/i.test(token) || /^<span\b[^>]*text-decoration\s*:\s*underline/i.test(token)) {
                underlineDepth += 1;
            } else if (/^<\/(?:u|ins|span)>/i.test(token) && underlineDepth > 0) {
                underlineDepth = Math.max(0, underlineDepth - 1);
            } else if (/^<(?:rt|rp|style|script)\b/i.test(token)) {
                skipDepth += 1;
            } else if (/^<\/(?:rt|rp|style|script)>/i.test(token) && skipDepth > 0) {
                skipDepth = Math.max(0, skipDepth - 1);
            }
            return token;
        }
        if (underlineDepth > 0 || skipDepth > 0) return token;
        return token.replace(pattern, '<u>$1</u>');
    }).join('');
}

const CIRCLED_MARKER_REGEX = /[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳⑴⑵⑶⑷⑸⑹⑺⑻⑼⑽]+/g;

const stripCircledMarkers = (str = '') => String(str || '').replace(CIRCLED_MARKER_REGEX, '').trim();

const normalizeSentenceForCompare = (htmlOrText = '') => stripTagsKeepingPlainText(htmlOrText)
    .replace(CIRCLED_MARKER_REGEX, '')
    .replace(/[\s\u3000、。,.・「」『』()（）]+/g, '');

/**
 * Extracts underline targets along with their surrounding source sentence contexts
 * so circled markers omitted by AI (`①`, `②`, etc.) can still be matched accurately per sentence.
 */
export function extractSourceUnderlineRules(sourceHtml = '', extraTargets = []) {
    const rawStr = String(sourceHtml || '');
    const rulesMap = new Map();

    const registerRule = (rawTarget, ctxNorm = '') => {
        const cleanRaw = stripTagsKeepingPlainText(rawTarget);
        if (!isMeaningfulUnderlineTarget(cleanRaw)) return;
        const stripped = stripCircledMarkers(cleanRaw);
        if (!rulesMap.has(cleanRaw)) {
            rulesMap.set(cleanRaw, {
                rawTarget: cleanRaw,
                strippedTarget: stripped,
                contextSentencesNorm: []
            });
        }
        if (ctxNorm) {
            const rule = rulesMap.get(cleanRaw);
            if (!rule.contextSentencesNorm.includes(ctxNorm)) {
                rule.contextSentencesNorm.push(ctxNorm);
            }
        }
    };

    const rawSentences = rawStr
        .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .split(/[。！？\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const uRegex = /<(?:u|ins)\b[^>]*>([\s\S]*?)<\/(?:u|ins)>|<span\b[^>]*text-decoration\s*:\s*underline[^>]*>([\s\S]*?)<\/span>/gi;
    rawSentences.forEach((sentHtml) => {
        const sentNorm = normalizeSentenceForCompare(sentHtml);
        uRegex.lastIndex = 0;
        let m;
        while ((m = uRegex.exec(sentHtml)) !== null) {
            const inner = m[1] ?? m[2] ?? '';
            if (inner) registerRule(inner, sentNorm);
        }
    });

    (Array.isArray(extraTargets) ? extraTargets : []).forEach((t) => registerRule(t, ''));

    return Array.from(rulesMap.values()).sort((a, b) => b.rawTarget.length - a.rawTarget.length);
}

/**
 * Injects `<u>...</u>` into a sentence HTML string, restoring omitted circled markers (`①`, `②`)
 * when aligned with its source sentence or when the stripped phrase appears uniquely across sentences.
 */
export function injectUnderlinesIntoSentenceHtml(sentenceHtml = '', rules = [], allSentencePlainTexts = []) {
    const base = String(sentenceHtml || '');
    const list = Array.isArray(rules) ? rules : [];
    if (!base || list.length === 0) return base;

    let result = injectUnderlinesIntoHtml(base, list.map((r) => r.rawTarget));
    const sentNorm = normalizeSentenceForCompare(base);

    list.forEach((rule) => {
        if (!rule.strippedTarget || rule.strippedTarget === rule.rawTarget) return;
        const plainNow = stripTagsKeepingPlainText(result);
        if (plainNow.includes(rule.rawTarget) && result.includes(`<u>${rule.rawTarget}</u>`)) return;

        const matchesContext = rule.contextSentencesNorm.some(
            (ctx) => ctx && sentNorm && (ctx === sentNorm || ctx.includes(sentNorm) || sentNorm.includes(ctx))
        );
        const strippedHits = (allSentencePlainTexts || []).filter((txt) => txt.includes(rule.strippedTarget)).length;
        const isUniqueInPassage = strippedHits === 1;

        if (!matchesContext && !isUniqueInPassage) return;
        if (!plainNow.includes(rule.strippedTarget)) return;

        // Avoid double-wrapping or duplicating marker; match optional marker right before strippedTarget
        const tokens = result.split(/(<[^>]+>)/g);
        let underlineDepth = 0;
        let skipDepth = 0;
        let replaced = false;
        const flexRegex = new RegExp(`(?:${CIRCLED_MARKER_REGEX.source}\\s*)?${escapeRegex(rule.strippedTarget)}`);

        result = tokens.map((token) => {
            if (!token) return '';
            if (token.startsWith('<') && token.endsWith('>')) {
                if (/^<(?:u|ins)\b/i.test(token)) underlineDepth += 1;
                else if (/^<\/(?:u|ins)>/i.test(token) && underlineDepth > 0) underlineDepth -= 1;
                else if (/^<(?:rt|rp|style|script)\b/i.test(token)) skipDepth += 1;
                else if (/^<\/(?:rt|rp|style|script)>/i.test(token) && skipDepth > 0) skipDepth -= 1;
                return token;
            }
            if (replaced || underlineDepth > 0 || skipDepth > 0) return token;
            if (flexRegex.test(token)) {
                replaced = true;
                return token.replace(flexRegex, `<u>${rule.rawTarget}</u>`);
            }
            return token;
        }).join('');
    });

    return result;
}

/**
 * Ensures questions with shared reading/grammar passages have matching `<u>...</u>` marks inside `passage` & `passageData`.
 */
export function syncQuestionsWithPassageUnderlines(questions = []) {
    if (!Array.isArray(questions) || questions.length === 0) return questions;

    const targetsByPassageKey = new Map();
    questions.forEach((q) => {
        if (!q?.passage) return;
        const pKey = stripTagsKeepingPlainText(q.passage).replace(/\s+/g, ' ');
        if (!pKey) return;
        if (!targetsByPassageKey.has(pKey)) targetsByPassageKey.set(pKey, new Set());
        const set = targetsByPassageKey.get(pKey);
        extractUnderlineTargetsFromQuestions([q], q.passage).forEach((t) => set.add(t));
    });

    return questions.map((q) => {
        if (!q?.passage) return q;
        const pKey = stripTagsKeepingPlainText(q.passage).replace(/\s+/g, ' ');
        const targets = Array.from(targetsByPassageKey.get(pKey) || []).sort((a, b) => b.length - a.length);
        if (targets.length === 0) return q;

        const nextPassage = injectUnderlinesIntoHtml(q.passage, targets);
        let nextPd = q.passageData;
        if (nextPd && Array.isArray(nextPd.sentences)) {
            const rules = extractSourceUnderlineRules(nextPassage, targets);
            const allPlains = nextPd.sentences.map((s) => stripTagsKeepingPlainText(s?.jp || s?.rawJp || ''));
            nextPd = {
                ...nextPd,
                sentences: nextPd.sentences.map((s) => (
                    s?.jp ? { ...s, jp: injectUnderlinesIntoSentenceHtml(s.jp, rules, allPlains) } : s
                ))
            };
        }
        if (nextPassage === q.passage && nextPd === q.passageData) return q;
        return {
            ...q,
            passage: nextPassage,
            ...(nextPd ? { passageData: nextPd } : {})
        };
    });
}

/**
 * Updates `passage` HTML across every question index in a shared reading cluster and preserves
 * user-edited `<u>...</u>` underlines inside `passageData.sentences[].jp` (replacing stripped sentences cleanly).
 */
export function applyEditedPassageToClusterSections(sections = [], sectionIdx = 0, questionIndices = [], nextPassageHtml = '') {
    const updatedSections = JSON.parse(JSON.stringify(sections || []));
    const targetSection = updatedSections[sectionIdx];
    if (!targetSection || !Array.isArray(targetSection.questions)) return updatedSections;

    const nextHtml = String(nextPassageHtml || '').trim();
    const rules = extractSourceUnderlineRules(nextHtml);
    const preservedBlock = preserveSafeInlinePassageHtmlWithBlocks(nextHtml);
    const cleanJp = cleanHtmlText(preservedBlock);

    (questionIndices || []).forEach((qi) => {
        const q = targetSection.questions[qi];
        if (!q) return;
        q.passage = nextHtml;
        if (q.passageData && Array.isArray(q.passageData.sentences)) {
            const strippedSentences = q.passageData.sentences.map((s) => (
                s ? stripTagsKeepingPlainText(String(s.jp || s.rawJp || '').replace(/<\/?u>/gi, '')).trim() : ''
            ));
            q.passageData = {
                ...q.passageData,
                japanese: preservedBlock || cleanJp,
                rawJapanese: cleanJp,
                sentences: q.passageData.sentences.map((s, sIdx) => {
                    if (!s) return s;
                    const baseClean = strippedSentences[sIdx];
                    const syncedJp = rules.length > 0
                        ? injectUnderlinesIntoSentenceHtml(baseClean, rules, strippedSentences)
                        : baseClean;
                    return {
                        ...s,
                        jp: syncedJp,
                        rawJp: cleanHtmlText(syncedJp) || baseClean
                    };
                })
            };
        }
    });

    return updatedSections;
}

/**
 * Strips scraper artifacts and cleans explanation text
 */
export function cleanRawExplanationText(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let text = raw
        .replace(/\r/g, '')
        // Remove scraper junk tabs and legacy headers
        .replace(/^[ \t]*Tóm tắt[ \t]*\n+[ \t]*Dịch[ \t]*\n+[ \t]*Hint[ \t]*\n+[ \t]*Memo[ \t]*/i, '')
        .replace(/^[ \t]*Tóm tắt\s*Dịch\s*Hint\s*Memo\s*Từ vựng tổng\s*→?\s*/i, '')
        .replace(/^[ \t]*GIẢI THÍCH ĐÁP ÁN:?[ \t]*/i, '')
        .replace(/^[ \t]*❇[ \t]*TỔNG KẾT NGỮ PHÁP[ \t]*/i, '')
        .replace(/\(Đáp án đúng\s*\)/gi, '')
        .replace(/ĐÁP ÁN\s*:\s*[1-4A-D]/gi, '')
        // Clean excessive tabs and lines
        .replace(/\t+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    return text;
}

/**
 * Parses vocabulary list from explanation text
 * Formats supported:
 * 1. ⊳【Từ Kanji】・kana : nghĩa
 * 2. 📖 Từ vựng... \n • từ (đọc): nghĩa
 * 3. • từ: nghĩa
 */
export function extractVocabList(text) {
    if (!text) return [];
    const vocabList = [];
    const seen = new Set();

    // Pattern 1: ⊳【Từ Kanji】・kana : nghĩa
    const p1Regex = /⊳\s*【([^】]+)】(?:\s*[・:]\s*([^\s:：]+))?\s*[:：]\s*([^\n\r]+)/g;
    let m;
    while ((m = p1Regex.exec(text)) !== null) {
        const kanji = m[1].trim();
        const reading = (m[2] || '').trim();
        const meaning = m[3].trim();
        const key = `${kanji}-${reading}`;
        if (!seen.has(key) && kanji.length > 0) {
            seen.add(key);
            vocabList.push({
                w: kanji,
                read: reading || kanji,
                vi: meaning
            });
        }
    }

    // Pattern 2: • Kanji (reading): nghĩa OR • Từ: nghĩa (only at start of line or bullet)
    const p2Regex = /(?:^|\n)[ \t]*[•・*]\s*([^\s:：(（\n]+)(?:\s*[（(]([^)）]+)[)）])?\s*[:：]\s*([^\n\r]+)/g;
    while ((m = p2Regex.exec(text)) !== null) {
        const kanji = m[1].trim();
        const reading = (m[2] || '').trim();
        const meaning = m[3].trim();

        // Avoid capturing grammar labels, numbers, or header markers
        if (['Ý nghĩa', 'Cấu trúc', 'Cách dùng', 'Ví dụ', 'Lý do đúng', 'Lý do sai', 'Trích dẫn', 'Dịch', 'Mẹo', 'reading'].includes(kanji)) {
            continue;
        }

        const key = `${kanji}-${reading}`;
        if (!seen.has(key) && kanji.length > 0) {
            seen.add(key);
            vocabList.push({
                w: kanji,
                read: reading || kanji,
                vi: meaning
            });
        }
    }

    return vocabList;
}

/**
 * Parses grammar points from explanation text
 * Format: 【〜...】 with Ý nghĩa, Cấu trúc, Cách dùng, ví dụ
 */
export function extractGrammarPoints(text) {
    if (!text) return [];
    const grammarPoints = [];
    const grammarRegex = /【([〜~][^】]+)】([\s\S]*?)(?=(?:【[〜~]|✅|❌|❇|【問|📖|$))/g;
    let m;
    while ((m = grammarRegex.exec(text)) !== null) {
        const point = m[1].trim();
        const body = m[2].trim();

        const meaningMatch = body.match(/[–-]\s*Ý nghĩa\s*[:：]\s*([^\n\r]+)/i);
        const structMatch = body.match(/[–-]\s*Cấu trúc\s*[:：]\s*([^\n\r]+)/i);
        const usageMatch = body.match(/[–-]\s*Cách dùng\s*[:：]\s*([^\n\r]+)/i);

        const examples = [];
        const exRegex = /・([^\n\r]+)/g;
        let em;
        while ((em = exRegex.exec(body)) !== null) {
            const ex = em[1].trim();
            if (ex && !ex.includes(' : ') && !ex.includes(' :')) {
                examples.push(ex);
            }
        }

        grammarPoints.push({
            point,
            meaning: meaningMatch ? meaningMatch[1].trim() : '',
            structure: structMatch ? structMatch[1].trim() : '',
            usage: usageMatch ? usageMatch[1].trim() : '',
            examples
        });
    }
    return grammarPoints;
}

/**
 * Parses sentence translations from explanation text
 */
export function extractExplanationSentences(text, grammarPoints = [], vocabList = []) {
    if (!text) return [];
    const sentences = [];
    const sentenceRegex = /►\s*([^\n\r]+)\n+([\s\S]*?)(?=(?:►|✅|❌|❇|【問|📖|💡|$))/g;
    let m;
    while ((m = sentenceRegex.exec(text)) !== null) {
        const jpLine = m[1].trim();
        const rest = m[2].trim();

        // Strict filter against question stems, option explanations, headers, and scrapers
        if (
            /^[1-4A-D][.．]/.test(jpLine) ||
            /^[①②③④]/.test(jpLine) ||
            /^[✅❌❇✔✖]/.test(jpLine) ||
            /【(問|Câu hỏi|Giải thích|ĐÁP ÁN)/i.test(jpLine) ||
            jpLine.includes('Trích dẫn:') ||
            jpLine.includes('Lý do đúng:') ||
            jpLine.includes('Lý do sai:') ||
            jpLine.includes('GIẢI THÍCH') ||
            /\?$/.test(jpLine) ||
            /([？\?]|どれか|何か|合っているものは)/.test(jpLine)
        ) {
            continue;
        }

        const viLines = rest.split('\n')
            .map(l => l.trim())
            .filter(l => l && !l.startsWith('–') && !l.startsWith('【') && !l.startsWith('⊳') && !l.startsWith('・') && !l.startsWith('•') && !l.startsWith('(') && !l.startsWith('✅') && !l.startsWith('❌'));
        const vi = viLines.join(' ').trim();

        const readMatch = rest.match(/\(([^)]+)\)/);
        const reading = readMatch ? readMatch[1].trim() : '';

        if (jpLine.length > 2) {
            sentences.push({
                jp: jpLine,
                rawJp: jpLine,
                vi: vi,
                reading: reading,
                grammar: grammarPoints.filter(g => jpLine.includes(g.point.replace(/[〜~()（）]/g, ''))),
                vocab: vocabList.filter(v => jpLine.includes(v.w))
            });
        }
    }
    return sentences;
}

/**
 * Comprehensive parser for JLPT explanations
 */
export function parseJlptExplanation(rawText, options = [], correctIndex = -1) {
    if (!rawText || typeof rawText !== 'string') {
        return {
            summary: '',
            mainAnalysis: '',
            correctReason: '',
            correctQuote: '',
            correctTranslation: '',
            wrongReasons: [],
            grammarPoints: [],
            vocabList: [],
            sentences: [],
            tips: '',
            translation: '',
            detailedExplanation: '',
            rawCleanText: '',
            isStructured: false
        };
    }

    let text = cleanRawExplanationText(rawText);
    const vocabList = extractVocabList(text);
    const grammarPoints = extractGrammarPoints(text);
    const sentences = extractExplanationSentences(text, grammarPoints, vocabList);

    // 1. Extract Tips
    let tips = '';
    const tipsMatch = text.match(/(?:💡\s*Mẹo làm bài|Mẹo làm bài|💡\s*Mẹo ghi nhớ|Mẹo ghi nhớ|💡\s*Lưu ý|Lưu ý ngữ pháp|Bí quyết & Mẹo làm bài nhanh|💡\s*BÍ QUYẾT & MẸO LÀM BÀI NHANH|Mẹo tránh bẫy)\s*[:：]\s*([\s\S]*?)(?=(?:📖|📌|❇|$))/i);
    if (tipsMatch) {
        tips = tipsMatch[1].trim();
        text = text.replace(tipsMatch[0], '').trim();
    }

    // 2. Extract Detailed Explanation Block ("📖 Căn cứ & Giải thích chi tiết:")
    let detailedExplanation = '';
    const detailMatch = text.match(/(?:📖\s*Căn cứ\s*(?:&|và)\s*Giải thích chi tiết|Căn cứ\s*(?:&|và)\s*Giải thích chi tiết)\s*[:：]\s*([\s\S]*?)(?=(?:📌|💡|📖\s*Dịch|📖\s*Từ vựng|❇|$))/i);
    if (detailMatch) {
        detailedExplanation = detailMatch[1].trim();
        text = text.replace(detailMatch[0], '').trim();
    }

    // 3. Extract Option Analysis ("📌 Phân tích các phương án:")
    let whyLines = [];
    const whyBlockMatch = text.match(/(?:📌\s*Phân tích các phương án|Phân tích các phương án)\s*[:：]\s*([\s\S]*?)(?=(?:📖|💡|❇|$))/i);
    if (whyBlockMatch) {
        const block = whyBlockMatch[1].trim();
        whyLines = block.split(/\n+/).map(l => l.trim()).filter(Boolean);
        text = text.replace(whyBlockMatch[0], '').trim();
    }

    // 4. Extract Quote ("📖 Trích dẫn: 「...」")
    let quote = '';
    const quoteMatch = text.match(/(?:📖\s*Trích dẫn|Trích dẫn)\s*[:：]\s*(?:「([^」]+)」|([^\n\r–-]+))/i);
    if (quoteMatch) {
        quote = (quoteMatch[1] || quoteMatch[2]).trim();
        text = text.replace(quoteMatch[0], '').trim();
    }

    // 5. Extract Option breakdown blocks (✅ and ❌ with 【問...】)
    const optionBlocks = [];
    const optRegex = /(✅|❌)\s*【問\s*(\d+)\s*[:：]\s*(\d+)】([\s\S]*?)(?=(?:✅|❌|❇\s*TỔNG|📖|💡|$))/g;
    let oMatch;
    while ((oMatch = optRegex.exec(text)) !== null) {
        const isCheckmark = oMatch[1] === '✅';
        const optNum = parseInt(oMatch[3], 10);
        const optBody = oMatch[4].trim();

        const reasonMatch = optBody.match(/[–-]\s*Lý do (?:đúng|sai)\s*[:：]\s*([^\n\r]+)/i);
        const optQuoteMatch = optBody.match(/Trích dẫn\s*[:：]\s*(?:「([^」]+)」|([^\n\r–-]+))/i);
        const transMatch = optBody.match(/►\s*([^\n\r]+)/);

        const rawOptText = optBody.split(/(?:Trích dẫn|Lý do|Dịch|–|-|►)/i)[0].trim();

        let matchedIdx = -1;
        if (Array.isArray(options) && options.length > 0) {
            const cleanSnip = rawOptText.replace(/<[^>]*>/g, '').replace(/[\s\u3000\.\(\)（）]/g, '');
            matchedIdx = options.findIndex((optStr) => {
                const cleanOpt = String(optStr).replace(/<[^>]*>/g, '').replace(/[\s\u3000\.\(\)（）]/g, '');
                if (!cleanOpt || !cleanSnip) return false;
                return cleanOpt === cleanSnip || cleanOpt.includes(cleanSnip) || cleanSnip.includes(cleanOpt);
            });
        }

        const finalIdx = matchedIdx >= 0 ? matchedIdx : (optNum - 1);
        const optLetter = finalIdx >= 0 && finalIdx < 26 ? String.fromCharCode(65 + finalIdx) : '';
        const isCorrect = correctIndex >= 0 ? (finalIdx === correctIndex) : isCheckmark;

        const reason = reasonMatch ? reasonMatch[1].trim() : '';
        const optQuote = optQuoteMatch ? (optQuoteMatch[1] || optQuoteMatch[2]).trim() : '';
        const translation = transMatch ? transMatch[1].trim() : '';

        optionBlocks.push({
            isCorrect,
            idx: finalIdx,
            optLetter,
            optText: rawOptText,
            reason: reason,
            quote: optQuote,
            translation: translation,
            rawBody: optBody
        });
    }

    // 6. Extract numbered circled distractors ①, ②, ③, ④
    const circledWrongReasons = [];
    const circledRegex = /([①②③④]|\([1-4]\)|選択肢\s*[0-4]|Phương án\s*[A-D1-4]|Đáp án\s*[A-D1-4])\s*[:：]?\s*([\s\S]*?)(?=(?:[①②③④]|\([1-4]\)|選択肢\s*[0-4]|Phương án\s*[A-D1-4]|Đáp án\s*[A-D1-4]|📖|💡|❇|$))/g;
    let cMatch;
    while ((cMatch = circledRegex.exec(text)) !== null) {
        const marker = cMatch[1];
        let body = cMatch[2].trim();

        let fallbackIdx = -1;
        if (marker.includes('①') || marker.includes('(1)') || marker.includes('1') || marker.includes('A')) fallbackIdx = 0;
        else if (marker.includes('②') || marker.includes('(2)') || marker.includes('2') || marker.includes('B')) fallbackIdx = 1;
        else if (marker.includes('③') || marker.includes('(3)') || marker.includes('3') || marker.includes('C')) fallbackIdx = 2;
        else if (marker.includes('④') || marker.includes('(4)') || marker.includes('4') || marker.includes('D')) fallbackIdx = 3;

        body = body.split(/\n[•・\-]|\n📖|\n💡|\n❇/)[0].trim();

        let matchedIdx = -1;
        if (Array.isArray(options) && options.length > 0) {
            const cleanBody = body.replace(/<[^>]*>/g, '').replace(/[\s\u3000\.\(\)（）]/g, '');
            matchedIdx = options.findIndex((optStr) => {
                const cleanOpt = String(optStr).replace(/<[^>]*>/g, '').replace(/[\s\u3000\.\(\)（）]/g, '');
                if (!cleanOpt) return false;
                return cleanBody.includes(cleanOpt) || cleanOpt.includes(cleanBody);
            });
        }

        const finalIdx = matchedIdx >= 0 ? matchedIdx : fallbackIdx;
        const optLetter = finalIdx >= 0 && finalIdx < 26 ? String.fromCharCode(65 + finalIdx) : marker;
        const isCorrect = correctIndex >= 0 ? (finalIdx === correctIndex) : false;

        if (body.length > 2) {
            circledWrongReasons.push({
                idx: finalIdx,
                option: optLetter,
                text: body,
                isCorrect
            });
        }
    }

    // 7. Extract Translation
    let translation = '';
    const transMatch = text.match(/(?:📖\s*Dịch câu hỏi|Dịch câu hỏi|📖\s*Dịch bài đọc|Dịch nghĩa|Bản dịch|📖\s*Dịch)\s*[:：]\s*([\s\S]*?)(?=(?:📌|💡|📖\s*Căn cứ|📖\s*Trích dẫn|📖\s*Từ vựng|❇|$))/i);
    if (transMatch) {
        translation = transMatch[1].trim();
    } else if (sentences.length > 0) {
        translation = sentences.map(s => s.vi).filter(Boolean).join(' ');
    }

    // 8. Extract Verdict / Correct Reason
    let correctReason = '';
    const correctMatch = text.match(/(?:✅\s*(?:Lựa chọn chính xác|Đáp án đúng|Lựa chọn đúng))\s*[:：]?\s*([\s\S]*?)(?=(?:📖|📌|💡|❇|$))/i);
    if (correctMatch) {
        correctReason = correctMatch[1].trim();
    } else {
        const correctBlock = optionBlocks.find(o => o.isCorrect);
        if (correctBlock) {
            correctReason = correctBlock.reason;
            if (!quote && correctBlock.quote) quote = correctBlock.quote;
        } else {
            const genReasonMatch = text.match(/[–-]\s*Lý do đúng\s*[:：]\s*([^\n\r]+)/i);
            if (genReasonMatch) correctReason = genReasonMatch[1].trim();
            else correctReason = text.split(/(?:Trích dẫn|Phân tích|Căn cứ|\n\n)/i)[0].trim();
        }
    }

    correctReason = correctReason
        .replace(/^\([a-d1-4]\)\s*[^\n]*\n+(?=[–-]|Lý do)/i, '')
        .replace(/(?:Trích dẫn|Phân tích|Căn cứ)[\s\S]*$/i, '')
        .trim();

    // 9. Resolve Wrong Reasons
    const wrongReasons = [];
    if (whyLines.length > 0) {
        const wrongOptIndices = options.map((_, i) => i).filter(i => i !== correctIndex);
        const assignedIndices = new Set();
        const parsedLines = [];

        whyLines.forEach(line => {
            const m = line.match(/^([✗xX✓vV✔\-])\s*(?:\(([a-d1-4])\)|\b([a-d1-4])\b|[①②③④])\s*[:：\.]?\s*([\s\S]*)$/i);
            if (m) {
                const marker = m[1];
                const letter = (m[2] || m[3] || '').toLowerCase();
                const body = m[4].trim();
                const isCheck = ['✓', 'v', 'V', '✔'].includes(marker) || /^Đúng/i.test(body);
                if (!isCheck) {
                    parsedLines.push({ letter, body });
                }
            }
        });

        parsedLines.forEach(pl => {
            let matchedIdx = -1;
            let letterIdx = -1;
            if (pl.letter === 'a' || pl.letter === '1') letterIdx = 0;
            else if (pl.letter === 'b' || pl.letter === '2') letterIdx = 1;
            else if (pl.letter === 'c' || pl.letter === '3') letterIdx = 2;
            else if (pl.letter === 'd' || pl.letter === '4') letterIdx = 3;

            if (wrongOptIndices.includes(letterIdx) && !assignedIndices.has(letterIdx)) {
                matchedIdx = letterIdx;
            } else {
                const nextFree = wrongOptIndices.find(idx => !assignedIndices.has(idx));
                if (nextFree !== undefined) matchedIdx = nextFree;
            }

            if (matchedIdx >= 0) {
                assignedIndices.add(matchedIdx);
                wrongReasons.push({
                    idx: matchedIdx,
                    option: String.fromCharCode(65 + matchedIdx),
                    text: pl.body
                });
            }
        });
    } else if (optionBlocks.length > 0) {
        const filtered = optionBlocks.filter(o => !o.isCorrect && (correctIndex < 0 || o.idx !== correctIndex));
        filtered.forEach(wb => {
            wrongReasons.push({
                idx: wb.idx,
                option: wb.optLetter,
                text: wb.reason || wb.translation || 'Phương án này không phù hợp với nội dung bài đọc/ngữ pháp.',
                quote: wb.quote,
                translation: wb.translation
            });
        });
    } else if (circledWrongReasons.length > 0) {
        const filtered = circledWrongReasons.filter(cw => !cw.isCorrect && (correctIndex < 0 || cw.idx !== correctIndex));
        filtered.forEach(cw => {
            wrongReasons.push({
                idx: cw.idx,
                option: cw.option,
                text: cw.text
            });
        });
    }

    wrongReasons.sort((a, b) => a.idx - b.idx);

    const isStructured = !!(
        correctReason || 
        wrongReasons.length > 0 || 
        grammarPoints.length > 0 || 
        vocabList.length > 0 || 
        sentences.length > 0 || 
        tips || 
        detailedExplanation ||
        translation
    );

    return {
        summary: correctReason || translation || '',
        mainAnalysis: detailedExplanation || correctReason,
        correctReason,
        correctQuote: quote,
        correctTranslation: translation,
        wrongReasons,
        grammarPoints,
        vocabList,
        sentences,
        tips,
        translation,
        detailedExplanation,
        rawCleanText: text,
        isStructured
    };
}

const preserveSafeInlinePassageHtmlWithBlocks = (rawSource = '') => {
    const blockPreserved = String(rawSource || '')
        .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(?:td|th)>/gi, ' · ');
    return preserveSafeInlinePassageHtml(blockPreserved);
};

/**
 * Normalizes pre-generated passageData fields so InteractiveReadingPassage and SentenceBreakdownModal
 * share a consistent schema (`jp`, `rawJp`, `vi`, `vocab`, `grammar`, `vocabList`, `grammarPoints`).
 */
const normalizeStructuredPassageData = (existingPassageData, rawPassageHtml = '') => {
    const sourceHtml = rawPassageHtml || existingPassageData?.japanese || existingPassageData?.rawJapanese || '';
    const cleanPassage = cleanHtmlText(sourceHtml);
    const preservedHtml = preserveSafeInlinePassageHtmlWithBlocks(sourceHtml);
    const underlineRules = extractSourceUnderlineRules(sourceHtml);
    const filteredSentences = (existingPassageData.sentences || []).filter((s) => s && (s.jp || s.rawJp));
    const allSentencePlains = filteredSentences.map((s) => stripTagsKeepingPlainText(s.jp || s.rawJp || ''));

    const normalizedSentences = filteredSentences.map((s) => {
        const rawSentenceHtml = String(s.jp || s.rawJp || '').trim();
        const jpText = injectUnderlinesIntoSentenceHtml(rawSentenceHtml, underlineRules, allSentencePlains);
            const vocab = Array.isArray(s.vocab)
                ? s.vocab
                    .filter((v) => v && v.w)
                    .map((v) => ({
                        w: String(v.w || '').trim(),
                        read: String(v.read || v.w || '').trim(),
                        vi: String(v.vi || v.meaning || '').trim()
                    }))
                : [];
            const grammar = Array.isArray(s.grammar)
                ? s.grammar
                    .filter((g) => g && g.point)
                    .map((g) => {
                        const meaning = String(g.vi || g.meaning || '').trim();
                        return {
                            point: String(g.point || '').trim(),
                            vi: meaning,
                            meaning,
                            structure: String(g.structure || '').trim()
                        };
                    })
                : [];
            return {
                jp: jpText,
                rawJp: String(s.rawJp || jpText).replace(/<\/?[^>]+(>|$)/g, '').trim(),
                vi: String(s.vi || '').trim(),
                reading: String(s.reading || '').trim(),
                vocab,
                grammar
            };
        });

    const vocabList = Array.isArray(existingPassageData.vocabList) && existingPassageData.vocabList.length > 0
        ? existingPassageData.vocabList
        : (() => {
            const seen = new Set();
            const merged = [];
            normalizedSentences.forEach((s) => {
                (s.vocab || []).forEach((v) => {
                    const key = `${v.w}_${v.read}`;
                    if (!seen.has(key) && v.vi) {
                        seen.add(key);
                        merged.push(v);
                    }
                });
            });
            return merged;
        })();

    return {
        title: String(existingPassageData.title || 'Đọc hiểu chuyên sâu').trim(),
        titleVi: String(existingPassageData.titleVi || '').trim(),
        japanese: preservedHtml || cleanPassage,
        rawJapanese: cleanPassage,
        vietnamese: String(existingPassageData.vietnamese || '').trim(),
        sentences: normalizedSentences,
        grammarPoints: Array.isArray(existingPassageData.grammarPoints) ? existingPassageData.grammarPoints : [],
        vocabList
    };
};

/**
 * Splits Japanese text cleanly into sentence segments while keeping balanced `<u>...</u>` tags if a highlight spans across sentences.
 */
const balanceUnderlineTagsAcrossSegments = (segments = []) => {
    let openUnderline = false;
    return segments.map((seg) => {
        let s = seg;
        if (openUnderline && !s.startsWith('<u>')) {
            s = `<u>${s}`;
        }
        const opens = (s.match(/<u>/gi) || []).length;
        const closes = (s.match(/<\/u>/gi) || []).length;
        if (opens > closes) {
            openUnderline = true;
            return `${s}</u>`;
        }
        if (closes > opens) {
            openUnderline = false;
            return s;
        }
        if (openUnderline && closes === opens && !s.includes('<u>')) {
            openUnderline = false;
        }
        return s;
    });
};

/**
 * Builds interactive passageData for any reading passage dynamically
 */
export function buildInteractivePassageData(passageHtmlOrText, explanationText = '', existingPassageData = null) {
    if (existingPassageData && Array.isArray(existingPassageData.sentences) && existingPassageData.sentences.length > 0) {
        return normalizeStructuredPassageData(existingPassageData, passageHtmlOrText);
    }

    const rawSource = String(passageHtmlOrText || existingPassageData?.japanese || existingPassageData?.rawJapanese || '');
    const preservedPassageHtml = preserveSafeInlinePassageHtmlWithBlocks(rawSource);
    const cleanPassage = cleanHtmlText(preservedPassageHtml);
    if (!cleanPassage && !explanationText) return null;

    const parsedExp = parseJlptExplanation(explanationText);
    const expSentences = parsedExp?.sentences || [];
    const grammarPoints = parsedExp?.grammarPoints || [];
    const vocabList = parsedExp?.vocabList || [];

    let sentences = [];

    if (preservedPassageHtml) {
        // Split preservedPassageHtml by paragraphs / sentences while keeping inline `<u>...</u>` formatting
        const lines = preservedPassageHtml.split(/\n+/).map(l => l.trim()).filter(Boolean);
        const rawSegments = [];

        lines.forEach(line => {
            const rawSentences = line.split(/([。！？]+)/).filter(Boolean);
            for (let i = 0; i < rawSentences.length; i += 2) {
                const sText = (rawSentences[i] + (rawSentences[i + 1] || '')).trim();
                if (sText.length > 0) {
                    rawSegments.push(sText);
                }
            }
        });

        const passageSegments = balanceUnderlineTagsAcrossSegments(rawSegments);

        sentences = passageSegments.map((seg) => {
            const segPlain = cleanHtmlText(seg);
            const matched = expSentences.find(s => {
                const sClean = s.rawJp.replace(/[\s\u3000]+/g, '');
                const segClean = segPlain.replace(/[\s\u3000]+/g, '');
                return sClean === segClean || sClean.includes(segClean) || segClean.includes(sClean);
            });

            return {
                jp: seg,
                rawJp: segPlain,
                vi: matched ? matched.vi : '',
                reading: matched ? matched.reading : '',
                grammar: grammarPoints.filter(g => segPlain.includes(g.point.replace(/[〜~()（）]/g, ''))),
                vocab: vocabList.filter(v => segPlain.includes(v.w))
            };
        });
    } else if (expSentences.length > 0) {
        sentences = expSentences;
    }

    return {
        title: existingPassageData?.title || 'Đọc hiểu chuyên sâu',
        titleVi: existingPassageData?.titleVi || '',
        japanese: preservedPassageHtml || cleanPassage,
        rawJapanese: cleanPassage,
        vietnamese: parsedExp?.translation || existingPassageData?.vietnamese || '',
        sentences: sentences,
        grammarPoints: grammarPoints,
        vocabList: vocabList
    };
}

const PASSAGE_SKIP_INLINE_SPLIT_TAGS = new Set(['style', 'script', 'svg', 'option', 'textarea', 'table']);
const PASSAGE_ATOMIC_RUBY_TAGS = new Set(['ruby', 'rt', 'rp']);
const PASSAGE_BLOCK_BOUNDARY_TAGS = new Set([
    'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'ul', 'ol',
    'blockquote', 'section', 'article', 'header', 'footer', 'hr', 'br', 'tr', 'td', 'th'
]);
const PASSAGE_REOPENABLE_INLINE_TAGS = new Set(['u', 'ins', 'b', 'strong', 'em', 'i', 'mark', 'span', 'small']);

const findMatchingSentenceIndex = (corePlainNorm, normalizedSentences, cursorIdx = 0) => {
    if (!corePlainNorm || corePlainNorm.length < 2 || !Array.isArray(normalizedSentences) || normalizedSentences.length === 0) {
        return -1;
    }

    const searchExact = (from, to) => {
        for (let i = from; i < to; i++) {
            if (normalizedSentences[i]?.norm === corePlainNorm) return i;
        }
        return -1;
    };

    let found = searchExact(cursorIdx, normalizedSentences.length);
    if (found < 0 && cursorIdx > 0) found = searchExact(0, cursorIdx);
    if (found >= 0) return found;

    // Containment fallback only for meaningful prose phrases (>= 6 normalized chars), preventing false hits on "A", "B", "(1)", etc.
    if (corePlainNorm.length < 6) return -1;

    const matchesContainment = (entryNorm) => {
        if (!entryNorm || entryNorm.length < 6) return false;
        if (!entryNorm.includes(corePlainNorm) && !corePlainNorm.includes(entryNorm)) return false;
        const minLen = Math.min(entryNorm.length, corePlainNorm.length);
        const maxLen = Math.max(entryNorm.length, corePlainNorm.length);
        return minLen >= 10 || (minLen / maxLen) >= 0.35;
    };

    for (let i = cursorIdx; i < normalizedSentences.length; i++) {
        if (matchesContainment(normalizedSentences[i]?.norm)) return i;
    }
    for (let i = 0; i < cursorIdx; i++) {
        if (matchesContainment(normalizedSentences[i]?.norm)) return i;
    }
    return -1;
};

/**
 * Annotates an original reading passage HTML string in-place so every sentence becomes clickable
 * (`<span data-sentence-idx="i" class="jlpt-sent">...</span>`) while keeping 100% of original
 * newlines (`\n`, `\n\n`), headings (`A`, `B`), `<p>`, `<br/>`, `<ruby>`, and `<u>` layout identical to preview.
 */
export function buildAnnotatedInteractivePassageHtml(sourceHtml = '', sentences = [], activeSentenceIdx = null) {
    const raw = String(sourceHtml || '');
    if (!raw || !Array.isArray(sentences) || sentences.length === 0) return raw;

    const normalizedSentences = sentences.map((s) => ({
        norm: normalizeSentenceForCompare(s?.rawJp || s?.jp || '')
    }));

    const tokens = raw.split(/(<[^>]+>)/g);
    const outParts = [];
    let chunkHtmlParts = [];
    const skipStack = [];
    const openInlineStack = [];
    let rubyDepth = 0;
    let cursorIdx = 0;

    const buildOpenTag = (entry) => `<${entry.name}${entry.attrs || ''}>`;

    const flushCandidateChunk = (closeOpenInlineForSplit = false) => {
        if (chunkHtmlParts.length === 0) return;
        const rawChunk = chunkHtmlParts.join('');
        chunkHtmlParts = [];

        if (!rawChunk) return;
        const leadMatch = rawChunk.match(/^([\s\u3000]*)/);
        const trailMatch = rawChunk.match(/([\s\u3000]*)$/);
        const leadingWs = leadMatch?.[1] || '';
        const trailingWs = trailMatch?.[1] || '';
        let coreHtml = rawChunk.slice(leadingWs.length, rawChunk.length - trailingWs.length);

        if (!coreHtml) {
            outParts.push(rawChunk);
            return;
        }

        let reopenTagsHtml = '';
        if (closeOpenInlineForSplit && openInlineStack.length > 0) {
            for (let i = openInlineStack.length - 1; i >= 0; i--) {
                coreHtml += `</${openInlineStack[i].name}>`;
            }
            reopenTagsHtml = openInlineStack.map(buildOpenTag).join('');
        }

        const corePlainNorm = normalizeSentenceForCompare(coreHtml);
        const sentIdx = findMatchingSentenceIndex(corePlainNorm, normalizedSentences, cursorIdx);

        if (sentIdx >= 0) {
            cursorIdx = sentIdx;
            const activeCls = activeSentenceIdx === sentIdx ? ' jlpt-sent-active' : '';
            outParts.push(`${leadingWs}<span data-sentence-idx="${sentIdx}" class="jlpt-sent${activeCls}">${coreHtml}</span>${trailingWs}`);
        } else {
            outParts.push(`${leadingWs}${coreHtml}${trailingWs}`);
        }

        if (reopenTagsHtml) {
            chunkHtmlParts.push(reopenTagsHtml);
        }
    };

    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
        const token = tokens[tIdx];
        if (!token) continue;

        if (token.startsWith('<') && token.endsWith('>')) {
            const tagMatch = token.match(/^<\s*(\/?)\s*([a-z0-9-]+)([\s\S]*?)(\/?)\s*>$/i);
            const isClosing = Boolean(tagMatch?.[1]);
            const tagName = (tagMatch?.[2] || '').toLowerCase();
            const tagAttrs = tagMatch?.[3] || '';
            const isSelfClosing = Boolean(tagMatch?.[4]) || tagName === 'br' || tagName === 'hr' || tagName === 'img';

            if (PASSAGE_SKIP_INLINE_SPLIT_TAGS.has(tagName)) {
                if (!isClosing && !isSelfClosing) {
                    if (skipStack.length === 0) flushCandidateChunk(true);
                    skipStack.push(tagName);
                } else if (isClosing && skipStack.length > 0) {
                    const lastIdx = skipStack.lastIndexOf(tagName);
                    if (lastIdx >= 0) skipStack.splice(lastIdx, 1);
                }
                outParts.push(token);
                continue;
            }

            if (skipStack.length > 0) {
                outParts.push(token);
                continue;
            }

            if (PASSAGE_ATOMIC_RUBY_TAGS.has(tagName)) {
                if (!isClosing && !isSelfClosing) rubyDepth += 1;
                else if (isClosing && rubyDepth > 0) rubyDepth -= 1;
                chunkHtmlParts.push(token);
                continue;
            }

            if (PASSAGE_BLOCK_BOUNDARY_TAGS.has(tagName)) {
                flushCandidateChunk(true);
                outParts.push(token);
                continue;
            }

            if (PASSAGE_REOPENABLE_INLINE_TAGS.has(tagName) && !isSelfClosing) {
                if (!isClosing) {
                    openInlineStack.push({ name: tagName, attrs: tagAttrs });
                } else {
                    const idx = openInlineStack.map((e) => e.name).lastIndexOf(tagName);
                    if (idx >= 0) openInlineStack.splice(idx, 1);
                }
            }
            chunkHtmlParts.push(token);
            continue;
        }

        if (skipStack.length > 0) {
            outParts.push(token);
            continue;
        }

        const lineParts = token.split(/(\n)/g);
        for (let pIdx = 0; pIdx < lineParts.length; pIdx++) {
            const part = lineParts[pIdx];
            if (!part) continue;
            if (part === '\n') {
                flushCandidateChunk(true);
                outParts.push('\n');
                continue;
            }

            if (rubyDepth > 0) {
                chunkHtmlParts.push(part);
                continue;
            }

            const pieces = part.split(/([^。！？]+[。！？]+[」』）)"']*)/g).filter(Boolean);
            for (let sIdx = 0; sIdx < pieces.length; sIdx++) {
                const piece = pieces[sIdx];
                chunkHtmlParts.push(piece);
                const endsSentence = /[。！？]+[」』）)"']*$/.test(piece);
                if (!endsSentence) continue;

                // If sentence punctuation sits immediately before closing its inline wrapper (e.g. `<u>そうだ。</u>`),
                // pull consecutive closing inline tags into this same chunk so underlines wrap cleanly inside one span.
                const isLastPieceInText = sIdx === pieces.length - 1 && pIdx === lineParts.length - 1;
                if (isLastPieceInText && openInlineStack.length > 0) {
                    while (tIdx + 1 < tokens.length) {
                        const nextTok = tokens[tIdx + 1];
                        const closeM = nextTok?.match(/^<\s*\/\s*([a-z0-9-]+)\s*>$/i);
                        const closeName = closeM?.[1]?.toLowerCase() || '';
                        if (closeName && PASSAGE_REOPENABLE_INLINE_TAGS.has(closeName) && openInlineStack.some((e) => e.name === closeName)) {
                            tIdx += 1;
                            const stackIdx = openInlineStack.map((e) => e.name).lastIndexOf(closeName);
                            if (stackIdx >= 0) openInlineStack.splice(stackIdx, 1);
                            chunkHtmlParts.push(nextTok);
                        } else {
                            break;
                        }
                    }
                }
                flushCandidateChunk(true);
            }
        }
    }

    flushCandidateChunk(false);
    return outParts.join('');
}

/**
 * Resolves the Vietnamese translation for a hovered/selected sentence index:
 * 1) Uses `sentences[idx].vi` directly when present.
 * 2) Falls back to 1-to-1 split mapping of `fullVietnamese` when sentence counts match cleanly.
 */
export function resolveSentenceVietnamese(sentences = [], idx = 0, fullVietnamese = '') {
    if (!Array.isArray(sentences) || idx < 0 || idx >= sentences.length) return '';
    const direct = String(sentences[idx]?.vi || '').normalize('NFC').trim();
    if (direct) return direct;

    const fullVi = String(fullVietnamese || '').normalize('NFC').trim();
    if (!fullVi) return '';
    if (sentences.length === 1) return fullVi;

    const viLines = fullVi.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const viParts = [];
    viLines.forEach((line) => {
        const chunks = line.split(/(?<=[.!?…])\s+/).map((c) => c.trim()).filter(Boolean);
        if (chunks.length > 0) viParts.push(...chunks);
        else viParts.push(line);
    });

    if (viParts.length === sentences.length) {
        return viParts[idx] || '';
    }
    return '';
}
