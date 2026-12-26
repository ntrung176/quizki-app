import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, ChevronDown, ChevronUp, Trophy, X, Shuffle } from 'lucide-react';
import {
    VOCAB_GAMES,
    ACCENT_STYLES,
    normalizeGameCards,
    getGameBestScore,
    getLocalizedGameMeta,
} from './vocabGameUtils';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { arcadeBgm } from './gameAudioEngine';
import { GameIllustration } from './GameIllustrations';
import { GoldMinerGame } from './games/GoldMinerGame';
import { ArcheryTargetGame } from './games/ArcheryTargetGame';
import { SushiConveyorGame } from './games/SushiConveyorGame';
import { TrainSwitchGame } from './games/TrainSwitchGame';
import { VocabSnakeGame } from './games/VocabSnakeGame';
import { BrickBreakerGame } from './games/BrickBreakerGame';
import { CannonBlastGame } from './games/PhysicsActionGames';
import { TowerCraneGame } from './games/TowerCraneGame';
import { DragonBoatGame } from './games/DragonBoatGame';
import { TreasureVaultGame } from './games/TreasureVaultGame';

const GAME_COMPONENTS = {
    gold_miner: GoldMinerGame,
    archery_target: ArcheryTargetGame,
    sushi_conveyor: SushiConveyorGame,
    vocab_snake: VocabSnakeGame,
    cannon_blast: CannonBlastGame,
    tower_crane: TowerCraneGame,
    brick_breaker: BrickBreakerGame,
    train_switch: TrainSwitchGame,
    dragon_boat: DragonBoatGame,
    treasure_vault: TreasureVaultGame,
};

