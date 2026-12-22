/**
 * Anki Diff & Text Comparison Engine
 * Chuẩn hóa chuỗi và tính toán so sánh diff từng ký tự kiểu Anki cho tiếng Nhật, Việt và Anh.
 */

import {
    transformVietnameseTelex,
    applyRealtimeTelexInput,
    applyTelexKeyToWord,
    normalizeVietnameseTone,
    normalizeVietnameseOrthography,
} from './vietnameseTelex.js';

export {
    transformVietnameseTelex,
    applyRealtimeTelexInput,
    applyTelexKeyToWord,
    normalizeVietnameseTone,
    normalizeVietnameseOrthography,
};

// Bảng ánh xạ Katakana nửa độ rộng (Halfwidth Katakana) sang Hiragana
const HALFWIDTH_KATA_MAP = {
    'ｶﾞ': 'が', 'ｷﾞ': 'ぎ', 'ｸﾞ': 'ぐ', 'ｹﾞ': 'げ', 'ｺﾞ': 'ご',
    'ｻﾞ': 'ざ', 'ｼﾞ': 'じ', 'ｽﾞ': 'ず', 'ｾﾞ': 'ぜ', 'ｿﾞ': 'ぞ',
    'ﾀﾞ': 'だ', 'ﾁﾞ': 'ぢ', 'ﾂﾞ': 'づ', 'ﾃﾞ': 'で', 'ﾄﾞ': 'ど',
    'ﾊﾞ': 'ば', 'ﾋﾞ': 'び', 'ﾌﾞ': 'ぶ', 'ﾍﾞ': 'べ', 'ﾎﾞ': 'ぼ',
    'ﾊﾟ': 'ぱ', 'ﾋﾟ': 'ぴ', 'ﾌﾟ': 'ぷ', 'ﾍﾟ': 'ぺ', 'ﾎﾟ': 'ぽ',
    'ｳﾞ': 'ゔ', 'ﾜﾞ': 'わ゛', 'ｦﾞ': 'を゛',
    'ｱ': 'あ', 'ｲ': 'い', 'ｳ': 'う', 'ｴ': 'え', 'ｵ': 'お',
    'ｶ': 'か', 'ｷ': 'き', 'ｸ': 'く', 'ｹ': 'け', 'ｺ': 'こ',
    'ｻ': 'さ', 'ｼ': 'し', 'ｽ': 'す', 'ｾ': 'せ', 'ｿ': 'そ',
    'ﾀ': 'た', 'ﾁ': 'ち', 'ﾂ': 'つ', 'ﾃ': 'て', 'ﾄ': 'と',
    'ﾅ': 'な', 'ﾆ': 'に', 'ﾇ': 'ぬ', 'ﾈ': 'ね', 'ﾉ': 'の',
    'ﾊ': 'は', 'ﾋ': 'ひ', 'ﾌ': 'ふ', 'ﾍ': 'へ', 'ﾎ': 'ほ',
    'ﾏ': 'ま', 'ﾐ': 'み', 'ﾑ': 'む', 'ﾒ': 'め', 'ﾓ': 'も',
    'ﾔ': 'や', 'ﾕ': 'ゆ', 'ﾖ': 'よ',
    'ﾗ': 'ら', 'ﾘ': 'り', 'ﾙ': 'る', 'ﾚ': 'れ', 'ﾛ': 'ろ',
    'ﾜ': 'わ', 'ｦ': 'を', 'ﾝ': 'ん',
    'ｧ': 'ぁ', 'ｨ': 'ぃ', 'ｩ': 'ぅ', 'ｪ': 'ぇ', 'ｫ': 'ぉ',
    'ｯ': 'っ', 'ｬ': 'ゃ', 'ｭ': 'ゅ', 'ｮ': 'ょ',
    'ｰ': 'ー', '｡': '。', '｢': '「', '｣': '」', '､': '、', '･': '・'
};

// Chuyển Katakana (cả Fullwidth & Halfwidth) thành Hiragana để so sánh cách đọc linh hoạt
export const toHiragana = (str = '') => {
    if (!str) return '';
    let res = String(str);
    for (const [half, full] of Object.entries(HALFWIDTH_KATA_MAP)) {
        res = res.replaceAll(half, full);
    }
    return res.replace(/[\u30A1-\u30F6]/g, (match) => {
        const chr = match.charCodeAt(0) - 0x60;
        return String.fromCharCode(chr);
    });
};

