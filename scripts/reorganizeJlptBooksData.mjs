import fs from 'node:fs';
import path from 'node:path';
import {
    JLPT_BOOK_CATALOG,
    SKILL_SECTION_TITLE_MAP,
    extractCanonicalBookSlug,
    extractLessonNumber,
    stripQuizkiPrefix
} from '../src/utils/jlptBookCatalog.js';

const JLPT_DIR = path.resolve(process.cwd(), 'public/data/jlpt');
const SCRAPED_DIR = path.resolve(process.cwd(), 'data/openjlpt/books_scraped');
const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'];

const FULLWIDTH_MAP = {
    '０': '0', '１': '1', '２': '2', '３': '3', '４': '4',
    '５': '5', '６': '6', '７': '7', '８': '8', '９': '9'
};
const toAsciiDigits = (s = '') => String(s).replace(/[０-９]/g, (c) => FULLWIDTH_MAP[c] || c);

/**
 * Loads original lesson titles by (slug -> testIndex -> rawTitle) from books_scraped.
 */
const loadScrapedSourceTitles = () => {
    const map = new Map();
    if (!fs.existsSync(SCRAPED_DIR)) return map;
    const files = fs.readdirSync(SCRAPED_DIR).filter(
        (f) => f.endsWith('.json') && !f.includes('__raw') && !f.includes('__q') && !f.includes('analysis__') && !f.includes('grammarTags__')
    );
    for (const f of files) {
        try {
            const raw = JSON.parse(fs.readFileSync(path.join(SCRAPED_DIR, f), 'utf8'));
            const d = raw.default || raw;
            const rawSlug = d.bookSlug || f.replace(/^scraped_n[1-5]_books__/, '').replace(/\.json$/, '');
            const cleanSlug = rawSlug.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
            if (Array.isArray(d.tests)) {
                const idxMap = new Map();
                d.tests.forEach((item, idx) => {
                    const tt = String(item?.title || item?.name || '').trim();
                    if (tt) idxMap.set(idx + 1, tt);
                });
                map.set(cleanSlug, idxMap);
            }
        } catch {
            // ignore unreadable scraped file
        }
    }
    return map;
};

/**
 * Classifies a lesson's actual questions to produce a clear, accurate Vietnamese practice topic.
 */
