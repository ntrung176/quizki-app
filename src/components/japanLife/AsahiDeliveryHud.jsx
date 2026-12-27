import React, { useState, useEffect } from 'react';
import {
    Bike, Footprints, Volume2, Newspaper, ShieldAlert, BookOpen,
    Check, Plus, Navigation, RotateCcw, Bell, X, AlertTriangle, CheckCircle2,
    ChevronLeft, ChevronRight, Lock, Building2, Package
} from 'lucide-react';
import {
    ASAHI_DELIVERY_STOPS,
    JAPAN_NEWSPAPER_TYPES,
    NEWSPAPER_BY_ID,
    SHIFT_BUSU_SHEET,
    getTotalBusuCount,
} from '../../data/japanLifeAsahiShiftData';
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
 * Progressive Asahi Shimbun 03:15 AM 3-District Delivery HUD, Pocket 順路帳 Notebook & 7-Brand Mailbox Drawer
 * - Reveals house/mansion info strictly page-by-page according to 順路帳 (no spoiling all houses at once!)
 * - Tracks live 7-brand Japanese newspaper inventory (Asahi, Mainichi, Sankei, Nikkei, Sports, Nikkan, Kids)
 * - Supports 3 Osaka districts (1丁目, 2丁目 Elevator Mansion, 3丁目 Walk-Up Stairs Mansion) on the radar map
 * Strictly zero purple/violet/indigo palette.
 */
