import React, { useState, useEffect, useCallback, useRef } from 'react';
import { speakJapanese } from '../../../utils/audio';
import { sfxBrickPop, sfxPaddleBounce, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 7: ĐẬP GẠCH PHÁ KHỐI (Classic Arkanoid / Breakout Physics!)
 * ========================================================================== */
const BRICK_COLORS = [
    'bg-rose-500 border-rose-300 text-white',
    'bg-amber-500 border-amber-300 text-white',
    'bg-emerald-500 border-emerald-300 text-white',
    'bg-sky-500 border-sky-300 text-white',
];

export const BrickBreakerGame = ({ cards, folderId, soundEnabled, onToggleSound, bgmEnabled, onToggleBgm, onSwitchGame, onClose }) => {
    const TOTAL_WAVES = Math.min(8, Math.max(cards.length, 5));
    const MAX_HEARTS = 3;

    const createBrickWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length)));
        const widthPct = 92 / opts.length;
        const bricks = opts.map((card, i) => ({
            uid: `${card.id}_${i}`,
            card,
            x: 4 + i * widthPct,
            y: 12,
            w: widthPct - 2,
            h: 13,
            color: BRICK_COLORS[i % BRICK_COLORS.length],
            broken: false,
        }));
        return { target, bricks };
    }, [cards]);

    const [wave, setWave] = useState(() => createBrickWave());
    const [waveNum, setWaveNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [brokenCount, setBrokenCount] = useState(0);
    const [paddleX, setPaddleX] = useState(50);
    const [ball, setBall] = useState({ x: 50, y: 76 });
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const stageRef = useRef(null);
    const paddleRef = useRef(50);
    const keysHeldRef = useRef({ left: false, right: false });
    const ballRef = useRef({ x: 50, y: 76, vx: 0.72, vy: -1.15 });
    const waveRef = useRef(wave);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const waveNumRef = useRef(1);

    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { waveNumRef.current = waveNum; }, [waveNum]);

    const movePaddleToClientX = useCallback((clientX) => {
        if (!stageRef.current) return;
        const rect = stageRef.current.getBoundingClientRect();
        const pct = ((clientX - rect.left) / rect.width) * 100;
        const clamped = Math.max(12, Math.min(88, pct));
        paddleRef.current = clamped;
        setPaddleX(clamped);
    }, []);

    // Smooth ← / → and A / D keyboard paddle steering alongside mouse/touch
    useEffect(() => {
        const onDown = (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeldRef.current.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeldRef.current.right = true;
        };
        const onUp = (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeldRef.current.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeldRef.current.right = false;
        };
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        return () => {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
        };
    }, []);

    // Real 60fps Arkanoid Ball + Brick Collision Engine
    useEffect(() => {
        if (finished) return;
        let rafId = null;
        let lastTs = performance.now();

        const step = (ts) => {
            const dt = Math.min(36, ts - lastTs) / 16.67;
            lastTs = ts;

            // Apply smooth keyboard paddle motion when keys are held
            if (keysHeldRef.current.left || keysHeldRef.current.right) {
                const moveDir = (keysHeldRef.current.right ? 1 : 0) - (keysHeldRef.current.left ? 1 : 0);
                if (moveDir !== 0) {
                    const nextP = Math.max(12, Math.min(88, paddleRef.current + moveDir * 2.1 * dt));
                    paddleRef.current = nextP;
                    setPaddleX(nextP);
                }
            }

            const b = ballRef.current;

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            // Side wall bounces
            if (b.x <= 3) { b.x = 3; b.vx = Math.abs(b.vx); }
            if (b.x >= 97) { b.x = 97; b.vx = -Math.abs(b.vx); }
            if (b.y <= 3) { b.y = 3; b.vy = Math.abs(b.vy); }

            // Paddle bounce (y ~ 87%, generous hitbox for mobile play)
            if (b.vy > 0 && b.y >= 84 && b.y <= 91 && Math.abs(b.x - paddleRef.current) <= 17) {
                b.y = 84;
                const hitOffset = (b.x - paddleRef.current) / 17; // -1 to 1
                b.vx = hitOffset * 1.25;
                b.vy = -Math.max(0.95, Math.abs(b.vy));
                if (soundEnabled) sfxPaddleBounce();
            }

            // Bottom drop check
            if (b.y >= 98) {
                const nextH = heartsRef.current - 1;
                setHearts(nextH);
                setCombo(0);
                if (soundEnabled) sfxFailThud();
                if (nextH <= 0) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveGameBestScore(folderId, 'brick_breaker', scoreRef.current, false));
                    return;
                }
                b.x = paddleRef.current;
                b.y = 76;
                b.vx = (Math.random() > 0.5 ? 0.7 : -0.7);
                b.vy = -1.1;
            }

            // Brick collision check
            const hitBrick = waveRef.current.bricks.find(br => (
                !br.broken &&
                b.x >= br.x - 2 && b.x <= br.x + br.w + 2 &&
                b.y >= br.y - 2 && b.y <= br.y + br.h + 2
            ));

            if (hitBrick) {
                b.vy = Math.abs(b.vy); // Bounce back down cleanly
                const isTarget = hitBrick.card.id === waveRef.current.target.id;
                if (isTarget) {
                    const nextCombo = comboRef.current + 1;
                    const nextScore = scoreRef.current + 150 + (nextCombo - 1) * 35;
                    setScore(nextScore);
                    setCombo(nextCombo);
                    setBrokenCount(c => c + 1);
                    if (soundEnabled) {
                        sfxBrickPop(nextCombo);
                        speakJapanese(hitBrick.card.rawCard);
                    }
                    if (waveNumRef.current >= TOTAL_WAVES) {
                        setFinished(true);
                        if (soundEnabled) sfxVictoryFanfare();
                        setBestResult(saveGameBestScore(folderId, 'brick_breaker', nextScore, false));
                        return;
                    }
                    setWaveNum(n => n + 1);
                    setWave(createBrickWave());
                    b.y = 40;
                } else {
                    // Wrong brick cracks away with warning sound
                    setCombo(0);
                    if (soundEnabled) sfxFailThud();
                    setWave(prev => ({
                        ...prev,
                        bricks: prev.bricks.map(br => br.uid === hitBrick.uid ? { ...br, broken: true } : br),
                    }));
                }
            }

            setBall({ x: b.x, y: b.y });
            rafId = requestAnimationFrame(step);
        };

        rafId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(rafId);
    }, [finished, TOTAL_WAVES, createBrickWave, folderId, soundEnabled]);

    const handleRestart = () => {
        ballRef.current = { x: 50, y: 76, vx: 0.72, vy: -1.15 };
        paddleRef.current = 50;
        setPaddleX(50);
        setBall({ x: 50, y: 76 });
        setWave(createBrickWave());
        setWaveNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setBrokenCount(0);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Đập Gạch Phá Khối"
                accent="cyan"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Khối ${waveNum}/${TOTAL_WAVES}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Bậc Thầy Đập Gạch!' : 'Rơi bóng rồi!'}
                    subtitle={`Bạn đã đập vỡ chuẩn xác ${brokenCount} khối từ vựng.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Khối đã phá', value: brokenCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 flex flex-col items-center p-3 sm:p-5 gap-3 bg-gradient-to-b from-slate-900 via-slate-950 to-cyan-950 select-none overflow-hidden">
                    <div className="bg-slate-800/95 border-2 border-cyan-400/80 rounded-2xl px-5 py-2 text-center shadow-lg max-w-md w-full shrink-0">
                        <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 block">
                            🧱 Đỡ bóng đập viên gạch mang nghĩa:
                        </span>
                        <div className="text-base sm:text-xl font-black text-white leading-tight">
                            {wave.target.shortMeaning}
                        </div>
                    </div>

                    {/* Interactive Arcade Canvas Stage */}
                    <div
                        ref={stageRef}
                        onPointerDown={(e) => movePaddleToClientX(e.clientX)}
                        onPointerMove={(e) => {
                            if (e.pointerType === 'mouse' || e.buttons > 0) movePaddleToClientX(e.clientX);
                        }}
                        onTouchStart={(e) => e.touches[0] && movePaddleToClientX(e.touches[0].clientX)}
                        onTouchMove={(e) => e.touches[0] && movePaddleToClientX(e.touches[0].clientX)}
                        className="relative flex-1 min-h-0 w-full max-w-2xl rounded-3xl overflow-hidden border-2 border-cyan-500/40 bg-slate-950 shadow-2xl cursor-ew-resize touch-none"
                    >
                        {/* Subtle Retro Grid */}
                        <div className="pointer-events-none absolute inset-0 opacity-15" style={{
                            backgroundImage: 'linear-gradient(to right, #22d3ee 1px, transparent 1px), linear-gradient(to bottom, #22d3ee 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                        }} />

                        {/* Vocabulary Bricks */}
                        {wave.bricks.filter(br => !br.broken).map(br => (
                            <div
                                key={br.uid}
                                style={{
                                    left: `${br.x}%`,
                                    top: `${br.y}%`,
                                    width: `${br.w}%`,
                                    height: `${br.h}%`,
                                }}
                                className={`pointer-events-none absolute rounded-2xl border-2 border-b-4 flex items-center justify-center px-2 shadow-lg ${br.color}`}
                            >
                                <span className="font-japanese font-black text-xs sm:text-base text-center line-clamp-2 leading-tight drop-shadow-2xs">
                                    {br.card.term}
                                </span>
                            </div>
                        ))}

                        {/* Glowing Energy Ball */}
                        <div
                            style={{ left: `${ball.x}%`, top: `${ball.y}%` }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-amber-300 border-2 border-white shadow-lg shadow-amber-400/70 z-20"
                        />

                        {/* Player Paddle */}
                        <div
                            style={{ left: `${paddleX}%`, top: '88%' }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[26%] min-w-[84px] max-w-[140px] h-4 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 border-2 border-white shadow-lg shadow-cyan-400/50 z-20"
                        />

                        <div className="hidden sm:block pointer-events-none absolute bottom-2 inset-x-0 text-center text-[11px] font-bold text-cyan-200/75">
                            Di chuột, vuốt ngang hoặc dùng phím ← → / A D để điều khiển thanh đỡ bóng
                        </div>
                    </div>

                    {/* Dedicated Mobile Thumb Hold Buttons so thumbs never block the ball! */}
                    <div className="sm:hidden w-full max-w-md grid grid-cols-2 gap-2.5 shrink-0">
                        <button
                            type="button"
                            onPointerDown={() => { keysHeldRef.current.left = true; }}
                            onPointerUp={() => { keysHeldRef.current.left = false; }}
                            onPointerLeave={() => { keysHeldRef.current.left = false; }}
                            onPointerCancel={() => { keysHeldRef.current.left = false; }}
                            className="py-3 rounded-2xl bg-cyan-600 active:bg-cyan-500 border-b-4 border-cyan-800 active:translate-y-0.5 text-white font-black text-sm select-none touch-none"
                        >
                            ◀ TRÁI
                        </button>
                        <button
                            type="button"
                            onPointerDown={() => { keysHeldRef.current.right = true; }}
                            onPointerUp={() => { keysHeldRef.current.right = false; }}
                            onPointerLeave={() => { keysHeldRef.current.right = false; }}
                            onPointerCancel={() => { keysHeldRef.current.right = false; }}
                            className="py-3 rounded-2xl bg-cyan-600 active:bg-cyan-500 border-b-4 border-cyan-800 active:translate-y-0.5 text-white font-black text-sm select-none touch-none"
                        >
                            PHẢI ▶
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
