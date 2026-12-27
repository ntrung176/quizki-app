import React, { useState, useEffect, useMemo } from 'react';
import { X, Swords, Volume2, CheckCircle2, XCircle, Trophy, Clock } from 'lucide-react';
import FuriganaText from '../ui/FuriganaText';
import { subscribeSrsDuel, pushSrsDuelProgress } from '../../services/japanLifeDuelService';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Live 5-Question Japanese SRS 1v1 Speed Duel Modal!
 * - Real-time opponent progress sync via Firestore & BroadcastChannel
 * - Smart rival simulation pace if the invited player hasn't joined yet so you NEVER get stuck waiting!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanSrsDuelModal = ({
    initialDuel,
    localUid,
    localName = 'Bạn',
    soundEnabled = true,
    onFinishDuel,
    onClose,
}) => {
    const [duel, setDuel] = useState(initialDuel);
    const [qIdx, setQIdx] = useState(0);
    const [myScore, setMyScore] = useState(0);
    const [pickedIdx, setPickedIdx] = useState(null);
    const [timeLeft, setTimeLeft] = useState(12);
    const [simOppScore, setSimOppScore] = useState(0);
    const [simOppAnswered, setSimOppAnswered] = useState(0);
    const [reportedFinish, setReportedFinish] = useState(false);

    const questions = useMemo(() => duel?.questions || [], [duel]);
    const isFinished = qIdx >= questions.length && questions.length > 0;
    const currentQ = questions[qIdx] || null;

    const opponentEntry = useMemo(() => {
        const players = Object.values(duel?.players || {});
        return players.find((p) => p.uid !== localUid) || { uid: 'rival', name: 'Đối thủ', score: 0, answered: 0 };
    }, [duel, localUid]);

    // Real-time subscription to opponent's actual answers!
    useEffect(() => {
        if (!duel?.id) return undefined;
        return subscribeSrsDuel({
            duelId: duel.id,
            initialDuel: duel,
            onDuelUpdate: (next) => setDuel(next),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [duel?.id]);

    // If opponent hasn't answered live yet, run a gentle fallback rival pace so solo/timeout duels stay exciting!
    const hasRealOpponentProgress = (opponentEntry?.answered || 0) > 0;
    useEffect(() => {
        if (hasRealOpponentProgress || isFinished || questions.length === 0) return undefined;
        const timer = setInterval(() => {
            setSimOppAnswered((a) => {
                if (a >= questions.length) return a;
                const hit = Math.random() < 0.72;
                if (hit) setSimOppScore((s) => s + 1);
                return a + 1;
            });
        }, 4200);
        return () => clearInterval(timer);
    }, [hasRealOpponentProgress, isFinished, questions.length]);

    // Auto-speak current Japanese word
    useEffect(() => {
        if (currentQ?.front && soundEnabled) {
            playGameAiVoice(currentQ.front, 'female');
        }
        return () => { stopGameAiVoice(); };
    }, [qIdx, currentQ?.front, soundEnabled]);

    // 12-second speed timer per question
    useEffect(() => {
        if (isFinished || pickedIdx !== null || !currentQ) return undefined;
        if (timeLeft <= 0) {
            handlePick({ isCorrect: false }, -1);
            return undefined;
        }
        const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeLeft, isFinished, pickedIdx, currentQ]);

    const effectiveOppScore = hasRealOpponentProgress ? opponentEntry.score : simOppScore;
    const effectiveOppAnswered = hasRealOpponentProgress ? opponentEntry.answered : simOppAnswered;

    const handlePick = (opt, idx) => {
        if (pickedIdx !== null || isFinished) return;
        setPickedIdx(idx);
        const ok = Boolean(opt?.isCorrect);
        const nextScore = ok ? myScore + 1 : myScore;
        const nextAnswered = qIdx + 1;
        setMyScore(nextScore);

        if (soundEnabled) {
            if (ok) sfxComboHit(nextScore + 2);
            else sfxFailThud();
        }

        const doneNow = nextAnswered >= questions.length;
        pushSrsDuelProgress({
            duelId: duel?.id,
            uid: localUid,
            name: localName,
            score: nextScore,
            answered: nextAnswered,
            finished: doneNow,
        });

        setTimeout(() => {
            setPickedIdx(null);
            setTimeLeft(12);
            setQIdx(nextAnswered);
            if (doneNow && !reportedFinish) {
                setReportedFinish(true);
                const won = nextScore >= effectiveOppScore;
                if (soundEnabled) {
                    if (won) sfxVictoryFanfare();
                }
                onFinishDuel?.({
                    won,
                    myScore: nextScore,
                    oppScore: effectiveOppScore,
                    total: questions.length,
                    opponentName: opponentEntry.name,
                });
            }
        }, 620);
    };

    if (!duel || questions.length === 0) return null;

    const won = myScore >= effectiveOppScore;

    return (
        <div className="fixed inset-0 z-[112] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-500 shadow-2xl overflow-hidden flex flex-col">
                {/* Header */}
                <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <Swords className="w-5 h-5 text-amber-200 shrink-0" />
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Thách Đấu SRS 1v1 • 5 Câu Tốc Độ
                            </h3>
                            <p className="text-[10px] text-amber-100 font-bold truncate">
                                {localName} vs {opponentEntry.name} {hasRealOpponentProgress ? '(LIVE Online)' : '(Đang đồng bộ...)'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Live Versus Scoreboard */}
                <div className="px-4 py-2.5 bg-slate-950 text-white grid grid-cols-2 gap-3 border-b border-slate-800">
                    <div className="p-2 rounded-xl bg-emerald-950/70 border border-emerald-500/60 flex items-center justify-between">
                        <span className="text-xs font-black truncate">⭐ {localName}</span>
                        <span className="font-mono text-sm font-black text-emerald-300">{myScore}/{questions.length}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-sky-950/70 border border-sky-500/60 flex items-center justify-between">
                        <span className="text-xs font-black truncate">⚡ {opponentEntry.name}</span>
                        <span className="font-mono text-sm font-black text-sky-300">{effectiveOppScore}/{effectiveOppAnswered || 0}</span>
                    </div>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5">
                    {!isFinished && currentQ ? (
                        <>
                            <div className="flex items-center justify-between text-xs font-black">
                                <span className="px-2.5 py-1 rounded-lg bg-sky-600 text-white">
                                    Câu {qIdx + 1}/{questions.length}
                                </span>
                                <span className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 font-mono ${
                                    timeLeft <= 4 ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-100 dark:bg-slate-800 text-amber-700 dark:text-amber-300'
                                }`}>
                                    <Clock className="w-3.5 h-3.5" /> {timeLeft}s
                                </span>
                            </div>

                            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 text-center space-y-2">
                                <div className="flex items-center justify-center gap-2">
                                    <p className="text-3xl sm:text-4xl font-japanese font-black text-slate-900 dark:text-white">
                                        <FuriganaText text={currentQ.front} knownReading={currentQ.hiragana} />
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => playGameAiVoice(currentQ.front, 'female')}
                                        className="p-1.5 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 cursor-pointer"
                                    >
                                        <Volume2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <p className="text-[11px] font-bold text-slate-400">Chọn nghĩa tiếng Việt nhanh nhất!</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {currentQ.options.map((opt, idx) => {
                                    let cls = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-900 dark:text-white';
                                    if (pickedIdx !== null) {
                                        if (opt.isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-200';
                                        else if (pickedIdx === idx) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-700 dark:text-rose-200';
                                        else cls = 'opacity-45 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800';
                                    }
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={pickedIdx !== null}
                                            onClick={() => handlePick(opt, idx)}
                                            className={`p-3 rounded-2xl border-2 border-b-4 text-left text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer transition-all ${cls}`}
                                        >
                                            <span>{opt.label}</span>
                                            {pickedIdx !== null && opt.isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                            {pickedIdx !== null && pickedIdx === idx && !opt.isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="py-5 text-center space-y-3.5 animate-fade-in">
                            <div className={`w-16 h-16 mx-auto rounded-3xl flex items-center justify-center border-2 ${
                                won
                                    ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-500'
                                    : 'bg-sky-100 dark:bg-sky-950/60 border-sky-400 text-sky-500'
                            }`}>
                                <Trophy className="w-9 h-9" />
                            </div>
                            <div>
                                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                                    {myScore > effectiveOppScore
                                        ? `🏆 Chiến thắng trước ${opponentEntry.name}!`
                                        : myScore === effectiveOppScore
                                            ? `🤝 Hòa kịch tính với ${opponentEntry.name}!`
                                            : `🔥 Trận đấu căng thẳng với ${opponentEntry.name}!`}
                                </h4>
                                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">
                                    Tỷ số: <b>{myScore} – {effectiveOppScore}</b> • {won ? '+★4 & +35 XP' : '+★2 & +15 XP'}!
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => { stopGameAiVoice(); onClose(); }}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm cursor-pointer"
                            >
                                Quay lại thế giới 3D Osaka
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JapanSrsDuelModal;