// Chuẩn hóa chuỗi: loại bỏ khoảng trắng thừa, dấu câu, ngoặc furigana, đồng bộ Unicode NFC và dấu tiếng Việt (tuỷ <-> tủy, uý <-> úy, hoà <-> hòa)
// Hỗ trợ mọi loại ký tự tilde/wave dash (~, ～, 〜, 〰, ∼), gạch nối (-, －, ―, —, –, ─), dấu câu tiếng Nhật & tiếng Việt
export const normalize = (text = '') => {
    if (!text) return '';
    let res = String(text).normalize('NFC');
    
    // Đồng bộ vị trí dấu tiếng Việt trên mọi âm tiết (kể cả viết hoa / Title Case)
    res = normalizeVietnameseTone(res);
    
    // Chuyển ký tự Fullwidth ASCII sang Standard ASCII
    res = res.replace(/[\uFF01-\uFF5E]/g, (ch) => {
        const code = ch.charCodeAt(0) - 0xFEE0;
        return String.fromCharCode(code);
    });
    
    // Xóa chú thích trong các loại ngoặc
    res = res
        .replace(/（[^）]*）/g, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/［[^］]*］/g, '')
        .replace(/【[^】]*】/g, '');
    
    // Xóa tất cả các dạng tilde, wave dash, dấu câu tiếng Nhật, tiếng Việt, fullwidth, dấu gạch nối, dấu cách
    res = res.replace(/[\u007E\uFF5E\u301C\u3030\u223C\u2248\u002D\uFF0D\u2015\u2014\u2013\u2500\u2501\u005F\uFF3F。、！？\s\.,!\?:;，、：；／＼|｜・·•…‥'‘’`´"“”„/\\()[\]{}【】〈〉《》「」『』〔〕]/g, '');
    
    return res.toLowerCase().trim();
};

/**
 * Chuẩn hóa tiếng Việt / Hán Việt linh hoạt cho chấm đáp án:
 * - Khác vị trí dấu đều đúng (tuỷ <-> tủy, thuỷ <-> thủy, hoà <-> hòa, khoẻ <-> khỏe, qúy <-> quý)
 * - Khác chính tả i/y âm tiết mở đều đúng (hi <-> hy, Hy <-> hi, kĩ <-> kỹ, lí <-> lý, mĩ <-> mỹ, tỉ <-> tỷ, sĩ <-> sỹ, qui <-> quy)
 * - Vẫn phân biệt chặt các vần khác âm (tai != tay, mai != may, tủi != tủy)
 */
export const normalizeVietnamese = (text = '') => {
    if (!text) return '';
    return normalize(normalizeVietnameseOrthography(text));
};

/**
 * Chuyển đổi chuỗi gõ Telex thô thành tiếng Việt có dấu
 * Hỗ trợ các trường hợp Unikey/EVKey bị trượt hoặc chưa chuyển đổi
 * Ví dụ: "giar" -> "giả", "hoaf" -> "hòa", "uys" -> "úy", "toasn" -> "toán"
 */
export const decodeTelex = (str = '') => {
    if (!str) return '';
    return transformVietnameseTelex(str);
};

/**
 * Tách các thành phần của từ tiếng Nhật (Kanji part, Kana reading part, full word)
 */
/**
 * Trích xuất toàn bộ các cách đọc Kana/Hiragana hợp lệ từ thẻ từ vựng
 * Bao gồm: card.reading, card.furigana, card.frontWithFurigana ([furigana]),
 * phần trong ngoặc đơn ở front, âm on/kun (nếu là kanji), và hỗ trợ phân tách nhiều cách đọc (, / 、 ;)
 */
export const extractReadings = (card = {}) => {
    if (!card) return [];
    const readings = new Set();

    const addReading = (raw) => {
        if (!raw || typeof raw !== 'string') return;
        // Tách theo dấu phẩy, chấm phẩy, gạch chéo, xuống dòng, dấu chấm giữa
        const parts = raw.split(/[,;，；/、\n|]+/).map(s => s.trim()).filter(Boolean);
        for (const p of parts) {
            // Loại bỏ dấu chấm ngăn cách okurigana (ví dụ: おこな.う -> おこなう, はい.る -> はいる)
            // Loại bỏ dấu chấm giữa (・), dấu ngã (~, ～, 〜)
            const clean = p
                .replace(/[.・･~～〜〰]/g, '')
                .replace(/（[^）]*）/g, '')
                .replace(/\([^)]*\)/g, '')
                .trim();
            if (clean) {
                readings.add(clean);
                const hira = toHiragana(clean);
                if (hira) readings.add(hira);
            }
        }
    };

    // 1. Từ card.reading
    if (card.reading) {
        if (Array.isArray(card.reading)) {
            card.reading.forEach(r => addReading(r));
        } else {
            addReading(card.reading);
        }
    }

    // 2. Từ card.furigana
    if (card.furigana) {
        if (typeof card.furigana === 'string') {
            if (card.furigana.includes('[') && card.furigana.includes(']')) {
                const extractedKana = card.furigana
                    .replace(/\[([^\]]+)\]/g, '$1')
                    .replace(/[\u4e00-\u9faf\u3400-\u4dbf々〆ヵヶ]/g, '')
                    .replace(/[.・･~～〜〰]/g, '')
                    .trim();
                if (extractedKana) addReading(extractedKana);
            } else {
                addReading(card.furigana);
            }
        }
    }

    // 3. Từ card.frontWithFurigana (ví dụ: 受[じゅ]験[けん] -> じゅけん, 行[い]く -> いく)
    if (card.frontWithFurigana && typeof card.frontWithFurigana === 'string') {
        const extractedKana = card.frontWithFurigana
            .replace(/\[([^\]]+)\]/g, '$1')
            .replace(/[\u4e00-\u9faf\u3400-\u4dbf々〆ヵヶ]/g, '')
            .replace(/[.・･~～〜〰]/g, '')
            .trim();
        if (extractedKana) addReading(extractedKana);
    }

    // 4. Từ card.front / pattern / word / character có chứa ngoặc đơn (ví dụ: 受験（じゅけん）)
    const rawFront = card.pattern || card.front || card.vocabulary || card.word || card.character || '';
    if (typeof rawFront === 'string') {
        const matches = [...rawFront.matchAll(/（([^）]+)）/g), ...rawFront.matchAll(/\(([^)]+)\)/g)];
        for (const m of matches) {
            if (m[1]) addReading(m[1]);
        }
        // Nếu front vốn dĩ là Kana hoàn toàn (không có chữ Hán)
        if (!/[\u4e00-\u9faf\u3400-\u4dbf]/.test(rawFront)) {
            addReading(rawFront);
        }
    }

    // 5. Từ card.on / card.onyomi, card.kun / card.kunyomi (cho thẻ Kanji)
    if (card.on || card.onyomi) addReading(card.on || card.onyomi);
    if (card.kun || card.kunyomi) addReading(card.kun || card.kunyomi);

    return Array.from(readings);
};

