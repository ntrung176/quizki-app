import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxGoldClink, sfxArrowTwang, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 1: ĐÀO VÀNG TỪ VỰNG (Classic Gold Miner — Real Pendulum Claw!)
 * ========================================================================== */
const NUGGET_SLOTS = [
    { x: 18, y: 66 },
    { x: 40, y: 78 },
    { x: 64, y: 74 },
    { x: 83, y: 62 },
];

export const GoldMinerGame = ({ cards, folderId, soundEnabled, onToggleSound, bgmEnabled, onToggleBgm, onSwitchGame, onClose }) => {
    const TOTAL_ROUNDS = Math.min(10, Math.max(cards.length, 6));
    const MAX_HEARTS = 3;

    const createWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length)));
        const nuggets = opts.map((card, i) => ({
            uid: `${card.id}_${i}`,
            card,
            x: NUGGET_SLOTS[i % NUGGET_SLOTS.length].x + (Math.random() * 6 - 3),
            y: NUGGET_SLOTS[i % NUGGET_SLOTS.length].y + (Math.random() * 6 - 3),
            grabbed: false,
            isGold: i % 2 === 0,
        }));
        return { target, nuggets };
    }, [cards]);

    const [wave, setWave] = useState(() => createWave());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [goldCollected, setGoldCollected] = useState(0);
    const [bannerMsg, setBannerMsg] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    // Real pendulum hook physics state rendered at 60fps
    const [clawState, setClawState] = useState({
        angle: 0, // degrees from vertical (-66 to +66)
        length: 11, // % of stage height
        phase: 'swing', // 'swing' | 'extend' | 'retract'
        caught: null,
    });

    const clawRef = useRef({ angle: 0, dir: 1, length: 11, phase: 'swing', caught: null });
    const waveRef = useRef(wave);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const roundRef = useRef(1);

    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { roundRef.current = roundNum; }, [roundNum]);

    const finishGame = useCallback((finalScore) => {
        setFinished(true);
        if (soundEnabled) sfxVictoryFanfare();
        setBestResult(saveGameBestScore(folderId, 'gold_miner', finalScore, false));
    }, [folderId, soundEnabled]);

    const launchClaw = useCallback(() => {
        if (finished || clawRef.current.phase !== 'swing') return;
        clawRef.current.phase = 'extend';
        if (soundEnabled) sfxArrowTwang();
    }, [finished, soundEnabled]);

    // Keyboard Space / ↓ / Enter to launch claw + R to replay audio
    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') {
                e.preventDefault();
                launchClaw();
            } else if (e.key === 'r' || e.key === 'R') {
                speakJapanese(waveRef.current.target.rawCard);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, launchClaw]);

    // 60fps animation loop for swinging, extending & retracting the claw
    useEffect(() => {
        if (finished) return;
        let rafId = null;
        let lastTs = performance.now();

        const step = (ts) => {
            const dt = Math.min(40, ts - lastTs) / 16.67;
            lastTs = ts;
            const c = clawRef.current;

            if (c.phase === 'swing') {
                c.angle += c.dir * 1.45 * dt;
                if (c.angle >= 65) { c.angle = 65; c.dir = -1; }
                if (c.angle <= -65) { c.angle = -65; c.dir = 1; }
                c.length = 11;
            } else if (c.phase === 'extend') {
                c.length += 2.4 * dt;
                const rad = (c.angle * Math.PI) / 180;
                const tipX = 50 + Math.sin(rad) * c.length * 0.92;
                const tipY = 18 + Math.cos(rad) * c.length;

                // Check collision with nuggets (generous hit radius for mobile portrait play)
                const hit = waveRef.current.nuggets.find(n => {
                    if (n.grabbed) return false;
                    const dx = tipX - n.x;
                    const dy = tipY - n.y;
                    return Math.hypot(dx, dy) < 13.5;
                });

                if (hit) {
                    c.caught = hit;
                    c.phase = 'retract';
                    setWave(prev => ({
                        ...prev,
                        nuggets: prev.nuggets.map(n => n.uid === hit.uid ? { ...n, grabbed: true } : n),
                    }));
                } else if (tipX < 4 || tipX > 96 || tipY > 93 || c.length > 86) {
                    c.phase = 'retract';
                }
            } else if (c.phase === 'retract') {
                const retractSpeed = c.caught ? 1.8 : 2.9;
                c.length -= retractSpeed * dt;
                if (c.length <= 11) {
                    c.length = 11;
                    const caughtItem = c.caught;
                    c.caught = null;
                    c.phase = 'swing';

                    if (caughtItem) {
                        const isCorrect = caughtItem.card.id === waveRef.current.target.id;
                        if (isCorrect) {
                            const nextCombo = comboRef.current + 1;
                            const nextScore = scoreRef.current + 150 + (nextCombo - 1) * 35;
                            setScore(nextScore);
                            setCombo(nextCombo);
                            setGoldCollected(g => g + 1);
                            setBannerMsg({ type: 'ok', text: `✨ Trúng vàng! ${caughtItem.card.term} (+${150 + (nextCombo - 1) * 35})` });
                            if (soundEnabled) {
                                sfxGoldClink();
                                speakJapanese(caughtItem.card.rawCard);
                            }
                            if (roundRef.current >= TOTAL_ROUNDS) {
                                setTimeout(() => finishGame(nextScore), 500);
                            } else {
                                setRoundNum(r => r + 1);
                                setTimeout(() => {
                                    setBannerMsg(null);
                                    setWave(createWave());
                                }, 420);
                            }
                        } else {
                            const nextHearts = heartsRef.current - 1;
                            setHearts(nextHearts);
                            setCombo(0);
                            setBannerMsg({ type: 'err', text: `Nhầm cục đá! (${caughtItem.card.term} = ${caughtItem.card.shortMeaning})` });
                            if (soundEnabled) sfxFailThud();
                            if (nextHearts <= 0) {
                                setTimeout(() => finishGame(scoreRef.current), 600);
                            } else {
                                setTimeout(() => setBannerMsg(null), 1100);
                            }
                        }
                    }
                }
            }

            setClawState({
                angle: c.angle,
                length: c.length,
                phase: c.phase,
                caught: c.caught,
            });
            rafId = requestAnimationFrame(step);
        };

        rafId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(rafId);
    }, [finished, createWave, finishGame, soundEnabled, TOTAL_ROUNDS]);

    const handleRestart = () => {
        clawRef.current = { angle: 0, dir: 1, length: 11, phase: 'swing', caught: null };
        setWave(createWave());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setGoldCollected(0);
        setBannerMsg(null);
        setFinished(false);
    };

    const rad = (clawState.angle * Math.PI) / 180;
    const tipX = 50 + Math.sin(rad) * clawState.length * 0.92;
    const tipY = 18 + Math.cos(rad) * clawState.length;

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Đào Vàng Từ Vựng"
                accent="amber"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Màn ${roundNum}/${TOTAL_ROUNDS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Vua Đào Vàng!' : 'Hết lượt tim!'}
                    subtitle={`Bạn đã gắp trúng ${goldCollected} khối vàng từ vựng quý giá.`}
                    primaryStatLabel="Tổng vàng tích lũy"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Khối vàng gắp', value: goldCollected },
                        { label: 'Màn hoàn thành', value: `${roundNum}/${TOTAL_ROUNDS}` },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div
                    onPointerDown={launchClaw}
                    className="relative flex-1 min-h-0 w-full overflow-hidden select-none touch-none cursor-pointer flex flex-col"
                >
                    {/* Upper Sunny Sky & Target Signboard */}
                    <div className="relative h-[22%] min-h-[110px] bg-gradient-to-b from-sky-200 via-amber-100 to-amber-200 dark:from-slate-800 dark:to-amber-950/60 flex flex-col items-center justify-start pt-2.5 px-3 border-b-4 border-amber-700/80">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400 rounded-2xl px-4 sm:px-6 py-2 shadow-md text-center max-w-md z-20">
                            <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 block">
                                ⛏️ Thả móc gắp từ có nghĩa:
                            </span>
                            <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                                {wave.target.shortMeaning}
                            </div>
                        </div>

                        {/* Miner Cart perched right on the ground line */}
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
                            <div className="w-14 h-9 rounded-t-2xl bg-sky-600 border-2 border-sky-300 flex items-center justify-center shadow-md">
                                <span className="text-lg">👷</span>
                            </div>
                        </div>
                    </div>

                    {/* Underground Golden Mine Strata */}
                    <div className="relative flex-1 bg-gradient-to-b from-amber-800 via-amber-900 to-stone-900 overflow-hidden">
                        {/* Subtle Rock Strata Stripes */}
                        <div className="pointer-events-none absolute inset-0 opacity-20" style={{
                            backgroundImage: 'repeating-linear-gradient(175deg, transparent 0px, transparent 36px, rgba(0,0,0,0.35) 36px, rgba(0,0,0,0.35) 39px)',
                        }} />

                        {/* Feedback Banner */}
                        {bannerMsg && (
                            <div className={`absolute top-3 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full text-xs font-black shadow-lg animate-fade-in whitespace-nowrap ${
                                bannerMsg.type === 'ok'
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-rose-500 text-white'
                            }`}>
                                {bannerMsg.text}
                            </div>
                        )}

                        {/* SVG Swinging Rope & Claw Hook */}
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-20">
                            <line
                                x1="50"
                                y1="0"
                                x2={tipX}
                                y2={Math.max(4, tipY - 18)}
                                stroke="#F8FAFC"
                                strokeWidth="0.7"
                                strokeLinecap="round"
                            />
                        </svg>

                        {/* Claw Tip + Caught Nugget */}
                        <div
                            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
                            style={{ left: `${tipX}%`, top: `${Math.max(4, tipY - 18)}%` }}
                        >
                            <div
                                className="w-7 h-7 rounded-full bg-slate-200 border-2 border-slate-600 flex items-center justify-center shadow-md text-xs"
                                style={{ transform: `rotate(${-clawState.angle}deg)` }}
                            >
                                ⚓
                            </div>
                            {clawState.caught && (
                                <div className="mt-1 px-3 py-1.5 rounded-2xl bg-amber-400 border-2 border-amber-200 text-amber-950 font-japanese font-black text-sm shadow-lg whitespace-nowrap">
                                    {clawState.caught.card.term}
                                </div>
                            )}
                        </div>

                        {/* Embedded Gold Nuggets & Emerald Gems */}
                        {wave.nuggets.filter(n => !n.grabbed).map(n => (
                            <div
                                key={n.uid}
                                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 max-w-[38vw] sm:max-w-none"
                                style={{ left: `${n.x}%`, top: `${Math.max(18, n.y - 16)}%` }}
                            >
                                <div className={`px-2.5 sm:px-5 py-2 sm:py-3 rounded-2xl sm:rounded-3xl border-3 shadow-xl flex items-center gap-1 sm:gap-1.5 ${
                                    n.isGold
                                        ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 border-amber-100 text-amber-950'
                                        : 'bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-500 border-emerald-100 text-emerald-950'
                                }`}>
                                    <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 opacity-80" />
                                    <span className="font-japanese font-black text-xs sm:text-xl truncate">
                                        {n.card.term}
                                    </span>
                                </div>
                            </div>
                        ))}

                        {/* Bottom Tap Button (Mobile) / Hint (Desktop) */}
                        <div className="absolute bottom-3 inset-x-3 flex justify-center z-30">
                            <button
                                type="button"
                                onPointerDown={(e) => { e.stopPropagation(); launchClaw(); }}
                                className="sm:hidden w-full max-w-xs py-3 rounded-2xl bg-amber-500 active:bg-amber-400 border-b-4 border-amber-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs uppercase tracking-wider shadow-lg"
                            >
                                ⚓ CHẠM ĐỂ THẢ MÓC GẮP VÀNG
                            </button>
                            <span className="hidden sm:inline-block pointer-events-none px-3.5 py-1 rounded-full bg-black/35 text-amber-100 text-xs font-bold backdrop-blur-xs">
                                Chạm bất kỳ đâu hoặc nhấn Space / ↓ / Enter để thả móc (Phím R nghe lại)
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
