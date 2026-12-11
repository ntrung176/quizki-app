import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sfxBrickPop, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

const LANE_STYLES = [
    'bg-cyan-500 border-cyan-300',
    'bg-emerald-500 border-emerald-300',
    'bg-amber-500 border-amber-300',
    'bg-sky-500 border-sky-300',
];

export const KanjiFallingGame = ({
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
    const TOTAL_ROUNDS = Math.min(12, Math.max(kanjiItems.length, 6));
    const MAX_HEARTS = 3;

    const createWave = useCallback(() => {
        const target = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 4);
        return { target, lanes: opts };
    }, [kanjiItems, fallbackPool]);

    const [wave, setWave] = useState(() => createWave());
    const [dropY, setDropY] = useState(4);
    const [roundNum, setRoundNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [caughtCount, setCaughtCount] = useState(0);
    const [flashLane, setFlashLane] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);
    const roundRef = useRef(1);
    const flashRef = useRef(null);

    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);
    useEffect(() => { roundRef.current = roundNum; }, [roundNum]);
    useEffect(() => { flashRef.current = flashLane; }, [flashLane]);

    const handleTapLane = useCallback((idx) => {
        if (finished || flashRef.current) return;
        const chosen = wave.lanes[idx];
        if (!chosen) return;
        const ok = chosen.character === wave.target.character;
        setFlashLane({ idx, ok });
        flashRef.current = { idx, ok };

        if (ok) {
            const nextCombo = combo + 1;
            const speedBonus = Math.max(0, Math.round((80 - dropY) * 0.8));
            const nextScore = score + 110 + speedBonus + (nextCombo - 1) * 25;
            setScore(nextScore);
            setCombo(nextCombo);
            setCaughtCount(c => c + 1);
            if (soundEnabled) sfxBrickPop(nextCombo);
            setTimeout(() => {
                setFlashLane(null);
                flashRef.current = null;
                if (roundRef.current >= TOTAL_ROUNDS) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_falling', nextScore, false));
                } else {
                    setRoundNum(r => r + 1);
                    setWave(createWave());
                    setDropY(4);
                }
            }, 300);
        } else {
            const nextH = heartsRef.current - 1;
            setHearts(nextH);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setFlashLane(null);
                flashRef.current = null;
                if (nextH <= 0) {
                    setFinished(true);
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_falling', scoreRef.current, false));
                } else {
                    setWave(createWave());
                    setDropY(4);
                }
            }, 380);
        }
    }, [finished, wave, combo, dropY, score, soundEnabled, TOTAL_ROUNDS, lessonKey, createWave]);

    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (['1', '2', '3', '4'].includes(e.key)) handleTapLane(Number(e.key) - 1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, handleTapLane]);

    useEffect(() => {
        if (finished || flashLane) return;
        const speed = 0.42 + Math.min(0.28, (roundNum - 1) * 0.03);
        const timer = setInterval(() => {
            setDropY(prev => {
                const ny = prev + speed;
                if (ny >= 84) {
                    const nextH = heartsRef.current - 1;
                    setHearts(nextH);
                    setCombo(0);
                    if (soundEnabled) sfxFailThud();
                    if (nextH <= 0) {
                        setFinished(true);
                        setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_falling', scoreRef.current, false));
                    } else {
                        setWave(createWave());
                    }
                    return 4;
                }
                return ny;
            });
        }, 30);
        return () => clearInterval(timer);
    }, [finished, flashLane, roundNum, soundEnabled, lessonKey, createWave]);

    const handleRestart = () => {
        setWave(createWave());
        setDropY(4);
        setRoundNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setCaughtCount(0);
        setFlashLane(null);
        flashRef.current = null;
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Hứng Sao Kanji"
                accent="cyan"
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
                    title={hearts > 0 ? 'Bậc Thầy Hứng Sao!' : 'Sao rơi mất rồi!'}
                    subtitle={`Bạn đã chạm hứng thành công ${caughtCount}/${TOTAL_ROUNDS} ngôi sao Kanji.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Sao đã hứng', value: caughtCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-cyan-950 select-none overflow-hidden">
                    <div className="p-2.5 sm:p-3 flex justify-center shrink-0">
                        <div className="bg-slate-800/95 border-2 border-cyan-400 rounded-2xl px-5 py-2 text-center shadow-lg max-w-md w-full">
                            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 block">
                                ⭐ Chạm làn có chữ Kanji:
                            </span>
                            <div className="text-lg sm:text-xl font-black text-white leading-tight">
                                {wave.target.clueTitle}
                                {wave.target.clueSub && (
                                    <span className="text-xs sm:text-sm font-bold text-slate-400 ml-1.5">
                                        ({wave.target.clueSub})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="relative flex-1 min-h-0 w-full max-w-xl mx-auto grid grid-cols-4 gap-1.5 sm:gap-2.5 px-2 pb-3 touch-none">
                        {wave.lanes.map((item, idx) => {
                            const isFlashed = flashLane?.idx === idx;
                            return (
                                <button
                                    key={`${item.character}_${idx}`}
                                    type="button"
                                    onPointerDown={() => handleTapLane(idx)}
                                    className="relative h-full rounded-2xl bg-slate-800/50 border border-slate-700/80 active:bg-cyan-500/20 overflow-hidden cursor-pointer touch-manipulation"
                                >
                                    <div className="pointer-events-none absolute bottom-[12%] inset-x-0 h-1 bg-rose-500/40" />
                                    <div
                                        style={{ top: `${dropY}%` }}
                                        className={`pointer-events-none absolute inset-x-1.5 h-20 sm:h-24 rounded-2xl border-2 border-b-4 text-white flex flex-col items-center justify-center shadow-xl transition-colors ${
                                            isFlashed
                                                ? (flashLane.ok ? 'bg-emerald-500 border-emerald-200 scale-105' : 'bg-rose-500 border-rose-200')
                                                : LANE_STYLES[idx % LANE_STYLES.length]
                                        }`}
                                    >
                                        <span className="font-japanese font-black text-3xl sm:text-4xl leading-none drop-shadow-xs">
                                            {item.character}
                                        </span>
                                    </div>
                                    <span className="pointer-events-none absolute bottom-2 inset-x-0 text-center text-[10px] font-mono font-black text-slate-400">
                                        {idx + 1}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
