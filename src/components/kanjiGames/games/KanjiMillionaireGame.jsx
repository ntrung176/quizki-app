import React, { useState, useCallback } from 'react';
import { Lightbulb, Sparkles } from 'lucide-react';
import { sfxComboHit, sfxGoldClink, sfxFailThud, sfxVictoryFanfare } from '../../vocabGames/gameAudioEngine';
import { GameHudBar, GameResultView } from '../../vocabGames/GameShell';
import { buildKanjiOptions, saveKanjiGameBestScore } from '../kanjiGameUtils';

const BACK_LABEL = 'Quay lại luyện tập';
const PRIZE_LADDER = [100, 200, 300, 500, 1000, 1500, 2000, 3000, 5000, 10000];

export const KanjiMillionaireGame = ({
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
    const TOTAL_STEPS = Math.min(PRIZE_LADDER.length, Math.max(kanjiItems.length, 6));

    const buildQuestion = useCallback((stepIdx) => {
        const target = kanjiItems[stepIdx % kanjiItems.length];
        const askKanji = stepIdx % 2 === 1;
        const opts = buildKanjiOptions(target, kanjiItems, fallbackPool, 4);
        return { target, askKanji, options: opts };
    }, [kanjiItems, fallbackPool]);

    const [stepIdx, setStepIdx] = useState(0);
    const [q, setQ] = useState(() => buildQuestion(0));
    const [hiddenSet, setHiddenSet] = useState(() => new Set());
    const [used5050, setUsed5050] = useState(false);
    const [usedHint, setUsedHint] = useState(false);
    const [hintVisible, setHintVisible] = useState(false);
    const [pickedIdx, setPickedIdx] = useState(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [wonAll, setWonAll] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const handleUse5050 = () => {
        if (used5050 || pickedIdx !== null || finished) return;
        const wrongIndices = q.options
            .map((o, idx) => ({ o, idx }))
            .filter(x => x.o.character !== q.target.character)
            .map(x => x.idx)
            .slice(0, 2);
        setHiddenSet(new Set(wrongIndices));
        setUsed5050(true);
        if (soundEnabled) sfxGoldClink();
    };

    const handleUseHint = () => {
        if (usedHint || pickedIdx !== null || finished) return;
        setHintVisible(true);
        setUsedHint(true);
        if (soundEnabled) sfxGoldClink();
    };

    const handlePick = (opt, idx) => {
        if (pickedIdx !== null || finished || hiddenSet.has(idx)) return;
        setPickedIdx(idx);
        const ok = opt.character === q.target.character;

        if (ok) {
            const prize = PRIZE_LADDER[stepIdx] || (stepIdx + 1) * 500;
            setScore(prize);
            if (soundEnabled) sfxComboHit(stepIdx + 1);
            setTimeout(() => {
                setPickedIdx(null);
                setHiddenSet(new Set());
                setHintVisible(false);
                if (stepIdx + 1 >= TOTAL_STEPS) {
                    setWonAll(true);
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_millionaire', prize, false));
                } else {
                    const next = stepIdx + 1;
                    setStepIdx(next);
                    setQ(buildQuestion(next));
                }
            }, 620);
        } else {
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setFinished(true);
                setBestResult(saveKanjiGameBestScore(lessonKey, 'kanji_millionaire', score, false));
            }, 900);
        }
    };

    const handleRestart = () => {
        setStepIdx(0);
        setQ(buildQuestion(0));
        setHiddenSet(new Set());
        setUsed5050(false);
        setUsedHint(false);
        setHintVisible(false);
        setPickedIdx(null);
        setScore(0);
        setWonAll(false);
        setFinished(false);
    };

    const currentPrize = PRIZE_LADDER[stepIdx] || 1000;

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Triệu Phú Kanji"
                accent="amber"
                score={`${score}đ`}
                progressText={`Câu ${stepIdx + 1}/${TOTAL_STEPS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />
            {finished ? (
                <GameResultView
                    title={wonAll ? '🏆 Triệu Phú Hán Tự!' : 'Dừng bước đáng tiếc!'}
                    subtitle={wonAll ? 'Bạn đã xuất sắc vượt qua tất cả mốc câu hỏi!' : `Bạn dừng lại ở mốc câu ${stepIdx + 1}/${TOTAL_STEPS}.`}
                    primaryStatLabel="Mốc thưởng đạt được"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Câu đã vượt', value: wonAll ? TOTAL_STEPS : stepIdx },
                        { label: 'Tổng mốc', value: TOTAL_STEPS },
                    ]}
                    backLabel={BACK_LABEL}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 sm:p-5 gap-3 sm:gap-4 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-950 select-none overflow-y-auto">
                    <div className="w-full max-w-lg flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={used5050 || pickedIdx !== null}
                                onPointerDown={handleUse5050}
                                className={`px-3 py-1.5 rounded-xl font-black text-xs border-b-3 transition-all cursor-pointer ${
                                    used5050
                                        ? 'bg-slate-800 border-slate-900 text-slate-500 line-through opacity-50'
                                        : 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-slate-950 active:translate-y-0.5'
                                }`}
                            >
                                50:50
                            </button>
                            <button
                                type="button"
                                disabled={usedHint || pickedIdx !== null}
                                onPointerDown={handleUseHint}
                                className={`px-3 py-1.5 rounded-xl font-black text-xs border-b-3 flex items-center gap-1 transition-all cursor-pointer ${
                                    usedHint
                                        ? 'bg-slate-800 border-slate-900 text-slate-500 line-through opacity-50'
                                        : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white active:translate-y-0.5'
                                }`}
                            >
                                <Lightbulb className="w-3.5 h-3.5" /> Gợi ý
                            </button>
                        </div>
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono font-black text-xs">
                            <Sparkles className="w-3.5 h-3.5" /> Mốc {currentPrize}đ
                        </span>
                    </div>

                    <div className="w-full max-w-lg bg-slate-900/95 border-2 border-amber-400/70 rounded-3xl p-5 sm:p-7 text-center shadow-2xl space-y-2">
                        {q.askKanji ? (
                            <>
                                <div className="text-3xl sm:text-4xl font-black text-amber-300 uppercase">
                                    {q.target.sinoViet}
                                </div>
                                {q.target.clueSub && (
                                    <div className="text-sm sm:text-base font-bold text-slate-300">
                                        {q.target.clueSub}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="font-japanese font-black text-7xl sm:text-8xl text-white leading-none py-2">
                                {q.target.character}
                            </div>
                        )}
                        {hintVisible && (
                            <div className="mt-2 px-3 py-1.5 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs font-bold">
                                💡 Gợi ý: {q.target.readingHint || q.target.meaning}
                            </div>
                        )}
                    </div>

                    <div className="w-full max-w-lg grid grid-cols-2 gap-2.5 sm:gap-3">
                        {q.options.map((opt, idx) => {
                            const letter = ['A', 'B', 'C', 'D'][idx];
                            const isHidden = hiddenSet.has(idx);
                            const isPicked = pickedIdx === idx;
                            const isRight = opt.character === q.target.character;

                            let cls = 'bg-slate-900 border-sky-500/60 hover:border-amber-400 text-white';
                            if (pickedIdx !== null) {
                                if (isRight) cls = 'bg-emerald-500 border-emerald-300 text-white scale-[1.02]';
                                else if (isPicked) cls = 'bg-rose-500 border-rose-300 text-white';
                                else cls = 'bg-slate-900/60 border-slate-800 text-slate-500';
                            }

                            return (
                                <button
                                    key={`${opt.character}_${idx}`}
                                    type="button"
                                    disabled={isHidden || pickedIdx !== null}
                                    onPointerDown={() => handlePick(opt, idx)}
                                    className={`p-3.5 sm:p-4 rounded-2xl border-2 border-b-4 flex items-center gap-2.5 transition-all cursor-pointer touch-manipulation ${
                                        isHidden ? 'opacity-15 pointer-events-none bg-slate-900 border-slate-800' : cls
                                    }`}
                                >
                                    <span className="w-7 h-7 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
                                        {letter}
                                    </span>
                                    <div className="text-left min-w-0 flex-1">
                                        {q.askKanji ? (
                                            <span className="font-japanese font-black text-2xl sm:text-3xl leading-none block">
                                                {opt.character}
                                            </span>
                                        ) : (
                                            <>
                                                <span className="font-black text-sm sm:text-base uppercase block truncate">
                                                    {opt.sinoViet}
                                                </span>
                                                {opt.clueSub && (
                                                    <span className="text-[10.5px] opacity-80 block truncate">
                                                        {opt.clueSub}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