const inferLessonTopicFromQuestions = (test, bookSkill) => {
    let readingQ = 0, kanjiRead = 0, kanjiWrite = 0, vocabFill = 0, vocabSyn = 0, vocabUsage = 0, vocabMeaning = 0;
    let gramFill = 0, gramStar = 0, gramMeaning = 0, totalQ = 0;
    let maxPassageLen = 0;
    let infoSearchHint = false;

    for (const sec of (test.sections || [])) {
        for (const q of (sec.questions || [])) {
            totalQ++;
            const passage = String(q.passage || q.passageData?.japanese || sec.passages?.[0]?.passage || '');
            const hasPass = Boolean(passage.trim().length > 0 || q.passageData);
            const qt = String(q.question || '').replace(/<[^>]+>/g, '').trim();
            const opts = (q.options || [])
                .map((o) => (typeof o === 'string' ? o : (o?.text || '')).replace(/<[^>]+>/g, '').trim())
                .filter(Boolean);

            if (hasPass) {
                readingQ++;
                if (passage.length > maxPassageLen) maxPassageLen = passage.length;
                if (/お知らせ|案内|募集|申込|受付|料金|日程|スケジュール|表|メモ|チラシ|会場|参加費|メール/.test(passage + ' ' + qt)) {
                    infoSearchHint = true;
                }
                continue;
            }

            if (/[★＊*]/.test(qt) && /[（(]\s*[　\s]*[)）]/.test(qt)) {
                gramStar++;
                continue;
            }

            // Short Japanese prompt with Vietnamese meaning choices (e.g. Mimikara / 181_np / 1000_bunpou)
            const hasVietnameseOpts = opts.filter((o) => /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(o)).length >= 2;
            if (hasVietnameseOpts && qt.length <= 28) {
                if (bookSkill === 'grammar' || /[〜～]/.test(qt)) gramMeaning++;
                else vocabMeaning++;
                continue;
            }

            const hasParenWord = /[（(][^)）\s　]{1,12}[)）]|【[^】]{1,12}】/.test(qt);
            const hasEmptyBlank = /[（(]\s*[　\s]*[)）]|＿＿|____/.test(qt);
            const optsAllKana = opts.length >= 2 && opts.every((o) => /^[\u3040-\u309f\u30a0-\u30ffー\s]+$/.test(o) && o.length <= 14);
            const optsHaveKanji = opts.length >= 2 && opts.filter((o) => /[\u4e00-\u9faf]/.test(o)).length >= 2;
            const optsAreSentences = opts.length >= 3 && opts.filter((o) => o.length >= 16).length >= 3;

            if (hasParenWord && optsAllKana) kanjiRead++;
            else if (hasParenWord && optsHaveKanji && !optsAreSentences && opts.every((o) => o.length <= 8)) kanjiWrite++;
            else if (optsAreSentences && qt.length <= 22) vocabUsage++;
            else if (hasParenWord && !hasEmptyBlank) vocabSyn++;
            else if (hasEmptyBlank) {
                if (bookSkill === 'grammar') {
                    gramFill++;
                } else {
                    const gramOptCount = opts.filter((o) =>
                        /^(?:に|で|を|が|は|も|と|へ|から|まで|より|か|の|や|て|って|ても|ながら|のに|ので|ため|よう|そう|らしい|みたい|ばかり|だけ|しか|ほど|くらい|ぐらい|こと|もの|わけ|はず|ところ|うえ|うち|まま|きり|さえ|こそ|すら|なら|たら|ば|つつ|ものの|くせ|おかげ|せい|わり|あげく|すえ|とたん|たび|おき|ぶり|かけ|がち|一方|次第|限り|以上|上|もと|はじめ|問わず|かかわら|どころか|ばかりか|おろか|なり|ならでは|ざる|かね|ぬ|まい|べく|ごとき|たって|てから|ない|ず|ておく|てしまう|てみる|てある|ている|てくる|ていく|られ|させ|ては|ていい|ほうがいい|つもり|べき|ものだ|ことだ|わけだ|はずだ|かねない|まじき|がたい|にくい|やすい)/.test(o)
                    ).length;
                    if (gramOptCount >= 2) gramFill++;
                    else vocabFill++;
                }
            }
        }
    }

    if (totalQ === 0) return 'Bài luyện tập';

    // Reading lesson
    if (readingQ > 0 && readingQ / totalQ >= 0.5) {
        if (bookSkill === 'grammar') return 'Ngữ pháp đoạn văn';
        if (infoSearchHint && maxPassageLen >= 250) return 'Đọc hiểu Tìm kiếm thông tin';
        if (maxPassageLen > 850) return 'Đọc hiểu Trường văn';
        if (maxPassageLen >= 380) return 'Đọc hiểu Trung văn';
        return 'Đọc hiểu Đoản văn';
    }

    const kanjiTotal = kanjiRead + kanjiWrite;
    const vocabTotal = vocabFill + vocabSyn + vocabUsage + vocabMeaning;
    const gramTotal = gramFill + gramStar + gramMeaning;

    // Multi-skill lesson inside a full/mixed workbook
    const presentSkills = [];
    if (kanjiTotal >= Math.max(2, totalQ * 0.18)) presentSkills.push('Kanji');
    if (vocabTotal >= Math.max(2, totalQ * 0.18)) presentSkills.push('Từ vựng');
    if (gramTotal >= Math.max(2, totalQ * 0.18)) presentSkills.push('Ngữ pháp');
    if (readingQ >= 1) presentSkills.push('Đọc hiểu');

    if (presentSkills.length >= 3) {
        return `Đề tổng hợp (${presentSkills.slice(0, 3).join(' · ')})`;
    }

    if (gramTotal >= kanjiTotal && gramTotal >= vocabTotal && gramTotal > 0) {
        if (gramMeaning >= gramTotal * 0.5) return 'Nghĩa mẫu ngữ pháp';
        if (gramStar >= gramTotal * 0.5) return 'Sắp xếp câu (★)';
        if (gramStar >= 2 && gramFill >= 2) return 'Chọn ngữ pháp & Sắp xếp câu (★)';
        return 'Chọn ngữ pháp theo ngữ cảnh';
    }

    if (kanjiTotal >= vocabTotal && kanjiTotal > 0) {
        if (kanjiRead >= kanjiTotal * 0.7) return 'Cách đọc Kanji';
        if (kanjiWrite >= kanjiTotal * 0.7) return 'Chọn chữ Hán đúng';
        return 'Đọc & Chọn chữ Hán';
    }

    if (vocabTotal > 0) {
        if (vocabMeaning >= vocabTotal * 0.5) return 'Nghĩa từ vựng';
        if (vocabUsage >= vocabTotal * 0.5) return 'Cách dùng từ trong câu';
        if (vocabSyn >= vocabTotal * 0.5) return 'Từ đồng nghĩa / Cận nghĩa';
        return 'Điền từ vào chỗ trống';
    }

    if (bookSkill === 'vocabulary') return 'Nghĩa từ vựng & Ứng dụng';
    if (bookSkill === 'grammar') return 'Chọn ngữ pháp theo ngữ cảnh';
    if (bookSkill === 'kanji') return 'Đọc & Chọn chữ Hán';
    if (bookSkill === 'reading') return 'Đọc hiểu';
    return 'Bài luyện tập tổng hợp';
};

