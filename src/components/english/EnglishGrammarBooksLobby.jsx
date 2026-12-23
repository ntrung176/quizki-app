import React, { useState, useMemo } from 'react';
import {
    BookOpen, Search, ChevronRight, Sparkles, Layers, CheckCircle2, BookmarkCheck, Library
} from 'lucide-react';

const BOOK_STYLES = {
    rose: {
        card: 'border-rose-200 dark:border-rose-900/70 hover:border-rose-400 dark:hover:border-rose-500',
        cover: 'from-rose-500 to-rose-600 border-rose-700',
        badge: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        bar: 'bg-rose-500',
        cta: 'text-rose-600 dark:text-rose-400'
    },
    sky: {
        card: 'border-sky-200 dark:border-sky-900/70 hover:border-sky-400 dark:hover:border-sky-500',
        cover: 'from-sky-500 to-sky-600 border-sky-700',
        badge: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        bar: 'bg-sky-500',
        cta: 'text-sky-600 dark:text-sky-400'
    },
    emerald: {
        card: 'border-emerald-200 dark:border-emerald-900/70 hover:border-emerald-400 dark:hover:border-emerald-500',
        cover: 'from-emerald-500 to-teal-600 border-emerald-700',
        badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        bar: 'bg-emerald-500',
        cta: 'text-emerald-600 dark:text-emerald-400'
    }
};

