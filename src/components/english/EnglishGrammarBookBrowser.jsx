import React from 'react';
import { ChevronLeft, Search, Plus, CheckCircle2, Bookmark, BookmarkCheck } from 'lucide-react';

const BOOK_PILL_STYLES = {
    rose: {
        active: 'bg-rose-500 text-white border-b-2 border-rose-700',
        badge: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        hover: 'hover:border-rose-400 dark:hover:border-rose-500'
    },
    sky: {
        active: 'bg-sky-500 text-white border-b-2 border-sky-700',
        badge: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        hover: 'hover:border-sky-400 dark:hover:border-sky-500'
    },
    emerald: {
        active: 'bg-emerald-500 text-white border-b-2 border-emerald-700',
        badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        hover: 'hover:border-emerald-400 dark:hover:border-emerald-500'
    },
    teal: {
        active: 'bg-teal-500 text-white border-b-2 border-teal-700',
        badge: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        hover: 'hover:border-teal-400 dark:hover:border-teal-500'
    }
};

const EnglishGrammarBookBrowser = ({
    activeBook,
    flatBookUnits,
    filteredBookUnits,
    activeSectionId,
    setActiveSectionId,
    bookSearch,
    setBookSearch,
    completedTopics,
    srsMap,
    onBackToLobby,
    onSelectUnit,
    onToggleSrs,
    onSaveManyToSrs
}) => {
    if (!activeBook) return null;
    const style = BOOK_PILL_STYLES[activeBook.accent] || BOOK_PILL_STYLES.emerald;
    const currentSection = (activeBook.sections || []).find(s => s.id === activeSectionId);

    return (
        <div className="space-y-3.5">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={onBackToLobby}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" /> Tủ sách 3 Tập
                    </button>
                    <span className={`px-2.5 py-1 rounded-xl border text-xs font-black ${style.badge}`}>
                        {activeBook.code} • {activeBook.totalUnits} Unit • {activeBook.totalExercises} bài tập
                    </span>
                </div>

                <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">{activeBook.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{activeBook.subtitle}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveSectionId('all')}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${
                            activeSectionId === 'all'
                                ? style.active
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        Tất cả ({flatBookUnits.length})
                    </button>
                    {(activeBook.sections || []).map(sec => (
                        <button
                            key={sec.id}
                            type="button"
                            onClick={() => setActiveSectionId(sec.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${
                                activeSectionId === sec.id
                                    ? style.active
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            {sec.title.split('(')[0].trim()} ({sec.units?.length || 0})
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={bookSearch}
                            onChange={(e) => setBookSearch(e.target.value)}
                            placeholder={`Tìm Unit trong ${activeBook.code} (vd: Unit 15, passive, present perfect...)`}
                            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-emerald-400 text-slate-800 dark:text-white"
                        />
                    </div>
                    {currentSection && (
                        <button
                            type="button"
                            onClick={() => onSaveManyToSrs((currentSection.units || []).map(u => u.id), currentSection.title)}
                            className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" /> Lưu cả chương vào SRS ({currentSection.units?.length || 0})
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredBookUnits.map(u => {
                    const isDone = completedTopics.has(u.id);
                    const isInSrs = Boolean(srsMap[u.id]);
                    return (
                        <div
                            key={u.id}
                            onClick={() => onSelectUnit(u.id)}
                            className={`bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.hover} p-4 space-y-1.5 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-black ${style.badge}`}>
                                    Unit {u.unit} • {u.level}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                    <button
                                        type="button"
                                        onClick={(e) => onToggleSrs(u, e)}
                                        className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                                            isInSrs
                                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-sky-600'
                                        }`}
                                        title={isInSrs ? 'Đã lưu SRS (Bấm để bỏ)' : 'Lưu vào Ôn tập SRS'}
                                    >
                                        {isInSrs ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                {u.title}
                            </h4>
                            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 line-clamp-1">
                                {u.titleVi}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                {u.summary}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnglishGrammarBookBrowser;
