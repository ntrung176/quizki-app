import React, { useState, useMemo } from 'react';
import {
    BookOpen, Layers, Award, CheckCircle2,
    ChevronRight, ArrowLeft, Search, Lock, Unlock, Printer,
    Languages, FileText, PenTool, Edit3, Trash2
} from 'lucide-react';
import {
    LEVEL_GRADIENTS,
    getTestQuestionCount,
    getTestStatus as resolveTestStatus,
    getTestScore as resolveTestScore
} from './jlptConstants';
import { parseYearlyExamMeta } from './jlptYearlyConstants';
import {
    JLPT_SKILL_CATEGORIES,
    resolveCatalogBookInfo,
    isTextbookCollectionItem,
    extractLessonNumber,
    formatLessonDisplayTitle
} from '../../utils/jlptBookCatalog';
import JLPTCardActionButtons from './JLPTCardActionButtons';

const SKILL_META = {
    reading: {
        label: 'Đọc hiểu',
        fullLabel: 'Đọc hiểu (Dokkai)',
        icon: FileText,
        chipActive: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-600 border-b-emerald-700 text-white',
        badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        iconColor: 'text-emerald-500'
    },
    grammar: {
        label: 'Ngữ pháp',
        fullLabel: 'Ngữ pháp (Bunpou)',
        icon: BookOpen,
        chipActive: 'bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 text-white',
        badge: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        iconColor: 'text-sky-500'
    },
    vocabulary: {
        label: 'Từ vựng',
        fullLabel: 'Từ vựng & Moji-Goi',
        icon: Languages,
        chipActive: 'bg-cyan-500 hover:bg-cyan-400 border-cyan-600 border-b-cyan-700 text-white',
        badge: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
        iconColor: 'text-cyan-500'
    },
    kanji: {
        label: 'Chữ Hán',
        fullLabel: 'Chữ Hán (Kanji)',
        icon: PenTool,
        chipActive: 'bg-amber-500 hover:bg-amber-400 border-amber-600 border-b-amber-700 text-white',
        badge: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        iconColor: 'text-amber-500'
    },
    full: {
        label: 'Tổng hợp',
        fullLabel: 'Tổng hợp nhiều kỹ năng',
        icon: Award,
        chipActive: 'bg-teal-500 hover:bg-teal-400 border-teal-600 border-b-teal-700 text-white',
        badge: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        iconColor: 'text-teal-500'
    }
};

const SKILL_ORDER = JLPT_SKILL_CATEGORIES.map((c) => c.id);

const JLPTBooksCollectionTab = ({
    tests = [],
    completedTests = {},
    savedProgresses = {},
    selectedLevel = 'N5',
    searchQuery = '',
    canEdit,
    onEditTest,
    onDeleteTest,
    hasPremiumAccess,
    startTest,
    reviewTest,
    handleStartPrint,
    handleToggleTestPremium,
    handleToggleTestFixed,
    setShowPremiumModal,
    setLockedPkgName
}) => {
    const [selectedBookKey, setSelectedBookKey] = useState(null);
    const [selectedSkillFilter, setSelectedSkillFilter] = useState('all');
    const [bookInnerSearch, setBookInnerSearch] = useState('');

    const getTestStatus = (test) => resolveTestStatus(test, completedTests, savedProgresses);
    const getTestScore = (test) => resolveTestScore(test, completedTests);

    // Group ONLY textbook/curriculum lessons into distinct Books (strictly excluding yearly, mock & Mondai listening packs)
    const books = useMemo(() => {
        const map = new Map();

        tests.forEach((t) => {
            if (!isTextbookCollectionItem(t, parseYearlyExamMeta)) return;
            const info = resolveCatalogBookInfo(t);

            if (!map.has(info.key)) {
                map.set(info.key, {
                    key: info.key,
                    slug: info.slug,
                    title: info.title,
                    subtitle: info.subtitle,
                    level: info.level,
                    skillType: info.skillType,
                    tests: [],
                    totalQuestions: 0
                });
            }

            const bookObj = map.get(info.key);
            bookObj.tests.push(t);
            bookObj.totalQuestions += getTestQuestionCount(t);
        });

        // Sort lessons inside each book strictly numerically
        map.forEach((book) => {
            book.tests.sort((a, b) => extractLessonNumber(a, 0) - extractLessonNumber(b, 0));
        });

        return Array.from(map.values()).sort((a, b) => {
            const skA = SKILL_ORDER.indexOf(a.skillType);
            const skB = SKILL_ORDER.indexOf(b.skillType);
            if (skA !== skB) return (skA === -1 ? 99 : skA) - (skB === -1 ? 99 : skB);
            return b.tests.length - a.tests.length;
        });
    }, [tests]);

    // Filter books by level and search query (before skill chip filter) to compute accurate counts per skill
    const levelSearchBooks = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        return books.filter((b) => {
            if (selectedLevel && selectedLevel !== 'all' && b.level !== selectedLevel) return false;
            if (!q) return true;
            return b.title.toLowerCase().includes(q)
                || (b.subtitle || '').toLowerCase().includes(q)
                || b.level.toLowerCase().includes(q)
                || b.tests.some((t) => (t.title || '').toLowerCase().includes(q) || (t.lessonTopic || '').toLowerCase().includes(q));
        });
    }, [books, selectedLevel, searchQuery]);

    const skillCounts = useMemo(() => {
        const counts = {};
        SKILL_ORDER.forEach((id) => { counts[id] = 0; });
        levelSearchBooks.forEach((b) => {
            counts[b.skillType] = (counts[b.skillType] || 0) + 1;
        });
        return counts;
    }, [levelSearchBooks]);

    const effectiveSkillFilter = selectedSkillFilter === 'all' || (skillCounts[selectedSkillFilter] || 0) > 0
        ? selectedSkillFilter
        : 'all';

    const filteredBooks = useMemo(() => {
        if (effectiveSkillFilter === 'all') return levelSearchBooks;
        return levelSearchBooks.filter((b) => b.skillType === effectiveSkillFilter);
    }, [levelSearchBooks, effectiveSkillFilter]);

    const levelTestCount = useMemo(
        () => filteredBooks.reduce((sum, b) => sum + b.tests.length, 0),
        [filteredBooks]
    );

    // Resolve live selectedBook from current books list so edits/progress stay synced
    const selectedBook = useMemo(
        () => (selectedBookKey ? (books.find((b) => b.key === selectedBookKey) || null) : null),
        [books, selectedBookKey]
    );

    // Group books by skill category when viewing "Tất cả"
    const booksBySkillSection = useMemo(() => {
        return JLPT_SKILL_CATEGORIES
            .map((cat) => ({
                ...cat,
                books: filteredBooks.filter((b) => b.skillType === cat.id)
            }))
            .filter((sec) => sec.books.length > 0);
    }, [filteredBooks]);

    // Book Detail View — Inside chapter/lesson list
    if (selectedBook) {
        const bookTests = selectedBook.tests.filter((t, idx) => {
            if (!bookInnerSearch.trim()) return true;
            const q = bookInnerSearch.toLowerCase().trim();
            const num = extractLessonNumber(t, idx);
            const topic = formatLessonDisplayTitle(t, num);
            return topic.toLowerCase().includes(q)
                || (t.title || '').toLowerCase().includes(q)
                || `bài ${num}`.includes(q);
        });

        const completedCount = selectedBook.tests.filter((t) => getTestStatus(t) === 'completed').length;
        const progressPct = selectedBook.tests.length > 0 ? Math.round((completedCount / selectedBook.tests.length) * 100) : 0;
        const skillInfo = SKILL_META[selectedBook.skillType] || SKILL_META.full;
        const SkillIcon = skillInfo.icon;
        const lvlGradient = LEVEL_GRADIENTS[selectedBook.level] || 'from-emerald-600 to-sky-600';

        return (
            <div className="space-y-4 sm:space-y-5 animate-fade-in">
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-xs space-y-3.5 sm:space-y-4">
                    <button
                        type="button"
                        onClick={() => setSelectedBookKey(null)}
                        className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border sm:border-2 border-slate-200 dark:border-slate-700 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 text-xs font-black text-slate-700 dark:text-slate-200 transition-all cursor-pointer active:translate-y-0.5 active:border-b-2 select-none"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kho sách {selectedBook.level}</span>
                    </button>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-xl bg-gradient-to-r ${lvlGradient} text-white font-black text-xs shadow-2xs`}>
                                    {selectedBook.level}
                                </span>
                                <span className={`text-[11px] sm:text-xs font-black flex items-center gap-1.5 border px-2.5 py-0.5 sm:py-1 rounded-xl ${skillInfo.badge}`}>
                                    <SkillIcon className="w-3.5 h-3.5" />
                                    <span>{skillInfo.fullLabel}</span>
                                </span>
                            </div>

                            <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                                {selectedBook.title}
                            </h2>

                            {selectedBook.subtitle && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    {selectedBook.subtitle}
                                </p>
                            )}

                            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                                {selectedBook.tests.length} bài học · {selectedBook.totalQuestions.toLocaleString('vi-VN')} câu hỏi
                            </p>
                        </div>

                        <div className="flex flex-col items-start md:items-end gap-1.5 sm:gap-2 shrink-0 w-full md:w-auto">
                            <span className="text-xs font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                                Tiến độ: {completedCount}/{selectedBook.tests.length} bài ({progressPct}%)
                            </span>
                            <div className="w-full md:w-48 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 h-2.5 sm:h-3 rounded-full overflow-hidden">
                                <div
                                    className="bg-emerald-500 h-full rounded-full transition-all duration-500 relative"
                                    style={{ width: `${progressPct}%` }}
                                >
                                    <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/30" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-0.5 sm:pt-1">
                        <div className="relative max-w-md">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={bookInnerSearch}
                                onChange={(e) => setBookInnerSearch(e.target.value)}
                                placeholder="Tìm bài học trong giáo trình..."
                                className="w-full bg-slate-50 dark:bg-slate-950 border sm:border-2 border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl pl-10 pr-4 py-2 text-[15px] sm:text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Grid of Lessons inside this book */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                    {bookTests.map((test, tIdx) => {
                        const status = getTestStatus(test);
                        const score = getTestScore(test);
                        const qCount = getTestQuestionCount(test);
                        const isLocked = (selectedBook.level !== 'N5' || test.level !== 'N5' || test.isPremium) && !hasPremiumAccess;
                        const lessonNumber = extractLessonNumber(test, tIdx);
                        const lessonHeading = formatLessonDisplayTitle(test, lessonNumber);

                        return (
                            <div
                                key={test.id}
                                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 p-3.5 sm:p-5 hover:border-emerald-400 dark:hover:border-emerald-500 sm:hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                                        <span className="text-xs font-mono font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-100 dark:border-emerald-900">
                                            Bài {lessonNumber}
                                        </span>

                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {canEdit ? (
                                                <label
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={`flex items-center gap-1 cursor-pointer select-none text-[10px] font-black px-2 py-0.5 rounded-lg border transition-all ${
                                                        test.isFixed || test.isDataStandardized
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                                    }`}
                                                    title="Admin: Đánh dấu đề đã chuẩn hóa data"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={!!(test.isFixed || test.isDataStandardized)}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleToggleTestFixed && handleToggleTestFixed(e, test);
                                                        }}
                                                        className="w-3 h-3 rounded border-emerald-400 text-emerald-500 cursor-pointer accent-emerald-500"
                                                    />
                                                    <span>{test.isFixed || test.isDataStandardized ? 'Chuẩn' : 'Mới'}</span>
                                                </label>
                                            ) : (test.isFixed || test.isDataStandardized) ? (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800 flex items-center gap-1">
                                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                                    <span>Chuẩn</span>
                                                </span>
                                            ) : null}

                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); handleToggleTestPremium && handleToggleTestPremium(e, test); }}
                                                    className={`p-1 rounded-lg border transition-all cursor-pointer ${
                                                        test.isPremium
                                                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-600'
                                                            : 'bg-white dark:bg-slate-800 border-slate-200 text-slate-400'
                                                    }`}
                                                >
                                                    {test.isPremium ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                                                </button>
                                            )}

                                            {status === 'completed' ? (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                                    ✓ {score !== null ? `${score}%` : 'Xong'}
                                                </span>
                                            ) : status === 'in_progress' ? (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
                                                    Đang làm
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>

                                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white leading-snug line-clamp-2">
                                        {lessonHeading}
                                    </h4>

                                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 dark:text-slate-500 mt-2">
                                        <span>{qCount} câu</span>
                                        <span>·</span>
                                        <span>{test.timeLimit || 15} phút</span>
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleStartPrint(test); }}
                                            className="p-2 text-slate-400 hover:text-emerald-600 transition cursor-pointer"
                                            title="In đề thi"
                                        >
                                            <Printer className="w-4 h-4" />
                                        </button>
                                        {canEdit && onEditTest && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); onEditTest(test); }}
                                                className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:hover:bg-sky-900/60 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black flex items-center gap-1 transition cursor-pointer"
                                                title="Sửa trực tiếp đề thi này"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" />
                                                <span>Sửa đề</span>
                                            </button>
                                        )}
                                        {canEdit && onDeleteTest && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); onDeleteTest(test); }}
                                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                                title="Xóa đề thi này"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>

                                    <JLPTCardActionButtons
                                        test={test}
                                        status={status}
                                        isLocked={isLocked}
                                        startTest={startTest}
                                        reviewTest={reviewTest}
                                        setLockedPkgName={setLockedPkgName}
                                        setShowPremiumModal={setShowPremiumModal}
                                        startLabel="Bắt đầu"
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    const renderBookCard = (book) => {
        const lvlGradient = LEVEL_GRADIENTS[book.level] || 'from-emerald-600 to-sky-600';
        const skillInfo = SKILL_META[book.skillType] || SKILL_META.full;
        const SkillIcon = skillInfo.icon;
        const completedCount = book.tests.filter((t) => getTestStatus(t) === 'completed').length;
        const progressPct = book.tests.length > 0 ? Math.round((completedCount / book.tests.length) * 100) : 0;
        const isBookLocked = book.level !== 'N5' && !hasPremiumAccess;

        return (
            <div
                key={book.key}
                onClick={() => {
                    if (isBookLocked) {
                        setLockedPkgName('Luyện đề thi thử JLPT');
                        setShowPremiumModal(true);
                        return;
                    }
                    setSelectedBookKey(book.key);
                    setBookInnerSearch('');
                }}
                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 border-b-slate-300 dark:border-b-slate-950 p-3.5 sm:p-5 hover:border-emerald-400 dark:hover:border-emerald-500 sm:hover:shadow-lg sm:hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-150 cursor-pointer flex flex-col justify-between group relative overflow-hidden"
            >
                <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`px-2.5 py-0.5 rounded-xl bg-gradient-to-r ${lvlGradient} text-white font-black text-[11px] shadow-2xs flex items-center gap-1`}>
                                <span>{book.level}</span>
                                {isBookLocked && <Lock className="w-3 h-3 text-amber-200" />}
                            </span>
                            <span className={`text-[11px] font-black flex items-center gap-1 px-2 py-0.5 rounded-lg border ${skillInfo.badge}`}>
                                <SkillIcon className="w-3 h-3" />
                                <span>{skillInfo.label}</span>
                            </span>
                        </div>

                        {progressPct === 100 ? (
                            <span className="px-2 py-0.5 rounded-xl text-[10px] font-black bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                ✓ Xong
                            </span>
                        ) : completedCount > 0 ? (
                            <span className="text-[11px] font-black font-mono text-emerald-600 dark:text-emerald-400">
                                {completedCount}/{book.tests.length}
                            </span>
                        ) : null}
                    </div>

                    <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                        {book.title}
                    </h3>

                    {book.subtitle && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1.5 line-clamp-2 leading-relaxed">
                            {book.subtitle}
                        </p>
                    )}

                    <div className="flex items-center gap-3 text-xs font-bold text-slate-500 dark:text-slate-400 mt-3">
                        <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                            <Layers className="w-3.5 h-3.5 text-emerald-500" />
                            {book.tests.length} bài
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                            <Award className="w-3.5 h-3.5 text-sky-500" />
                            {book.totalQuestions.toLocaleString('vi-VN')} câu
                        </span>
                    </div>
                </div>

                <div className="mt-4 pt-3 border-t-2 border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="w-24 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-500 relative"
                            style={{ width: `${progressPct}%` }}
                        >
                            <div className="absolute inset-x-1 top-0.5 h-0.5 rounded-full bg-white/30" />
                        </div>
                    </div>

                    {isBookLocked ? (
                        <span className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 border-2 border-amber-600 border-b-4 border-b-amber-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all select-none">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Mở khóa</span>
                        </span>
                    ) : (
                        <span className="px-3.5 py-2 rounded-2xl bg-emerald-500 group-hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1 transition-all select-none">
                            <span>Xem các bài</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-4 sm:space-y-5 animate-fade-in">
            {/* Compact Skill Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 shadow-xs">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                        Giáo trình {selectedLevel}
                    </span>
                    <span className="text-[11px] font-black px-2.5 py-0.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {filteredBooks.length} bộ · {levelTestCount.toLocaleString('vi-VN')} bài
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setSelectedSkillFilter('all')}
                        className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-2xl border-2 border-b-4 text-[11px] sm:text-xs font-black transition-all whitespace-nowrap cursor-pointer active:translate-y-0.5 active:border-b-2 select-none ${
                            effectiveSkillFilter === 'all'
                                ? 'bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 text-white shadow-xs'
                                : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        Tất cả
                    </button>

                    {JLPT_SKILL_CATEGORIES.filter((cat) => (skillCounts[cat.id] || 0) > 0).map((cat) => {
                        const isActive = effectiveSkillFilter === cat.id;
                        const meta = SKILL_META[cat.id] || SKILL_META.full;
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setSelectedSkillFilter(cat.id)}
                                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-2xl border-2 border-b-4 text-[11px] sm:text-xs font-black transition-all whitespace-nowrap cursor-pointer active:translate-y-0.5 active:border-b-2 select-none flex items-center gap-1 sm:gap-1.5 ${
                                    isActive
                                        ? `${meta.chipActive} shadow-xs`
                                        : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                <span>{cat.label}</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] sm:text-[10px] leading-none font-black ${
                                    isActive ? 'bg-white/25 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
                                }`}>
                                    {skillCounts[cat.id]}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Skill-Grouped Shelves (when "Tất cả" is active) OR Direct Grid (when filtered to 1 skill) */}
            {filteredBooks.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 p-10 text-center">
                    <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                        Không tìm thấy giáo trình phù hợp
                    </p>
                </div>
            ) : effectiveSkillFilter === 'all' ? (
                <div className="space-y-6">
                    {booksBySkillSection.map((sec) => {
                        const meta = SKILL_META[sec.id] || SKILL_META.full;
                        const SecIcon = meta.icon;
                        return (
                            <section key={sec.id} className="space-y-3">
                                <div className="flex items-center justify-between gap-2 px-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl border text-xs font-black ${meta.badge}`}>
                                            <SecIcon className="w-3.5 h-3.5" />
                                            <span>{sec.fullLabel}</span>
                                        </span>
                                        <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                                            {sec.books.length} bộ sách
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                                    {sec.books.map((book) => renderBookCard(book))}
                                </div>
                            </section>
                        );
                    })}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {filteredBooks.map((book) => renderBookCard(book))}
                </div>
            )}
        </div>
    );
};

export default JLPTBooksCollectionTab;
