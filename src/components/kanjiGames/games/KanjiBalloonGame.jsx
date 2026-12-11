import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sfxBrickPop, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

const BALLOON_COLORS = [
    'bg-sky-500 border-sky-200',
    'bg-rose-500 border-rose-200',
    'bg-emerald-500 border-emerald-200',
    'bg-amber-500 border-amber-200',
];

export const KanjiBalloonGame = ({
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
        const balloons = opts.map((k, idx) => ({
            uid: `${k.character}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            kanji: k,
            x: 15 + idx * 23,
            y: 88 + (idx % 2) * 10,
            speed: 0.24 + (idx % 3) * 0.04,
            color: BALLOON_COLORS[idx % BALLOON_COLORS.length],
            popped: false,
        }));
        return { target, balloons };
    }, [kanjiItems, fallbackPool]);

    const [wave, setWave] = useState(() => createWave());
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [poppedCount, setPoppedCount] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const roundRef = useRef(1);
    const lockRef = useRef(false);

    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { roundRef.current = roundNum; }, [roundNum]);

    useEffect(() => {
        if (finished) return;
        const timer = setInterval(() => {
            if (lockRef.current) return;
            setWave(prev => ({
                ...prev,
                balloons: prev.balloons.map(b => {
                    if (b.popped) return b;
                    let ny = b.y - b.speed;
                    if (ny < -8) ny = 98;
                    return { ...b, y: ny };
                }),
            }));
        }, 30);
        return () => clearInterval(timer);
    }, [finished]);

    const handlePop = (balloon) => {
        if (finished || lockRef.current || balloon.popped) return;
        setWave(prev => ({
            ...prev,
            balloons: prev.balloons.map(b => b.uid === balloon.uid ? { ...b, popped: true } : b),
        }));

        if (balloon.kanji.character === wave.target.character) {
            lockRef.current = true;
            const nextCombo = combo + 1;
            const nextScore = score + 125 + (nextCombo - 1) * 30;
            setScore(nextScore);
            setCombo(nextCombo);
            setPoppedCount(c => c + 1);
            if (soundEnabled) sfxBrickPop(nextCombo);
            setTimeout(() => {
                lockRef.current = false;
                if (roundRef.current >= TOTAL_ROUNDS) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_balloon', nextScore, false));
                } else {
                    setRoundNum(r => r + 1);
                    setWave(createWave());
                }
            }, 340);
        } else {
            const nextH = heartsRef.current - 1;
            setHearts(nextH);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            if (nextH <= 0) {
                lockRef.current = true;
                setTimeout(() => {
                    setFinished(true);
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_balloon', scoreRef.current, false));
                }, 360);
            }
        }
    };

    const handleRestart = () => {
        lockRef.current = false;
        setWave(createWave());
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setPoppedCount(0);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Bắn Bóng Kanji"
                accent="sky"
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
                    title={hearts > 0 ? 'Xạ Thủ Bóng Bay!' : 'Hết lượt rồi!'}
                    subtitle={`Bạn đã bắn nổ chuẩn xác ${poppedCount}/${TOTAL_ROUNDS} bóng Kanji.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Bóng đã nổ', value: poppedCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 min-h-0 w-full overflow-hidden select-none touch-none bg-gradient-to-b from-sky-300 via-sky-100 to-cyan-100 dark:from-slate-950 dark:via-sky-950 dark:to-slate-900">
                    <div className="relative z-20 flex justify-center pt-3 px-3 pointer-events-none">
                        <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-sky-400 rounded-2xl px-5 py-2 shadow-md text-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 dark:text-sky-400 block">
                                🎈 Chạm nổ bóng mang chữ:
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

                    {wave.balloons.filter(b => !b.popped).map(b => (
                        <button
                            key={b.uid}
                            type="button"
                            onPointerDown={() => handlePop(b)}
                            style={{ left: `${b.x}%`, top: `${b.y}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center cursor-pointer active:scale-90 touch-manipulation"
                        >
                            <div className={`w-20 h-24 sm:w-24 sm:h-28 rounded-[50%] border-3 shadow-xl flex items-center justify-center text-white ${b.color}`}>
                                <span className="font-japanese font-black text-3xl sm:text-4xl drop-shadow-sm">
                                    {b.kanji.character}
                                </span>
                            </div>
                            <div className="w-0.5 h-8 bg-slate-500/60" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
