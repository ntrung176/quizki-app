import React, { useState } from 'react';
import { CheckCircle2, Circle, Footprints, Gift, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

/**
 * Calm, Bite-Sized Daily Paced Checklist HUD Card (今日の予定 — Chỉ 3 việc nhẹ nhàng/ngày!)
 * Keeps players relaxed and focused instead of overwhelmed by giant mission lists.
 * Strictly zero purple/violet/indigo palette.
 */
const JapanDailyPlanCard = ({
    dailyPlan,
    onJumpToTask,
    onClaimDailyReward,
}) => {
    const [expanded, setExpanded] = useState(false);
    if (!dailyPlan) return null;

    const nextPending = dailyPlan.tasks.find((t) => !t.done) || null;

    return (
        <div className="pointer-events-auto max-w-full">
            {/* Compact Always-Clean Bar */}
            <div className="px-2 py-1 rounded-xl sm:rounded-2xl bg-emerald-950/90 border border-emerald-500/50 text-white shadow-lg backdrop-blur-xs flex items-center justify-between gap-1.5">
                <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                    title="Bấm xem 3 nhiệm vụ nhẹ nhàng hôm nay"
                >
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/80 text-[10px] font-black shrink-0">
                        {dailyPlan.doneCount}/{dailyPlan.totalCount}
                    </span>
                    <p className="text-[10px] sm:text-[11px] font-bold text-white leading-snug truncate min-w-0">
                        {dailyPlan.allDone
                            ? (dailyPlan.claimed ? '✨ Đã xong 3/3 việc hôm nay! Thư giãn thoải mái' : '🎁 Xong 3/3 việc hôm nay! Bấm nhận thưởng!')
                            : `${nextPending.icon} ${nextPending.label}`}
                    </p>
                    {expanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-300 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                </button>

                {dailyPlan.allDone && !dailyPlan.claimed ? (
                    <button
                        type="button"
                        onClick={() => onClaimDailyReward?.(dailyPlan)}
                        className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg sm:rounded-xl bg-amber-400 hover:bg-amber-300 border-b-2 border-amber-600 text-slate-950 text-[10px] sm:text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 animate-pulse"
                    >
                        <Gift className="w-3 h-3" /> Nhận
                    </button>
                ) : nextPending ? (
                    <button
                        type="button"
                        onClick={() => onJumpToTask?.(nextPending)}
                        className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg sm:rounded-xl bg-orange-500 hover:bg-orange-400 border-b-2 border-orange-700 text-white text-[10px] sm:text-[11px] font-black inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer shrink-0"
                    >
                        <Footprints className="w-3 h-3" /> Đi
                    </button>
                ) : null}
            </div>

            {/* Expandable Gentle 3-Task Checklist Popover */}
            {expanded && (
                <div className="mt-1.5 p-3 rounded-2xl bg-slate-950/94 border border-emerald-500/60 text-white shadow-2xl space-y-2 w-72 sm:w-80 max-w-[calc(100vw-20px)] animate-fade-in">
                    <div>
                        <p className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> {dailyPlan.themeTitle}
                        </p>
                        <p className="text-[10px] text-slate-300 font-medium mt-0.5 leading-snug">
                            {dailyPlan.themeTip}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        {dailyPlan.tasks.map((task) => (
                            <div
                                key={task.id}
                                className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                                    task.done
                                        ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                                        : 'bg-slate-900 border-slate-700 text-slate-100'
                                }`}
                            >
                                <div className="flex items-start gap-1.5 min-w-0">
                                    {task.done ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                    ) : (
                                        <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                                    )}
                                    <span className={`text-[11px] font-bold leading-snug ${task.done ? 'line-through opacity-80' : ''}`}>
                                        {task.icon} {task.label}
                                    </span>
                                </div>
                                {!task.done && (
                                    <button
                                        type="button"
                                        onClick={() => { setExpanded(false); onJumpToTask?.(task); }}
                                        className="px-2 py-0.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black cursor-pointer shrink-0"
                                    >
                                        Đi
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {dailyPlan.allDone && !dailyPlan.claimed && (
                        <button
                            type="button"
                            onClick={() => { setExpanded(false); onClaimDailyReward?.(dailyPlan); }}
                            className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <Gift className="w-4 h-4" /> Nhận thưởng Ngày {dailyPlan.day} (+★{dailyPlan.rewardStars} & +{dailyPlan.rewardXp} XP)
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default JapanDailyPlanCard;
