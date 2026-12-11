import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, Keyboard } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxArrowTwang, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, matchesCardInput, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 2: CUNG THỦ BẮN BIA (Kyudo Archery — Click, Hotkeys 1-4, OR Type Word to Auto-Shoot!)
 * ========================================================================== */
export const ArcheryTargetGame = ({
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

    const createWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length)));
        const targets = opts.map((card, i) => ({
            uid: `${card.id}_${i}`,
            card,
            x: 16 + i * 22,
            y: i % 2 === 0 ? 34 : 60,
            dir: i % 2 === 0 ? 1 : -1,
            speed: 0.24 + (i % 2) * 0.1,
            hit: false,
            wrongFlash: false,
        }));
        return { target, targets };
    }, [cards]);

    const [wave, setWave] = useState(() => createWave());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [bullseyes, setBullseyes] = useState(0);
    const [arrowShot, setArrowShot] = useState(null);
    const [typedShot, setTypedShot] = useState('');
    const [missInputFlash, setMissInputFlash] = useState(false);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const scoreRef = useRef(0);
    useEffect(() => { scoreRef.current = score; }, [score]);

    // Smooth gliding targets along wooden rails (slightly calmer on narrow phones)
    useEffect(() => {
        if (finished) return;
        const mobileFactor = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.68 : 1;
        const timer = setInterval(() => {
            setWave(prev => ({
                ...prev,
                targets: prev.targets.map(t => {
                    let nx = t.x + t.dir * t.speed * mobileFactor;
                    let ndir = t.dir;
                    if (nx > 86) { nx = 86; ndir = -1; }
                    if (nx < 14) { nx = 14; ndir = 1; }
                    return { ...t, x: nx, dir: ndir };
                }),
            }));
        }, 30);
        return () => clearInterval(timer);
    }, [finished]);

    const handleRestart = () => {
        setWave(createWave());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setBullseyes(0);
        setArrowShot(null);
        setTypedShot('');
        setFinished(false);
    };

    const handleShootTarget = useCallback((targetObj, typingBonus = 0) => {
        if (finished || targetObj.hit || arrowShot) return;
        const isCorrect = targetObj.card.id === wave.target.id;
        setArrowShot({ x: targetObj.x, y: targetObj.y, hitOk: isCorrect });
        if (soundEnabled) sfxArrowTwang();

        if (isCorrect) {
            const nextCombo = combo + 1;
            const nextScore = score + 120 + (nextCombo - 1) * 30 + typingBonus;
            setScore(nextScore);
            setCombo(nextCombo);
            setBullseyes(b => b + 1);
            setWave(prev => ({
                ...prev,
                targets: prev.targets.map(t => t.uid === targetObj.uid ? { ...t, hit: true } : t),
            }));
            setTimeout(() => {
                if (soundEnabled) {
                    sfxComboHit(nextCombo);
                    speakJapanese(targetObj.card.rawCard);
                }
            }, 120);

            setTimeout(() => {
                setArrowShot(null);
                setTypedShot('');
                if (roundNum >= TOTAL_ROUNDS) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveGameBestScore(folderId, 'archery_target', nextScore, false));
                } else {
                    setRoundNum(r => r + 1);
                    setWave(createWave());
                }
            }, 500);
        } else {
            const nextHearts = hearts - 1;
            setHearts(nextHearts);
            setCombo(0);
            setWave(prev => ({
                ...prev,
                targets: prev.targets.map(t => t.uid === targetObj.uid ? { ...t, wrongFlash: true } : t),
            }));
            setTimeout(() => {
                if (soundEnabled) sfxFailThud();
            }, 100);

            setTimeout(() => {
                setArrowShot(null);
                if (nextHearts <= 0) {
                    setFinished(true);
                    setBestResult(saveGameBestScore(folderId, 'archery_target', scoreRef.current, false));
                } else {
                    setWave(prev => ({
                        ...prev,
                        targets: prev.targets.map(t => ({ ...t, wrongFlash: false })),
                    }));
                }
            }, 460);
        }
    }, [finished, arrowShot, wave.target.id, soundEnabled, combo, score, roundNum, TOTAL_ROUNDS, folderId, createWave, hearts]);

    // Hotkeys 1-4 to shoot Target 1-4 immediately (ignored while focused in input)
    useEffect(() => {
        const onKey = (e) => {
            if (finished || e.target.tagName === 'INPUT') return;
            if (['1', '2', '3', '4'].includes(e.key)) {
                const targetObj = wave.targets[Number(e.key) - 1];
                if (targetObj) handleShootTarget(targetObj, 0);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, wave.targets, handleShootTarget]);

    const handleTypeShoot = (e) => {
        e.preventDefault();
        if (finished || arrowShot || !typedShot.trim()) return;
        const matched = wave.targets.find(t => !t.hit && matchesCardInput(typedShot, t.card));
        if (matched) {
            setTypedShot('');
            handleShootTarget(matched, 50);
        } else {
            setMissInputFlash(true);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setMissInputFlash(false), 380);
        }
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Cung Thủ Bắn Bia"
                accent="rose"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Bia ${roundNum}/${TOTAL_ROUNDS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Bách Phát Bách Trúng!' : 'Hết mũi tên!'}
                    subtitle={`Bạn đã bắn trúng tâm ${bullseyes} bia từ vựng.`}
                    primaryStatLabel="Điểm cung thủ"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Trúng tâm', value: bullseyes },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 flex flex-col w-full overflow-hidden select-none bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-200 dark:from-slate-900 dark:via-sky-950 dark:to-emerald-950/80">
                    {/* Archery Field */}
                    <div className="relative flex-1 w-full overflow-hidden">
                        <div className="pointer-events-none absolute top-8 left-10 w-24 h-8 rounded-full bg-white/70 dark:bg-white/10 blur-[1px]" />
                        <div className="pointer-events-none absolute top-14 right-14 w-28 h-9 rounded-full bg-white/60 dark:bg-white/10 blur-[1px]" />
                        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-24 bg-emerald-500/80 dark:bg-emerald-900/60 rounded-t-[60%]" />

                        {/* Wooden Target Rails */}
                        <div className="pointer-events-none absolute top-[34%] inset-x-0 h-2.5 bg-amber-800/50 dark:bg-amber-950/70" />
                        <div className="pointer-events-none absolute top-[60%] inset-x-0 h-2.5 bg-amber-800/50 dark:bg-amber-950/70" />

                        {/* Top Prompt Card */}
                        <div className="relative z-20 flex justify-center pt-3 px-3">
                            <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-rose-300 dark:border-rose-700 rounded-2xl px-5 py-2.5 shadow-md text-center max-w-md flex items-center gap-3">
                                <div className="text-left">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-500 block">
                                        🏹 Bắn bia có nghĩa:
                                    </span>
                                    <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                                        {wave.target.shortMeaning}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => speakJapanese(wave.target.rawCard)}
                                    className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 cursor-pointer active:scale-90"
                                    title="Nghe gợi ý"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Moving Red-and-White Kyudo Targets with [1-4] badges */}
                        {wave.targets.map((t, idx) => (
                            <button
                                key={t.uid}
                                type="button"
                                onPointerDown={() => handleShootTarget(t, 0)}
                                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                                className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 transition-transform cursor-crosshair touch-manipulation ${
                                    t.hit ? 'scale-125 opacity-0 duration-300' : t.wrongFlash ? 'animate-shake' : 'hover:scale-105 active:scale-95'
                                }`}
                            >
                                <div className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center shadow-xl border-4 ${
                                    t.wrongFlash ? 'bg-slate-400 border-slate-600' : 'bg-rose-500 border-white'
                                }`}>
                                    <span className="absolute -top-2 -left-1 w-6 h-6 rounded-full bg-slate-900 border-2 border-white text-amber-300 font-mono font-black text-xs flex items-center justify-center shadow">
                                        {idx + 1}
                                    </span>
                                    <div className="w-[78%] h-[78%] rounded-full bg-white flex items-center justify-center">
                                        <div className="w-[74%] h-[74%] rounded-full bg-rose-500/15 border-2 border-rose-500 flex items-center justify-center px-1.5">
                                            <span className="font-japanese font-black text-sm sm:text-base text-slate-900 leading-tight text-center line-clamp-2">
                                                {t.card.term}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ))}

                        {/* Animated Impact Burst */}
                        {arrowShot && (
                            <div
                                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 text-2xl sm:text-3xl animate-ping"
                                style={{ left: `${arrowShot.x}%`, top: `${arrowShot.y}%` }}
                            >
                                {arrowShot.hitOk ? '🎯' : '💨'}
                            </div>
                        )}
                    </div>

                    {/* Keyboard Sniper Input Bar (Desktop — mobile taps targets directly without keyboard blocking arena) */}
                    <form
                        onSubmit={handleTypeShoot}
                        className="hidden sm:flex bg-white/95 dark:bg-slate-900/95 border-t-2 border-emerald-400/50 px-5 py-2.5 items-center justify-center gap-2 z-30"
                    >
                        <Keyboard className="w-4 h-4 text-rose-500 shrink-0 hidden sm:block" />
                        <input
                            type="text"
                            value={typedShot}
                            onChange={(e) => setTypedShot(e.target.value)}
                            placeholder="Gõ từ / Romaji để bắn xuyên tâm (+50đ) — hoặc nhấn phím 1-4 / chạm bia"
                            className={`flex-1 max-w-lg px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border-2 text-slate-900 dark:text-white placeholder-slate-400 text-xs sm:text-sm font-bold outline-none transition-colors ${
                                missInputFlash ? 'border-rose-500 animate-shake' : 'border-slate-200 dark:border-slate-700 focus:border-rose-400'
                            }`}
                            autoComplete="off"
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-3 border-rose-700 active:translate-y-0.5 text-white font-black text-xs cursor-pointer shrink-0"
                        >
                            Bắn tên
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};