/**
 * Tách các thành phần của từ tiếng Nhật (Kanji part, Kana reading part, full word)
 */
export const extractJapaneseParts = (card = {}) => {
    const rawFront = card.pattern || card.front || card.vocabulary || card.word || card.character || '';
    const rawReading = card.reading || card.furigana || card.frontWithFurigana || '';
    
    // Tách phần Kanji và phần trong ngoặc
    const kanjiPart = rawFront.split('（')[0].split('(')[0].trim();
    const readingList = extractReadings(card);
    const kanaMatch = (rawFront + ' ' + (typeof rawReading === 'string' ? rawReading : '')).match(/（([^）]+)）/) || (rawFront + ' ' + (typeof rawReading === 'string' ? rawReading : '')).match(/\(([^)]+)\)/);
    const kanaPart = readingList[0] || (kanaMatch ? kanaMatch[1].trim() : (typeof rawReading === 'string' && rawReading ? rawReading.trim() : (kanjiPart ? '' : rawFront)));

    // Lấy thêm âm On/Kun nếu là Kanji card
    const onReading = card.on || card.onyomi || '';
    const kunReading = card.kun || card.kunyomi || '';

    // Tách các âm Hán Việt đa âm: "KHUYẾN, KHUYÊN", "KHUYẾN / KHUYÊN", "KHUYẾN (KHUYÊN)"
    const rawSinoViet = card.sinoVietnamese || card.sinoViet || card.hanviet || '';
    const sinoVietList = typeof rawSinoViet === 'string'
        ? rawSinoViet.split(/[,;\n/|()（）\-–—]+/).map(s => s.trim()).filter(Boolean)
        : (Array.isArray(rawSinoViet) ? rawSinoViet : []);

    // Tách các nghĩa tiếng Việt độc lập
    const rawMeaning = card.meaningShort || card.meaning || card.meaningFull || card.back || '';
    const meaningList = typeof rawMeaning === 'string'
        ? rawMeaning.split(/[,;\n/|]+/).map(s => s.trim()).filter(Boolean)
        : (Array.isArray(rawMeaning) ? rawMeaning : []);

    return {
        kanjiPart,
        kanaPart,
        readingList,
        rawFront,
        rawReading,
        onReading,
        kunReading,
        sinoViet: rawSinoViet,
        sinoVietList,
        meaning: rawMeaning,
        meaningList,
        synonyms: Array.isArray(card.synonyms) ? card.synonyms : (typeof card.synonyms === 'string' ? card.synonyms.split(/[,;\n]+/).map(s => s.trim()) : [])
    };
};

