import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sfxSplash, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

const FISH_COLORS = [
    'bg-orange-500 border-orange-200',
    'bg-emerald-500 border-emerald-200',
    'bg-amber-500 border-amber-200',
    'bg-rose-500 border-rose-200',
];

export const KanjiFishingGame = ({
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
    const TOTAL_CATCH = Math.min(10, Math.max(kanjiItems.length, 6));
    const MAX_HEARTS = 3;

    const createPond = useCallback(() => {
        const target = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 4);
        const fish = opts.map((k, i) => ({
            uid: `${k.character}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            kanji: k,
            x: 16 + i * 21,
            y: 32 + i * 16,
            dir: i % 2 === 0 ? 1 : -1,
            speed: 0.22 + (i % 3) * 0.06,
            color: FISH_COLORS[i % FISH_COLORS.length],
            caught: false,
        }));
        return { target, fish };
    }, [kanjiItems, fallbackPool]);

    const [pond, setPond] = useState(() => createPond());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [caughtCount, setCaughtCount] = useState(0);
    const [castLine, setCastLine] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });
    const scoreRef = useRef(0);
    useEffect(() => { scoreRef.current = score; }, [score]);

    useEffect(() => {
        if (finished) return;
        const timer = setInterval(() => {
            setPond(prev => ({
                ...prev,
                fish: prev.fish.map(f => {
                    if (f.caught) return f;
                    let nx = f.x + f.dir * f.speed;
                    let ndir = f.dir;
                    if (nx > 86) { nx = 86; ndir = -1; }
                    if (nx < 14) { nx = 14; ndir = 1; }
                    return { ...f, x: nx, dir: ndir };
                }),
            }));
        }, 30);
        return () => clearInterval(timer);
    }, [finished]);

    const handleCatchFish = (fishObj) => {
        if (finished || castLine || fishObj.caught) return;
        const ok = fishObj.kanji.character === pond.target.character;
        setCastLine({ x: fishObj.x, y: fishObj.y, ok });
        if (soundEnabled) sfxSplash();

        if (ok) {
            const nextCombo = combo + 1;
            const nextScore = score + 130 + (nextCombo - 1) * 30;
            setScore(nextScore);
            setCombo(nextCombo);
            setCaughtCount(c => c + 1);
            setPond(prev => ({
                ...prev,
                fish: prev.fish.map(f => f.uid === fishObj.uid ? { ...f, caught: true } : f),
            }));
            if (soundEnabled) sfxComboHit(nextCombo);
            setTimeout(() => {
                setCastLine(null);
                if (roundNum >= TOTAL_CATCH) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_fishing', nextScore, false));
                } else {
                    setRoundNum(r => r + 1);
                    setPond(createPond());
                }
            }, 420);
        } else {
            const nextH = hearts - 1;
            setHearts(nextH);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setCastLine(null);
                if (nextH <= 0) {
                    setFinished(true);
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_fishing', scoreRef.current, false));
                }
            }, 420);
        }
    };

    const handleRestart = () => {
        setPond(createPond());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setCaughtCount(0);
        setCastLine(null);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Câu Cá Kanji"
                accent="sky"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Cá ${roundNum}/${TOTAL_CATCH}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Cần Thủ Đại Tài!' : 'Cá chạy mất rồi!'}
                    subtitle={`Bạn đã câu trúng ${caughtCount}/${TOTAL_CATCH} chú cá Hán tự.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Cá câu được', value: caughtCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden select-none touch-none bg-gradient-to-b from-sky-200 via-cyan-400 to-sky-700 dark:from-slate-900 dark:via-cyan-950 dark:to-slate-950">
                    <div className="relative z-20 flex justify-center pt-3 px-3 pointer-events-none">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-sky-400 rounded-2xl px-5 py-2 shadow-md text-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-400 block">
                                🎣 Chạm câu cá mang chữ:
                            </span>
                            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                                {pond.target.clueTitle}
                                {pond.target.clueSub && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 ml-1.5">
                                        ({pond.target.clueSub})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="relative flex-1 w-full">
                        {castLine && (
                            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-30">
                                <line x1="50" y1="0" x2={castLine.x} y2={castLine.y} stroke="#FEF08A" strokeWidth="0.7" />
                            </svg>
                        )}

                        {pond.fish.filter(f => !f.caught).map(fish => (
                            <button
                                key={fish.uid}
                                type="button"
                                onPointerDown={() => handleCatchFish(fish)}
                                style={{ left: `${fish.x}%`, top: `${fish.y}%` }}
                                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer active:scale-90 touch-manipulation"
                            >
                                <div className={`px-4 py-2.5 sm:px-5 sm:py-3 rounded-full border-3 text-white shadow-xl flex items-center gap-1.5 ${fish.color}`}>
                                    <span className="text-lg sm:text-xl">{fish.dir > 0 ? '🐟' : '🐠'}</span>
                                    <span className="font-japanese font-black text-2xl sm:text-3xl leading-none drop-shadow-2xs">
                                        {fish.kanji.character}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
