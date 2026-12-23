import React from 'react';
import { ChevronLeft, ChevronRight, Plus, Check, Loader2, Search } from 'lucide-react';
import EnglishVocabWordCard from './EnglishVocabWordCard';

const EnglishVocabDetailView = ({
    activeSource,
    style,
    isCorpusView,
    unitPage,
    setUnitPage,
    totalUnits,
    unitSize,
    unitWords,
    visibleWords,
    existingFrontSet,
    importingKey,
    importedKeys,
    searchQuery,
    setSearchQuery,
    speakingWord,
    renderAccentBar,
    onBack,
    onImportWords,
    onSpeak,
    onSaveSingleWord
}) => {
    const importKey = isCorpusView ? `${activeSource.id}_u${unitPage}` : activeSource.id;
    const packLabel = activeSource.cefr
        ? `CEFR ${activeSource.cefr}`
        : activeSource.id.toUpperCase();
    const folderName = isCorpusView
        ? `${packLabel} • Unit ${unitPage + 1} (${unitPage * unitSize + 1}–${unitPage * unitSize + unitWords.length})`
        : `${activeSource.badge.split('•')[0].trim()} — ${activeSource.title}`;
    const newCountInView = unitWords.filter(w => !existingFrontSet.has(w.front.trim().toLowerCase())).length;
    const savedCountInView = unitWords.length - newCountInView;

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" /> Tất cả kho từ
                    </button>

                    <button
                        type="button"
                        disabled={importingKey === importKey}
                        onClick={() => onImportWords(unitWords, folderName, activeSource.subtitle, importKey)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 text-xs sm:text-sm font-black transition-all cursor-pointer disabled:opacity-60 ${style.btn}`}
                    >
                        {importingKey === importKey ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu vào Sổ tay...</>
                        ) : (newCountInView === 0 || importedKeys.has(importKey)) ? (
                            <><Check className="w-4 h-4" /> Đã lưu bài này vào Sổ tay SRS</>
                        ) : (
                            <><Plus className="w-4 h-4" /> Lưu {newCountInView} từ bài này vào SRS</>
                        )}
                    </button>
                </div>

                <div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                        {activeSource.badge}
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1.5">
                        {activeSource.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {activeSource.subtitle} • <strong className="text-slate-700 dark:text-slate-200">{activeSource.words.length.toLocaleString()} từ</strong>
                    </p>
                </div>

                {renderAccentBar()}

                {isCorpusView && !searchQuery.trim() && totalUnits > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={unitPage <= 0}
                                onClick={() => setUnitPage(p => Math.max(0, p - 1))}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" /> Trước
                            </button>
                            <select
                                value={unitPage}
                                onChange={(e) => setUnitPage(Number(e.target.value))}
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-black cursor-pointer"
                            >
                                {Array.from({ length: totalUnits }, (_, idx) => {
                                    const start = idx * unitSize + 1;
                                    const end = Math.min((idx + 1) * unitSize, activeSource.words.length);
                                    return (
                                        <option key={idx} value={idx}>
                                            Unit {idx + 1} / {totalUnits} (Từ #{start}–{end})
                                        </option>
                                    );
                                })}
                            </select>
                            <button
                                type="button"
                                disabled={unitPage >= totalUnits - 1}
                                onClick={() => setUnitPage(p => Math.min(totalUnits - 1, p + 1))}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                            >
                                Sau <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            Đã lưu SRS Unit này: <strong className="text-emerald-600 dark:text-emerald-400">{savedCountInView}/{unitWords.length}</strong> • 25 từ/Unit
                        </span>
                    </div>
                )}

                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Tìm nhanh trong toàn bộ ${activeSource.words.length.toLocaleString()} từ (Anh / Việt / Word Family)...`}
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-400"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
                {visibleWords.map((w, idx) => (
                    <EnglishVocabWordCard
                        key={`${w.front}_${idx}`}
                        word={w}
                        idx={idx}
                        isSaved={existingFrontSet.has(w.front.trim().toLowerCase())}
                        speakingWord={speakingWord}
                        onSpeak={onSpeak}
                        onSave={onSaveSingleWord}
                    />
                ))}
            </div>
        </div>
    );
};

export default EnglishVocabDetailView;
