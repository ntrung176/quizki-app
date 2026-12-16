import React, { useState, useEffect, useMemo } from 'react';
import {
    Clock, Volume2, CheckCircle2, AlertTriangle,
    ChevronLeft, ChevronRight, History, Award
} from 'lucide-react';
import {
    ENGLISH_MINI_TESTS,
    estimateToeicScore,
    estimateIeltsBand
} from '../../data/english/englishMiniTestData';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playCompletionFanfare } from '../../utils/soundEffects';
import EnglishMiniTestResult from './EnglishMiniTestResult';

const HISTORY_KEY = 'quizki_english_minitest_history_v1';

const formatClock = (sec) => {
    const s = Math.max(0, sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const EnglishMiniTestLab = ({ awardXP, onJumpToTab }) => {
    const [activeTestId, setActiveTestId] = useState(null);
    const [qIndex, setQIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [secondsLeft, setSecondsLeft] = useState(600);
    const [submitted, setSubmitted] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [history, setHistory] = useState(() => {
        try {
            const raw = localStorage.getItem(HISTORY_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    const activeTest = ENGLISH_MINI_TESTS.find(t => t.id === activeTestId) || null;

    const handleSubmit = useMemo(() => {
        return (currentAnswers, testObj) => {
            if (!testObj) return;
            setSubmitted(true);
            playCompletionFanfare();

            const correct = testObj.questions.filter(q => currentAnswers[q.id] === q.correctIndex).length;
            const total = testObj.questions.length;

            let scoreLabel = '';
            if (testObj.examType === 'toeic') {
                const lQs = testObj.questions.filter(q => q.skill === 'Listening');
                const rQs = testObj.questions.filter(q => q.skill !== 'Listening');
                const lC = lQs.filter(q => currentAnswers[q.id] === q.correctIndex).length;
                const rC = rQs.filter(q => currentAnswers[q.id] === q.correctIndex).length;
                const est = estimateToeicScore(lC, lQs.length, rC, rQs.length);
                scoreLabel = `${est.totalScore}/990 (${est.cefr})`;
            } else {
                const est = estimateIeltsBand(correct, total);
                scoreLabel = `Band ${est.band} (${est.cefr})`;
            }

            const entry = {
                id: Date.now(),
                testId: testObj.id,
                examType: testObj.examType,
                scoreLabel,
                correct,
                total,
                date: new Date().toLocaleDateString('vi-VN')
            };

            setHistory(prev => {
                const next = [entry, ...prev].slice(0, 8);
                try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch (_) {}
                return next;
            });

            if (awardXP && correct > 0) {
                awardXP(correct * 5 + 15);
            }
        };
    }, [awardXP]);

    // Countdown Timer
    useEffect(() => {
        if (!activeTest || submitted) return;
        const timer = setInterval(() => {
            setSecondsLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(answers, activeTest);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [activeTest, submitted, answers, handleSubmit]);

    const startTest = (test) => {
        setActiveTestId(test.id);
        setQIndex(0);
        setAnswers({});
        setSecondsLeft(test.durationMinutes * 60);
        setSubmitted(false);
    };

    const handlePlayAudio = async (q) => {
        if (!q?.audioScript) return;
        setIsSpeaking(true);
        try {
            await speakEnglishWithAccent(q.audioScript, q.accent || 'en-US', 0.96);
        } finally {
            setIsSpeaking(false);
        }
    };

    // RESULT & DIAGNOSTIC SCREEN
    if (activeTest && submitted) {
        return (
            <EnglishMiniTestResult
                activeTest={activeTest}
                answers={answers}
                onRetake={() => startTest(activeTest)}
                onExit={() => setActiveTestId(null)}
                onJumpToTab={onJumpToTab}
                onPlayAudio={handlePlayAudio}
            />
        );
    }

    // ACTIVE TIMED EXAM VIEW
    if (activeTest) {
        const q = activeTest.questions[qIndex];
        const answeredCount = activeTest.questions.filter(item => answers[item.id] !== undefined).length;
        const picked = answers[q.id];

        return (
            <div className="space-y-4 animate-fade-in">
                {/* Top Timer & Question Map */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveTestId(null)}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-extrabold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" /> Thoát
                            </button>
                            <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                {activeTest.title}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-xl font-mono text-xs font-black inline-flex items-center gap-1.5 ${
                                secondsLeft <= 60
                                    ? 'bg-rose-100 text-rose-700 animate-pulse'
                                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}>
                                <Clock className="w-3.5 h-3.5" /> {formatClock(secondsLeft)}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleSubmit(answers, activeTest)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer"
                            >
                                Nộp bài ({answeredCount}/{activeTest.questions.length})
                            </button>
                        </div>
                    </div>

                    {/* Question Number Pills */}
                    <div className="flex flex-wrap gap-1.5">
                        {activeTest.questions.map((item, idx) => {
                            const isAnswered = answers[item.id] !== undefined;
                            const isCurrent = idx === qIndex;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setQIndex(idx)}
                                    className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                        isCurrent
                                            ? 'bg-sky-500 text-white border-b-2 border-sky-700 scale-105'
                                            : isAnswered
                                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                    }`}
                                >
                                    {idx + 1}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Active Question Card */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-black">
                            Câu {qIndex + 1}/{activeTest.questions.length} • {q.section}
                        </span>
                        <span className="text-xs font-bold text-slate-400">{q.skill}</span>
                    </div>

                    {/* Audio Listening Box */}
                    {q.audioScript && (
                        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-3">
                            <div className="text-xs text-sky-900 dark:text-sky-200">
                                <p className="font-black text-sm">🎧 Đoạn âm thanh thi thật ({q.accent})</p>
                                <p className="mt-0.5">Bản chép lời sẽ mở khóa sau khi nộp bài để rèn phản xạ nghe thật.</p>
                            </div>
                            <button
                                type="button"
                                disabled={isSpeaking}
                                onClick={() => handlePlayAudio(q)}
                                className="px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                            >
                                <Volume2 className={`w-4 h-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
                                {isSpeaking ? 'Đang phát...' : 'Nghe đoạn audio'}
                            </button>
                        </div>
                    )}

                    {/* Reading Passage Box */}
                    {q.passage && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                            {q.passage}
                        </div>
                    )}

                    <p className="text-base font-black text-slate-900 dark:text-white leading-snug">
                        {q.prompt}
                    </p>

                    <div className="grid grid-cols-1 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                            const isPicked = picked === oIdx;
                            return (
                                <button
                                    key={oIdx}
                                    type="button"
                                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: oIdx }))}
                                    className={`p-3.5 rounded-2xl border-2 text-left text-sm font-bold transition-all cursor-pointer ${
                                        isPicked
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-sky-400'
                                    }`}
                                >
                                    ({String.fromCharCode(65 + oIdx)}) {opt}
                                </button>
                            );
                        })}
                    </div>

                    {/* Prev / Next Footer */}
                    <div className="flex items-center justify-between pt-2">
                        <button
                            type="button"
                            disabled={qIndex === 0}
                            onClick={() => setQIndex(i => Math.max(0, i - 1))}
                            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" /> Câu trước
                        </button>
                        {qIndex + 1 < activeTest.questions.length ? (
                            <button
                                type="button"
                                onClick={() => setQIndex(i => i + 1)}
                                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                Câu sau <ChevronRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => handleSubmit(answers, activeTest)}
                                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Nộp bài & Chấm điểm
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // LOBBY VIEW
    return (
        <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ENGLISH_MINI_TESTS.map(test => (
                    <div
                        key={test.id}
                        className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-xs"
                    >
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${
                                    test.examType === 'toeic'
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                        : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                }`}>
                                    {test.badge}
                                </span>
                                <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" /> {test.durationMinutes} phút
                                </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                {test.title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {test.subtitle}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => startTest(test)}
                            className={`w-full py-3 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
                                test.examType === 'toeic'
                                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700'
                                    : 'bg-sky-500 hover:bg-sky-400 border-sky-700'
                            }`}
                        >
                            <Award className="w-4 h-4" /> Bắt đầu thi thử ngay
                        </button>
                    </div>
                ))}
            </div>

            {/* Saved Diagnostic History */}
            {history.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <History className="w-4 h-4 text-emerald-500" /> Lịch sử thi thử gần đây
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {history.map(item => (
                            <div key={item.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-0.5">
                                <div className="flex items-center justify-between text-[10px] font-black uppercase">
                                    <span className={item.examType === 'toeic' ? 'text-emerald-600' : 'text-sky-600'}>
                                        {item.examType}
                                    </span>
                                    <span className="text-slate-400">{item.date}</span>
                                </div>
                                <p className="text-sm font-black text-slate-900 dark:text-white">{item.scoreLabel}</p>
                                <p className="text-[11px] font-bold text-slate-500">Đúng {item.correct}/{item.total} câu</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>Mẹo: Bật loa hoặc đeo tai nghe trước khi bắt đầu để làm phần Listening 4 giọng Anh – Mỹ – Úc – Canada chuẩn nhất.</span>
            </div>
        </div>
    );
};

export default EnglishMiniTestLab;
