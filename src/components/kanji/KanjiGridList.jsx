import React from 'react';
import { Heart, Check, Plus } from 'lucide-react';
import { LEVEL_COLORS } from './kanjiConstants';
import { getJotobaKanjiData } from '../../data/jotobaKanjiData';

const KanjiGridList = ({
    selectedLevel,
    currentKanjiList,
    displayedKanjiList,
    completedCount,
    kanjiMap,
    userKanjiSRS,
    toggleKanjiSRS,
    openKanjiDetail,
    bulkSelectMode,
    selectedKanjiIds,
    toggleKanjiSelection,
    visibleLimit,
    setVisibleLimit
}) => {
    return (
        <div className="space-y-6">
            {/* Progress Overview Bar Section */}
            {selectedLevel !== 'Bộ thủ' && currentKanjiList.length > 0 && (
                <div className="flex flex-col md:flex-row md:items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-2.5 sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-0.5">
                            <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                            <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base">Tiến độ {selectedLevel}</h3>
                            <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                ({completedCount}/{currentKanjiList.length})
                            </span>
                        </div>
                        <p className="hidden sm:block text-xs text-slate-400 dark:text-slate-500">
                            Đã lưu <span className="font-bold text-rose-500">{completedCount}</span> / {currentKanjiList.length} chữ Kanji trong danh sách ôn tập.
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 w-full md:w-64">
                        <div className="flex-1 h-2 sm:h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-slate-700/50">
                            <div
                                className="h-full bg-gradient-to-r from-rose-400 to-rose-500 rounded-full transition-all duration-500 shadow-xs"
                                style={{ width: `${Math.round((completedCount / (currentKanjiList.length || 1)) * 100)}%` }}
                            />
                        </div>
                        <span className="text-xs font-black font-mono tabular-nums text-slate-700 dark:text-slate-300 w-9 text-right">
                            {Math.round((completedCount / (currentKanjiList.length || 1)) * 100)}%
                        </span>
                    </div>
                </div>
            )}

            {/* Kanji Cards Grid (3 cols on mobile for authentic dense native Kanji lookup!) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3.5">
                {displayedKanjiList.map((char, index) => {
                    const kanjiDoc = kanjiMap.get(char);
                    const jData = getJotobaKanjiData(char);

                    const sinoViet = kanjiDoc?.sinoViet || jData?.sinoViet || '';
                    const meaning = kanjiDoc?.meaning || jData?.meaningVi || jData?.meanings?.join(', ') || '';
                    const strokeCount = kanjiDoc?.strokeCount || jData?.stroke_count || '';
                    const isSRSAdded = Boolean(
                        (char && userKanjiSRS?.has(char)) ||
                        (char && userKanjiSRS?.has(`kanji_${char}`)) ||
                        (kanjiDoc?.id && userKanjiSRS?.has(kanjiDoc.id)) ||
                        (kanjiDoc?.character && userKanjiSRS?.has(kanjiDoc.character))
                    );
                    const isSelected = kanjiDoc && selectedKanjiIds.includes(kanjiDoc.id);

                    const levelStyle = LEVEL_COLORS[selectedLevel] || LEVEL_COLORS.N5;

                    return (
                        <div
                            key={kanjiDoc?.id || `${char}_${index}`}
                            onClick={() => {
                                if (bulkSelectMode && kanjiDoc?.id) {
                                    toggleKanjiSelection(kanjiDoc.id);
                                } else {
                                    openKanjiDetail(char);
                                }
                            }}
                            className={`group relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border p-2.5 pt-7 sm:p-4 sm:pt-5 flex flex-col justify-between items-center text-center cursor-pointer transition-all duration-200 hover:shadow-lg sm:hover:-translate-y-1 active:scale-[0.97] ${
                                isSelected
                                    ? 'border-rose-500 ring-2 ring-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20'
                                    : isSRSAdded
                                        ? 'border-rose-200/90 dark:border-rose-900/50 bg-rose-50/15 dark:bg-rose-950/10'
                                        : 'border-slate-200/90 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500/50'
                            }`}
                        >
                            {/* Checkbox for bulk select */}
                            {bulkSelectMode && kanjiDoc?.id && (
                                <div className="absolute top-2 left-2 z-10" onClick={e => e.stopPropagation()}>
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleKanjiSelection(kanjiDoc.id)}
                                        className="w-4 h-4 rounded border-slate-300 text-rose-500 focus:ring-rose-500"
                                    />
                                </div>
                            )}

                            {/* SRS Heart Button / Badge */}
                            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-10 flex items-center gap-0.5 sm:gap-1">
                                {Boolean(strokeCount) && (
                                    <span className="hidden sm:inline text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200/50 dark:border-slate-700/50">
                                        {strokeCount} nét
                                    </span>
                                )}
                                {kanjiDoc && (
                                    <button
                                        type="button"
                                        onClick={(e) => toggleKanjiSRS(e, char)}
                                        className={`w-7 h-7 sm:w-auto sm:h-auto sm:p-1.5 rounded-lg sm:rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                                            isSRSAdded
                                                ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/50 shadow-2xs'
                                                : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-slate-800'
                                        }`}
                                        title={isSRSAdded ? 'Đã lưu Kanji (Yêu thích)' : 'Lưu Kanji vào danh sách học'}
                                    >
                                        <Heart className={`w-3.5 h-3.5 transition-transform ${isSRSAdded ? 'fill-rose-500 text-rose-500 scale-110' : ''}`} />
                                    </button>
                                )}
                            </div>

                            {/* Kanji Character Display */}
                            <div className="my-1 sm:my-2 flex flex-col items-center">
                                <span className="text-3xl sm:text-5xl font-japanese font-black text-slate-900 dark:text-slate-100 group-hover:scale-105 group-hover:text-sky-500 transition-all duration-200 leading-none">
                                    {char}
                                </span>
                                {sinoViet && (
                                    <span className="mt-1 sm:mt-1.5 text-[10.5px] sm:text-xs font-black text-sky-600 dark:text-sky-400 tracking-wide uppercase truncate max-w-full">
                                        {sinoViet}
                                    </span>
                                )}
                            </div>

                            {/* Meaning */}
                            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 w-full font-medium mt-0.5">
                                {meaning || 'Chưa có thông tin'}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Load More Button */}
            {selectedLevel !== 'Bộ thủ' && displayedKanjiList.length < currentKanjiList.length && (
                <div className="flex justify-center pt-4">
                    <button
                        onClick={() => setVisibleLimit(prev => prev + 100)}
                        className="px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl text-xs font-bold transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" /> Xem thêm Kanji ({currentKanjiList.length - displayedKanjiList.length} còn lại)
                    </button>
                </div>
            )}
        </div>
    );
};

export default KanjiGridList;