/**
 * Cleans a raw scraped lesson title into a crisp, readable Vietnamese/Japanese topic label.
 */
const cleanScrapedTopic = (rawTitle = '', slug = '', seqNum = 1) => {
    let s = toAsciiDigits(String(rawTitle || ''))
        .replace(/["'""]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    if (!s || /^Bài\s*0*\d+$/i.test(s)) return '';

    // Specific typo fixes in scraped data
    s = s
        .replace(/Chọn\s+kani\s+đúng/gi, 'Chọn Kanji đúng')
        .replace(/Cách\s+đọc\s+kanji/gi, 'Cách đọc Kanji')
        .replace(/Đây là phần đề chỉ để kiểm tra năng lực không có giải thích tiếng việt/gi, '')
        .replace(/\(\s*không giải thích\s*\)|Không giải thích/gi, '')
        .replace(/Tính toán/gi, 'Tìm kiếm thông tin')
        .replace(/\b0+(\d)/g, '$1')
        .trim();

    // Fix toriaezu_goi_n3 duplicate "3回" on lesson 2
    if (slug === 'toriaezu_goi_n3') {
        return `Đề luyện tập số ${seqNum} (Chữ Hán & Từ vựng)`;
    }

    // Standardize common reading labels
    if (/短文/.test(s)) {
        const sub = s.match(/(\d+)\s*câu hỏi/i);
        return sub ? `Đọc hiểu Đoản văn (${sub[1]} câu)` : 'Đọc hiểu Đoản văn';
    }
    if (/中文/.test(s)) {
        const sub = s.match(/(\d+)\s*câu hỏi/i);
        return sub ? `Đọc hiểu Trung văn (${sub[1]} câu)` : 'Đọc hiểu Trung văn';
    }
    if (/長文/.test(s)) {
        const sub = s.match(/(\d+)\s*câu hỏi/i);
        return sub ? `Đọc hiểu Trường văn (${sub[1]} câu)` : 'Đọc hiểu Trường văn';
    }
    if (/情報|Tìm kiếm thông tin|Tìm thông tin|Thông tin/i.test(s)) {
        const sub = s.match(/(\d+)\s*câu hỏi/i);
        return sub ? `Đọc hiểu Tìm kiếm thông tin (${sub[1]} câu)` : 'Đọc hiểu Tìm kiếm thông tin';
    }

    // Strip redundant "Bài N", "N câu hỏi", "N câu" so card doesn't repeat info
    s = s
        .replace(/^Bài\s*\d+\s*[・·\-–—:]?\s*/i, '')
        .replace(/^\d+\s*câu\s*(?:hỏi\s*)?[・·\-–—:]?\s*/i, '')
        .replace(/\s*[・·]?\s*\d+\s*câu\s*(?:hỏi)?\s*$/i, '')
        .replace(/^[・·\-–—:\s]+|[・·\-–—:\s]+$/g, '')
        .trim();

    if (!s || /^\d+$/.test(s)) return '';

    // Beautify Japanese round / part markers
    const kaiMatch = s.match(/^(\d+)\s*回$/);
    if (kaiMatch) return `Vòng ${kaiMatch[1]} · Đọc hiểu`;

    const partMatch = s.match(/^PART\s*(\d+)$/i);
    if (partMatch) return `Phần ${partMatch[1]} · Đọc hiểu`;

    const dayMatch = s.match(/^DAY\s*(\d+)$/i);
    if (dayMatch) return `Ngày ${dayMatch[1]}`;

    const dayDetailMatch = s.match(/^DAY\s*(\d+)\s*[・·\-:]?\s*(.+)$/i);
    if (dayDetailMatch) {
        const detail = dayDetailMatch[2]
            .replace(/^\d+\s*câu\s*/i, '')
            .replace(/\b0?3\s*mondai\b/i, '3 dạng Mondai Ngữ pháp')
            .replace(/^\d+\s*bài\s*/i, '')
            .trim();
        return detail ? `Ngày ${dayDetailMatch[1]} · ${detail}` : `Ngày ${dayDetailMatch[1]}`;
    }

    const deMatch = s.match(/^ĐỀ\s*(\d+)\s*[・·\-:]?\s*(.*)$/i);
    if (deMatch) {
        const rest = deMatch[2].replace(/^\d+\s*câu\s*/i, '').trim();
        return rest ? `Đề số ${deMatch[1]} · ${rest}` : `Đề kiểm tra số ${deMatch[1]}`;
    }

    const testMatch = s.match(/^(?:テスト|TEST)\s*(\d+)\s*[・·\-:]?\s*(.*)$/i);
    if (testMatch) {
        return `Bài kiểm tra tổng hợp số ${testMatch[1]}`;
    }

    const thiThuMatch = s.match(/^Thi thử\s*(\d+)/i);
    if (thiThuMatch) {
        return `Đề thi thử Đọc hiểu số ${thiThuMatch[1]}`;
    }

    const troTuMatch = s.match(/^Trợ từ\s*(\d+)/i);
    if (troTuMatch) return `Luyện Trợ từ · Phần ${troTuMatch[1]}`;

    const sapXepMatch = s.match(/^Sắp xếp câu(?:\s*Bài\s*(\d+))?/i);
    if (sapXepMatch) return sapXepMatch[1] ? `Sắp xếp câu (★) · Phần ${sapXepMatch[1]}` : 'Sắp xếp câu (★)';

    const aSectionMatch = s.match(/^([A-Z]\d+)\s*[・·\-:]\s*(.+)$/);
    if (aSectionMatch) {
        const cleanRest = aSectionMatch[2]
            .replace(/^\d+\s*(?:câu|bài)\s*/i, '')
            .trim();
        return cleanRest ? `Phần ${aSectionMatch[1]} · ${cleanRest}` : `Phần ${aSectionMatch[1]}`;
    }

    const mondaiPartMatch = s.match(/^Mondai\s*(\d+)\s*[・·\-:]\s*(.+)$/i);
    if (mondaiPartMatch) {
        const cleanRest = mondaiPartMatch[2].replace(/^\d+\s*câu\s*/i, '').trim();
        return cleanRest ? `Mondai ${mondaiPartMatch[1]} · ${cleanRest}` : `Mondai ${mondaiPartMatch[1]}`;
    }

    const docHieuMatch = s.match(/^Đọc hiểu\s*[・·]\s*(\d+)\s*bài/i);
    if (docHieuMatch) return `Đọc hiểu (${docHieuMatch[1]} đoạn văn)`;

    return s.replace(/\s*[・]\s*/g, ' · ').trim();
};

/**
 * Cleans roadmap/worksheet titles cleanly without mid-word truncation or "Quizki".
 */
const extractRoadmapOrWorksheetTopic = (test, slug) => {
    const raw = stripQuizkiPrefix(test.title || '');
    if (slug.startsWith('quizki-jlpt-roadmap-')) {
        const m = raw.match(/Bài\s*\d+\s*[:\-–—]\s*(.+)$/i);
        if (m && m[1].trim()) return m[1].trim();
    }
    if (slug.startsWith('quizki-jlpt-worksheet-')) {
        const m = raw.match(/\(([^)]+)\)\s*$/);
        if (m) {
            const wasTruncated = /\.\.\.\s*$/.test(m[1]);
            let inner = m[1].replace(/\.\.\.\s*$/, '').trim();
            if (/^(?:Trong bài học này|Bài học này gồm|Bài học hôm nay|Bài học gồm)/i.test(inner)) {
                const afterColon = inner.split(/[:：]/).slice(1).join(':').trim();
                inner = afterColon || '';
            }
            if (inner) {
                let parts = inner.split(/\s*[·・]\s*/).map((p) => p.trim()).filter(Boolean);
                // If original parenthetical was truncated mid-phrase, drop the incomplete trailing fragment when earlier parts exist
                if (wasTruncated && parts.length > 1) {
                    parts = parts.slice(0, -1);
                }
                parts = parts
                    .map((p) => p
                        .replace(/\.\s+(?:Có\s+ÔN|Ôn\s+xoắn|Mỗi\s+dạng).*$/i, '')
                        .replace(/\s*[—–]\s*["'""]?[^"'""]*$/g, '')
                        .replace(/["'""]/g, '')
                        .replace(/\.$/, '')
                        .trim()
                    )
                    .filter((p) => p.length >= 2 && p.length <= 36 && !/[：:]$/.test(p));
                if (parts.length > 0) {
                    return parts.slice(0, 3).join(' · ');
                }
            }
        }
        return 'Tổng ôn Từ vựng, Chữ Hán & Ngữ pháp';
    }
    return '';
};

const scrapedTitlesMap = loadScrapedSourceTitles();
let totalTestsUpdated = 0;
let totalQuizkiStripped = 0;

for (const lvl of LEVELS) {
    const filePath = path.join(JLPT_DIR, `${lvl}.json`);
    if (!fs.existsSync(filePath)) continue;

    const tests = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const byBook = new Map();
    const bookOrder = [];

    for (const t of tests) {
        const slug = extractCanonicalBookSlug(t);
        if (!byBook.has(slug)) {
            byBook.set(slug, []);
            bookOrder.push(slug);
        }
        byBook.get(slug).push(t);
    }

    const rebuiltLevelTests = [];

    for (const slug of bookOrder) {
        const bookTests = byBook.get(slug);
        const catalog = JLPT_BOOK_CATALOG[slug];
        const isRoadmapOrWorksheet = slug.startsWith('quizki-jlpt-roadmap-') || slug.startsWith('quizki-jlpt-worksheet-');

        // Sort strictly numerically ascending by original lesson index
        bookTests.sort((a, b) => extractLessonNumber(a, 0) - extractLessonNumber(b, 0));

        const srcIdxMap = scrapedTitlesMap.get(slug) || null;

        bookTests.forEach((t, idx) => {
            const origNum = extractLessonNumber(t, idx);
            // Keep roadmap/worksheet curriculum lesson numbers (e.g. N4 Bài 26–50), use clean sequential 1..N for textbooks
            const displayNum = isRoadmapOrWorksheet ? origNum : (idx + 1);

            const bookTitle = catalog ? catalog.title : stripQuizkiPrefix(t.bookTitle || '');
            const skillType = catalog ? catalog.skillType : (t.skillType || 'full');
            const bookSubtitle = catalog ? catalog.subtitle : (t.bookSubtitle || '');
            const canonicalSectionTitle = SKILL_SECTION_TITLE_MAP[skillType] || SKILL_SECTION_TITLE_MAP.full;

            // Determine rich, accurate lesson topic
            let topic = '';
            if (isRoadmapOrWorksheet) {
                topic = extractRoadmapOrWorksheetTopic(t, slug);
            } else {
                // First try scraped original title at origNum
                const rawSrc = srcIdxMap ? (srcIdxMap.get(origNum) || '') : '';
                topic = cleanScrapedTopic(rawSrc, slug, displayNum);

                // If scraped title was just "Ngày N" without skill detail, enrich with inferred question skill!
                if (/^Ngày\s*\d+$/.test(topic)) {
                    const inferred = inferLessonTopicFromQuestions(t, skillType);
                    if (inferred && inferred !== 'Bài luyện tập') {
                        topic = `${topic} · ${inferred}`;
                    }
                }

                // Fallback: extract any non-generic suffix already in t.title
                if (!topic) {
                    const mTitle = stripQuizkiPrefix(t.title || '').match(/Bài\s*\d+\s*[-–—:]\s*(.+)$/i);
                    if (mTitle && mTitle[1]) {
                        topic = cleanScrapedTopic(mTitle[1], slug, displayNum);
                    }
                }

                // Final intelligent fallback: infer directly from the lesson's actual questions!
                if (!topic) {
                    topic = inferLessonTopicFromQuestions(t, skillType);
                }
            }

            const newTitle = topic
                ? `${bookTitle} · Bài ${displayNum} — ${topic}`
                : `${bookTitle} · Bài ${displayNum}`;

            if (/Quizki/i.test(`${t.bookTitle || ''} ${t.title || ''} ${t.strategy || ''} ${t.description || ''}`)) {
                totalQuizkiStripped++;
            }

            // Normalize sections[].type & sections[].title cleanly without mutating questions/options/answers
            const normalizedSections = (t.sections || []).map((sec) => {
                if (!sec) return sec;
                const prevTitle = String(sec.title || '').trim();
                let secType = sec.type;
                let secTitle = prevTitle;

                if (isRoadmapOrWorksheet && prevTitle) {
                    // Preserve multi-section titles inside roadmap/worksheet, just populate missing sec.type
                    if (!secType) {
                        if (/đọc hiểu|読解/i.test(prevTitle)) secType = 'reading';
                        else if (/ngữ pháp|文法/i.test(prevTitle)) secType = 'grammar';
                        else if (/chữ hán|漢字/i.test(prevTitle)) secType = 'kanji';
                        else if (/nghe|聴解/i.test(prevTitle)) secType = 'listening';
                        else secType = 'vocabulary';
                    }
                } else {
                    // Single-section textbook test: align section type & title to the book's TRUE skill (or reading if passage lesson)
                    const hasPassageInSec = (sec.questions || []).some((q) => Boolean(q?.passage || q?.passageData))
                        || (Array.isArray(sec.passages) && sec.passages.length > 0);
                    if (skillType === 'reading' || (skillType === 'full' && hasPassageInSec && (sec.questions || []).length <= 5)) {
                        secType = 'reading';
                        secTitle = SKILL_SECTION_TITLE_MAP.reading;
                    } else if (skillType === 'grammar') {
                        secType = 'grammar';
                        secTitle = SKILL_SECTION_TITLE_MAP.grammar;
                    } else if (skillType === 'kanji') {
                        secType = 'kanji';
                        secTitle = SKILL_SECTION_TITLE_MAP.kanji;
                    } else if (skillType === 'vocabulary') {
                        secType = 'vocabulary';
                        secTitle = SKILL_SECTION_TITLE_MAP.vocabulary;
                    } else {
                        secType = 'full';
                        secTitle = canonicalSectionTitle;
                    }
                }

                return {
                    ...sec,
                    type: secType,
                    title: secTitle
                };
            });

            const cleanStrategy = stripQuizkiPrefix(t.strategy || '').replace(/thuộc bộ\s+[^.]+\./i, `thuộc giáo trình ${bookTitle}.`);
            const cleanDesc = stripQuizkiPrefix(t.description || '');

            rebuiltLevelTests.push({
                ...t,
                baiNumber: displayNum,
                bookSlug: slug,
                bookTitle,
                bookSubtitle,
                skillType,
                lessonTopic: topic,
                title: newTitle,
                strategy: cleanStrategy || `Luyện tập ${bookTitle} (${t.level}).`,
                description: cleanDesc,
                sections: normalizedSections
            });
            totalTestsUpdated++;
        });
    }

    fs.writeFileSync(filePath, JSON.stringify(rebuiltLevelTests), 'utf8');
    console.log(`✅ Reorganized ${lvl.toUpperCase()}: ${rebuiltLevelTests.length} lessons across ${bookOrder.length} books`);
}

console.log(`\n🎉 Total lessons standardized: ${totalTestsUpdated} (stripped legacy "Quizki" branding from ${totalQuizkiStripped} entries)`);
