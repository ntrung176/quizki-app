import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    sfxComboHit,
    sfxArrowTwang,
    sfxFailThud,
    sfxVictoryFanfare,
} from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

const ORB_PALETTES = [
    'from-rose-400 to-rose-600 border-rose-200',
    'from-amber-400 to-orange-500 border-amber-200',
    'from-emerald-400 to-teal-500 border-emerald-200',
    'from-sky-400 to-cyan-500 border-sky-200',
];

export const KanjiSliceGame = ({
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
    const TOTAL_ROUNDS = Math.min(10, Math.max(kanjiItems.length, 6));
    const MAX_HEARTS = 3;

    const createWave = useCallback(() => {
        const target = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 4);
        const items = opts.map((k, idx) => ({
            uid: `${k.character}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            kanji: k,
            isBomb: false,
            x: 16 + idx * 22 + (Math.random() * 6 - 3),
            y: 94 + idx * 5,
            vx: (idx < 2 ? 0.14 : -0.14) + (Math.random() * 0.16 - 0.08),
            vy: -(2.15 + Math.random() * 0.35),
            palette: ORB_PALETTES[idx % ORB_PALETTES.length],
            sliced: false,
        }));
        items.push({
            uid: `bomb_${Math.random().toString(36).slice(2, 6)}`,
            kanji: null,
            isBomb: true,
            x: 24 + Math.random() * 52,
            y: 102,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -(2.05 + Math.random() * 0.25),
            palette: 'from-slate-700 to-slate-900 border-rose-400',
            sliced: false,
        });
        return { target, orbs: items };
    }, [kanjiItems, fallbackPool]);

    const [wave, setWave] = useState(() => createWave());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [slicedCount, setSlicedCount] = useState(0);
    const [slashFx, setSlashFx] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const pointerDownRef = useRef(false);
    const waveRef = useRef(wave);
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const comboRef = useRef(0);
    const roundRef = useRef(1);
    const lockRef = useRef(false);

    useEffect(() => { waveRef.current = wave; }, [wave]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { comboRef.current = combo; }, [combo]);
    useEffect(() => { roundRef.current = roundNum; }, [roundNum]);

    useEffect(() => {
        if (finished) return;
        let rafId = null;
        let lastTs = performance.now();

        const step = (ts) => {
            const dt = Math.min(34, ts - lastTs) / 16.67;
            lastTs = ts;

            setWave(prev => {
                let anyAlive = false;
                const nextOrbs = prev.orbs.map(o => {
                    if (o.sliced) return o;
                    let nx = o.x + o.vx * dt;
                    let ny = o.y + o.vy * dt;
                    let nvy = o.vy + 0.042 * dt;
                    if (nx < 10) nx = 10;
                    if (nx > 90) nx = 90;
                    if (ny < 112) anyAlive = true;
                    return { ...o, x: nx, y: ny, vy: nvy };
                });

                if (!anyAlive && !lockRef.current) {
                    const relaunched = nextOrbs.map((o, i) => ({
                        ...o,
                        x: 16 + (i % 4) * 22,
                        y: 96 + i * 4,
                        vy: -(2.15 + Math.random() * 0.3),
                    }));
                    return { ...prev, orbs: relaunched };
                }
                return { ...prev, orbs: nextOrbs };
            });

            rafId = requestAnimationFrame(step);
        };

        rafId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(rafId);
    }, [finished]);

    const handleSliceOrb = useCallback((orb) => {
        if (finished || lockRef.current || orb.sliced) return;
        setWave(prev => ({
            ...prev,
            orbs: prev.orbs.map(o => o.uid === orb.uid ? { ...o, sliced: true } : o),
        }));

        if (orb.isBomb || orb.kanji?.character !== waveRef.current.target.character) {
            setSlashFx({ x: orb.x, y: orb.y, ok: false, text: orb.isBomb ? '💥 BOM!' : '✗' });
            const nextH = heartsRef.current - 1;
            setHearts(nextH);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setSlashFx(null), 420);
            if (nextH <= 0) {
                lockRef.current = true;
                setTimeout(() => {
                    setFinished(true);
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_slice', scoreRef.current, false));
                }, 420);
            }
            return;
        }

        lockRef.current = true;
        const nextCombo = comboRef.current + 1;
        const gained = 130 + (nextCombo - 1) * 30;
        const nextScore = scoreRef.current + gained;
        setScore(nextScore);
        setCombo(nextCombo);
        setSlicedCount(c => c + 1);
        setSlashFx({ x: orb.x, y: orb.y, ok: true, text: `⚡ +${gained}` });
        if (soundEnabled) {
            sfxArrowTwang();
            sfxComboHit(nextCombo);
        }

        setTimeout(() => {
            setSlashFx(null);
            lockRef.current = false;
            if (roundRef.current >= TOTAL_ROUNDS) {
                setFinished(true);
                if (soundEnabled) sfxVictoryFanfare();
                setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_slice', nextScore, false));
            } else {
                setRoundNum(r => r + 1);
                setWave(createWave());
            }
        }, 420);
    }, [finished, soundEnabled, lessonKey, TOTAL_ROUNDS, createWave]);

    const handleRestart = () => {
        lockRef.current = false;
        setWave(createWave());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setSlicedCount(0);
        setSlashFx(null);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Chém Kanji"
                accent="rose"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`${roundNum}/${TOTAL_ROUNDS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Kiếm Sĩ Hán Tự!' : 'Chém nhầm rồi!'}
                    subtitle={`Bạn đã chém trúng ${slicedCount}/${TOTAL_ROUNDS} chữ Kanji.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Chém trúng', value: slicedCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div
                    onPointerDown={() => { pointerDownRef.current = true; }}
                    onPointerUp={() => { pointerDownRef.current = false; }}
                    onPointerCancel={() => { pointerDownRef.current = false; }}
                    className="relative flex-1 min-h-0 w-full overflow-hidden select-none touch-none bg-gradient-to-b from-amber-50 via-rose-50 to-orange-100 dark:from-slate-950 dark:via-slate-900 dark:to-rose-950/50"
                >
                    <div className="relative z-20 flex justify-center pt-3 px-3 pointer-events-none">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-rose-400 rounded-2xl px-5 py-2 shadow-md text-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-rose-500 block">
                                ⚔️ Vuốt / chạm chém chữ:
                            </span>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                                {wave.target.clueTitle}
                                {wave.target.clueSub && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 ml-1.5">
                                        ({wave.target.clueSub})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {wave.orbs.filter(o => !o.sliced).map(orb => (
                        <button
                            key={orb.uid}
                            type="button"
                            onPointerDown={() => handleSliceOrb(orb)}
                            onPointerEnter={() => { if (pointerDownRef.current) handleSliceOrb(orb); }}
                            style={{ left: `${orb.x}%`, top: `${orb.y}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-20 h-20 sm:w-24 sm:h-24 rounded-full cursor-pointer active:scale-90 touch-none"
                        >
                            <div className={`w-full h-full rounded-full bg-gradient-to-br border-4 shadow-xl flex items-center justify-center ${orb.palette}`}>
                                <span className="font-japanese font-black drop-shadow-sm text-3xl sm:text-4xl text-white">
                                    {orb.isBomb ? '💣' : orb.kanji.character}
                                </span>
                            </div>
                        </button>
                    ))}

                    {slashFx && (
                        <div
                            style={{ left: `${slashFx.x}%`, top: `${slashFx.y}%` }}
                            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 px-3 py-1 rounded-full font-black text-sm shadow-lg animate-bounce ${
                                slashFx.ok ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                            }`}
                        >
                            {slashFx.text}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
