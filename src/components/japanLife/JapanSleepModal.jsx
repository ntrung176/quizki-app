import React, { useState } from 'react';
import { X, Moon, Sun, CheckCircle2, Circle, Check, Plus, AlarmClock, BellRing } from 'lucide-react';
import { getDayStory, getTodayGarbageRule } from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxBellDing, sfxComboHit } from '../vocabGames/gameAudioEngine';

const SLEEP_VOCAB = [
    { front: '目覚まし時計', hiragana: 'めざましどけい', back: 'Đồng hồ báo thức (vật bất ly thân ca báo 2h sáng!)', pos: 'N', level: 'N4', example: '午前1時50分に目覚まし時計をセットします。', exampleMeaning: 'Tôi hẹn đồng hồ báo thức lúc 1 giờ 50 sáng.' },
    { front: '仮眠', hiragana: 'かみん', sinoVietnamese: 'GIẢ MIÊN', back: 'Giấc ngủ bù ngắn (ngủ bù 2 tiếng sau ca phát báo sáng)', pos: 'N/Vs', level: 'N2', example: '朝刊の配達が終わったら2時間仮眠します。', exampleMeaning: 'Sau khi giao xong báo sáng tôi ngủ bù 2 tiếng.' },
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
        desc: 'Hồi đầy 100% Thể lực (10/10) — sáng mai 02:15 dậy phát báo cực tỉnh táo!',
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
 * Interactive Sleep Modal supporting BOTH authentic Japanese News-Student sleep cycles:
 *  1) 2-Hour Morning Power Nap (仮眠 06:00 -> 08:00) right after Morning Asahi Shift Clock-Out!
 *  2) Night Sleep & End-of-Day Summary (21:30 -> Next Day 02:15)!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanSleepModal = ({
    day = 1,
    yen = 0,
    dailyShift = {},
    unpaidBillsCount = 0,
    soundEnabled = true,
    existingFrontSet,
    onConfirmMorningNap,
    onConfirmSleep,
    onSaveSingleVocab,
    onClose,
}) => {
    const [picked, setPicked] = useState(BEDTIME_OPTIONS[0]);
    const [savingFront, setSavingFront] = useState(null);

    const todayStory = getDayStory(day, dailyShift?.isRainy);
    const tomorrowStory = getDayStory(day + 1);
    const trashRule = getTodayGarbageRule(day);

    // If player just finished & clocked out of Morning Shift and hasn't napped yet -> Lead with 2-Hour Morning Nap!
    const isMorningNapPhase = Boolean(dailyShift.clockedOutAt && !dailyShift.nappedMorning);

    const checklist = [
        { label: '📰 Ca Báo Sáng & Về tiệm chấm tan ca (02:15–05:30)', done: Boolean(dailyShift.clockedOutAt), detail: dailyShift.clockedOutAt ? `+¥${(dailyShift.lastPayroll?.netSalaryYen || 0).toLocaleString()}` : 'Chưa chấm tan ca' },
        { label: '😴 Ngủ bù 2 tiếng sau ca sáng (06:00–08:00)', done: Boolean(dailyShift.nappedMorning), detail: dailyShift.nappedMorning ? 'Đã ngủ bù' : 'Chưa ngủ bù' },
        { label: '🏫 Đi học Trường Nhật Ngữ Hikari (09:00–12:30)', done: Boolean(dailyShift.attendedSchool), detail: dailyShift.attendedSchool ? `${dailyShift.schoolLessonsToday || 1} tiết` : 'Chưa đi học' },
        { label: '🍳 Về phòng nấu ăn / ăn trưa (12:30–13:50)', done: Boolean(dailyShift.ateLunchToday || dailyShift.cookedToday), detail: (dailyShift.ateLunchToday || dailyShift.cookedToday) ? 'Đã ăn trưa' : 'Chưa ăn trưa' },
        { label: '🌇 Ca Báo Chiều 夕刊 (14:00–16:00)', done: Boolean(dailyShift.yukanClockedOutAt), detail: dailyShift.yukanClockedOutAt ? `+¥${(dailyShift.yukanPayroll?.netSalaryYen || 0).toLocaleString()}` : 'Chưa làm ca chiều' },
    ];

    const handleMorningNapNow = () => {
        if (soundEnabled) {
            sfxBellDing();
            playGameAiVoice('朝刊お疲れ様！2時間仮眠して、8時に起きて日本語学校へ行こうね！', 'female');
        }
        onConfirmMorningNap?.();
    };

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
                            {isMorningNapPhase ? <AlarmClock className="w-5 h-5 text-amber-300" /> : <Moon className="w-5 h-5 text-amber-300" />}
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                {isMorningNapPhase
                                    ? `Ngủ Bù 2 Tiếng Sau Ca Sáng (仮眠 06:00 → 08:00)`
                                    : `Đi Ngủ Tối & Tổng Kết ${todayStory.badge}`}
                            </h3>
                            <p className="text-[11px] text-sky-200 font-bold truncate">
                                {isMorningNapPhase
                                    ? 'Ngủ bù lấy lại sức để 08:00 dậy đổ rác & 09:00 đi Trường Nhật Ngữ!'
                                    : `Ngày mai: ${tomorrowStory.badge} • Ca sáng 02:15`}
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
                    {/* MODE A: 2-HOUR MORNING POWER NAP RIGHT AFTER MORNING ASAHI SHIFT */}
                    {isMorningNapPhase && (
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-50 via-sky-50 to-emerald-50 dark:from-teal-950/60 dark:via-sky-950/60 dark:to-slate-900 border-2 border-teal-400 dark:border-teal-600 space-y-3 animate-fade-in">
                            <div className="flex items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-lg bg-teal-600 text-white text-[10px] font-black uppercase">
                                    ⏰ Đúng lịch Du học sinh Báo!
                                </span>
                                <span className="font-mono text-sm font-black text-teal-700 dark:text-teal-300">
                                    06:00 → 08:00 (+2h)
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                                Bạn vừa chấm công tan ca sáng xong! Ngủ bù <b>2 tiếng (仮眠)</b> để hồi <b>+4 Thể lực</b>, hẹn báo thức <b>08:00</b> dậy {dailyShift.trashDoneToday ? 'chuẩn bị tới Trường Nhật Ngữ 09:00!' : `mang ${trashRule.bag.icon} rác ra sân trước 08:30 rồi tới Trường Nhật Ngữ 09:00!`}
                            </p>
                            <button
                                type="button"
                                onClick={handleMorningNapNow}
                                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                            >
                                <AlarmClock className="w-4 h-4 text-amber-200" />
                                <span>😴 Ngủ bù 2 tiếng (06:00 → 08:00) & Dậy đi học!</span>
                            </button>
                        </div>
                    )}

                    {/* Today's Authentic Chronological Schedule Recap */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-700">
                            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400">
                                📓 Lịch trình hôm nay ({day}日目)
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
                        {(!dailyShift.trashDoneToday || unpaidBillsCount > 0) && (
                            <div className="pt-1.5 mt-1 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-1.5">
                                {!dailyShift.trashDoneToday && (
                                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-black inline-flex items-center gap-1">
                                        <BellRing className="w-3 h-3" /> Chưa đổ rác ({trashRule.bag.icon})
                                    </span>
                                )}
                                {unpaidBillsCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-black inline-flex items-center gap-1">
                                        <BellRing className="w-3 h-3" /> Còn {unpaidBillsCount} hóa đơn chưa đóng
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* MODE B: NIGHT SLEEP TO NEXT DAY */}
                    {!isMorningNapPhase ? (
                        <>
                            <div className="space-y-2">
                                <p className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400">
                                    Chọn thói quen trước khi đi ngủ tối:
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
                                <span>Đi ngủ tối → Thức dậy 02:15 Ngày {day + 1} ({tomorrowStory.weekdayVi})!</span>
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={handleSleepNow}
                            className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
                        >
                            Hoặc bỏ qua lịch hôm nay → Ngủ thẳng sang 02:15 Ngày {day + 1}
                        </button>
                    )}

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
