import React, { useState, useEffect } from 'react';
import {
    BookMarked, Heart, CheckCircle2, Circle, Sparkles, Volume2,
    Navigation, Trophy, X, ChevronRight, Coins, Star
} from 'lucide-react';
import { WORLD_ZONES } from '../../data/japanLife3DData';
import { computeKansaiAchievements } from '../../data/japanLifeAchievements';
import { playGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Cinematic Story Chapter Milestone Cutscene (Intro or Chapter Complete Reward Claim)
 */
export const JapanStoryCutsceneModal = ({
    chapter,
    mode = 'complete', // 'intro' | 'complete'
    soundEnabled = true,
    onClaimAndContinue,
    onClose,
}) => {
    useEffect(() => {
        if (!chapter) return;
        if (soundEnabled) {
            if (mode === 'complete') sfxVictoryFanfare();
            if (chapter.quoteJa) {
                setTimeout(() => playGameAiVoice(chapter.quoteJa, chapter.quoteVoice || 'female'), 320);
            }
        }
    }, [chapter, mode, soundEnabled]);

    if (!chapter) return null;
    const isComplete = mode === 'complete';

    return (
        <div className="fixed inset-0 z-[115] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500 shadow-2xl overflow-hidden">
                {/* Warm Cinematic Header */}
                <div className="p-5 sm:p-6 bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-600 text-white relative">
                    <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-black uppercase tracking-wider">
                            {isComplete ? <><Trophy className="w-3.5 h-3.5 text-amber-300" /> Hoàn thành Chương {chapter.number}/6</> : <><BookMarked className="w-3.5 h-3.5" /> Cốt truyện • Chương {chapter.number}/6</>}
                        </span>
                        <span className="text-3xl">{chapter.badge}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black mt-3 leading-tight">{chapter.title}</h2>
                    <p className="text-xs font-japanese font-bold text-emerald-100 mt-0.5">{chapter.jaTitle}</p>
                </div>

                {/* Story Body */}
                <div className="p-5 sm:p-6 space-y-4">
                    <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700 flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                            <p className="text-sm font-japanese font-black text-slate-900 dark:text-white leading-snug">
                                「{chapter.quoteJa}」
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-1">
                                {chapter.quoteVi}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => playGameAiVoice(chapter.quoteJa, chapter.quoteVoice || 'female')}
                            className="p-2 rounded-xl bg-white dark:bg-slate-700 hover:bg-sky-50 dark:hover:bg-slate-600 text-sky-600 dark:text-sky-300 border border-amber-200 dark:border-slate-600 cursor-pointer shrink-0"
                            title="Nghe lời thoại AI"
                        >
                            <Volume2 className="w-4 h-4" />
                        </button>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                        {isComplete ? chapter.outroStory : chapter.introStory}
                    </p>

                    {isComplete && (
                        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-around gap-2">
                            <div className="text-center">
                                <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Danh vọng</span>
                                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> +{chapter.rewardStars}
                                </span>
                            </div>
                            <div className="text-center">
                                <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Kinh nghiệm</span>
                                <span className="text-base font-black text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                                    <Sparkles className="w-4 h-4" /> +{chapter.rewardXp} XP
                                </span>
                            </div>
                            <div className="text-center">
                                <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Giao tiếp</span>
                                <span className="text-base font-black text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                                    <Coins className="w-4 h-4" /> +35 Điểm
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                        {!isComplete && onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black cursor-pointer"
                            >
                                Đóng
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => (isComplete ? onClaimAndContinue?.(chapter) : onClose?.())}
                            className="flex-1 py-3 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                        >
                            <span>{isComplete ? (chapter.number < 6 ? `Nhận thưởng & Mở Chương ${chapter.number + 1}` : 'Nhận thưởng Huyền Thoại Kansai!') : 'Bắt đầu Chương này'}</span>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

/**
 * Full Story Journal Modal (6-Chapter Kansai Journey + 8 NPC Bonds + Kansai Student Achievements!)
 */
const JapanStoryJournalModal = ({
    storyProgress,
    gameState,
    onJumpToObjective,
    onClaimChapter,
    onClose,
}) => {
    const [tab, setTab] = useState('chapters'); // 'chapters' | 'bonds' | 'achievements'
    if (!storyProgress) return null;

    const { chaptersWithState, overallPercent, doneObjs, totalObjs, characterBonds } = storyProgress;
    const achievements = computeKansaiAchievements(gameState);

    return (
        <div className="fixed inset-0 z-[105] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-3xl max-h-[88dvh] overflow-y-auto rounded-3xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-2xl space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <BookMarked className="w-5 h-5 text-emerald-500" /> Nhật Ký Du Học Sinh Kansai – Osaka
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Cốt truyện: <b className="text-emerald-600 dark:text-emerald-400">{doneObjs}/{totalObjs} cột mốc ({overallPercent}%)</b> • Thành tựu: <b className="text-amber-600 dark:text-amber-400">{achievements.unlockedCount}/{achievements.totalCount}</b>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Global Progress Bar */}
                <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-500"
                        style={{ width: `${overallPercent}%` }}
                    />
                </div>

                {/* Tabs */}
                <div className="inline-flex flex-wrap p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 gap-1">
                    <button
                        type="button"
                        onClick={() => setTab('chapters')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                            tab === 'chapters'
                                ? 'bg-emerald-500 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                        }`}
                    >
                        <BookMarked className="w-3.5 h-3.5" /> 6 Chương
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('bonds')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                            tab === 'bonds'
                                ? 'bg-rose-500 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Heart className="w-3.5 h-3.5" /> Nhân vật (8)
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('achievements')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                            tab === 'achievements'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Trophy className="w-3.5 h-3.5" /> Thành tựu ({achievements.unlockedCount}/{achievements.totalCount})
                    </button>
                </div>

                {tab === 'chapters' ? (
                    <div className="space-y-3">
                        {chaptersWithState.map((ch) => (
                            <div
                                key={ch.id}
                                className={`p-4 rounded-2xl border-2 space-y-3 ${
                                    ch.isComplete
                                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3 min-w-0">
                                        <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0">
                                            {ch.badge}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">{ch.title}</h4>
                                                {ch.isComplete && (
                                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">Hoàn thành</span>
                                                )}
                                            </div>
                                            <p className="text-[11px] font-japanese font-bold text-slate-400">{ch.jaTitle}</p>
                                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                                                {ch.introStory}
                                            </p>
                                        </div>
                                    </div>
                                    {ch.isComplete && !ch.isClaimed && (
                                        <button
                                            type="button"
                                            onClick={() => onClaimChapter?.(ch)}
                                            className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 text-xs font-black cursor-pointer shrink-0 shadow-sm"
                                        >
                                            🎁 Nhận +★{ch.rewardStars} & +{ch.rewardXp} XP
                                        </button>
                                    )}
                                </div>

                                {/* Chapter Objectives */}
                                <div className="space-y-1.5 pt-1">
                                    {ch.objectives.map((obj) => {
                                        const zoneMeta = WORLD_ZONES.find((z) => z.id === obj.zoneId);
                                        return (
                                            <div
                                                key={obj.id}
                                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    {obj.done ? (
                                                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                                    ) : (
                                                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                                                    )}
                                                    <span className={`text-xs font-bold truncate ${obj.done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                        {obj.label}
                                                    </span>
                                                </div>
                                                {!obj.done && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onJumpToObjective?.(obj)}
                                                        className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                                                    >
                                                        <Navigation className="w-3 h-3" /> {zoneMeta?.badge || '→'} Đi ngay
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : tab === 'bonds' ? (
                    /* NPC Relationship Bond Cards */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {characterBonds.map((npc) => (
                            <div
                                key={npc.id}
                                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0">
                                        {npc.avatar}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="font-black text-sm text-slate-900 dark:text-white truncate">
                                            {npc.name} <span className="text-[11px] font-japanese text-slate-400">{npc.ja}</span>
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{npc.role}</p>
                                        <div className="flex items-center gap-1 mt-1.5">
                                            {[1, 2, 3].map((lv) => (
                                                <Heart
                                                    key={lv}
                                                    className={`w-3.5 h-3.5 ${
                                                        npc.level >= lv ? 'text-rose-500 fill-rose-500' : 'text-slate-300 dark:text-slate-700'
                                                    }`}
                                                />
                                            ))}
                                            <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 ml-1">
                                                {npc.level === 3 ? 'Bạn thân Osaka!' : npc.level > 0 ? 'Đã quen biết' : 'Chưa gặp mặt'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* Kansai Student Achievements & Badges Grid */
                    <div className="space-y-3">
                        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-sky-500/15 border border-amber-300 dark:border-amber-700/60 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <Trophy className="w-4 h-4 text-amber-500" /> Hồ sơ Thành tựu Du học sinh Kansai
                                </p>
                                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                                    Mở khóa huy hiệu bằng cách sống, học tập, phát báo & thách đấu SRS 1v1 mỗi ngày!
                                </p>
                            </div>
                            <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-black shrink-0 shadow-xs">
                                {achievements.unlockedCount}/{achievements.totalCount}
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {achievements.list.map((ach) => (
                                <div
                                    key={ach.id}
                                    className={`p-3.5 rounded-2xl border-2 space-y-2 transition-all ${
                                        ach.done
                                            ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-600 shadow-xs'
                                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                                    }`}
                                >
                                    <div className="flex items-start gap-2.5">
                                        <span className={`w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                                            ach.done
                                                ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400'
                                                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 grayscale opacity-75'
                                        }`}>
                                            {ach.icon}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-1.5">
                                                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                                                    {ach.title}
                                                </h4>
                                                {ach.done && (
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                                )}
                                            </div>
                                            <p className="text-[10px] font-japanese font-bold text-slate-400">{ach.jaTitle}</p>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                                                {ach.desc}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] font-black">
                                            <span className={ach.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                                                {ach.done ? '✓ Đã đạt huy hiệu' : 'Tiến độ'}
                                            </span>
                                            <span className="font-mono text-slate-500 dark:text-slate-400">
                                                {ach.current}/{ach.target}
                                            </span>
                                        </div>
                                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all ${ach.done ? 'bg-emerald-500' : 'bg-sky-500'}`}
                                                style={{ width: `${ach.pct}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default JapanStoryJournalModal;
