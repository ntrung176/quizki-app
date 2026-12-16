#!/usr/bin/env node
/**
 * QuizKi Clean Open-Corpus English Vocabulary Builder (NGSL + TSL + BSL + NAWL)
 * -----------------------------------------------------------------------------
 * Ingests official CC BY-SA 4.0 wordlists (Browne, Culligan & Phillips),
 * open-dict-data US & UK IPA transcriptions, and cleaned FVDP Vietnamese definitions,
 * filtering out trivial function words and archaic dictionary tags.
 *
 * Output under `public/data/english/`:
 *   - manifest.json
 *   - tsl.json  (TOEIC Service List)
 *   - nawl.json (IELTS Academic Word List)
 *   - bsl.json  (Business Service List)
 *   - ngsl.json (Core English Foundation, trivial stop words stripped)
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SOURCES = {
    ngsl: 'https://raw.githubusercontent.com/koba-ninkigumi/ngsl/master/NGSL-1.01.csv',
    tsl: 'https://raw.githubusercontent.com/koba-ninkigumi/ngsl/master/TSL-1.1_en.csv',
    bsl: 'https://raw.githubusercontent.com/koba-ninkigumi/ngsl/master/BSL-1.01.txt',
    nawl: 'https://raw.githubusercontent.com/koba-ninkigumi/ngsl/master/NAWL-1.0.csv',
    ipa_us: 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_US.txt',
    ipa_uk: 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_UK.txt',
    anhviet: 'https://raw.githubusercontent.com/yenthanh132/avdict-database-sqlite-converter/master/anhviet109K.txt'
};

// Trivial function words & honorifics that bloat beginner lists without TOEIC/IELTS value
const STOP_WORDS = new Set([
    'a', 'an', 'the', 'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being',
    'and', 'or', 'but', 'if', 'of', 'at', 'by', 'for', 'with', 'about', 'into',
    'through', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under',
    'i', 'me', 'my', 'mine', 'myself', 'you', 'your', 'yours', 'yourself',
    'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself',
    'it', 'its', 'itself', 'we', 'us', 'our', 'ours', 'ourselves',
    'they', 'them', 'their', 'theirs', 'themselves', 'this', 'that', 'these', 'those',
    'who', 'whom', 'whose', 'which', 'what', 'where', 'when', 'why', 'how',
    'do', 'does', 'did', 'have', 'has', 'had', 'will', 'would', 'shall', 'should',
    'can', 'could', 'may', 'might', 'must', 'not', 'no', 'yes', 'oh', 'hi', 'hey',
    'ok', 'okay', 'mister', 'mr', 'mrs', 'ms', 'miss', 'sir', 'madam',
    'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'here', 'there', 'then', 'than', 'so', 'too', 'very', 'just', 'now', 'also', 'all', 'some', 'any', 'each', 'more', 'most', 'other', 'such'
]);

const fetchText = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return (await res.text()).replace(/^\uFEFF/, '');
};

const parseWordList = (text) => {
    const lines = text.split(/\r?\n/);
    const words = [];
    const seen = new Set();
    for (const rawLine of lines) {
        const line = rawLine.replace(/^\uFEFF/, '').trim();
        if (!line) continue;
        const first = line.split(/[,\t;]/)[0].replace(/^["']|["']$/g, '').trim().toLowerCase();
        if (!first || /^(lemma|word|headword|rank|sfi|frequency|ngsl|tsl|bsl|nawl)$/i.test(first)) continue;
        if (!/^[a-z][a-z'-]{2,28}$/.test(first)) continue;
        if (STOP_WORDS.has(first)) continue;
        if (seen.has(first)) continue;
        seen.add(first);
        words.push(first);
    }
    return words;
};

const parseIpaDict = (text) => {
    const map = new Map();
    for (const rawLine of text.split(/\r?\n/)) {
        const tabIdx = rawLine.indexOf('\t');
        if (tabIdx <= 0) continue;
        const word = rawLine.slice(0, tabIdx).trim().toLowerCase();
        const ipaRaw = rawLine.slice(tabIdx + 1).trim();
        if (!word || !ipaRaw || map.has(word)) continue;
        map.set(word, ipaRaw.split(',')[0].trim());
    }
    return map;
};

const mapViPosToCode = (raw = '') => {
    const p = raw.toLowerCase();
    if (p.includes('danh từ')) return 'n';
    if (p.includes('ngoại động từ') || p.includes('nội động từ') || p.includes('động từ')) return 'v';
    if (p.includes('tính từ')) return 'adj';
    if (p.includes('phó từ') || p.includes('trạng từ')) return 'adv';
    if (p.includes('giới từ')) return 'prep';
    if (p.includes('liên từ')) return 'conj';
    return '';
};

/**
 * Clean messy archaic FVDP dictionary definitions into crisp learner-friendly Vietnamese
 */
