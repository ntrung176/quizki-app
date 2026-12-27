import React, { useState } from 'react';
import { CheckCircle2, Circle, Footprints, Gift, ChevronDown, ChevronUp, Sparkles, BellRing, Clock } from 'lucide-react';

/**
 * Authentic Chronological Daily Routine HUD Card (今日のスケジュール)
 * Shows exact real-time step (02:15 -> 05:30 -> 06:00 Nap 2h -> 09:00 School -> 12:30 Lunch -> 14:00-16:00 Yukan -> 16:00+ Free Time)
 * PLUS smart due reminders for Utility Bills (Hóa đơn) & Daily Osaka Garbage (Đổ rác)!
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
    const reminders = dailyPlan.reminders || [];
    const urgentReminder = reminders.find((r) => r.urgent) || null;

    return (
        <div className="pointer-events-auto max-w-full space-y-1">
            {/* Compact Always-Clean Bar */}
            <div className="px-2 py-1 rounded-xl sm:rounded-2xl bg-emerald-950/92 border border-emerald-500/55 text-white shadow-lg backdrop-blur-xs flex items-center justify-between gap-1.5">
                <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                    title="Bấm xem toàn bộ lịch trình trong ngày & nhắc nhở hóa đơn/đổ rác"
                >
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-[10px] font-mono font-black shrink-0">
                        {nextPending?.time || '16:00+'}
                    </span>
                    <p className="text-[10px] sm:text-[11px] font-bold text-white leading-snug truncate min-w-0">
                        {dailyPlan.allDone
                            ? (dailyPlan.claimed ? '🌆 Tự do sau 16:00! Đi chơi, đóng hóa đơn, ôn SRS hoặc đi ngủ' : '🎁 Xong toàn bộ lịch hôm nay! Bấm nhận thưởng!')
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

            {/* Urgent Compact Reminder Banner (Trash before 08:30 OR Utility Bills near due cycle!) */}
            {urgentReminder && !expanded && (
                <div className="px-2 py-1 rounded-xl bg-amber-500/95 border border-amber-200 text-slate-950 shadow-md flex items-center justify-between gap-1.5 animate-fade-in">
                    <span className="text-[10px] font-black truncate flex items-center gap-1">
                        <BellRing className="w-3 h-3 shrink-0 animate-bounce" />
                        <span className="truncate">{urgentReminder.title}</span>
                    </span>
                    <button
                        type="button"
                        onClick={() => onJumpToTask?.(urgentReminder)}
                        className="px-2 py-0.5 rounded-lg bg-slate-950 text-amber-300 text-[10px] font-black cursor-pointer shrink-0"
                    >
                        Đi ngay
                    </button>
                </div>
            )}

            {/* Expandable Full Daily Timeline + Bills & Trash Reminders Popover */}
            {expanded && (
                <div className="p-3 rounded-2xl bg-slate-950/95 border border-emerald-500/60 text-white shadow-2xl space-y-2.5 w-80 sm:w-96 max-w-[calc(100vw-20px)] max-h-[68dvh] overflow-y-auto animate-fade-in">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5" /> {dailyPlan.themeTitle}
                            </p>
                            <p className="text-[10px] text-slate-300 font-medium mt-0.5 leading-snug">
                                {dailyPlan.themeTip}
                            </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-sky-600/90 text-[10px] font-mono font-black shrink-0 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {dailyPlan.clockStr}
                        </span>
                    </div>

                    {/* Chronological Steps */}
                    <div className="space-y-1.5">
                        {dailyPlan.tasks.map((task) => {
                            const isCurrent = nextPending?.id === task.id;
                            return (
                                <div
                                    key={task.id}
                                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                                        task.done
                                            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                                            : isCurrent
                                                ? 'bg-sky-950/70 border-sky-400 text-white'
                                                : 'bg-slate-900/90 border-slate-800 text-slate-300'
                                    }`}
                                >
                                    <div className="flex items-start gap-1.5 min-w-0">
                                        {task.done ? (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                        ) : (
                                            <Circle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isCurrent ? 'text-amber-300' : 'text-slate-500'}`} />
                                        )}
                                        <div className="min-w-0">
                                            <span className="text-[9.5px] font-mono font-black text-amber-300 mr-1">
                                                {task.time}
                                            </span>
                                            <span className={`text-[11px] font-bold leading-snug ${task.done ? 'line-through opacity-75' : ''}`}>
                                                {task.icon} {task.label}
                                            </span>
                                        </div>
                                    </div>
                                    {!task.done && (
                                        <button
                                            type="button"
                                            onClick={() => { setExpanded(false); onJumpToTask?.(task); }}
                                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer shrink-0 ${
                                                isCurrent
                                                    ? 'bg-orange-500 hover:bg-orange-400 text-white'
                                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                                            }`}
                                        >
                                            Đi
                                        </button>
                                    )}
                                </div>
                            );
                        })}

                        {/* Free Time Slot (16:00+) */}
                        <div className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                            dailyPlan.freeTimeUnlocked
                                ? 'bg-teal-950/60 border-teal-500/70 text-teal-100'
                                : 'bg-slate-900/60 border-slate-800 text-slate-500'
                        }`}>
                            <span className="text-[11px] font-bold">
                                <span className="text-[9.5px] font-mono font-black text-amber-300 mr-1">16:00+</span>
                                🌆 {dailyPlan.freeTimeUnlocked ? 'Đã mở giờ tự do! Đi chơi Osaka, ôn SRS, hoặc về ngủ tối qua ngày mới' : 'Khóa tạm — Mở giờ tự do sau khi xong Ca Chiều (16:00)'}
                            </span>
                        </div>
                    </div>

                    {/* Due Reminders: Garbage & Utility Bills */}
                    {reminders.length > 0 && (
                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                            <p className="text-[10px] font-black uppercase text-amber-300 flex items-center gap-1">
                                <BellRing className="w-3 h-3" /> Nhắc nhở đến hạn (Đổ rác & Hóa đơn)
                            </p>
                            {reminders.map((rem) => (
                                <div
                                    key={rem.id}
                                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                                        rem.urgent
                                            ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                                            : 'bg-slate-900 border-slate-700 text-slate-200'
                                    }`}
                                >
                                    <span className="text-[10.5px] font-bold leading-snug">
                                        {rem.icon} {rem.title}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => { setExpanded(false); onJumpToTask?.(rem); }}
                                        className="px-2 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                                    >
                                        Làm ngay
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {dailyPlan.allDone && !dailyPlan.claimed && (
                        <button
                            type="button"
                            onClick={() => { setExpanded(false); onClaimDailyReward?.(dailyPlan); }}
                            className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <Gift className="w-4 h-4" /> Nhận thưởng Hoàn thành Lịch Ngày {dailyPlan.day} (+★{dailyPlan.rewardStars} & +{dailyPlan.rewardXp} XP)
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default JapanDailyPlanCard;
