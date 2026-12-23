import React from 'react';
import { ENGLISH_ACCENTS } from '../../utils/audio';
import { getExplanationOptions } from '../../utils/explanationLanguage';

const EnglishVocabAccentBar = ({
    accent,
    onChangeAccent,
    explanationLanguage,
    onChangeExplanationLanguage
}) => (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-800/70 rounded-2xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
        <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mr-1">
                Giọng:
            </span>
            {[...ENGLISH_ACCENTS, { id: 'random', short: '4 giọng', flag: '🎲' }].map(item => (
                <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeAccent(item.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                        accent === item.id
                            ? 'bg-sky-500 text-white border-b-2 border-sky-700 shadow-xs'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-sky-300'
                    }`}
                >
                    {item.flag} {item.short}
                </button>
            ))}
        </div>
        <div className="inline-flex items-center gap-0.5 rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
            {getExplanationOptions(true).map(opt => (
                <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeExplanationLanguage(opt.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                        explanationLanguage === opt.id
                            ? opt.badgeCls
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                >
                    {opt.shortLabel}
                </button>
            ))}
        </div>
    </div>
);

export default EnglishVocabAccentBar;
