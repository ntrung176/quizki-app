import React, { useState, useCallback, useRef } from 'react';
import { sfxDialClick, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { saveKanjiGameBestScore, shuffleKanjiList } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';

export const KanjiMemoryGame = ({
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
    const buildDeck = useCallback(() => {
        const base = shuffleKanjiList(kanjiItems).slice(0, 6);
        while (base.length < 6 && fallbackPool.length > base.length) {
            const extra = fallbackPool.find(f => !base.some(b => b.character === f.character));
            if (!extra) break;
            base.push(extra);
        }
        const pairs = [];
        base.forEach((k, i) => {
            pairs.push({ uid: `k_${i}`, pairId: k.character, kind: 'kanji', label: k.character, sub: '' });
            pairs.push({ uid: `m_${i}`, pairId: k.character, kind: 'sino', label: k.sinoViet, sub: k.clueSub });
        });
        return shuffleKanjiList(pairs);
    }, [kanjiItems, fallbackPool]);

    const [deck, setDeck] = useState(() => buildDeck());
    const [flippedIds, setFlippedIds] = useState([]);
    const [matchedPairIds, setMatchedPairIds] = useState(() => new Set());
    const [moves, setMoves] = useState(0);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });
    const lockRef = useRef(false);

    const totalPairs = Math.floor(deck.length / 2);

    const handleCardTap = (card) => {
        if (finished || lockRef.current) return;
        if (matchedPairIds.has(card.pairId) || flippedIds.includes(card.uid)) return;

        if (soundEnabled) sfxDialClick();
        const nextFlipped = [...flippedIds, card.uid];
        setFlippedIds(nextFlipped);

        if (nextFlipped.length === 2) {
            lockRef.current = true;
            setMoves(m => m + 1);
            const first = deck.find(c => c.uid === nextFlipped[0]);
            const second = deck.find(c => c.uid === nextFlipped[1]);

            if (first && second && first.pairId === second.pairId) {
                const nextMatched = new Set(matchedPairIds);
                nextMatched.add(first.pairId);
                const nextCombo = combo + 1;
                const nextScore = score + 150 + (nextCombo - 1) * 35;
                setMatchedPairIds(nextMatched);
                setCombo(nextCombo);
                setScore(nextScore);
                if (soundEnabled) sfxComboHit(nextCombo);
                setTimeout(() => {
                    setFlippedIds([]);
                    lockRef.current = false;
                    if (nextMatched.size >= totalPairs) {
                        const finalScore = nextScore + Math.max(0, 200 - moves * 10);
                        setScore(finalScore);
                        setFinished(true);
                        if (soundEnabled) sfxVictoryFanfare();
                        setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_memory', finalScore, false));
                    }
                }, 320);
            } else {
                setCombo(0);
                if (soundEnabled) sfxFailThud();
                setTimeout(() => {
                    setFlippedIds([]);
                    lockRef.current = false;
                }, 680);
            }
        }
    };

    const handleRestart = () => {
        lockRef.current = false;
        setDeck(buildDeck());
        setFlippedIds([]);
        setMatchedPairIds(new Set());
        setMoves(0);
        setScore(0);
        setCombo(0);
        setFinished(false);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Lật Cặp Kanji"
                accent="emerald"
                score={`${score}đ`}
                combo={combo}
                progressText={`${matchedPairIds.size}/${totalPairs} cặp`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title="Trí Nhớ Siêu Đẳng!"
                    subtitle={`Bạn đã ghép đủ ${totalPairs} cặp Kanji chỉ trong ${moves} lượt lật.`}
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Số cặp', value: totalPairs },
                        { label: 'Lượt lật', value: moves },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-5 bg-gradient-to-b from-emerald-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/40 overflow-y-auto select-none">
                    <div className="w-full max-w-lg grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        {deck.map(card => {
                            const isMatched = matchedPairIds.has(card.pairId);
                            const isOpen = isMatched || flippedIds.includes(card.uid);
                            return (
                                <button
                                    key={card.uid}
                                    type="button"
                                    onPointerDown={() => handleCardTap(card)}
                                    className={`aspect-[4/5] rounded-2xl border-2 border-b-4 flex flex-col items-center justify-center p-2 transition-all cursor-pointer touch-manipulation ${
                                        isMatched
                                            ? 'bg-emerald-500 border-emerald-700 text-white opacity-85 scale-[0.97]'
                                            : isOpen
                                                ? 'bg-white dark:bg-slate-800 border-emerald-400 text-slate-900 dark:text-white shadow-md'
                                                : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white shadow-sm active:translate-y-0.5'
                                    }`}
                                >
                                    {isOpen ? (
                                        <>
                                            <span className={card.kind === 'kanji'
                                                ? 'font-japanese font-black text-3xl sm:text-4xl leading-none'
                                                : 'font-black text-sm sm:text-base text-center leading-tight uppercase'
                                            }>
                                                {card.label}
                                            </span>
                                            {card.sub && (
                                                <span className={`text-[10px] font-bold mt-1 text-center line-clamp-2 ${isMatched ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                                    {card.sub}
                                                </span>
                                            )}
                                        </>
                                    ) : (
                                        <span className="text-2xl sm:text-3xl font-black opacity-90">漢</span>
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
