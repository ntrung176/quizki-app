#!/usr/bin/env node
/**
 * QuizKi Open-Source English Corpus Enricher (100% Legal Open-Licensed Datasets)
 * -----------------------------------------------------------------------------
 * Combines:
 *  1. CEFR-J 1.5 (A1-B2) + Octanove 1.0 (C1-C2) [CC BY-SA 4.0] -> exact CEFR & primary POS
 *  2. open-dict-data ipa-dict en_US + en_UK [MIT] -> normalized clean learner US & UK IPA
 *  3. Wordset Dictionary a-z [CC BY-SA 4.0] -> crisp English definitions & modern synonyms
 *  4. Tatoeba EN-VI sentence corpus [CC-BY 2.0] -> real bilingual modern example sentences
 *  5. QuizKi curated themed_decks.json + archaic-gloss detector/cleaner
 *
 * Writes enriched compact JSONs back to `public/data/english/{ngsl,tsl,bsl,nawl}.json`,
 * generates `public/data/english/cefr_summary.json` & updated `manifest.json`,
 * and outputs `scratch/en_needs_ai_scrub.json` listing words needing targeted AI polish.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data', 'english');
const CACHE_DIR = path.join(
    'C:', 'Users', 'NTRUNG', '.gemini', 'antigravity', 'brain',
    'bec9832a-2687-4d3d-8fb1-80b663a60706', 'scratch', 'open_en_cache'
);
fs.mkdirSync(CACHE_DIR, { recursive: true });

const BZIP2_BIN = 'C:\\Program Files\\Git\\usr\\bin\\bzip2.exe';

const URLS = {
    cefrj: 'https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv',
    octanove: 'https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/octanove-vocabulary-profile-c1c2-1.0.csv',
    ipaUs: 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_US.txt',
    ipaUk: 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_UK.txt',
    tatoebaVie: 'https://downloads.tatoeba.org/exports/per_language/vie/vie_sentences.tsv.bz2',
    tatoebaLinks: 'https://downloads.tatoeba.org/exports/per_language/vie/vie-eng_links.tsv.bz2',
    tatoebaEng: 'https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2'
};

const CEFR_RANK = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

const POS_NORM = {
    noun: 'n', n: 'n',
    verb: 'v', v: 'v',
    adjective: 'adj', adj: 'adj',
    adverb: 'adv', adv: 'adv',
    preposition: 'prep', prep: 'prep',
    conjunction: 'conj', conj: 'conj',
    pronoun: 'pron', pron: 'pron',
    determiner: 'det', det: 'det',
    interjection: 'interj', interj: 'interj',
    'modal auxiliary': 'v', 'be-verb': 'v', 'do-verb': 'v', 'have-verb': 'v',
    number: 'n'
};

// Convert narrow phonetic ipa-dict notation (ɫ, ɹ, ɝ, ɚ) into crisp Oxford/Cambridge learner IPA
const normalizeLearnerIpa = (raw = '') => {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s.split(',')[0].trim();
    s = s
        .replace(/ɫ/g, 'l')
        .replace(/ɹ/g, 'r')
        .replace(/ɝ/g, 'ɜːr')
        .replace(/ɚ/g, 'ər')
        .replace(/ɡ/g, 'g')
        .replace(/ːː/g, 'ː')
        .replace(/\s+/g, '');
    if (!s.startsWith('/')) s = `/${s}`;
    if (!s.endsWith('/')) s = `${s}/`;
    return s;
};

const downloadCached = async (url, localName, binary = false) => {
    const dest = path.join(CACHE_DIR, localName);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 100) {
        return dest;
    }
    console.log(`Downloading ${localName}...`);
    const res = await fetch(url, { headers: { 'User-Agent': 'QuizKi-OpenCorpus/2.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    if (binary) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(dest, buf);
    } else {
        const txt = await res.text();
        fs.writeFileSync(dest, txt, 'utf8');
    }
    return dest;
};

const ensureDecompressed = (bz2Path) => {
    const outPath = bz2Path.replace(/\.bz2$/i, '');
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 100) return outPath;
    console.log(`Decompressing ${path.basename(bz2Path)}...`);
    execFileSync(BZIP2_BIN, ['-dk', '-f', bz2Path]);
    return outPath;
};

const parseIpaFile = (filePath) => {
    const map = new Map();
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const tab = line.indexOf('\t');
        if (tab <= 0) continue;
        const w = line.slice(0, tab).trim().toLowerCase();
        const ipa = normalizeLearnerIpa(line.slice(tab + 1));
        if (w && ipa && !map.has(w)) map.set(w, ipa);
    }
    return map;
};

const parseCefrCsv = (filePath, outMap) => {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(',');
        const rawHead = (cols[0] || '').trim();
        const rawPos = (cols[1] || '').trim().toLowerCase();
        const level = (cols[2] || '').trim().toUpperCase();
        if (!rawHead || !CEFR_RANK[level]) continue;
        const pos = POS_NORM[rawPos] || '';

        // Some CEFR-J headwords have slashes like "color/colour" or "a.m./A.M."
        const variants = rawHead.split('/').map(v => v.trim().toLowerCase()).filter(Boolean);
        for (const w of variants) {
            if (!/^[a-z][a-z'-]{1,28}$/.test(w)) continue;
            const existing = outMap.get(w);
            if (!existing || CEFR_RANK[level] < CEFR_RANK[existing.cefr]) {
                outMap.set(w, { cefr: level, pos: pos || existing?.pos || '' });
            } else if (existing && !existing.pos && pos) {
                existing.pos = pos;
            }
        }
    }
};

// Download & parse Wordset dictionary a..z (CC BY-SA 4.0) for needed words only
const loadWordsetForWords = async (neededSet) => {
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    const result = new Map();
    const wordsetDir = path.join(CACHE_DIR, 'wordset');
    fs.mkdirSync(wordsetDir, { recursive: true });

    // Fetch in small parallel waves of 6
    for (let i = 0; i < letters.length; i += 6) {
        const wave = letters.slice(i, i + 6);
        await Promise.all(wave.map(async (ch) => {
            const p = path.join(wordsetDir, `${ch}.json`);
            if (!fs.existsSync(p) || fs.statSync(p).size < 100) {
                const url = `https://raw.githubusercontent.com/wordset/wordset-dictionary/master/data/${ch}.json`;
                const res = await fetch(url);
                if (res.ok) {
                    fs.writeFileSync(p, await res.text(), 'utf8');
                }
            }
        }));
    }

    for (const ch of letters) {
        const p = path.join(wordsetDir, `${ch}.json`);
        if (!fs.existsSync(p)) continue;
        let data;
        try {
            data = JSON.parse(fs.readFileSync(p, 'utf8'));
        } catch {
            continue;
        }
        for (const [rawWord, entry] of Object.entries(data)) {
            const w = rawWord.toLowerCase();
            if (!neededSet.has(w)) continue;
            const meanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
            if (meanings.length === 0) continue;
            result.set(w, meanings);
        }
    }
    return result;
};

const pickBestWordsetEntry = (meanings, preferredPos) => {
    if (!Array.isArray(meanings) || meanings.length === 0) return null;
    // Prefer modern non-dialect/non-archaic senses matching preferredPos and having an example
    const scoreSense = (m) => {
        let score = 0;
        const sp = POS_NORM[String(m.speech_part || '').toLowerCase()] || '';
        if (preferredPos && sp === preferredPos) score += 25;
        const labels = (m.labels || []).map(l => String(l.name || '').toLowerCase()).join(' ');
        if (/archaic|obsolete|slang|vulgar|dialect|dated|rare|botany|zoology|anatomy|heraldry|nautical/i.test(labels)) {
            score -= 40;
        }
        const def = String(m.def || '').trim();
        if (def.length >= 12 && def.length <= 95) score += 12;
        else if (def.length > 130) score -= 10;
        if (/^\(?archaic|\(?obsolete|\(?slang|genus of|family of|species of/i.test(def)) score -= 50;
        if (m.example && m.example.length >= 20 && m.example.length <= 115) score += 8;
        if (Array.isArray(m.synonyms) && m.synonyms.length > 0) score += 3;
        return score;
    };

    const sorted = [...meanings].sort((a, b) => scoreSense(b) - scoreSense(a));
    const best = sorted[0];
    let def = String(best?.def || '').trim();
    if (def.length > 110) {
        def = def.slice(0, 106).replace(/[,;\s]+[^,;\s]*$/, '').trim();
    }
    const pos = POS_NORM[String(best?.speech_part || '').toLowerCase()] || '';
    const allSyns = [];
    for (const m of sorted.slice(0, 3)) {
        for (const s of m.synonyms || []) {
            const clean = String(s || '').trim().toLowerCase();
            if (/^[a-z][a-z -]{2,22}$/.test(clean) && !allSyns.includes(clean)) {
                allSyns.push(clean);
            }
        }
    }
    return { def, pos, synonyms: allSyns };
};

// Build Tatoeba EN-VI sentence index mapped to our target words
const buildTatoebaIndex = async (neededSet) => {
    const vieBz2 = await downloadCached(URLS.tatoebaVie, 'vie_sentences.tsv.bz2', true);
    const linksBz2 = await downloadCached(URLS.tatoebaLinks, 'vie-eng_links.tsv.bz2', true);
    const engBz2 = await downloadCached(URLS.tatoebaEng, 'eng_sentences.tsv.bz2', true);

    const viePath = ensureDecompressed(vieBz2);
    const linksPath = ensureDecompressed(linksBz2);
    const engPath = ensureDecompressed(engBz2);

    // 1. Load Vietnamese sentences (id -> text)
    const vieMap = new Map();
    for (const line of fs.readFileSync(viePath, 'utf8').split(/\r?\n/)) {
        const parts = line.split('\t');
        if (parts.length < 3) continue;
        const id = parts[0];
        const text = parts[2].trim();
        if (text.length >= 8 && text.length <= 140) vieMap.set(id, text);
    }

    // 2. Load vie-eng links (engId -> vieId)
    const engToVieId = new Map();
    for (const line of fs.readFileSync(linksPath, 'utf8').split(/\r?\n/)) {
        const parts = line.split('\t');
        if (parts.length < 2) continue;
        const vieId = parts[0];
        const engId = parts[1];
        if (vieMap.has(vieId) && !engToVieId.has(engId)) {
            engToVieId.set(engId, vieId);
        }
    }
    console.log(`Tatoeba linked EN->VI pairs available: ${engToVieId.size}`);

    // 3. Stream-scan English sentences & score best clean natural sentence per target word
    const bestForWord = new Map(); // word -> { ex, exm, score }
    const engText = fs.readFileSync(engPath, 'utf8');
    let pos = 0;
    const len = engText.length;

    const scorePair = (en, vi) => {
        let s = 50;
        const words = en.split(/\s+/);
        if (words.length >= 6 && words.length <= 13) s += 20;
        else if (words.length < 5 || words.length > 17) s -= 25;
        if (en.length >= 28 && en.length <= 92) s += 15;
        if (/^[A-Z]/.test(en) && /[.?!]$/.test(en)) s += 10;
        // Prefer realistic adult/work/daily sentences over repetitive "Tom & Mary" Tatoeba sentences
        if (/\b(Tom|Mary|Sami|Layla|Boston)\b/.test(en)) s -= 22;
        if (/["'()\[\]{};:]/.test(en)) s -= 6;
        if (/fuck|shit|damn|kill|murder|suicide|drunk|sex|naked|stupid|idiot/i.test(en)) s -= 80;
        if (vi.length < 10 || vi.length > 130) s -= 15;
        return s;
    };

    while (pos < len) {
        let nl = engText.indexOf('\n', pos);
        if (nl === -1) nl = len;
        const line = engText.slice(pos, nl);
        pos = nl + 1;

        const t1 = line.indexOf('\t');
        if (t1 <= 0) continue;
        const engId = line.slice(0, t1);
        const vieId = engToVieId.get(engId);
        if (!vieId) continue;

        const t2 = line.indexOf('\t', t1 + 1);
        if (t2 <= t1) continue;
        const en = line.slice(t2 + 1).trim();
        if (en.length < 22 || en.length > 115) continue;
        const vi = vieMap.get(vieId);
        if (!vi) continue;

        const sc = scorePair(en, vi);
        if (sc < 35) continue;

        // Match exact lowercase word tokens + simple inflections back to base lemma
        const tokens = en.toLowerCase().match(/[a-z][a-z'-]{2,26}/g);
        if (!tokens) continue;
        const seenInSent = new Set();
        for (const tok of tokens) {
            const candidates = [tok];
            if (tok.endsWith('ies') && tok.length > 4) candidates.push(tok.slice(0, -3) + 'y');
            if (tok.endsWith('es') && tok.length > 4) candidates.push(tok.slice(0, -2));
            if (tok.endsWith('s') && tok.length > 3) candidates.push(tok.slice(0, -1));
            if (tok.endsWith('ed') && tok.length > 4) {
                candidates.push(tok.slice(0, -2), tok.slice(0, -1));
            }
            if (tok.endsWith('ing') && tok.length > 5) {
                candidates.push(tok.slice(0, -3), tok.slice(0, -3) + 'e');
            }

            for (const c of candidates) {
                if (!neededSet.has(c) || seenInSent.has(c)) continue;
                seenInSent.add(c);
                const bonus = c === tok ? 8 : 0; // strongly prefer exact lemma appearance
                const totalScore = sc + bonus;
                const prev = bestForWord.get(c);
                if (!prev || totalScore > prev.score) {
                    bestForWord.set(c, { ex: en, exm: vi, score: totalScore });
                }
            }
        }
    }

    console.log(`Tatoeba clean natural EN-VI examples matched: ${bestForWord.size}/${neededSet.size} unique words`);
    return bestForWord;
};

// Detect bad dictionary-fragment examples (e.g. "To say the lesson.", "On a par with.")
const isWeakFragmentExample = (ex = '', exm = '') => {
    const s = String(ex || '').trim();
    if (!s || s.length < 20) return true;
    if (/^To\s+[a-z]+/i.test(s) && !/^To\s+[a-z]+[^,]+,\s+/i.test(s)) return true;
    if (/^(On|In|At|By|Of|For|Under|With|Out of)\s+a\s+/i.test(s) && s.split(/\s+/).length <= 6) return true;
    if (!/[.?!]$/.test(s)) return true;
    if (s.split(/\s+/).length < 5) return true;
    if (!exm || String(exm).trim().length < 6) return true;
    if (/\(nghĩa bóng\)|\(của ai\)|\(cách|\(\.\.\.\)/i.test(exm)) return true;
    return false;
};

// Detect messy/archaic EVDict Vietnamese meanings that should be scrubbed cleanly
const isSuspectMeaning = (m = '') => {
    const s = String(m || '').trim();
    if (!s || s.length < 2) return true;
    if (s.length > 85) return true;
    if (/\((?:từ hiếm|nghĩa hiếm|từ cổ|cũ|lóng|như|của|thường|người|vật|để|làm|cho|không|đã|bằng|về|khi|trong|trên|ở)\b/i.test(s)) return true;
    if (/Khuôn giày|Hột đỗ đậu|Ngậm bồ hòn|không ra hầu toà|Điều cay đắng/i.test(s)) return true;
    if (/[()]{2,}|\.\.\./.test(s)) return true;
    return false;
};

// High-frequency polysemous words where old EVDict put archaic/obscure meaning first
const HIGH_FREQ_CLEAN_OVERRIDES = {
    say: { pos: 'v', m: 'nói, phát biểu, cho rằng' },
    work: { pos: 'v', m: 'làm việc; công việc, tác phẩm' },
    use: { pos: 'v', m: 'sử dụng, dùng; công dụng' },
    last: { pos: 'adj', m: 'cuối cùng, gần đây nhất; kéo dài' },
    pulse: { pos: 'n', m: 'nhịp mạch, xung nhịp' },
    pill: { pos: 'n', m: 'viên thuốc' },
    toll: { pos: 'n', m: 'phí cầu đường; tổn thất, thiệt hại' },
    aboard: { pos: 'adv', m: 'trên tàu, trên máy bay, lên khoang' },
    administer: { pos: 'v', m: 'quản lý, điều hành; cấp phát' },
    default: { pos: 'n', m: 'mặc định; vỡ nợ, không thực hiện nghĩa vụ' },
    par: { pos: 'n', m: 'mức chuẩn, ngang bằng (on a par with)' },
    consolidate: { pos: 'v', m: 'củng cố; hợp nhất, sáp nhập' },
    accelerate: { pos: 'v', m: 'tăng tốc, đẩy nhanh tiến độ' },
    quantum: { pos: 'n', m: 'lượng tử; bước nhảy vọt lớn' },
    right: { pos: 'adj', m: 'đúng, bên phải; quyền lợi' },
    left: { pos: 'adj', m: 'bên trái; còn lại' },
    kind: { pos: 'n', m: 'loại, kiểu; tử tế, tốt bụng' },
    light: { pos: 'n', m: 'ánh sáng, đèn; nhẹ, nhạt' },
    watch: { pos: 'v', m: 'xem, theo dõi; đồng hồ đeo tay' },
    spring: { pos: 'n', m: 'mùa xuân; lò xo; suối nước' },
    bear: { pos: 'v', m: 'chịu đựng, mang vác; con gấu' },
    well: { pos: 'adv', m: 'tốt, giỏi, khỏe mạnh; cái giếng' },
    still: { pos: 'adv', m: 'vẫn còn; đứng yên, tĩnh lặng' },
    even: { pos: 'adv', m: 'thậm chí, ngay cả; bằng phẳng, số chẵn' },
    back: { pos: 'n', m: 'lưng, phía sau; quay lại, ủng hộ' },
    point: { pos: 'n', m: 'điểm, ý chính; chỉ vào' },
    case: { pos: 'n', m: 'trường hợp, vụ việc; hộp đựng' },
    line: { pos: 'n', m: 'dòng, đường kẻ, hàng ngũ; dây chuyền' },
    state: { pos: 'n', m: 'trạng thái, bang, nhà nước; tuyên bố' },
    part: { pos: 'n', m: 'phần, bộ phận, vai diễn' },
    head: { pos: 'n', m: 'đầu, người đứng đầu; hướng tới' },
    face: { pos: 'n', m: 'khuôn mặt; đối mặt với' },
    turn: { pos: 'v', m: 'rẽ, xoay, chuyển thành; lượt' },
    set: { pos: 'v', m: 'đặt, thiết lập; bộ, tập hợp' },
    play: { pos: 'v', m: 'chơi, đóng vai; vở kịch' },
    stand: { pos: 'v', m: 'đứng, chịu đựng; gian hàng, lập trường' },
    fall: { pos: 'v', m: 'rơi, giảm xuống; mùa thu' },
    break: { pos: 'v', m: 'làm vỡ, phá vỡ; giờ nghỉ giải lao' },
    keep: { pos: 'v', m: 'giữ, duy trì, tiếp tục' },
    make: { pos: 'v', m: 'làm, tạo ra, khiến cho' },
    take: { pos: 'v', m: 'lấy, mang đi, mất (thời gian)' },
    give: { pos: 'v', m: 'đưa cho, tặng, cung cấp' },
    get: { pos: 'v', m: 'nhận được, trở nên, đến nơi' },
    put: { pos: 'v', m: 'đặt, để, bày tỏ' },
    bring: { pos: 'v', m: 'mang lại, đem đến' },
    draw: { pos: 'v', m: 'vẽ, thu hút, rút ra (kết luận)' },
    drive: { pos: 'v', m: 'lái xe, thúc đẩy; động lực' },
    pass: { pos: 'v', m: 'đi qua, vượt qua (kỳ thi), chuyển cho' },
    raise: { pos: 'v', m: 'nâng lên, tăng lên, gây quỹ, nuôi dưỡng' },
    reach: { pos: 'v', m: 'đạt tới, vươn tới, liên lạc được' },
    serve: { pos: 'v', m: 'phục vụ, đáp ứng mục đích' },
    show: { pos: 'v', m: 'cho thấy, trình bày; chương trình' },
    strike: { pos: 'v', m: 'đánh, tấn công; cuộc đình công' },
    support: { pos: 'v', m: 'hỗ trợ, ủng hộ; sự chống đỡ' },
    treat: { pos: 'v', m: 'đối xử, điều trị, chiêu đãi' },
    view: { pos: 'n', m: 'quan điểm, tầm nhìn; xem xét' },
    wear: { pos: 'v', m: 'mặc, đeo, đội; sự hao mòn' },
    novel: { pos: 'n', m: 'tiểu thuyết; mới lạ, độc đáo' },
    patient: { pos: 'n', m: 'bệnh nhân; kiên nhẫn' },
    content: { pos: 'n', m: 'nội dung; hài lòng' },
    minute: { pos: 'n', m: 'phút; biên bản cuộc họp; rất nhỏ' },
    second: { pos: 'n', m: 'giây; thứ hai; ủng hộ ý kiến' },
    mean: { pos: 'v', m: 'có nghĩa là, có ý định; trung bình' },
    leave: { pos: 'v', m: 'rời đi, để lại; kỳ nghỉ phép' },
    book: { pos: 'n', m: 'cuốn sách; đặt chỗ trước' },
    order: { pos: 'n', m: 'đơn hàng, thứ tự, mệnh lệnh; đặt hàng' },
    charge: { pos: 'n', m: 'chi phí, lệ phí; tính phí, phụ trách' },
    check: { pos: 'v', m: 'kiểm tra; tấm séc, hóa đơn' },
    clear: { pos: 'adj', m: 'rõ ràng, trong sáng; dọn sạch' },
    close: { pos: 'v', m: 'đóng lại, kết thúc; gần gũi' },
    cover: { pos: 'v', m: 'bao phủ, chi trả, đề cập đến; bìa sách' },
    cut: { pos: 'v', m: 'cắt, cắt giảm; vết cắt' },
    deal: { pos: 'n', m: 'thỏa thuận, giao dịch; xử lý (deal with)' },
    drop: { pos: 'v', m: 'rơi, giảm mạnh, bỏ; giọt nước' },
    file: { pos: 'n', m: 'hồ sơ, tệp tin; nộp đơn' },
    fine: { pos: 'adj', m: 'tốt, ổn; tiền phạt' },
    firm: { pos: 'n', m: 'công ty, hãng; chắc chắn, kiên quyết' },
    fix: { pos: 'v', m: 'sửa chữa, cố định, ấn định' },
    flat: { pos: 'adj', m: 'bằng phẳng, cố định; căn hộ (UK)' },
    form: { pos: 'n', m: 'mẫu đơn, hình thức; hình thành' },
    free: { pos: 'adj', m: 'miễn phí, tự do, rảnh rỗi' },
    ground: { pos: 'n', m: 'mặt đất, cơ sở lý do' },
    handle: { pos: 'v', m: 'xử lý, giải quyết; tay cầm' },
    hit: { pos: 'v', m: 'đánh trúng, đạt mức, tác động mạnh' },
    hold: { pos: 'v', m: 'cầm giữ, tổ chức (cuộc họp), chứa được' },
    host: { pos: 'n', m: 'chủ nhà, đơn vị đăng cai; dẫn chương trình' },
    interest: { pos: 'n', m: 'sự quan tâm, lợi ích, lãi suất' },
    issue: { pos: 'n', m: 'vấn đề, số báo; ban hành, cấp phát' },
    key: { pos: 'n', m: 'chìa khóa, phím; then chốt, chủ chốt' },
    land: { pos: 'n', m: 'đất đai, quốc gia; hạ cánh' },
    lead: { pos: 'v', m: 'dẫn dắt, dẫn đầu; khách hàng tiềm năng' },
    letter: { pos: 'n', m: 'bức thư, chữ cái' },
    list: { pos: 'n', m: 'danh sách; liệt kê, niêm yết' },
    live: { pos: 'v', m: 'sống, sinh sống; phát trực tiếp' },
    load: { pos: 'n', m: 'tải trọng, khối lượng; tải lên, chất hàng' },
    log: { pos: 'n', m: 'nhật ký ghi chép; khúc gỗ; đăng nhập' },
    lot: { pos: 'n', m: 'nhiều (a lot); lô đất, bãi đậu xe' },
    major: { pos: 'adj', m: 'chính, lớn, trọng đại; chuyên ngành đại học' },
    mark: { pos: 'n', m: 'dấu hiệu, điểm số; đánh dấu' },
    market: { pos: 'n', m: 'thị trường, chợ; tiếp thị sản phẩm' },
    master: { pos: 'n', m: 'bậc thầy, thạc sĩ; làm chủ, thành thạo' },
    match: { pos: 'v', m: 'khớp, phù hợp; trận đấu, que diêm' },
    matter: { pos: 'n', m: 'vấn đề, vật chất; quan trọng (it matters)' },
    measure: { pos: 'n', m: 'biện pháp, đơn vị đo; đo lường' },
    meet: { pos: 'v', m: 'gặp gỡ, đáp ứng (yêu cầu, hạn chót)' },
    mind: { pos: 'n', m: 'tâm trí, ý định; phiền lòng' },
    miss: { pos: 'v', m: 'nhớ nhung, bỏ lỡ, trễ (chuyến xe)' },
    model: { pos: 'n', m: 'mô hình, kiểu mẫu, người mẫu' },
    monitor: { pos: 'v', m: 'giám sát, theo dõi; màn hình máy tính' },
    move: { pos: 'v', m: 'di chuyển, chuyển nhà, làm cảm động; bước đi' },
    name: { pos: 'n', m: 'tên gọi, danh tiếng; đặt tên, bổ nhiệm' },
    nature: { pos: 'n', m: 'thiên nhiên, bản chất' },
    net: { pos: 'n', m: 'mạng lưới; ròng (lợi nhuận/trọng lượng ròng)' },
    note: { pos: 'n', m: 'ghi chú, lưu ý, tiền giấy' },
    notice: { pos: 'n', m: 'thông báo, chú ý; nhận thấy' },
    number: { pos: 'n', m: 'con số, số lượng' },
    object: { pos: 'n', m: 'vật thể, mục tiêu; phản đối (v)' },
    offer: { pos: 'v', m: 'đề nghị, cung cấp; lời đề nghị, ưu đãi' },
    office: { pos: 'n', m: 'văn phòng, cơ quan, chức vụ' },
    open: { pos: 'v', m: 'mở ra, khai trương; rộng mở, công khai' },
    option: { pos: 'n', m: 'lựa chọn, tùy chọn' },
    pack: { pos: 'v', m: 'đóng gói; gói, ba lô' },
    page: { pos: 'n', m: 'trang giấy, trang web' },
    paper: { pos: 'n', m: 'giấy, bài báo khoa học, tài liệu' },
    park: { pos: 'n', m: 'công viên; đỗ xe' },
    party: { pos: 'n', m: 'bữa tiệc, đảng phái, bên (trong hợp đồng)' },
    pay: { pos: 'v', m: 'trả tiền, thanh toán; tiền lương' },
    pick: { pos: 'v', m: 'chọn, nhặt, đón (pick up)' },
    piece: { pos: 'n', m: 'mảnh, miếng, tác phẩm' },
    place: { pos: 'n', m: 'địa điểm, vị trí; đặt, sắp xếp' },
    plan: { pos: 'n', m: 'kế hoạch, sơ đồ; lên kế hoạch' },
    plant: { pos: 'n', m: 'thực vật, cây trồng; nhà máy sản xuất' },
    plate: { pos: 'n', m: 'cái đĩa, biển số xe, tấm kim loại' },
    pool: { pos: 'n', m: 'hồ bơi, quỹ chung, nhóm nguồn lực' },
    position: { pos: 'n', m: 'vị trí, chức vụ, quan điểm' },
    post: { pos: 'n', m: 'bài đăng, chức vụ, bưu điện; đăng tải' },
    power: { pos: 'n', m: 'sức mạnh, quyền lực, điện năng' },
    practice: { pos: 'n', m: 'thực hành, luyện tập, thông lệ' },
    present: { pos: 'adj', m: 'hiện tại, có mặt; món quà; thuyết trình (v)' },
    press: { pos: 'v', m: 'nhấn, ép; báo chí, truyền thông' },
    price: { pos: 'n', m: 'giá cả; định giá' },
    print: { pos: 'v', m: 'in ấn; bản in' },
    process: { pos: 'n', m: 'quy trình, quá trình; xử lý' },
    produce: { pos: 'v', m: 'sản xuất, tạo ra; nông sản tươi' },
    profit: { pos: 'n', m: 'lợi nhuận; thu lợi' },
    program: { pos: 'n', m: 'chương trình, phần mềm; lập trình' },
    project: { pos: 'n', m: 'dự án; dự báo, trình chiếu (v)' },
    promise: { pos: 'v', m: 'hứa hẹn; lời hứa, triển vọng' },
    public: { pos: 'adj', m: 'công cộng, công khai; công chúng' },
    pull: { pos: 'v', m: 'kéo, rút ra; sức hút' },
    push: { pos: 'v', m: 'đẩy, thúc đẩy' },
    quarter: { pos: 'n', m: 'một phần tư, quý (3 tháng), khu vực' },
    question: { pos: 'n', m: 'câu hỏi, vấn đề; chất vấn, nghi ngờ' },
    race: { pos: 'n', m: 'cuộc đua, chủng tộc; chạy đua' },
    range: { pos: 'n', m: 'phạm vi, dãy, loạt sản phẩm' },
    rank: { pos: 'n', m: 'thứ hạng, cấp bậc; xếp hạng' },
    rate: { pos: 'n', m: 'tỷ lệ, mức giá, lãi suất; đánh giá' },
    reason: { pos: 'n', m: 'lý do, nguyên nhân, lý trí' },
    record: { pos: 'n', m: 'hồ sơ, kỷ lục, đĩa nhạc; ghi lại' },
    release: { pos: 'v', m: 'phát hành, giải phóng, công bố' },
    rent: { pos: 'v', m: 'thuê, cho thuê; tiền thuê nhà' },
    repair: { pos: 'v', m: 'sửa chữa, khắc phục' },
    report: { pos: 'n', m: 'bản báo cáo; báo cáo lại' },
    request: { pos: 'n', m: 'yêu cầu, đề nghị' },
    research: { pos: 'n', m: 'nghiên cứu, khảo sát' },
    reserve: { pos: 'v', m: 'đặt trước, dự trữ; khu bảo tồn' },
    respect: { pos: 'n', m: 'sự tôn trọng, khía cạnh; tôn trọng' },
    rest: { pos: 'n', m: 'phần còn lại, sự nghỉ ngơi; nghỉ ngơi' },
    result: { pos: 'n', m: 'kết quả; dẫn đến (result in)' },
    return: { pos: 'v', m: 'trở về, trả lại; lợi nhuận đầu tư' },
    review: { pos: 'v', m: 'xem xét lại, ôn tập, đánh giá' },
    reward: { pos: 'n', m: 'phần thưởng; thưởng công' },
    ring: { pos: 'n', m: 'chiếc nhẫn, vòng tròn; reo chuông, gọi điện' },
    risk: { pos: 'n', m: 'rủi ro, nguy cơ; mạo hiểm' },
    rock: { pos: 'n', m: 'đá tảng, nhạc rock; rung lắc' },
    roll: { pos: 'v', m: 'lăn, cuộn lại; cuộn, danh sách' },
    room: { pos: 'n', m: 'căn phòng; không gian, chỗ trống' },
    root: { pos: 'n', m: 'rễ cây, nguồn gốc, gốc rễ' },
    round: { pos: 'adj', m: 'tròn; vòng đấu, đợt' },
    row: { pos: 'n', m: 'hàng, dãy; chèo thuyền' },
    rule: { pos: 'n', m: 'quy tắc, luật lệ; cai trị, phán quyết' },
    run: { pos: 'v', m: 'chạy, vận hành, điều hành' },
    rush: { pos: 'v', m: 'vội vã, gấp rút; giờ cao điểm' },
    safe: { pos: 'adj', m: 'an toàn; két sắt' },
    sail: { pos: 'v', m: 'đi thuyền buồm, ra khơi' },
    sale: { pos: 'n', m: 'việc bán hàng, đợt giảm giá, doanh số' },
    sample: { pos: 'n', m: 'mẫu thử, vật mẫu' },
    save: { pos: 'v', m: 'tiết kiệm, cứu, lưu lại' },
    scale: { pos: 'n', m: 'quy mô, tỷ lệ, cái cân' },
    schedule: { pos: 'n', m: 'lịch trình, thời khóa biểu; lên lịch' },
    score: { pos: 'n', m: 'điểm số, tỷ số; ghi điểm' },
    screen: { pos: 'n', m: 'màn hình; sàng lọc ứng viên' },
    seal: { pos: 'n', m: 'con dấu, niêm phong; đóng kín' },
    search: { pos: 'v', m: 'tìm kiếm, tra cứu' },
    season: { pos: 'n', m: 'mùa trong năm; nêm gia vị' },
    seat: { pos: 'n', m: 'chỗ ngồi, ghế; có sức chứa' },
    section: { pos: 'n', m: 'phần, mục, bộ phận' },
    sense: { pos: 'n', m: 'giác quan, ý thức, ý nghĩa; cảm nhận' },
    sentence: { pos: 'n', m: 'câu văn; bản án, tuyên án' },
    service: { pos: 'n', m: 'dịch vụ, sự phục vụ, bảo dưỡng' },
    shape: { pos: 'n', m: 'hình dạng, thể trạng; định hình' },
    share: { pos: 'v', m: 'chia sẻ; cổ phần, thị phần' },
    sheet: { pos: 'n', m: 'tờ giấy, bảng tính, ga trải giường' },
    shift: { pos: 'n', m: 'ca làm việc, sự chuyển dịch; thay đổi' },
    ship: { pos: 'n', m: 'con tàu; vận chuyển hàng hóa' },
    shock: { pos: 'n', m: 'cú sốc, sự sửng sốt; gây sốc' },
    shoot: { pos: 'v', m: 'bắn, quay phim, chụp ảnh' },
    shop: { pos: 'n', m: 'cửa hàng; mua sắm' },
    shot: { pos: 'n', m: 'phát bắn, mũi tiêm, bức ảnh, cơ hội thử' },
    side: { pos: 'n', m: 'bên, mặt, khía cạnh, phe phái' },
    sign: { pos: 'n', m: 'biển báo, dấu hiệu; ký tên' },
    signal: { pos: 'n', m: 'tín hiệu; báo hiệu' },
    site: { pos: 'n', m: 'địa điểm, công trường, trang web' },
    size: { pos: 'n', m: 'kích thước, quy mô, cỡ' },
    slip: { pos: 'v', m: 'trượt chân, tuột giảm; phiếu nhỏ' },
    smart: { pos: 'adj', m: 'thông minh, gọn gàng, lịch sự' },
    smoke: { pos: 'n', m: 'khói; hút thuốc' },
    sort: { pos: 'n', m: 'loại, hạng; phân loại, sắp xếp' },
    sound: { pos: 'n', m: 'âm thanh; nghe có vẻ; vững chắc, hợp lý' },
    source: { pos: 'n', m: 'nguồn gốc, nguồn tài liệu, nguồn cung' },
    space: { pos: 'n', m: 'không gian, chỗ trống, vũ trụ' },
    spare: { pos: 'adj', m: 'dự phòng, rảnh rỗi; dành ra' },
    speed: { pos: 'n', m: 'tốc độ; tăng tốc' },
    spirit: { pos: 'n', m: 'tinh thần, ý chí, tâm hồn' },
    split: { pos: 'v', m: 'chia tách, phân chia' },
    spot: { pos: 'n', m: 'địa điểm, vết đốm; phát hiện ra' },
    spread: { pos: 'v', m: 'lan rộng, trải rộng, phổ biến' },
    square: { pos: 'n', m: 'hình vuông, quảng trường; bình phương' },
    staff: { pos: 'n', m: 'đội ngũ nhân viên' },
    stage: { pos: 'n', m: 'giai đoạn, sân khấu; tổ chức' },
    stamp: { pos: 'n', m: 'con tem, con dấu; đóng dấu' },
    standard: { pos: 'n', m: 'tiêu chuẩn, chuẩn mực' },
    star: { pos: 'n', m: 'ngôi sao; đóng vai chính' },
    start: { pos: 'v', m: 'bắt đầu, khởi động' },
    station: { pos: 'n', m: 'nhà ga, trạm, đài phát sóng' },
    stay: { pos: 'v', m: 'ở lại, lưu trú, duy trì' },
    step: { pos: 'n', m: 'bước đi, bước tiến, bậc thang' },
    stick: { pos: 'v', m: 'dán, gắn bó, mắc kẹt; cây gậy' },
    stock: { pos: 'n', m: 'hàng tồn kho, cổ phiếu; dự trữ' },
    stop: { pos: 'v', m: 'dừng lại, ngăn chặn; trạm dừng' },
    store: { pos: 'n', m: 'cửa hàng, kho chứa; lưu trữ' },
    strain: { pos: 'n', m: 'sự căng thẳng, áp lực; làm căng' },
    stream: { pos: 'n', m: 'dòng suối, dòng chảy; phát trực tuyến' },
    stress: { pos: 'n', m: 'áp lực, căng thẳng, trọng âm; nhấn mạnh' },
    stretch: { pos: 'v', m: 'kéo dài, vươn vai, trải dài' },
    strip: { pos: 'n', m: 'dải, mảnh dài; tước bỏ, tháo dỡ' },
    structure: { pos: 'n', m: 'cấu trúc, công trình; sắp xếp có hệ thống' },
    struggle: { pos: 'v', m: 'đấu tranh, vật lộn, gặp khó khăn' },
    study: { pos: 'v', m: 'học tập, nghiên cứu; bài nghiên cứu' },
    stuff: { pos: 'n', m: 'đồ đạc, thứ, chất liệu' },
    style: { pos: 'n', m: 'phong cách, kiểu dáng' },
    subject: { pos: 'n', m: 'chủ đề, môn học, đối tượng; chịu tác động' },
    suit: { pos: 'v', m: 'phù hợp, hợp với; bộ vest; vụ kiện' },
    supply: { pos: 'n', m: 'nguồn cung, vật tư; cung cấp' },
    surface: { pos: 'n', m: 'bề mặt; nổi lên, xuất hiện' },
    survey: { pos: 'n', m: 'cuộc khảo sát; khảo sát, nghiên cứu' },
    switch: { pos: 'v', m: 'chuyển đổi, thay đổi; công tắc' },
    table: { pos: 'n', m: 'cái bàn, bảng biểu dữ liệu' },
    target: { pos: 'n', m: 'mục tiêu, đối tượng hướng đến; nhắm vào' },
    task: { pos: 'n', m: 'nhiệm vụ, công việc cần làm' },
    taste: { pos: 'n', m: 'vị giác, gu thẩm mỹ; nếm thử' },
    tax: { pos: 'n', m: 'thuế; đánh thuế' },
    team: { pos: 'n', m: 'đội, nhóm làm việc' },
    tear: { pos: 'v', m: 'xé rách; giọt nước mắt' },
    term: { pos: 'n', m: 'thuật ngữ, điều khoản, kỳ hạn, học kỳ' },
    test: { pos: 'n', m: 'bài kiểm tra, thử nghiệm; kiểm tra' },
    text: { pos: 'n', m: 'văn bản, tin nhắn; nhắn tin' },
    tie: { pos: 'v', m: 'buộc, gắn kết, hòa điểm; cà vạt' },
    time: { pos: 'n', m: 'thời gian, lần; bấm giờ, chọn thời điểm' },
    tip: { pos: 'n', m: 'mẹo hay, tiền boa, đầu mút' },
    title: { pos: 'n', m: 'tiêu đề, chức danh, danh hiệu' },
    tone: { pos: 'n', m: 'giọng điệu, âm sắc, tông màu' },
    top: { pos: 'n', m: 'đỉnh, hàng đầu; đứng đầu, vượt qua' },
    total: { pos: 'adj', m: 'tổng cộng, toàn bộ' },
    touch: { pos: 'v', m: 'chạm vào, liên lạc, làm xúc động' },
    tour: { pos: 'n', m: 'chuyến tham quan, chuyến lưu diễn' },
    trace: { pos: 'v', m: 'lần theo dấu vết, truy nguồn; dấu vết' },
    track: { pos: 'n', m: 'đường ray, lộ trình; theo dõi tiến độ' },
    trade: { pos: 'n', m: 'thương mại, giao dịch, nghề; mua bán' },
    train: { pos: 'n', m: 'tàu hỏa; đào tạo, rèn luyện' },
    transfer: { pos: 'v', m: 'chuyển khoản, thuyên chuyển, truyền tải' },
    transport: { pos: 'n', m: 'giao thông vận tải; vận chuyển' },
    trap: { pos: 'n', m: 'cái bẫy; mắc kẹt' },
    travel: { pos: 'v', m: 'du lịch, đi lại, di chuyển' },
    trend: { pos: 'n', m: 'xu hướng, trào lưu' },
    trial: { pos: 'n', m: 'thử nghiệm, phiên tòa xét xử' },
    trick: { pos: 'n', m: 'mẹo, thủ thuật; đánh lừa' },
    trigger: { pos: 'v', m: 'kích hoạt, gây ra; cò súng' },
    trip: { pos: 'n', m: 'chuyến đi ngắn; vấp ngã' },
    trouble: { pos: 'n', m: 'rắc rối, khó khăn; làm phiền' },
    trust: { pos: 'n', m: 'sự tin tưởng, quỹ tín thác; tin cậy' },
    tube: { pos: 'n', m: 'ống, tuýp, tàu điện ngầm (UK)' },
    tune: { pos: 'n', m: 'giai điệu; điều chỉnh' },
    twist: { pos: 'v', m: 'xoắn, bẻ cong; tình tiết bất ngờ' },
    type: { pos: 'n', m: 'loại, kiểu; đánh máy' },
    unit: { pos: 'n', m: 'đơn vị, bài học, bộ phận' },
    update: { pos: 'v', m: 'cập nhật; bản cập nhật mới nhất' },
    value: { pos: 'n', m: 'giá trị; coi trọng, định giá' },
    venture: { pos: 'n', m: 'dự án mạo hiểm, liên doanh' },
    visit: { pos: 'v', m: 'thăm viếng, ghé thăm' },
    voice: { pos: 'n', m: 'giọng nói, tiếng nói; bày tỏ ý kiến' },
    vote: { pos: 'v', m: 'bỏ phiếu, bầu chọn; lá phiếu' },
    wage: { pos: 'n', m: 'tiền công, tiền lương theo giờ/tuần' },
    wait: { pos: 'v', m: 'chờ đợi' },
    walk: { pos: 'v', m: 'đi bộ; cuộc đi dạo' },
    waste: { pos: 'v', m: 'lãng phí; rác thải, chất thải' },
    wave: { pos: 'n', m: 'làn sóng, đợt; vẫy tay' },
    way: { pos: 'n', m: 'con đường, cách thức, phương pháp' },
    weight: { pos: 'n', m: 'trọng lượng, cân nặng, tầm quan trọng' },
    welcome: { pos: 'v', m: 'chào đón, hoan nghênh' },
    will: { pos: 'n', m: 'ý chí, di chúc' },
    win: { pos: 'v', m: 'chiến thắng, giành được' },
    wind: { pos: 'n', m: 'cơn gió; uốn lượn, lên dây cót' },
    wish: { pos: 'v', m: 'ước muốn, chúc; lời chúc' },
    witness: { pos: 'n', m: 'nhân chứng; chứng kiến' },
    wonder: { pos: 'v', m: 'tự hỏi, ngạc nhiên; kỳ quan' },
    word: { pos: 'n', m: 'từ ngữ, lời nói' },
    worry: { pos: 'v', m: 'lo lắng; nỗi lo' },
    worth: { pos: 'adj', m: 'đáng giá, xứng đáng; giá trị' },
    yield: { pos: 'v', m: 'mang lại (lợi nhuận/kết quả), nhượng bộ; sản lượng' }
};

const inferFallbackCefr = (packId, indexInPack, totalInPack) => {
    const ratio = indexInPack / Math.max(1, totalInPack);
    if (packId === 'ngsl') {
        if (ratio < 0.22) return 'A1';
        if (ratio < 0.50) return 'A2';
        if (ratio < 0.80) return 'B1';
        return 'B2';
    }
    if (packId === 'tsl') {
        if (ratio < 0.40) return 'B1';
        if (ratio < 0.85) return 'B2';
        return 'C1';
    }
    if (packId === 'bsl') {
        if (ratio < 0.65) return 'B2';
        return 'C1';
    }
    if (packId === 'nawl') {
        if (ratio < 0.25) return 'B2';
        if (ratio < 0.80) return 'C1';
        return 'C2';
    }
    return 'B2';
};

async function main() {
    console.log('=== QuizKi Open-Source English Corpus Enricher ===');

    // 1. Load all 4 existing corpus packs + curated themed decks
    const packIds = ['ngsl', 'tsl', 'bsl', 'nawl'];
    const packs = {};
    const uniqueWords = new Set();
    for (const id of packIds) {
        const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${id}.json`), 'utf8'));
        packs[id] = d;
        for (const item of d.words || []) {
            uniqueWords.add(String(item.w || '').trim().toLowerCase());
        }
    }

    const themed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'themed_decks.json'), 'utf8'));
    const curatedMap = new Map();
    for (const deck of themed.decks || []) {
        for (const w of deck.words || []) {
            if (w?.front) curatedMap.set(w.front.trim().toLowerCase(), w);
        }
    }

    console.log(`Loaded 4 packs: ${uniqueWords.size} unique words, ${curatedMap.size} curated themed entries.`);

    // 2. Download open CEFR & US/UK IPA
    const [cefrjPath, octanovePath, ipaUsPath, ipaUkPath] = await Promise.all([
        downloadCached(URLS.cefrj, 'cefrj-1.5.csv', false),
        downloadCached(URLS.octanove, 'octanove-c1c2-1.0.csv', false),
        downloadCached(URLS.ipaUs, 'ipa_en_US.txt', false),
        downloadCached(URLS.ipaUk, 'ipa_en_UK.txt', false)
    ]);

    const cefrMap = new Map();
    parseCefrCsv(cefrjPath, cefrMap);
    parseCefrCsv(octanovePath, cefrMap);
    const ipaUsMap = parseIpaFile(ipaUsPath);
    const ipaUkMap = parseIpaFile(ipaUkPath);

    let directCefrHits = 0;
    for (const w of uniqueWords) {
        if (cefrMap.has(w)) directCefrHits++;
    }
    console.log(`CEFR-J + Octanove direct hits: ${directCefrHits}/${uniqueWords.size} (${Math.round(directCefrHits * 100 / uniqueWords.size)}%)`);

    // 3. Load Wordset definitions & modern synonyms (CC BY-SA 4.0)
    console.log('Loading Wordset CC BY-SA dictionary...');
    const wordsetMap = await loadWordsetForWords(uniqueWords);
    console.log(`Wordset direct hits: ${wordsetMap.size}/${uniqueWords.size}`);

    // 4. Load Tatoeba EN-VI bilingual sentence index (CC-BY 2.0)
    const tatoebaMap = await buildTatoebaIndex(uniqueWords);

    // 5. Merge cleanly across all 4 packs & track what still needs targeted AI polish
    const uniqueCefrBest = new Map(); // word -> best canonical enriched record across packs
    const needsAiScrub = new Map();

    // First pass: collect any already-enriched TSL/curated data so it propagates to duplicates in NGSL/BSL/NAWL
    const preEnriched = new Map();
    for (const id of ['tsl', 'nawl', 'bsl', 'ngsl']) {
        for (const item of packs[id].words || []) {
            const k = item.w.toLowerCase();
            if (item.en && item.ex && !isWeakFragmentExample(item.ex, item.exm) && !isSuspectMeaning(item.m)) {
                if (!preEnriched.has(k)) preEnriched.set(k, item);
            }
        }
    }

    for (const id of packIds) {
        const data = packs[id];
        const total = data.words.length;

        for (let idx = 0; idx < total; idx++) {
            const item = data.words[idx];
            const w = item.w.toLowerCase();
            const cur = curatedMap.get(w);
            const pre = preEnriched.get(w);
            const cefrInfo = cefrMap.get(w);
            const ov = HIGH_FREQ_CLEAN_OVERRIDES[w];

            // CEFR level (100% coverage)
            const cefr = cefrInfo?.cefr || inferFallbackCefr(id, idx, total);
            item.cefr = cefr;

            // Primary POS (Curated -> Override -> CEFR-J -> Existing -> Wordset)
            const preferredPos = cur?.pos || ov?.pos || cefrInfo?.pos || item.pos || '';
            const wsBest = pickBestWordsetEntry(wordsetMap.get(w), preferredPos);
            item.pos = preferredPos || wsBest?.pos || item.pos || 'n';

            // Normalized US & UK IPA (MIT ipa-dict)
            const usIpa = (cur?.ipa ? normalizeLearnerIpa(cur.ipa) : '') || ipaUsMap.get(w) || normalizeLearnerIpa(item.p);
            const ukIpa = ipaUkMap.get(w) || '';
            if (usIpa) item.p = usIpa;
            if (ukIpa && ukIpa !== item.p) {
                item.pUk = ukIpa;
            } else {
                delete item.pUk;
            }

            // Vietnamese meaning (Curated -> Override -> Pre-enriched -> Existing cleaned)
            if (cur?.back) {
                item.m = cur.back;
            } else if (ov?.m) {
                item.m = ov.m;
            } else if (pre?.m && !isSuspectMeaning(pre.m)) {
                item.m = pre.m;
            }

            // English learner definition (Curated -> Pre-enriched -> Wordset)
            if (cur?.definitionEn) {
                item.en = cur.definitionEn;
            } else if (pre?.en) {
                item.en = pre.en;
            } else if (!item.en && wsBest?.def) {
                item.en = wsBest.def;
            }

            // Japanese meaning if curated
            if (cur?.meaningJa) item.ja = cur.meaningJa;

            // Word Family
            if (cur?.wordFamily) item.wf = cur.wordFamily;
            else if (!item.wf && pre?.wf) item.wf = pre.wf;

            // Collocations & Paraphrase/Synonyms
            if (cur?.collocations) item.col = cur.collocations;
            if (cur?.synonym) {
                item.syn = cur.synonym;
            } else if (!item.syn && wsBest?.synonyms?.length) {
                // Only keep synonyms that are themselves recognizable modern words in our corpus or CEFR-J
                const goodSyns = wsBest.synonyms
                    .filter(s => s !== w && (cefrMap.has(s) || uniqueWords.has(s)))
                    .slice(0, 3);
                if (goodSyns.length > 0) item.syn = goodSyns.join(', ');
            }

            // Bilingual Examples (Curated -> Pre-enriched good -> Tatoeba CC-BY 2.0 -> Keep existing ONLY if clean full sentence)
            const tat = tatoebaMap.get(w);
            if (cur?.example && cur?.exampleMeaning) {
                item.ex = cur.example;
                item.exm = cur.exampleMeaning;
            } else if (pre?.ex && pre?.exm && !isWeakFragmentExample(pre.ex, pre.exm)) {
                item.ex = pre.ex;
                item.exm = pre.exm;
            } else if (tat) {
                item.ex = tat.ex;
                item.exm = tat.exm;
            } else if (isWeakFragmentExample(item.ex, item.exm)) {
                // Drop ugly "To say the lesson." / fragment examples so UI stays spotless
                delete item.ex;
                delete item.exm;
            }

            // Track if this unique word still needs AI polish (missing example, missing en def, or suspect Vietnamese meaning)
            const reasons = [];
            if (isSuspectMeaning(item.m)) reasons.push('meaning');
            if (!item.ex || !item.exm) reasons.push('example');
            if (!item.en) reasons.push('en');
            if (reasons.length > 0 && !needsAiScrub.has(w)) {
                needsAiScrub.set(w, { w, pos: item.pos, cefr: item.cefr, m: item.m || '', en: item.en || '', reasons, pack: id });
            }

            if (!uniqueCefrBest.has(w) || (item.ex && !uniqueCefrBest.get(w).ex)) {
                uniqueCefrBest.set(w, item);
            }
        }

        data.source = `${data.id.toUpperCase()} (CC BY-SA 4.0) + CEFR-J/Octanove + IPA US/UK + Wordset + Tatoeba`;
        data.enrichedOpenAt = new Date().toISOString();
        fs.writeFileSync(path.join(DATA_DIR, `${id}.json`), JSON.stringify(data), 'utf8');
    }

    // 6. Write CEFR-level lazy packs (`cefr_a1.json` .. `cefr_c2.json`) for clean ForumFlash-style A1->C2 Roadmap!
    const cefrBuckets = { A1: [], A2: [], B1: [], B2: [], C1: [], C2: [] };
    for (const item of uniqueCefrBest.values()) {
        const lvl = cefrBuckets[item.cefr] ? item.cefr : 'B2';
        cefrBuckets[lvl].push(item);
    }

    const CEFR_META = {
        A1: { title: 'CEFR A1 — Nền tảng Sơ cấp', subtitle: 'Từ vựng sinh tồn & giao tiếp hằng ngày thiết yếu nhất (IELTS 3.5–4.0 / TOEIC 300+)', badge: 'CEFR A1 • Sơ cấp', accent: 'emerald' },
        A2: { title: 'CEFR A2 — Giao tiếp Căn bản', subtitle: 'Mở rộng vốn từ đời sống, công việc cơ bản và du lịch (IELTS 4.5–5.0 / TOEIC 450+)', badge: 'CEFR A2 • Căn bản', accent: 'sky' },
        B1: { title: 'CEFR B1 — Trung cấp & TOEIC 600+', subtitle: 'Từ vựng lõi giao tiếp độc lập, văn phòng và TOEIC 550–700 (IELTS 5.5)', badge: 'CEFR B1 • Trung cấp', accent: 'teal' },
        B2: { title: 'CEFR B2 — Trung cao & TOEIC 800+', subtitle: 'Từ vựng kinh doanh, báo chí, tranh luận & IELTS Band 6.5 (TOEIC 750–850)', badge: 'CEFR B2 • Trung cao', accent: 'amber' },
        C1: { title: 'CEFR C1 — Học thuật IELTS 7.5+', subtitle: 'Từ vựng học thuật, phân tích chuyên sâu & IELTS Band 7.0–8.0 (TOEIC 900+)', badge: 'CEFR C1 • Học thuật', accent: 'emerald' },
        C2: { title: 'CEFR C2 — Tinh thông IELTS 8.5–9.0', subtitle: 'Từ vựng học thuật tinh tế, sắc thái cao cấp cho IELTS Writing/Reading 8.5+', badge: 'CEFR C2 • Tinh thông', accent: 'sky' }
    };

    const cefrPacksMeta = [];
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
        const words = cefrBuckets[lvl];
        const id = `cefr_${lvl.toLowerCase()}`;
        const meta = CEFR_META[lvl];
        const payload = {
            id,
            track: 'cefr',
            cefr: lvl,
            badge: meta.badge,
            level: lvl,
            title: meta.title,
            subtitle: meta.subtitle,
            accent: meta.accent,
            source: 'CEFR-J 1.5 / Octanove C1-C2 + NGSL/TSL/BSL/NAWL (CC BY-SA 4.0) + IPA US/UK + Wordset + Tatoeba',
            total: words.length,
            enrichedOpenAt: new Date().toISOString(),
            words
        };
        fs.writeFileSync(path.join(DATA_DIR, `${id}.json`), JSON.stringify(payload), 'utf8');
        cefrPacksMeta.push({
            id, file: `${id}.json`, track: 'cefr', cefr: lvl,
            badge: meta.badge, level: lvl, title: meta.title, subtitle: meta.subtitle,
            accent: meta.accent, total: words.length, unitSize: 25,
            source: payload.source
        });
    }

    // 7. Update manifest.json with both Exam Corpus packs AND CEFR A1-C2 Roadmap packs
    const manifestPath = path.join(DATA_DIR, 'manifest.json');
    const oldManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const nextManifest = {
        version: 3,
        generatedAt: new Date().toISOString(),
        totalWords: packIds.reduce((s, id) => s + packs[id].words.length, 0),
        uniqueWords: uniqueCefrBest.size,
        packs: (oldManifest.packs || []).map(p => ({
            ...p,
            source: packs[p.id]?.source || p.source,
            total: packs[p.id]?.words?.length || p.total
        })),
        cefrPacks: cefrPacksMeta
    };
    fs.writeFileSync(manifestPath, JSON.stringify(nextManifest, null, 2), 'utf8');

    // 8. Save needs-AI-scrub queue prioritized by CEFR (A1 -> A2 -> B1 -> B2 -> C1 -> C2)
    const scrubList = [...needsAiScrub.values()].sort((a, b) => {
        const rDiff = (CEFR_RANK[a.cefr] || 9) - (CEFR_RANK[b.cefr] || 9);
        if (rDiff !== 0) return rDiff;
        return b.reasons.length - a.reasons.length;
    });
    const scrubPath = path.join(CACHE_DIR, 'en_needs_ai_scrub.json');
    fs.writeFileSync(scrubPath, JSON.stringify(scrubList, null, 2), 'utf8');

    // Print full quality audit
    let hasP = 0, hasUk = 0, hasPos = 0, hasCefr = 0, hasEn = 0, hasEx = 0, hasSyn = 0, hasWf = 0, cleanM = 0;
    for (const it of uniqueCefrBest.values()) {
        if (it.p) hasP++;
        if (it.pUk) hasUk++;
        if (it.pos) hasPos++;
        if (it.cefr) hasCefr++;
        if (it.en) hasEn++;
        if (it.ex && it.exm) hasEx++;
        if (it.syn) hasSyn++;
        if (it.wf) hasWf++;
        if (!isSuspectMeaning(it.m)) cleanM++;
    }
    console.log('\n=== OPEN-SOURCE ENRICHMENT SUMMARY (5,403 UNIQUE WORDS) ===');
    console.log({
        uniqueWords: uniqueCefrBest.size,
        hasP, hasUk, hasPos, hasCefr, cleanM, hasEn, hasEx, hasSyn, hasWf,
        needsAiScrubTotal: scrubList.length
    });
    console.log('CEFR Distribution:', Object.fromEntries(Object.entries(cefrBuckets).map(([k, v]) => [k, v.length])));
    console.log('Sample cleaned words:');
    for (const sampleW of ['say', 'last', 'pulse', 'allocate', 'negotiate', 'conference', 'sustainable']) {
        console.log(' ', sampleW, '->', JSON.stringify(uniqueCefrBest.get(sampleW)));
    }
}

main().catch((err) => {
    console.error('OPEN ENRICHER FAILED:', err);
    process.exit(1);
});
