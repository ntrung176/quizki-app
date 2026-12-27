import React, { useState, useEffect } from 'react';
import {
    X, Volume2, Building2, ArrowUp, ArrowDown, KeyRound, Check, Plus,
    ShieldAlert, Newspaper, Footprints, Sparkles, AlertTriangle, CloudRain
} from 'lucide-react';
import { JAPAN_NEWSPAPER_TYPES, NEWSPAPER_BY_ID } from '../../data/japanLifeAsahiShiftData';
import { normalizeJaKey } from '../../services/japanLifeService';
import {
    playGameAiVoice,
    stopGameAiVoice,
    playMailboxDropSfx,
    playNewspaperRustleSfx,
    playClinicChime,
    playAcRemoteBeep,
} from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const MANSION_VOCAB = [
    { front: 'オートロック', hiragana: 'おーとろっく', back: 'Cửa khóa tự động nhập mã ở chung cư Mansion Nhật', pos: 'N', level: 'N3', example: 'オートロックを解除して入ります。', exampleMeaning: 'Tôi mở khóa tự động rồi bước vào trong.' },
    { front: '外階段', hiragana: 'そとかいだん', sinoVietnamese: 'NGOẠI GIAI ĐOẠN', back: 'Cầu thang bộ ngoài trời của chung cư 2–3 tầng', pos: 'N', level: 'N3', example: 'エレベーターがないので外階段で3階まで上ります。', exampleMeaning: 'Không có thang máy nên tôi leo thang bộ ngoài trời lên tầng 3.' },
    { front: 'ドアポスト', hiragana: 'どあぽすと', back: 'Khe nhét thư/báo gắn ngay trên cánh cửa từng căn hộ', pos: 'N', level: 'N3', example: 'マンションの各部屋のドアポストに新聞を入れます。', exampleMeaning: 'Tôi đút báo vào khe cửa của từng phòng trong chung cư.' },
];

/**
 * Interactive Japanese Mansion Delivery Gameplay Modal
 * Supports BOTH:
 *  - Elevator Mansion (グランドマンション天王寺 5F): Auto-Lock PIN entry -> Live Elevator Floor Panel -> Door Delivery
 *  - Walk-Up Stairs Mansion (コーポ桜 3F): Climb exterior steel stairs quietly floor-by-floor -> Door Delivery (rain wrap!)
 * Strictly zero purple/violet/indigo palette.
 */
