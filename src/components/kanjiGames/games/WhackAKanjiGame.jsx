import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore, shuffleKanjiList } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

export const WhackAKanjiGame = ({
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
    const TOTAL_TIME = 40;
    const [target, setTarget] = useState(() => kanjiItems[Math.floor(Math.random() * kanjiItems.length)]);
    const [holes, setHoles] = useState(() => Array(9).fill(null));
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [hits, setHits] = useState(0);
    const [whackFx, setWhackFx] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const targetRef = useRef(target);
    const scoreRef = useRef(0);
    useEffect(() => { targetRef.current = target; }, [target]);
    useEffect(() => { scoreRef.current = score; }, [score]);

    const spawnMoles = useCallback((forTarget) => {
        const opts = buildKanjiOptions(forTarget, kanjiItems, fallbackPool, 4);
        const indices = shuffleKanjiList([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, opts.length);
        const nextHoles = Array(9).fill(null);
        indices.forEach((holeIdx, i) => {
            nextHoles[holeIdx] = opts[i];
        });
        setHoles(nextHoles);
    }, [kanjiItems, fallbackPool]);

    useEffect(() => {
        if (finished) return;
        spawnMoles(targetRef.current);
        const popTimer = setInterval(() => {
            spawnMoles(targetRef.current);
        }, 1650);
        return () => clearInterval(popTimer);
    }, [finished, spawnMoles]);

    useEffect(() => {
        if (finished) return;
        const clock = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(clock);
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'whack_a_kanji', scoreRef.current, false));
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(clock);
    }, [finished, lessonKey, soundEnabled]);

    const handleWhack = (idx) => {
        if (finished) return;
        const mole = holes[idx];
        if (!mole) return;

        if (mole.character === target.character) {
            const nextCombo = combo + 1;
            const gained = 100 + (nextCombo - 1) * 25;
            setScore(s => s + gained);
            setCombo(nextCombo);
            setHits(h => h + 1);
            setWhackFx({ idx, ok: true });
            if (soundEnabled) sfxComboHit(nextCombo);
            const nextTarget = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
            setTarget(nextTarget);
            targetRef.current = nextTarget;
            setTimeout(() => {
                setWhackFx(null);
                spawnMoles(nextTarget);
            }, 220);
        } else {
            setCombo(0);
            setScore(s => Math.max(0, s - 30));
            setWhackFx({ idx, ok: false });
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setWhackFx(null), 260);
        }
    };

    const handleRestart = () => {
        const nextT = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        setTarget(nextT);
        targetRef.current = nextT;
        setTimeLeft(TOTAL_TIME);
        setScore(0);
        setCombo(0);
        setHits(0);
        setWhackFx(null);
        setFinished(false);
        spawnMoles(nextT);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Đập Chuột Kanji"
                accent="amber"
                score={`${score}đ`}
                combo={combo}
                timerText={`${timeLeft}s`}
                timerDanger={timeLeft <= 8}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title="Tay Đập Siêu Tốc!"
                    subtitle={`Bạn đã đập trúng ${hits} chữ Kanji trong ${TOTAL_TIME} giây.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Đập trúng', value: hits },
                        { label: 'Thời gian', value: `${TOTAL_TIME}s` },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-between p-3 sm:p-5 gap-3 bg-gradient-to-b from-amber-100 via-emerald-100 to-emerald-200 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/60 select-none overflow-hidden">
                    <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400 rounded-2xl px-5 py-2.5 shadow-md text-center max-w-md w-full shrink-0">
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 block">
                            🔨 Đập chữ Kanji:
                        </span>
                        <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                            {target.clueTitle}
                            {target.clueSub && (
                                <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 ml-1.5">
                                    ({target.clueSub})
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="w-full max-w-md flex-1 min-h-0 grid grid-cols-3 grid-rows-3 gap-2.5 sm:gap-4 max-h-[390px] my-auto">
                        {holes.map((mole, idx) => {
                            const fx = whackFx?.idx === idx ? whackFx : null;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onPointerDown={() => handleWhack(idx)}
                                    className="relative rounded-3xl bg-emerald-500/20 dark:bg-slate-800/70 border-2 border-emerald-400/50 dark:border-slate-700 flex flex-col items-center justify-end p-2 overflow-hidden cursor-pointer touch-manipulation"
                                >
                                    <div className="w-[82%] h-5 rounded-full bg-amber-900/75 dark:bg-slate-950 shadow-inner mb-1" />
                                    {mole && (
                                        <div
                                            className={`absolute inset-x-2 bottom-2.5 top-2 rounded-2xl border-b-4 flex flex-col items-center justify-center shadow-lg transition-transform animate-fade-in ${
                                                fx?.ok
                                                    ? 'bg-emerald-500 border-emerald-700 text-white scale-105'
                                                    : fx && !fx.ok
                                                        ? 'bg-rose-500 border-rose-700 text-white animate-shake'
                                                        : 'bg-amber-400 border-amber-600 text-amber-950 active:scale-95'
                                            }`}
                                        >
                                            <span className="font-japanese font-black text-3xl sm:text-4xl leading-none">
                                                {mole.character}
                                            </span>
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
