import React, { useState, useEffect } from 'react';
import {
    X, Clock, CheckCircle2, Lock, Sparkles, Sun, Receipt,
    AlertTriangle, Volume2, Check, Plus, ShieldCheck, Bike
} from 'lucide-react';
import {
    getDayStory,
    POST_DELIVERY_CHOICES,
    calculateDailyPayroll,
    YUKAN_AFTERNOON_STOPS,
    calculateYukanPayroll,
    BASE_HOURLY_WAGE_YEN,
    NIGHT_SHIFT_MULTIPLIER,
} from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import {
    playGameAiVoice,
    stopGameAiVoice,
    playClinicChime,
    playAcRemoteBeep,
} from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const TIMECARD_VOCAB = [
    { front: 'タイムカード', hiragana: 'たいむかーど', back: 'Thẻ chấm công (bấm giờ vào ca & tan ca ở Nhật)', pos: 'N', level: 'N3', example: '出勤したらまずタイムカードを押します。', exampleMeaning: 'Vào ca việc đầu tiên là bấm thẻ chấm công.' },
    { front: '出勤', hiragana: 'しゅっきん', sinoVietnamese: 'XUẤT CẦN', back: 'Đi làm / Chấm công vào ca', pos: 'N/Vs', level: 'N3', example: '午前2時15分に出勤しました。', exampleMeaning: 'Tôi đã chấm công vào ca lúc 2 giờ 15 sáng.' },
    { front: '退勤', hiragana: 'たいきん', sinoVietnamese: 'THOÁI CẦN', back: 'Tan làm / Chấm công ra ca', pos: 'N/Vs', level: 'N3', example: '配達が終わってから退勤打刻します。', exampleMeaning: 'Sau khi phát báo xong mới bấm chấm công tan ca.' },
    { front: 'サボる', hiragana: 'さぼる', back: 'Trốn việc / Cắn giờ làm việc riêng', pos: 'V1', level: 'N3', example: 'バイト中にサボると信用を失います。', exampleMeaning: 'Cắn giờ lười biếng trong lúc làm thêm sẽ đánh mất uy tín.' },
    { front: '時給', hiragana: 'じきゅう', sinoVietnamese: 'THỜI CẤP', back: 'Lương theo giờ làm việc', pos: 'N', level: 'N3', example: '深夜手当で時給が25%アップします。', exampleMeaning: 'Nhờ phụ cấp ca đêm, lương theo giờ tăng thêm 25%.' },
];

/**
 * Interactive Japanese Asahi Branch Timecard Machine (タイムカード・打刻),
 * End-of-Shift "Về liền hay Cắn giờ" Dilemma, Authentic Daily Wage Payslip (日給明細) & Day 1/2/3+ Progression!
 * Strictly zero purple/violet/indigo palette.
 */