const AsahiMansionModal = ({
    stop,
    paperStock = {},
    isRainyDay = false,
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onClose,
    onCompleteMansion,
}) => {
    const cfg = stop?.mansionConfig;
    const hasElevator = Boolean(cfg?.hasElevator);
    const needRainWrap = Boolean(isRainyDay && !hasElevator);
    const totalFloors = cfg?.totalFloors || 3;
    const rooms = cfg?.rooms || [];

    // Auto-Lock gate state (only for elevator mansion)
    const [unlocked, setUnlocked] = useState(!cfg?.autoLockPin);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    // Floor traversal state
    const [currentFloor, setCurrentFloor] = useState(1);
    const [movingToFloor, setMovingToFloor] = useState(null);
    const [stamina, setStamina] = useState(100);

    // Room delivery state (clean 1-tap toggle array up to 2 newspaper brands!)
    const [doneRooms, setDoneRooms] = useState({});
    const [selectedBrands, setSelectedBrands] = useState([]);
    const [rainWrapped, setRainWrapped] = useState(needRainWrap);
    const [roomFeedback, setRoomFeedback] = useState(null);
    const [savingFront, setSavingFront] = useState(null);

    const floorRooms = rooms.filter((r) => r.floor === currentFloor);
    const completedCount = rooms.filter((r) => Boolean(doneRooms[r.roomNo])).length;
    const allDone = completedCount >= rooms.length;

    useEffect(() => {
        if (stop?.voiceJa && soundEnabled) {
            playGameAiVoice(stop.voiceJa, 'male');
        }
        return () => { stopGameAiVoice(); };
    }, [stop?.id, stop?.voiceJa, soundEnabled]);

    if (!stop || !cfg) return null;

    const handlePinDigit = (d) => {
        if (pinInput.length >= 4) return;
        if (soundEnabled) playAcRemoteBeep();
        const next = pinInput + d;
        setPinInput(next);
        setPinError('');
        if (next.length === 4) {
            if (next === cfg.autoLockPin) {
                if (soundEnabled) playClinicChime();
                setTimeout(() => setUnlocked(true), 220);
            } else {
                if (soundEnabled) sfxFailThud();
                setPinError(`Sai mã! Xem lại 順路帳: mã Auto-Lock là ${cfg.autoLockPin}.`);
                setTimeout(() => setPinInput(''), 450);
            }
        }
    };

    const handleElevatorGoTo = (targetFloor) => {
        if (movingToFloor !== null || targetFloor === currentFloor) return;
        setMovingToFloor(targetFloor);
        setRoomFeedback(null);
        const stepMs = 240;
        let f = currentFloor;
        const dir = targetFloor > currentFloor ? 1 : -1;
        const timer = setInterval(() => {
            f += dir;
            setCurrentFloor(f);
            if (f === targetFloor) {
                clearInterval(timer);
                setMovingToFloor(null);
                if (soundEnabled) playClinicChime();
            }
        }, stepMs);
    };

    const handleStairsStep = (dir) => {
        const nextFloor = currentFloor + dir;
        if (nextFloor < 1 || nextFloor > totalFloors) return;
        if (soundEnabled) playNewspaperRustleSfx();
        setCurrentFloor(nextFloor);
        setRoomFeedback(null);
        if (dir > 0) setStamina((s) => Math.max(25, s - 14));
        else setStamina((s) => Math.min(100, s + 8));
    };

    const handleDeliverRoom = (room, isSkipTome) => {
        if (doneRooms[room.roomNo]) return;
        const errors = [];

        if (isSkipTome) {
            if (!room.isTome) {
                errors.push(`Phòng ${room.roomNo} KHÔNG phải nhà 止め! Xem kỹ loại báo trong 順路帳 nhé!`);
            }
        } else {
            if (room.isTome) {
                errors.push(`LỖI 誤配! Phòng ${room.roomNo} đang báo 「止め」 (vắng nhà) — phải bấm Bỏ qua!`);
            } else {
                const neededSet = [room.paperId, room.extraPaperId].filter(Boolean);
                const pickedSet = selectedBrands.filter(Boolean);
                const sameCount = neededSet.length === pickedSet.length;
                const allMatch = sameCount && neededSet.every((id) => pickedSet.includes(id));

                if (!allMatch) {
                    const needLabels = neededSet.map((id) => NEWSPAPER_BY_ID[id]?.nameJa || id).join(' ＋ ');
                    errors.push(
                        pickedSet.length === 0
                            ? `Hãy chọn loại báo trong túi trước! Phòng ${room.roomNo} đặt: ${needLabels}.`
                            : `Sai loại báo! Phòng ${room.roomNo} đặt đúng: ${needLabels}.`
                    );
                }
                if (needRainWrap && !rainWrapped) {
                    errors.push('🌧️ Trời đang mưa và hành lang ngoài trời Kōpo Sakura bị hắt nước — hãy bật 💧 Bọc mưa trước khi đút!');
                }
                if (!needRainWrap && rainWrapped) {
                    errors.push(
                        hasElevator
                            ? 'Mansion có sảnh kín trong nhà (屋内廊下) — hãy tắt bọc nilong để tiết kiệm túi!'
                            : '☀️ Hôm nay trời tạnh ráo không mưa — không cần bật bọc nilong đâu nhé!'
                    );
                }
            }
        }

        if (errors.length > 0) {
            if (soundEnabled) sfxFailThud();
            setRoomFeedback({ ok: false, roomNo: room.roomNo, messages: errors });
            return;
        }

        if (soundEnabled) {
            if (isSkipTome) sfxComboHit(3);
            else playMailboxDropSfx();
        }
        const nextDone = { ...doneRooms, [room.roomNo]: true };
        setDoneRooms(nextDone);
        setSelectedBrands([]);
        setRoomFeedback({
            ok: true,
            roomNo: room.roomNo,
            messages: [isSkipTome ? `✓ Đã xác nhận bỏ qua phòng ${room.roomNo} (止め)!` : `✓ Đã đút báo gọn êm vào khe cửa phòng ${room.roomNo}!`],
        });

        const doneCountNow = rooms.filter((r) => Boolean(nextDone[r.roomNo])).length;
        if (doneCountNow >= rooms.length && soundEnabled) {
            setTimeout(() => {
                sfxVictoryFanfare();
                if (stop.successJa) playGameAiVoice(stop.successJa, 'male');
            }, 300);
        }
    };

    const handleFinishMansion = () => {
        stopGameAiVoice();
        const usedByBrand = {};
        rooms.forEach((r) => {
            if (r.isTome) return;
            if (r.paperId) usedByBrand[r.paperId] = (usedByBrand[r.paperId] || 0) + 1;
            if (r.extraPaperId) usedByBrand[r.extraPaperId] = (usedByBrand[r.extraPaperId] || 0) + 1;
        });
        onCompleteMansion({ stop, usedByBrand });
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Mansion Phát Báo Osaka');
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 dark:border-sky-600 shadow-2xl overflow-hidden my-auto">
                {/* Header */}
                <div className={`px-4 py-3 text-white flex items-center justify-between gap-2 ${
                    hasElevator
                        ? 'bg-gradient-to-r from-sky-700 via-cyan-700 to-teal-700'
                        : 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600'
                }`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black leading-tight truncate">
                                {stop.houseName}
                            </h3>
                            <p className="text-[11px] text-white/90 font-bold truncate">
                                {hasElevator
                                    ? `🛗 Có Thang Máy (${totalFloors} tầng) • Đã giao ${completedCount}/${rooms.length} phòng`
                                    : `🪜 Không Thang Máy — Cầu thang sắt ngoài trời (${totalFloors} tầng) • ${completedCount}/${rooms.length} phòng`}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => playGameAiVoice(stop.voiceJa, 'male')}
                            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                            title="Nghe hướng dẫn"
                        >
                            <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => { stopGameAiVoice(); onClose(); }}
                            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5 max-h-[76dvh] overflow-y-auto">
                    {/* PHASE 1: AUTO-LOCK INTERCOM KEYPAD (ONLY FOR ELEVATOR MANSION) */}
                    {!unlocked ? (
                        <div className="p-4 rounded-2xl bg-slate-900 text-white border-2 border-sky-500/60 space-y-3 text-center">
                            <KeyRound className="w-8 h-8 text-amber-300 mx-auto" />
                            <div>
                                <h4 className="text-base font-black">Cổng Auto-Lock (オートロック)</h4>
                                <p className="text-xs text-slate-300 mt-0.5">
                                    Nhập mã PIN trong Sổ Thuận Lộ 順路帳 (<b className="text-amber-300 font-mono">{cfg.autoLockPin}</b>) để mở cửa kính vào thang máy!
                                </p>
                            </div>
                            <div className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-slate-950 border border-sky-500 font-mono text-xl font-black tracking-[0.4em] text-emerald-400">
                                {pinInput.padEnd(4, '•')}
                            </div>
                            {pinError && <p className="text-xs font-bold text-rose-400">{pinError}</p>}
                            <div className="grid grid-cols-5 gap-2 max-w-xs mx-auto pt-1">
                                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => handlePinDigit(d)}
                                        className="py-2.5 rounded-xl bg-slate-800 hover:bg-sky-600 border-b-3 border-slate-950 font-mono font-black text-sm cursor-pointer active:translate-y-0.5"
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : allDone ? (
                        /* ALL ROOMS COMPLETED SUMMARY */
                        <div className="py-4 text-center space-y-3.5 animate-fade-in">
                            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl">
                                🏢
                            </div>
                            <div>
                                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                                    Hoàn tất giao toàn bộ tòa {cfg.nameJa}!
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                    {stop.successVi}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleFinishMansion}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Sparkles className="w-4 h-4" /> Xuống sảnh lên xe Super Cub (Ghi nhận vào ca làm!)
                            </button>
                        </div>
                    ) : (
                        /* PHASE 2: LIVE BUILDING FLOOR NAVIGATION + DOOR SLOT DELIVERY */
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                            {/* Left Column: Elevator Panel OR Walk-Up Exterior Stairs */}
                            <div className="sm:col-span-5 p-3 rounded-2xl bg-slate-900 text-white border border-slate-700 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-black text-amber-300 uppercase">
                                        {hasElevator ? '🛗 Bảng Thang Máy' : '🪜 Cầu Thang Bộ (外階段)'}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-sky-600 font-mono text-xs font-black">
                                        {movingToFloor ? `${currentFloor}F → ${movingToFloor}F` : `Tầng ${currentFloor}F`}
                                    </span>
                                </div>

                                {/* Building Floor Cross-Section */}
                                <div className="space-y-1.5">
                                    {Array.from({ length: totalFloors }, (_, i) => totalFloors - i).map((fl) => {
                                        const flRooms = rooms.filter((r) => r.floor === fl);
                                        const hasPending = flRooms.some((r) => !doneRooms[r.roomNo]);
                                        const isHere = currentFloor === fl;
                                        return (
                                            <button
                                                key={fl}
                                                type="button"
                                                disabled={!hasElevator || movingToFloor !== null}
                                                onClick={() => hasElevator && handleElevatorGoTo(fl)}
                                                className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between text-xs font-black transition-all ${
                                                    isHere
                                                        ? 'bg-sky-500 border-sky-300 text-white shadow'
                                                        : hasElevator
                                                            ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200 cursor-pointer'
                                                            : 'bg-slate-800/70 border-slate-700/70 text-slate-400 cursor-default'
                                                }`}
                                            >
                                                <span>{fl}F {fl === 1 ? '(Sảnh 1F)' : ''}</span>
                                                <span className="text-[10px]">
                                                    {flRooms.length === 0
                                                        ? '—'
                                                        : hasPending
                                                            ? `📮 ${flRooms.map((r) => r.roomNo).join(', ')}`
                                                            : '✓ Xong'}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Walk-Up Stairs Climb Controls + Stamina Bar (only for non-elevator mansion!) */}
                                {!hasElevator && (
                                    <div className="space-y-2 pt-1 border-t border-slate-700">
                                        <div className="flex items-center justify-between text-[10px] font-black text-slate-300">
                                            <span className="inline-flex items-center gap-1"><Footprints className="w-3 h-3 text-emerald-400" /> Thể lực leo thang</span>
                                            <span>{stamina}%</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                                            <div className="h-full bg-emerald-400 transition-all" style={{ width: `${stamina}%` }} />
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            <button
                                                type="button"
                                                disabled={currentFloor >= totalFloors}
                                                onClick={() => handleStairsStep(1)}
                                                className="py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                                            >
                                                <ArrowUp className="w-3.5 h-3.5" /> Leo lên
                                            </button>
                                            <button
                                                type="button"
                                                disabled={currentFloor <= 1}
                                                onClick={() => handleStairsStep(-1)}
                                                className="py-2 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white font-black text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                                            >
                                                <ArrowDown className="w-3.5 h-3.5" /> Đi xuống
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Column: Active Floor Doors + Newspaper Bag Picker */}
                            <div className="sm:col-span-7 space-y-2.5">
                                {floorRooms.length === 0 ? (
                                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center space-y-1">
                                        <p className="text-xs font-black text-slate-700 dark:text-slate-200">
                                            Tầng {currentFloor}F không có phòng đặt báo trong 順路帳!
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {hasElevator
                                                ? 'Mẹo nhân viên Asahi: Bấm thang máy lên tầng cao nhất (5F) trước rồi giao ngược xuống 3F → 2F!'
                                                : 'Bấm nút 🪜 Leo lên bên trái để lên tầng 2F và 3F giao báo nhé!'}
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {/* Newspaper Shoulder Bag Picker (1-tap toggle 1 hoặc 2 đầu báo từ túi đeo vai 配達バッグ) */}
                                        <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                                            <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                                                🎒 Chạm chọn đầu báo trong túi đeo vai (chạm lại để bỏ chọn, tối đa 2 tờ):
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {JAPAN_NEWSPAPER_TYPES.map((t) => {
                                                    const isSelected = selectedBrands.includes(t.id);
                                                    const stockLeft = paperStock[t.id] ?? 0;
                                                    return (
                                                        <button
                                                            key={t.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setRoomFeedback(null);
                                                                setSelectedBrands((prev) => {
                                                                    if (prev.includes(t.id)) return prev.filter((id) => id !== t.id);
                                                                    if (prev.length >= 2) return [prev[1], t.id];
                                                                    return [...prev, t.id];
                                                                });
                                                                if (soundEnabled) playNewspaperRustleSfx();
                                                            }}
                                                            className={`px-2 py-1 rounded-lg border text-[11px] font-black cursor-pointer transition-all ${
                                                                isSelected
                                                                    ? `${t.badgeClass} ring-2 ring-amber-400`
                                                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                            }`}
                                                        >
                                                            <span className="font-japanese">{t.short}</span>
                                                            <span className="ml-1 text-[9px] opacity-80">({stockLeft})</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <div className="flex items-center justify-between gap-2 pt-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedBrands([])}
                                                    className="text-[10px] font-black text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                                                >
                                                    Đang cầm: {selectedBrands.length > 0 ? selectedBrands.map((id) => NEWSPAPER_BY_ID[id]?.short).join(' + ') : 'Chưa chọn'} {selectedBrands.length > 0 ? '(Bỏ chọn)' : ''}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setRainWrapped((v) => !v)}
                                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer inline-flex items-center gap-1 ${
                                                        rainWrapped
                                                            ? 'bg-cyan-600 text-white border-cyan-700'
                                                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                                    }`}
                                                >
                                                    <CloudRain className="w-3 h-3" /> {rainWrapped ? 'Bọc mưa: BẬT' : 'Bọc mưa: TẮT'}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Apartment Doors on This Floor */}
                                        {floorRooms.map((room) => {
                                            const isDone = Boolean(doneRooms[room.roomNo]);
                                            return (
                                                <div
                                                    key={room.roomNo}
                                                    className={`p-3 rounded-2xl border-2 space-y-2 ${
                                                        isDone
                                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                                                            : 'bg-white dark:bg-slate-800/90 border-amber-300 dark:border-slate-700'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-xs font-black text-slate-900 dark:text-white font-japanese">
                                                            🚪 {room.residentJa}
                                                        </span>
                                                        {isDone && (
                                                            <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-black">
                                                                ✓ Xong
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                        📋 順路帳: {room.noteVi}
                                                    </p>
                                                    {!isDone && (
                                                        <div className="flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeliverRoom(room, false)}
                                                                className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                                                            >
                                                                <Newspaper className="w-3.5 h-3.5" /> Đút khe cửa {room.roomNo}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeliverRoom(room, true)}
                                                                className="py-2 px-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-3 border-rose-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <ShieldAlert className="w-3.5 h-3.5" /> 止め
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </>
                                )}

                                {roomFeedback && (
                                    <div className={`p-2.5 rounded-xl border text-xs font-bold ${
                                        roomFeedback.ok
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-200'
                                            : 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-200'
                                    }`}>
                                        {roomFeedback.messages.map((m, i) => (
                                            <p key={i} className="flex items-start gap-1">
                                                {!roomFeedback.ok && <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                                                <span>{m}</span>
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ vựng Mansion:</span>
                        {MANSION_VOCAB.map((v) => {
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

export default AsahiMansionModal;