/**
 * Kiểm tra xem câu trả lời của người dùng có khớp với thẻ hay không
 * Chấp nhận CẢ Hiragana (cách đọc), Katakana, Kanji (chữ Hán), các âm Hán Việt (kể cả từ đa âm) hoặc Nghĩa
 */
export const checkAnswerMatch = (userInput = '', card = {}, options = {}) => {
    if (!userInput || !userInput.trim()) return false;
    const expectedLanguage = typeof options === 'object' ? (options.expectedLanguage || 'auto') : 'auto';
    const isPureEnglishTarget = card?.targetLanguage === 'en' && expectedLanguage === 'en';
    const cleanInput = userInput.trim();
    const normInput = toHiragana(normalize(cleanInput));
    const decodedInput = decodeTelex(cleanInput);
    const telexInput = toHiragana(normalize(decodedInput));
    const normViInput = normalizeVietnamese(cleanInput);
    const telexViInput = normalizeVietnamese(decodedInput);

    const parts = extractJapaneseParts(card);
    const japaneseCandidates = [
        parts.kanjiPart,
        parts.kanaPart,
        ...parts.readingList,
        parts.rawFront,
        typeof parts.rawReading === 'string' ? parts.rawReading : '',
        parts.onReading,
        parts.kunReading,
    ].filter(Boolean);

    const vietnameseCandidates = [
        parts.sinoViet,
        ...parts.sinoVietList,
        parts.meaning,
        ...parts.meaningList,
        ...parts.synonyms
    ].filter(Boolean);

    // 1a. So sánh với các ứng viên gốc (Kanji, Kana, English)
    for (const cand of japaneseCandidates) {
        const normCand = toHiragana(normalize(cand));
        if (normInput === normCand || (!isPureEnglishTarget && telexInput === normCand)) return true;
        if (normalize(cleanInput) === normalize(cand)) return true;
    }

    // 1b. So sánh với các ứng viên Tiếng Việt / Hán Việt (chấp nhận khác vị trí dấu tuỷ/tủy, hoà/hòa & chính tả i/y như hi/Hy, kĩ/kỹ)
    for (const cand of vietnameseCandidates) {
        const normCand = normalize(cand);
        const normViCand = normalizeVietnamese(cand);
        if (normInput === normCand || telexInput === normCand) return true;
        if (normViInput && normViCand && (normViInput === normViCand || telexViInput === normViCand)) return true;
    }

    // 2. Hỗ trợ tính từ đuôi な
    if (card.pos === 'adj_na') {
        for (const cand of japaneseCandidates) {
            const normCand = toHiragana(normalize(cand));
            if (normInput === normCand + 'な' || normInput + 'な' === normCand) return true;
            if (telexInput === normCand + 'な' || telexInput + 'な' === normCand) return true;
        }
    }

    // 3. Với nghĩa tiếng Việt có nhiều dấu phẩy / chấm phẩy
    if (parts.meaning) {
        const meaningItems = parts.meaning.split(/[,;\n/]+/).map(m => normalizeVietnamese(m)).filter(Boolean);
        for (const m of meaningItems) {
            if (normViInput === m || telexViInput === m) return true;
        }
    }

    // 4. Với Hán Việt có dấu cách
    if (parts.sinoViet) {
        const normSino = normalizeVietnamese(parts.sinoViet);
        if (normViInput === normSino || telexViInput === normSino) return true;
    }

    return false;
};

