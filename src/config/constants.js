// --- Cấu hình Từ Loại (POS) & Màu Sắc (Cố định chuẩn + Viết tắt gọn cho đỉnh thẻ) ---
export const POS_TYPES = {
    noun: { label: 'Danh từ', short: 'N', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    verb: { label: 'Động từ', short: 'V', color: 'bg-red-100 text-red-700 border-red-200' },
    suru_verb: { label: 'Danh động từ', short: 'N・Vする', color: 'bg-rose-100 text-rose-700 border-rose-200' },
    'adj-i': { label: 'Tính từ -い', short: 'A-い', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    'adj-na': { label: 'Tính từ -な', short: 'A-な', color: 'bg-orange-100 text-orange-700 border-orange-200' },
    'noun/adj-na': { label: 'Danh từ / Tính từ -な', short: 'N・A-な', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    adverb: { label: 'Trạng từ', short: 'Adv', color: 'bg-sky-100 text-sky-700 border-sky-200' },
    conjunction: { label: 'Liên từ', short: 'Liên từ', color: 'bg-pink-100 text-pink-700 border-pink-200' },
    particle: { label: 'Trợ từ', short: 'Trợ từ', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
    grammar: { label: 'Ngữ pháp', short: 'NP', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    phrase: { label: 'Cụm từ', short: 'Cụm từ', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    other: { label: 'Khác', short: 'Khác', color: 'bg-gray-100 text-gray-700 border-gray-200' }
};

export const ENGLISH_POS_TYPES = {
    noun: { label: 'Danh từ (n.)', short: 'n.', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    verb: { label: 'Động từ (v.)', short: 'v.', color: 'bg-red-100 text-red-700 border-red-200' },
    adjective: { label: 'Tính từ (adj.)', short: 'adj.', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    adverb: { label: 'Trạng từ (adv.)', short: 'adv.', color: 'bg-sky-100 text-sky-700 border-sky-200' },
    preposition: { label: 'Giới từ (prep.)', short: 'prep.', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    conjunction: { label: 'Liên từ (conj.)', short: 'conj.', color: 'bg-pink-100 text-pink-700 border-pink-200' },
    pronoun: { label: 'Đại từ (pron.)', short: 'pron.', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    phrasal_verb: { label: 'Cụm động từ (Phrasal Verb)', short: 'phr.v', color: 'bg-orange-100 text-orange-700 border-orange-200' },
    idiom: { label: 'Thành ngữ / Quán ngữ (Idiom)', short: 'idiom', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    other: { label: 'Khác', short: 'Khác', color: 'bg-gray-100 text-gray-700 border-gray-200' }
};

export const KOREAN_POS_TYPES = {
    noun: { label: 'Danh từ (명사)', short: 'N', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    verb: { label: 'Động từ (동사)', short: 'V', color: 'bg-red-100 text-red-700 border-red-200' },
    adjective: { label: 'Tính từ (형용사)', short: 'Adj', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    adverb: { label: 'Phó từ (부사)', short: 'Adv', color: 'bg-sky-100 text-sky-700 border-sky-200' },
    particle: { label: 'Trợ từ (조사)', short: 'Trợ từ', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
    conjunction: { label: 'Liên từ (접속사)', short: 'Liên từ', color: 'bg-pink-100 text-pink-700 border-pink-200' },
    pronoun: { label: 'Đại từ (대명사)', short: 'Đại từ', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    numeral: { label: 'Số từ (수사)', short: 'Số từ', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    determiner: { label: 'Định từ (관형사)', short: 'Định từ', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    interjection: { label: 'Thán từ (감탄사)', short: 'Thán từ', color: 'bg-amber-100 text-amber-700 border-amber-200' },
    expression: { label: 'Cụm từ / Quán dụng ngữ (관용구)', short: 'Cụm từ', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    other: { label: 'Khác', short: 'Khác', color: 'bg-gray-100 text-gray-700 border-gray-200' }
};

export const TOPIK_LEVELS = [
    { value: 'TOPIK 1', label: 'TOPIK 1', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    { value: 'TOPIK 2', label: 'TOPIK 2', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    { value: 'TOPIK 3', label: 'TOPIK 3', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    { value: 'TOPIK 4', label: 'TOPIK 4', color: 'bg-sky-100 text-sky-700 border-sky-200' },
    { value: 'TOPIK 5', label: 'TOPIK 5', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    { value: 'TOPIK 6', label: 'TOPIK 6', color: 'bg-rose-100 text-rose-700 border-rose-200' }
];

// Alias map: Chuẩn hóa triệt để mọi kiểu từ loại AI / từ điển trả về (tiếng Anh, tiếng Việt, JMDict)
const POS_ALIASES = {
    'n': 'noun',
    'n.': 'noun',
    'noun': 'noun',
    'danh từ': 'noun',
    'danh tu': 'noun',
    'v': 'verb',
    'v.': 'verb',
    'verb': 'verb',
    'v1': 'verb',
    'v5': 'verb',
    'vk': 'verb',
    'ichidan': 'verb',
    'godan': 'verb',
    'động từ': 'verb',
    'dong tu': 'verb',
    'tự động từ': 'verb',
    'tha động từ': 'verb',
    'transitive verb': 'verb',
    'intransitive verb': 'verb',
    'vs': 'suru_verb',
    'suru': 'suru_verb',
    'suru_verb': 'suru_verb',
    'suru-verb': 'suru_verb',
    'suru verb': 'suru_verb',
    'noun/verb': 'suru_verb',
    'noun-verb': 'suru_verb',
    'noun_verb': 'suru_verb',
    'verbal noun': 'suru_verb',
    'verbal_noun': 'suru_verb',
    'noun/suru_verb': 'suru_verb',
    'noun/suru-verb': 'suru_verb',
    'noun/verb/suru_verb': 'suru_verb',
    'noun, verb': 'suru_verb',
    'noun or verb': 'suru_verb',
    'danh động từ': 'suru_verb',
    'danh dong tu': 'suru_verb',
    'danh từ / động từ': 'suru_verb',
    'động từ suru': 'suru_verb',
    'adj_i': 'adj-i',
    'adj-i': 'adj-i',
    'i-adj': 'adj-i',
    'i-adjective': 'adj-i',
    'adjective-i': 'adj-i',
    'adjective_i': 'adj-i',
    'tính từ -i': 'adj-i',
    'tính từ -い': 'adj-i',
    'tính từ đuôi i': 'adj-i',
    'tính từ đuôi い': 'adj-i',
    'adj_na': 'adj-na',
    'adj-na': 'adj-na',
    'na-adj': 'adj-na',
    'na-adjective': 'adj-na',
    'adjective-na': 'adj-na',
    'adjective_na': 'adj-na',
    'tính từ -na': 'adj-na',
    'tính từ -な': 'adj-na',
    'tính từ đuôi na': 'adj-na',
    'tính từ đuôi な': 'adj-na',
    'noun/adj-na': 'noun/adj-na',
    'noun/adj_na': 'noun/adj-na',
    'noun-adj-na': 'noun/adj-na',
    'noun_adj-na': 'noun/adj-na',
    'nound/adj-na': 'noun/adj-na',
    'noun/adjective-na': 'noun/adj-na',
    'noun, adj-na': 'noun/adj-na',
    'adj-na/noun': 'noun/adj-na',
    'na-adjective / noun': 'noun/adj-na',
    'noun / na-adjective': 'noun/adj-na',
    'tính từ đuôi な / danh từ': 'noun/adj-na',
    'tính từ đuôi na / danh từ': 'noun/adj-na',
    'tính từ -な / danh từ': 'noun/adj-na',
    'tính từ -na / danh từ': 'noun/adj-na',
    'danh từ / tính từ đuôi な': 'noun/adj-na',
    'danh từ / tính từ đuôi na': 'noun/adj-na',
    'danh từ / tính từ -な': 'noun/adj-na',
    'danh từ / tính từ -na': 'noun/adj-na',
    'adj': 'adj-i',
    'adj.': 'adj-i',
    'adjective': 'adj-i',
    'tính từ': 'adj-i',
    'adv': 'adverb',
    'adv.': 'adverb',
    'adverb': 'adverb',
    'phó từ': 'adverb',
    'pho tu': 'adverb',
    'trạng từ': 'adverb',
    'trang tu': 'adverb',
    'conj': 'conjunction',
    'conj.': 'conjunction',
    'conjunction': 'conjunction',
    'liên từ': 'conjunction',
    'particle': 'particle',
    'trợ từ': 'particle',
    'grammar': 'grammar',
    'ngữ pháp': 'grammar',
    'phrase': 'phrase',
    'expression': 'phrase',
    'idiom': 'phrase',
    'cụm từ': 'phrase',
    'quán dụng ngữ': 'phrase',
    'thành ngữ': 'phrase',
    'pronoun': 'noun',
    'đại từ': 'noun',
    'other': 'other',
    'khác': 'other'
};

// Chuẩn hóa pos key từ AI / từ điển output về bộ khóa cố định
export const normalizePosKey = (posKey) => {
    if (!posKey) return '';
    const cleanKey = String(posKey).trim().toLowerCase().replace(/\s+/g, ' ');
    if (POS_ALIASES[cleanKey]) return POS_ALIASES[cleanKey];

    // Pattern fallbacks cho các chuỗi AI tự chế (VD: "Verb (Godan)", "Tính từ đuôi な, Danh từ", "v5u")
    if (/^v5[a-z]?$|^v1$|^v4/.test(cleanKey)) return 'verb';
    const hasNoun = /\b(noun|danh từ|danh tu)\b/i.test(cleanKey);
    const hasAdjNa = /(adj[-_ ]?na|na[- ]?adj|đuôi\s*(na|な)|tính từ\s*-?(na|な))/i.test(cleanKey);
    const hasAdjI = /(adj[-_ ]?i|i[- ]?adj|đuôi\s*(i|い)|tính từ\s*-?(i|い))/i.test(cleanKey);
    const hasSuru = /(suru|する|danh động từ|verbal noun)/i.test(cleanKey);

    if (hasNoun && hasAdjNa) return 'noun/adj-na';
    if (hasSuru) return 'suru_verb';
    if (hasAdjNa) return 'adj-na';
    if (hasAdjI) return 'adj-i';
    if (/\b(verb|động từ|dong tu)\b/i.test(cleanKey)) return 'verb';
    if (/\b(adverb|phó từ|trạng từ)\b/i.test(cleanKey)) return 'adverb';
    if (/\b(conjunction|liên từ)\b/i.test(cleanKey)) return 'conjunction';
    if (/\b(particle|trợ từ)\b/i.test(cleanKey)) return 'particle';
    if (/\b(phrase|expression|idiom|cụm từ|quán dụng|thành ngữ)\b/i.test(cleanKey)) return 'phrase';
    if (hasNoun) return 'noun';
    if (/\b(adjective|tính từ)\b/i.test(cleanKey)) return 'adj-i';

    return cleanKey;
};

// --- Cấu hình Cấp độ JLPT & Chỉ tiêu (Ước lượng) ---
export const JLPT_LEVELS = [
    { value: 'N5', label: 'N5', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', target: 800, kanjiTarget: 80 },
    { value: 'N4', label: 'N4', color: 'bg-teal-100 text-teal-700 border-teal-200', target: 1500, kanjiTarget: 170 },
    { value: 'N3', label: 'N3', color: 'bg-blue-100 text-blue-700 border-blue-200', target: 3000, kanjiTarget: 370 },
    { value: 'N2', label: 'N2', color: 'bg-sky-100 text-sky-700 border-sky-200', target: 6000, kanjiTarget: 620 },
    { value: 'N1', label: 'N1', color: 'bg-rose-100 text-rose-700 border-rose-200', target: 10000, kanjiTarget: 1000 }
];

// --- Cấu hình SRS Dynamic Multiplier (Tính bằng phút) ---
// Learning phase: các bước cố định để nạp trí nhớ ngắn hạn
// Graduated phase: interval = lastInterval × easeFactor (tăng trưởng luỹ kế)
export const SRS_INTERVALS = [
    10,     // Index 0: 10 phút (Bước học 1 - Learning)
    1440,   // Index 1: 1 ngày = 1440 phút (Bước học 2 - Learning)
    4320,   // Index 2: 3 ngày (Legacy - giờ dùng GRADUATION_INTERVAL)
    10080,  // Index 3: 7 ngày (Legacy - giờ dùng Dynamic Multiplier)
    43200,  // Index 4: 30 ngày (Legacy)
    129600  // Index 5: 90 ngày (Legacy)
];

// Interval đầu tiên sau khi tốt nghiệp learning phase (3 ngày)
export const GRADUATION_INTERVAL = 4320; // 3 ngày = 4320 phút

// Ngưỡng "Đã thuộc" (Mastered) - dựa trên actual interval, không phải index
export const MASTERED_THRESHOLD = 43200; // 30 ngày = 43200 phút

// Interval tối đa (365 ngày)
export const MAX_INTERVAL = 525600; // 365 ngày = 525600 phút

export const getPosLabel = (posKey, targetLanguage = null) => {
    if (!posKey) return '';
    const cleanKey = posKey.trim().toLowerCase();
    
    // Bản dịch trực tiếp cho các từ loại tiếng Nhật / tiếng Việt chung
    const dict = {
        'noun': 'Danh từ',
        'verb': 'Động từ',
        'suru_verb': 'Danh động từ',
        'suru-verb': 'Danh động từ',
        'suru verb': 'Danh động từ',
        'noun/verb': 'Danh động từ',
        'noun-verb': 'Danh động từ',
        'noun_verb': 'Danh động từ',
        'verbal noun': 'Danh động từ',
        'verbal_noun': 'Danh động từ',
        'noun/suru_verb': 'Danh động từ',
        'noun/suru-verb': 'Danh động từ',
        'noun/verb/suru_verb': 'Danh động từ',
        'noun, verb': 'Danh động từ',
        'noun or verb': 'Danh động từ',
        'adj-i': 'Tính từ -い',
        'adj_i': 'Tính từ -い',
        'i-adjective': 'Tính từ -い',
        'adjective-i': 'Tính từ -い',
        'adjective_i': 'Tính từ -い',
        'adj-na': 'Tính từ -な',
        'adj_na': 'Tính từ -な',
        'na-adjective': 'Tính từ -な',
        'adjective-na': 'Tính từ -な',
        'adjective_na': 'Tính từ -な',
        'noun/adj-na': 'Danh từ / Tính từ -な',
        'nound/adj-na': 'Danh từ / Tính từ -な',
        'noun/adj_na': 'Danh từ / Tính từ -な',
        'noun-adj-na': 'Danh từ / Tính từ -な',
        'noun_adj-na': 'Danh từ / Tính từ -な',
        'noun, adj-na': 'Danh từ / Tính từ -な',
        'noun/adjective-na': 'Danh từ / Tính từ -な',
        'adjective': 'Tính từ',
        'adverb': 'Trạng từ',
        'conjunction': 'Liên từ',
        'particle': 'Trợ từ',
        'grammar': 'Ngữ pháp',
        'phrase': 'Cụm từ',
        'expression': 'Cụm từ',
        'pronoun': 'Đại từ',
        'preposition': 'Giới từ',
        'interjection': 'Thán từ',
        'prefix': 'Tiền tố',
        'suffix': 'Hậu tố',
        'counter': 'Lượng từ / Từ đếm',
        'numeral': 'Số từ',
        'copula': 'Hệ từ (Copula)',
        'auxiliary-verb': 'Trợ động từ',
        'auxiliary verb': 'Trợ động từ',
        'auxiliary_verb': 'Trợ động từ',
        'auxiliary': 'Trợ động từ',
        'transitive-verb': 'Tha động từ',
        'transitive verb': 'Tha động từ',
        'transitive_verb': 'Tha động từ',
        'intransitive-verb': 'Tự động từ',
        'intransitive verb': 'Tự động từ',
        'intransitive_verb': 'Tự động từ',
        'transitive': 'Tha động từ',
        'intransitive': 'Tự động từ',
        'verb-group-1': 'Động từ nhóm 1',
        'verb-group-2': 'Động từ nhóm 2',
        'verb-group-3': 'Động từ nhóm 3',
        'v1': 'Động từ nhóm 2 (Ichidan)',
        'v5': 'Động từ nhóm 1 (Godan)',
        'vs': 'Danh động từ (Suru)',
        'vk': 'Động từ Kuru',
        'other': 'Khác'
    };
    
    // Nếu chỉ định tiếng Hàn:
    if (targetLanguage === 'ko' || targetLanguage === 'korean') {
        if (KOREAN_POS_TYPES[cleanKey]) return KOREAN_POS_TYPES[cleanKey].label;
        const normalized = normalizePosKey(posKey);
        if (KOREAN_POS_TYPES[normalized]) return KOREAN_POS_TYPES[normalized].label;
    }

    // Nếu chỉ định tiếng Anh:
    if (targetLanguage === 'en' || targetLanguage === 'english') {
        if (ENGLISH_POS_TYPES[cleanKey]) return ENGLISH_POS_TYPES[cleanKey].label;
        const normalized = normalizePosKey(posKey);
        if (ENGLISH_POS_TYPES[normalized]) return ENGLISH_POS_TYPES[normalized].label;
    }

    // Tiếng Nhật / Mặc định:
    if (dict[cleanKey]) return dict[cleanKey];
    
    const normalized = normalizePosKey(posKey);
    if (POS_TYPES[normalized]) return POS_TYPES[normalized].label;
    
    const matched = Object.keys(POS_TYPES).find(k => k.toLowerCase() === cleanKey);
    if (matched) return POS_TYPES[matched].label;
    
    // Fallback nếu không có trong Tiếng Nhật:
    if (ENGLISH_POS_TYPES[cleanKey]) return ENGLISH_POS_TYPES[cleanKey].label;
    if (KOREAN_POS_TYPES[cleanKey]) return KOREAN_POS_TYPES[cleanKey].label;
    if (ENGLISH_POS_TYPES[normalized]) return ENGLISH_POS_TYPES[normalized].label;
    if (KOREAN_POS_TYPES[normalized]) return KOREAN_POS_TYPES[normalized].label;
    
    return posKey;
};

// Nhãn viết tắt siêu gọn hiển thị ở giữa đỉnh thẻ (VD: N, V, N・Vする, A-い, A-な, N・A-な, Adv)
export const getPosShortLabel = (posKey, targetLanguage = null) => {
    if (!posKey) return '';
    const cleanKey = String(posKey).trim().toLowerCase();
    const normalized = normalizePosKey(posKey);

    if (targetLanguage === 'ko' || targetLanguage === 'korean') {
        if (KOREAN_POS_TYPES[cleanKey]?.short) return KOREAN_POS_TYPES[cleanKey].short;
        if (KOREAN_POS_TYPES[normalized]?.short) return KOREAN_POS_TYPES[normalized].short;
    }

    if (targetLanguage === 'en' || targetLanguage === 'english') {
        if (ENGLISH_POS_TYPES[cleanKey]?.short) return ENGLISH_POS_TYPES[cleanKey].short;
        if (ENGLISH_POS_TYPES[normalized]?.short) return ENGLISH_POS_TYPES[normalized].short;
    }

    if (POS_TYPES[normalized]?.short) return POS_TYPES[normalized].short;
    if (POS_TYPES[cleanKey]?.short) return POS_TYPES[cleanKey].short;
    if (ENGLISH_POS_TYPES[cleanKey]?.short) return ENGLISH_POS_TYPES[cleanKey].short;
    if (KOREAN_POS_TYPES[cleanKey]?.short) return KOREAN_POS_TYPES[cleanKey].short;

    const full = getPosLabel(posKey, targetLanguage);
    return full.length > 10 ? `${full.slice(0, 9)}…` : full;
};
export const getPosColor = (posKey, targetLanguage = null) => {
    if (!posKey) return 'bg-gray-100 text-gray-700 border-gray-200';
    const cleanKey = posKey.trim().toLowerCase();
    const normalized = normalizePosKey(posKey);

    if (targetLanguage === 'ko' || targetLanguage === 'korean') {
        if (KOREAN_POS_TYPES[cleanKey]) return KOREAN_POS_TYPES[cleanKey].color;
        if (KOREAN_POS_TYPES[normalized]) return KOREAN_POS_TYPES[normalized].color;
    }

    if (targetLanguage === 'en' || targetLanguage === 'english') {
        if (ENGLISH_POS_TYPES[cleanKey]) return ENGLISH_POS_TYPES[cleanKey].color;
        if (ENGLISH_POS_TYPES[normalized]) return ENGLISH_POS_TYPES[normalized].color;
    }

    return POS_TYPES[normalized]?.color || 
           POS_TYPES[cleanKey]?.color || 
           ENGLISH_POS_TYPES[cleanKey]?.color || 
           KOREAN_POS_TYPES[cleanKey]?.color || 
           'bg-gray-100 text-gray-700 border-gray-200';
};

export const getLevelColor = (levelValue) => {
    const level = JLPT_LEVELS.find(l => l.value === levelValue) || TOPIK_LEVELS.find(l => l.value === levelValue);
    return level ? level.color : 'bg-gray-100 text-gray-700 border-gray-200';
};

// Format interval phút sang text đọc được
export const formatIntervalMinutes = (minutes) => {
    if (minutes < 60) return `${minutes} phút`;
    if (minutes < 1440) return `${Math.round(minutes / 60)} giờ`;
    if (minutes < 43200) {
        const days = minutes / 1440;
        return days < 2 ? `${Number(days.toFixed(1))} ngày` : `${Math.round(days)} ngày`;
    }
    const days = minutes / 1440;
    const months = days / 30;
    if (months < 12) {
        return `${Number(months.toFixed(1))} tháng`;
    }
    const years = days / 365;
    return `${Number(years.toFixed(1))} năm`;
};

// Danh sách hậu tố ngữ pháp cho động từ (ưu tiên từ dài đến ngắn)
export const GRAMMAR_SUFFIXES = [
    // Nhóm Thể Bị động & Sai khiến (Phức tạp nhất)
    'させられて', 'させられた', 'させられる', 'させて', 'させた', 'させる',
    'られて', 'られた', 'られる',
    // Nhóm Thể Lịch sự & Phủ định
    'ませんでした', 'ませんが', 'ません', 'ました', 'ます',
    'なかった', 'なければ', 'ないで', 'なくて', 'ない',
    // Nhóm Thể Te & Ta
    'ていた', 'ている', 'てきた', 'ていて', 'ていく', 'てから', 'ても', 'てみる', 'ておく', 'ておる', 'てあげる', 'てもらう', 'てくれる',
    'って', 'んで', 'いて', 'して', 'て', 'った', 'んだ', 'いた', 'した', 'た', 'だ',
    // Nhóm Thể Khả năng & Ý chí
    'ことができる', 'られた', 'られ', 'れる', 'よう', 'える', 'おう',
    // Nhóm Thể Giả định
    'ければ', 'なら', 'たら', 'れば', 'えば', 'けば', 'ば',
    // Nhóm Thể Điều kiện & Khác
    'はず', 'べき', 'そう', 'らしい', 'ようだ', 'みたい', 'っぽい',
    // Nhóm Bổ nghĩa
    'く', 'に', 'の', 'が', 'を', 'は'
];

// Danh sách trợ từ để dừng khi không tìm thấy hậu tố
export const PARTICLES = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'から', 'まで', 'より', 'の', 'も', 'か', 'ね', 'よ', '。', '、', '！', '？'];

// Types cho Dark Mode
const DARK_MODE_KEY = 'quizki-dark-mode';
