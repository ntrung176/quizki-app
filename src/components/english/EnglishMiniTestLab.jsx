import React, { useState, useEffect, useMemo } from 'react';
import {
    Clock, Volume2, CheckCircle2, ChevronLeft, ChevronRight
} from 'lucide-react';
import {
    ENGLISH_MINI_TESTS,
    estimateToeicScore,
    estimateIeltsBand,
    isExamQuestionCorrect,
    isExamQuestionAnswered
} from '../../data/english/englishMiniTestData';
import { speakEnglishWithAccent, speakEnglishDialogue, stopEnglishDialogue } from '../../utils/audio';
import { playCompletionFanfare } from '../../utils/soundEffects';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    saveMiniTestAttempt
} from '../../services/englishProgressService';
import EnglishMiniTestResult from './EnglishMiniTestResult';
import EnglishMiniTestLobby from './EnglishMiniTestLobby';
import ToeicPart1SceneSvg from './ToeicPart1SceneSvg';

const formatClock = (sec) => {
    const s = Math.max(0, sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const EnglishMiniTestLab = ({ userId, awardXP, onJumpToTab }) => {
    const [activeTestId, setActiveTestId] = useState(null);
    const [qIndex, setQIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [secondsLeft, setSecondsLeft] = useState(600);
    const [submitted, setSubmitted] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [activeSpeaker, setActiveSpeaker] = useState(null);
    const [examFilter, setExamFilter] = useState('all'); // 'all' | 'toeic' | 'ielts'
    const [history, setHistory] = useState(() => readLocalEnglishProgress(userId).miniTestHistory || []);

    useEffect(() => {
        let active = true;
        setHistory(readLocalEnglishProgress(userId).miniTestHistory || []);
        if (userId) {
            syncEnglishProgressFromCloud(userId).then(p => {
                if (active) setHistory(p.miniTestHistory || []);
            }).catch(() => {});
        }
        return () => { active = false; };
    }, [userId]);

    const activeTest = ENGLISH_MINI_TESTS.find(t => t.id === activeTestId) || null;

    const handleSubmit = useMemo(() => {
        return (currentAnswers, testObj) => {
            if (!testObj) return;
            setSubmitted(true);
            playCompletionFanfare();

            const correct = testObj.questions.filter(q => isExamQuestionCorrect(q, currentAnswers[q.id])).length;
            const total = testObj.questions.length;

            let scoreLabel = '';
            if (testObj.examType === 'toeic') {
                const lQs = testObj.questions.filter(q => q.skill === 'Listening');
                const rQs = testObj.questions.filter(q => q.skill !== 'Listening');
                const lC = lQs.filter(q => isExamQuestionCorrect(q, currentAnswers[q.id])).length;
                const rC = rQs.filter(q => isExamQuestionCorrect(q, currentAnswers[q.id])).length;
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

            const updated = saveMiniTestAttempt(userId, entry);
            setHistory(updated.miniTestHistory || []);

            if (awardXP && correct > 0) {
                awardXP(correct * 5 + 15);
            }
        };
    }, [awardXP, userId]);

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
        stopEnglishDialogue();
        setActiveSpeaker(null);
        setIsSpeaking(false);
        setActiveTestId(test.id);
        setQIndex(0);
        setAnswers({});
        setSecondsLeft(test.durationMinutes * 60);
        setSubmitted(false);
    };

    useEffect(() => () => stopEnglishDialogue(), []);

    const handlePlayAudio = async (q) => {
        if (!q?.audioScript && (!Array.isArray(q?.dialogueTurns) || q.dialogueTurns.length === 0)) return;
        setIsSpeaking(true);
        setActiveSpeaker(null);
        try {
            if (Array.isArray(q.dialogueTurns) && q.dialogueTurns.length > 0) {
                await speakEnglishDialogue(q.dialogueTurns, {
                    rate: 0.96,
                    onTurnChange: (_, turn) => setActiveSpeaker(turn || null)
                });
            } else {
                await speakEnglishWithAccent(q.audioScript, q.accent || 'en-US', 0.96);
            }
        } finally {
            setIsSpeaking(false);
            setActiveSpeaker(null);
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
        const answeredCount = activeTest.questions.filter(item => isExamQuestionAnswered(item, answers[item.id])).length;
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
                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-extrabold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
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
                            const isAnswered = isExamQuestionAnswered(item, answers[item.id]);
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

                    {/* Audio Listening Box (Supports Single-Voice & 2-Speaker Man–Woman Dialogue!) */}
                    {(q.audioScript || (Array.isArray(q.dialogueTurns) && q.dialogueTurns.length > 0)) && (
                        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-3">
                            <div className="text-xs text-sky-900 dark:text-sky-200 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-black text-sm">
                                        {Array.isArray(q.dialogueTurns) && q.dialogueTurns.length > 0
                                            ? '🎧 Hội thoại 2 giọng Nam – Nữ (Chuẩn đề thi thật)'
                                            : `🎧 Đoạn âm thanh thi thật (${q.accent || 'en-US'})`}
                                    </p>
                                    {activeSpeaker && (
                                        <span className={`px-2 py-0.5 rounded-lg text-[11px] font-black animate-pulse ${
                                            activeSpeaker.gender === 'male'
                                                ? 'bg-sky-500 text-white'
                                                : 'bg-rose-500 text-white'
                                        }`}>
                                            {activeSpeaker.gender === 'male' ? '👨' : '👩'} {activeSpeaker.speaker} đang nói...
                                        </span>
                                    )}
                                </div>
                                <p>Bản chép lời sẽ mở khóa sau khi nộp bài để rèn phản xạ nghe thật.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {isSpeaking && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            stopEnglishDialogue();
                                            setIsSpeaking(false);
                                            setActiveSpeaker(null);
                                        }}
                                        className="px-3 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 border-b-4 border-rose-700 text-white font-black text-xs cursor-pointer"
                                    >
                                        Dừng
                                    </button>
                                )}
                                <button
                                    type="button"
                                    disabled={isSpeaking}
                                    onClick={() => handlePlayAudio(q)}
                                    className="px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                                >
                                    <Volume2 className={`w-4 h-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
                                    {isSpeaking ? 'Đang phát...' : (Array.isArray(q.dialogueTurns) ? 'Nghe hội thoại 2 giọng' : 'Nghe đoạn audio')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TOEIC Part 1 Photo Scene Illustration */}
                    {q.sceneId && <ToeicPart1SceneSvg sceneId={q.sceneId} />}

                    {/* Reading Passage / IELTS Form Note Box */}
                    {q.passage && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line max-h-72 overflow-y-auto">
                            {q.passageTitle && (
                                <p className="text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-2">
                                    {q.passageTitle}
                                </p>
                            )}
                            {q.passage}
                        </div>
                    )}

                    <p className="text-base font-black text-slate-900 dark:text-white leading-snug">
                        {q.prompt}
                    </p>

                    {q.questionType === 'fill_blank' ? (
                        <div className="space-y-2">
                            {q.wordLimit && (
                                <span className="inline-block px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider">
                                    Giới hạn đáp án: {q.wordLimit}
                                </span>
                            )}
                            <input
                                type="text"
                                value={typeof picked === 'string' ? picked : ''}
                                onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (qIndex + 1 < activeTest.questions.length) setQIndex(i => i + 1);
                                    }
                                }}
                                placeholder="Gõ chính xác từ hoặc số bạn nghe được (nhấn Enter sang câu tiếp)..."
                                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-300 dark:border-slate-700 focus:border-emerald-500 outline-none text-base font-black text-slate-900 dark:text-white"
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                            {(q.options || []).map((opt, oIdx) => {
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
                    )}

                    {/* Prev / Next Footer */}
                    <div className="flex items-center justify-between pt-2">
                        <button
                            type="button"
                            disabled={qIndex === 0}
                            onClick={() => setQIndex(i => Math.max(0, i - 1))}
                            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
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
        <EnglishMiniTestLobby
            tests={ENGLISH_MINI_TESTS}
            examFilter={examFilter}
            setExamFilter={setExamFilter}
            history={history}
            onStartTest={startTest}
        />
    );
};

export default EnglishMiniTestLab;