const cleanVietnameseMeaning = (raw = '') => {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Drop cross-reference-only lines like "(như) ..." or "(viết tắt)..."
    if (/^\((như|viết tắt|xem|cũ|từ cổ|từ lóng|thông tục|địa phương)/i.test(s)) return '';
    // Remove double-parenthesis notes like ((cũng) repertory)
    s = s.replace(/\(\([^)]*\)\)/g, '');
    // Remove leading/inline noisy dictionary tags
    s = s.replace(/\((thường|viết tắt|từ Mỹ[^)]*|nghĩa Mỹ|từ Anh[^)]*|thông tục|từ lóng|nghĩa bóng|số nhiều|động vật học|thực vật học|giải phẫu|từ cổ|như|cũ|hàng hải|quân sự|địa chất|hoá học|vật lý|toán học|kỹ thuật|y học|pháp lý|tài chính|thương mại|kinh tế|ngôn ngữ học|triết học|tâm lý học|kiến trúc|âm nhạc|thể thao|điện học|cơ khí)[^)]*\)/gi, '');
    // Clean dangling punctuation & excess commas/spaces
    s = s.replace(/^[,;:\s-]+|[,;:\s-]+$/g, '').replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').trim();
    if (s.length < 2 || s.length > 85) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
};

const parseAnhViet = (text, neededWords) => {
    const dict = new Map();
    const lines = text.split(/\r?\n/);

    let currentWord = null;
    let current = null;

    const flush = () => {
        if (!currentWord || !current) return;
        if (neededWords.has(currentWord)) {
            const meanings = current.meanings.slice(0, 2);
            if (meanings.length === 0) return;
            const existing = dict.get(currentWord);
            if (!existing || (!existing.back && meanings.length > 0)) {
                dict.set(currentWord, {
                    ipa: current.ipa,
                    pos: current.pos,
                    back: meanings.join('; '),
                    example: current.example,
                    exampleMeaning: current.exampleMeaning
                });
            }
        }
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        if (line.startsWith('@')) {
            flush();
            const rest = line.slice(1).trim();
            const slashIdx = rest.indexOf('/');
            const headword = (slashIdx > 0 ? rest.slice(0, slashIdx) : rest).trim().toLowerCase();
            if (!neededWords.has(headword)) {
                currentWord = null;
                current = null;
                continue;
            }
            let ipa = '';
            if (slashIdx >= 0) {
                const endSlash = rest.indexOf('/', slashIdx + 1);
                if (endSlash > slashIdx) ipa = rest.slice(slashIdx, endSlash + 1).trim();
            }
            currentWord = headword;
            current = { ipa, pos: '', meanings: [], example: '', exampleMeaning: '' };
            continue;
        }

        if (!current) continue;

        if (line.startsWith('*')) {
            if (!current.pos) current.pos = mapViPosToCode(line.slice(1).trim());
        } else if (line.startsWith('-')) {
            const cleaned = cleanVietnameseMeaning(line.slice(1));
            if (cleaned && current.meanings.length < 2 && !current.meanings.includes(cleaned)) {
                current.meanings.push(cleaned);
            }
        } else if (line.startsWith('=') && !current.example) {
            const plusIdx = line.indexOf('+');
            if (plusIdx > 2) {
                const exEn = line.slice(1, plusIdx).trim();
                const exVi = line.slice(plusIdx + 1).trim();
                // Prefer full sentence examples (at least 4 words, starts with letter)
                if (exEn.split(/\s+/).length >= 4 && exEn.length <= 130 && exVi.length >= 6) {
                    const fmtEn = exEn.charAt(0).toUpperCase() + exEn.slice(1);
                    const fmtVi = exVi.charAt(0).toUpperCase() + exVi.slice(1);
                    current.example = /[.!?]$/.test(fmtEn) ? fmtEn : `${fmtEn}.`;
                    current.exampleMeaning = /[.!?]$/.test(fmtVi) ? fmtVi : `${fmtVi}.`;
                }
            }
        }
    }
    flush();
    return dict;
};

const SUFFIX_RE = /(ations?|itions?|ments?|nesses?|ities?|ances?|ences?|able|ible|ically|ally|ious|eous|tive|sive|less|ful|ing|ize|ise|ify|ate|ous|ive|ent|ant|ory|ary|ist|ism|er|or|al|ic|ly|ed|en|y)$/i;

const getStem = (word) => {
    if (word.length < 4) return null;
    const stripped = word.replace(SUFFIX_RE, '');
    if (stripped.length >= 4 && stripped.length < word.length) return stripped;
    return word.length >= 4 ? word : null;
};

const buildWordFamilyIndex = (allWords, dictMap) => {
    const buckets = new Map();
    for (const w of allWords) {
        const stem = getStem(w);
        if (!stem || stem.length < 4) continue;
        if (!buckets.has(stem)) buckets.set(stem, []);
        buckets.get(stem).push(w);
    }

    const familyMap = new Map();
    for (const [, members] of buckets.entries()) {
        if (members.length < 2 || members.length > 7) continue;
        const formatted = members
            .slice(0, 4)
            .map(m => {
                const p = dictMap.get(m)?.pos;
                return p ? `${m} (${p})` : m;
            })
            .join(' • ');
        for (const m of members) {
            if (!familyMap.has(m)) familyMap.set(m, formatted);
        }
    }
    return familyMap;
};

