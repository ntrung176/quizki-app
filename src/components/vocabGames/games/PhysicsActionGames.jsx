import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, Keyboard } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import {
    sfxCannonBoom,
    sfxSplash,
    sfxComboHit,
    sfxFailThud,
    sfxVictoryFanfare,
} from '../gameAudioEngine';
import { buildOptionsForCard, matchesCardInput, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 5: PHÁO ĐÀI HẢI TẶC (Pirate Cannon — Click, Hotkeys 1-4, OR Type Word to Auto-Fire!)
 * ========================================================================== */
const ISLAND_POSITIONS = [
    { x: 46, y: 31 },
    { x: 77, y: 37 },
    { x: 48, y: 60 },
    { x: 78, y: 66 },
];

export const CannonBlastGame = ({
    cards,
    folderId,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_ROUNDS = Math.min(10, Math.max(cards.length, 6));
    const MAX_HEARTS = 3;

    const createBattleWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length)));
        const crates = opts.map((card, i) => ({
            uid: `${card.id}_${i}`,
            card,
            x: ISLAND_POSITIONS[i % ISLAND_POSITIONS.length].x,
            y: ISLAND_POSITIONS[i % ISLAND_POSITIONS.length].y,
            smashed: false,
            splashed: false,
        }));
        return { target, crates };
    }, [cards]);

    const [wave, setWave] = useState(() => createBattleWave());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [smashedCount, setSmashedCount] = useState(0);
    const [cannonAngle, setCannonAngle] = useState(-22);
    const [projectile, setProjectile] = useState(null);
    const [typedCmd, setTypedCmd] = useState('');
    const [cmdMissFlash, setCmdMissFlash] = useState(false);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const scoreRef = useRef(0);
    useEffect(() => { scoreRef.current = score; }, [score]);

    const handleRestart = () => {
        setWave(createBattleWave());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setSmashedCount(0);
        setProjectile(null);
        setTypedCmd('');
        setFinished(false);
    };

    const handleFireAtCrate = useCallback((crate, typingBonus = 0) => {
        if (finished || projectile || crate.smashed) return;
        const startX = 16;
        const startY = 62;
        const targetX = crate.x;
        const targetY = crate.y;
        const aimDeg = Math.atan2(targetY - startY, targetX - startX) * (180 / Math.PI) - 18;
        setCannonAngle(aimDeg);
        if (soundEnabled) sfxCannonBoom();

        const durationMs = 440;
        let startTime = null;
        const isCorrect = crate.card.id === wave.target.id;

        const animateBall = (now) => {
            if (startTime === null) startTime = now;
            const t = Math.min(1, (now - startTime) / durationMs);
            const curX = startX + (targetX - startX) * t;
            const arcLift = Math.sin(t * Math.PI) * 28;
            const curY = startY + (targetY - startY) * t - arcLift;

            if (t < 1) {
                setProjectile({ x: curX, y: curY, exploding: false, ok: isCorrect });
                requestAnimationFrame(animateBall);
            } else {
                setProjectile({ x: targetX, y: targetY, exploding: true, ok: isCorrect });
                if (isCorrect) {
                    const nextCombo = combo + 1;
                    const nextScore = score + 140 + (nextCombo - 1) * 35 + typingBonus;
                    setScore(nextScore);
                    setCombo(nextCombo);
                    setSmashedCount(c => c + 1);
                    setWave(prev => ({
                        ...prev,
                        crates: prev.crates.map(c => c.uid === crate.uid ? { ...c, smashed: true } : c),
                    }));
                    if (soundEnabled) {
                        sfxComboHit(nextCombo);
                        speakJapanese(crate.card.rawCard);
                    }
                    setTimeout(() => {
                        setProjectile(null);
                        setTypedCmd('');
                        if (roundNum >= TOTAL_ROUNDS) {
                            setFinished(true);
                            if (soundEnabled) sfxVictoryFanfare();
                            setBestResult(saveGameBestScore(folderId, 'cannon_blast', nextScore, false));
                        } else {
                            setRoundNum(n => n + 1);
                            setWave(createBattleWave());
                        }
                    }, 460);
                } else {
                    const nextH = hearts - 1;
                    setHearts(nextH);
                    setCombo(0);
                    setWave(prev => ({
                        ...prev,
                        crates: prev.crates.map(c => c.uid === crate.uid ? { ...c, splashed: true } : c),
                    }));
                    if (soundEnabled) sfxSplash();
                    setTimeout(() => {
                        setProjectile(null);
                        if (nextH <= 0) {
                            setFinished(true);
                            setBestResult(saveGameBestScore(folderId, 'cannon_blast', scoreRef.current, false));
                        } else {
                            setWave(prev => ({
                                ...prev,
                                crates: prev.crates.map(c => ({ ...c, splashed: false })),
                            }));
                        }
                    }, 460);
                }
            }
        };

        requestAnimationFrame(animateBall);
    }, [finished, projectile, soundEnabled, wave.target.id, combo, score, roundNum, TOTAL_ROUNDS, folderId, createBattleWave, hearts]);

    // Hotkeys 1-4 to fire directly at Crate 1-4 (ignored while typing in input)
    useEffect(() => {
        const onKey = (e) => {
            if (finished || e.target.tagName === 'INPUT') return;
            if (['1', '2', '3', '4'].includes(e.key)) {
                const crate = wave.crates[Number(e.key) - 1];
                if (crate) handleFireAtCrate(crate, 0);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, wave.crates, handleFireAtCrate]);

    const handleTypeFire = (e) => {
        e.preventDefault();
        if (finished || projectile || !typedCmd.trim()) return;
        const matchedCrate = wave.crates.find(c => !c.smashed && matchesCardInput(typedCmd, c.card));
        if (matchedCrate) {
            setTypedCmd('');
            handleFireAtCrate(matchedCrate, 50);
        } else {
            setCmdMissFlash(true);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setCmdMissFlash(false), 380);
        }
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Pháo Đài Hải Tặc"
                accent="sky"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Đảo ${roundNum}/${TOTAL_ROUNDS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Thuyền Trưởng Bất Bại!' : 'Hết đạn đại bác!'}
                    subtitle={`Đại bác của bạn đã bắn nổ ${smashedCount} thùng kho báu từ vựng.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Thùng bắn trúng', value: smashedCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 flex flex-col w-full overflow-hidden select-none bg-gradient-to-b from-sky-200 via-cyan-100 to-sky-400 dark:from-slate-900 dark:via-sky-950 dark:to-cyan-950">
                    {/* Battle Arena */}
                    <div className="relative flex-1 w-full overflow-hidden">
                        {/* Ocean Horizon */}
                        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-[42%] bg-gradient-to-b from-sky-500/85 to-cyan-700/90 dark:from-sky-900/90 dark:to-slate-950 border-t-4 border-sky-300/60" />

                        {/* Top Prompt Banner */}
                        <div className="relative z-20 flex justify-center pt-3 px-3">
                            <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-sky-400 rounded-2xl px-5 py-2 shadow-md text-center max-w-md flex items-center gap-3">
                                <div className="text-left">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-400 block">
                                        🏴‍☠️ Bắn đại bác vào thùng có nghĩa:
                                    </span>
                                    <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                                        {wave.target.shortMeaning}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => speakJapanese(wave.target.rawCard)}
                                    className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 cursor-pointer"
                                    title="Nghe phát âm"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Pirate Ship & Rotatable Brass Cannon on Left */}
                        <div className="pointer-events-none absolute left-[12%] top-[64%] -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
                            <div
                                className="w-16 h-6 rounded-full bg-slate-800 border-2 border-amber-400 shadow-lg origin-left transition-transform duration-150 flex items-center justify-end pr-1"
                                style={{ transform: `rotate(${cannonAngle}deg)` }}
                            >
                                <div className="w-2 h-3 rounded-full bg-amber-300" />
                            </div>
                            <div className="w-24 sm:w-28 h-12 rounded-b-3xl bg-amber-800 border-3 border-amber-600 shadow-xl flex items-center justify-center text-xl -mt-1">
                                ⛵
                            </div>
                        </div>

                        {/* Floating Parabolic Cannonball */}
                        {projectile && (
                            <div
                                style={{ left: `${projectile.x}%`, top: `${projectile.y}%` }}
                                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                            >
                                {projectile.exploding ? (
                                    <span className="text-4xl animate-ping block">{projectile.ok ? '💥' : '💦'}</span>
                                ) : (
                                    <div className="w-6 h-6 rounded-full bg-slate-900 border-2 border-amber-400 shadow-lg shadow-amber-500/60" />
                                )}
                            </div>
                        )}

                        {/* Target Treasure Crates with [1-4] Hotkey Badges */}
                        {wave.crates.map((crate, idx) => (
                            <button
                                key={crate.uid}
                                type="button"
                                onPointerDown={() => handleFireAtCrate(crate, 0)}
                                style={{ left: `${crate.x}%`, top: `${crate.y}%` }}
                                className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 transition-all cursor-crosshair touch-manipulation ${
                                    crate.smashed ? 'scale-125 opacity-0 duration-300' : crate.splashed ? 'animate-shake' : 'hover:scale-105 active:scale-95'
                                }`}
                            >
                                <div className="relative min-w-[82px] max-w-[132px] sm:min-w-[122px] sm:max-w-[175px] px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 border-3 border-amber-900/70 border-b-4 text-white shadow-xl flex flex-col items-center justify-center">
                                    <span className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full bg-slate-900 border-2 border-amber-300 text-amber-300 font-mono font-black text-xs flex items-center justify-center shadow">
                                        {idx + 1}
                                    </span>
                                    <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-amber-100 leading-none mb-0.5">
                                        📦 Thùng
                                    </span>
                                    <span className="font-japanese font-black text-sm sm:text-xl leading-tight drop-shadow-2xs truncate max-w-full">
                                        {crate.card.term}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Keyboard Auto-Fire Input Bar (Desktop; mobile taps crates directly) */}
                    <form
                        onSubmit={handleTypeFire}
                        className="hidden sm:flex bg-slate-900/90 border-t-2 border-sky-400/50 px-5 py-2.5 items-center justify-center gap-2 z-30"
                    >
                        <Keyboard className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
                        <input
                            type="text"
                            value={typedCmd}
                            onChange={(e) => setTypedCmd(e.target.value)}
                            placeholder="Gõ từ / Romaji để tự động nhắm bắn (+50đ) — hoặc nhấn phím 1-4 / chạm thùng"
                            className={`flex-1 max-w-lg px-3.5 py-2 rounded-xl bg-slate-800 border-2 text-white placeholder-slate-400 text-xs sm:text-sm font-bold outline-none transition-colors ${
                                cmdMissFlash ? 'border-rose-500 animate-shake' : 'border-slate-700 focus:border-amber-400'
                            }`}
                            autoComplete="off"
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 text-white font-black text-xs cursor-pointer shrink-0"
                        >
                            Khai hỏa
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};
