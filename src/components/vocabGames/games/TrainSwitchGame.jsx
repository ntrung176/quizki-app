import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Zap, Volume2 } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxTrainSwitch, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 8: TÀU CAO TỐC SHINKANSEN (Comfortable 3-Lane Track + Speed Modes & Nitro Boost!)
 * ========================================================================== */
const SPEED_MODES = {
    slow: { label: 'Chậm', base: 0.25, step: 0.015 },
    normal: { label: 'Vừa', base: 0.42, step: 0.025 },
    fast: { label: 'Nhanh', base: 0.64, step: 0.035 },
};

export const TrainSwitchGame = ({
    cards,
    folderId,
    isEnglishMode = false,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_GATES = Math.min(10, Math.max(cards.length, 6));
    const MAX_HEARTS = 3;

    const createGateWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(3, Math.max(2, cards.length)));
        while (opts.length < 3) {
            opts.push(cards[Math.floor(Math.random() * cards.length)]);
        }
        return { target, lanes: opts.slice(0, 3) };
    }, [cards]);

    const [wave, setWave] = useState(() => createGateWave());
    const [speedMode, setSpeedMode] = useState('slow'); // Comfortable readable speed by default!
    const [trainLane, setTrainLane] = useState(1); // 0 = left, 1 = center, 2 = right
    const [gateY, setGateY] = useState(8); // 8% -> 76%
    const [boosting, setBoosting] = useState(false);
    const [gateNum, setGateNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [passedGates, setPassedGates] = useState(0);
    const [flashResult, setFlashResult] = useState(null); // 'ok' | 'err'
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const trainLaneRef = useRef(1);
    const waveRef = useRef(wave);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const gateNumRef = useRef(1);
    const boostingRef = useRef(false);
    const swipeStartRef = useRef(null);

    useEffect(() => { trainLaneRef.current = trainLane; }, [trainLane]);
    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { gateNumRef.current = gateNum; }, [gateNum]);
    useEffect(() => { boostingRef.current = boosting; }, [boosting]);

    const switchLane = useCallback((nextLane) => {
        const clamped = Math.max(0, Math.min(2, nextLane));
        if (clamped !== trainLaneRef.current && soundEnabled) sfxTrainSwitch();
        setTrainLane(clamped);
    }, [soundEnabled]);

    const triggerBoost = useCallback(() => {
        if (finished || flashResult) return;
        setBoosting(true);
        if (soundEnabled) sfxTrainSwitch();
    }, [finished, flashResult, soundEnabled]);

    // Full Keyboard Control: ←/→, A/D, 1/2/3 lanes + ↑/W/Space Nitro Boost!
    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); switchLane(trainLaneRef.current - 1); }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); switchLane(trainLaneRef.current + 1); }
            else if (e.key === '1') switchLane(0);
            else if (e.key === '2') switchLane(1);
            else if (e.key === '3') switchLane(2);
            else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'Space') {
                e.preventDefault();
                triggerBoost();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, switchLane, triggerBoost]);

    // Calm readable gate glide + instant Nitro surge when boosting
    useEffect(() => {
        if (finished || flashResult) return;
        const cfg = SPEED_MODES[speedMode] || SPEED_MODES.slow;
        const baseSpeed = cfg.base + Math.min(0.24, (gateNum - 1) * cfg.step);

        const timer = setInterval(() => {
            setGateY(prev => {
                const step = boostingRef.current ? 3.8 : baseSpeed;
                const ny = prev + step;
                if (ny >= 76) {
                    const wasBoost = boostingRef.current;
                    boostingRef.current = false;
                    setBoosting(false);
                    const chosenCard = waveRef.current.lanes[trainLaneRef.current];
                    const isCorrect = chosenCard && chosenCard.id === waveRef.current.target.id;

                    if (isCorrect) {
                        const nextCombo = comboRef.current + 1;
                        const boostBonus = wasBoost ? 30 : 0;
                        const nextScore = scoreRef.current + 140 + (nextCombo - 1) * 30 + boostBonus;
                        setScore(nextScore);
                        setCombo(nextCombo);
                        setPassedGates(p => p + 1);
                        setFlashResult('ok');
                        if (soundEnabled) {
                            sfxComboHit(nextCombo);
                            speakJapanese(chosenCard.rawCard);
                        }
                        setTimeout(() => {
                            setFlashResult(null);
                            if (gateNumRef.current >= TOTAL_GATES) {
                                setFinished(true);
                                if (soundEnabled) sfxVictoryFanfare();
                                setBestResult(saveGameBestScore(folderId, 'train_switch', nextScore, false));
                            } else {
                                setGateNum(n => n + 1);
                                setWave(createGateWave());
                                setGateY(8);
                            }
                        }, 440);
                    } else {
                        const nextHearts = heartsRef.current - 1;
                        setHearts(nextHearts);
                        setCombo(0);
                        setFlashResult('err');
                        if (soundEnabled) sfxFailThud();
                        setTimeout(() => {
                            setFlashResult(null);
                            if (nextHearts <= 0) {
                                setFinished(true);
                                setBestResult(saveGameBestScore(folderId, 'train_switch', scoreRef.current, false));
                            } else {
                                setWave(createGateWave());
                                setGateY(8);
                            }
                        }, 520);
                    }
                    return 76;
                }
                return ny;
            });
        }, 35);
        return () => clearInterval(timer);
    }, [finished, flashResult, gateNum, speedMode, TOTAL_GATES, createGateWave, folderId, soundEnabled]);

    const handleRestart = () => {
        setWave(createGateWave());
        setTrainLane(1);
        setGateY(8);
        setBoosting(false);
        setGateNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setPassedGates(0);
        setFlashResult(null);
        setFinished(false);
    };

    const laneCenters = ['16.66%', '50%', '83.33%'];

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title={isEnglishMode ? 'Tàu Điện Ngầm Express' : 'Tàu Cao Tốc Shinkansen'}
                accent="sky"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Ga ${gateNum}/${TOTAL_GATES}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Tàu Cập Bến Đúng Giờ!' : 'Trật đường ray rồi!'}
                    subtitle={isEnglishMode
                        ? `Tàu Express đã lao qua đúng ${passedGates} cổng ga từ vựng.`
                        : `Shinkansen đã lao qua đúng ${passedGates} cổng ga từ vựng.`}
                    primaryStatLabel="Điểm hành trình"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Cổng vượt qua', value: passedGates },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-200 dark:from-slate-900 dark:via-sky-950 dark:to-emerald-950">
                    {/* Top Conductor Prompt + Speed Switcher */}
                    <div className="relative z-20 pt-2.5 pb-2 px-3 flex flex-col sm:flex-row items-center justify-center gap-2">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-sky-400 rounded-2xl px-4 py-2 shadow-md flex items-center gap-3 max-w-md w-full sm:w-auto">
                            <div className="text-left min-w-0 flex-1">
                                <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-400 block">
                                    🚅 Chuyển làn vào ga mang nghĩa:
                                </span>
                                <div className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-tight truncate">
                                    {wave.target.shortMeaning}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => speakJapanese(wave.target.rawCard)}
                                className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
                                title="Nghe phát âm"
                            >
                                <Volume2 className="w-4 h-4" />
                            </button>
                        </div>

                        {/* 3-Level Speed Selector */}
                        <div className="inline-flex items-center p-1 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-sky-300 dark:border-slate-700 shadow-xs">
                            {Object.entries(SPEED_MODES).map(([key, cfg]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setSpeedMode(key)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                                        speedMode === key
                                            ? 'bg-sky-500 text-white shadow-xs'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                                    }`}
                                >
                                    {cfg.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 3-Lane Railway Stage (Tap lane OR swipe left/right/up on mobile!) */}
                    <div
                        className="relative flex-1 min-h-0 max-w-2xl w-full mx-auto overflow-hidden touch-none"
                        onTouchStart={(e) => {
                            const t = e.touches[0];
                            swipeStartRef.current = { x: t.clientX, y: t.clientY };
                        }}
                        onTouchEnd={(e) => {
                            if (!swipeStartRef.current) return;
                            const t = e.changedTouches[0];
                            const dx = t.clientX - swipeStartRef.current.x;
                            const dy = t.clientY - swipeStartRef.current.y;
                            swipeStartRef.current = null;
                            if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
                                switchLane(trainLaneRef.current + (dx > 0 ? 1 : -1));
                            } else if (dy < -32 && Math.abs(dy) > Math.abs(dx)) {
                                triggerBoost();
                            }
                        }}
                    >
                        {/* 3 Clickable Railway Lanes with [1] [2] [3] indicators */}
                        <div className="absolute inset-0 grid grid-cols-3 gap-2 sm:gap-4 px-2 sm:px-4">
                            {[0, 1, 2].map(lane => (
                                <button
                                    key={lane}
                                    type="button"
                                    onPointerDown={() => switchLane(lane)}
                                    className={`relative h-full rounded-t-3xl border-x-4 transition-colors cursor-pointer ${
                                        trainLane === lane
                                            ? 'bg-slate-700/85 dark:bg-slate-800/90 border-sky-400'
                                            : 'bg-slate-600/65 dark:bg-slate-900/70 border-slate-500/50 hover:bg-slate-700/75'
                                    }`}
                                >
                                    <span className={`absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-black font-mono ${
                                        trainLane === lane ? 'bg-sky-400 text-slate-950' : 'bg-black/30 text-white/70'
                                    }`}>
                                        Làn {lane + 1}
                                    </span>
                                    <div
                                        className="pointer-events-none absolute inset-x-3 inset-y-0 opacity-30"
                                        style={{
                                            backgroundImage: 'repeating-linear-gradient(180deg, #fff 0px, #fff 5px, transparent 5px, transparent 26px)',
                                        }}
                                    />
                                </button>
                            ))}
                        </div>

                        {/* Moving Station Gates */}
                        <div
                            className="pointer-events-none absolute inset-x-0 z-20 grid grid-cols-3 gap-2 sm:gap-4 px-2 sm:px-4"
                            style={{ top: `${gateY}%` }}
                        >
                            {wave.lanes.map((card, idx) => (
                                <div
                                    key={`${card.id}_${idx}`}
                                    className={`mx-auto w-full max-w-[175px] py-2.5 sm:py-3 px-2 rounded-2xl border-3 text-center shadow-lg transition-all ${
                                        flashResult && idx === trainLane
                                            ? flashResult === 'ok'
                                                ? 'bg-emerald-500 border-emerald-200 text-white scale-110'
                                                : 'bg-rose-500 border-rose-200 text-white animate-shake'
                                            : 'bg-white dark:bg-slate-800 border-sky-400 text-slate-900 dark:text-white'
                                    }`}
                                >
                                    <span className="font-japanese font-black text-sm sm:text-lg line-clamp-2 leading-tight">
                                        {card.term}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Sleek Shinkansen Train at Bottom */}
                        <div
                            className="pointer-events-none absolute bottom-5 -translate-x-1/2 z-30 transition-all duration-200 ease-out"
                            style={{ left: laneCenters[trainLane] }}
                        >
                            <div className={`w-16 sm:w-20 h-24 sm:h-28 rounded-t-[28px] rounded-b-xl bg-white border-3 border-sky-500 shadow-2xl flex flex-col items-center justify-between py-2.5 transition-transform ${
                                boosting ? 'scale-105 -translate-y-2 ring-4 ring-amber-400' : ''
                            } ${
                                flashResult === 'ok' ? 'ring-4 ring-emerald-400' : flashResult === 'err' ? 'ring-4 ring-rose-500' : ''
                            }`}>
                                <div className="w-10 h-5 rounded-t-xl bg-sky-600" />
                                <div className="w-full h-2 bg-sky-500" />
                                <span className="text-[10px] font-black text-sky-700 font-mono">N700S</span>
                            </div>
                        </div>
                    </div>

                    {/* Controls Bar: Left / Nitro Boost / Right */}
                    <div className="bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 py-2 px-2.5 flex items-center justify-center gap-2 sm:gap-3 z-30 shrink-0">
                        <button
                            type="button"
                            onPointerDown={() => switchLane(trainLane - 1)}
                            className="flex-1 sm:flex-none px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" /> Trái
                        </button>
                        <button
                            type="button"
                            onPointerDown={triggerBoost}
                            className="flex-1 sm:flex-none px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer shadow-xs whitespace-nowrap"
                            title="Nhấn Space hoặc ↑ để lao qua ga ngay (+30đ)"
                        >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span className="sm:hidden">Tăng tốc</span>
                            <span className="hidden sm:inline">Vào ga ngay (Space)</span>
                        </button>
                        <button
                            type="button"
                            onPointerDown={() => switchLane(trainLane + 1)}
                            className="flex-1 sm:flex-none px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 active:translate-y-0.5 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                            Phải <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
