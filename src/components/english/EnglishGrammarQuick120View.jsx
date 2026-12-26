import React from 'react';
import { ChevronLeft, Search, Plus, CheckCircle2, Bookmark, BookmarkCheck } from 'lucide-react';

const EnglishGrammarQuick120View = ({
    quickModules = [],
    flatQuickUnits = [],
    filteredQuickUnits = [],
    activeQuickModId,
    setActiveQuickModId,
    quickSearch,
    setQuickSearch,
    completedTopics,
    srsMap,
    onBack,
    onSelectTopic,
    onToggleSrs,
    onSaveModuleToSrs
}) => {
    const currentMod = quickModules.find(m => m.id === activeQuickModId);

    return (
        <div className="space-y-3.5">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                    <ChevronLeft className="w-4 h-4" /> Tủ sách 3 Tập
                </button>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveQuickModId('all')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                            activeQuickModId === 'all'
                                ? 'bg-teal-500 text-white border-b-2 border-teal-700'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        Tất cả ({flatQuickUnits.length})
                    </button>
                    {quickModules.map(m => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => setActiveQuickModId(m.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                                activeQuickModId === m.id
                                    ? 'bg-teal-500 text-white border-b-2 border-teal-700'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            {m.title.split(':')[0]} ({m.items?.length || 0})
                        </button>
                    ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={quickSearch}
                            onChange={(e) => setQuickSearch(e.target.value)}
                            placeholder="Tìm nhanh trong 120 chuyên đề cô đọng..."
                            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-teal-400 text-slate-800 dark:text-white"
                        />
                    </div>
                    {currentMod && (
                        <button
                            type="button"
                            onClick={() => onSaveModuleToSrs((currentMod.items || []).map(i => i.id), currentMod.title)}
                            className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" /> Lưu cả chặng vào SRS
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredQuickUnits.map(topic => {
                    const isDone = completedTopics.has(topic.id);
                    const isInSrs = Boolean(srsMap[topic.id]);
                    return (
                        <div
                            key={topic.id}
                            onClick={() => onSelectTopic(topic.id)}
                            className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-teal-400 p-4 space-y-1.5 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg border bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800 text-[11px] font-black">
                                    {topic.level} • {topic.badge}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                    <button
                                        type="button"
                                        onClick={(e) => onToggleSrs(topic, e)}
                                        className={`p-1.5 rounded-xl cursor-pointer ${
                                            isInSrs
                                                ? 'bg-emerald-100 text-emerald-600'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-sky-600'
                                        }`}
                                    >
                                        {isInSrs ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">{topic.title}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{topic.summary}</p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnglishGrammarQuick120View;