const EnglishGrammarBooksLobby = ({
    manifest,
    completedTopics,
    srsMap,
    onOpenBook,
    onOpenAppendix,
    onOpenQuickTrack,
    onJumpToUnit
}) => {
    const [globalQuery, setGlobalQuery] = useState('');

    const searchMatches = useMemo(() => {
        const q = globalQuery.trim().toLowerCase();
        if (!q || !Array.isArray(manifest?.index)) return [];
        return manifest.index
            .filter(u =>
                (u.title || '').toLowerCase().includes(q)
                || (u.titleVi || '').toLowerCase().includes(q)
                || (u.summary || '').toLowerCase().includes(q)
                || `unit ${u.unit}`.includes(q)
            )
            .slice(0, 12);
    }, [globalQuery, manifest]);

    const getBookProgress = (bookId) => {
        const prefix = `${bookId}_`;
        let done = 0;
        let saved = 0;
        completedTopics.forEach(id => { if (String(id).startsWith(prefix)) done++; });
        Object.keys(srsMap || {}).forEach(id => { if (String(id).startsWith(prefix)) saved++; });
        return { done, saved };
    };

    const books = manifest?.books || [];

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Global Search across all 365 Units */}
            <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={globalQuery}
                    onChange={(e) => setGlobalQuery(e.target.value)}
                    placeholder={`Tìm nhanh trong trọn bộ ${manifest?.totalUnits || 365} Unit (vd: present perfect, used to, inversion, Unit 45)...`}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-400 shadow-2xs"
                />
            </div>

            {/* Instant Search Results */}
            {globalQuery.trim().length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-3.5 space-y-2 shadow-xs">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">
                        Kết quả khớp ({searchMatches.length})
                    </p>
                    {searchMatches.length === 0 ? (
                        <p className="text-xs text-slate-500 px-1 py-2">
                            Không tìm thấy Unit nào khớp &ldquo;{globalQuery}&rdquo;. Thử từ khóa tiếng Anh hoặc tiếng Việt ngắn hơn.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {searchMatches.map(u => {
                                const bookColor = u.bookId === 'red' ? 'rose' : u.bookId === 'blue' ? 'sky' : 'emerald';
                                const st = BOOK_STYLES[bookColor];
                                const isDone = completedTopics.has(u.id);
                                const isSaved = Boolean(srsMap?.[u.id]);
                                return (
                                    <button
                                        key={u.id}
                                        type="button"
                                        onClick={() => onJumpToUnit(u.bookId, u.id)}
                                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-left space-y-1 cursor-pointer transition-colors"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${st.badge}`}>
                                                {u.bookId === 'red' ? 'Bìa Đỏ' : u.bookId === 'blue' ? 'Bìa Xanh Dương' : 'Bìa Xanh Lá'} • Unit {u.unit} • {u.level}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                                                {isSaved && <BookmarkCheck className="w-3.5 h-3.5 text-sky-500" />}
                                            </div>
                                        </div>
                                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                                            {u.title}
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                            {u.titleVi}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* 3 Iconic Books Shelf (Red -> Blue -> Green) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                {books.map(book => {
                    const st = BOOK_STYLES[book.accent] || BOOK_STYLES.emerald;
                    const { done, saved } = getBookProgress(book.id);
                    const total = book.totalUnits || book.plannedUnits || 100;
                    const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));

                    return (
                        <div
                            key={book.id}
                            onClick={() => onOpenBook(book.id)}
                            className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 ${st.card} p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                        >
                            <div className="space-y-3">
                                {/* Iconic Book Cover Strip */}
                                <div className={`rounded-2xl bg-gradient-to-br ${st.cover} border-b-4 p-3.5 text-white flex items-center justify-between gap-2 shadow-xs`}>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-black uppercase tracking-widest opacity-90">
                                            {book.code}
                                        </p>
                                        <h3 className="text-base sm:text-lg font-black leading-tight mt-0.5">
                                            {book.title}
                                        </h3>
                                    </div>
                                    <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/30 flex flex-col items-center justify-center shrink-0">
                                        <span className="text-sm font-black leading-none">{total}</span>
                                        <span className="text-[9px] font-bold uppercase opacity-90">Unit</span>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {book.subtitle}
                                </p>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                    <span className={`px-2 py-0.5 rounded-lg border ${st.badge}`}>
                                        {book.sectionCount} Chương
                                    </span>
                                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        {(book.totalExercises || total * 5).toLocaleString()} bài tập (Trắc nghiệm + Tự luận)
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                    <span>Tiến độ: <strong className="text-slate-800 dark:text-slate-100">{done}/{total}</strong> Unit</span>
                                    <span>SRS: <strong className="text-emerald-600 dark:text-emerald-400">{saved}</strong></span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                    <div className={`h-full rounded-full ${st.bar} transition-all duration-300`} style={{ width: `${pct}%` }} />
                                </div>
                                <div className="flex items-center justify-between pt-0.5">
                                    <span className="text-[11px] font-semibold text-slate-400">
                                        Lý thuyết chuẩn + Lưu SRS từng bài
                                    </span>
                                    <span className={`text-xs font-black inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform ${st.cta}`}>
                                        Mở sách <ChevronRight className="w-4 h-4" />
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Book 4: Bản Mở Rộng (Supplementary Exercises + 7 Appendices) + Quick 120 CEFR Shortcut */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div
                    onClick={onOpenAppendix}
                    className="group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-amber-200 dark:border-amber-900/70 hover:border-amber-400 dark:hover:border-amber-500 p-4 sm:p-5 flex items-center justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs"
                >
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 border-b-3 border-amber-700 text-white flex items-center justify-center shrink-0">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase">
                                Bản Mở Rộng • Supplementary & Appendices
                            </span>
                            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                12 Bộ Bài Tập Tổng Hợp & 7 Phụ Lục Tra Cứu
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                96 câu trộn chéo nhiều Unit + 129 Động từ bất quy tắc, 60 Phrasal Verbs, Bảng 12 Thì, Giới từ cố định & Anh–Mỹ (có lưu SRS).
                            </p>
                        </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-amber-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </div>

                <div
                    onClick={onOpenQuickTrack}
                    className="group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-teal-200 dark:border-teal-900/70 hover:border-teal-400 dark:hover:border-teal-500 p-4 sm:p-5 flex items-center justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs"
                >
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 border-b-3 border-teal-700 text-white flex items-center justify-center shrink-0">
                            <Library className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 text-[10px] font-black uppercase">
                                Lộ Trình Cô Đọng • Ôn Thi Nhanh
                            </span>
                            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                120 Chuyên Đề Trọng Tâm CEFR A1 → C2 & Bẫy Thi
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                Phiên bản tóm lược 120 điểm ngữ pháp cốt lõi + 14 cặp bẫy TOEIC/IELTS (480 câu hỏi) cho người cần ôn cấp tốc.
                            </p>
                        </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-teal-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </div>
            </div>
        </div>
    );
};

export default EnglishGrammarBooksLobby;
