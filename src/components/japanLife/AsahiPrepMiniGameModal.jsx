import React, { useState, useEffect } from 'react';
import {
    X, Volume2, Check, Plus, CloudRain, Bike, Sparkles, Lock,
    AlertTriangle, ChevronRight, PackageCheck, ClipboardList, Cog, Layers
} from 'lucide-react';
import {
    JAPAN_NEWSPAPER_TYPES,
    SHIFT_BUSU_SHEET,
    getTotalBusuCount,
} from '../../data/japanLifeAsahiShiftData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice, playNewspaperRustleSfx } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const PREP_VOCAB = [
    { front: '部数表', hiragana: 'ぶすうひょう', sinoVietnamese: 'BỘ SỐ BIỂU', back: 'Bảng ghi số lượng từng loại báo cần chuẩn bị', pos: 'N', level: 'N2', example: 'まず部数表を見て各新聞の部数を確認します。', exampleMeaning: 'Đầu tiên tôi xem bảng số lượng để kiểm tra từng đầu báo.' },
    { front: '丁合機', hiragana: 'ちょうあいき', sinoVietnamese: 'ĐINH HỢP CƠ', back: 'Máy xếp & lồng tờ rơi quảng cáo tự động', pos: 'N', level: 'N2', example: '丁合機を使ってチラシを新聞に折り込みます。', exampleMeaning: 'Tôi dùng máy lồng báo để chèn tờ quảng cáo vào báo.' },
    { front: '折り込み', hiragana: 'おりこみ', sinoVietnamese: 'CHIẾT NHẬP', back: 'Lồng tờ quảng cáo vào trong tờ báo', pos: 'N', level: 'N3', example: 'ビニール包装の前に必ず折り込み作業をします。', exampleMeaning: 'Trước khi bọc nilong nhất định phải lồng tờ quảng cáo trước.' },
    { front: 'ビニール袋', hiragana: 'びにーるぶくろ', back: 'Túi ni-lông bọc báo chống mưa', pos: 'N', level: 'N4', example: '雨の日は新聞をビニール袋に入れます。', exampleMeaning: 'Ngày mưa phải bọc tờ báo trong túi ni-lông.' },
];

/**
 * Authentic 3-Stage 02:15 AM Asahi News Branch Prep Simulator:
 *  - Stage 1 (部数表): Read branch Order Quantity Sheet & input exact counts for Asahi, Mainichi, Sankei, Nikkei, Sports, Nikkan Sports, Kids!
 *  - Stage 2 (折り込み機): Run Newspaper Flyer-Inserting Machine FIRST (mandatory prerequisite before rain wrapping!).
 *  - Stage 3 (ビニール包装機): STRICTLY LOCKED until Stage 2 finishes! Wrap outdoor papers in rain sleeves & load onto Honda Super Cub!
 * Strictly zero purple/violet/indigo palette.
 */
