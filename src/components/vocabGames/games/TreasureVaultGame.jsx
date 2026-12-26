import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Volume2, Lightbulb, Delete, Sparkles, Keyboard } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxDialClick, sfxGoldClink, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { shuffleList, getDecoyCharsForTarget, matchesCardInput, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 10: MỞ KHÓA KHO BÁU (Explorer Brass Safe Cracker!)
 * ========================================================================== */
const createVaultPuzzle = (card) => {
    const chars = [...card.spellTarget];
    const decoyCount = chars.length <= 3 ? 4 : chars.length <= 6 ? 3 : 2;
    const decoys = getDecoyCharsForTarget(card.spellTarget, decoyCount);
    const tiles = shuffleList([
        ...chars.map((ch, idx) => ({ uid: `c_${idx}_${ch}`, char: ch, isTarget: true })),
        ...decoys.map((ch, idx) => ({ uid: `d_${idx}_${ch}`, char: ch, isTarget: false })),
    ]);
    return {
        card,
        targetChars: chars,
        tiles,
    };
};

export const TreasureVaultGame = ({
    cards,
    folderId,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_VAULTS = Math.min(8, Math.max(cards.length, 4));
    const MAX_HEARTS = 3;

    const createVaultQueue = useCallback(() => {
        const list = [];
        const base = shuffleList(cards);
        for (let i = 0; i < TOTAL_VAULTS; i++) {
            list.push(base[i % base.length]);
        }
        return list;
    }, [cards, TOTAL_VAULTS]);

    const [queue, setQueue] = useState(() => createVaultQueue());
    const [vaultIdx, setVaultIdx] = useState(0);
    const [puzzle, setPuzzle] = useState(() => createVaultPuzzle(queue[0]));
    const [pickedIds, setPickedIds] = useState([]);
    const [dialAngle, setDialAngle] = useState(0);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [crackedCount, setCrackedCount] = useState(0);
    const [status, setStatus] = useState('idle'); // idle | cracked | wrong
    const [typedCode, setTypedCode] = useState('');
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });
    const codeInputRef = useRef(null);

    const handleRestart = () => {
        const nextQ = createVaultQueue();
        setQueue(nextQ);
        setVaultIdx(0);
        setPuzzle(createVaultPuzzle(nextQ[0]));
        setPickedIds([]);
        setTypedCode('');
        setDialAngle(0);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setCrackedCount(0);
        setStatus('idle');
        setFinished(false);
    };

    const advanceToNextVault = (nextScore) => {
        if (vaultIdx + 1 >= TOTAL_VAULTS) {
            setFinished(true);
            if (soundEnabled) sfxVictoryFanfare();
            setBestResult(saveGameBestScore(folderId, 'treasure_vault', nextScore, false));
        } else {
            const nextIdx = vaultIdx + 1;
            setVaultIdx(nextIdx);
            setPuzzle(createVaultPuzzle(queue[nextIdx]));
            setPickedIds([]);
            setTypedCode('');
            setStatus('idle');
        }
    };

    const triggerVaultCracked = (typingBonus = 0) => {
        const nextCombo = combo + 1;
        const nextScore = score + 180 + (nextCombo - 1) * 40 + typingBonus;
        setScore(nextScore);
        setCombo(nextCombo);
        setCrackedCount(c => c + 1);
        setDialAngle(prev => prev + 180);
        setStatus('cracked');
        if (soundEnabled) {
            sfxGoldClink();
            speakJapanese(puzzle.card.rawCard);
        }
        setTimeout(() => advanceToNextVault(nextScore), 850);
    };

    const triggerVaultFail = () => {
        const nextHearts = hearts - 1;
        setHearts(nextHearts);
        setCombo(0);
        setStatus('wrong');
        if (soundEnabled) sfxFailThud();
        setTimeout(() => {
            if (nextHearts <= 0) {
                setFinished(true);
                setBestResult(saveGameBestScore(folderId, 'treasure_vault', score, false));
            } else {
                setPickedIds([]);
                setTypedCode('');
                setStatus('idle');
            }
        }, 520);
    };

    const handleTapTile = (tile) => {
        if (finished || status !== 'idle') return;
        if (pickedIds.includes(tile.uid)) return;

        const nextPicked = [...pickedIds, tile.uid];
        setPickedIds(nextPicked);
        setDialAngle(prev => prev + 45);
        if (soundEnabled) sfxDialClick();

        if (nextPicked.length === puzzle.targetChars.length) {
            const builtWord = nextPicked
                .map(uid => puzzle.tiles.find(t => t.uid === uid)?.char || '')
                .join('');

            if (builtWord === puzzle.card.spellTarget) {
                triggerVaultCracked(0);
            } else {
                triggerVaultFail();
            }
        }
    };

    const handleSubmitTypedCode = (e) => {
        e.preventDefault();
        if (finished || status !== 'idle' || !typedCode.trim()) return;
        if (matchesCardInput(typedCode, puzzle.card)) {
            triggerVaultCracked(50);
        } else {
            triggerVaultFail();
        }
    };

    const handleUndoLast = useCallback(() => {
        if (status !== 'idle' || pickedIds.length === 0) return;
        setPickedIds(prev => prev.slice(0, -1));
        setDialAngle(prev => prev - 45);
        if (soundEnabled) sfxDialClick();
    }, [status, pickedIds.length, soundEnabled]);

    // Allow Backspace outside input to undo last brass tile cleanly
    useEffect(() => {
        const onKey = (e) => {
            if (finished || e.target.tagName === 'INPUT') return;
            if (e.key === 'Backspace') {
                e.preventDefault();
                handleUndoLast();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, handleUndoLast]);

    const handleHintNextChar = () => {
        if (status !== 'idle') return;
        const pos = pickedIds.length;
        if (pos >= puzzle.targetChars.length) return;
        const expectedChar = puzzle.targetChars[pos];
        const matchingTile = puzzle.tiles.find(
            t => t.char === expectedChar && !pickedIds.includes(t.uid)
        );
        if (!matchingTile) return;
        setScore(prev => Math.max(0, prev - 25));
        handleTapTile(matchingTile);
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Mở Khóa Kho Báu"
                accent="amber"
                score={score}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Rương ${Math.min(vaultIdx + 1, TOTAL_VAULTS)}/${TOTAL_VAULTS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Chinh phục kho báu!' : 'Két sắt đã khóa chặt!'}
                    subtitle={`Bạn đã phá mã thành công ${crackedCount}/${TOTAL_VAULTS} két vàng cổ đại!`}
                    primaryStatLabel="Tổng điểm kho báu"
                    primaryStatValue={score}
                    secondaryStats={[
                        { label: 'Két đã mở', value: `${crackedCount}/${TOTAL_VAULTS}` },
                        { label: 'Mạng còn', value: `${hearts}/${MAX_HEARTS}` },
                    ]}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-2.5 sm:p-5 gap-3 sm:gap-4 overflow-y-auto bg-gradient-to-b from-amber-100 via-orange-50 to-teal-100 dark:from-slate-950 dark:via-slate-900 dark:to-amber-950/40">
                    {/* Ornate Explorer Brass Safe Card */}
                    <div className={`w-full max-w-xl rounded-3xl border-4 p-3.5 sm:p-6 shadow-xl transition-all duration-300 ${
                        status === 'cracked'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600'
                            : status === 'wrong'
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 dark:border-rose-600'
                                : 'bg-white/95 dark:bg-slate-900/95 border-amber-400 dark:border-amber-600'
                    }`}>
                        <div className="flex flex-row items-center gap-3 sm:gap-4">
                            {/* Spinning Mechanical Brass Vault Dial */}
                            <div className="relative w-16 h-16 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                                <div className={`w-full h-full rounded-full border-4 flex items-center justify-center shadow-inner transition-colors ${
                                    status === 'cracked'
                                        ? 'bg-emerald-500 border-emerald-300'
                                        : 'bg-slate-800 border-amber-500'
                                }`}>
                                    <div
                                        className="w-11 h-11 sm:w-16 sm:h-16 rounded-full border-3 sm:border-4 border-dashed border-amber-300 flex items-center justify-center transition-transform duration-300 ease-out"
                                        style={{ transform: `rotate(${dialAngle}deg)` }}
                                    >
                                        <div className="w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-amber-400 border-2 border-amber-100 shadow" />
                                    </div>
                                </div>
                                {status === 'cracked' && (
                                    <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9.5px] font-black shadow flex items-center gap-0.5 animate-bounce">
                                        <Sparkles className="w-2.5 h-2.5" /> MỞ!
                                    </span>
                                )}
                            </div>

                            {/* Clue Info (Meaning + Hán Việt + Audio Hint) */}
                            <div className="flex-1 text-left min-w-0">
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-[10.5px] font-black uppercase tracking-wider mb-1.5">
                                    Mật mã kho báu #{vaultIdx + 1}
                                </div>
                                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                                    {puzzle.card.shortMeaning}
                                </h3>
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                                    {puzzle.card.sinoVietnamese && (
                                        <span className="px-2 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 text-[11px] font-extrabold">
                                            Hán Việt: {puzzle.card.sinoVietnamese}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => speakJapanese(puzzle.card.rawCard)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-[11px] font-extrabold cursor-pointer transition-colors"
                                    >
                                        <Volume2 className="w-3.5 h-3.5" /> Nghe gợi ý
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Glowing Code Tumbler Slots */}
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                            {puzzle.targetChars.map((_, idx) => {
                                const pickedUid = pickedIds[idx];
                                const ch = pickedUid
                                    ? puzzle.tiles.find(t => t.uid === pickedUid)?.char || ''
                                    : '';
                                return (
                                    <div
                                        key={idx}
                                        className={`min-w-[44px] sm:min-w-[52px] h-12 sm:h-14 px-2 rounded-2xl border-2 border-b-4 flex items-center justify-center text-xl sm:text-2xl font-black transition-all ${
                                            status === 'cracked'
                                                ? 'bg-emerald-500 border-emerald-700 text-white scale-105'
                                                : status === 'wrong'
                                                    ? 'bg-rose-500 border-rose-700 text-white'
                                                    : ch
                                                        ? 'bg-amber-400 border-amber-600 text-amber-950 shadow-sm'
                                                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-300 dark:text-slate-600'
                                        }`}
                                    >
                                        {ch || '•'}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Revealed Kanji Celebration when Cracked */}
                        {status === 'cracked' && (
                            <div className="mt-3 text-center text-sm font-black text-emerald-700 dark:text-emerald-300 animate-fade-in">
                                🪙 Tuyệt vời! {puzzle.card.term} ({puzzle.card.spellTarget})
                            </div>
                        )}

                        {/* Direct Keyboard Safe-Cracker Input (Desktop; mobile taps brass tiles directly) */}
                        <form onSubmit={handleSubmitTypedCode} className="hidden sm:flex mt-4 items-center gap-2">
                            <div className="relative flex-1">
                                <Keyboard className="w-4 h-4 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    ref={codeInputRef}
                                    type="text"
                                    value={typedCode}
                                    disabled={status !== 'idle'}
                                    onChange={(e) => {
                                        setTypedCode(e.target.value);
                                        setDialAngle(prev => prev + 30);
                                        if (soundEnabled) sfxDialClick();
                                    }}
                                    placeholder="Hoặc gõ thẳng mật mã (Kana / Romaji / Kanji) + Enter (+50đ)"
                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-amber-50/70 dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700 text-slate-900 dark:text-white text-xs sm:text-sm font-bold outline-none focus:border-amber-500"
                                    autoComplete="off"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={status !== 'idle' || !typedCode.trim()}
                                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs cursor-pointer disabled:opacity-40 shrink-0"
                            >
                                Mở khóa
                            </button>
                        </form>
                    </div>

                    {/* Brass Tumbler Key Pad */}
                    <div className="w-full max-w-xl bg-white/90 dark:bg-slate-900/90 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 shadow-md">
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Chọn lần lượt các ký tự để mở khóa ({pickedIds.length}/{puzzle.targetChars.length})
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={handleHintNextChar}
                                    disabled={status !== 'idle'}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-[11px] font-black cursor-pointer disabled:opacity-40"
                                    title="Mở gợi ý ký tự tiếp theo (-25 điểm)"
                                >
                                    <Lightbulb className="w-3.5 h-3.5" /> Gợi ý
                                </button>
                                <button
                                    type="button"
                                    onClick={handleUndoLast}
                                    disabled={status !== 'idle' || pickedIds.length === 0}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-black cursor-pointer disabled:opacity-40"
                                >
                                    <Delete className="w-3.5 h-3.5" /> Xóa
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                            {puzzle.tiles.map(tile => {
                                const isUsed = pickedIds.includes(tile.uid);
                                return (
                                    <button
                                        key={tile.uid}
                                        type="button"
                                        disabled={isUsed || status !== 'idle'}
                                        onClick={() => handleTapTile(tile)}
                                        className={`min-w-[48px] sm:min-w-[56px] h-12 sm:h-14 px-3 rounded-2xl border-2 border-b-4 text-lg sm:text-xl font-black transition-all select-none ${
                                            isUsed
                                                ? 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 scale-95 cursor-not-allowed'
                                                : 'bg-amber-50 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-950/40 border-amber-300 hover:border-amber-500 dark:border-amber-700/80 text-slate-900 dark:text-amber-100 active:translate-y-0.5 active:border-b-2 cursor-pointer shadow-xs'
                                        }`}
                                    >
                                        {tile.char}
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
