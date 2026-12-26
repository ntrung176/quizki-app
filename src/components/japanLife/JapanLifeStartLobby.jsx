import React from 'react';
import {
    Play, UserCog, Repeat2, BookOpen, BookMarked, Coins, Star, Sparkles,
    CheckCircle2, Maximize2, ArrowUpRight, Volume2, Gamepad2, Sliders
} from 'lucide-react';
import JapanSceneArtwork from './JapanSceneArtwork';
import { WORLD_ZONES, CHARACTER_ROLES, ALL_3D_VOCAB } from '../../data/japanLife3DData';
import { getFluencyRank } from '../../data/japanLifeWorld';

/**
 * Clean Outside Start Lobby Screen (displayed inside QuizKi before entering Fullscreen 3D World)
 */
const JapanLifeStartLobby = ({
    gameState,
    storyProgress,
    graphicsPreset,
    srsDueCount = 0,
    srsTotalJaCount = 0,
    saved3DVocabCount = 0,
    onStartFullscreen,
    onOpenCharacterCreator,
    onOpenGraphicsSettings,
    onStartZone,
    onOpenStoryJournal,
    onOpenSrsPanel,
    onOpenVocabPanel,
    onOpenQuizKiSrs,
}) => {
    const hasCharacter = Boolean(gameState?.character);
    const role = CHARACTER_ROLES.find((r) => r.id === gameState?.character?.roleId) || CHARACTER_ROLES[0];
    const rank = getFluencyRank(gameState?.fluency || 0);
    const activeZone = WORLD_ZONES.find((z) => z.id === gameState?.activeZoneId) || WORLD_ZONES[0];

    return (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 pt-2 pb-8 space-y-4 animate-fade-in">
            {/* Hero Cover Card */}
            <div className="rounded-3xl overflow-hidden border-2 border-b-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
                <div className="relative">
                    <JapanSceneArtwork sceneType="izakaya" timeOfDay="evening" className="w-full h-48 sm:h-60" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/45 to-slate-950/15" />

                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-black shadow-sm">
                            <Gamepad2 className="w-3.5 h-3.5" /> 3D LIFE-SIM • TIẾNG NHẬT
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 text-amber-300 text-[11px] font-black backdrop-blur-xs border border-white/15">
                            <Volume2 className="w-3.5 h-3.5" /> Giọng AI Nhật + Âm môi trường Kansai
                        </span>
                    </div>

                    <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="text-white space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-sm">
                                    Tadaima Kansai 3D (Osaka)
                                </h1>
                                <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-japanese font-black">
                                    ただいま関西・大阪
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-200 font-medium max-w-xl">
                                Nhập vai <b>Du học sinh Báo ASAHI (新聞奨学生)</b> khoác đồng phục <b>Hikari Academy</b> qua <b>6 Chương & {WORLD_ZONES.length} khu 3D Kansai – Osaka</b>: Sân bay Kansai (KIX), Tiệm Báo ASAHI, lái Super Cub phát báo 8 hộ, <b>Starbucks Namba</b>, Ga JR Osaka, Dōtonbori tới Pháo Hoa Đền Osaka Tenmangu!
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={onStartFullscreen}
                                className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 active:translate-y-0.5 active:border-b-2 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-xl transition-all"
                            >
                                <Play className="w-4 h-4 fill-current" />
                                <span>{hasCharacter ? `Tiếp tục (${activeZone.name})` : 'Bắt đầu tạo nhân vật 3D'}</span>
                                <Maximize2 className="w-3.5 h-3.5 opacity-75" />
                            </button>
                            {hasCharacter && (
                                <button
                                    type="button"
                                    onClick={onOpenCharacterCreator}
                                    className="px-4 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer backdrop-blur-xs transition-all"
                                >
                                    <UserCog className="w-4 h-4" /> Nhân vật
                                </button>
                            )}
                            {onOpenGraphicsSettings && (
                                <button
                                    type="button"
                                    onClick={onOpenGraphicsSettings}
                                    className="px-3.5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer backdrop-blur-xs transition-all"
                                    title="Chỉnh cấu hình đồ hoạ 3D chống giật lag"
                                >
                                    <Sliders className="w-4 h-4 text-sky-300" />
                                    <span>Đồ hoạ: {graphicsPreset?.shortLabel || 'Vừa'}</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Compact Live Player Profile & Stats Strip */}
                <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-xl flex items-center justify-center shrink-0">
                            {rank.badge}
                        </span>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-slate-400">Nhân vật</p>
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                {hasCharacter ? `${gameState.character.name} (${role.label})` : 'Chưa tạo'}
                            </p>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <Coins className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-slate-400">Ví Yên & Sao</p>
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                ¥{(gameState.yen || 0).toLocaleString()} • ★{gameState.stars || 0}
                            </p>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                            <Repeat2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-slate-400">Thẻ SRS QuizKi</p>
                            <p className="text-xs font-black text-sky-700 dark:text-sky-300 truncate">
                                {srsDueCount > 0 ? `${srsDueCount} thẻ đến hạn` : `${srsTotalJaCount} thẻ đã lưu`}
                            </p>
                        </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase text-slate-400">Từ trong game</p>
                            <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 truncate">
                                {saved3DVocabCount}/{ALL_3D_VOCAB.length} đã vào SRS
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 6-Chapter Storyline Progress Banner */}
            {storyProgress && (
                <button
                    type="button"
                    onClick={onOpenStoryJournal}
                    className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-amber-50/60 dark:hover:bg-slate-800/90 border-2 border-b-4 border-amber-300 dark:border-amber-700/80 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer shadow-xs transition-all active:translate-y-0.5"
                >
                    <div className="flex items-start gap-3 min-w-0">
                        <span className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-2xl flex items-center justify-center shrink-0">
                            {storyProgress.currentChapter.badge}
                        </span>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                                    Cốt truyện • {storyProgress.overallPercent}%
                                </span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">
                                    {storyProgress.currentChapter.title}
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                                {storyProgress.nextObjective
                                    ? `Mục tiêu tiếp theo: ${storyProgress.nextObjective.label}`
                                    : '🎉 Bạn đã hoàn thành toàn bộ 6 Chương Tadaima Tokyo!'}
                            </p>
                        </div>
                    </div>
                    <span className="px-3.5 py-2 rounded-xl bg-emerald-500 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0">
                        <BookMarked className="w-3.5 h-3.5" /> Mở Nhật Ký (6 Chương)
                    </span>
                </button>
            )}

            {/* Quick SRS & Vocab Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={onOpenSrsPanel}
                    className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border-b-4 border-emerald-800 active:translate-y-0.5 text-white text-left flex items-center justify-between gap-3 cursor-pointer shadow-sm transition-all"
                >
                    <div className="space-y-0.5 min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                            <Repeat2 className="w-3 h-3" /> Đồng bộ Anki SRS thật
                        </span>
                        <h3 className="text-sm sm:text-base font-black">
                            Ca Làm Thêm Săn Từ SRS ({srsDueCount > 0 ? `${srsDueCount} thẻ đến hạn` : `${srsTotalJaCount} thẻ`})
                        </h3>
                        <p className="text-[11px] text-emerald-50/90">
                            Ôn trực tiếp bộ thẻ tiếng Nhật QuizKi, kiếm Yên & cộng XP thật!
                        </p>
                    </div>
                    <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />
                </button>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-sky-500" /> Sổ tay Từ vựng & Tiệm Konbini
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Lưu toàn bộ từ vựng đời sống Nhật Bản vào Sổ tay SRS của bạn với 1 chạm.
                        </p>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={onOpenVocabPanel}
                            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-black cursor-pointer"
                        >
                            Mở Sổ tay
                        </button>
                        <button
                            type="button"
                            onClick={onOpenQuizKiSrs}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                            SRS chính <ArrowUpRight className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            </div>

            {/* 5 Walkable 3D Zones Quick Entry Grid */}
            <div className="space-y-2.5">
                <h2 className="text-sm font-black text-slate-800 dark:text-white flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span>Chọn nhanh {WORLD_ZONES.length} khu vực 3D để vào chơi toàn màn hình</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {WORLD_ZONES.map((z) => {
                        const doneSpots = z.hotspots.filter((h) => (h.type === 'dialogue' || h.type === 'asahi_prep') && gameState.completedHotspots?.[h.id]).length;
                        const totalSpots = z.hotspots.filter((h) => h.type === 'dialogue' || h.type === 'asahi_prep').length;
                        return (
                            <button
                                key={z.id}
                                type="button"
                                onClick={() => onStartZone(z.id)}
                                className="group text-left p-3.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-emerald-50/50 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500 active:translate-y-0.5 transition-all cursor-pointer flex items-start gap-3"
                            >
                                <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform">
                                    {z.badge}
                                </span>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="font-black text-sm text-slate-900 dark:text-white truncate">{z.name}</span>
                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-black shrink-0">{z.level}</span>
                                    </div>
                                    <p className="text-[11px] font-japanese font-bold text-slate-400 truncate">{z.jaName}</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">{z.subtitle}</p>
                                    <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Nhiệm vụ: {doneSpots}/{totalSpots}
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default JapanLifeStartLobby;
