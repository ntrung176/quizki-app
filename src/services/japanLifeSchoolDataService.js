/**
 * Tadaima Kansai 3D — Live Authoritative QuizKi Curriculum Loader for Trường Nhật Ngữ Hikari Osaka
 * Uses QuizKi's LIVE services (Firebase Storage CDN + live Firestore deltas & Admin edits — NEVER stale local snapshots!):
 *  - Kanji (N5 -> N1) via getSharedKanjiList() from kanjiService.js
 *  - Japanese Textbook Vocabulary (Mimikara Oboeru filled blanks, Minna, Tango, Soumatome...) via getSharedBookGroups() from bookService.js
 *  - JLPT Grammar (N5 -> N1) via getSharedGrammarData() from grammarService.js
 * Slices cleanly by JLPT Level (N5-N1) and Study Day (Ngày 1, 2, 3, 4...).
 */
import { getSharedKanjiList } from '../utils/kanjiService';
import { getSharedBookGroups } from '../utils/bookService';
import { getSharedGrammarData } from '../utils/grammarService';

export const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

const KANJI_PER_DAY = 6;
const VOCAB_PER_DAY = 8;
const GRAMMAR_PER_DAY = 3;

/**
 * Loads LIVE QuizKi Kanji for (level, dayNumber) — Ngày 1, 2, 3, 4...
 */
export const loadSchoolKanjiLesson = async (level = 'N5', dayNumber = 1) => {
    const raw = await getSharedKanjiList();
    const target = String(level || 'N5').toUpperCase();
    const filtered = (Array.isArray(raw) ? raw : [])
        .filter((k) => String(k.level || k.jlpt || '').toUpperCase() === target && k.character)
        .sort((a, b) => (Number(a.openJlptOrder) || 99999) - (Number(b.openJlptOrder) || 99999));

    const totalDays = Math.max(1, Math.ceil(filtered.length / KANJI_PER_DAY));
    const safeDay = Math.max(1, Number(dayNumber) || 1);
    const pageIdx = (safeDay - 1) % totalDays;
    const start = pageIdx * KANJI_PER_DAY;
    const items = filtered.slice(start, start + KANJI_PER_DAY);

    return {
        level: target,
        day: safeDay,
        effectiveDay: pageIdx + 1,
        totalDays,
        totalItems: filtered.length,
        items,
        allLevelPool: filtered,
    };
};

/**
 * Detects JLPT level label from book/group name for smart auto-matching
 */
const detectBookLevel = (text = '') => {
    const up = String(text || '').toUpperCase();
    for (const lv of ['N5', 'N4', 'N3', 'N2', 'N1']) {
        if (up.includes(lv)) return lv;
    }
    if (up.includes('NHẬP MÔN') || up.includes('SƠ CẤP')) return 'N5';
    if (up.includes('TRUNG CẤP')) return 'N3';
    return 'ALL';
};

/**
 * Loads flattened catalog of QuizKi's LIVE Japanese Textbooks via getSharedBookGroups()
 * (includes CDN + all live Firestore bookVocabUpdates patches with filled-in Mimikara examples!)
 */
export const loadSchoolBooksCatalog = async () => {
    const raw = await getSharedBookGroups(false, false);
    const jaGroups = (Array.isArray(raw) ? raw : []).filter(
        (g) => g && (!g.targetLanguage || g.targetLanguage === 'ja')
    );

    const list = [];
    for (const group of jaGroups) {
        for (const bk of (group.books || [])) {
            const flatLessons = [];
            for (const ch of (bk.chapters || [])) {
                for (const les of (ch.lessons || [])) {
                    const vocabArr = Array.isArray(les.vocab)
                        ? les.vocab
                        : (Array.isArray(les.vocabulary) ? les.vocabulary : []);
                    if (vocabArr.length > 0) {
                        flatLessons.push({
                            id: les.id || `${ch.id}_${flatLessons.length}`,
                            chapterName: ch.name || '',
                            lessonName: les.name || `Bài ${flatLessons.length + 1}`,
                            vocab: vocabArr,
                        });
                    }
                }
            }
            if (flatLessons.length > 0) {
                const fullName = bk.name || group.name;
                list.push({
                    key: `${group.id}_${bk.id}`,
                    groupName: group.name || '',
                    bookName: fullName,
                    level: detectBookLevel(`${group.name} ${fullName}`),
                    lessons: flatLessons,
                    totalWords: flatLessons.reduce((s, l) => s + l.vocab.length, 0),
                });
            }
        }
    }
    return list;
};