const AsahiPrepMiniGameModal = ({
    hotspot,
    mode = 'orikomi', // 'busu' (Step 2: Order Sheet 7 brands) | 'orikomi' (Step 3: Folding Machine + conditional Rain-Wrap if isRainyDay!)
    isRainyDay = false,
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onClose,
    onComplete,
}) => {
    const isBusuMode = mode === 'busu';
    // stage: 1 = Order Sheet Input (busu mode), 2 = Orikomi Machine (Flyers), 3 = Rain Wrap Machine (ONLY if isRainyDay), 4 = Ready Summary
    const [stage, setStage] = useState(isBusuMode ? 1 : 2);

    // Stage 1: User-inputted newspaper counts per Japanese title
    const [counts, setCounts] = useState({
        asahi: 0, mainichi: 0, sankei: 0, nikkei: 0, sports: 0, nikkan: 0, kids: 0,
    });
    const [sheetError, setSheetError] = useState('');

    // Stage 2: Orikomi Machine (lồng tờ quảng cáo tại máy lồng báo)
    const [orikomiDoneIds, setOrikomiDoneIds] = useState({});
    const [flyersLoadedInMachine, setFlyersLoadedInMachine] = useState(false);

    // Stage 3: Rain Plastic Wrapping Machine (ONLY unlocked after Orikomi is 100% done!)
    const [rainWrapProgress, setRainWrapProgress] = useState(0);
    const [lockedWarn, setLockedWarn] = useState(false);
    const [savingFront, setSavingFront] = useState(null);

    const totalTarget = getTotalBusuCount(SHIFT_BUSU_SHEET);
    const currentInputTotal = getTotalBusuCount(counts);
    const orikomiDoneCount = JAPAN_NEWSPAPER_TYPES.filter((t) => Boolean(orikomiDoneIds[t.id])).length;
    const isOrikomiComplete = orikomiDoneCount >= JAPAN_NEWSPAPER_TYPES.length;

    useEffect(() => {
        if (!soundEnabled) return;
        const lines = {
            1: 'まず部数表を見て、朝日・毎日・産経・日経・スポーツ紙の部数を正確に入力してね！',
            2: isRainyDay
                ? '丁合機でチラシを折り込むよ！今日は雨だから、折り込みが終わったらビニール包装もするよ！'
                : '丁合機でチラシを折り込むよ！今日は晴れだからビニール包装はいらないよ！',
            3: '折り込み完了！今夜は大阪も雨だから、雨袋マシーンでビニール包装しよう！',
            4: '完璧な準備だ！新聞を抱えてスーパーカブへ積もう！',
        };
        if (lines[stage]) playGameAiVoice(lines[stage], 'male');
        return () => { stopGameAiVoice(); };
    }, [stage, isRainyDay, soundEnabled]);

    const updateCount = (id, rawVal) => {
        const num = Math.max(0, Math.min(20, parseInt(rawVal, 10) || 0));
        setCounts((prev) => ({ ...prev, [id]: num }));
        setSheetError('');
    };

    const handleVerifySheet = () => {
        const mismatches = JAPAN_NEWSPAPER_TYPES.filter((t) => (counts[t.id] || 0) !== (SHIFT_BUSU_SHEET[t.id] || 0));
        if (mismatches.length > 0) {
            if (soundEnabled) sfxFailThud();
            const first = mismatches[0];
            setSheetError(
                `Chưa khớp tờ 部数表! Báo ${first.nameJa} (${first.nameVi}) cần đúng ${SHIFT_BUSU_SHEET[first.id]} tờ (bạn đang nhập ${counts[first.id] || 0}).`
            );
            return;
        }
        if (soundEnabled) sfxComboHit(3);
        setSheetError('');
        if (isBusuMode) {
            stopGameAiVoice();
            onComplete({
                hotspot,
                stageCompleted: 'busu',
                earnedYen: 0,
                earnedXp: 16,
                stars: 2,
                preparedStock: { ...SHIFT_BUSU_SHEET },
            });
            return;
        }
        setStage(2);
    };

    const handleAutoFillSheet = () => {
        setCounts({ ...SHIFT_BUSU_SHEET });
        setSheetError('');
        if (soundEnabled) playNewspaperRustleSfx();
    };

    const handleRunOrikomiForBrand = (brandId) => {
        if (!flyersLoadedInMachine) {
            if (soundEnabled) sfxFailThud();
            setSheetError('Hãy nạp xấp tờ quảng cáo (チラシ) vào khay máy lồng báo trước khi chạy máy!');
            return;
        }
        if (orikomiDoneIds[brandId]) return;
        if (soundEnabled) playNewspaperRustleSfx();
        setSheetError('');
        setOrikomiDoneIds((prev) => {
            const next = { ...prev, [brandId]: true };
            const doneNow = JAPAN_NEWSPAPER_TYPES.filter((t) => Boolean(next[t.id])).length;
            if (doneNow >= JAPAN_NEWSPAPER_TYPES.length && soundEnabled) {
                sfxComboHit(5);
            }
            return next;
        });
    };

    const handleTryJumpToRainStage = () => {
        if (!isOrikomiComplete) {
            if (soundEnabled) sfxFailThud();
            setLockedWarn(true);
            return;
        }
        setLockedWarn(false);
        if (!isRainyDay) {
            // Clear dry morning -> SKIP rain plastic wrap completely!
            if (soundEnabled) sfxVictoryFanfare();
            setStage(4);
            return;
        }
        setStage(3);
    };

    const handleWrapRainBatch = () => {
        if (soundEnabled) playNewspaperRustleSfx();
        setRainWrapProgress((p) => {
            const next = Math.min(100, p + 25);
            if (next >= 100) {
                if (soundEnabled) sfxVictoryFanfare();
                setTimeout(() => setStage(4), 380);
            }
            return next;
        });
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Tiệm Báo ASAHI Osaka');
        } finally {
            setSavingFront(null);
        }
    };

    const handleClaimDone = () => {
        stopGameAiVoice();
        if (soundEnabled) sfxGoldClink();
        onComplete({
            hotspot,
            stageCompleted: 'orikomi',
            earnedYen: 0, // Salary is paid cleanly upon punching out at the Timecard Machine!
            earnedXp: 32,
            stars: 3,
            preparedStock: { ...SHIFT_BUSU_SHEET },
        });
    };

    return (
        <div className="fixed inset-0 z-[105] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500/80 dark:border-sky-600 shadow-2xl overflow-hidden my-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-cyan-600 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white text-sky-800 font-black text-xs flex items-center justify-center shadow-sm shrink-0">
                            ASA
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black leading-tight truncate">
                                {isBusuMode
                                    ? 'Bước 2: Bàn Chia Báo & Tờ Bộ Số (部数表)'
                                    : (isRainyDay ? 'Bước 3: Máy Lồng Báo & Bọc Nilong Mưa (丁合機)' : 'Bước 3: Máy Lồng Báo 丁合機 (☀️ Trời tạnh)')}
                            </h3>
                            <p className="text-[11px] text-sky-100 font-bold truncate">
                                {isBusuMode
                                    ? 'Chuẩn bị đủ 7 đầu báo rồi bê sang Máy Lồng Báo'
                                    : (isRainyDay
                                        ? '🌧️ Hôm nay trời MƯA: Lồng tờ rơi xong → Mở khóa bọc nilong!'
                                        : '☀️ Hôm nay trời TẠNH RÁO: Chỉ cần lồng tờ rơi, không cần bọc nilong!')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Sequential Progress Bar (Rain Wrap ONLY shown/required on Rainy Days!) */}
                <div className={`px-4 pt-3 pb-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 grid ${isRainyDay ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                    {[
                        { num: 1, label: '1. Phiếu 部数表', sub: isBusuMode ? `${currentInputTotal}/${totalTarget} tờ` : `${totalTarget}/${totalTarget} tờ ✓` },
                        { num: 2, label: '2. Máy lồng 折り込み', sub: `${orikomiDoneCount}/${JAPAN_NEWSPAPER_TYPES.length} đầu báo` },
                        ...(isRainyDay ? [{ num: 3, label: isOrikomiComplete ? '3. 🌧️ Bọc nilong mưa' : '3. 🔒 Bọc nilong', sub: isOrikomiComplete ? `${rainWrapProgress}%` : 'Lồng tờ rơi trước!' }] : []),
                    ].map((st) => {
                        const active = stage === st.num;
                        const done = stage > st.num;
                        const locked = st.num === 3 && !isOrikomiComplete;
                        return (
                            <div
                                key={st.num}
                                className={`px-2.5 py-1.5 rounded-xl border text-left transition-all ${
                                    done
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                                        : active
                                            ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-500 text-sky-800 dark:text-sky-200 shadow-xs'
                                            : locked
                                                ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'
                                }`}
                            >
                                <p className="text-[11px] font-black leading-tight truncate">{done ? '✓ ' : ''}{st.label}</p>
                                <p className="text-[10px] font-bold opacity-80 truncate">{st.sub}</p>
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 sm:p-5 space-y-3.5 max-h-[72dvh] overflow-y-auto">
                    {/* ==================== STAGE 1: TỜ THÔNG TIN SỐ LƯỢNG BÁO (部数表) ==================== */}
                    {stage === 1 && (
                        <div className="space-y-3 animate-fade-in">
                            {/* Official Branch Order Quantity Sheet */}
                            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-slate-800/90 border-2 border-amber-300 dark:border-amber-700/80 space-y-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-xs font-black text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                                        <ClipboardList className="w-4 h-4 text-amber-600" />
                                        Tờ Thông Tin Bộ Số Ca Sáng (配達部数表 — Tổng {totalTarget} tờ)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleAutoFillSheet}
                                        className="px-2 py-0.5 rounded-lg bg-amber-200/80 dark:bg-amber-900/60 hover:bg-amber-300 text-amber-900 dark:text-amber-200 text-[10px] font-black cursor-pointer"
                                    >
                                        Điền nhanh chuẩn
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {JAPAN_NEWSPAPER_TYPES.map((t) => (
                                        <span key={t.id} className={`px-2 py-0.5 rounded-lg border text-[11px] font-black ${t.chipClass}`}>
                                            <span className="font-japanese">{t.short}</span>: {SHIFT_BUSU_SHEET[t.id]} bộ
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Interactive Newspaper Count Inputs */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {JAPAN_NEWSPAPER_TYPES.map((t) => {
                                    const val = counts[t.id] || 0;
                                    const target = SHIFT_BUSU_SHEET[t.id];
                                    const matched = val === target;
                                    return (
                                        <div
                                            key={t.id}
                                            className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 ${
                                                matched
                                                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-japanese font-black ${t.badgeClass}`}>
                                                    {t.nameJa}
                                                </span>
                                                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                                    {t.nameVi} (Cần: <b>{target}</b>)
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => updateCount(t.id, val - 1)}
                                                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-white font-black text-sm cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={20}
                                                    value={val}
                                                    onChange={(e) => updateCount(t.id, e.target.value)}
                                                    className="w-11 h-7 text-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-black text-xs"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => updateCount(t.id, val + 1)}
                                                    className="w-7 h-7 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-black text-sm cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {sheetError && (
                                <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-1.5">
                                    <AlertTriangle className="w-4 h-4 shrink-0" /> {sheetError}
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={handleVerifySheet}
                                className="w-full py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-800 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <span>{isBusuMode ? `Xác nhận đủ ${currentInputTotal}/${totalTarget} tờ → Bê báo sang Máy Lồng Báo` : `Xác nhận đủ ${currentInputTotal}/${totalTarget} tờ → Sang Máy Lồng Báo`}</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {/* ==================== STAGE 2: MÁY LỒNG BÁO & LỒNG TỜ QUẢNG CÁO (折り込み機) ==================== */}
                    {stage === 2 && (
                        <div className="space-y-3 animate-fade-in">
                            <div className="p-3.5 rounded-2xl bg-slate-900 text-white border-2 border-sky-500/70 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-amber-300 inline-flex items-center gap-1.5">
                                        <Cog className={`w-4 h-4 ${flyersLoadedInMachine ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
                                        MÁY LỒNG TỜ QUẢNG CÁO TỰ ĐỘNG (丁合機・折り込み機)
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-sky-600 text-[10px] font-mono font-black">
                                        {orikomiDoneCount}/{JAPAN_NEWSPAPER_TYPES.length} XONG
                                    </span>
                                </div>

                                {/* Step 2A: Load Flyer Tray First */}
                                <button
                                    type="button"
                                    disabled={flyersLoadedInMachine}
                                    onClick={() => {
                                        setFlyersLoadedInMachine(true);
                                        setSheetError('');
                                        if (soundEnabled) playNewspaperRustleSfx();
                                    }}
                                    className={`w-full py-2.5 px-3 rounded-xl border-2 text-xs font-black flex items-center justify-between transition-all cursor-pointer ${
                                        flyersLoadedInMachine
                                            ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300 cursor-default'
                                            : 'bg-orange-500 hover:bg-orange-400 border-orange-300 text-white animate-pulse'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        <Layers className="w-4 h-4" />
                                        {flyersLoadedInMachine
                                            ? '✓ Đã nạp xấp tờ quảng cáo AEON / Siêu thị Osaka (チラシ) vào khay máy!'
                                            : 'Bước 2A: Bấm nạp xấp tờ quảng cáo (チラシ) vào khay máy lồng báo'}
                                    </span>
                                    <span>{flyersLoadedInMachine ? 'READY' : 'NẠP +'}</span>
                                </button>

                                {/* Step 2B: Feed Each Newspaper Brand through the Orikomi Rollers */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                    {JAPAN_NEWSPAPER_TYPES.map((t) => {
                                        const done = Boolean(orikomiDoneIds[t.id]);
                                        return (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() => handleRunOrikomiForBrand(t.id)}
                                                className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer active:scale-95 ${
                                                    done
                                                        ? 'bg-emerald-600/90 border-emerald-300 text-white'
                                                        : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-1">
                                                    <span className="text-xs font-japanese font-black">{t.short}</span>
                                                    <span className="text-[10px] font-black">{done ? '✓' : `${SHIFT_BUSU_SHEET[t.id]} bộ`}</span>
                                                </div>
                                                <span className="text-[10px] opacity-85 block mt-0.5">
                                                    {done ? 'Đã lồng tờ rơi!' : 'Bấm chạy máy →'}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {(sheetError || (lockedWarn && !isOrikomiComplete)) && (
                                <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-1.5">
                                    <Lock className="w-4 h-4 shrink-0" />
                                    {sheetError || 'CHƯA MỞ KHÓA BỌC NILONG! Theo đúng quy trình Tiệm Báo Nhật, bạn bắt buộc phải lồng tờ quảng cáo (折り込み) cho toàn bộ 7 đầu báo trước khi bọc nilong!'}
                                </p>
                            )}

                            {/* Sequential Gate Button: Rain-Wrap ONLY on Rainy Days; Direct Finish on Clear Days! */}
                            <button
                                type="button"
                                onClick={handleTryJumpToRainStage}
                                className={`w-full py-3 rounded-2xl border-b-4 font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                                    isOrikomiComplete
                                        ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white shadow-md active:translate-y-0.5'
                                        : 'bg-slate-200 dark:bg-slate-800 border-slate-400 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                }`}
                            >
                                {isOrikomiComplete ? (
                                    isRainyDay ? (
                                        <>
                                            <CloudRain className="w-4 h-4" />
                                            <span>🌧️ Trời mưa! Mở khóa Máy Bọc Nilong (ビニール包装機)</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="w-4 h-4" />
                                            <span>☀️ Trời tạnh (Không cần bọc nilong) → Hoàn tất chuẩn bị báo!</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </>
                                    )
                                ) : (
                                    <>
                                        <Lock className="w-4 h-4" />
                                        <span>Hoàn tất lồng tờ rơi {orikomiDoneCount}/{JAPAN_NEWSPAPER_TYPES.length} đầu báo trước!</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {/* ==================== STAGE 3: MÁY BỌC NILONG MƯA (UNLOCKED AFTER ORIKOMI!) ==================== */}
                    {stage === 3 && (
                        <div className="space-y-3.5 animate-fade-in">
                            <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-400 dark:border-sky-700 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <CloudRain className="w-6 h-6 text-sky-500" />
                                        <div>
                                            <h4 className="text-sm font-black text-sky-900 dark:text-sky-100">
                                                Máy Bọc Nilong Chống Mưa (ビニール包装機)
                                            </h4>
                                            <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                                                ✓ Toàn bộ 7 đầu báo đã lồng xong tờ rơi! Giờ bọc túi nilong kín nước cho các hộ ngoài trời Osaka.
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-lg font-mono font-black text-sky-600 dark:text-sky-300">
                                        {rainWrapProgress}%
                                    </span>
                                </div>

                                <div className="w-full h-4 rounded-full bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
                                        style={{ width: `${rainWrapProgress}%` }}
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={handleWrapRainBatch}
                                    disabled={rainWrapProgress >= 100}
                                    className="w-full py-3.5 rounded-2xl bg-cyan-600 hover:bg-cyan-500 border-b-4 border-cyan-800 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                                >
                                    <span>💧 Bấm chạy Máy Bọc Nilong (+25% mỗi lượt)</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ==================== STAGE 4: COMPLETE & LOAD ONTO SUPER CUB ==================== */}
                    {stage === 4 && (
                        <div className="py-3 text-center space-y-3.5 animate-fade-in">
                            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <PackageCheck className="w-9 h-9" />
                            </div>
                            <div>
                                <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-black">
                                    {isRainyDay
                                        ? `02:55 AM • ĐỦ ${totalTarget} TỜ • ĐÃ LỒNG TỜ RƠI & 🌧️ BỌC NILONG MƯA!`
                                        : `02:50 AM • ĐỦ ${totalTarget} TỜ • ĐÃ LỒNG TỜ RƠI (☀️ TRỜI TẠNH KHÔNG CẦN NILONG)`}
                                </span>
                                <h4 className="text-lg font-black text-slate-900 dark:text-white mt-2">
                                    Hoàn tất Chuẩn bị Báo Tại Máy Lồng Báo ASA!
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                    Nhân vật sẽ tự bê chồng báo đi ra chiếc <b>Honda Super Cub</b>, chất lên giỏ xe rồi xuất phát ra Khu phố Osaka!
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleClaimDone}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Bike className="w-4 h-4" /> Bê báo ra chất lên xe Super Cub (+32 XP)
                            </button>
                        </div>
                    )}

                    {/* Shared 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ vựng máy lồng báo:</span>
                        {PREP_VOCAB.map((v) => {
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

export default AsahiPrepMiniGameModal;
