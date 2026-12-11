import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, Flag } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxSplash, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 9: ĐUA THUYỀN RỒNG (Head-to-Head Festival River Race!)
 * ========================================================================== */
const DragonBoatSvg = ({ variant = 'player', boosting = false }) => {
    const isPlayer = variant === 'player';
    const hull = isPlayer ? '#059669' : '#E11D48';
    const hullLight = isPlayer ? '#10B981' : '#FB7185';
    const trim = isPlayer ? '#FBBF24' : '#FDBA74';
    return (
        <svg viewBox="0 0 96 42" className={`w-20 sm:w-24 h-10 drop-shadow-md transition-transform ${boosting ? 'scale-110 -rotate-2' : ''}`} fill="none">
            {/* Water wake */}
            <path d="M2 31 Q14 27 24 31 T44 31" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" opacity={boosting ? 0.95 : 0.65} />
            {/* Oars */}
            <line x1="34" y1="24" x2="26" y2="38" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="50" y1="24" x2="42" y2="38" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="64" y1="24" x2="56" y2="38" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
            {/* Paddlers */}
            <circle cx="36" cy="18" r="4" fill="#FDE68A" />
            <circle cx="51" cy="18" r="4" fill="#FDE68A" />
            <circle cx="65" cy="18" r="4" fill="#FDE68A" />
            {/* Tail Fin */}
            <path d="M10 22 L4 10 L18 18 Z" fill={trim} />
            {/* Boat Hull */}
            <path d="M12 22 L80 22 Q74 33 64 34 L22 34 Q14 33 12 22 Z" fill={hull} />
            <path d="M16 24 L76 24 L72 28 L19 28 Z" fill={hullLight} />
            {/* Dragon Head */}
            <path d="M74 23 Q86 11 94 16 Q90 25 80 28 Z" fill={trim} />
            <circle cx="85" cy="17" r="1.8" fill="#0F172A" />
            {/* Flag */}
            <line x1="22" y1="22" x2="22" y2="9" stroke="#78350F" strokeWidth="2" />
            <polygon points="22,9 33,13 22,17" fill={trim} />
        </svg>
    );
};