/**
 * So sánh tính tương đương giữa 2 ký tự (chấp nhận mọi bảng gõ: ~, ～, 〜, 〰, dấu gạch nối, hoa/thường, Katakana/Hiragana, fullwidth/halfwidth)
 */
export const isCharEquivalent = (c1 = '', c2 = '') => {
    if (c1 === c2) return true;
    if (!c1 || !c2) return false;
    if (c1.toLowerCase() === c2.toLowerCase()) return true;

    // Tilde / Wave Dash equivalence: ~, ～ (\uFF5E), 〜 (\u301C), 〰 (\u3030), ∼ (\u223C), ≈ (\u2248)
    const isTilde1 = /^[\u007E\uFF5E\u301C\u3030\u223C\u2248]$/.test(c1);
    const isTilde2 = /^[\u007E\uFF5E\u301C\u3030\u223C\u2248]$/.test(c2);
    if (isTilde1 && isTilde2) return true;

    // Hyphen / Dash equivalence: -, － (\uFF0D), ― (\u2015), — (\u2014), – (\u2013), ─ (\u2500), ━ (\u2501), _ (\u005F), ＿ (\uFF3F)
    const isDash1 = /^[\u002D\uFF0D\u2015\u2014\u2013\u2500\u2501\u005F\uFF3F]$/.test(c1);
    const isDash2 = /^[\u002D\uFF0D\u2015\u2014\u2013\u2500\u2501\u005F\uFF3F]$/.test(c2);
    if (isDash1 && isDash2) return true;

    // Quotes / Apostrophes
    if (/^[''‘’`´′]$/.test(c1) && /^[''‘’`´′]$/.test(c2)) return true;
    if (/^[""“”„″]$/.test(c1) && /^[""“”„″]$/.test(c2)) return true;

    // Hiragana / Katakana equivalence
    const h1 = toHiragana(c1);
    const h2 = toHiragana(c2);
    if (h1 && h2 && h1 === h2) return true;

    // Fullwidth / Halfwidth alphanumeric equivalence
    const code1 = c1.charCodeAt(0);
    const code2 = c2.charCodeAt(0);
    const half1 = (code1 >= 0xFF01 && code1 <= 0xFF5E) ? String.fromCharCode(code1 - 0xFEE0) : c1;
    const half2 = (code2 >= 0xFF01 && code2 <= 0xFF5E) ? String.fromCharCode(code2 - 0xFEE0) : c2;
    if (half1.toLowerCase() === half2.toLowerCase()) return true;

    return false;
};

/**
 * Thuật toán Longest Common Subsequence (LCS) để so sánh diff chi tiết từng ký tự giữa input và target
 */
const computeLCS = (s1, s2) => {
    const m = s1.length;
    const n = s2.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            if (isCharEquivalent(s1[i - 1], s2[j - 1])) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
    }
    return dp;
};

/**
 * Tính toán mảng Diff phong cách Anki
 * Tự động nhận diện người dùng gõ Kanji, Hiragana, Hán Việt hay Nghĩa để hiển thị so sánh chuẩn xác
 */
