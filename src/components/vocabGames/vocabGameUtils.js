/**
 * Catalog of 10 Original Classic-Arcade-Remade Vocabulary Games + Utilities.
 * Strictly uses Duolingo color palette (emerald, sky, cyan, teal, amber, orange, rose, slate) — NO purple.
 */

export const VOCAB_GAMES = [
    {
        id: 'gold_miner',
        name: 'Đào Vàng Từ Vựng',
        shortDesc: 'Thả móc gắp cục vàng đúng từ',
        sourceTag: 'Gold Miner',
        accent: 'amber',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'archery_target',
        name: 'Cung Thủ Bắn Bia',
        shortDesc: 'Bắn tên trúng bia trượt đúng nghĩa',
        sourceTag: 'Kyudo Archery',
        accent: 'rose',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'sushi_conveyor',
        name: 'Băng Chuyền Sushi',
        shortDesc: 'Phục vụ đúng đĩa sushi cho khách',
        sourceTag: 'Kaiten-Zushi',
        accent: 'orange',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'vocab_snake',
        name: 'Rắn Săn Từ',
        shortDesc: 'Lái rắn ăn đúng quả táo từ vựng',
        sourceTag: 'Classic Snake',
        accent: 'emerald',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'cannon_blast',
        name: 'Pháo Đài Hải Tặc',
        shortDesc: 'Bắn đại bác phá thùng từ trên đảo',
        sourceTag: 'Pirate Cannon',
        accent: 'sky',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'tower_crane',
        name: 'Cần Cẩu Xếp Tháp',
        shortDesc: 'Thả tầng tháp đúng từ chồng lên mây',
        sourceTag: 'Tower Bloxx',
        accent: 'teal',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'brick_breaker',
        name: 'Đập Gạch Phá Khối',
        shortDesc: 'Đỡ bóng phá đúng viên gạch từ vựng',
        sourceTag: 'Arkanoid',
        accent: 'cyan',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'train_switch',
        name: 'Tàu Cao Tốc Shinkansen',
        shortDesc: 'Chuyển làn ray lao qua đúng cổng ga',
        sourceTag: 'Subway Runner',
        accent: 'sky',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'dragon_boat',
        name: 'Đua Thuyền Rồng',
        shortDesc: 'Chèo nhanh vượt đối thủ về đích',
        sourceTag: 'River Race',
        accent: 'emerald',
        minCards: 2,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
    {
        id: 'treasure_vault',
        name: 'Mở Khóa Kho Báu',
        shortDesc: 'Xoay vòng mã ghép chữ mở rương vàng',
        sourceTag: 'Safe Cracker',
        accent: 'amber',
        minCards: 1,
        scoreUnit: 'điểm',
        lowerIsBetter: false,
    },
];

export const ACCENT_STYLES = {
    emerald: {
        hoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-600',
        pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    sky: {
        hoverBorder: 'hover:border-sky-400 dark:hover:border-sky-600',
        pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    cyan: {
        hoverBorder: 'hover:border-cyan-400 dark:hover:border-cyan-600',
        pill: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    },
    teal: {
        hoverBorder: 'hover:border-teal-400 dark:hover:border-teal-600',
        pill: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    },
    amber: {
        hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-600',
        pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    orange: {
        hoverBorder: 'hover:border-orange-400 dark:hover:border-orange-600',
        pill: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    },
    rose: {
        hoverBorder: 'hover:border-rose-400 dark:hover:border-rose-600',
        pill: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    },
};

export const shuffleList = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

export const cleanVocabFront = (raw = '') => {
    return String(raw)
        .replace(/[（([][\u3040-\u309F\u30A0-\u30FFー\s]+[）)\]]/g, '')
        .trim();
};

export const shortMeaning = (raw = '', maxLen = 48) => {
    const clean = String(raw).replace(/\s+/g, ' ').trim();
    if (clean.length <= maxLen) return clean;
    const firstPart = clean.split(/[;\n]/)[0].trim();
    if (firstPart.length <= maxLen) return firstPart;
    return `${firstPart.slice(0, maxLen - 1)}…`;
};

export const normalizeGameCards = (cards = []) => {
    return (cards || [])
        .map((card, idx) => {
            const term = cleanVocabFront(card.front || card.frontWithFurigana || '');
            const meaning = String(card.back || '').trim();
            const reading = String(card.reading || '').trim();
            const hasKanji = /[\u4E00-\u9FAF]/.test(term);
            const spellTarget = (hasKanji && reading) ? reading.replace(/\s+/g, '') : term.replace(/\s+/g, '');

            return {
                id: card.id || `card_${idx}`,
                term,
                meaning,
                shortMeaning: shortMeaning(meaning),
                reading,
                sinoVietnamese: String(card.sinoVietnamese || '').trim(),
                spellTarget,
                rawCard: card,
            };
        })
        .filter(c => c.term && c.meaning);
};

export const buildOptionsForCard = (correctCard, pool, count = 4) => {
    const others = shuffleList(
        pool.filter(c => c.id !== correctCard.id && c.shortMeaning.toLowerCase() !== correctCard.shortMeaning.toLowerCase())
    ).slice(0, Math.max(0, count - 1));
    return shuffleList([correctCard, ...others]);
};

const HIRAGANA_DECOYS = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわんがぎぐげござじずぜぞだでどばびぶべぼぱぴぷぺぽっゃゅょ'];
const KATAKANA_DECOYS = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゲゴザジズゼゾダデドバビブベボパピプペポッー'];
const LATIN_DECOYS = [...'abcdefghijklmnopqrstuvwxyz'];

export const getDecoyCharsForTarget = (targetStr = '', count = 6) => {
    const chars = [...targetStr];
    const existing = new Set(chars.map(c => c.toLowerCase()));
    let bank = LATIN_DECOYS;
    if (/[\u3040-\u309F]/.test(targetStr)) bank = HIRAGANA_DECOYS;
    else if (/[\u30A0-\u30FF]/.test(targetStr)) bank = KATAKANA_DECOYS;

    return shuffleList(bank.filter(ch => !existing.has(ch.toLowerCase()))).slice(0, count);
};

const BEST_KEY_PREFIX = 'quizki_arcade_best_v2_';

export const katakanaToHiragana = (str = '') => {
    return String(str).replace(/[\u30A1-\u30F6]/g, ch =>
        String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
};

const ROMAJI_TABLE = [
    ['sha', 'しゃ'], ['shu', 'しゅ'], ['sho', 'しょ'], ['shi', 'し'],
    ['chi', 'ち'], ['cha', 'ちゃ'], ['chu', 'ちゅ'], ['cho', 'ちょ'],
    ['tsu', 'つ'], ['kya', 'きゃ'], ['kyu', 'きゅ'], ['kyo', 'きょ'],
    ['gya', 'ぎゃ'], ['gyu', 'ぎゅ'], ['gyo', 'ぎょ'],
    ['nya', 'にゃ'], ['nyu', 'にゅ'], ['nyo', 'にょ'],
    ['hya', 'ひゃ'], ['hyu', 'ひゅ'], ['hyo', 'ひょ'],
    ['bya', 'びゃ'], ['byu', 'びゅ'], ['byo', 'びょ'],
    ['pya', 'ぴゃ'], ['pyu', 'ぴゅ'], ['pyo', 'ぴょ'],
    ['mya', 'みゃ'], ['myu', 'みゅ'], ['myo', 'みょ'],
    ['rya', 'りゃ'], ['ryu', 'りゅ'], ['ryo', 'りょ'],
    ['ja', 'じゃ'], ['ju', 'じゅ'], ['jo', 'じょ'], ['jya', 'じゃ'], ['jyu', 'じゅ'], ['jyo', 'じょ'],
    ['sya', 'しゃ'], ['syu', 'しゅ'], ['syo', 'しょ'],
    ['tya', 'ちゃ'], ['tyu', 'ちゅ'], ['tyo', 'ちょ'],
    ['dya', 'ぢゃ'], ['dyu', 'ぢゅ'], ['dyo', 'ぢょ'],
    ['fa', 'ふぁ'], ['fi', 'ふぃ'], ['fe', 'ふぇ'], ['fo', 'ふぉ'],
    ['ka', 'か'], ['ki', 'き'], ['ku', 'く'], ['ke', 'け'], ['ko', 'こ'],
    ['ga', 'が'], ['gi', 'ぎ'], ['gu', 'ぐ'], ['ge', 'げ'], ['go', 'ご'],
    ['sa', 'さ'], ['si', 'し'], ['su', 'す'], ['se', 'せ'], ['so', 'そ'],
    ['za', 'ざ'], ['zi', 'じ'], ['ji', 'じ'], ['zu', 'ず'], ['ze', 'ぜ'], ['zo', 'ぞ'],
    ['ta', 'た'], ['ti', 'ち'], ['tu', 'つ'], ['te', 'て'], ['to', 'と'],
    ['da', 'だ'], ['di', 'ぢ'], ['du', 'づ'], ['de', 'で'], ['do', 'ど'],
    ['na', 'な'], ['ni', 'に'], ['nu', 'ぬ'], ['ne', 'ね'], ['no', 'の'],
    ['ha', 'は'], ['hi', 'ひ'], ['hu', 'ふ'], ['fu', 'ふ'], ['he', 'へ'], ['ho', 'ほ'],
    ['ba', 'ば'], ['bi', 'び'], ['bu', 'ぶ'], ['be', 'べ'], ['bo', 'ぼ'],
    ['pa', 'ぱ'], ['pi', 'ぴ'], ['pu', 'ぷ'], ['pe', 'ぺ'], ['po', 'ぽ'],
    ['ma', 'ま'], ['mi', 'み'], ['mu', 'む'], ['me', 'め'], ['mo', 'も'],
    ['ya', 'や'], ['yu', 'ゆ'], ['yo', 'よ'],
    ['ra', 'ら'], ['ri', 'り'], ['ru', 'る'], ['re', 'れ'], ['ro', 'ろ'],
    ['la', 'ら'], ['li', 'り'], ['lu', 'る'], ['le', 'れ'], ['lo', 'ろ'],
    ['wa', 'わ'], ['wo', 'を'], ['nn', 'ん'], ["n'", 'ん'],
    ['a', 'あ'], ['i', 'い'], ['u', 'う'], ['e', 'え'], ['o', 'お'],
    ['-', 'ー'],
];

export const romajiToHiragana = (raw = '') => {
    const s = katakanaToHiragana(String(raw).toLowerCase().trim()).replace(/\s+/g, '');
    let out = '';
    let i = 0;
    while (i < s.length) {
        // Double consonant (sokuon) e.g. kk, tt, pp, ss, cc
        if (
            i + 1 < s.length &&
            s[i] === s[i + 1] &&
            /[bcdfghjklmpqrstvwxyz]/.test(s[i]) &&
            s[i] !== 'n'
        ) {
            out += 'っ';
            i += 1;
            continue;
        }
        // Special 'tch' -> 'っち'
        if (s.slice(i, i + 3) === 'tch') {
            out += 'っ';
            i += 1;
            continue;
        }
        let matched = false;
        for (const [rom, kana] of ROMAJI_TABLE) {
            if (s.startsWith(rom, i)) {
                out += kana;
                i += rom.length;
                matched = true;
                break;
            }
        }
        if (matched) continue;
        // Standalone 'n' before non-vowel or end of string -> 'ん'
        if (s[i] === 'n' && (i + 1 === s.length || !/[aiueoy]/.test(s[i + 1]))) {
            out += 'ん';
            i += 1;
            continue;
        }
        out += s[i];
        i += 1;
    }
    return out;
};

/**
 * Checks whether user keyboard input matches a vocabulary card's term, reading,
 * or spellTarget — accepting Kanji, Hiragana, Katakana, or Romaji effortlessly.
 */
export const matchesCardInput = (typedRaw = '', card = null) => {
    if (!card) return false;
    const cleaned = String(typedRaw).trim().toLowerCase().replace(/\s+/g, '');
    if (!cleaned) return false;

    const candidates = [card.term, card.reading, card.spellTarget]
        .filter(Boolean)
        .map(v => String(v).trim().toLowerCase().replace(/\s+/g, ''));

    if (candidates.includes(cleaned)) return true;

    const typedHira = romajiToHiragana(cleaned);
    const candidateHiras = candidates.map(c => katakanaToHiragana(c));
    return candidateHiras.includes(typedHira);
};

export const getLocalizedGameMeta = (game, isEnglishMode = false) => {
    if (!game || !isEnglishMode) return game;
    if (game.id === 'sushi_conveyor') {
        return {
            ...game,
            name: 'Quầy Fast Food',
            shortDesc: 'Phục vụ đúng món ăn cho khách',
            sourceTag: 'Food Bar Express'
        };
    }
    if (game.id === 'train_switch') {
        return {
            ...game,
            name: 'Tàu Điện Ngầm Express',
            shortDesc: 'Chuyển làn ray lao qua đúng cổng ga',
            sourceTag: 'Metro Runner'
        };
    }
    return game;
};

export const getGameBestScore = (folderId, gameId) => {
    try {
        const raw = localStorage.getItem(`${BEST_KEY_PREFIX}${folderId || 'all'}_${gameId}`);
        if (raw === null) return null;
        const num = Number(raw);
        return Number.isFinite(num) ? num : null;
    } catch {
        return null;
    }
};

export const saveGameBestScore = (folderId, gameId, value, lowerIsBetter = false) => {
    try {
        const current = getGameBestScore(folderId, gameId);
        const isNewBest = current === null || (lowerIsBetter ? value < current : value > current);
        if (isNewBest) {
            localStorage.setItem(`${BEST_KEY_PREFIX}${folderId || 'all'}_${gameId}`, String(value));
        }
        return { isNewBest, best: isNewBest ? value : current };
    } catch {
        return { isNewBest: false, best: value };
    }
};
