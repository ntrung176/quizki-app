import React, { useState, useEffect } from 'react';
import {
    Bike, Footprints, Volume2, Newspaper, CloudRain, ShieldAlert,
    Check, Plus, Navigation, RotateCcw, Sparkles, Bell, X, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { ASAHI_DELIVERY_STOPS } from '../../data/japanLifeAsahiShiftData';
import { normalizeJaKey } from '../../services/japanLifeService';
import {
    playGameAiVoice,
    playMailboxDropSfx,
    playNewspaperRustleSfx,
    playScooterHornSfx,
    playDogBarkSfx,
} from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Interactive Asahi Shimbun 03:15 AM Neighborhood Delivery HUD & Mailbox Insertion Drawer
 * Includes live mini-radar map, Honda Super Cub mount/dismount controls, Junro-cho order reader,
 * tactile mailbox insertion controls (1部 / 2部 / 小学生新聞 / 折り込み / 雨袋 / 止め), and QuizKi SRS vocab sync!
 */
const AsahiDeliveryHud = ({
    isRiding = false,
    riderSpeed = 0,
    playerPos = { x: 0, z: 14, yaw: Math.PI },
    deliveredMap = {}, // { [stopId]: { perfect: bool } }
    papersLeft = 14,
    activeStop = null, // stop object when opened or near mailbox
    nearStop = null,
    soundEnabled = true,
    existingFrontSet,
    onToggleRide,
    onSelectStop,
    onCloseStop,
    onDeliverStop,
    onGuideNextStop,
    onRefillPapers,
    onResetShift,
    onSaveSingleVocab,
}) => {
    const [paperType, setPaperType] = useState('chokan'); // 'chokan' | 'chokan_2' | 'chokan_kids'
    const [withFlyers, setWithFlyers] = useState(true);
    const [withRainWrap, setWithRainWrap] = useState(true);
    const [feedback, setFeedback] = useState(null);
    const [savingFront, setSavingFront] = useState(null);
    const [showJunroList, setShowJunroList] = useState(false);

    const totalStops = ASAHI_DELIVERY_STOPS.length;
    const deliveredCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(deliveredMap[s.id])).length;
    const perfectCount = ASAHI_DELIVERY_STOPS.filter((s) => deliveredMap[s.id]?.perfect).length;
    const allComplete = deliveredCount >= totalStops;
    const nextStop = ASAHI_DELIVERY_STOPS.find((s) => !deliveredMap[s.id]) || null;

    // Morning shift clock progresses naturally from 03:15 -> 04:45 as stops are completed
    const minsTotal = 15 + deliveredCount * 11;
    const clockH = 3 + Math.floor(minsTotal / 60);
    const clockM = String(minsTotal % 60).padStart(2, '0');
    const kmh = Math.round(Math.abs(riderSpeed) * 4.5);

    // Reset drawer selections cleanly whenever opening a different mailbox
    useEffect(() => {
        if (!activeStop) {
            setFeedback(null);
            return;
        }
        setPaperType('chokan');
        setWithFlyers(true);
        setWithRainWrap(activeStop.isRainy);
        setFeedback(null);
        if (soundEnabled) {
            if (activeStop.hasDog) playDogBarkSfx();
            if (activeStop.voiceJa) playGameAiVoice(activeStop.voiceJa, 'male');
        }
    }, [activeStop?.id, soundEnabled]);

    const handleAttemptAction = (actionType) => {
        if (!activeStop || feedback) return;
        const exp = activeStop.expected;
        const mistakes = [];

        if (actionType === 'skip_tome') {
            if (exp.action !== 'skip_tome') {
                mistakes.push('Nhà này KHÔNG phải nhà 止め! Họ vẫn đang đặt báo sáng bình thường!');
            }
        } else {
            if (exp.action === 'skip_tome') {
                mistakes.push('LỖI 誤配! Phòng 201 đang báo 「止め」(đi du lịch) — tuyệt đối không đút báo!');
            } else {
                const neededPapers = paperType === 'chokan_2' || paperType === 'chokan_kids' ? 2 : 1;
                if (papersLeft < neededPapers) {
                    mistakes.push('Giỏ xe hết báo rồi! Hãy bấm nút Nạp thêm báo (Xe tải ASA) nhé!');
                    setFeedback({ ok: false, mistakes, allowRetry: true });
                    if (soundEnabled) sfxFailThud();
                    return;
                }
                if (paperType !== exp.paper) {
                    if (exp.paper === 'chokan_2') mistakes.push('Tiệm hoa Takahashi đặt 【2部】(2 tờ báo sáng) nhé!');
                    else if (exp.paper === 'chokan_kids') mistakes.push('Nhà cô Tanaka đặt 【朝刊 ＋ 小学生新聞】(Báo sáng + Báo thiếu nhi)!');
                    else mistakes.push('Nhà này chỉ đặt 1 tờ Báo sáng (朝刊 1部) thôi!');
                }
                if (withFlyers !== exp.flyers) {
                    mistakes.push(
                        exp.flyers
                            ? 'Quên kẹp tờ rơi quảng cáo (折り込みチラシ) rồi!'
                            : 'Hòm thư ghi rõ 【チラシ不要】 — không được nhét tờ quảng cáo!'
                    );
                }
                if (withRainWrap !== exp.rainWrap) {
                    mistakes.push(
                        exp.rainWrap
                            ? 'Trời đang MƯA! Phải bọc túi nilong (雨袋) kẻo báo ướt!'
                            : 'Hòm thư chung cư có mái che (屋根あり) — không cần bọc túi nilong!'
                    );
                }
            }
        }

        const ok = mistakes.length === 0;
        if (ok) {
            if (soundEnabled) {
                if (actionType === 'deliver') playMailboxDropSfx();
                else sfxComboHit(deliveredCount + 2);
                if (activeStop.successJa) {
                    setTimeout(() => playGameAiVoice(activeStop.successJa, 'male'), 240);
                }
            }
            const usedPapers = actionType === 'skip_tome' ? 0 : (paperType === 'chokan_2' || paperType === 'chokan_kids' ? 2 : 1);
            const willFinishAll = deliveredCount + 1 >= totalStops;
            if (willFinishAll && soundEnabled) {
                setTimeout(() => sfxVictoryFanfare(), 550);
            }
            onDeliverStop({
                stop: activeStop,
                action: actionType,
                perfect: true,
                usedPapers,
                wrappedRain: withRainWrap,
                withFlyers,
                paperCount: usedPapers,
            });
            setFeedback({ ok: true, mistakes: [] });
        } else {
            if (soundEnabled) sfxFailThud();
            setFeedback({ ok: false, mistakes, allowRetry: true });
        }
    };

    const handleSaveWord = async (v) => {
        if (!v) return;
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Khu Phố Phát Báo Asahi');
        } finally {
            setSavingFront(null);
        }
    };

    // Map world X/Z (-20..20) into mini-radar percentages (8..92%)
    const toRadar = (val) => Math.max(6, Math.min(94, ((val + 20) / 40) * 100));

    return (
        <>
            {/* TOP-CENTER COMPACT ASAHI SHIFT TELEMETRY + MINI-RADAR */}
            <div className="absolute top-14 sm:top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 pointer-events-auto">
                <div className="px-3 py-1.5 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-sky-400/50 text-white shadow-xl flex items-center gap-2.5 text-[11px] font-black">
                    <span className="text-amber-300 font-mono">0{clockH}:{clockM}</span>
                    <span className="text-slate-600">|</span>
                    <button
                        type="button"
                        onClick={() => setShowJunroList((s) => !s)}
                        className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 cursor-pointer"
                        title="Xem Sổ lộ trình 順路帳 (8 hộ)"
                    >
                        <span>📮 {deliveredCount}/{totalStops}</span>
                    </button>
                    <span className="text-slate-600">|</span>
                    <span className={`${papersLeft <= 2 ? 'text-rose-400 animate-pulse' : 'text-sky-300'}`}>
                        📰 {papersLeft} tờ
                    </span>
                    {isRiding && (
                        <>
                            <span className="hidden sm:inline text-slate-600">|</span>
                            <span className="hidden sm:inline font-mono text-amber-400">{kmh} km/h</span>
                        </>
                    )}
                </div>

                {nextStop ? (
                    <button
                        type="button"
                        onClick={() => onGuideNextStop(nextStop)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 active:translate-y-0.5 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shadow-lg cursor-pointer"
                        title={`Tự động chạy tới hộ kế tiếp: ${nextStop.houseName}`}
                    >
                        <Navigation className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">Hộ #{nextStop.orderNum}: {nextStop.houseName}</span>
                        <span className="md:hidden">Hộ #{nextStop.orderNum}</span>
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onResetShift}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-lg cursor-pointer"
                        title="Chơi lại tuyến phát báo 8 hộ!"
                    >
                        <RotateCcw className="w-3.5 h-3.5" /> 完配! Chạy vòng mới
                    </button>
                )}
            </div>

            {/* LIVE NEIGHBORHOOD MINI-RADAR (Top-Right below toolbar on desktop/tablet) */}
            {!activeStop && (
                <div className="hidden sm:flex flex-col items-center gap-1.5 absolute top-16 right-4 z-20 pointer-events-auto">
                    <div className="relative w-28 h-28 rounded-2xl bg-slate-950/85 border-2 border-sky-500/60 shadow-xl overflow-hidden backdrop-blur-xs">
                        {/* Grid roads graphic */}
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 bg-slate-700/70" />
                        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2.5 bg-slate-700/70" />
                        <div className="absolute inset-3 border-2 border-slate-700/80 rounded-lg pointer-events-none" />

                        {/* 8 Mailbox dots */}
                        {ASAHI_DELIVERY_STOPS.map((st) => {
                            const done = Boolean(deliveredMap[st.id]);
                            const isNext = nextStop?.id === st.id;
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => onGuideNextStop(st)}
                                    style={{
                                        left: `${toRadar(st.mailboxPos[0])}%`,
                                        top: `${toRadar(st.mailboxPos[2])}%`,
                                    }}
                                    title={`#${st.orderNum} ${st.houseName} (${done ? 'Đã giao' : 'Chưa giao'})`}
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-transform hover:scale-125 ${
                                        done
                                            ? 'w-2.5 h-2.5 bg-emerald-400 border border-white'
                                            : isNext
                                                ? 'w-3.5 h-3.5 bg-amber-400 border-2 border-white animate-pulse z-10'
                                                : 'w-2.5 h-2.5 bg-orange-400 border border-white/80'
                                    }`}
                                />
                            );
                        })}

                        {/* Live Player / Super Cub position indicator */}
                        <div
                            style={{
                                left: `${toRadar(playerPos.x)}%`,
                                top: `${toRadar(playerPos.z)}%`,
                            }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-md z-20 pointer-events-none"
                        />
                        <span className="absolute bottom-0.5 right-1.5 text-[8px] font-black text-sky-300 uppercase">
                            順路マップ
                        </span>
                    </div>

                    {papersLeft <= 4 && (
                        <button
                            type="button"
                            onClick={onRefillPapers}
                            className="w-28 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 border-b-2 border-sky-800 text-white text-[10px] font-black cursor-pointer shadow"
                        >
                            🚚 Nạp thêm báo
                        </button>
                    )}
                </div>
            )}

            {/* OPTIONAL COLLAPSIBLE JUNRO-CHO ROUTE LIST */}
            {showJunroList && !activeStop && (
                <div className="absolute top-26 sm:top-16 left-1/2 -translate-x-1/2 z-30 w-80 max-w-[92vw] rounded-2xl bg-slate-950/95 border-2 border-sky-500/70 p-3 text-white shadow-2xl space-y-1.5 animate-fade-in">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                        <span className="text-xs font-black text-amber-300">📋 Sổ Thuận Lộ 順路帳 ({deliveredCount}/{totalStops})</span>
                        <button type="button" onClick={() => setShowJunroList(false)} className="p-1 rounded-lg hover:bg-slate-800 cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                        {ASAHI_DELIVERY_STOPS.map((st) => {
                            const done = Boolean(deliveredMap[st.id]);
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => { setShowJunroList(false); onGuideNextStop(st); }}
                                    className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                        done
                                            ? 'bg-emerald-950/60 text-emerald-300'
                                            : 'bg-slate-900 hover:bg-slate-800 text-slate-100'
                                    }`}
                                >
                                    <span className="truncate font-bold">
                                        #{st.orderNum} {st.houseName} <span className="text-slate-400 font-japanese">({st.plateJa})</span>
                                    </span>
                                    <span className="shrink-0 font-black">{done ? '✓' : '→'}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* BOTTOM VEHICLE CONTROL BAR (MOUNT/DISMOUNT SUPER CUB + HORN + QUICK MAILBOX PROMPT) */}
            {!activeStop && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-auto">
                    {/* Quick "Insert Newspaper into Mailbox" button when near an undelivered mailbox! */}
                    {nearStop && !deliveredMap[nearStop.id] && (
                        <button
                            type="button"
                            onClick={() => onSelectStop(nearStop)}
                            className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-b-4 border-amber-700 text-slate-950 text-xs sm:text-sm font-black shadow-2xl cursor-pointer active:translate-y-0.5 flex items-center gap-2 animate-bounce"
                        >
                            <span>📮 Đút báo vào hòm thư: {nearStop.houseName} ({nearStop.plateJa})</span>
                        </button>
                    )}

                    {/* All 8 Stops Completed Banner */}
                    {allComplete && !nearStop && (
                        <div className="px-3.5 py-1.5 rounded-2xl bg-emerald-600/95 border border-emerald-300 text-white text-xs font-black shadow-lg flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-amber-300" />
                            <span>🎉 完配! Đã giao xong 8/8 hộ ({perfectCount}/8 chuẩn) — Ghé ☕ Starbucks góc Đông Nam nào!</span>
                        </div>
                    )}

                    {/* Scooter Controls Row */}
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={onToggleRide}
                            className={`px-3.5 py-2 rounded-2xl border-2 border-b-4 text-xs font-black shadow-xl inline-flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-all ${
                                isRiding
                                    ? 'bg-sky-500 hover:bg-sky-400 border-sky-800 text-white'
                                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-800 text-white'
                            }`}
                            title="Phím tắt F: Lên / Xuống xe Honda Super Cub"
                        >
                            {isRiding ? <Footprints className="w-4 h-4" /> : <Bike className="w-4 h-4" />}
                            <span>{isRiding ? 'Xuống xe (F)' : 'Lên xe Super Cub (F)'}</span>
                        </button>
                        {isRiding && (
                            <button
                                type="button"
                                onClick={() => soundEnabled && playScooterHornSfx()}
                                className="px-2.5 py-2 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border-2 border-b-4 border-slate-700 text-amber-300 text-xs font-black shadow-xl inline-flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                                title="Bấm còi xe (Phím H)"
                            >
                                <Bell className="w-3.5 h-3.5" /> Còi
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* ACTIVE INTERACTIVE MAILBOX INSERTION DRAWER (ĐÚT BÁO VÀO HÒM THƯ!) */}
            {activeStop && (
                <div className="absolute bottom-3 left-3 right-3 z-30 flex justify-center pointer-events-none">
                    <div className="w-full max-w-xl rounded-2xl bg-white/97 dark:bg-slate-900/97 backdrop-blur-md border-2 border-sky-500 dark:border-sky-600 shadow-2xl p-3.5 sm:p-4 space-y-2.5 pointer-events-auto animate-fade-in">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black">
                                        HỘ #{activeStop.orderNum}/{totalStops}
                                    </span>
                                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                        📮 {activeStop.houseName}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-japanese font-black">
                                        表札: {activeStop.plateJa}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                                    {activeStop.addressNote} • {activeStop.isRainy ? '🌧️ Ngoài trời mưa to' : '🏠 Hòm thư có mái che (屋根あり)'}
                                </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => playGameAiVoice(activeStop.voiceJa, 'male')}
                                    className="px-2 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-sky-700 dark:text-sky-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Volume2 className="w-3.5 h-3.5" /> Nghe
                                </button>
                                <button
                                    type="button"
                                    onClick={onCloseStop}
                                    className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 text-slate-500 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Live Junro Order Box */}
                        <div className="p-2.5 rounded-xl bg-amber-50/85 dark:bg-slate-800/90 border border-amber-300 dark:border-slate-700">
                            <p className="text-xs sm:text-sm font-japanese font-black text-rose-600 dark:text-rose-400">
                                📋 順路帳: {activeStop.junroJa}
                            </p>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                {activeStop.junroVi}
                            </p>
                        </div>

                        {/* Tactile Paper + Flyer + Rain-Wrap Controls */}
                        {!feedback?.ok && (
                            <div className="space-y-2">
                                <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                        { id: 'chokan', label: '📰 朝刊 1部', sub: '1 tờ báo sáng' },
                                        { id: 'chokan_2', label: '📰×2 朝刊 2部', sub: '2 tờ báo sáng' },
                                        { id: 'chokan_kids', label: '📰+🎒 +小学生', sub: 'Báo + Thiếu nhi' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => { setPaperType(opt.id); setFeedback(null); if (soundEnabled) playNewspaperRustleSfx(); }}
                                            className={`p-2 rounded-xl border-2 border-b-3 text-left cursor-pointer active:translate-y-0.5 transition-all ${
                                                paperType === opt.id
                                                    ? 'bg-sky-500 border-sky-700 text-white'
                                                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                                            }`}
                                        >
                                            <span className="text-[11px] font-black block leading-tight">{opt.label}</span>
                                            <span className={`text-[9px] font-semibold ${paperType === opt.id ? 'text-sky-100' : 'text-slate-400'}`}>{opt.sub}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="grid grid-cols-2 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => { setWithFlyers((v) => !v); setFeedback(null); if (soundEnabled) playNewspaperRustleSfx(); }}
                                        className={`px-3 py-2 rounded-xl border-2 border-b-3 text-xs font-black flex items-center justify-between cursor-pointer active:translate-y-0.5 ${
                                            withFlyers
                                                ? 'bg-orange-500 border-orange-700 text-white'
                                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <span>🏷️ Kẹp tờ rơi (チラシ)</span>
                                        <span>{withFlyers ? 'BẬT ✓' : 'TẮT'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setWithRainWrap((v) => !v); setFeedback(null); if (soundEnabled) playNewspaperRustleSfx(); }}
                                        className={`px-3 py-2 rounded-xl border-2 border-b-3 text-xs font-black flex items-center justify-between cursor-pointer active:translate-y-0.5 ${
                                            withRainWrap
                                                ? 'bg-cyan-600 border-cyan-800 text-white'
                                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                        }`}
                                    >
                                        <span>💧 Bọc nilong (雨袋)</span>
                                        <span>{withRainWrap ? 'BẬT ✓' : 'TẮT'}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 1-Tap QuizKi SRS Vocab Chip */}
                        {activeStop.vocab && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-black text-slate-400 uppercase">Từ nghề báo:</span>
                                {(() => {
                                    const v = activeStop.vocab;
                                    const saved = existingFrontSet.has(normalizeJaKey(v.front));
                                    return (
                                        <button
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
                                })()}
                            </div>
                        )}

                        {/* Error Feedback or Success Banner */}
                        {feedback && !feedback.ok && (
                            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-400 dark:border-rose-700 space-y-0.5 animate-fade-in">
                                <p className="text-xs font-black text-rose-700 dark:text-rose-300 flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Chỉnh lại trước khi bỏ báo nhé:
                                </p>
                                {feedback.mistakes.map((m, i) => (
                                    <p key={i} className="text-[11px] font-semibold text-rose-700 dark:text-rose-200">• {m}</p>
                                ))}
                            </div>
                        )}

                        {feedback?.ok ? (
                            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 dark:border-emerald-700 animate-fade-in">
                                <div className="min-w-0">
                                    <p className="text-xs font-japanese font-black text-emerald-800 dark:text-emerald-200">
                                        ✨ {activeStop.successJa}
                                    </p>
                                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                        {activeStop.successVi} (+¥{activeStop.rewardYen})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onCloseStop}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black shrink-0 cursor-pointer"
                                >
                                    Chạy tiếp 🛵
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleAttemptAction('deliver')}
                                    className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                                >
                                    <Newspaper className="w-4 h-4" /> 📮 Đút báo vào hòm thư!
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAttemptAction('skip_tome')}
                                    className="py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-4 border-rose-700 active:translate-y-0.5 text-white font-black text-xs inline-flex items-center justify-center gap-1 cursor-pointer shadow-md"
                                >
                                    <ShieldAlert className="w-3.5 h-3.5" /> ⛔ Bỏ qua (止め)
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default AsahiDeliveryHud;
