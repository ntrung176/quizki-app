import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Pause, Play, Volume2 } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxSnakeEat, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 4: RẮN SĂN TỪ (Simplified Friendly Snake — Manual WASD/Arrows OR Click/1-3 Auto-Guide!)
 * ========================================================================== */
const GRID_COLS = 9;
const GRID_ROWS = 7;

const pickSpacedApples = (opts, occupiedList) => {
    const occupied = new Set(occupiedList.map(p => `${p.x},${p.y}`));
    const head = occupiedList[0] || { x: 4, y: 3 };
    const placed = [];

    // Spread apples cleanly across distinct zones with minimum Manhattan spacing >= 3
    return opts.map((card, i) => {
        let best = { x: 1 + (i * 3) % (GRID_COLS - 2), y: i % 2 === 0 ? 1 : GRID_ROWS - 2 };
        for (let tries = 0; tries < 90; tries++) {
            const cx = 1 + Math.floor(Math.random() * (GRID_COLS - 2));
            const cy = 1 + Math.floor(Math.random() * (GRID_ROWS - 2));
            if (occupied.has(`${cx},${cy}`)) continue;
            const headDist = Math.abs(cx - head.x) + Math.abs(cy - head.y);
            if (headDist < 2) continue;
            const tooClose = placed.some(p => Math.abs(p.x - cx) + Math.abs(p.y - cy) < 3);
            if (tooClose && tries < 60) continue;
            best = { x: cx, y: cy };
            break;
        }
        occupied.add(`${best.x},${best.y}`);
        placed.push(best);
        return { uid: `${card.id}_${i}`, idx: i, card, x: best.x, y: best.y };
    });
};

const computeSafeStepToward = (head, target, curDir, avoidApples) => {
    const candidates = [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
    ].filter(d => !(d.x + curDir.x === 0 && d.y + curDir.y === 0));

    let bestDir = candidates[0] || curDir;
    let bestScore = Infinity;

    for (const d of candidates) {
        const nx = (head.x + d.x + GRID_COLS) % GRID_COLS;
        const ny = (head.y + d.y + GRID_ROWS) % GRID_ROWS;
        const hitsWrong = avoidApples.some(a => a.x === nx && a.y === ny);
        const dx = Math.min(Math.abs(target.x - nx), GRID_COLS - Math.abs(target.x - nx));
        const dy = Math.min(Math.abs(target.y - ny), GRID_ROWS - Math.abs(target.y - ny));
        const score = dx + dy + (hitsWrong ? 100 : 0);
        if (score < bestScore) {
            bestScore = score;
            bestDir = d;
        }
    }
    return bestDir;
};

