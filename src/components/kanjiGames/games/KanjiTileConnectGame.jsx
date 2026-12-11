import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sfxDialClick, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { saveKanjiGameBestScore, shuffleKanjiList } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

export const KanjiTileConnectGame = ({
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
    const createBoard = useCallback(() => {
        const base = shuffleKanjiList(kanjiItems).slice(0, 6);
        while (base.length < 6 && fallbackPool.length > base.length) {
            const extra = fallbackPool.find(f => !base.some(b => b.character === f.character));
            if (!extra) break;
            base.push(extra);
        }
        const leftCol = shuffleKanjiList(base.map(k => ({
            uid: `L_${k.character}`,
            pairId: k.character,
            side: 'left',
            text: k.character,
        })));
        const rightCol = shuffleKanjiList(base.map(k => ({
            uid: `R_${k.character}`,
            pairId: k.character,
            side: 'right',
            text: k.sinoViet,
            sub: k.clueSub,
        })));
        return { leftCol, rightCol, total: base.length };
    }, [kanjiItems, fallbackPool]);

    const [board, setBoard] = useState(() => createBoard());
    const [round, setRound] = useState(1);
    const [selected, setSelected] = useState(null);
    const [cleared, setCleared] = useState(() => new Set());
    const [wrongPair, setWrongPair] = useState([]);
    const [timeLeft, setTimeLeft] = useState(45);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [pairsMatched, setPairsMatched] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });
    const scoreRef = useRef(0);
    useEffect(() => { scoreRef.current = score; }, [score]);

    useEffect(() => {
        if (finished) return;
        const t = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(t);
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_tile_connect', scoreRef.current, false));
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(t);
    }, [finished, lessonKey, soundEnabled]);

    const handleTileTap = (tile) => {
        if (finished || cleared.has(tile.pairId)) return;
        if (!selected) {
            setSelected(tile);
            if (soundEnabled) sfxDialClick();
            return;
        }
        if (selected.uid === tile.uid) {
            setSelected(null);
            return;
        }
        if (selected.side === tile.side) {
            setSelected(tile);
            if (soundEnabled) sfxDialClick();
            return;
        }

        if (selected.pairId === tile.pairId) {
            const nextCleared = new Set(cleared);
            nextCleared.add(tile.pairId);
            const nextCombo = combo + 1;
            const nextScore = score + 110 + (nextCombo - 1) * 20;
            setCleared(nextCleared);
            setSelected(null);
            setCombo(nextCombo);
            setScore(nextScore);
            setPairsMatched(p => p + 1);
            if (soundEnabled) sfxComboHit(nextCombo);

            if (nextCleared.size >= board.total) {
                setTimeout(() => {
                    setRound(r => r + 1);
                    setCleared(new Set());
                    setBoard(createBoard());
                }, 280);
            }
        } else {
            setWrongPair([selected.uid, tile.uid]);
            setSelected(null);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setWrongPair([]), 320);
        }
    };

    const handleRestart = () => {
        setBoard(createBoard());
        setRound(1);
        setSelected(null);
        setCleared(new Set());
        setWrongPair([]);
        setTimeLeft(45);
        setScore(0);
        setCombo(0);
        setPairsMatched(0);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Nối Cặp Kanji"
                accent="teal"
                score={`${score}đ`}
                combo={combo}
                timerText={`${timeLeft}s`}
                timerDanger={timeLeft <= 8}
                progressText={`Bảng ${round}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title="Cao Thủ Nối Cặp!"
                    subtitle={`Bạn đã nối chuẩn xác ${pairsMatched} cặp Kanji liên tiếp.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Cặp đã nối', value: pairsMatched },
                        { label: 'Số bảng', value: round },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-5 bg-gradient-to-b from-teal-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/40 overflow-y-auto select-none">
                    <div className="w-full max-w-xl grid grid-cols-2 gap-3 sm:gap-5">
                        <div className="space-y-2">
                            {board.leftCol.map(tile => {
                                const isDone = cleared.has(tile.pairId);
                                const isSel = selected?.uid === tile.uid;
                                const isErr = wrongPair.includes(tile.uid);
                                return (
                                    <button
                                        key={tile.uid}
                                        type="button"
                                        disabled={isDone}
                                        onPointerDown={() => handleTileTap(tile)}
                                        className={`w-full h-14 sm:h-16 rounded-2xl border-2 border-b-4 font-japanese font-black text-2xl sm:text-3xl flex items-center justify-center transition-all cursor-pointer touch-manipulation ${
                                            isDone
                                                ? 'opacity-20 scale-95 bg-emerald-100 dark:bg-emerald-950 border-emerald-300'
                                                : isErr
                                                    ? 'bg-rose-500 border-rose-700 text-white animate-shake'
                                                    : isSel
                                                        ? 'bg-teal-500 border-teal-700 text-white scale-[1.02] shadow-md'
                                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white active:translate-y-0.5'
                                        }`}
                                    >
                                        {tile.text}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="space-y-2">
                            {board.rightCol.map(tile => {
                                const isDone = cleared.has(tile.pairId);
                                const isSel = selected?.uid === tile.uid;
                                const isErr = wrongPair.includes(tile.uid);
                                return (
                                    <button
                                        key={tile.uid}
                                        type="button"
                                        disabled={isDone}
                                        onPointerDown={() => handleTileTap(tile)}
                                        className={`w-full h-14 sm:h-16 px-2.5 rounded-2xl border-2 border-b-4 flex flex-col items-center justify-center transition-all cursor-pointer touch-manipulation ${
                                            isDone
                                                ? 'opacity-20 scale-95 bg-emerald-100 dark:bg-emerald-950 border-emerald-300'
                                                : isErr
                                                    ? 'bg-rose-500 border-rose-700 text-white animate-shake'
                                                    : isSel
                                                        ? 'bg-sky-500 border-sky-700 text-white scale-[1.02] shadow-md'
                                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white active:translate-y-0.5'
                                        }`}
                                    >
                                        <span className="font-black text-sm sm:text-base uppercase leading-tight truncate max-w-full">
                                            {tile.text}
                                        </span>
                                        {tile.sub && (
                                            <span className={`text-[10.5px] font-bold truncate max-w-full ${isSel || isErr ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'}`}>
                                                {tile.sub}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
