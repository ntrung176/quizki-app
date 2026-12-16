import React from 'react';
import { Volume2, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowRight } from 'lucide-react';
import { estimateToeicScore, estimateIeltsBand } from '../../data/english/englishMiniTestData';

const EnglishMiniTestResult = ({
    activeTest,
    answers,
    onRetake,
    onExit,
    onJumpToTab,
    onPlayAudio
}) => {
    const total = activeTest.questions.length;
    const correct = activeTest.questions.filter(q => answers[q.id] === q.correctIndex).length;

    let toeicEst = null;
    let ieltsEst = null;
    if (activeTest.examType === 'toeic') {
        const lQs = activeTest.questions.filter(q => q.skill === 'Listening');
        const rQs = activeTest.questions.filter(q => q.skill !== 'Listening');
        toeicEst = estimateToeicScore(
            lQs.filter(q => answers[q.id] === q.correctIndex).length,
            lQs.length,
            rQs.filter(q => answers[q.id] === q.correctIndex).length,
            rQs.length
        );
    } else {
        ieltsEst = estimateIeltsBand(correct, total);
    }

    const skillMap = new Map();
    activeTest.questions.forEach(q => {
        const cur = skillMap.get(q.skill) || { skill: q.skill, tab: q.skillTab, correct: 0, total: 0 };
        cur.total++;
        if (answers[q.id] === q.correctIndex) cur.correct++;
        skillMap.set(q.skill, cur);
    });
    const skillStats = [...skillMap.values()].map(s => ({
        ...s,
        pct: Math.round((s.correct / s.total) * 100)
    }));

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-300 dark:border-emerald-800 p-5 sm:p-6 space-y-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                Kết quả chẩn đoán • Đúng {correct}/{total} câu
                            </p>
                            {toeicEst ? (
                                <div className="flex items-baseline gap-2.5 flex-wrap">
                                    <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                                        {toeicEst.totalScore} <span className="text-base text-slate-400">/ 990</span>
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-xs font-black">
                                        L: {toeicEst.listeningScore} • R: {toeicEst.readingScore} • CEFR {toeicEst.cefr}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex items-baseline gap-2.5 flex-wrap">
                                    <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                                        Band {ieltsEst.band}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-xs font-black">
                                        Trình độ CEFR {ieltsEst.cefr}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onRetake}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                            <RotateCcw className="w-3.5 h-3.5" /> Thi lại
                        </button>
                        <button
                            type="button"
                            onClick={onExit}
                            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer"
                        >
                            Chọn đề khác
                        </button>
                    </div>
                </div>

                {/* Skill Diagnosis Bars */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                        Phân tích điểm mạnh / điểm yếu từng kỹ năng
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {skillStats.map(s => {
                            const isWeak = s.pct < 75;
                            return (
                                <div key={s.skill} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                                    <div className="flex items-center justify-between text-xs font-black">
                                        <span className="text-slate-800 dark:text-white">{s.skill}</span>
                                        <span className={isWeak ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                                            {s.correct}/{s.total} ({s.pct}%)
                                        </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${isWeak ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                            style={{ width: `${s.pct}%` }}
                                        />
                                    </div>
                                    {onJumpToTab && (
                                        <button
                                            type="button"
                                            onClick={() => onJumpToTab(s.tab)}
                                            className={`w-full py-1.5 rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                                                isWeak
                                                    ? 'bg-amber-500 hover:bg-amber-400 text-white'
                                                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                                            }`}
                                        >
                                            {isWeak ? 'Luyện bù kỹ năng này ngay' : 'Luyện nâng cao thêm'} <ArrowRight className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Answer Key & Audio Transcripts */}
            <div className="space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white px-1">
                    Đáp án chi tiết & Bản ghi âm thanh
                </h3>
                {activeTest.questions.map((q, idx) => {
                    const picked = answers[q.id];
                    const ok = picked === q.correctIndex;
                    return (
                        <div
                            key={q.id}
                            className={`bg-white dark:bg-slate-900 rounded-2xl border-2 p-4 space-y-2 ${
                                ok ? 'border-emerald-200 dark:border-emerald-800/70' : 'border-rose-200 dark:border-rose-800/70'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-black uppercase text-sky-600 dark:text-sky-400">
                                    Câu {idx + 1} • {q.section}
                                </span>
                                {ok ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600">
                                        <CheckCircle2 className="w-4 h-4" /> Đúng
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-xs font-black text-rose-600">
                                        <XCircle className="w-4 h-4" /> Sai
                                    </span>
                                )}
                            </div>
                            {q.audioScript && (
                                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onPlayAudio(q)}
                                        className="p-1.5 rounded-lg bg-sky-500 text-white shrink-0 cursor-pointer"
                                    >
                                        <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <span><strong>Audio Script ({q.accent}):</strong> {q.audioScript}</span>
                                </div>
                            )}
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{q.prompt}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Đáp án đúng: <strong className="text-emerald-600 dark:text-emerald-400">{q.options[q.correctIndex]}</strong>
                                {!ok && picked !== undefined && (
                                    <> • Bạn chọn: <strong className="text-rose-600 dark:text-rose-400">{q.options[picked]}</strong></>
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{q.explanation}</p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnglishMiniTestResult;
