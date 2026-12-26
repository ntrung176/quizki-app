import React, { useState } from 'react';
import { Volume2, Plus, Check, Tag, Eye } from 'lucide-react';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import EnglishLookupText from './EnglishLookupText';

const EnglishVocabWordCard = ({
    word,
    idx,
    isSaved,
    speakingWord,
    allCards = [],
    onSpeak,
    onSave,
    onSaveNewCard,
    awardXP
}) => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [revealVi, setRevealVi] = useState(false);

    const showVi = (!isEnglishExplanation && !isJapaneseExplanation) || revealVi;

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 space-y-2.5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        type="button"
                        onClick={() => onSpeak(word.front, `w_${word.front}_${idx}`)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                            speakingWord === `w_${word.front}_${idx}`
                                ? 'bg-sky-500 text-white scale-105'
                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/60'
                        }`}
                        title="Nghe phát âm"
                    >
                        <Volume2 className="w-4 h-4" />
                    </button>
                    <div>
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                            <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                {word.front}
                            </span>
                            {word.cefr && (
                                <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md border ${
                                    word.cefr === 'A1' || word.cefr === 'A2'
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                        : word.cefr === 'B1' || word.cefr === 'B2'
                                            ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                }`}>
                                    {word.cefr}
                                </span>
                            )}
                            {word.ipa && (
                                <span className="text-xs font-mono text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 px-2 py-0.5 rounded-lg">
                                    {word.ipaUk ? `US ${word.ipa}` : word.ipa}
                                </span>
                            )}
                            {word.ipaUk && (
                                <span className="text-xs font-mono text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 px-2 py-0.5 rounded-lg">
                                    UK {word.ipaUk}
                                </span>
                            )}
                            {word.pos && (
                                <span className="text-[11px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                    {word.pos}
                                </span>
                            )}
                        </div>
                        {showVi ? (
                            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                                {word.back}
                            </p>
                        ) : (
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                {isJapaneseExplanation && word.meaningJa ? (
                                    <p className="text-sm font-bold text-amber-700 dark:text-amber-300 font-japanese">{word.meaningJa}</p>
                                ) : word.definitionEn ? (
                                    <p className="text-sm font-bold text-sky-700 dark:text-sky-300">{word.definitionEn}</p>
                                ) : word.synonym ? (
                                    <p className="text-xs font-bold text-sky-700 dark:text-sky-300">≈ {word.synonym}</p>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={() => setRevealVi(true)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-emerald-600 cursor-pointer"
                                >
                                    <Eye className="w-3 h-3" /> Xem nghĩa VI
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => onSave(word)}
                    disabled={isSaved}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                        isSaved
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 cursor-default'
                            : 'bg-slate-100 hover:bg-emerald-500 hover:text-white dark:bg-slate-800 dark:text-slate-200 transition-colors'
                    }`}
                >
                    {isSaved ? <><Check className="w-3.5 h-3.5" /> Đã lưu</> : <><Plus className="w-3.5 h-3.5" /> Lưu</>}
                </button>
            </div>

            {(word.wordFamily || word.synonym) && (
                <div className="flex flex-wrap gap-1.5 text-xs">
                    {word.wordFamily && (
                        <div className="px-2.5 py-1 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200">
                            <span className="font-black mr-1">Word Family:</span>
                            <span>{word.wordFamily}</span>
                        </div>
                    )}
                    {word.synonym && (
                        <div className="px-2.5 py-1 rounded-xl bg-teal-50/90 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60 text-teal-900 dark:text-teal-200">
                            <span className="font-black mr-1">Paraphrase:</span>
                            <span>{word.synonym}</span>
                        </div>
                    )}
                </div>
            )}

            {word.collocations && (
                <div className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                    <span><strong className="text-slate-700 dark:text-slate-200">Collocations:</strong> {word.collocations}</span>
                </div>
            )}

            {word.example && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 border border-slate-200/70 dark:border-slate-700/70 flex items-start gap-2">
                    <button
                        type="button"
                        onClick={() => onSpeak(word.example, `ex_${word.front}_${idx}`)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 border border-slate-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-900/60 shrink-0 mt-0.5 cursor-pointer"
                        title="Nghe câu ví dụ"
                    >
                        <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="text-xs space-y-0.5 flex-1 min-w-0">
                        <EnglishLookupText
                            text={word.example}
                            className="font-semibold text-slate-800 dark:text-slate-100"
                            allCards={allCards}
                            onSaveNewCard={onSaveNewCard}
                            awardXP={awardXP}
                        />
                        {showVi && word.exampleMeaning && (
                            <p className="text-slate-500 dark:text-slate-400">{word.exampleMeaning}</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default EnglishVocabWordCard;
