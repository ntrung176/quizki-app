import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Keyboard, Volume2 } from 'lucide-react';
import { speakJapanese } from '../../../utils/audio';
import { sfxBellDing, sfxFailThud, sfxVictoryFanfare } from '../gameAudioEngine';
import { buildOptionsForCard, matchesCardInput, saveGameBestScore } from '../vocabGameUtils';
import { GameHudBar, GameResultView } from '../GameShell';

/* ============================================================================
 * GAME 3: BĂNG CHUYỀN SUSHI (Kaiten-Zushi — Click, Hotkeys 1-5, OR Type Dish to Serve!)
 * ========================================================================== */
const SUSHI_ICONS = ['🍣', '🍤', '🍙', '🥟', '🍥', '🍱'];
const FOOD_BAR_ICONS = ['🍔', '🍕', '🌮', '🍩', '🍟', '🥤'];
const PLATE_COLORS = [
    'bg-sky-500 border-sky-200',
    'bg-emerald-500 border-emerald-200',
    'bg-amber-500 border-amber-200',
    'bg-rose-500 border-rose-200',
    'bg-cyan-500 border-cyan-200',
];

export const SushiConveyorGame = ({
    cards,
    folderId,
    isEnglishMode = false,
    soundEnabled,
    onToggleSound,
    bgmEnabled,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const TOTAL_ORDERS = Math.min(10, Math.max(cards.length, 6));
    const MAX_HEARTS = 3;

    const createOrder = useCallback(() => {
        const target = cards[Math.floor(Math.random() * cards.length)];
        const opts = buildOptionsForCard(target, cards, Math.min(5, Math.max(2, cards.length)));
        const plates = opts.map((card, i) => ({
            uid: `${card.id}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            ticketNum: i + 1,
            card,
            x: (i * (100 / opts.length)) % 100,
            belt: i % 2,
            emoji: (isEnglishMode ? FOOD_BAR_ICONS : SUSHI_ICONS)[i % SUSHI_ICONS.length],
            plateColor: PLATE_COLORS[i % PLATE_COLORS.length],
            served: false,
        }));
        return { target, plates };
    }, [cards]);

    const [order, setOrder] = useState(() => createOrder());
    const [orderNum, setOrderNum] = useState(1);
    const [hearts, setHearts] = useState(MAX_HEARTS);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [servedCount, setServedCount] = useState(0);
    const [chefMood, setChefMood] = useState('normal');
    const [typedDish, setTypedDish] = useState('');
    const [missFlash, setMissFlash] = useState(false);
    const [finished, setFinished] = useState(false);
    const [bestResult, setBestResult] = useState({ isNewBest: false, best: null });

    const scoreRef = useRef(0);
    useEffect(() => { scoreRef.current = score; }, [score]);

    // Gentle conveyor belt scrolling (calmer on narrow mobile screens)
    useEffect(() => {
        if (finished) return;
        const mobileFactor = typeof window !== 'undefined' && window.innerWidth < 640 ? 0.72 : 1;
        const speed = (0.22 + Math.min(0.18, orderNum * 0.02)) * mobileFactor;
        const timer = setInterval(() => {
            setOrder(prev => ({
                ...prev,
                plates: prev.plates.map(p => {
                    const dir = p.belt === 0 ? 1 : -1;
                    let nx = p.x + dir * speed;
                    if (nx > 106) nx = -6;
                    if (nx < -6) nx = 106;
                    return { ...p, x: nx };
                }),
            }));
        }, 25);
        return () => clearInterval(timer);
    }, [finished, orderNum]);

    const handleRestart = () => {
        setOrder(createOrder());
        setOrderNum(1);
        setHearts(MAX_HEARTS);
        setScore(0);
        setCombo(0);
        setServedCount(0);
        setChefMood('normal');
        setTypedDish('');
        setFinished(false);
    };

    const handleServePlate = useCallback((plate, typingBonus = 0) => {
        if (finished || plate.served) return;
        const isCorrect = plate.card.id === order.target.id;

        if (isCorrect) {
            const nextCombo = combo + 1;
            const nextScore = score + 130 + (nextCombo - 1) * 30 + typingBonus;
            setScore(nextScore);
            setCombo(nextCombo);
            setServedCount(s => s + 1);
            setChefMood('happy');
            setOrder(prev => ({
                ...prev,
                plates: prev.plates.map(p => p.uid === plate.uid ? { ...p, served: true } : p),
            }));
            if (soundEnabled) {
                sfxBellDing();
                speakJapanese(plate.card.rawCard);
            }
            setTimeout(() => {
                setChefMood('normal');
                setTypedDish('');
                if (orderNum >= TOTAL_ORDERS) {
                    setFinished(true);
                    if (soundEnabled) sfxVictoryFanfare();
                    setBestResult(saveGameBestScore(folderId, 'sushi_conveyor', nextScore, false));
                } else {
                    setOrderNum(n => n + 1);
                    setOrder(createOrder());
                }
            }, 460);
        } else {
            const nextHearts = hearts - 1;
            setHearts(nextHearts);
            setCombo(0);
            setChefMood('oops');
            if (soundEnabled) sfxFailThud();
            setTimeout(() => {
                setChefMood('normal');
                if (nextHearts <= 0) {
                    setFinished(true);
                    setBestResult(saveGameBestScore(folderId, 'sushi_conveyor', scoreRef.current, false));
                }
            }, 420);
        }
    }, [finished, order.target.id, combo, score, soundEnabled, orderNum, TOTAL_ORDERS, folderId, createOrder, hearts]);

    // Hotkeys 1-5 to pick sushi plate immediately
    useEffect(() => {
        const onKey = (e) => {
            if (finished || e.target.tagName === 'INPUT') return;
            if (['1', '2', '3', '4', '5'].includes(e.key)) {
                const plate = order.plates[Number(e.key) - 1];
                if (plate) handleServePlate(plate, 0);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [finished, order.plates, handleServePlate]);

    const handleTypeOrder = (e) => {
        e.preventDefault();
        if (finished || !typedDish.trim()) return;
        const matched = order.plates.find(p => !p.served && matchesCardInput(typedDish, p.card));
        if (matched) {
            setTypedDish('');
            handleServePlate(matched, 50);
        } else {
            setMissFlash(true);
            if (soundEnabled) sfxFailThud();
            setTimeout(() => setMissFlash(false), 380);
        }
    };

    return (
        <div className="flex flex-col h-full w-full">
            <GameHudBar
                title={isEnglishMode ? 'Quầy Fast Food' : 'Băng Chuyền Sushi'}
                accent="orange"
                score={`${score}đ`}
                combo={combo}
                hearts={hearts}
                maxHearts={MAX_HEARTS}
                progressText={`Đơn ${orderNum}/${TOTAL_ORDERS}`}
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                bgmEnabled={bgmEnabled}
                onToggleBgm={onToggleBgm}
                onSwitchGame={onSwitchGame}
                onClose={onClose}
            />

            {finished ? (
                <GameResultView
                    title={hearts > 0 ? 'Bếp Trưởng 5 Sao!' : 'Quán đóng cửa rồi!'}
                    subtitle={isEnglishMode
                        ? `Bạn đã phục vụ chuẩn xác ${servedCount} món ăn cho thực khách.`
                        : `Bạn đã phục vụ chuẩn xác ${servedCount} đĩa sushi cho thực khách.`}
                    primaryStatLabel="Doanh thu"
                    primaryStatValue={`${score}đ`}
                    isNewBest={bestResult.isNewBest}
                    bestText={bestResult.best !== null ? `${bestResult.best} điểm` : null}
                    secondaryStats={[
                        { label: 'Đĩa đã phục vụ', value: servedCount },
                        { label: 'Tim còn lại', value: hearts },
                    ]}
                    onReplay={handleRestart}
                    onSwitchGame={onSwitchGame}
                    onClose={onClose}
                />
            ) : (
                <div className="relative flex-1 flex flex-col justify-between overflow-hidden select-none bg-gradient-to-b from-orange-50 via-amber-50 to-orange-100 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/40">
                    {/* Customer & Cat Chef Counter */}
                    <div className="pt-4 sm:pt-5 px-4 flex flex-col items-center gap-2 z-20">
                        <div className="flex items-center gap-3">
                            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white dark:bg-slate-800 border-3 shadow-md flex items-center justify-center text-3xl sm:text-4xl transition-transform ${
                                chefMood === 'happy' ? 'border-emerald-400 scale-110' : chefMood === 'oops' ? 'border-rose-400 animate-shake' : 'border-orange-300'
                            }`}>
                                {chefMood === 'happy' ? '😻' : chefMood === 'oops' ? '🙀' : '🐱'}
                            </div>
                            <div className="bg-white dark:bg-slate-800 border-2 border-orange-300 dark:border-orange-700 rounded-2xl px-4 sm:px-5 py-2.5 shadow-md max-w-xs sm:max-w-md flex items-center gap-3">
                                <div className="text-left">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-orange-500 block">
                                        🔔 Khách gọi món mang nghĩa:
                                    </span>
                                    <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                                        {order.target.shortMeaning}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => speakJapanese(order.target.rawCard)}
                                    className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
                                    title="Nghe phát âm"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Dual Kaiten-Zushi Conveyor Belts */}
                    <div className="relative flex-1 flex flex-col justify-center gap-6 sm:gap-9 py-4 overflow-hidden">
                        {[0, 1].map(beltIdx => (
                            <div key={beltIdx} className="relative w-full h-24 sm:h-28 flex items-center">
                                <div className="absolute inset-x-0 h-14 sm:h-16 bg-slate-700 dark:bg-slate-800 border-y-4 border-slate-500 dark:border-slate-600 shadow-inner" />
                                <div
                                    className="pointer-events-none absolute inset-x-0 h-2 opacity-30"
                                    style={{
                                        backgroundImage: 'repeating-linear-gradient(90deg, #fff 0px, #fff 16px, transparent 16px, transparent 36px)',
                                    }}
                                />

                                {order.plates
                                    .filter(p => p.belt === beltIdx && !p.served)
                                    .map(plate => (
                                        <button
                                            key={plate.uid}
                                            type="button"
                                            onPointerDown={() => handleServePlate(plate, 0)}
                                            style={{ left: `${plate.x}%` }}
                                            className="absolute -translate-x-1/2 z-10 group cursor-pointer active:scale-90 transition-transform touch-manipulation"
                                        >
                                            <div className={`px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border-3 shadow-lg flex items-center gap-2 text-white ${plate.plateColor} group-hover:-translate-y-1 transition-transform`}>
                                                <span className="w-5 h-5 rounded-full bg-black/25 font-mono font-black text-[11px] flex items-center justify-center">
                                                    {plate.ticketNum}
                                                </span>
                                                <span className="text-lg sm:text-xl drop-shadow-xs">{plate.emoji}</span>
                                                <span className="font-japanese font-black text-sm sm:text-lg whitespace-nowrap drop-shadow-2xs">
                                                    {plate.card.term}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                            </div>
                        ))}
                    </div>

                    {/* Wooden Sushi Counter + Keyboard Order Input (Desktop; mobile taps plates directly) */}
                    <form
                        onSubmit={handleTypeOrder}
                        className="hidden sm:flex bg-amber-900/95 dark:bg-amber-950 border-t-4 border-amber-600 px-5 py-2.5 items-center justify-center gap-2 z-30"
                    >
                        <Keyboard className="w-4 h-4 text-amber-300 shrink-0 hidden sm:block" />
                        <input
                            type="text"
                            value={typedDish}
                            onChange={(e) => setTypedDish(e.target.value)}
                            placeholder={isEnglishMode
                                ? 'Gõ từ tiếng Anh để phục vụ ngay (+50đ) — hoặc nhấn phím 1-5 / chạm đĩa'
                                : 'Gõ tên món / Romaji để phục vụ ngay (+50đ) — hoặc nhấn phím 1-5 / chạm đĩa'}
                            className={`flex-1 max-w-lg px-3.5 py-2 rounded-xl bg-amber-950/70 border-2 text-amber-50 placeholder-amber-200/60 text-xs sm:text-sm font-bold outline-none ${
                                missFlash ? 'border-rose-400 animate-shake' : 'border-amber-700 focus:border-amber-300'
                            }`}
                            autoComplete="off"
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs cursor-pointer shrink-0"
                        >
                            Lên món
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};
