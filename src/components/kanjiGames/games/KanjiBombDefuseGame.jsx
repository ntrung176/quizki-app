import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Scissors } from 'lucide-react';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

const WIRE_STYLES = [
    { bg: 'bg-emerald-500 border-emerald-700 hover:bg-emerald-400' },
    { bg: 'bg-sky-500 border-sky-700 hover:bg-sky-400' },
    { bg: 'bg-amber-500 border-amber-700 hover:bg-amber-400' },
    { bg: 'bg-rose-500 border-rose-700 hover:bg-rose-400' },
];

export const KanjiBombDefuseGame = ({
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
    const TOTAL_BOMBS = Math.min(10, Math.max(kanjiItems.length, 6));
    const MAX_HEARTS = 3;
    const SECONDS_PER_BOMB = 10;

    const createBomb = useCallback(() => {
        const target = kanjiItems[Math.floor(Math.random() * kanjiItems.length)];
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 4);
        return { target, wires: opts };
    }, [kanjiItems, fallbackPool]);

    const [bomb, setBomb] = useState(() => createBomb());
    const [bombNum, setBombNum] = useState(1);
    const [timeLeft, setTimeLeft] = useState(SECONDS_PER_BOMB);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [defusedCount, setDefusedCount] = useState(0);
    const [cutState, setCutState] = useState(null);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });
    const scoreRef = useRef(0);
    const heartsRef = useRef(MAX_HEARTS);

    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { heartsRef.current = hearts; }, [hearts]);

    useEffect(() => {
        if (finished || cutState) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    const nextH = heartsRef.current - 1;
                    setHearts(nextH);
                    setCombo(0);
                    if (soundEnabled) sfxFailThud();
                    if (nextH <= 0) {
                        setFinished(true);
                        setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_bomb_defuse', scoreRef.current, false));
                    } else {
                        setBomb(createBomb());
                    }
                    return SECONDS_PER_BOMB;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [finished, cutState, createBomb, lessonKey, soundEnabled]);

    const handleCutWire = (opt, idx) => {
        if (finished || cutState) return;
        const ok = opt.character === bomb.target.character;
        setCutState({ idx, ok });

        if (ok) {
            const nextCombo = combo + 1;
            const timeBonus = timeLeft * 15;
            const nextScore = score + 120 + timeBonus + (nextCombo - 1) * 25;
            setScore(nextScore);
            setCombo(nextCombo);
            setDefusedCount(c => c + 1);
            if (soundEnabled) sfxComboHit(nextCombo);
            setTimeout(() => {
                setCutState(null);
                if (bombNum >= TOTAL_BOMBS) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_bomb_defuse', nextScore, false));
                } else {
                    setBombNum(n => n + 1);
                    setTimeLeft(SECONDS_PER_BOMB);
                    setBomb(createBomb());
                }
            }, 380);
        } else {
            const nextH = hearts - 1;
            setHearts(nextH);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setCutState(null);
                if (nextH <= 0) {
                    setFinished(true);
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_bomb_defuse', scoreRef.current, false));
                } else {
                    setTimeLeft(SECONDS_PER_BOMB);
                    setBomb(createBomb());
                }
            }, 460);
        }
    };

    const handleRestart = () => {
        setBomb(createBomb());
        setBombNum(1);
        setTimeLeft(SECONDS_PER_BOMB);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setDefusedCount(0);
        setCutState(null);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Gỡ Mìn Kanji"
                accent="orange"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                timerText={`00:${String(timeLeft).padStart(2, '0')}`}
                timerDanger={timeLeft <= 3}
                progressText={`Quả ${bombNum}/${TOTAL_BOMBS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Chuyên Gia Gỡ Mìn!' : 'BÙM! Hết tim rồi!'}
                    subtitle={`Bạn đã vô hiệu hóa an toàn ${defusedCount}/${TOTAL_BOMBS} quả mìn Kanji.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Đã gỡ', value: defusedCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 sm:p-5 gap-4 bg-gradient-to-b from-slate-900 via-slate-950 to-orange-950/60 select-none overflow-y-auto">
                    <div className="w-full max-w-md bg-slate-800 border-4 border-orange-500/80 rounded-3xl p-5 shadow-2xl text-center space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-wider text-orange-400">
                                💣 CẮT ĐÚNG DÂY HÁN VIỆT
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-sm ${
                                timeLeft <= 3 ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-950 text-rose-400'
                            }`}>
                                00:{String(timeLeft).padStart(2, '0')}
                            </span>
                        </div>
                        <div className="py-4 rounded-2xl bg-slate-950 border border-slate-700">
                            <div className="font-japanese font-black text-7xl sm:text-8xl text-amber-300 leading-none">
                                {bomb.target.character}
                            </div>
                        </div>
                    </div>

                    <div className="w-full max-w-md grid grid-cols-2 gap-2.5 sm:gap-3">
                        {bomb.wires.map((opt, idx) => {
                            const style = WIRE_STYLES[idx % WIRE_STYLES.length];
                            const isCut = cutState?.idx === idx;
                            return (
                                <button
                                    key={`${opt.character}_${idx}`}
                                    type="button"
                                    onPointerDown={() => handleCutWire(opt, idx)}
                                    className={`p-3.5 sm:p-4 rounded-2xl border-b-4 text-white font-black transition-all active:translate-y-0.5 active:border-b-0 flex flex-col items-center justify-center gap-1 cursor-pointer touch-manipulation shadow-lg ${
                                        isCut
                                            ? (cutState.ok ? 'bg-emerald-500 border-emerald-700 scale-105' : 'bg-rose-600 border-rose-800 animate-shake')
                                            : style.bg
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5 text-base sm:text-lg uppercase">
                                        <Scissors className="w-4 h-4 shrink-0" />
                                        <span>{opt.sinoViet}</span>
                                    </div>
                                    {opt.clueSub && (
                                        <span className="text-[11px] font-bold text-white/85 line-clamp-1">
                                            {opt.clueSub}
                                        </span>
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