const AsahiDeliveryHud = ({
    isRiding = false,
    isRainyDay = false,
    riderSpeed = 0,
    playerPos = { x: 0, z: 14, yaw: Math.PI },
    deliveredMap = {},
    paperStock = SHIFT_BUSU_SHEET,
    activeStop = null,
    nearStop = null,
    showJunroBook = false,
    soundEnabled = true,
    existingFrontSet,
    onToggleRide,
    onToggleJunroBook,
    onSelectStop,
    onCloseStop,
    onDeliverStop,
    onGuideNextStop,
    onRefillPapers,
    onResetShift,
    onOpenClockOut,
    onSaveSingleVocab,
}) => {
    const [selectedPaperId, setSelectedPaperId] = useState('asahi');
    const [withFlyers, setWithFlyers] = useState(true);
    const [withRainWrap, setWithRainWrap] = useState(true);
    const [feedback, setFeedback] = useState(null);
    const [savingFront, setSavingFront] = useState(null);
    const [showStockBag, setShowStockBag] = useState(false);

    const totalStops = ASAHI_DELIVERY_STOPS.length;
    const deliveredCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(deliveredMap[s.id])).length;
    const allComplete = deliveredCount >= totalStops;
    const activeIdx = ASAHI_DELIVERY_STOPS.findIndex((s) => !deliveredMap[s.id]);
    const nextStop = activeIdx >= 0 ? ASAHI_DELIVERY_STOPS[activeIdx] : null;
    const maxUnlockedIdx = activeIdx >= 0 ? activeIdx : totalStops - 1;

    const [junroPageIdx, setJunroPageIdx] = useState(0);

    // Keep Junro-cho notebook automatically synced to the newly unlocked active stop!
    useEffect(() => {
        setJunroPageIdx(maxUnlockedIdx);
    }, [maxUnlockedIdx]);

    const totalPapersLeft = getTotalBusuCount(paperStock);

    // Morning shift clock progresses naturally from 03:15 -> 04:51 across 12 stops
    const minsTotal = 15 + deliveredCount * 8;
    const clockH = 3 + Math.floor(minsTotal / 60);
    const clockM = String(minsTotal % 60).padStart(2, '0');
    const kmh = Math.round(Math.abs(riderSpeed) * 4.5);

    // Reset curbside mailbox drawer cleanly whenever opening a house stop
    useEffect(() => {
        if (!activeStop) {
            setFeedback(null);
            return;
        }
        setSelectedPaperId('asahi');
        setWithFlyers(true);
        setWithRainWrap(Boolean(isRainyDay && activeStop.isRainy));
        setFeedback(null);
        if (soundEnabled) {
            if (activeStop.hasDog) playDogBarkSfx();
            if (activeStop.voiceJa) playGameAiVoice(activeStop.voiceJa, 'male');
        }
    }, [activeStop?.id, isRainyDay, soundEnabled]);

    const handleAttemptAction = (actionType) => {
        if (!activeStop || feedback) return;
        const exp = activeStop.expected;
        const mistakes = [];

        if (actionType === 'skip_tome') {
            if (exp.action !== 'skip_tome') {
                mistakes.push('Nhà này KHÔNG phải nhà 止め! Hãy xem loại báo trong 順路帳 và đút báo nhé!');
            }
        } else {
            if (exp.action === 'skip_tome') {
                mistakes.push('LỖI 誤配! Hộ này đang báo 「止め」(đi du lịch) — tuyệt đối không đút báo!');
            } else {
                const avail = paperStock[selectedPaperId] || 0;
                if (avail < 1) {
                    const bName = NEWSPAPER_BY_ID[selectedPaperId]?.nameJa || selectedPaperId;
                    mistakes.push(`Giỏ xe đã hết báo ${bName}! Bấm nút 🚚 Nạp báo xe tải ASA bên phải nhé!`);
                    setFeedback({ ok: false, mistakes });
                    if (soundEnabled) sfxFailThud();
                    return;
                }
                if (selectedPaperId !== exp.paperId) {
                    const expectedBrand = NEWSPAPER_BY_ID[exp.paperId];
                    const pickedBrand = NEWSPAPER_BY_ID[selectedPaperId];
                    mistakes.push(
                        `Sai đầu báo (誤配)! Bạn đang cầm 【${pickedBrand?.nameJa}】, nhưng 順路帳 ghi hộ này đặt 【${expectedBrand?.nameJa} (${expectedBrand?.nameVi})】!`
                    );
                }
                if (withFlyers !== exp.flyers) {
                    mistakes.push(
                        exp.flyers
                            ? 'Quên kẹp tờ rơi quảng cáo (折り込みチラシ) rồi!'
                            : 'Hòm thư dán rõ 【チラシ不要】 — không được nhét tờ quảng cáo!'
                    );
                }
                const needRainWrap = Boolean(isRainyDay && exp.rainWrap);
                if (withRainWrap !== needRainWrap) {
                    mistakes.push(
                        needRainWrap
                            ? 'Trời đang MƯA! Phải bọc túi nilong (雨袋) kẻo báo ướt!'
                            : (isRainyDay
                                ? 'Hòm thư chung cư có mái che (屋根あり) — không cần bọc túi nilong!'
                                : '☀️ Hôm nay trời tạnh ráo không mưa — hãy TẮT bọc nilong cho đỡ tốn túi nhé!')
                    );
                }
            }
        }

        if (mistakes.length === 0) {
            if (soundEnabled) {
                if (actionType === 'deliver') playMailboxDropSfx();
                else sfxComboHit(deliveredCount + 2);
                if (activeStop.successJa) {
                    setTimeout(() => playGameAiVoice(activeStop.successJa, 'male'), 240);
                }
            }
            const willFinishAll = deliveredCount + 1 >= totalStops;
            if (willFinishAll && soundEnabled) {
                setTimeout(() => sfxVictoryFanfare(), 550);
            }
            onDeliverStop({
                stop: activeStop,
                action: actionType,
                perfect: true,
                usedPaperId: actionType === 'skip_tome' ? null : selectedPaperId,
                usedPapers: actionType === 'skip_tome' ? 0 : 1,
                wrappedRain: withRainWrap,
                withFlyers,
                paperCount: actionType === 'skip_tome' ? 0 : 1,
            });
            setFeedback({ ok: true, mistakes: [] });
        } else {
            if (soundEnabled) sfxFailThud();
            setFeedback({ ok: false, mistakes });
        }
    };

    const handleSaveWord = async (v) => {
        if (!v) return;
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Khu Phố Phát Báo Osaka');
        } finally {
            setSavingFront(null);
        }
    };

    // Map expanded 3-district world coordinates (X: -20..35, Z: -33..20) into mini-radar % (7..93%)
    const toRadarX = (x) => Math.max(7, Math.min(93, ((x + 20) / 55) * 86 + 7));
    const toRadarZ = (z) => Math.max(7, Math.min(93, ((z + 33) / 53) * 86 + 7));

    const currentPageStop = ASAHI_DELIVERY_STOPS[junroPageIdx] || ASAHI_DELIVERY_STOPS[0];
    const currentPageLocked = junroPageIdx > maxUnlockedIdx;
    const currentPageDone = Boolean(deliveredMap[currentPageStop?.id]);

    return (
        <>
            {/* TOP-CENTER COMPACT ASAHI TELEMETRY + POCKET 順路帳 BUTTON */}
            <div className="absolute top-12 sm:top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap justify-center max-w-[96vw]">
                <div className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-sky-400/50 text-white shadow-xl flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-black">
                    <span className="text-amber-300 font-mono">0{clockH}:{clockM}</span>
                    <span title={isRainyDay ? 'Hôm nay trời mưa (cần bọc nilong)' : 'Hôm nay trời tạnh ráo (không cần bọc nilong)'}>
                        {isRainyDay ? '🌧️' : '☀️'}
                    </span>
                    <span className="text-slate-600">|</span>
                    <button
                        type="button"
                        onClick={() => { setShowStockBag(false); onToggleJunroBook(); }}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg cursor-pointer transition-colors ${
                            showJunroBook
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40'
                        }`}
                        title="Mở Sổ Thuận Lộ 順路帳 (Phím J)"
                    >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>順路帳 {deliveredCount}/{totalStops}</span>
                    </button>
                    <span className="text-slate-600">|</span>
                    <button
                        type="button"
                        onClick={() => setShowStockBag((s) => !s)}
                        className={`inline-flex items-center gap-1 cursor-pointer ${totalPapersLeft <= 3 ? 'text-rose-400 animate-pulse' : 'text-sky-300 hover:text-sky-200'}`}
                        title="Xem số lượng 7 đầu báo còn lại trên xe Super Cub"
                    >
                        <Package className="w-3.5 h-3.5" />
                        <span>{totalPapersLeft} tờ</span>
                    </button>
                    {isRiding && (
                        <>
                            <span className="hidden md:inline text-slate-600">|</span>
                            <span className="hidden md:inline font-mono text-amber-400">{kmh} km/h</span>
                        </>
                    )}
                </div>

                {nextStop ? (
                    <button
                        type="button"
                        onClick={() => onGuideNextStop(nextStop)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 active:translate-y-0.5 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shadow-lg cursor-pointer"
                        title={`Chạy xe tới điểm #${nextStop.orderNum} theo Sổ Thuận Lộ 順路帳`}
                    >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Điểm #{nextStop.orderNum}/{totalStops}</span>
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onOpenClockOut || onResetShift}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-lg cursor-pointer animate-pulse"
                    >
                        <span>🕒 完配 12/12! Chấm tan ca nhận lương</span>
                    </button>
                )}
            </div>

            {/* OPTIONAL 7-BRAND SUPER CUB CARGO STOCK POPOVER */}
            {showStockBag && !activeStop && (
                <div className="absolute top-26 sm:top-16 left-1/2 -translate-x-1/2 z-30 w-80 max-w-[92vw] rounded-2xl bg-slate-950/95 border-2 border-sky-500/70 p-3 text-white shadow-2xl space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                        <span className="text-xs font-black text-sky-300">📦 Báo trên giỏ xe Super Cub ({totalPapersLeft} tờ)</span>
                        <button type="button" onClick={() => setShowStockBag(false)} className="p-1 rounded-lg hover:bg-slate-800 cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                        {JAPAN_NEWSPAPER_TYPES.map((t) => {
                            const qty = paperStock[t.id] || 0;
                            return (
                                <div key={t.id} className="px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-1 text-[11px]">
                                    <span className={`px-1.5 py-0.5 rounded font-japanese font-black text-[10px] ${t.badgeClass}`}>{t.short}</span>
                                    <span className={`font-mono font-black ${qty > 0 ? 'text-white' : 'text-slate-500'}`}>{qty} tờ</span>
                                </div>
                            );
                        })}
                    </div>
                    <button
                        type="button"
                        onClick={() => { onRefillPapers(); setShowStockBag(false); }}
                        className="w-full py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black cursor-pointer"
                    >
                        🚚 Nạp bổ sung đủ 7 đầu báo (Xe tải ASA)
                    </button>
                </div>
            )}

            {/* LIVE 3-DISTRICT MINI-RADAR (Shows ONLY completed ✓ + the ONE active 順路帳 stop — zero future spoilers!) */}
            {!activeStop && (
                <div className="hidden sm:flex flex-col items-center gap-1.5 absolute top-16 right-4 z-20 pointer-events-auto">
                    <div className="relative w-32 h-32 rounded-2xl bg-slate-950/88 border-2 border-sky-500/60 shadow-xl overflow-hidden backdrop-blur-xs">
                        {/* 3-District Road Network */}
                        <div className="absolute left-[14%] right-[14%] top-[62%] h-2 bg-slate-700/75" />
                        <div className="absolute top-[22%] bottom-[12%] left-[38%] w-2 bg-slate-700/75" />
                        <div className="absolute left-[38%] right-[10%] top-[62%] h-2.5 bg-sky-900/70" />
                        <div className="absolute top-[12%] bottom-[38%] left-[38%] w-2.5 bg-amber-900/60" />

                        {/* District Mini Labels */}
                        <span className="absolute left-2 bottom-2 text-[8px] font-black text-slate-400">1丁目</span>
                        <span className="absolute right-1.5 top-[48%] text-[8px] font-black text-sky-400">2丁🏢</span>
                        <span className="absolute left-[46%] top-1 text-[8px] font-black text-amber-400">3丁🏬</span>

                        {/* Completed stops + Active Junro-cho target ONLY */}
                        {ASAHI_DELIVERY_STOPS.map((st) => {
                            const done = Boolean(deliveredMap[st.id]);
                            const isNext = nextStop?.id === st.id;
                            if (!done && !isNext) return null;
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => onGuideNextStop(st)}
                                    style={{
                                        left: `${toRadarX(st.mailboxPos[0])}%`,
                                        top: `${toRadarZ(st.mailboxPos[2])}%`,
                                    }}
                                    title={`#${st.orderNum} ${st.houseName} (${done ? 'Đã giao' : 'Mục tiêu 順路帳 hiện tại'})`}
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-transform hover:scale-125 ${
                                        done
                                            ? 'w-2.5 h-2.5 bg-emerald-400 border border-white'
                                            : 'w-4 h-4 bg-amber-400 border-2 border-white animate-pulse z-10 shadow-md'
                                    }`}
                                />
                            );
                        })}

                        {/* Player / Super Cub live dot */}
                        <div
                            style={{
                                left: `${toRadarX(playerPos.x)}%`,
                                top: `${toRadarZ(playerPos.z)}%`,
                            }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-md z-20 pointer-events-none"
                        />
                        <span className="absolute bottom-0.5 right-1.5 text-[7px] font-black text-sky-300 uppercase">
                            3エリア地図
                        </span>
                    </div>

                    {totalPapersLeft <= 3 && (
                        <button
                            type="button"
                            onClick={onRefillPapers}
                            className="w-32 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 border-b-2 border-sky-800 text-white text-[10px] font-black cursor-pointer shadow"
                        >
                            🚚 Nạp đủ 7 loại báo
                        </button>
                    )}
                </div>
            )}

            {/* INTERACTIVE POCKET 順路帳 (JUNRO-CHO) NOTEBOOK — STRICTLY PROGRESSIVE PAGE-BY-PAGE! */}
            {showJunroBook && !activeStop && (
                <div className="absolute top-26 sm:top-16 left-1/2 -translate-x-1/2 z-30 w-96 max-w-[94vw] rounded-2xl bg-amber-50/98 dark:bg-slate-950/96 border-2 border-amber-500 dark:border-amber-600 text-slate-900 dark:text-white shadow-2xl overflow-hidden animate-fade-in">
                    {/* Notebook Top Binding Strip */}
                    <div className="px-3.5 py-2 bg-gradient-to-r from-sky-700 to-teal-700 text-white flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                            <span className="text-xs font-black truncate">
                                Sổ Thuận Lộ 順路帳 • Trang {junroPageIdx + 1}/{totalStops}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={onToggleJunroBook}
                            className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* Page Content */}
                    <div className="p-3.5 space-y-2.5">
                        {currentPageLocked ? (
                            <div className="py-5 px-3 text-center space-y-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                <Lock className="w-7 h-7 text-slate-400 mx-auto" />
                                <p className="text-xs font-black text-slate-700 dark:text-slate-200">
                                    Trang #{junroPageIdx + 1} chưa mở!
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Hãy hoàn thành điểm hiện tại (<b>#{maxUnlockedIdx + 1}</b>) để lật sang trang tiếp theo trong Sổ 順路帳 nhé!
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setJunroPageIdx(maxUnlockedIdx)}
                                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                                >
                                    Về trang hiện tại (#{maxUnlockedIdx + 1})
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black">
                                                {currentPageStop.district}
                                            </span>
                                            {currentPageDone && (
                                                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
                                                    ✓ ĐÃ GIAO
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1 leading-snug">
                                            #{currentPageStop.orderNum} {currentPageStop.houseName}
                                        </h4>
                                        <p className="text-[11px] font-japanese font-bold text-slate-600 dark:text-slate-300">
                                            表札 (Biển tên): {currentPageStop.plateJa}
                                        </p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                                            📍 {currentPageStop.addressNote}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => playGameAiVoice(currentPageStop.voiceJa, 'male')}
                                        className="p-2 rounded-xl bg-sky-100 dark:bg-sky-950/70 hover:bg-sky-200 text-sky-700 dark:text-sky-300 cursor-pointer shrink-0"
                                        title="Nghe hướng dẫn lộ trình"
                                    >
                                        <Volume2 className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Exact Required Newspaper Brand Badges */}
                                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 space-y-1.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[10px] font-black uppercase text-slate-500">Loại báo cần giao:</span>
                                        {currentPageStop.paperIds?.length > 0 ? (
                                            currentPageStop.paperIds.map((pid, idx) => {
                                                const b = NEWSPAPER_BY_ID[pid];
                                                return (
                                                    <span
                                                        key={`${pid}-${idx}`}
                                                        className={`px-2 py-0.5 rounded-md border text-[10px] font-black font-japanese ${b?.badgeClass || 'bg-sky-600 text-white'}`}
                                                    >
                                                        {b?.nameJa} ({b?.nameVi})
                                                    </span>
                                                );
                                            })
                                        ) : (
                                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black">
                                                ⛔ 止め (TẠM DỪNG — KHÔNG BỎ BÁO)
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-xs font-japanese font-black text-rose-600 dark:text-rose-400">
                                        {currentPageStop.junroJa}
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                        {currentPageStop.junroVi}
                                    </p>

                                    {/* Mansion Room Breakdown inside 順路帳 */}
                                    {currentPageStop.mansionConfig && (
                                        <div className="pt-1.5 mt-1 border-t border-slate-200 dark:border-slate-800 space-y-1">
                                            <p className="text-[10px] font-black text-sky-700 dark:text-sky-300">
                                                {currentPageStop.mansionConfig.hasElevator
                                                    ? `🛗 Có thang máy (5F) • Mã Auto-Lock: ${currentPageStop.mansionConfig.autoLockPin}`
                                                    : '🪜 KHÔNG có thang máy • Cầu thang sắt ngoài trời (3F)'}
                                            </p>
                                            {currentPageStop.mansionConfig.rooms.map((r) => (
                                                <p key={r.roomNo} className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                                    • <b>P.{r.roomNo} ({r.floor}F)</b>: {r.noteVi}
                                                </p>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => { onToggleJunroBook(); onGuideNextStop(currentPageStop); }}
                                    className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Navigation className="w-3.5 h-3.5" /> Chỉ đường & Chạy tới điểm #{currentPageStop.orderNum}
                                </button>
                            </>
                        )}

                        {/* Page Flip Footer */}
                        <div className="flex items-center justify-between pt-1 border-t border-amber-200 dark:border-slate-800">
                            <button
                                type="button"
                                disabled={junroPageIdx <= 0}
                                onClick={() => setJunroPageIdx((p) => Math.max(0, p - 1))}
                                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-40 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" /> Trang trước
                            </button>
                            <span className="text-[10px] font-black text-slate-500">
                                Đã mở {maxUnlockedIdx + 1}/{totalStops} trang
                            </span>
                            <button
                                type="button"
                                disabled={junroPageIdx >= totalStops - 1}
                                onClick={() => setJunroPageIdx((p) => Math.min(totalStops - 1, p + 1))}
                                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-40 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                Trang sau <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* BOTTOM VEHICLE CONTROL BAR + CONTEXTUAL MAILBOX / MANSION ENTRY BUTTON (Clear of Mobile Joystick!) */}
            {!activeStop && (
                <div className="absolute bottom-3 right-16 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-20 flex flex-col items-end sm:items-center gap-1.5 pointer-events-auto max-w-[calc(100vw-160px)] sm:max-w-none">
                    {nearStop && !deliveredMap[nearStop.id] && (
                        <button
                            type="button"
                            onClick={() => onSelectStop(nearStop)}
                            className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-b-4 border-amber-700 text-slate-950 text-xs sm:text-sm font-black shadow-2xl cursor-pointer active:translate-y-0.5 flex items-center gap-2 animate-bounce"
                        >
                            {nearStop.stopKind === 'mansion_elevator' ? (
                                <>
                                    <Building2 className="w-4 h-4 shrink-0" />
                                    <span>🏢 Vào sảnh Mansion (Thang máy): {nearStop.plateJa} (E)</span>
                                </>
                            ) : nearStop.stopKind === 'mansion_stairs' ? (
                                <>
                                    <Building2 className="w-4 h-4 shrink-0" />
                                    <span>🏬 Leo cầu thang Kōpo giao báo: {nearStop.plateJa} (E)</span>
                                </>
                            ) : (
                                <span>📮 Đút báo vào hòm thư: {nearStop.houseName} ({nearStop.plateJa}) (E)</span>
                            )}
                        </button>
                    )}

                    {allComplete && !nearStop && (
                        <button
                            type="button"
                            onClick={onOpenClockOut || onResetShift}
                            className="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-b-4 border-emerald-700 text-white text-xs font-black shadow-xl flex items-center gap-2 cursor-pointer active:translate-y-0.5"
                        >
                            <CheckCircle2 className="w-4 h-4 text-amber-300" />
                            <span>🎉 完配 12/12! Chọn về tiệm chấm công liền hay cắn giờ & nhận lương ngày!</span>
                        </button>
                    )}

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

            {/* ACTIVE CURBSIDE HOUSE MAILBOX INSERTION DRAWER (CHỌN ĐÚNG 1 TRONG 7 ĐẦU BÁO NHẬT!) */}
            {activeStop && activeStop.stopKind === 'house' && (
                <div className="absolute bottom-3 left-3 right-3 z-30 flex justify-center pointer-events-none">
                    <div className="w-full max-w-xl rounded-2xl bg-white/97 dark:bg-slate-900/97 backdrop-blur-md border-2 border-sky-500 dark:border-sky-600 shadow-2xl p-3.5 sm:p-4 space-y-2.5 pointer-events-auto animate-fade-in">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black">
                                        順路 #{activeStop.orderNum}/{totalStops}
                                    </span>
                                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                        📮 {activeStop.houseName}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-japanese font-black">
                                        表札: {activeStop.plateJa}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                                    {activeStop.district} • {isRainyDay ? (activeStop.isRainy ? '🌧️ Trời đang mưa (Cần bọc nilong!)' : '🏠 Có mái che (Không cần bọc nilong)') : '☀️ Trời tạnh ráo (Không cần bọc nilong)'}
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

                        {/* Live Junro-cho Excerpt */}
                        <div className="p-2.5 rounded-xl bg-amber-50/85 dark:bg-slate-800/90 border border-amber-300 dark:border-slate-700">
                            <p className="text-xs sm:text-sm font-japanese font-black text-rose-600 dark:text-rose-400">
                                📖 順路帳: {activeStop.junroJa}
                            </p>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                {activeStop.junroVi}
                            </p>
                        </div>

                        {/* 7-Brand Newspaper Picker + Flyer + Rain-Wrap Controls */}
                        {!feedback?.ok && (
                            <div className="space-y-2">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                                        📰 Rút đúng loại báo từ giỏ xe Super Cub:
                                    </p>
                                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                                        {JAPAN_NEWSPAPER_TYPES.map((t) => {
                                            const active = selectedPaperId === t.id;
                                            const stock = paperStock[t.id] || 0;
                                            return (
                                                <button
                                                    key={t.id}
                                                    type="button"
                                                    onClick={() => { setSelectedPaperId(t.id); setFeedback(null); if (soundEnabled) playNewspaperRustleSfx(); }}
                                                    className={`px-1.5 py-1.5 rounded-xl border-2 text-center cursor-pointer transition-all ${
                                                        active
                                                            ? `${t.badgeClass} ring-2 ring-amber-400`
                                                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                                                    }`}
                                                >
                                                    <span className="text-[11px] font-japanese font-black block leading-tight">{t.short}</span>
                                                    <span className={`text-[9px] font-mono font-bold block ${active ? 'text-white/90' : stock > 0 ? 'text-slate-400' : 'text-rose-400'}`}>
                                                        còn {stock}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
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
                                        <span>🏷️ Kẹp tờ rơi</span>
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
                                        <span>💧 Bọc nilong</span>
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
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Chỉnh lại trước khi đút báo nhé:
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
                                        {activeStop.successVi} (Tính vào lương ca ngày!)
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onCloseStop}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black shrink-0 cursor-pointer"
                                >
                                    Lật 順路帳 tiếp 🛵
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleAttemptAction('deliver')}
                                    className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                                >
                                    <Newspaper className="w-4 h-4" /> 📮 Đút báo {NEWSPAPER_BY_ID[selectedPaperId]?.short} vào hòm thư!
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
