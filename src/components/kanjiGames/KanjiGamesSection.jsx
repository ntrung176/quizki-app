import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, Trophy, Play, X, Shuffle } from 'lucide-react';
import { ACCENT_STYLES } from '../vocabGames/vocabGameUtils';
import { arcadeBgm } from '../vocabGames/gameAudioEngine';
import {
    KANJI_GAMES,
    normalizeKanjiItems,
    getKanjiGameBestScore,
} from './kanjiGameUtils';
import { KanjiGameIllustration } from './KanjiGameIllustrations';
import { KanjiSliceGame } from './games/KanjiSliceGame';
import { WhackAKanjiGame } from './games/WhackAKanjiGame';
import { KanjiBalloonGame } from './games/KanjiBalloonGame';
import { KanjiMemoryGame } from './games/KanjiMemoryGame';
import { KanjiTileConnectGame } from './games/KanjiTileConnectGame';
import { KanjiBombDefuseGame } from './games/KanjiBombDefuseGame';
import { KanjiFallingGame } from './games/KanjiFallingGame';
import { KanjiMillionaireGame } from './games/KanjiMillionaireGame';
import { KanjiFishingGame } from './games/KanjiFishingGame';
import { KanjiRunnerGame } from './games/KanjiRunnerGame';

const KANJI_GAME_COMPONENTS = {
    kanji_slice: KanjiSliceGame,
    whack_a_kanji: WhackAKanjiGame,
    kanji_balloon: KanjiBalloonGame,
    kanji_memory: KanjiMemoryGame,
    kanji_tile_connect: KanjiTileConnectGame,
    kanji_bomb_defuse: KanjiBombDefuseGame,
    kanji_falling: KanjiFallingGame,
    kanji_millionaire: KanjiMillionaireGame,
    kanji_fishing: KanjiFishingGame,
    kanji_runner: KanjiRunnerGame,
};

/**
 * 10 Mobile-First Kanji Arcade Games embedded directly inside Kanji Lesson Practice Mode.
 * Launches full-screen with safe-area padding & an unmistakable always-visible Exit button.
 */
const KanjiGamesSection = ({
    todayKanji = [],
    allKanji = [],
    level = 'N5',
    day = 1,
}) => {
    const [activeGameId, setActiveGameId] = useState(null);
    const [showPickerOverlay, setShowPickerOverlay] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(() => {
        try { return localStorage.getItem('quizki_game_sfx') !== 'false'; } catch { return true; }
    });
    const [bgmEnabled, setBgmEnabled] = useState(() => {
        try { return localStorage.getItem('quizki_game_bgm') === 'true'; } catch { return false; }
    });
    const [bestTick, setBestTick] = useState(0);

    const lessonKey = `${level}_day${day}`;
    const lessonItems = useMemo(() => normalizeKanjiItems(todayKanji), [todayKanji]);
    const fallbackPool = useMemo(() => {
        const sameLevel = (allKanji || []).filter(k => !k.level || k.level === level);
        const source = sameLevel.length >= 12 ? sameLevel : (allKanji || []);
        return normalizeKanjiItems(source.slice(0, 120));
    }, [allKanji, level]);

    useEffect(() => {
        try { localStorage.setItem('quizki_game_sfx', String(soundEnabled)); } catch { /* ignore */ }
    }, [soundEnabled]);

    useEffect(() => {
        try { localStorage.setItem('quizki_game_bgm', String(bgmEnabled)); } catch { /* ignore */ }
    }, [bgmEnabled]);

    useEffect(() => {
        if (activeGameId && !showPickerOverlay && bgmEnabled) {
            arcadeBgm.start();
        } else {
            arcadeBgm.stop();
        }
        return () => arcadeBgm.stop();
    }, [activeGameId, showPickerOverlay, bgmEnabled]);

    if (lessonItems.length < 2) return null;

    const handleLaunchGame = (gameId) => {
        setShowPickerOverlay(false);
        setActiveGameId(gameId);
    };

    const handleLaunchRandom = () => {
        const picked = KANJI_GAMES[Math.floor(Math.random() * KANJI_GAMES.length)];
        if (picked) handleLaunchGame(picked.id);
    };

    const handleCloseArcade = () => {
        arcadeBgm.stop();
        setActiveGameId(null);
        setShowPickerOverlay(false);
        setBestTick(t => t + 1);
    };

    const ActiveGameComponent = activeGameId ? KANJI_GAME_COMPONENTS[activeGameId] : null;

    const renderGameCard = (game) => {
        const accentCfg = ACCENT_STYLES[game.accent] || ACCENT_STYLES.emerald;
        const best = bestTick >= 0 ? getKanjiGameBestScore(lessonKey, game.id) : null;

        return (
            <button
                key={game.id}
                type="button"
                onClick={() => handleLaunchGame(game.id)}
                className={`group text-left rounded-2xl border-2 border-b-4 transition-all overflow-hidden flex flex-col bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:border-b-2 cursor-pointer ${accentCfg.hoverBorder}`}
            >
                <div className="relative w-full h-[82px] sm:h-[96px] overflow-hidden border-b border-slate-100 dark:border-slate-800/80">
                    <KanjiGameIllustration gameId={game.id} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-[9px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 shadow-2xs">
                        {game.sourceTag}
                    </span>
                    <span className="absolute bottom-1.5 right-1.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-emerald-500 border-2 border-white text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                        <Play className="w-3 h-3 fill-white ml-0.5" />
                    </span>
                </div>

                <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                    <div>
                        <div className="font-black text-xs sm:text-[13px] text-slate-900 dark:text-white leading-tight line-clamp-1">
                            {game.name}
                        </div>
                        <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mt-0.5">
                            {game.shortDesc}
                        </p>
                    </div>
                    {best !== null && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-600 dark:text-amber-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> {best}đ
                        </span>
                    )}
                </div>
            </button>
        );
    };

    return (
        <>
            <div className="rounded-3xl bg-white/95 dark:bg-slate-900/95 border-2 border-b-4 border-emerald-200/90 dark:border-emerald-900/60 shadow-xs overflow-hidden">
                <div className="px-3.5 sm:px-5 py-3 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 border-b-2 border-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                            <Gamepad2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                                10 Trò chơi Kanji
                            </h2>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                                Vừa chơi vừa nhớ {lessonItems.length} chữ bài học này
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleLaunchRandom}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs transition-all cursor-pointer shadow-xs shrink-0"
                    >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Ngẫu nhiên</span>
                    </button>
                </div>

                <div className="p-3 sm:p-4 bg-sky-50/40 dark:bg-slate-950/30">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
                        {KANJI_GAMES.map(renderGameCard)}
                    </div>
                </div>
            </div>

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
                                            10 Trò chơi Kanji
                                        </h2>
                                        <p className="text-[11px] font-semibold text-slate-400 truncate">
                                            {level} - Ngày {day} • {lessonItems.length} chữ Kanji
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={handleLaunchRandom}
                                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 text-white font-black text-xs cursor-pointer"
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
                            <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 bg-gradient-to-b from-sky-50/80 via-white to-emerald-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
                                <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
                                    {KANJI_GAMES.map(renderGameCard)}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <ActiveGameComponent
                            key={activeGameId}
                            kanjiItems={lessonItems}
                            fallbackPool={fallbackPool}
                            lessonKey={lessonKey}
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

export default KanjiGamesSection;