export const DragonBoatGame = ({
    cards,
    folderId,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const createPrompt = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const options = buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length)));
        return { target, options };
    }, [cards]);

    const [prompt, setPrompt] = useState(() => createPrompt());
    const [playerPos, setPlayerPos] = useState(4); // 4 -> 100
    const [rivalPos, setRivalPos] = useState(4); // 4 -> 100
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [strokes, setStrokes] = useState(0);
    const [boosting, setBoosting] = useState(false);
    const [stalledId, setStalledId] = useState(null);
    const [raceOutcome, setRaceOutcome] = useState(null); // null | 'win' | 'lose'
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const finishedRef = useRef(false);
    const scoreRef = useRef(0);
    const soundRef = useRef(soundEnabled);

    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { soundRef.current = soundEnabled; }, [soundEnabled]);

    // Rival AI dragon boat advances steadily along the river
    useEffect(() => {
        if (raceOutcome !== null) return;
        const interval = setInterval(() => {
            if (finishedRef.current) return;
            setRivalPos(prev => {
                const next = Math.min(100, prev + 0.62);
                if (next >= 100 && !finishedRef.current) {
                    finishedRef.current = true;
                    setRaceOutcome('lose');
                    if (soundRef.current) sfxFailThud();
                    setBestResult(saveGameBestScore(folderId, 'dragon_boat', scoreRef.current, false));
                }
                return next;
            });
        }, 200);
        return () => clearInterval(interval);
    }, [raceOutcome, folderId]);

    const handleRestart = () => {
        finishedRef.current = false;
        setPrompt(createPrompt());
        setPlayerPos(4);
        setRivalPos(4);
        setScore(0);
        setCombo(0);
        setStrokes(0);
        setBoosting(false);
        setStalledId(null);
        setRaceOutcome(null);
    };

    const handlePaddleChoice = useCallback((choiceCard) => {
        if (raceOutcome !== null || finishedRef.current || stalledId) return;

        if (choiceCard.id === prompt.target.id) {
            const nextCombo = combo + 1;
            const surge = nextCombo >= 3 ? 14 : 11.5;
            const gained = 110 + (nextCombo - 1) * 25;
            const nextScore = score + gained;
            const nextPos = Math.min(100, playerPos + surge);

            setCombo(nextCombo);
            setStrokes(s => s + 1);
            setBoosting(true);
            setTimeout(() => setBoosting(false), 320);

            if (soundEnabled) {
                sfxSplash();
                sfxComboHit(nextCombo);
                speakJapanese(prompt.target.rawCard);
            }

            if (nextPos >= 100) {
                finishedRef.current = true;
                const finalScore = nextScore + 350;
                setScore(finalScore);
                setPlayerPos(100);
                setRaceOutcome('win');
                if (soundEnabled) sfxVictoryFanfare();
                setBestResult(saveGameBestScore(folderId, 'dragon_boat', finalScore, false));
            } else {
                setScore(nextScore);
                setPlayerPos(nextPos);
                setPrompt(createPrompt());
            }
        } else {
            setCombo(0);
            setStalledId(choiceCard.id);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setStalledId(null), 360);
        }
    }, [raceOutcome, stalledId, prompt.target.id, prompt.target.rawCard, combo, score, playerPos, soundEnabled, folderId, createPrompt]);

    // Rapid keyboard rowing with 1-4 / A-S-D-F + R to hear audio
    useEffect(() => {
        const onKey = (e) => {
            if (raceOutcome !== null) return;
            const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, s: 1, d: 2, f: 3 };
            const idx = map[e.key.toLowerCase()];
            if (idx !== undefined && prompt.options[idx]) {
                e.preventDefault();
                handlePaddleChoice(prompt.options[idx]);
            } else if (e.key.toLowerCase() === 'r') {
                speakJapanese(prompt.target.rawCard);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [raceOutcome, prompt.options, prompt.target.rawCard, handlePaddleChoice]);

    const playerPct = Math.min(92, Math.max(4, playerPos * 0.88));
    const rivalPct = Math.min(92, Math.max(4, rivalPos * 0.88));

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Đua Thuyền Rồng"
                accent="emerald"
                score={score}
                combo={combo}
                progressText={`${Math.round(playerPos)}% đường đua`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {raceOutcome !== null ? (
                <GameResultView
                    title={raceOutcome === 'win' ? 'Về đích quán quân!' : 'Đối thủ về đích trước!'}
                    subtitle={
                        raceOutcome === 'win'
                            ? 'Chiến thuyền rồng của bạn đã bứt tốc ngoạn mục (+350 điểm thưởng)!'
                            : 'Chọn nhanh nghĩa đúng liên tiếp để kích hoạt combo tăng tốc!'
                    }
                    primaryStatLabel="Tổng điểm"
                    primaryStatValue={score}
                    secondaryStats={[
                        { label: 'Nhịp chèo đúng', value: strokes },
                        { label: 'Tiến độ', value: `${Math.round(playerPos)}%` },
                        { label: 'Kết quả', value: raceOutcome === 'win' ? 'Hạng 1' : 'Hạng 2' },
                    ]}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-between p-2.5 sm:p-5 gap-2.5 sm:gap-3 overflow-y-auto bg-gradient-to-b from-sky-200 via-cyan-100 to-emerald-100 dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950">
                    {/* Scenic Festival River Track */}
                    <div className="w-full max-w-2xl rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-b-4 border-cyan-500/70 dark:border-cyan-700 shadow-lg shrink-0">
                        {/* Top Festive Bank */}
                        <div className="bg-emerald-500 dark:bg-emerald-800 px-3 sm:px-4 py-1 sm:py-1.5 flex items-center justify-between text-[10.5px] sm:text-[11px] font-black text-emerald-50">
                            <span className="flex items-center gap-1.5">🏮 LỄ HỘI SÔNG XANH</span>
                            <span className="flex items-center gap-1 text-amber-200">
                                <Flag className="w-3.5 h-3.5" /> ĐÍCH 100%
                            </span>
                        </div>

                        {/* Sparkling River Water */}
                        <div className="relative bg-gradient-to-r from-cyan-500 via-sky-500 to-teal-500 dark:from-cyan-900 dark:via-sky-900 dark:to-teal-900 h-28 sm:h-40 overflow-hidden select-none">
                            {/* Decorative Water Ripples */}
                            <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/40" />
                            <div className="absolute top-6 left-1/4 w-16 h-1 rounded-full bg-white/25" />
                            <div className="absolute bottom-7 left-1/2 w-20 h-1 rounded-full bg-white/25" />
                            <div className="absolute top-12 left-2/3 w-12 h-1 rounded-full bg-white/20" />

                            {/* Checkered Finish Line at right */}
                            <div
                                className="absolute top-0 bottom-0 right-[6%] w-4 opacity-90"
                                style={{
                                    backgroundImage: 'repeating-conic-gradient(#FFFFFF 0% 25%, #0F172A 0% 50%)',
                                    backgroundSize: '12px 12px',
                                }}
                            />

                            {/* Lane 1: Player Emerald Dragon Boat */}
                            <div className="absolute top-2.5 left-3 px-2 py-0.5 rounded-full bg-emerald-950/40 text-white text-[10px] font-black uppercase">
                                Thuyền của bạn {combo >= 3 ? '⚡ TURBO' : ''}
                            </div>
                            <div
                                className="absolute top-7 transition-all duration-300 ease-out"
                                style={{ left: `${playerPct}%`, transform: 'translateX(-65%)' }}
                            >
                                <DragonBoatSvg variant="player" boosting={boosting} />
                                {boosting && (
                                    <span className="absolute -left-5 top-2 text-xs font-black text-amber-200 animate-ping">
                                        💦
                                    </span>
                                )}
                            </div>

                            {/* Lane 2: Rival Boat */}
                            <div className="absolute bottom-2 left-3 px-2 py-0.5 rounded-full bg-rose-950/40 text-rose-100 text-[10px] font-black uppercase">
                                Đối thủ đỏ
                            </div>
                            <div
                                className="absolute bottom-7 transition-all duration-200 linear"
                                style={{ left: `${rivalPct}%`, transform: 'translateX(-65%)' }}
                            >
                                <DragonBoatSvg variant="rival" boosting={false} />
                            </div>
                        </div>
                    </div>

                    {/* Word Command Banner */}
                    <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border-2 border-b-4 border-emerald-400 dark:border-emerald-700 rounded-2xl p-4 sm:p-5 text-center shadow-md">
                        <div className="text-[10.5px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                            Chèo nhanh! Chọn nghĩa đúng của từ sau:
                        </div>
                        <div className="flex items-center justify-center gap-2.5">
                            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                                {prompt.target.term}
                            </span>
                            <button
                                type="button"
                                onClick={() => speakJapanese(prompt.target.rawCard)}
                                className="w-9 h-9 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                                title="Nghe phát âm"
                            >
                                <Volume2 className="w-4 h-4" />
                            </button>
                        </div>
                        {prompt.target.reading && prompt.target.reading !== prompt.target.term && (
                            <div className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-1">
                                {prompt.target.reading}
                            </div>
                        )}
                    </div>

                    {/* 4 Rapid-Fire Boost Paddle Buttons — Clean 2x2 on mobile too! */}
                    <div className="w-full max-w-2xl grid grid-cols-2 gap-2 sm:gap-2.5 shrink-0">
                        {prompt.options.map((opt, idx) => {
                            const isStalled = stalledId === opt.id;
                            return (
                                <button
                                    key={`${prompt.target.id}_${opt.id}_${idx}`}
                                    type="button"
                                    onPointerDown={() => handlePaddleChoice(opt)}
                                    className={`px-3 sm:px-4 py-3 sm:py-3.5 rounded-2xl border-2 border-b-4 text-left flex items-center gap-2 sm:gap-3 transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer touch-manipulation ${
                                        isStalled
                                            ? 'bg-rose-500 border-rose-700 text-white animate-pulse'
                                            : 'bg-white hover:bg-emerald-50 dark:bg-slate-900 dark:hover:bg-emerald-950/30 border-slate-200 hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-600 text-slate-800 dark:text-slate-100 shadow-xs'
                                    }`}
                                >
                                    <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl font-black text-[11px] sm:text-xs flex items-center justify-center shrink-0 ${
                                        isStalled
                                            ? 'bg-white/20 text-white'
                                            : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                    }`}>
                                        {idx + 1}
                                    </span>
                                    <span className="text-xs sm:text-sm font-extrabold leading-snug line-clamp-2">
                                        {opt.shortMeaning}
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
