import React, { useState } from 'react';
import { X, Moon, Sun, CheckCircle2, Circle, Zap, Sparkles, Volume2, Check, Plus } from 'lucide-react';
import { getDayStory } from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxBellDing, sfxComboHit } from '../vocabGames/gameAudioEngine';

const SLEEP_VOCAB = [
    { front: '目覚まし時計', hiragana: 'めざましどけい', back: 'Đồng hồ báo thức (vật bất ly thân ca báo 2h sáng!)', pos: 'N', level: 'N4', example: '午前1時50分に目覚まし時計をセットします。', exampleMeaning: 'Tôi hẹn đồng hồ báo thức lúc 1 giờ 50 sáng.' },
    { front: '寝坊', hiragana: 'ねぼう', sinoVietnamese: 'TẨM PHƯỜNG', back: 'Ngủ quên / Dậy muộn', pos: 'N/Vs', level: 'N4', example: '絶対に寝坊しないように早く寝ます。', exampleMeaning: 'Tôi đi ngủ sớm để tuyệt đối không bị ngủ quên.' },
    { front: 'ぐっすり', hiragana: 'ぐっすり', back: 'Ngủ say giấc / Ngủ ngon lành', pos: 'Adv', level: 'N3', example: '昨日は疲れてぐっすり眠れました。', exampleMeaning: 'Hôm qua mệt nên tôi đã ngủ một giấc thật say.' },
];

const BEDTIME_OPTIONS = [
    {
        id: 'early_sleep',
        icon: '😴',
        time: '21:30',
        title: 'Đi ngủ sớm giữ sức (Hẹn báo thức 01:55)',
        ja: '早めに寝て明日の朝刊に備える',
        desc: 'Hồi đầy 100% Thể lực (10/10) — sáng mai dậy phát báo & đi học cực tỉnh táo!',
        energyResult: 10,
        xpBonus: 8,
        fluencyBonus: 5,
    },
    {
        id: 'study_then_sleep',
        icon: '📖',
        time: '22:30',
        title: 'Ôn lại Kanji & Ngữ pháp 30 phút rồi ngủ',
        ja: '今日の授業を復習してから寝る',
        desc: 'Hồi 90% Thể lực (9/10) + nhận thêm +20 XP & +12 điểm Giao tiếp tiếng Nhật!',
        energyResult: 9,
        xpBonus: 20,
        fluencyBonus: 12,
    },
    {
        id: 'stay_up_phone',
        icon: '📱',
        time: '00:30',
        title: 'Thức khuya lướt điện thoại & nhắn tin về Việt Nam',
        ja: '夜更かししてスマホを見る',
        desc: 'Giải tỏa nhớ nhà cực chill — nhưng sáng mai chỉ hồi 70% Thể lực (7/10)!',
        energyResult: 7,
        xpBonus: 4,
        fluencyBonus: 4,
    },
];

/**
 * Interactive Sleep & End-of-Day Summary Modal (ベッドで寝る → Sang Ngày tiếp theo!)
 * Strictly zero purple/violet/indigo palette.
 */
const JapanSleepModal = ({
    day = 1,
    yen = 0,
    dailyShift = {},
    soundEnabled = true,
    existingFrontSet,
    onConfirmSleep,
    onSaveSingleVocab,
    onClose,
}) => {
    const [picked, setPicked] = useState(BEDTIME_OPTIONS[0]);
    const [savingFront, setSavingFront] = useState(null);

    const todayStory = getDayStory(day);
    const tomorrowStory = getDayStory(day + 1);

    const checklist = [
        { label: '📰 Ca Báo Sáng (朝刊 02:15–05:00)', done: Boolean(dailyShift.clockedOutAt), detail: dailyShift.clockedOutAt ? `+¥${(dailyShift.lastPayroll?.netSalaryYen || 0).toLocaleString()}` : 'Chưa chấm tan ca' },
        { label: '🏫 Đi học Trường Nhật Ngữ Hikari', done: Boolean(dailyShift.attendedSchool), detail: dailyShift.attendedSchool ? `${dailyShift.schoolLessonsToday || 1} tiết học` : 'Chưa lên lớp' },
        { label: '🌇 Ca Báo Chiều (夕刊 14:30–16:30)', done: Boolean(dailyShift.yukanClockedOutAt), detail: dailyShift.yukanClockedOutAt ? `+¥${(dailyShift.yukanPayroll?.netSalaryYen || 0).toLocaleString()}` : 'Tùy chọn thêm lương' },
        { label: '🍳 Tự nấu ăn tại phòng (自炊)', done: Boolean(dailyShift.cookedToday), detail: dailyShift.cookedToday ? 'Tiết kiệm & đủ chất' : 'Chưa nấu bữa nào' },
    ];

    const handleSleepNow = () => {
        if (soundEnabled) {
            sfxBellDing();
            playGameAiVoice('おやすみなさい！ぐっすり休んで、明日も大阪で頑張ろうね！', 'female');
        }
        onConfirmSleep(picked);
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Sinh hoạt Phòng trọ Osaka');
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-teal-500 dark:border-teal-600 shadow-2xl overflow-hidden my-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-slate-900 via-sky-900 to-teal-800 px-4 py-3.5 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                            <Moon className="w-5 h-5 text-amber-300" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Đi Ngủ & Tổng Kết {todayStory.badge}
                            </h3>
                            <p className="text-[11px] text-sky-200 font-bold truncate">
                                Ngày mai: {tomorrowStory.badge} • {tomorrowStory.weatherLabel}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5 max-h-[78dvh] overflow-y-auto">
                    {/* Today's Activity Recap */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-700">
                            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400">
                                📓 Nhật ký hôm nay ({day}日目)
                            </span>
                            <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400">
                                Ví: ¥{yen.toLocaleString()}
                            </span>
                        </div>
                        {checklist.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                                <span className={`inline-flex items-center gap-1.5 font-bold ${item.done ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                    {item.done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Circle className="w-3.5 h-3.5 opacity-50 shrink-0" />}
                                    <span>{item.label}</span>
                                </span>
                                <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                                    {item.detail}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Bedtime Choice */}
                    <div className="space-y-2">
                        <p className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400">
                            Chọn thói quen trước khi đi ngủ:
                        </p>
                        {BEDTIME_OPTIONS.map((opt) => {
                            const active = picked.id === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => { setPicked(opt); if (soundEnabled) sfxComboHit(2); }}
                                    className={`w-full p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                        active
                                            ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 ring-2 ring-sky-400/40'
                                            : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                            {opt.icon} {opt.title}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 font-mono text-[10px] font-black text-sky-600 dark:text-sky-300 shrink-0">
                                            {opt.time}
                                        </span>
                                    </div>
                                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                                        {opt.desc}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={handleSleepNow}
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 border-b-4 border-sky-800 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                    >
                        <Sun className="w-4 h-4 text-amber-300" />
                        <span>Đi ngủ ngay → Thức dậy Ngày {day + 1} ({tomorrowStory.weekdayVi})!</span>
                    </button>

                    {/* 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ đi ngủ:</span>
                        {SLEEP_VOCAB.map((v) => {
                            const saved = existingFrontSet.has(normalizeJaKey(v.front));
                            return (
                                <button
                                    key={v.front}
                                    type="button"
                                    disabled={savingFront === v.front}
                                    onClick={() => {
                                        playGameAiVoice(v.front, 'female');
                                        if (!saved) handleSaveWord(v);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                                        saved
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                    }`}
                                >
                                    <span className="font-japanese">{v.front}</span>
                                    <span className="text-[10px] opacity-80">({v.back.split('(')[0].trim()})</span>
                                    {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JapanSleepModal;
