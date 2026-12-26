import React, { useState, useMemo, useEffect } from 'react';
import {
    Clock, CheckCircle2, XCircle, RotateCcw, ArrowRight,
    Zap, Trophy, Sparkles
} from 'lucide-react';
import { TOEIC_PART5_QUESTIONS } from '../../data/english/englishPracticeData';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    recordPart5Answer
} from '../../services/englishProgressService';

const CATEGORIES = ['Tất cả', 'Word Form', 'Collocations', 'Prepositions', 'Conjunctions', 'Verb Tense', 'Relative Clauses'];

const ToeicPart5Drill = ({ userId, awardXP }) => {
    const [selectedCat, setSelectedCat] = useState('Tất cả');
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [answersLog, setAnswersLog] = useState([]);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [isFinished, setIsFinished] = useState(false);
    const [masteredIds, setMasteredIds] = useState(() => new Set(readLocalEnglishProgress(userId).part5CorrectIds || []));

    useEffect(() => {
        let active = true;
        setMasteredIds(new Set(readLocalEnglishProgress(userId).part5CorrectIds || []));
        if (userId) {
            syncEnglishProgressFromCloud(userId).then(p => {
                if (active) setMasteredIds(new Set(p.part5CorrectIds || []));
            }).catch(() => {});
        }
        return () => { active = false; };
    }, [userId]);

    const questions = useMemo(() => {
        if (selectedCat === 'Tất cả') return TOEIC_PART5_QUESTIONS;
        return TOEIC_PART5_QUESTIONS.filter(q => q.category === selectedCat);
    }, [selectedCat]);

    const currentQ = questions[currentIdx] || null;

    useEffect(() => {
        if (isFinished || selectedOption !== null) return undefined;
        const timer = setInterval(() => setElapsedSec(s => s + 1), 1000);
        return () => clearInterval(timer);
    }, [isFinished, selectedOption, currentIdx]);

    const resetDrill = (nextCategory = selectedCat) => {
        setSelectedCat(nextCategory);
        setCurrentIdx(0);
        setSelectedOption(null);
        setAnswersLog([]);
        setElapsedSec(0);
        setIsFinished(false);
    };

    const handleSelectOption = (optIdx) => {
        if (selectedOption !== null || !currentQ) return;
        setSelectedOption(optIdx);
        const isCorrect = optIdx === currentQ.correctIndex;
        if (isCorrect) {
            playCorrectSound();
            setMasteredIds(prev => new Set(prev).add(currentQ.id));
        } else {
            playIncorrectSound();
        }
        recordPart5Answer(userId, currentQ.id, isCorrect);

        setAnswersLog(prev => [
            ...prev,
            {
                id: currentQ.id,
                category: currentQ.category,
                isCorrect,
                seconds: elapsedSec
            }
        ]);
    };

    const handleNext = () => {
        if (currentIdx + 1 >= questions.length) {
            setIsFinished(true);
            const correctCount = answersLog.filter(a => a.isCorrect).length;
            if (awardXP && correctCount > 0) {
                awardXP(Math.min(40, correctCount * 4), 'Luyện TOEIC Part 5');
            }
        } else {
            setCurrentIdx(i => i + 1);
            setSelectedOption(null);
            setElapsedSec(0);
        }
    };

    useEffect(() => {
        const onKeyDown = (e) => {
            if (isFinished) return;
            if (selectedOption === null && ['1', '2', '3', '4'].includes(e.key)) {
                handleSelectOption(Number(e.key) - 1);
            } else if (selectedOption !== null && e.key === 'Enter') {
                handleNext();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    const summary = useMemo(() => {
        const total = answersLog.length;
        const correct = answersLog.filter(a => a.isCorrect).length;
        const avgSec = total > 0 ? Math.round(answersLog.reduce((acc, a) => acc + a.seconds, 0) / total) : 0;
        const byCat = {};
        answersLog.forEach(a => {
            if (!byCat[a.category]) byCat[a.category] = { total: 0, correct: 0 };
            byCat[a.category].total++;
            if (a.isCorrect) byCat[a.category].correct++;
        });
        return { total, correct, avgSec, byCat };
    }, [answersLog]);

    return (
        <div className="space-y-4">
            {/* Category Filter Pills + Cumulative Mastery */}
            <div className="flex items-center justify-between gap-2 flex-wrap bg-white/95 dark:bg-slate-900/95 p-3 rounded-2xl border-2 border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1.5 flex-wrap">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => resetDrill(cat)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border-2 border-b-3 active:translate-y-0.5 active:border-b-2 ${
                                selectedCat === cat
                                    ? 'bg-amber-500 text-white border-amber-700'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black text-emerald-700 dark:text-emerald-300">
                    ✓ Đã chinh phục {masteredIds.size}/{TOEIC_PART5_QUESTIONS.length} câu
                </span>
            </div>

            {isFinished ? (
                <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-6 space-y-5 text-center">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                        <Trophy className="w-7 h-7" />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-slate-900 dark:text-white">Hoàn thành phiên luyện TOEIC Part 5!</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Đúng <strong className="text-emerald-600">{summary.correct}/{summary.total}</strong> câu • Tốc độ trung bình{' '}
                            <strong className={summary.avgSec <= 20 ? 'text-emerald-600' : 'text-amber-600'}>{summary.avgSec}s/câu</strong>{' '}
                            (Mục tiêu TOEIC ≤ 20s)
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left max-w-lg mx-auto">
                        {Object.entries(summary.byCat).map(([cat, st]) => {
                            const pct = Math.round((st.correct / st.total) * 100);
                            return (
                                <div key={cat} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                    <span className="text-xs font-black text-slate-700 dark:text-slate-200">{cat}</span>
                                    <span className={`text-xs font-black px-2 py-0.5 rounded-lg ${
                                        pct >= 80
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    }`}>
                                        {st.correct}/{st.total} ({pct}%)
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={() => resetDrill(selectedCat)}
                        className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                        <RotateCcw className="w-4 h-4" /> Luyện lại phiên mới
                    </button>
                </div>
            ) : currentQ ? (
                <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5 shadow-xs">
                    {/* Header bar */}
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-black flex items-center gap-1">
                                <Zap className="w-3.5 h-3.5" /> Câu {currentIdx + 1} / {questions.length}
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-bold">
                                {currentQ.category} • {currentQ.level}
                            </span>
                        </div>

                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono font-black ${
                            elapsedSec <= 20
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300'
                        }`}>
                            <Clock className="w-3.5 h-3.5" /> {elapsedSec}s
                        </span>
                    </div>

                    {/* Question Sentence */}
                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                        {currentQ.sentence}
                    </p>

                    {/* 4 Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentQ.options.map((opt, idx) => {
                            const letter = String.fromCharCode(65 + idx);
                            const isPicked = selectedOption === idx;
                            const isCorrectOpt = idx === currentQ.correctIndex;
                            let cls = 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-sky-400';

                            if (selectedOption !== null) {
                                if (isCorrectOpt) {
                                    cls = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                                } else if (isPicked) {
                                    cls = 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200';
                                } else {
                                    cls = 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400';
                                }
                            }

                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={selectedOption !== null}
                                    onClick={() => handleSelectOption(idx)}
                                    className={`p-3.5 rounded-2xl border-2 border-b-4 text-left font-bold text-sm flex items-center justify-between gap-2 transition-all cursor-pointer active:translate-y-0.5 active:border-b-2 disabled:cursor-default ${cls}`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-lg bg-white/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-black shrink-0">
                                            {letter}
                                        </span>
                                        <span>{opt}</span>
                                    </div>
                                    {selectedOption !== null && isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                    {selectedOption !== null && isPicked && !isCorrectOpt && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                </button>
                            );
                        })}
                    </div>

                    {/* Explanation + Next */}
                    {selectedOption !== null && (
                        <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-3">
                            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed flex items-start gap-2">
                                <Sparkles className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                                <span>{currentQ.explanation}</span>
                            </p>
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <span>{currentIdx + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo (Enter)'}</span>
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : null}
        </div>
    );
};

export default ToeicPart5Drill;
