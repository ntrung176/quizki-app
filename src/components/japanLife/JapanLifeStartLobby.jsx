import React from 'react';
import { Play, UserCog, Sliders, Star } from 'lucide-react';
import JapanSceneArtwork from './JapanSceneArtwork';
import { WORLD_ZONES } from '../../data/japanLife3DData';

/**
 * Minimalist Game Title Screen (displayed cleanly inside QuizKi before entering Fullscreen 3D World)
 * Keeps all heavy navigation, zones, SRS, and story panels cleanly inside the fullscreen game HUD.
 * Strictly zero purple/violet/indigo palette.
 */
const JapanLifeStartLobby = ({
    gameState,
    storyProgress,
    graphicsPreset,
    onStartFullscreen,
    onOpenCharacterCreator,
    onOpenGraphicsSettings,
}) => {
    const hasCharacter = Boolean(gameState?.character);
    const activeZone = WORLD_ZONES.find((z) => z.id === gameState?.activeZoneId) || WORLD_ZONES[0];

    return (
        <div className="w-full max-w-xl mx-auto px-3 sm:px-4 py-6 sm:py-10 animate-fade-in">
            <div className="rounded-3xl overflow-hidden border-2 border-b-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
                {/* Clean Scenic Game Cover Artwork */}
                <div className="relative">
                    <JapanSceneArtwork sceneType="izakaya" timeOfDay="evening" className="w-full h-56 sm:h-68" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/35 to-transparent" />

                    {/* Top-right subtle Japanese subtitle badge */}
                    <div className="absolute top-3.5 right-3.5">
                        <span className="px-2.5 py-1 rounded-full bg-slate-950/70 border border-white/15 text-amber-300 text-[11px] font-japanese font-black backdrop-blur-xs">
                            ただいま関西・大阪
                        </span>
                    </div>

                    {/* Clean Centered Game Title over artwork bottom */}
                    <div className="absolute bottom-5 left-5 right-5 text-center space-y-1.5">
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-sm">
                            Tadaima Kansai 3D
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-200 font-semibold">
                            Nhập vai Du học sinh Báo ASAHI tại Osaka • Vừa chơi vừa học tiếng Nhật
                        </p>
                    </div>
                </div>

                {/* Minimal Action Panel */}
                <div className="p-5 sm:p-6 space-y-3.5 text-center">
                    {/* Subtle single-line resume status (only if player already started) */}
                    {hasCharacter && (
                        <div className="inline-flex items-center justify-center gap-2 flex-wrap px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/90 text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span>{activeZone.badge} {activeZone.name}</span>
                            {storyProgress && (
                                <>
                                    <span className="text-slate-400">•</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-black">
                                        Chương {storyProgress.currentChapter.number}/6
                                    </span>
                                </>
                            )}
                            <span className="text-slate-400">•</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-black">
                                <Star className="w-3 h-3 fill-current" /> {gameState.stars || 0}
                            </span>
                        </div>
                    )}

                    {/* ONE Big Primary Start / Continue Button */}
                    <button
                        type="button"
                        onClick={onStartFullscreen}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-base inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-lg transition-all"
                    >
                        <Play className="w-5 h-5 fill-current" />
                        <span>{hasCharacter ? 'Tiếp tục chơi' : 'Bắt đầu game'}</span>
                    </button>

                    {/* Minimal Compact Secondary Utility Row */}
                    <div className="flex items-center justify-center gap-2 pt-0.5">
                        {hasCharacter && onOpenCharacterCreator && (
                            <button
                                type="button"
                                onClick={onOpenCharacterCreator}
                                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                                <UserCog className="w-3.5 h-3.5 text-amber-500" />
                                <span>Nhân vật</span>
                            </button>
                        )}
                        {onOpenGraphicsSettings && (
                            <button
                                type="button"
                                onClick={onOpenGraphicsSettings}
                                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                                <Sliders className="w-3.5 h-3.5 text-sky-500" />
                                <span>Đồ hoạ: {graphicsPreset?.shortLabel || 'Vừa'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JapanLifeStartLobby;
