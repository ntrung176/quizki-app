import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { sfxTrainSwitch, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

export const KanjiRunnerGame = ({
    kanjiItems,
    fallbackPool,
    lessonKey,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_GATES = Math.min(10, Math.max(kanjiItems.length, 6));
    const MAX_HEARTS = 3;

    const createGate = useCallback(() => {
        const target = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 3);
        while (opts.length < 3) opts.push(target);
        return { target, lanes: opts.slice(0, 3) };
    }, [kanjiItems, fallbackPool]);

    const [wave, setWave] = useState(() => createGate());
    const [lane, setLane] = useState(1);
    const [gateY, setGateY] = useState(6);
    const [boosting, setBoosting] = useState(false);
    const [gateNum, setGateNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [passed, setPassed] = useState(0);
    const [flash, setFlash] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const laneRef = useRef(1);
    const waveRef = useRef(wave);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const gateNumRef = useRef(1);
    const boostingRef = useRef(false);
    const swipeRef = useRef(null);

    useEffect(() => { laneRef.current = lane; }, [lane]);
    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { gateNumRef.current = gateNum; }, [gateNum]);
    useEffect(() => { boostingRef.current = boosting; }, [boosting]);

    const moveLane = useCallback((nextLane) => {
        const clamped = Math.max(0, Math.min(2, nextLane));
        if (clamped !== laneRef.current && soundEnabled) sfxTrainSwitch();
        setLane(clamped);
    }, [soundEnabled]);

    const triggerDash = useCallback(() => {
        if (finished || flash) return;
        setBoosting(true);
        if (soundEnabled) sfxTrainSwitch();
    }, [finished, flash, soundEnabled]);

    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(laneRef.current - 1);
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(laneRef.current + 1);
            else if (e.key === '1') moveLane(0);
            else if (e.key === '2') moveLane(1);
            else if (e.key === '3') moveLane(2);
            else if (e.key === 'ArrowUp' || e.code === 'Space') { e.preventDefault(); triggerDash(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, moveLane, triggerDash]);

    useEffect(() => {
        if (finished || flash) return;
        const baseSpeed = 0.34 + Math.min(0.24, (gateNum - 1) * 0.025);
        const timer = setInterval(() => {
            setGateY(prev => {
                const step = boostingRef.current ? 3.8 : baseSpeed;
                const ny = prev + step;
                if (ny >= 74) {
                    const wasBoost = boostingRef.current;
                    boostingRef.current = false;
                    setBoosting(false);
                    const chosen = waveRef.current.lanes[laneRef.current];
                    const ok = chosen?.character === waveRef.current.target.character;

                    if (ok) {
                        const nextCombo = comboRef.current + 1;
                        const nextScore = scoreRef.current + 135 + (nextCombo - 1) * 30 + (wasBoost ? 25 : 0);
                        setScore(nextScore);
                        setCombo(nextCombo);
                        setPassed(p => p + 1);
                        setFlash('ok');
                        if (soundEnabled) sfxComboHit(nextCombo);
                        setTimeout(() => {
                            setFlash(null);
                            if (gateNumRef.current >= TOTAL_GATES) {
                                setFinished(true);
                                if (soundEnabled) sfxVictoryFanfare();
                                setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_runner', nextScore, false));
                            } else {
                                setGateNum(n => n + 1);
                                setWave(createGate());
                                setGateY(6);
                            }
                        }, 360);
                    } else {
                        const nextH = heartsRef.current - 1;
                        setHearts(nextH);
                        setCombo(0);
                        setFlash('err');
                        if (soundEnabled) sfxFailThud();
                        setTimeout(() => {
                            setFlash(null);
                            if (nextH <= 0) {
                                setFinished(true);
                                setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_runner', scoreRef.current, false));
                            } else {
                                setWave(createGate());
                                setGateY(6);
                            }
                        }, 420);
                    }
                    return 74;
                }
                return ny;
            });
        }, 32);
        return () => clearInterval(timer);
    }, [finished, flash, gateNum, TOTAL_GATES, createGate, lessonKey, soundEnabled]);

    const handleRestart = () => {
        setWave(createGate());
        setLane(1);
        setGateY(6);
        setBoosting(false);
        setGateNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setPassed(0);
        setFlash(null);
        setFinished(false);
    };

    const laneCenters = ['16.66%', '50%', '83.33%'];

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Ninja Chạy Kanji"
                accent="emerald"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Cổng ${gateNum}/${TOTAL_GATES}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Ninja Tốc Độ!' : 'Va cổng Torii rồi!'}
                    subtitle={`Ninja đã băng qua chuẩn xác ${passed}/${TOTAL_GATES} cổng Hán tự.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Cổng vượt qua', value: passed },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden select-none bg-gradient-to-b from-emerald-200 via-teal-100 to-emerald-300 dark:from-slate-950 dark:via-emerald-950 dark:to-slate-900">
                    <div className="p-2.5 flex justify-center shrink-0 z-20">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-emerald-400 rounded-2xl px-4 py-2 shadow-md text-center max-w-md w-full">
                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                                🥷 Chạy qua cổng chữ:
                            </span>
                            <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                                {wave.target.clueTitle}
                                {wave.target.clueSub && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 ml-1.5">
                                        ({wave.target.clueSub})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div
                        className="relative flex-1 min-h-0 max-w-xl w-full mx-auto overflow-hidden touch-none"
                        onTouchStart={(e) => {
                            const t = e.touches[0];
                            swipeRef.current = { x: t.clientX, y: t.clientY };
                        }}
                        onTouchEnd={(e) => {
                            if (!swipeRef.current) return;
                            const t = e.changedTouches[0];
                            const dx = t.clientX - swipeRef.current.x;
                            const dy = t.clientY - swipeRef.current.y;
                            swipeRef.current = null;
                            if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
                                moveLane(laneRef.current + (dx > 0 ? 1 : -1));
                            } else if (dy < -30 && Math.abs(dy) > Math.abs(dx)) {
                                triggerDash();
                            }
                        }}
                    >
                        <div className="absolute inset-0 grid grid-cols-3 gap-2 px-2">
                            {[0, 1, 2].map(l => (
                                <button
                                    key={l}
                                    type="button"
                                    onPointerDown={() => moveLane(l)}
                                    className={`relative h-full rounded-t-3xl border-x-4 transition-colors cursor-pointer ${
                                        lane === l
                                            ? 'bg-slate-700/85 border-emerald-400'
                                            : 'bg-slate-600/60 border-slate-500/40'
                                    }`}
                                />
                            ))}
                        </div>

                        <div
                            className="pointer-events-none absolute inset-x-0 z-20 grid grid-cols-3 gap-2 px-2"
                            style={{ top: `${gateY}%` }}
                        >
                            {wave.lanes.map((item, idx) => (
                                <div
                                    key={`${item.character}_${idx}`}
                                    className={`mx-auto w-full max-w-[140px] py-2.5 px-2 rounded-2xl border-t-4 border-2 text-center shadow-lg transition-all ${
                                        flash && idx === lane
                                            ? (flash === 'ok' ? 'bg-emerald-500 border-emerald-200 text-white scale-110' : 'bg-rose-500 border-rose-200 text-white')
                                            : 'bg-white dark:bg-slate-800 border-rose-500 text-slate-900 dark:text-white'
                                    }`}
                                >
                                    <span className="font-japanese font-black text-3xl sm:text-4xl leading-none">
                                        {item.character}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div
                            className="pointer-events-none absolute bottom-5 -translate-x-1/2 z-30 transition-all duration-150 ease-out"
                            style={{ left: laneCenters[lane] }}
                        >
                            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-900 border-3 border-emerald-400 shadow-xl flex items-center justify-center text-3xl ${
                                boosting ? 'scale-110 -translate-y-1.5 ring-4 ring-amber-400' : ''
                            }`}>
                                🥷
                            </div>
                        </div>
                    </div>

                    <div className="bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 py-2 px-2.5 flex items-center justify-center gap-2 z-30 shrink-0">
                        <button
                            type="button"
                            onPointerDown={() => moveLane(lane - 1)}
                            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" /> Trái
                        </button>
                        <button
                            type="button"
                            onPointerDown={triggerDash}
                            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                            <Zap className="w-3.5 h-3.5" /> Lướt nhanh
                        </button>
                        <button
                            type="button"
                            onPointerDown={() => moveLane(lane + 1)}
                            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                            Phải <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