export const calculateAnkiDiff = (userInput = '', card = {}, options = {}) => {
    const isReversed = typeof options === 'boolean' ? options : Boolean(options.isReversed);
    const expectedLanguage = typeof options === 'object' ? (options.expectedLanguage || 'auto') : 'auto';

    const parts = extractJapaneseParts(card);
    const cleanInput = (userInput || '').normalize('NFC').trim();
    const normInput = toHiragana(normalize(cleanInput));

    const kanjiCandidate = parts.kanjiPart || parts.rawFront || '';
    const kanaCandidate = parts.kanaPart || (typeof parts.rawReading === 'string' ? parts.rawReading : '');
    const isKanjiCard = Boolean(card.character && !card.front);

    const candidates = [
        kanjiCandidate,
        kanaCandidate,
        ...parts.readingList,
        parts.onReading,
        parts.kunReading,
        parts.sinoViet,
        ...parts.sinoVietList,
        parts.meaning,
        ...parts.meaningList,
        ...parts.synonyms
    ].filter(Boolean);

    const isMatch = checkAnswerMatch(cleanInput, card, { expectedLanguage });

    if (isMatch) {
        // Tìm ứng viên nào khớp với input của người dùng nhất
        const decodedInput = decodeTelex(cleanInput);
        const telexInput = toHiragana(normalize(decodedInput));
        const normViInput = normalizeVietnamese(cleanInput);
        const telexViInput = normalizeVietnamese(decodedInput);
        let matchedTarget = kanjiCandidate || kanaCandidate || parts.meaning;
        for (const cand of candidates) {
            const normCand = toHiragana(normalize(cand));
            const normViCand = normalizeVietnamese(cand);
            if (
                normInput === normCand ||
                telexInput === normCand ||
                normalize(cleanInput) === normalize(cand) ||
                normalize(decodedInput) === normalize(cand) ||
                (normViInput && normViCand && (normViInput === normViCand || telexViInput === normViCand))
            ) {
                matchedTarget = cand;
                break;
            }
        }

        const displayTarget = matchedTarget.split('（')[0].split('(')[0].trim() || matchedTarget;

        return {
            isMatch: true,
            userTokens: cleanInput.split('').map(char => ({ char, type: 'correct' })),
            targetTokens: displayTarget.split('').map(char => ({ char, type: 'correct' })),
            primaryTarget: displayTarget
        };
    }

    // Nếu không khớp: Xác định target phù hợp nhất dựa trên chế độ đang hỏi
    let bestTarget = '';

    if (expectedLanguage === 'vi' || (!isKanjiCard && !isReversed && expectedLanguage === 'auto')) {
        // Hỏi Tiếng Nhật -> Nhập Tiếng Việt
        bestTarget = parts.meaning || parts.sinoViet || kanjiCandidate;
    } else if (expectedLanguage === 'sino' || (isKanjiCard && !isReversed && expectedLanguage === 'auto')) {
        // Hỏi Kanji -> Nhập Âm Hán Việt
        bestTarget = parts.sinoViet || parts.meaning || kanjiCandidate;
    } else if (expectedLanguage === 'kanji' || (isKanjiCard && isReversed && expectedLanguage === 'auto')) {
        // Hỏi Hán Việt/Nghĩa -> Nhập chữ Kanji
        bestTarget = kanjiCandidate || kanaCandidate || parts.sinoViet;
    } else {
        // Hỏi Tiếng Việt -> Nhập Tiếng Nhật (chọn giữa Hiragana và Kanji theo điểm LCS)
        let bestScore = -1;
        bestTarget = kanaCandidate || kanjiCandidate || parts.meaning || '';

        for (const cand of [kanaCandidate, ...parts.readingList, kanjiCandidate, parts.sinoViet].filter(Boolean)) {
            const cleanCand = cand.split('（')[0].split('(')[0].trim();
            const dp = computeLCS(cleanInput, cleanCand);
            const score = dp[cleanInput.length][cleanCand.length];
            if (score > bestScore) {
                bestScore = score;
                bestTarget = cleanCand;
            }
        }
    }

    const cleanBestTarget = bestTarget.split('（')[0].split('(')[0].trim() || bestTarget;
    const s1 = cleanInput;
    const s2 = cleanBestTarget;
    const dp = computeLCS(s1, s2);

    const userTokens = [];
    const targetTokens = [];

    let i = s1.length;
    let j = s2.length;

    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && isCharEquivalent(s1[i - 1], s2[j - 1])) {
            userTokens.unshift({ char: s1[i - 1], type: 'correct' });
            targetTokens.unshift({ char: s2[j - 1], type: 'correct' });
            i--;
            j--;
        } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
            targetTokens.unshift({ char: s2[j - 1], type: 'missing' });
            j--;
        } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
            userTokens.unshift({ char: s1[i - 1], type: 'wrong' });
            i--;
        }
    }

    return {
        isMatch: false,
        userTokens,
        targetTokens,
        primaryTarget: cleanBestTarget
    };
};