const main = async () => {
    console.log('Downloading & cleaning open English wordlists + US/UK IPA...');
    const [ngslRaw, tslRaw, bslRaw, nawlRaw, ipaUsRaw, ipaUkRaw, avRaw] = await Promise.all([
        fetchText(SOURCES.ngsl),
        fetchText(SOURCES.tsl),
        fetchText(SOURCES.bsl),
        fetchText(SOURCES.nawl),
        fetchText(SOURCES.ipa_us),
        fetchText(SOURCES.ipa_uk),
        fetchText(SOURCES.anhviet)
    ]);

    const ngslWords = parseWordList(ngslRaw);
    const tslWords = parseWordList(tslRaw);
    const bslWords = parseWordList(bslRaw);
    const nawlWords = parseWordList(nawlRaw);

    const allUniqueSet = new Set([...ngslWords, ...tslWords, ...bslWords, ...nawlWords]);
    const ipaUsMap = parseIpaDict(ipaUsRaw);
    const ipaUkMap = parseIpaDict(ipaUkRaw);
    const avMap = parseAnhViet(avRaw, allUniqueSet);
    const familyMap = buildWordFamilyIndex([...allUniqueSet], avMap);

    const buildPack = (id, words, meta) => {
        const items = [];
        for (const w of words) {
            const av = avMap.get(w);
            if (!av || !av.back) continue;
            const ipa = ipaUsMap.get(w) || ipaUkMap.get(w) || av.ipa || '';
            const item = { w, p: ipa, pos: av.pos || '', m: av.back };
            const wf = familyMap.get(w);
            if (wf && wf.includes('•')) item.wf = wf;
            if (av.example) {
                item.ex = av.example;
                item.exm = av.exampleMeaning || '';
            }
            items.push(item);
        }

        const fileName = `${id}.json`;
        const filePath = path.join(OUT_DIR, fileName);
        fs.writeFileSync(filePath, JSON.stringify({ id, ...meta, total: items.length, words: items }), 'utf8');
        const sizeKb = Math.round(fs.statSync(filePath).size / 1024);
        console.log(`Wrote ${fileName}: ${items.length} cleaned cards (${sizeKb} KB)`);

        return {
            id, file: fileName, track: meta.track, badge: meta.badge, level: meta.level,
            title: meta.title, subtitle: meta.subtitle, accent: meta.accent,
            total: items.length, unitSize: 25, source: meta.source
        };
    };

    const packs = [
        buildPack('tsl', tslWords, {
            track: 'toeic', badge: 'TOEIC 650–800 • TSL 1.1', level: 'TOEIC 700',
            title: 'Trọn bộ TSL — TOEIC Service List',
            subtitle: 'Kho từ vựng chuyên biệt phủ ~99% đề thi TOEIC thực tế (đã lọc từ chức năng)',
            accent: 'emerald', source: 'TSL 1.1 (CC BY-SA 4.0) + IPA US/UK'
        }),
        buildPack('nawl', nawlWords, {
            track: 'ielts', badge: 'IELTS 6.5–8.5 • NAWL 1.0', level: 'IELTS 7.5',
            title: 'Trọn bộ NAWL — IELTS Academic Word List',
            subtitle: 'Kho từ vựng học thuật chuẩn đại học cho IELTS Reading & Writing Task 2',
            accent: 'teal', source: 'NAWL 1.0 (CC BY-SA 4.0) + IPA US/UK'
        }),
        buildPack('bsl', bslWords, {
            track: 'toeic', badge: 'TOEIC 800+ • BSL 1.01', level: 'TOEIC 850',
            title: 'Trọn bộ BSL — Business Service List',
            subtitle: 'Từ vựng Thương mại, Tài chính, Hợp đồng & Quản trị doanh nghiệp cao cấp',
            accent: 'sky', source: 'BSL 1.01 (CC BY-SA 4.0) + IPA US/UK'
        }),
        buildPack('ngsl', ngslWords, {
            track: 'toeic', badge: 'Nền tảng A2–B2 • NGSL 1.01', level: 'TOEIC 500 / IELTS 5.5',
            title: 'Trọn bộ NGSL — Từ Cốt Lõi Tiếng Anh',
            subtitle: 'Từ vựng nền tảng tần suất cao nhất cho giao tiếp, TOEIC 500+ và IELTS 5.5+',
            accent: 'amber', source: 'NGSL 1.01 (CC BY-SA 4.0) + IPA US/UK'
        })
    ];

    const totalAllWords = packs.reduce((sum, p) => sum + p.total, 0);
    const manifest = { version: 2, generatedAt: new Date().toISOString(), totalWords: totalAllWords, packs };
    fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`DONE! Cleaned manifest written: ${totalAllWords} words across ${packs.length} packs.`);
};

main().catch((err) => { console.error(err); process.exit(1); });