export const VocabSnakeGame = ({
    cards,
    folderId,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_APPLES = Math.min(10, Math.max(cards.length, 6));
    const MAX_HEARTS = 3;

    const createAppleWave = useCallback((occupiedList) => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(3, Math.max(2, cards.length)));
        return { target, apples: pickSpacedApples(opts, occupiedList) };
    }, [cards]);

    const initialSnake = [{ x: 4, y: 3 }, { x: 3, y: 3 }, { x: 2, y: 3 }];
    const [snake, setSnake] = useState(initialSnake);
    const [dir, setDir] = useState({ x: 1, y: 0 });
    const [wave, setWave] = useState(() => createAppleWave(initialSnake));
    const [lockedAppleUid, setLockedAppleUid] = useState(null);
    const [isPaused, setIsPaused] = useState(false);
    const [eatenCount, setEatenCount] = useState(0);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const dirRef = useRef({ x: 1, y: 0 });
    const pendingDirRef = useRef({ x: 1, y: 0 });
    const snakeRef = useRef(initialSnake);
    const waveRef = useRef(wave);
    const autoTargetRef = useRef(null);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const eatenRef = useRef(0);
    const touchStartRef = useRef(null);

    useEffect(() => { snakeRef.current = snake; }, [snake]);
    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { eatenRef.current = eatenCount; }, [eatenCount]);

    const setDirection = useCallback((nx, ny) => {
        const cur = dirRef.current;
        if (cur.x + nx === 0 && cur.y + ny === 0) return;
        autoTargetRef.current = null;
        setLockedAppleUid(null);
        setIsPaused(false);
        pendingDirRef.current = { x: nx, y: ny };
    }, []);

    const guideToApple = useCallback((apple) => {
        if (!apple || finished) return;
        autoTargetRef.current = apple;
        setLockedAppleUid(apple.uid);
        setIsPaused(false);
    }, [finished]);

    // Rich keyboard support: Arrows / WASD steer manually, 1-3 auto-guide straight to Apple 1-3, Space pause
    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setDirection(0, -1); }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setDirection(0, 1); }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setDirection(-1, 0); }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setDirection(1, 0); }
            else if (e.code === 'Space') { e.preventDefault(); setIsPaused(p => !p); }
            else if (e.key === '1' || e.key === '2' || e.key === '3') {
                const idx = Number(e.key) - 1;
                const apple = waveRef.current.apples[idx];
                if (apple) guideToApple(apple);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, setDirection, guideToApple]);

    // Gentle, calm movement loop (310ms -> 250ms, auto-guide boosts smoothly to 150ms when locked on!)
    useEffect(() => {
        if (finished || isPaused) return;
        const tickMs = lockedAppleUid ? 145 : Math.max(250, 310 - eatenCount * 6);
        const timer = setInterval(() => {
            const curSnake = snakeRef.current;
            const head = curSnake[0];

            let nextDir = pendingDirRef.current;
            if (autoTargetRef.current) {
                const avoid = waveRef.current.apples.filter(a => a.uid !== autoTargetRef.current.uid);
                nextDir = computeSafeStepToward(head, autoTargetRef.current, dirRef.current, avoid);
                pendingDirRef.current = nextDir;
            }

            dirRef.current = nextDir;
            setDir(nextDir);

            const nextHead = {
                x: (head.x + nextDir.x + GRID_COLS) % GRID_COLS,
                y: (head.y + nextDir.y + GRID_ROWS) % GRID_ROWS,
            };

            const hitApple = waveRef.current.apples.find(a => a.x === nextHead.x && a.y === nextHead.y);
            if (hitApple) {
                autoTargetRef.current = null;
                setLockedAppleUid(null);
                const isCorrect = hitApple.card.id === waveRef.current.target.id;

                if (isCorrect) {
                    // Cap visual length at 6 so the board stays clean and readable
                    const grownSnake = [nextHead, ...curSnake].slice(0, 6);
                    setSnake(grownSnake);
                    const nextCombo = comboRef.current + 1;
                    const nextScore = scoreRef.current + 130 + (nextCombo - 1) * 30;
                    const nextEaten = eatenRef.current + 1;
                    setScore(nextScore);
                    setCombo(nextCombo);
                    setEatenCount(nextEaten);
                    if (soundEnabled) {
                        sfxSnakeEat(nextCombo);
                        speakJapanese(hitApple.card.rawCard);
                    }
                    if (nextEaten >= TOTAL_APPLES) {
                        setFinished(true);
                        if (soundEnabled) sfxVictoryFanfare();
                        setBestResult(saveGameBestScore(folderId, 'vocab_snake', nextScore, false));
                    } else {
                        setWave(createAppleWave(grownSnake));
                    }
                } else {
                    const nextSnake = [nextHead, ...curSnake.slice(0, -1)];
                    setSnake(nextSnake);
                    const nextHearts = heartsRef.current - 1;
                    setHearts(nextHearts);
                    setCombo(0);
                    if (soundEnabled) sfxFailThud();
                    if (nextHearts <= 0) {
                        setFinished(true);
                        setBestResult(saveGameBestScore(folderId, 'vocab_snake', scoreRef.current, false));
                    } else {
                        setWave(createAppleWave(nextSnake));
                    }
                }
            } else {
                setSnake([nextHead, ...curSnake.slice(0, -1)]);
            }
        }, tickMs);
        return () => clearInterval(timer);
    }, [finished, isPaused, lockedAppleUid, eatenCount, TOTAL_APPLES, createAppleWave, folderId, soundEnabled]);

    const handleRestart = () => {
        const startSnake = [{ x: 4, y: 3 }, { x: 3, y: 3 }, { x: 2, y: 3 }];
        dirRef.current = { x: 1, y: 0 };
        pendingDirRef.current = { x: 1, y: 0 };
        autoTargetRef.current = null;
        setLockedAppleUid(null);
        setIsPaused(false);
        setDir({ x: 1, y: 0 });
        setSnake(startSnake);
        setWave(createAppleWave(startSnake));
        setEatenCount(0);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Rắn Săn Từ"
                accent="emerald"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Táo ${eatenCount}/${TOTAL_APPLES}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Chú Rắn Thông Thái!' : 'Ăn nhầm táo rồi!'}
                    subtitle={`Bạn đã giúp chú rắn săn thành công ${eatenCount}/${TOTAL_APPLES} quả táo từ vựng.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Táo đã ăn', value: eatenCount },
                        { label: 'Tim còn lại', value: `${hearts}/${MAX_HEARTS}` },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div
                    className="flex-1 min-h-0 flex flex-col items-center justify-between p-2.5 sm:p-4 gap-2 bg-gradient-to-b from-emerald-50 via-teal-50 to-emerald-100 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/60 select-none touch-none overflow-hidden"
                    onTouchStart={(e) => {
                        const t = e.touches[0];
                        touchStartRef.current = { x: t.clientX, y: t.clientY };
                    }}
                    onTouchEnd={(e) => {
                        if (!touchStartRef.current) return;
                        const t = e.changedTouches[0];
                        const dx = t.clientX - touchStartRef.current.x;
                        const dy = t.clientY - touchStartRef.current.y;
                        touchStartRef.current = null;
                        if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
                        if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
                        else setDirection(0, dy > 0 ? 1 : -1);
                    }}
                >
                    {/* Target Meaning Header */}
                    <div className="bg-white/95 dark:bg-slate-800/95 border-2 border-emerald-400 rounded-2xl px-4 py-2 shadow-sm flex items-center justify-between gap-3 max-w-lg w-full shrink-0">
                        <div className="text-left min-w-0">
                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                                🍎 Ăn quả táo mang nghĩa:
                            </span>
                            <div className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-tight truncate">
                                {wave.target.shortMeaning}
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => speakJapanese(wave.target.rawCard)}
                                className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center cursor-pointer active:scale-95"
                                title="Nghe phát âm"
                            >
                                <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsPaused(p => !p)}
                                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center cursor-pointer active:scale-95"
                                title="Tạm dừng / Tiếp tục (Space)"
                            >
                                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    </div>

                    {/* Roomy 9x7 Meadow Board — Fits neatly on every viewport */}
                    <div className="relative flex-1 w-full max-w-lg max-h-[340px] sm:max-h-[370px] aspect-[9/7] rounded-3xl overflow-hidden border-4 border-emerald-500/80 bg-emerald-200 dark:bg-emerald-950 shadow-xl">
                        {/* Checkerboard Lawn */}
                        <div className="absolute inset-0 grid grid-cols-9 grid-rows-7">
                            {Array.from({ length: GRID_COLS * GRID_ROWS }).map((_, idx) => {
                                const gx = idx % GRID_COLS;
                                const gy = Math.floor(idx / GRID_COLS);
                                const isLight = (gx + gy) % 2 === 0;
                                return (
                                    <div
                                        key={idx}
                                        className={isLight ? 'bg-emerald-100/90 dark:bg-emerald-950/75' : 'bg-emerald-200/70 dark:bg-emerald-900/55'}
                                    />
                                );
                            })}
                        </div>

                        {/* Snake Segments */}
                        {snake.map((seg, i) => {
                            const isHead = i === 0;
                            return (
                                <div
                                    key={`s_${i}`}
                                    style={{
                                        left: `${(seg.x / GRID_COLS) * 100}%`,
                                        top: `${(seg.y / GRID_ROWS) * 100}%`,
                                        width: `${100 / GRID_COLS}%`,
                                        height: `${100 / GRID_ROWS}%`,
                                    }}
                                    className="absolute p-0.5 transition-all duration-150 ease-linear z-20 pointer-events-none"
                                >
                                    <div className={`w-full h-full flex items-center justify-center shadow-xs ${
                                        isHead
                                            ? 'rounded-xl bg-emerald-600 border-2 border-emerald-200'
                                            : 'rounded-lg bg-emerald-500 border border-emerald-300/60'
                                    }`}>
                                        {isHead && (
                                            <div className={`flex gap-1 ${dir.y !== 0 ? 'flex-row' : 'flex-col'}`}>
                                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {/* Clickable / Hotkeyed [1-3] Spaced Apples */}
                        {wave.apples.map((apple, idx) => {
                            const isLocked = lockedAppleUid === apple.uid;
                            return (
                                <button
                                    key={apple.uid}
                                    type="button"
                                    onClick={() => guideToApple(apple)}
                                    style={{
                                        left: `${((apple.x + 0.5) / GRID_COLS) * 100}%`,
                                        top: `${((apple.y + 0.5) / GRID_ROWS) * 100}%`,
                                    }}
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
                                        isLocked ? 'scale-110' : ''
                                    }`}
                                    title={`Chạm hoặc nhấn phím ${idx + 1} để rắn tự lái tới ăn`}
                                >
                                    <div className={`px-2.5 py-1 rounded-full border-2 text-white font-japanese font-black text-xs sm:text-sm shadow-lg whitespace-nowrap flex items-center gap-1 ${
                                        isLocked
                                            ? 'bg-amber-500 border-amber-200 ring-4 ring-amber-300/60'
                                            : 'bg-rose-500 hover:bg-rose-400 border-white'
                                    }`}>
                                        <span className="w-4 h-4 rounded-full bg-black/25 text-[10px] font-mono flex items-center justify-center">
                                            {idx + 1}
                                        </span>
                                        <span>🍎 {apple.card.term}</span>
                                    </div>
                                </button>
                            );
                        })}

                        {isPaused && (
                            <div className="absolute inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center">
                                <button
                                    type="button"
                                    onClick={() => setIsPaused(false)}
                                    className="px-5 py-2.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 text-white font-black text-sm shadow-xl cursor-pointer flex items-center gap-2"
                                >
                                    <Play className="w-4 h-4" /> Tiếp tục (Space)
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Compact Bottom Controls + Clear Mobile/Desktop Hint */}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 shrink-0 w-full">
                        <div className="flex items-center gap-2">
                            <button type="button" onPointerDown={() => setDirection(-1, 0)} className="w-12 h-11 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center active:translate-y-0.5 cursor-pointer"><ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" /></button>
                            <button type="button" onPointerDown={() => setDirection(0, -1)} className="w-12 h-11 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center active:translate-y-0.5 cursor-pointer"><ChevronUp className="w-5 h-5 sm:w-4 sm:h-4" /></button>
                            <button type="button" onPointerDown={() => setDirection(0, 1)} className="w-12 h-11 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center active:translate-y-0.5 cursor-pointer"><ChevronDown className="w-5 h-5 sm:w-4 sm:h-4" /></button>
                            <button type="button" onPointerDown={() => setDirection(1, 0)} className="w-12 h-11 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center active:translate-y-0.5 cursor-pointer"><ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" /></button>
                        </div>
                        <span className="sm:hidden text-[11px] font-bold text-emerald-800 dark:text-emerald-300 text-center">
                            Chạm thẳng quả táo 🍎 để rắn tự lái hoặc vuốt màn hình
                        </span>
                        <span className="hidden sm:inline text-[11px] font-bold text-emerald-800 dark:text-emerald-300 text-center">
                            Phím <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 font-mono text-[10px]">1-3</kbd> / chạm táo để tự lái • <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 font-mono text-[10px]">WASD / ↑↓←→</kbd> lái tay
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};
