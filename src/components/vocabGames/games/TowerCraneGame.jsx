import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, Keyboard, MousePointerClick, ArrowDownToLine } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxCraneDrop, sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, matchesCardInput, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* GAME 6: CẦN CẨU XẾP THÁP (Stack Slicing Tower Bloxx) */
const FLOOR_COLORS = [
    'bg-emerald-500 border-emerald-700', 'bg-sky-500 border-sky-700',
    'bg-amber-500 border-amber-700', 'bg-teal-500 border-teal-700',
    'bg-cyan-500 border-cyan-700', 'bg-orange-500 border-orange-700',
    'bg-rose-500 border-rose-700',
];

const INITIAL_LEFT = 22;
const INITIAL_WIDTH = 56;
const MIN_STACKABLE_WIDTH = 2.4;

const createInitialBase = () => ([
    { id: 'base', left: INITIAL_LEFT, width: INITIAL_WIDTH, term: 'NỀN MÓNG', color: 'bg-slate-700 border-slate-900', isBase: true },
]);

export const TowerCraneGame = ({ cards, folderId, soundEnabled, onToggleSound, bgmEnabled, onToggleBgm, onSwitchGame, onClose }) => {
    const createFloorWave = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        return { target, options: buildOptionsForCard(target, cards, Math.min(4, Math.max(2, cards.length))) };
    }, [cards]);

    const [wave, setWave] = useState(() => createFloorWave());
    const [floors, setFloors] = useState(() => createInitialBase());
    const [phase, setPhase] = useState('quiz'); // 'quiz' | 'drop'
    const [inputMode, setInputMode] = useState('choice'); // 'choice' | 'type'
    const [typedText, setTypedText] = useState('');
    const [loadedWord, setLoadedWord] = useState(null); // { card, color, bonus }
    const [slidingX, setSlidingX] = useState(INITIAL_LEFT);
    const [fallingSlice, setFallingSlice] = useState(null); // { left, width, color, side, active }
    const [feedbackBanner, setFeedbackBanner] = useState(null); // { text, tone }
    const [wrongChoiceId, setWrongChoiceId] = useState(null);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [perfectCount, setPerfectCount] = useState(0);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const slideRef = useRef({ x: 8, dir: 1 });
    const floorsRef = useRef(floors);
    const loadedRef = useRef(null);
    const scoreRef = useRef(0);
    const comboRef = useRef(0);
    const inputRef = useRef(null);

    useEffect(() => { floorsRef.current = floors; }, [floors]);
    useEffect(() => { loadedRef.current = loadedWord; }, [loadedWord]);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { comboRef.current = combo; }, [combo]);

    const stackedCount = floors.length - 1;
    const topFloor = floors[floors.length - 1];
    const widthRemainPct = Math.round((topFloor.width / INITIAL_WIDTH) * 100);

    const flashFeedback = (text, tone = 'emerald') => {
        setFeedbackBanner({ text, tone });
        setTimeout(() => setFeedbackBanner(null), 950);
    };

    const loadWordOntoCrane = useCallback((card, bonus = 0) => {
        const curTop = floorsRef.current[floorsRef.current.length - 1];
        const color = FLOOR_COLORS[(floorsRef.current.length - 1) % FLOOR_COLORS.length];
        const startX = Math.max(4, Math.min(96 - curTop.width, curTop.left - 18));
        slideRef.current = { x: startX, dir: 1 };
        setSlidingX(startX);
        setLoadedWord({ card, color, bonus });
        setTypedText('');
        setPhase('drop');
        if (soundEnabled) speakJapanese(card.rawCard);
    }, [soundEnabled]);

    const handleChooseOption = useCallback((opt) => {
        if (finished || phase !== 'quiz') return;
        if (opt.id === wave.target.id) {
            loadWordOntoCrane(opt, 0);
        } else {
            setWrongChoiceId(opt.id);
            setCombo(0);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setWrongChoiceId(null), 420);
        }
    }, [finished, phase, wave.target.id, loadWordOntoCrane, soundEnabled]);

    const handleTypeSubmit = (e) => {
        e.preventDefault();
        if (finished || phase !== 'quiz') return;
        if (matchesCardInput(typedText, wave.target)) {
            loadWordOntoCrane(wave.target, 45);
        } else {
            setCombo(0);
            flashFeedback('Chưa khớp từ! Thử lại hoặc nghe gợi ý nhé', 'rose');
            if (soundEnabled) sfxFailThud();
        }
    };

    // Execute the Stack drop & overhang slice!
    const handleDropBlock = useCallback(() => {
        if (finished || phase !== 'drop' || !loadedRef.current) return;

        const curTop = floorsRef.current[floorsRef.current.length - 1];
        const curLeft = slideRef.current.x;
        const curWidth = curTop.width;
        const curRight = curLeft + curWidth;
        const prevLeft = curTop.left;
        const prevRight = prevLeft + curTop.width;

        const overlapLeft = Math.max(prevLeft, curLeft);
        const overlapRight = Math.min(prevRight, curRight);
        const overlapWidth = overlapRight - overlapLeft;
        const delta = curLeft - prevLeft;
        const loaded = loadedRef.current;

        // Complete miss or sliced thinner than minimum stackable threshold -> GAME OVER!
        if (overlapWidth < MIN_STACKABLE_WIDTH) {
            setFallingSlice({
                left: curLeft,
                width: curWidth,
                color: loaded.color,
                side: curLeft < prevLeft ? 'left' : 'right',
                active: false,
            });
            requestAnimationFrame(() => {
                setFallingSlice(prev => prev ? { ...prev, active: true } : null);
            });
            setPhase('ending');
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setFinished(true);
                if (soundEnabled && stackedCount >= 3) sfxVictoryFanfare();
                setBestResult(saveGameBestScore(folderId, 'tower_crane', scoreRef.current, false));
            }, 620);
            return;
        }

        const isPerfect = Math.abs(delta) <= 2.4;
        const nextCombo = comboRef.current + 1;

        let finalLeft = overlapLeft;
        let finalWidth = overlapWidth;

        if (isPerfect) {
            finalLeft = prevLeft;
            // Reward consecutive perfect drops with slight width recovery up to initial width
            finalWidth = nextCombo >= 3 ? Math.min(INITIAL_WIDTH, curTop.width + 3) : curTop.width;
            if (finalWidth > curTop.width) {
                finalLeft = Math.max(4, Math.min(96 - finalWidth, prevLeft - 1.5));
            }
            setPerfectCount(p => p + 1);
            flashFeedback('✨ ĐẶT CHUẨN 100%! (+50đ)', 'emerald');
        } else {
            // Slice off overhanging portion and animate it tumbling off!
            const cutLeft = curLeft < prevLeft ? curLeft : prevRight;
            const cutWidth = curLeft < prevLeft ? (prevLeft - curLeft) : (curRight - prevRight);
            const cutSide = curLeft < prevLeft ? 'left' : 'right';
            setFallingSlice({
                left: cutLeft,
                width: cutWidth,
                color: loaded.color,
                side: cutSide,
                active: false,
            });
            requestAnimationFrame(() => {
                setFallingSlice(prev => prev ? { ...prev, active: true } : null);
            });
            setTimeout(() => setFallingSlice(null), 580);
            const cutPct = Math.round((cutWidth / INITIAL_WIDTH) * 100);
            flashFeedback(`✂️ Cắt phần lệch (-${Math.max(1, cutPct)}% rộng)`, 'amber');
        }

        const perfectBonus = isPerfect ? 50 : 0;
        const gained = 120 + (nextCombo - 1) * 25 + perfectBonus + (loaded.bonus || 0);
        const nextScore = scoreRef.current + gained;

        setScore(nextScore);
        setCombo(nextCombo);
        setFloors(prev => [
            ...prev,
            {
                id: `${loaded.card.id}_${prev.length}`,
                left: finalLeft,
                width: finalWidth,
                term: loaded.card.term,
                color: loaded.color,
                isBase: false,
            },
        ]);

        if (soundEnabled) {
            sfxCraneDrop();
            if (isPerfect) sfxComboHit(nextCombo);
        }

        setLoadedWord(null);
        setWave(createFloorWave());
        setPhase('quiz');
    }, [finished, phase, stackedCount, folderId, soundEnabled, createFloorWave]);

    // 60fps horizontal gliding loop during 'drop' phase
    useEffect(() => {
        if (finished || phase !== 'drop') return;
        let rafId = null;
        let lastTs = performance.now();

        const step = (ts) => {
            const dt = Math.min(36, ts - lastTs) / 16.67;
            lastTs = ts;
            const curTop = floorsRef.current[floorsRef.current.length - 1];
            const minX = 4;
            const maxX = Math.max(minX + 2, 96 - curTop.width);
            const speed = Math.min(1.05, 0.44 + (floorsRef.current.length - 1) * 0.032);

            let nx = slideRef.current.x + slideRef.current.dir * speed * dt;
            if (nx >= maxX) { nx = maxX; slideRef.current.dir = -1; }
            if (nx <= minX) { nx = minX; slideRef.current.dir = 1; }
            slideRef.current.x = nx;
            setSlidingX(nx);

            rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(rafId);
    }, [finished, phase]);

    // Global Keyboard Controls: 1-4 during quiz choice mode, Space/Enter during drop mode!
    useEffect(() => {
        const onKey = (e) => {
            if (finished) return;
            if (phase === 'drop' && (e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowDown')) {
                e.preventDefault();
                handleDropBlock();
            } else if (phase === 'quiz' && inputMode === 'choice') {
                if (['1', '2', '3', '4'].includes(e.key)) {
                    const opt = wave.options[Number(e.key) - 1];
                    if (opt) handleChooseOption(opt);
                }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, phase, inputMode, wave.options, handleDropBlock, handleChooseOption]);

    useEffect(() => {
        if (phase === 'quiz' && inputMode === 'type' && inputRef.current) {
            inputRef.current.focus();
        }
    }, [phase, inputMode, wave]);

    const handleRestart = () => {
        const base = createInitialBase();
        floorsRef.current = base;
        setFloors(base);
        setWave(createFloorWave());
        setPhase('quiz');
        setTypedText('');
        setLoadedWord(null);
        setFallingSlice(null);
        setFeedbackBanner(null);
        setScore(0);
        setCombo(0);
        setPerfectCount(0);
        setFinished(false);
    };

    const visibleFloors = floors.slice(-8);

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title="Cần Cẩu Xếp Tháp"
                accent="teal"
                score={`${score}đ`}
                combo={combo}
                progressText={`Tầng ${stackedCount} • Rộng ${widthRemainPct}%`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={stackedCount >= 8 ? 'Kiến Trúc Sư Huyền Thoại!' : 'Hết điểm tựa chồng tầng!'}
                    subtitle={`Tòa tháp từ vựng của bạn vươn cao ${stackedCount * 10}m với ${stackedCount} tầng xếp chồng.`}
                    primaryStatLabel="Điểm xếp tháp"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Số tầng', value: stackedCount },
                        { label: 'Đặt chuẩn 100%', value: perfectCount },
                        { label: 'Độ cao', value: `${stackedCount * 10}m` },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="flex-1 flex flex-col justify-between p-2.5 sm:p-4 gap-2.5 bg-gradient-to-b from-sky-200 via-teal-100 to-emerald-100 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950 select-none overflow-hidden">
                    {/* Interactive Stack Tower Stage (Instant pointer-down drop on mobile!) */}
                    <div
                        role={phase === 'drop' ? 'button' : undefined}
                        tabIndex={phase === 'drop' ? 0 : undefined}
                        onPointerDown={() => { if (phase === 'drop') handleDropBlock(); }}
                        className={`relative flex-1 min-h-0 w-full max-w-xl mx-auto rounded-3xl overflow-hidden border-2 bg-gradient-to-b from-sky-200/95 via-cyan-50/90 to-emerald-100/90 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/70 flex flex-col justify-between pt-3 pb-3 px-2 shadow-inner transition-colors touch-none ${
                            phase === 'drop'
                                ? 'border-amber-400 dark:border-amber-500 cursor-pointer ring-2 ring-amber-300/50'
                                : 'border-teal-300/70 dark:border-teal-800/60'
                        }`}
                    >
                        {/* Top Banner: Prompt OR Drop Instruction */}
                        <div className="relative z-20 flex flex-col items-center gap-1.5 px-2">
                            <div className="bg-white/95 dark:bg-slate-800/95 border-2 border-teal-400 dark:border-teal-600 rounded-2xl px-4 py-2 shadow-md flex items-center gap-3 max-w-md w-full">
                                <div className="text-left flex-1 min-w-0">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-teal-600 dark:text-teal-400 block">
                                        {phase === 'drop'
                                            ? '🏗️ Canh thẳng & nhấn SPACE / chạm để thả!'
                                            : '🏗️ Bước 1: Chọn hoặc gõ từ mang nghĩa:'}
                                    </span>
                                    <div className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-tight truncate">
                                        {phase === 'drop' && loadedWord ? loadedWord.card.term : wave.target.shortMeaning}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); speakJapanese(wave.target.rawCard); }}
                                    className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
                                    title="Nghe phát âm"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                            </div>

                            {feedbackBanner && (
                                <div className={`px-3 py-1 rounded-full text-xs font-black shadow animate-bounce ${
                                    feedbackBanner.tone === 'emerald'
                                        ? 'bg-emerald-500 text-white'
                                        : feedbackBanner.tone === 'rose'
                                            ? 'bg-rose-500 text-white'
                                            : 'bg-amber-500 text-white'
                                }`}>
                                    {feedbackBanner.text}
                                </div>
                            )}
                        </div>

                        {/* Stacked Tower + Live Sliding Crane Block */}
                        <div className="relative w-full flex-1 flex flex-col justify-end mt-2">
                            {/* Live Gliding Block directly above top floor */}
                            {phase === 'drop' && loadedWord && (
                                <div className="relative w-full h-11 mb-1">
                                    {/* Crane wire attached to block center */}
                                    <div
                                        style={{ left: `${slidingX + topFloor.width / 2}%` }}
                                        className="pointer-events-none absolute -top-24 bottom-9 w-0.5 bg-slate-500/80 -translate-x-1/2"
                                    />
                                    <div
                                        style={{ left: `${slidingX}%`, width: `${topFloor.width}%` }}
                                        className={`absolute inset-y-0 rounded-xl border-b-4 text-white shadow-xl flex items-center justify-center px-1.5 overflow-hidden ${loadedWord.color}`}
                                    >
                                        <span className="font-japanese font-black text-xs sm:text-sm truncate drop-shadow-xs">
                                            {loadedWord.card.term}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Falling Sliced Overhang Piece */}
                            {fallingSlice && (
                                <div className="pointer-events-none relative w-full h-0 z-30">
                                    <div
                                        style={{ left: `${fallingSlice.left}%`, width: `${fallingSlice.width}%` }}
                                        className={`absolute -top-10 h-9 rounded-lg border-b-4 opacity-95 transition-all duration-500 ease-in ${fallingSlice.color} ${
                                            fallingSlice.active
                                                ? fallingSlice.side === 'left'
                                                    ? 'translate-y-28 -rotate-25 opacity-0'
                                                    : 'translate-y-28 rotate-25 opacity-0'
                                                : ''
                                        }`}
                                    />
                                </div>
                            )}

                            {/* Stacked Floors Rising Upward */}
                            <div className="w-full flex flex-col-reverse gap-1">
                                {visibleFloors.map(floor => (
                                    <div key={floor.id} className="relative w-full h-8 sm:h-9">
                                        <div
                                            style={{ left: `${floor.left}%`, width: `${floor.width}%` }}
                                            className={`absolute inset-y-0 rounded-lg border-b-4 text-white shadow-md flex items-center justify-center px-1.5 overflow-hidden ${floor.color}`}
                                        >
                                            <span className="font-japanese font-black text-[11px] sm:text-sm truncate">
                                                {floor.term}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Bottom Controls: Drop Action OR Quiz (1-4 Choice / Keyboard Typing Mode!) */}
                    <div className="w-full max-w-xl mx-auto shrink-0">
                        {phase === 'drop' ? (
                            <button
                                type="button"
                                onPointerDown={(e) => { e.preventDefault(); handleDropBlock(); }}
                                className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-sm sm:text-base uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                            >
                                <ArrowDownToLine className="w-5 h-5" />
                                THẢ CHỒNG TẦNG NGAY
                            </button>
                        ) : (
                            <div className="space-y-2">
                                {/* Mode Toggle: Choice (1-4) vs Type Keyboard (+45đ) */}
                                <div className="flex items-center justify-between gap-2 px-1">
                                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                        {inputMode === 'choice' ? 'Nhấn phím 1-4 hoặc chạm để nạp tầng:' : 'Gõ Kanji / Hiragana / Romaji (+45đ thưởng):'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setInputMode(m => m === 'choice' ? 'type' : 'choice')}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300 text-[11px] font-black cursor-pointer shadow-2xs"
                                    >
                                        {inputMode === 'choice' ? (
                                            <><Keyboard className="w-3.5 h-3.5" /> Chuyển sang Gõ phím</>
                                        ) : (
                                            <><MousePointerClick className="w-3.5 h-3.5" /> Chuyển sang Chọn 1-4</>
                                        )}
                                    </button>
                                </div>

                                {inputMode === 'type' ? (
                                    <form onSubmit={handleTypeSubmit} className="flex items-center gap-2">
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={typedText}
                                            onChange={(e) => setTypedText(e.target.value)}
                                            placeholder={`Gõ cách đọc / Romaji (vd: gakkou)...`}
                                            className="flex-1 px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-teal-400 dark:border-teal-600 text-slate-900 dark:text-white font-bold text-sm sm:text-base outline-none focus:ring-2 focus:ring-teal-400/50"
                                            autoComplete="off"
                                        />
                                        <button
                                            type="submit"
                                            className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs sm:text-sm cursor-pointer shrink-0"
                                        >
                                            Nạp khối
                                        </button>
                                    </form>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {wave.options.map((opt, idx) => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => handleChooseOption(opt)}
                                                className={`py-2.5 sm:py-3 px-3 rounded-2xl border-2 border-b-4 flex items-center justify-center gap-2 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shadow-xs ${
                                                    wrongChoiceId === opt.id
                                                        ? 'bg-rose-500 border-rose-700 text-white animate-shake'
                                                        : 'bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 hover:border-teal-400 text-slate-900 dark:text-white'
                                                }`}
                                            >
                                                <span className="w-5 h-5 rounded-md bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-mono font-black text-[11px] flex items-center justify-center shrink-0">
                                                    {idx + 1}
                                                </span>
                                                <span className="font-japanese font-black text-sm sm:text-lg truncate">
                                                    {opt.term}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