const VocabGamesSection = ({ cards = [], folderId = 'all', folderName = '' }) => {
    const { isEnglishMode } = useTargetLanguage();
    const [isExpanded, setIsExpanded] = useState(false);
    const [activeGameId, setActiveGameId] = useState(null);
    const [showPickerOverlay, setShowPickerOverlay] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [bgmEnabled, setBgmEnabled] = useState(false);
    const [bestTick, setBestTick] = useState(0);

    const normalizedCards = useMemo(() => normalizeGameCards(cards), [cards]);

    // Lock body scroll while playing or browsing inside the full-screen arcade overlay
    useEffect(() => {
        if (!activeGameId && !showPickerOverlay) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, [activeGameId, showPickerOverlay]);

    // Cheerful Marimba BGM lifecycle — plays only when actively inside a game with BGM enabled
    useEffect(() => {
        if (activeGameId && !showPickerOverlay && bgmEnabled) {
            arcadeBgm.start();
        } else {
            arcadeBgm.stop();
        }
        return () => arcadeBgm.stop();
    }, [activeGameId, showPickerOverlay, bgmEnabled]);

    if (normalizedCards.length === 0) return null;

    const handleLaunchGame = (gameId) => {
        const meta = VOCAB_GAMES.find(g => g.id === gameId);
        if (!meta || normalizedCards.length < meta.minCards) return;
        setShowPickerOverlay(false);
        setActiveGameId(gameId);
    };

    const handleLaunchRandom = () => {
        const playable = VOCAB_GAMES.filter(g => normalizedCards.length >= g.minCards);
        if (playable.length === 0) return;
        const picked = playable[Math.floor(Math.random() * playable.length)];
        handleLaunchGame(picked.id);
    };

    const handleCloseArcade = () => {
        arcadeBgm.stop();
        setActiveGameId(null);
        setShowPickerOverlay(false);
        setBestTick(t => t + 1);
    };

    const ActiveGameComponent = activeGameId ? GAME_COMPONENTS[activeGameId] : null;

    const renderGameCard = (rawGame, compact = false) => {
        const game = getLocalizedGameMeta(rawGame, isEnglishMode);
        const style = ACCENT_STYLES[game.accent] || ACCENT_STYLES.emerald;
        const disabled = normalizedCards.length < game.minCards;
        // Refresh cached personal best whenever a game session closes
        const best = bestTick >= 0 ? getGameBestScore(folderId, game.id) : null;

        return (
            <button
                key={game.id}
                type="button"
                disabled={disabled}
                onClick={() => handleLaunchGame(game.id)}
                className={`group relative flex flex-col items-center text-center rounded-2xl border-2 border-b-4 transition-all select-none ${
                    compact ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4'
                } ${
                    disabled
                        ? 'opacity-45 cursor-not-allowed bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                        : `bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 ${style.hoverBorder} active:translate-y-0.5 active:border-b-2 shadow-xs hover:shadow-md cursor-pointer`
                }`}
            >
                {/* Best Score Trophy Badge */}
                {best !== null && (
                    <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100/95 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-[9.5px] font-black font-mono shadow-xs">
                        <Trophy className="w-2.5 h-2.5" />
                        {game.lowerIsBetter ? `${best}s` : best}
                    </span>
                )}

                {/* Handcrafted Illustrated Scene Cover */}
                <div className="w-full flex items-center justify-center mb-2.5 overflow-hidden rounded-xl">
                    <GameIllustration
                        gameId={game.id}
                        className={`${
                            compact ? 'w-full max-w-[132px] h-[78px] sm:h-[84px]' : 'w-full max-w-[152px] h-[94px]'
                        } transition-transform duration-300 group-hover:scale-105 drop-shadow-xs`}
                    />
                </div>

                {/* Bold Uppercase Title & 1-Line Subtitle */}
                <div className="font-black text-[11.5px] sm:text-xs uppercase tracking-tight text-slate-900 dark:text-white leading-snug line-clamp-1">
                    {game.name}
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 font-semibold leading-snug line-clamp-2 mt-0.5 min-h-[26px]">
                    {disabled ? `Cần ít nhất ${game.minCards} từ` : game.shortDesc}
                </div>
            </button>
        );
    };

    return (
        <>
            {/* Compact Collapsible Games Bar inside Sổ tay */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-b-3 sm:border-b-4 border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all">
                {/* Header Row (~64px height when collapsed) */}
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsExpanded(prev => !prev)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setIsExpanded(prev => !prev);
                        }
                    }}
                    className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors select-none"
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500 border-b-3 border-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
                            <Gamepad2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                                    Trò chơi học từ
                                </h3>
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                                    10 game kinh điển
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                                {isEnglishMode
                                    ? 'Đào Vàng, Bắn Bia, Quầy Fast Food, Rắn Săn Từ, Hải Tặc, Metro Express...'
                                    : 'Đào Vàng, Bắn Bia, Băng Chuyền Sushi, Rắn Săn Từ, Hải Tặc, Xếp Tháp...'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchRandom();
                            }}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-[11px] transition-all cursor-pointer shadow-xs"
                            title="Chơi ngẫu nhiên 1 trò chơi"
                        >
                            <Shuffle className="w-3.5 h-3.5" />
                            <span>Chơi ngẫu nhiên</span>
                        </button>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-extrabold">
                            <span className="hidden xs:inline">{isExpanded ? 'Thu gọn' : 'Chọn trò'}</span>
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                    </div>
                </div>

                {/* Expanded Fresh Illustrated 10-Game Grid */}
                {isExpanded && (
                    <div className="px-3.5 sm:px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800/80 bg-sky-50/40 dark:bg-slate-950/30 animate-fade-in">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 pt-2.5">
                            {VOCAB_GAMES.map(game => renderGameCard(game, true))}
                        </div>
                    </div>
                )}
            </div>

            {/* Full-Screen Arcade Modal (Active Game or Fresh Illustrated Game Switcher) */}
            {(activeGameId || showPickerOverlay) && typeof document !== 'undefined' && createPortal(
                <div
                    className="fixed inset-0 z-[120] h-[100dvh] w-full bg-sky-50 dark:bg-slate-950 flex flex-col overflow-hidden animate-fade-in"
                    style={{
                        paddingTop: 'env(safe-area-inset-top)',
                        paddingBottom: 'env(safe-area-inset-bottom)',
                    }}
                >
                    {showPickerOverlay || !ActiveGameComponent ? (
                        <div className="flex flex-col h-full w-full min-h-0">
                            <div className="w-full flex items-center justify-between gap-2 px-3 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-white flex items-center justify-center shrink-0">
                                        <Gamepad2 className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                                            Kho 10 trò chơi kinh điển
                                        </h2>
                                        {folderName && (
                                            <p className="text-[11px] sm:text-xs font-semibold text-slate-400 truncate">
                                                Sổ tay: {folderName} • {normalizedCards.length} từ
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={handleLaunchRandom}
                                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 text-white font-black text-xs cursor-pointer"
                                    >
                                        <Shuffle className="w-3.5 h-3.5" /> Ngẫu nhiên
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCloseArcade}
                                        className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:hover:bg-rose-900/60 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 flex items-center justify-center gap-1 font-black text-xs cursor-pointer"
                                        aria-label="Thoát"
                                    >
                                        <X className="w-4 h-4 stroke-[2.75]" />
                                        <span>Thoát</span>
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-sky-50/80 via-white to-emerald-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
                                <div className="max-w-5xl mx-auto">
                                    <p className="text-center text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mb-5">
                                        Chọn trò chơi yêu thích để vừa giải trí vừa thuộc sâu từ vựng
                                    </p>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                                        {VOCAB_GAMES.map(game => renderGameCard(game, false))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <ActiveGameComponent
                            key={activeGameId}
                            cards={normalizedCards}
                            folderId={folderId}
                            isEnglishMode={isEnglishMode}
                            soundEnabled={soundEnabled}
                            onToggleSound={() => setSoundEnabled(s => !s)}
                            bgmEnabled={bgmEnabled}
                            onToggleBgm={() => setBgmEnabled(b => !b)}
                            onSwitchGame={() => {
                                setBestTick(t => t + 1);
                                setShowPickerOverlay(true);
                            }}
                            onClose={handleCloseArcade}
                        />
                    )}
                </div>,
                document.body
            )}
        </>
    );
};

export default VocabGamesSection;