/**
 * Loads LIVE Textbook Vocabulary for (level, dayNumber, optional bookKey) — mapped cleanly to Ngày 1, 2, 3, 4...
 */
export const loadSchoolVocabLesson = async (level = 'N5', dayNumber = 1, preferredBookKey = '') => {
    const books = await loadSchoolBooksCatalog();
    const target = String(level || 'N5').toUpperCase();

    const matchingBooks = books.filter((b) => b.level === target);
    const availableBooks = matchingBooks.length > 0 ? matchingBooks : books;
    const selectedBook = books.find((b) => b.key === preferredBookKey)
        || availableBooks[0]
        || books[0];

    if (!selectedBook) {
        return { level: target, day: dayNumber, books: [], selectedBook: null, items: [], totalDays: 1, lessonTitle: '' };
    }

    const indexedWords = [];
    for (const les of selectedBook.lessons) {
        for (const v of les.vocab) {
            const front = String(v.word || v.front || '').trim();
            const back = String(v.meaning || v.back || '').trim();
            if (!front || !back) continue;
            indexedWords.push({
                id: v.id || `${front}_${indexedWords.length}`,
                front,
                hiragana: String(v.reading || v.hiragana || '').trim(),
                back,
                sinoVietnamese: String(v.sinoVietnamese || v.sinoViet || '').trim(),
                example: String(v.example || v.exampleSentence || '').trim(),
                exampleMeaning: String(v.exampleMeaning || v.exampleTranslation || '').trim(),
                pos: v.pos || 'N',
                level: target,
                nuance: String(v.nuance || '').trim(),
                lessonLabel: [les.chapterName, les.lessonName].filter(Boolean).join(' • '),
            });
        }
    }

    const totalDays = Math.max(1, Math.ceil(indexedWords.length / VOCAB_PER_DAY));
    const safeDay = Math.max(1, Number(dayNumber) || 1);
    const pageIdx = (safeDay - 1) % totalDays;
    const start = pageIdx * VOCAB_PER_DAY;
    const items = indexedWords.slice(start, start + VOCAB_PER_DAY);

    return {
        level: target,
        day: safeDay,
        effectiveDay: pageIdx + 1,
        totalDays,
        books,
        levelBooks: availableBooks,
        selectedBook,
        lessonTitle: items[0]?.lessonLabel || selectedBook.bookName,
        totalItems: indexedWords.length,
        items,
        allBookPool: indexedWords,
    };
};

/**
 * Loads LIVE QuizKi JLPT Grammar Points via getSharedGrammarData() for (level, dayNumber) — Ngày 1, 2, 3, 4...
 */
export const loadSchoolGrammarLesson = async (level = 'N5', dayNumber = 1) => {
    const raw = await getSharedGrammarData(false);
    const target = String(level || 'N5').toUpperCase();

    const collected = [];
    const seen = new Set();
    for (const tb of (Array.isArray(raw) ? raw : [])) {
        for (const les of (tb.lessons || [])) {
            const pts = les.points || les.grammarPoints || [];
            for (const pt of pts) {
                const ptLevel = String(pt.level || '').toUpperCase();
                if (ptLevel !== target) continue;
                const key = String(pt.pattern || '').trim();
                if (!key || seen.has(key)) continue;
                seen.add(key);

                const structStr = Array.isArray(pt.structure)
                    ? pt.structure.map((s) => String(s?.text || '').replace(/<\/?s>/g, '')).filter(Boolean).join(' / ')
                    : String(pt.structure || '');

                collected.push({
                    id: pt.id || `gr_${collected.length}`,
                    pattern: key,
                    level: target,
                    meaningShort: pt.meaningShort || pt.meaning || '',
                    meaningFull: pt.meaningFull || pt.meaning || '',
                    structureText: structStr,
                    examples: (pt.examples || []).slice(0, 2).map((ex) => ({
                        ja: ex.furigana || ex.ja || '',
                        plainJa: ex.ja || '',
                        vi: ex.vi || ex.meaning || '',
                    })),
                });
            }
        }
    }

    const totalDays = Math.max(1, Math.ceil(collected.length / GRAMMAR_PER_DAY));
    const safeDay = Math.max(1, Number(dayNumber) || 1);
    const pageIdx = (safeDay - 1) % totalDays;
    const start = pageIdx * GRAMMAR_PER_DAY;
    const items = collected.slice(start, start + GRAMMAR_PER_DAY);

    return {
        level: target,
        day: safeDay,
        effectiveDay: pageIdx + 1,
        totalDays,
        totalItems: collected.length,
        items,
        allLevelPool: collected,
    };
};
