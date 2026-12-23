import React from 'react';
import { Volume2, Plus, Check, Loader2 } from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';

const EnglishReadingLookupBar = ({
    selectedWordInfo,
    existingFrontSet,
    isEnglishExplanation,
    isJapaneseExplanation,
    onQuickSaveWord,
    onClose
}) => {
    if (!selectedWordInfo) return null;
    const entry = selectedWordInfo.entry;
    const headWord = entry?.front || selectedWordInfo.word;
    const alreadySaved = existingFrontSet.has(headWord.trim().toLowerCase());
    const meaning = entry
        ? (isEnglishExplanation && entry.definitionEn
            ? entry.definitionEn
            : isJapaneseExplanation && entry.meaningJa
                ? entry.meaningJa
                : entry.back)
        : '';

    return (
        <div className="bg-sky-50 dark:bg-sky-950/50 border-2 border-sky-300 dark:border-sky-800 rounded-2xl p-3 flex flex-wrap items-start justify-between gap-2.5 animate-fade-in">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <button
                    type="button"
                    onClick={() => speakEnglishWithAccent(headWord)}
                    className="w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shrink-0 cursor-pointer mt-0.5"
                >
                    <Volume2 className="w-4 h-4" />
                </button>
                <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-sky-950 dark:text-sky-100">{headWord}</span>
                        {entry && selectedWordInfo.word.toLowerCase() !== entry.front.toLowerCase() && (
                            <span className="text-[10.5px] font-bold text-slate-500">({selectedWordInfo.word})</span>
                        )}
                        {entry?.cefr && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                                {entry.cefr}
                            </span>
                        )}
                        {entry?.pos && (
                            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-500 text-[10px] font-bold uppercase">
                                {entry.pos}
                            </span>
                        )}
                        {entry?.ipa && (
                            <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300">{entry.ipa}</span>
                        )}
                    </div>
                    {selectedWordInfo.loading ? (
                        <p className="text-xs font-bold text-slate-500 inline-flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" /> Đang tra từ điển chuẩn...
                        </p>
                    ) : entry ? (
                        <>
                            <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400">{meaning}</p>
                            {entry.collocations && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                    <strong>Collocations:</strong> {entry.collocations}
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="text-[11px] text-sky-700 dark:text-sky-300 truncate max-w-md">
                            Ngữ cảnh: &ldquo;{selectedWordInfo.sentence}&rdquo;
                        </p>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
                <button
                    type="button"
                    disabled={alreadySaved}
                    onClick={onQuickSaveWord}
                    className={`px-3 py-1.5 rounded-xl border-b-3 text-xs font-black inline-flex items-center gap-1 cursor-pointer ${
                        alreadySaved
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                    }`}
                >
                    {alreadySaved ? <><Check className="w-3.5 h-3.5" /> Đã lưu SRS</> : <><Plus className="w-3.5 h-3.5" /> Lưu vào SRS</>}
                </button>
                <button
                    type="button"
                    onClick={onClose}
                    className="px-2 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 text-xs font-bold cursor-pointer"
                >
                    Đóng
                </button>
            </div>
        </div>
    );
};

export default EnglishReadingLookupBar;