const AsahiTimecardModal = ({
    day = 1,
    saitoTrust = 50,
    dailyShift = {},
    payrollHistory = [],
    deliveredCount = 0,
    totalStops = 12,
    soundEnabled = true,
    existingFrontSet,
    onPunchIn,
    onPunchOutWithPayroll,
    onPunchInYukan,
    onCompleteYukanWithPayroll,
    onAdvanceNextDay,
    onGoPrepPapers,
    onGoDeliverRoute,
    onGoHomeNap,
    onGoSchool,
    onGoLunch,
    onSaveSingleVocab,
    onClose,
}) => {
    const dayStory = getDayStory(day, dailyShift?.isRainy);
    const isClockedIn = Boolean(dailyShift.clockedInAt);
    const isPrepped = Boolean(dailyShift.preppedPapers);
    const isDelivered = Boolean(dailyShift.deliveredAll) || deliveredCount >= totalStops;
    const isClockedOut = Boolean(dailyShift.clockedOutAt);
    const hasNapped = Boolean(dailyShift.nappedMorning);
    const hasSchooled = Boolean(dailyShift.attendedSchool);
    const hasLunch = Boolean(dailyShift.ateLunchToday || dailyShift.cookedToday);
    const latestReceipt = dailyShift.lastPayroll || null;
    const isYukanIn = Boolean(dailyShift.yukanClockedInAt);
    const isYukanOut = Boolean(dailyShift.yukanClockedOutAt);
    const yukanReady = isClockedOut && hasNapped && hasSchooled && hasLunch;

    // Automatically open the Afternoon Shift (夕刊 14:00–16:00) tab once Morning Shift is clocked out!
    const [shiftTab, setShiftTab] = useState(() => (isClockedOut && !isYukanOut ? 'yukan' : 'chokan'));
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [savingFront, setSavingFront] = useState(null);
    // Express Afternoon Shift (夕刊 14:00 - 16:00) interactive state
    const [yukanIdx, setYukanIdx] = useState(0);
    const [yukanPerfect, setYukanPerfect] = useState(0);
    const [yukanFeedback, setYukanFeedback] = useState(null);

    const yukanDoneAll = yukanIdx >= YUKAN_AFTERNOON_STOPS.length;

    useEffect(() => {
        if (!soundEnabled) return;
        if (!isClockedIn) {
            playGameAiVoice(dayStory.briefJa, 'male');
        } else if (isDelivered && !isClockedOut) {
            playGameAiVoice('12軒すべて配達お疲れ様！販売所に戻ってすぐ退勤するか、少し休んでから帰るか選んでね！', 'male');
        }
        return () => { stopGameAiVoice(); };
    }, [day, isClockedIn, isDelivered, isClockedOut, dayStory.briefJa, soundEnabled]);

    const handlePunchInClick = () => {
        if (soundEnabled) {
            playAcRemoteBeep();
            setTimeout(() => playClinicChime(), 160);
            setTimeout(() => playGameAiVoice('出勤打刻完了！午前2時15分！次は左の丁合機で部数表を確認して新聞を準備しよう！', 'male'), 320);
        }
        onPunchIn();
    };

    const handleConfirmClockOut = () => {
        if (!selectedChoice) return;
        const wasCaught = selectedChoice.riskCatchProb > 0 && Math.random() < selectedChoice.riskCatchProb;
        const payroll = calculateDailyPayroll({ choice: selectedChoice, wasCaught, dayNumber: day });
        if (soundEnabled) {
            if (wasCaught) sfxFailThud();
            else {
                playClinicChime();
                setTimeout(() => sfxVictoryFanfare(), 250);
            }
            const voiceLine = selectedChoice.id === 'milk_hours_phone'
                ? (wasCaught ? selectedChoice.resultCaughtJa : selectedChoice.resultSafeJa)
                : selectedChoice.resultJa;
            if (voiceLine) setTimeout(() => playGameAiVoice(voiceLine, 'male'), 360);
        }
        onPunchOutWithPayroll(payroll, selectedChoice, wasCaught);
    };

    const handlePunchYukanIn = () => {
        if (soundEnabled) {
            playAcRemoteBeep();
            setTimeout(() => playClinicChime(), 160);
            setTimeout(() => playGameAiVoice('夕刊の出勤打刻完了！午後2時、夕刊5軒をサクッと正確に届けよう！', 'male'), 280);
        }
        setYukanIdx(0);
        setYukanPerfect(0);
        setYukanFeedback(null);
        onPunchInYukan?.();
    };

    const handlePickYukanAction = (editionId) => {
        const st = YUKAN_AFTERNOON_STOPS[yukanIdx];
        if (!st) return;
        const ok = editionId === st.edition;
        if (ok) {
            if (soundEnabled) sfxComboHit(yukanIdx + 2);
            setYukanPerfect((p) => p + 1);
            setYukanFeedback({ ok: true, msg: `✓ Chuẩn xác tại ${st.name}!` });
            setTimeout(() => {
                setYukanIdx((i) => i + 1);
                setYukanFeedback(null);
            }, 420);
        } else {
            if (soundEnabled) sfxFailThud();
            setYukanFeedback({ ok: false, msg: `⚠️ Sai loại báo chiều! Xem lại ghi chú: ${st.hint}` });
        }
    };

    const handlePunchYukanOut = () => {
        const payroll = calculateYukanPayroll({
            perfectCount: yukanPerfect,
            total: YUKAN_AFTERNOON_STOPS.length,
            dayNumber: day,
        });
        if (soundEnabled) {
            playClinicChime();
            setTimeout(() => sfxVictoryFanfare(), 240);
            setTimeout(() => playGameAiVoice('夕刊の退勤完了！お疲れ様！今日もお給料バッチリだよ！', 'male'), 350);
        }
        onCompleteYukanWithPayroll?.(payroll);
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Chấm Công Tiệm Báo ASAHI');
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 dark:border-sky-600 shadow-2xl overflow-hidden my-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <Clock className="w-5 h-5 text-amber-300" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Máy Chấm Công & Tính Lương Ngày (タイムカード)
                            </h3>
                            <p className="text-[11px] text-sky-100 font-bold truncate">
                                {dayStory.badge} • {dayStory.weatherLabel} • Uy tín Sở trưởng Saito: {saitoTrust}/100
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
                    {/* Morning Shift (朝刊) vs Afternoon Shift (夕刊) Switcher */}
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
                        <button
                            type="button"
                            onClick={() => setShiftTab('chokan')}
                            className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                shiftTab === 'chokan'
                                    ? 'bg-sky-600 text-white shadow'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            🌅 Ca Báo Sáng (朝刊 02:15) {isClockedOut ? '✓' : ''}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShiftTab('yukan')}
                            className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                shiftTab === 'yukan'
                                    ? 'bg-orange-500 text-white shadow'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            🌇 Ca Báo Chiều (夕刊 14:00–16:00) {isYukanOut ? '✓' : ''}
                        </button>
                    </div>

                    {shiftTab === 'yukan' ? (
                        /* ==================== AFTERNOON SHIFT (夕刊 14:00 - 16:00) ==================== */
                        <div className="space-y-3 animate-fade-in">
                            <div className="p-3 rounded-2xl bg-orange-50 dark:bg-slate-800/90 border border-orange-300 dark:border-orange-700/70">
                                <p className="text-xs font-black text-orange-800 dark:text-orange-300">
                                    🌇 Ca Báo Chiều (夕刊配達 14:00 – 16:00 • ¥{BASE_HOURLY_WAGE_YEN.toLocaleString()}/giờ)
                                </p>
                                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                    Sau khi ngủ bù 2h, học Trường Nhật Ngữ và ăn cơm trưa, du học sinh làm ca báo chiều 14:00 → 16:00. Xong 16:00 sẽ mở khóa toàn bộ hoạt động tự do ở Osaka!
                                </p>
                            </div>

                            {!yukanReady && !isYukanIn && !isYukanOut ? (
                                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border-2 border-amber-400 dark:border-amber-700 space-y-3 text-center">
                                    <Lock className="w-7 h-7 text-amber-500 mx-auto" />
                                    <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                        {!isClockedOut
                                            ? '🔒 Chưa hoàn thành & chấm công tan ca Báo Sáng!'
                                            : !hasNapped
                                                ? '😴 Sau ca sáng hãy về Phòng trọ ngủ bù 2 tiếng (06:00 → 08:00) trước nhé!'
                                                : !hasSchooled
                                                    ? '🏫 Đến giờ học Trường Nhật Ngữ (09:00 → 12:30) trước ca chiều 14:00!'
                                                    : '🍳 12:30 rồi! Về Phòng trọ nấu cơm ăn trưa nạp sức trước khi vào ca chiều 14:00 nhé!'}
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        {!isClockedOut ? (
                                            <button
                                                type="button"
                                                onClick={() => setShiftTab('chokan')}
                                                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer"
                                            >
                                                🌅 Quay lại tab Ca Báo Sáng
                                            </button>
                                        ) : !hasNapped ? (
                                            <button
                                                type="button"
                                                onClick={() => { onClose(); onGoHomeNap?.(); }}
                                                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black cursor-pointer"
                                            >
                                                😴 Về Phòng Trọ ngủ bù 2 tiếng
                                            </button>
                                        ) : !hasSchooled ? (
                                            <button
                                                type="button"
                                                onClick={() => { onClose(); onGoSchool?.(); }}
                                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                                            >
                                                🏫 Đến Trường Nhật Ngữ Hikari (09:00)
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => { onClose(); onGoLunch?.(); }}
                                                className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-black cursor-pointer"
                                            >
                                                🍳 Về Phòng Trọ ăn cơm trưa (12:30)
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ) : !isYukanIn ? (
                                <div className="p-4 rounded-2xl bg-slate-900 text-white border-2 border-orange-500/70 text-center space-y-3">
                                    <p className="text-3xl font-mono font-black text-amber-300 tracking-wider">14:00 PM</p>
                                    <p className="text-xs text-slate-300">
                                        2 giờ ca chiều (14:00 → 16:00) × ¥{BASE_HOURLY_WAGE_YEN.toLocaleString()}/h = <b className="text-emerald-300">¥{(BASE_HOURLY_WAGE_YEN * 2).toLocaleString()}</b> (+¥300 thưởng 100% chuẩn!)
                                    </p>
                                    <button
                                        type="button"
                                        onClick={handlePunchYukanIn}
                                        className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 text-white font-black text-sm cursor-pointer shadow-lg"
                                    >
                                        🕒 Bấm Thẻ Vào Ca Chiều (夕刊 出勤 14:00)
                                    </button>
                                </div>
                            ) : isYukanOut && dailyShift.yukanPayroll ? (
                                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-700 space-y-2.5 text-center">
                                    <p className="text-sm font-black text-emerald-800 dark:text-emerald-200">
                                        ✓ Đã hoàn thành Ca Báo Chiều (14:00 → 16:00) Ngày {day}!
                                    </p>
                                    <p className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-400">
                                        +¥{dailyShift.yukanPayroll.netSalaryYen.toLocaleString()} đã cộng vào ví!
                                    </p>
                                    <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
                                        🌆 Đã 16:00 — Toàn bộ hoạt động tự do ở Osaka (Starbucks, Konbini, Dōtonbori, Đền, SRS...) đã mở!
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => { stopGameAiVoice(); onClose(); }}
                                        className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer"
                                    >
                                        🌆 Bắt đầu giờ tự do sau 16:00!
                                    </button>
                                </div>
                            ) : !yukanDoneAll ? (
                                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border-2 border-orange-300 dark:border-slate-700 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-[10px] font-black">
                                            Điểm 夕刊 {yukanIdx + 1}/{YUKAN_AFTERNOON_STOPS.length}
                                        </span>
                                        <span className="text-xs font-black text-slate-900 dark:text-white">
                                            📮 {YUKAN_AFTERNOON_STOPS[yukanIdx].name}
                                        </span>
                                    </div>
                                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 p-2.5 rounded-xl bg-amber-50 dark:bg-slate-900 border border-amber-200 dark:border-slate-700">
                                        📖 順路帳: {YUKAN_AFTERNOON_STOPS[yukanIdx].hint}
                                    </p>
                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handlePickYukanAction('asahi_yukan')}
                                            className="py-2.5 px-2 rounded-xl bg-sky-600 hover:bg-sky-500 border-b-3 border-sky-800 text-white text-xs font-black cursor-pointer"
                                        >
                                            📰 朝日夕刊
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handlePickYukanAction('nikkei_yukan')}
                                            className="py-2.5 px-2 rounded-xl bg-amber-600 hover:bg-amber-500 border-b-3 border-amber-800 text-white text-xs font-black cursor-pointer"
                                        >
                                            📊 日経夕刊
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handlePickYukanAction('tome')}
                                            className="py-2.5 px-2 rounded-xl bg-rose-600 hover:bg-rose-500 border-b-3 border-rose-800 text-white text-xs font-black cursor-pointer"
                                        >
                                            ⛔ Bỏ qua (止め)
                                        </button>
                                    </div>
                                    {yukanFeedback && (
                                        <p className={`text-xs font-bold ${yukanFeedback.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                            {yukanFeedback.msg}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 text-center space-y-3">
                                    <p className="text-sm font-black text-emerald-800 dark:text-emerald-200">
                                        🎉 Giao xong trọn 5/5 điểm Báo Chiều (夕刊完配) đúng 16:00!
                                    </p>
                                    <button
                                        type="button"
                                        onClick={handlePunchYukanOut}
                                        className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm cursor-pointer shadow-md"
                                    >
                                        🕒 Bấm Thẻ Tan Ca Chiều (16:00) & Mở Giờ Tự Do!
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                    <>
                    {/* Day Story Card */}
                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-slate-800/90 border border-amber-300 dark:border-slate-700 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-amber-800 dark:text-amber-300">{dayStory.title}</span>
                            <button
                                type="button"
                                onClick={() => playGameAiVoice(dayStory.briefJa, 'male')}
                                className="p-1 rounded-lg bg-white/80 dark:bg-slate-700 text-sky-600 dark:text-sky-300 cursor-pointer"
                            >
                                <Volume2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{dayStory.briefVi}</p>
                    </div>

                    {/* Logical 4-Step Daily Shift Order */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                            { n: 1, label: '1. Chấm vào', sub: isClockedIn ? `✓ ${dailyShift.clockedInAt}` : 'Bắt buộc đầu tiên', done: isClockedIn },
                            { n: 2, label: '2. Chuẩn bị báo', sub: isPrepped ? '✓ Đủ 7 đầu báo' : isClockedIn ? 'Ra Máy lồng báo' : '🔒 Khóa', done: isPrepped },
                            { n: 3, label: '3. Phát 12 điểm', sub: isDelivered ? '✓ 完配 12/12' : `${deliveredCount}/${totalStops} điểm`, done: isDelivered },
                            { n: 4, label: '4. Chấm tan ca', sub: isClockedOut ? `✓ ${dailyShift.clockedOutAt}` : isDelivered ? 'Nhận lương!' : '🔒 Khóa', done: isClockedOut },
                        ].map((s) => (
                            <div
                                key={s.n}
                                className={`p-2 rounded-xl border text-left ${
                                    s.done
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                <p className="text-[11px] font-black">{s.label}</p>
                                <p className="text-[10px] font-bold opacity-85">{s.sub}</p>
                            </div>
                        ))}
                    </div>

                    {/* STATE A: NOT CLOCKED IN YET -> PUNCH IN (出勤打刻) */}
                    {!isClockedIn && (
                        <div className="p-4 rounded-2xl bg-slate-900 text-white border-2 border-sky-500/70 text-center space-y-3">
                            <p className="text-3xl font-mono font-black text-emerald-400 tracking-wider">02:15 AM</p>
                            <p className="text-xs text-slate-300">
                                Lương cơ bản <b className="text-amber-300">¥{BASE_HOURLY_WAGE_YEN.toLocaleString()}/giờ</b> × <b className="text-emerald-300">1.25 ca đêm</b> (~¥{Math.round(BASE_HOURLY_WAGE_YEN * NIGHT_SHIFT_MULTIPLIER).toLocaleString()}/giờ) + thưởng theo ngày!
                            </p>
                            <button
                                type="button"
                                onClick={handlePunchInClick}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                            >
                                <CheckCircle2 className="w-5 h-5" /> 🕒 Bấm Thẻ Chấm Công Vào Ca (出勤打刻 02:15)
                            </button>
                        </div>
                    )}

                    {/* STATE B: CLOCKED IN BUT NOT FINISHED PREPPING OR DELIVERING YET */}
                    {isClockedIn && !isDelivered && !isClockedOut && (
                        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-400 dark:border-sky-700 space-y-3 text-center">
                            <p className="text-sm font-black text-sky-900 dark:text-sky-100">
                                {isPrepped
                                    ? `🛵 Đã chuẩn bị xong báo! Hãy ra Khu Phố Osaka phát đủ ${totalStops} điểm (${deliveredCount}/${totalStops}) rồi quay lại bấm tan ca!`
                                    : '📰 Đã chấm công 02:15! Bước tiếp theo: Qua Máy Lồng Báo nhập Tờ Bộ Số, lồng tờ rơi & bọc nilong!'}
                            </p>
                            <div className="flex flex-wrap justify-center gap-2">
                                {!isPrepped ? (
                                    <button
                                        type="button"
                                        onClick={onGoPrepPapers}
                                        className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 text-xs font-black cursor-pointer"
                                    >
                                        📰 Đi tới Máy Lồng Báo ngay
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={onGoDeliverRoute}
                                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Bike className="w-4 h-4" /> Lên Super Cub đi phát báo!
                                    </button>
                                )}
                                <span className="px-3 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 text-xs font-black inline-flex items-center gap-1">
                                    <Lock className="w-3.5 h-3.5" /> Chấm tan ca (Chờ phát xong 12/12)
                                </span>
                            </div>
                        </div>
                    )}

                    {/* STATE C: DELIVERED 12/12 -> POST-DELIVERY DILEMMA ("VỀ LIỀN HAY CẮN GIỜ?") & PUNCH OUT */}
                    {isClockedIn && isDelivered && !isClockedOut && (
                        <div className="space-y-3 animate-fade-in">
                            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700">
                                <p className="text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-200">
                                    🎉 Đã giao xong trọn 12/12 điểm lúc 04:30 sáng! Trước khi chấm công ra ca (退勤), bạn quyết định làm gì?
                                </p>
                            </div>

                            <div className="space-y-2">
                                {POST_DELIVERY_CHOICES.map((ch) => {
                                    const active = selectedChoice?.id === ch.id;
                                    const isRisky = ch.riskCatchProb > 0;
                                    return (
                                        <button
                                            key={ch.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedChoice(ch);
                                                if (soundEnabled) sfxComboHit(2);
                                            }}
                                            className={`w-full p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                                active
                                                    ? isRisky
                                                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 ring-2 ring-rose-400/50'
                                                        : 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 ring-2 ring-sky-400/50'
                                                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                                        {ch.icon} {ch.title}
                                                    </p>
                                                    <p className="text-[10px] font-japanese font-bold text-slate-500 dark:text-slate-400">
                                                        {ch.jaTitle}
                                                    </p>
                                                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1">
                                                        {ch.descVi}
                                                    </p>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-black shrink-0 ${
                                                    isRisky
                                                        ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-200'
                                                        : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-200'
                                                }`}>
                                                    Tan ca {ch.clockOutStr}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                disabled={!selectedChoice}
                                onClick={handleConfirmClockOut}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Receipt className="w-4 h-4" />
                                <span>
                                    {selectedChoice
                                        ? `🕒 Bấm Thẻ Tan Ca (${selectedChoice.clockOutStr}) & Nhận Lương Ngày ${day}!`
                                        : 'Chọn 1 quyết định phía trên để bấm chấm công ra ca'}
                                </span>
                            </button>
                        </div>
                    )}

                    {/* STATE D: CLOCKED OUT -> OFFICIAL DAILY PAYSLIP (日給明細) & ADVANCE TO NEXT DAY! */}
                    {isClockedOut && latestReceipt && (
                        <div className="space-y-3 animate-fade-in">
                            <div className={`p-4 rounded-2xl border-2 space-y-2.5 ${
                                latestReceipt.wasCaught
                                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700'
                                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                            }`}>
                                <div className="flex items-center justify-between border-b border-slate-300/60 dark:border-slate-700 pb-2">
                                    <span className="text-sm font-black text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                                        {latestReceipt.wasCaught ? <AlertTriangle className="w-4 h-4 text-rose-500" /> : <ShieldCheck className="w-4 h-4 text-emerald-500" />}
                                        Phiếu Lương Ngày {latestReceipt.day} (日給明細)
                                    </span>
                                    <span className="font-mono text-xs font-black text-sky-700 dark:text-sky-300">
                                        {latestReceipt.clockIn} → {latestReceipt.clockOut} ({Math.floor(latestReceipt.workedMinutes / 60)}h{latestReceipt.workedMinutes % 60}p)
                                    </span>
                                </div>

                                <div className="space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    <div className="flex justify-between">
                                        <span>Lương giờ ca đêm (¥{latestReceipt.nightHourlyRate.toLocaleString()}/h):</span>
                                        <span className="font-mono font-black">+¥{latestReceipt.baseWageYen.toLocaleString()}</span>
                                    </div>
                                    {latestReceipt.dayBonusYen > 0 && (
                                        <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                                            <span>Phụ cấp Ngày {latestReceipt.day}:</span>
                                            <span className="font-mono font-black">+¥{latestReceipt.dayBonusYen.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {latestReceipt.choiceBonusYen > 0 && (
                                        <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                                            <span>Thưởng chuyên cần / phụ dọn tiệm:</span>
                                            <span className="font-mono font-black">+¥{latestReceipt.choiceBonusYen.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {latestReceipt.spendYen > 0 && (
                                        <div className="flex justify-between text-amber-700 dark:text-amber-300">
                                            <span>Chi mua cà phê máy bán nước:</span>
                                            <span className="font-mono font-black">-¥{latestReceipt.spendYen.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {latestReceipt.penaltyYen > 0 && (
                                        <div className="flex justify-between text-rose-700 dark:text-rose-300">
                                            <span>⚠️ Cắt phụ cấp do bị phát hiện cắn giờ (サボり):</span>
                                            <span className="font-mono font-black">-¥{latestReceipt.penaltyYen.toLocaleString()}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between pt-2 border-t border-slate-300/60 dark:border-slate-700 text-sm font-black text-slate-900 dark:text-white">
                                        <span>THỰC NHẬN VÀO VÍ YÊN:</span>
                                        <span className="font-mono text-emerald-600 dark:text-emerald-400">
                                            +¥{latestReceipt.netSalaryYen.toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {!hasNapped ? (
                                    <button
                                        type="button"
                                        onClick={() => { stopGameAiVoice(); onClose(); onGoHomeNap?.(); }}
                                        className="sm:col-span-2 py-3 px-4 rounded-2xl bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white text-xs sm:text-sm font-black cursor-pointer shadow-md"
                                    >
                                        😴 Bước tiếp theo: Về Phòng Trọ ngủ bù 2 tiếng (06:00 → 08:00)!
                                    </button>
                                ) : !isYukanOut ? (
                                    <button
                                        type="button"
                                        onClick={() => setShiftTab('yukan')}
                                        className="sm:col-span-2 py-2.5 px-3 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 text-white text-xs font-black cursor-pointer"
                                    >
                                        🌇 Xem lịch Ca Báo Chiều (14:00 – 16:00)
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => { stopGameAiVoice(); onClose(); }}
                                            className="py-2.5 px-3 rounded-2xl bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-800 text-white text-xs font-black cursor-pointer"
                                        >
                                            🌆 Giờ tự do sau 16:00 — Dạo chơi Osaka!
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (soundEnabled) sfxGoldClink();
                                                onAdvanceNextDay();
                                            }}
                                            className="py-2.5 px-3 rounded-2xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Sun className="w-4 h-4" /> Về ngủ → Sang Ngày {day + 1}!
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Compact Recent Payroll History */}
                    </>
                    )}
                    {payrollHistory.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                            <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                                📒 Lịch sử lương đã nhận ({payrollHistory.length} ngày):
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {payrollHistory.slice(-5).map((p, idx) => (
                                    <span key={idx} className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-200">
                                        Ngày {p.day}: +¥{p.netSalaryYen.toLocaleString()} ({p.clockIn}-{p.clockOut})
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ chấm công:</span>
                        {TIMECARD_VOCAB.map((v) => {
                            const saved = existingFrontSet.has(normalizeJaKey(v.front));
                            return (
                                <button
                                    key={v.front}
                                    type="button"
                                    disabled={savingFront === v.front}
                                    onClick={() => {
                                        playGameAiVoice(v.front, 'male');
                                        if (!saved) handleSaveWord(v);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                                        saved
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                    }`}
                                >
                                    <span className="font-japanese">{v.front}</span>
                                    <span className="text-[10px] opacity-80 font-semibold">({v.back.split('(')[0].trim()})</span>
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

export default AsahiTimecardModal;
