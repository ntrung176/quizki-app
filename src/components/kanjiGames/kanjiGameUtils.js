/**
 * Catalog of 10 Mobile-First Classic Arcade Kanji Games + Pure Utilities.
 * Strictly uses Duolingo palette (emerald, sky, cyan, teal, amber, orange, rose, slate) — NO purple.
 */

export const KANJI_GAMES = [
    {
        id: 'kanji_slice',
        name: 'Chém Kanji',
        shortDesc: 'Vuốt chém Hán tự bay đúng âm Hán Việt',
        sourceTag: 'Kanji Ninja',
        accent: 'rose',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'whack_a_kanji',
        name: 'Đập Chuột Kanji',
        shortDesc: 'Đập nhanh chú chuột mang đúng chữ Hán',
        sourceTag: 'Whack-a-Mole',
        accent: 'amber',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_balloon',
        name: 'Bắn Bóng Kanji',
        shortDesc: 'Chạm nổ bóng bay Hán tự trước khi bay mất',
        sourceTag: 'Balloon Pop',
        accent: 'sky',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_memory',
        name: 'Lật Cặp Kanji',
        shortDesc: 'Lật thẻ tìm cặp Hán tự và âm Hán Việt',
        sourceTag: 'Memory Flip',
        accent: 'emerald',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_tile_connect',
        name: 'Nối Cặp Kanji',
        shortDesc: 'Chạm ghép nhanh các cặp Kanji & nghĩa',
        sourceTag: 'Tile Match',
        accent: 'teal',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_bomb_defuse',
        name: 'Gỡ Mìn Kanji',
        shortDesc: 'Cắt đúng dây Hán Việt trước khi hết giờ',
        sourceTag: 'Bomb Defuse',
        accent: 'orange',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_falling',
        name: 'Hứng Sao Kanji',
        shortDesc: 'Chạm làn sao băng rơi mang đúng chữ Hán',
        sourceTag: '4-Lane Tap',
        accent: 'cyan',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_millionaire',
        name: 'Triệu Phú Kanji',
        shortDesc: 'Vượt mốc câu hỏi với quyền trợ giúp 50:50',
        sourceTag: 'Millionaire',
        accent: 'amber',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_fishing',
        name: 'Câu Cá Kanji',
        shortDesc: 'Thả câu bắt đúng chú cá mang chữ Kanji',
        sourceTag: 'Pond Fishing',
        accent: 'sky',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'kanji_runner',
        name: 'Ninja Chạy Kanji',
        shortDesc: 'Chuyển 3 làn băng qua cổng Torii đúng chữ',
        sourceTag: 'Ninja Dash',
        accent: 'emerald',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
];

export const shuffleKanjiList = (arr = []) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const toCleanText = (val) => {
    if (!val) return '';
    if (Array.isArray(val)) {
        return val.map(v => String(v || '').trim()).filter(Boolean).join(', ');
    }
    return String(val).trim();
};

const shortLabel = (raw = '', maxLen = 36) => {
    const clean = String(raw).replace(/\s+/g, ' ').trim();
    if (clean.length <= maxLen) return clean;
    const first = clean.split(/[;,\n]/)[0].trim();
    if (first.length <= maxLen) return first;
    return `${first.slice(0, maxLen - 1)}…`;
};

export const normalizeKanjiItems = (list = []) => {
    const seen = new Set();
    const out = [];
    for (let i = 0; i < (list || []).length; i++) {
        const raw = list[i];
        if (!raw) continue;
        const char = String(raw.character || raw.literal || raw.kanji || '').trim();
        if (!char || seen.has(char)) continue;

        const sinoViet = toCleanText(raw.sinoViet || raw.sinoVietnamese).toUpperCase();
        const meaning = toCleanText(raw.meaning || raw.meaningVi);
        const onyomi = toCleanText(raw.onyomi);
        const kunyomi = toCleanText(raw.kunyomi);
        if (!sinoViet && !meaning) continue;

        seen.add(char);
        const primarySino = sinoViet ? sinoViet.split(/[,，、/]/)[0].trim() : '';
        const shortMean = shortLabel(meaning || sinoViet, 34);
        const readingHint = [onyomi, kunyomi].filter(Boolean).join(' • ');

        out.push({
            id: raw.id || `k_${char}_${i}`,
            character: char,
            sinoViet: primarySino || shortMean.toUpperCase(),
            fullSinoViet: sinoViet || shortMean.toUpperCase(),
            meaning: meaning || sinoViet,
            shortMeaning: shortMean,
            onyomi,
            kunyomi,
            readingHint,
            clueTitle: primarySino || shortMean,
            clueSub: primarySino && meaning && meaning.toUpperCase() !== primarySino ? shortMean : '',
            raw,
        });
    }
    return out;
};

/**
 * Builds `count` distinct Kanji options for a target, prioritizing items from the
 * current lesson and filling from `fallbackPool` when the lesson has few Kanji.
 */
export const buildKanjiOptions = (target, lessonItems = [], fallbackPool = [], count = 4) => {
    if (!target) return [];
    const usedChars = new Set([target.character]);
    const usedSino = new Set([target.sinoViet.toLowerCase()]);
    const distractors = [];

    const tryAdd = (pool) => {
        for (const item of shuffleKanjiList(pool)) {
            if (distractors.length >= count - 1) break;
            if (!item || usedChars.has(item.character)) continue;
            if (usedSino.has(item.sinoViet.toLowerCase())) continue;
            usedChars.add(item.character);
            usedSino.add(item.sinoViet.toLowerCase());
            distractors.push(item);
        }
    };

    tryAdd(lessonItems);
    if (distractors.length < count - 1 && fallbackPool.length > 0) {
        tryAdd(fallbackPool);
    }

    return shuffleKanjiList([target, ...distractors]);
};

const KANJI_BEST_PREFIX = 'quizki_kanji_arcade_best_v1_';

export const getKanjiGameBestScore = (lessonKey, gameId) => {
    try {
        const raw = localStorage.getItem(`${KANJI_BEST_PREFIX}${lessonKey || 'lesson'}_${gameId}`);
        if (raw === null) return null;
        const num = Number(raw);
        return Number.isFinite(num) ? num : null;
    } catch {
        return null;
    }
};

export const saveKanjiGameBestScore = (lessonKey, gameId, value, lowerIsBetter = false) => {
    try {
        const current = getKanjiGameBestScore(lessonKey, gameId);
        const isNewBest = current === null || (lowerIsBetter ? value < current : value > current);
        if (isNewBest) {
            localStorage.setItem(`${KANJI_BEST_PREFIX}${lessonKey || 'lesson'}_${gameId}`, String(value));
        }
        return { isNewBest, best: isNewBest ? value : current };
    } catch {
        return { isNewBest: false, best: value };
    }
};
