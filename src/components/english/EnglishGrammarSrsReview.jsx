import React, { useState } from 'react';
import {
    ChevronLeft, Volume2, RotateCw, CheckCircle2, AlertTriangle, Trophy, Sparkles
} from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';
import { rateEnglishGrammarSrs, getEnglishGrammarRatingLabels } from '../../services/englishGrammarSrsService';
import { playCorrectSound, playFlipSound, playCompletionFanfare } from '../../utils/soundEffects';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';

const RATING_META = [
    { id: 'again', label: 'Quên rồi', cls: 'bg-rose-500 hover:bg-rose-400 border-rose-700' },
    { id: 'hard', label: 'Khó', cls: 'bg-amber-500 hover:bg-amber-400 border-amber-700' },
    { id: 'good', label: 'Tốt', cls: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700' },
    { id: 'easy', label: 'Dễ', cls: 'bg-sky-500 hover:bg-sky-400 border-sky-700' }
];

const EnglishGrammarSrsReview = ({
    userId,
    duePoints = [],
    srsMap = {},
    onSrsMapUpdate,
    onExit,
    awardXP
}) => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [queue, setQueue] = useState(() => [...duePoints]);
    const [index, setIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [reviewedCount, setReviewedCount] = useState(0);

    const current = queue[index];

    if (!current || index >= queue.length) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-300 dark:border-emerald-800 p-8 text-center space-y-4 animate-fade-in">
                <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <Trophy className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                    Hoàn thành phiên ôn Ngữ pháp SRS!
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Bạn đã ôn xong <strong>{reviewedCount}</strong> điểm ngữ pháp Tiếng Anh đến hạn hôm nay.
                </p>
                <button
                    type="button"
                    onClick={onExit}
                    className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm cursor-pointer"
                >
                    Quay lại Lộ trình Ngữ pháp
                </button>
            </div>
        );
    }

    const currentSrs = srsMap?.[current.id];
    const quizList = Array.isArray(current.quiz) ? current.quiz : [];
    const fillList = Array.isArray(current.fill) ? current.fill : [];
    const combinedChecks = [
        ...quizList.map(q => ({ q: q.q, answerText: q.options?.[q.answer], explain: q.explain, explainEn: q.explainEn })),
        ...fillList.map(f => ({ q: f.q, answerText: f.answer, explain: f.explain, explainEn: '' }))
    ];
    const sampleCheck = combinedChecks.length > 0 ? combinedChecks[(currentSrs?.reps || 0) % combinedChecks.length] : null;
    const intervalLabels = getEnglishGrammarRatingLabels(currentSrs, current.id);
    const resolvedSummary = isEnglishExplanation && current.summaryEn
        ? current.summaryEn
        : isJapaneseExplanation && current.summaryJa
            ? current.summaryJa
            : current.summary;

    const handleRate = async (ratingId) => {
        const { nextMap } = await rateEnglishGrammarSrs(userId, current.id, ratingId);
        onSrsMapUpdate?.(nextMap);
        setReviewedCount(c => c + 1);

        if (ratingId === 'again') {
            setQueue(prev => [...prev, current]);
        } else {
            playCorrectSound();
            if (awardXP) awardXP(ratingId === 'easy' ? 8 : 5);
        }

        const nextIdx = index + 1;
        if (nextIdx >= queue.length && ratingId !== 'again') {
            playCompletionFanfare();
        }
        setIndex(nextIdx);
        setIsFlipped(false);
    };

    return (
        <div className="space-y-4 animate-fade-in max-w-3xl mx-auto">
            {/* Header Strip */}
            <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3">
                <button
                    type="button"
                    onClick={onExit}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                    <ChevronLeft className="w-4 h-4" /> Thoát ôn tập
                </button>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                    Thẻ {Math.min(index + 1, queue.length)} / {queue.length}
                </span>
            </div>

            {/* Grammar Flashcard */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-[11px] font-black border border-teal-200 dark:border-teal-800">
                        {current.level} • {current.badge || 'English Grammar'}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                        {isFlipped ? 'Mặt sau • Công thức & Bẫy thi' : 'Mặt trước • Nhớ lại công thức'}
                    </span>
                </div>

                {/* Front Prompt */}
                <div className="text-center space-y-2.5 py-3">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                        {current.unit ? `Unit ${current.unit}: ${current.title}` : current.title}
                    </h2>
                    {current.titleVi && (
                        <p className="text-xs sm:text-sm font-bold text-teal-600 dark:text-teal-400">
                            {current.titleVi}
                        </p>
                    )}
                    {sampleCheck && (
                        <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-sm font-bold text-slate-800 dark:text-slate-100">
                            <p className="text-[11px] font-black uppercase text-sky-600 dark:text-sky-400 mb-1">
                                Câu kiểm tra nhanh:
                            </p>
                            {sampleCheck.q}
                        </div>
                    )}
                </div>

                {/* Flip Action OR Back Face */}
                {!isFlipped ? (
                    <button
                        type="button"
                        onClick={() => {
                            playFlipSound();
                            setIsFlipped(true);
                        }}
                        className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <RotateCw className="w-4 h-4" /> Lật thẻ xem Công thức & Đáp án
                    </button>
                ) : (
                    <div className="space-y-4 pt-3 border-t-2 border-slate-100 dark:border-slate-800 animate-fade-in">
                        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{resolvedSummary}</p>

                        {/* Formulas */}
                        <div className="space-y-2">
                            {(current.formulas || []).map((f, i) => (
                                <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-0.5">
                                    <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">{f.name}</p>
                                    <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">{f.pattern}</p>
                                    <p className="text-[11px] text-slate-500">{f.signal}</p>
                                </div>
                            ))}
                        </div>

                        {/* Sample Answer */}
                        {sampleCheck && (
                            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                                <p className="font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Đáp án câu kiểm tra: {sampleCheck.answerText}
                                </p>
                                <p className="text-slate-600 dark:text-slate-300">
                                    {isEnglishExplanation && sampleCheck.explainEn ? sampleCheck.explainEn : sampleCheck.explain}
                                </p>
                            </div>
                        )}

                        {/* Traps */}
                        {Array.isArray(current.traps) && current.traps.length > 0 && (
                            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                                <p className="font-black flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Lưu ý bẫy thi:</p>
                                <ul className="list-disc pl-4 space-y-0.5">
                                    {current.traps.map((tr, i) => <li key={i}>{tr}</li>)}
                                </ul>
                            </div>
                        )}

                        {/* Example with Audio */}
                        {current.examples?.[0] && (
                            <div className="p-3 rounded-2xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-start gap-2.5 text-xs">
                                <button
                                    type="button"
                                    onClick={() => speakEnglishWithAccent(current.examples[0].en)}
                                    className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                                <div>
                                    <p className="font-bold text-slate-900 dark:text-white">{current.examples[0].en}</p>
                                    <p className="text-slate-500 dark:text-slate-400">{current.examples[0].vi}</p>
                                </div>
                            </div>
                        )}

                        {/* 4 Anki Rating Buttons with Live Computed Intervals */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                            {RATING_META.map(r => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => handleRate(r.id)}
                                    className={`py-2.5 px-2 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 text-white font-black text-xs flex flex-col items-center cursor-pointer transition-all ${r.cls}`}
                                >
                                    <span>{r.label}</span>
                                    <span className="text-[10px] opacity-90 font-semibold">{intervalLabels[r.id]}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EnglishGrammarSrsReview;
