import React, { useState, useEffect } from 'react';
import {
    X, Volume2, Check, Plus, CloudRain, Sun, Bike, Sparkles,
    AlertTriangle, ChevronRight, Newspaper, PackageCheck, ShieldAlert
} from 'lucide-react';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice, playNewspaperRustleSfx } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const PREP_ORDERS = [
    {
        id: 'order_yamada',
        houseName: 'Nhà cụ Yamada (山田様 1-2-1)',
        isRainy: true,
        weatherLabel: 'Mưa to 02:30 sáng (大雨)',
        junroNoteJa: '朝刊 1部 ＋ 折り込みチラシあり',
        junroNoteVi: '1 tờ Báo sáng Asahi + Kẹp tờ rơi siêu thị AEON (Trời đang mưa to!)',
        voiceJa: '雨の日だから、新聞が濡れないように必ずビニール袋に入れてね！',
        voiceGender: 'male',
        expected: { paper: 'chokan', flyers: true, rainWrap: true },
        successJa: '完璧！雨袋も折り込みもバッチリだ！',
        successVi: 'Chuẩn không cần chỉnh! Đã lồng tờ rơi đẹp & bọc túi nilong kín nước!',
        vocab: [
            { front: '折り込み', hiragana: 'おりこみ', sinoVietnamese: 'CHIẾT NHẬP', back: 'Lồng tờ quảng cáo vào trong tờ báo', pos: 'N', level: 'N3', example: '毎朝2時にチラシの折り込み作業をします。', exampleMeaning: 'Mỗi 2 giờ sáng tôi làm công việc lồng tờ rơi vào báo.' },
            { front: 'ビニール袋', hiragana: 'びにーるぶくろ', back: 'Túi ni-lông bọc báo chống mưa', pos: 'N', level: 'N4', example: '雨の日は新聞をビニール袋に入れます。', exampleMeaning: 'Ngày mưa phải bọc tờ báo trong túi ni-lông.' },
        ],
    },
    {
        id: 'order_sakura201',
        houseName: 'Sakura Haitsu P.201 (さくらハイツ201)',
        isRainy: true,
        weatherLabel: 'Mưa to 02:30 sáng (大雨)',
        junroNoteJa: '【止め】旅行のため今週はお休み',
        junroNoteVi: '⛔ BÁO TẠM DỪNG (止め) — Chủ nhà đang đi du lịch hết tuần này!',
        voiceJa: '201号室は旅行で「止め」だよ！誤配しないようにスキップしよう！',
        voiceGender: 'male',
        expected: { paper: 'tome', flyers: false, rainWrap: false },
        successJa: 'ナイス判断！止めのお宅に誤配するとクレームになるからね！',
        successVi: 'Xử lý chuẩn xác! Nhà báo 止め tuyệt đối không giao để tránh lộ nhà vắng chủ!',
        vocab: [
            { front: '止め', hiragana: 'とめ', sinoVietnamese: 'CHỈ', back: 'Tạm dừng giao báo (khi khách đi vắng/du lịch)', pos: 'N', level: 'N3', example: '旅行中の家は「止め」になっています。', exampleMeaning: 'Nhà đang đi du lịch được đánh dấu tạm dừng giao báo.' },
            { front: '誤配', hiragana: 'ごはい', sinoVietnamese: 'NGỘ PHỐI', back: 'Giao nhầm báo / Giao sai nhà', pos: 'N/Vs', level: 'N2', example: '誤配を防ぐために順路帳をよく見ます。', exampleMeaning: 'Tôi xem kỹ sổ lộ trình để tránh giao nhầm báo.' },
        ],
    },
    {
        id: 'order_tanaka',
        houseName: 'Nhà cô Tanaka (田中様 1-2-5)',
        isRainy: false,
        weatherLabel: 'Trời quang ráo (晴れ)',
        junroNoteJa: '朝刊 ＋ 小学生新聞 ＋ チラシあり',
        junroNoteVi: '1 Báo sáng Asahi + 1 Báo Thiếu Nhi (小学生新聞) + Lồng tờ rơi. Trời tạnh ráo!',
        voiceJa: '田中さんのお宅は朝刊と小学生新聞の2部だよ！晴れているから袋はいらないよ。',
        voiceGender: 'male',
        expected: { paper: 'chokan_kids', flyers: true, rainWrap: false },
        successJa: '素晴らしい！子ども新聞も忘れずに入れたね！',
        successVi: 'Tuyệt vời! Đã ghép đủ Báo sáng + Báo thiếu nhi, lồng tờ rơi và không lãng phí túi nilong!',
        vocab: [
            { front: '朝刊', hiragana: 'ちょうかん', sinoVietnamese: 'TRIÊU SAN', back: 'Báo sáng (phát lúc 2h–5h sáng tại Nhật)', pos: 'N', level: 'N3', example: '朝刊は午前5時までに配り終わります。', exampleMeaning: 'Báo sáng phải phát xong trước 5 giờ sáng.' },
            { front: 'チラシ', hiragana: 'ちらし', back: 'Tờ rơi quảng cáo (siêu thị, bất động sản)', pos: 'N', level: 'N4', example: 'スーパーの特売チラシを新聞に挟みます。', exampleMeaning: 'Tôi kẹp tờ rơi giảm giá siêu thị vào trong báo.' },
        ],
    },
    {
        id: 'order_suzuki',
        houseName: 'Nhà Suzuki (鈴木様 1-3-2)',
        isRainy: true,
        weatherLabel: 'Mưa rào bất chợt (にわか雨)',
        junroNoteJa: '朝刊 1部・【チラシ不要】',
        junroNoteVi: '1 Báo sáng Asahi — 🚫 KHÁCH KHÔNG LẤY TỜ RƠI (チラシ不要) — Trời đang mưa!',
        voiceJa: '鈴木様はチラシ不要だけど、雨が降ってきたから雨袋は絶対に忘れないでね！',
        voiceGender: 'male',
        expected: { paper: 'chokan', flyers: false, rainWrap: true },
        successJa: 'プロ並みだね！これでバイクに積んで配達へ出発しよう！',
        successVi: 'Chuyên nghiệp như senpai thực thụ! Chất đủ báo lên xe Super Cub đi phát thôi!',
        vocab: [
            { front: '順路帳', hiragana: 'じゅんろちょう', sinoVietnamese: 'THUẬN LỘ TRƯỚNG', back: 'Sổ thứ tự lộ trình phát báo từng nhà', pos: 'N', level: 'N2', example: '新人は順路帳を見ながら配達します。', exampleMeaning: 'Nhân viên mới vừa xem sổ lộ trình vừa đi phát báo.' },
            { front: '配達', hiragana: 'はいたつ', sinoVietnamese: 'PHỐI ĐẠT', back: 'Giao hàng / Phát báo', pos: 'N/Vs', level: 'N4', example: 'スーパーカブで新聞を配達します。', exampleMeaning: 'Tôi đi phát báo bằng xe Honda Super Cub.' },
        ],
    },
];

/**
 * Interactive Asahi Shimbun 02:15 AM Prep Mini-Game Modal
 * Teaches authentic Japanese newspaper scholarship student workflow:
 * reading Junro-cho (順路帳), inserting Orikomi flyers (折り込み),
 * rain plastic sleeve wrapping (ビニール袋), skipping Tome (止め) houses, & syncing vocab to QuizKi SRS!
 */
const AsahiPrepMiniGameModal = ({
    hotspot,
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onClose,
    onComplete,
}) => {
    const [roundIdx, setRoundIdx] = useState(0);
    const [paper, setPaper] = useState('chokan'); // 'chokan' | 'chokan_kids' | 'tome'
    const [flyers, setFlyers] = useState(false);
    const [rainWrap, setRainWrap] = useState(false);
    const [feedback, setFeedback] = useState(null); // { ok, mistakes: [] }
    const [perfectCount, setPerfectCount] = useState(0);
    const [finished, setFinished] = useState(false);
    const [savingFront, setSavingFront] = useState(null);

    const order = PREP_ORDERS[roundIdx];

    useEffect(() => {
        if (!finished && order?.voiceJa && soundEnabled) {
            playGameAiVoice(order.voiceJa, order.voiceGender || 'male');
        }
        return () => { stopGameAiVoice(); };
    }, [roundIdx, finished, order?.voiceJa, order?.voiceGender, soundEnabled]);

    const handleSelectPaper = (nextPaper) => {
        if (feedback) return;
        setPaper(nextPaper);
        if (soundEnabled) playNewspaperRustleSfx();
        if (nextPaper === 'tome') {
            setFlyers(false);
            setRainWrap(false);
        }
    };

    const handleToggleFlyers = () => {
        if (feedback || paper === 'tome') return;
        setFlyers((v) => !v);
        if (soundEnabled) playNewspaperRustleSfx();
    };

    const handleToggleRainWrap = () => {
        if (feedback || paper === 'tome') return;
        setRainWrap((v) => !v);
        if (soundEnabled) playNewspaperRustleSfx();
    };

    const handleCheckOrder = () => {
        if (feedback || !order) return;
        const exp = order.expected;
        const mistakes = [];

        if (paper !== exp.paper) {
            if (exp.paper === 'tome') {
                mistakes.push('Nhà này đang báo 「止め」(tạm ngưng vì đi du lịch) — phải bấm Bỏ qua để tránh giao nhầm!');
            } else if (exp.paper === 'chokan_kids') {
                mistakes.push('Nhà cô Tanaka đặt cả 「朝刊 ＋ 小学生新聞」(Báo sáng + Báo thiếu nhi) nhé!');
            } else {
                mistakes.push('Nhà này đặt 1 tờ 「朝日新聞 朝刊」 tiêu chuẩn!');
            }
        }
        if (exp.paper !== 'tome') {
            if (flyers !== exp.flyers) {
                mistakes.push(
                    exp.flyers
                        ? 'Bạn quên lồng tờ quảng cáo 「折り込みチラシ」 vào trong báo rồi!'
                        : 'Khách ghi rõ 「チラシ不要」(Không nhận tờ rơi) — đừng kẹp quảng cáo nhé!'
                );
            }
            if (rainWrap !== exp.rainWrap) {
                mistakes.push(
                    exp.rainWrap
                        ? 'Trời đang MƯA! Phải bọc túi nilong 「ビニール袋」 nếu không báo ướt sẽ bị khách khiếu nại!'
                        : 'Trời đang NẮNG ráo, không cần bọc túi nilong để tiết kiệm & dễ mở cho khách!'
                );
            }
        }

        const isOk = mistakes.length === 0;
        if (isOk) {
            setPerfectCount((c) => c + 1);
            if (soundEnabled) sfxComboHit(roundIdx + 2);
            if (soundEnabled) setTimeout(() => playGameAiVoice(order.successJa, 'male'), 240);
        } else {
            if (soundEnabled) sfxFailThud();
        }
        setFeedback({ ok: isOk, mistakes });
    };

    const handleNext = () => {
        if (roundIdx + 1 < PREP_ORDERS.length) {
            setRoundIdx((i) => i + 1);
            setPaper('chokan');
            setFlyers(false);
            setRainWrap(false);
            setFeedback(null);
        } else {
            if (soundEnabled) sfxVictoryFanfare();
            setFinished(true);
        }
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Tiệm Báo ASAHI');
        } finally {
            setSavingFront(null);
        }
    };

    const handleClaimDone = () => {
        stopGameAiVoice();
        const earnedYen = 650 + perfectCount * 100;
        if (soundEnabled) sfxGoldClink();
        onComplete({
            hotspot,
            earnedYen,
            earnedXp: 26,
            stars: perfectCount >= 3 ? 3 : 2,
        });
    };

    return (
        <div className="fixed inset-0 z-[105] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500/80 dark:border-sky-600 shadow-2xl overflow-hidden my-auto">
                {/* Top Asahi ASA Header */}
                <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-cyan-600 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white text-sky-800 font-black text-xs flex items-center justify-center shadow-sm shrink-0">
                            ASA
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black leading-tight truncate">
                                Ca Chuẩn Bị Báo 02:15 Sáng (折り込み・雨袋作業)
                            </h3>
                            <p className="text-[11px] text-sky-100 font-bold">
                                {!finished ? `Đơn ${roundIdx + 1}/${PREP_ORDERS.length} • Sổ lộ trình 順路帳` : 'Hoàn tất chất báo lên xe Super Cub!'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                        title="Đóng bàn chuẩn bị báo"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {!finished ? (
                    <div className="p-4 sm:p-5 space-y-3.5">
                        {/* Weather + Junro Order Card */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 ${
                                order.isRainy
                                    ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-700 text-sky-900 dark:text-sky-100'
                                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-100'
                            }`}>
                                {order.isRainy ? <CloudRain className="w-7 h-7 text-sky-500 shrink-0" /> : <Sun className="w-7 h-7 text-amber-500 shrink-0" />}
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase opacity-75">Thời tiết bên ngoài</p>
                                    <p className="text-xs font-black leading-snug">{order.weatherLabel}</p>
                                </div>
                            </div>

                            <div className="sm:col-span-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-slate-900 dark:text-white">
                                        📋 {order.houseName}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => playGameAiVoice(order.voiceJa, 'male')}
                                        className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-900/60 hover:bg-sky-200 text-sky-700 dark:text-sky-300 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                                    >
                                        <Volume2 className="w-3 h-3" /> Senpai dặn
                                    </button>
                                </div>
                                <p className="text-sm font-japanese font-black text-rose-600 dark:text-rose-400">
                                    {order.junroNoteJa}
                                </p>
                                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {order.junroNoteVi}
                                </p>
                            </div>
                        </div>

                        {/* Live Visual Workbench Preview */}
                        <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border-2 border-dashed border-amber-300 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className={`relative w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center transition-all shadow-sm ${
                                    paper === 'tome'
                                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-600'
                                        : rainWrap
                                            ? 'bg-sky-100/90 dark:bg-sky-900/60 border-sky-400 ring-4 ring-sky-300/50 text-sky-900 dark:text-sky-100'
                                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-white'
                                }`}>
                                    {paper === 'tome' ? (
                                        <>
                                            <ShieldAlert className="w-7 h-7" />
                                            <span className="text-[10px] font-black mt-0.5">止め SKIP</span>
                                        </>
                                    ) : (
                                        <>
                                            <Newspaper className="w-7 h-7" />
                                            <span className="text-[9px] font-japanese font-black mt-0.5">
                                                {paper === 'chokan_kids' ? '朝刊＋小学生' : '朝日新聞'}
                                            </span>
                                            {flyers && (
                                                <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-black shadow">
                                                    +チラシ
                                                </span>
                                            )}
                                            {rainWrap && (
                                                <span className="absolute -bottom-2 px-1.5 py-0.5 rounded-full bg-sky-500 text-white text-[9px] font-black shadow">
                                                    💧 Bọc mưa
                                                </span>
                                            )}
                                        </>
                                    )}
                                </div>
                                <div className="space-y-0.5">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                        Trên bàn chuẩn bị báo của bạn:
                                    </p>
                                    <p className="text-xs font-black text-slate-800 dark:text-white">
                                        {paper === 'tome'
                                            ? '⛔ Không lấy báo (Đánh dấu bỏ qua nhà đang 止め)'
                                            : `${paper === 'chokan_kids' ? '📰 Báo sáng + 🎒 Báo Thiếu Nhi' : '📰 1 tờ Báo sáng Asahi'}${flyers ? ' • 🏷️ Đã lồng tờ rơi' : ' • Không tờ rơi'}${rainWrap ? ' • 💧 Đã bọc túi nilong' : ' • Không bọc nilong'}`}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Interactive 3-Step Controls */}
                        <div className="space-y-2.5">
                            <div>
                                <p className="text-[11px] font-black text-slate-500 dark:text-slate-400 mb-1.5">
                                    1. Chọn báo theo Sổ 順路帳:
                                </p>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { id: 'chokan', label: '📰 朝刊 (Báo sáng)', sub: '朝日新聞' },
                                        { id: 'chokan_kids', label: '📰+🎒 Báo sáng & Thiếu nhi', sub: '朝刊＋小学生' },
                                        { id: 'tome', label: '⛔ 止め (Bỏ qua)', sub: 'Khách đi vắng' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            disabled={Boolean(feedback)}
                                            onClick={() => handleSelectPaper(opt.id)}
                                            className={`p-2.5 rounded-xl border-2 border-b-4 text-left transition-all cursor-pointer active:translate-y-0.5 ${
                                                paper === opt.id
                                                    ? opt.id === 'tome'
                                                        ? 'bg-rose-500 border-rose-700 text-white'
                                                        : 'bg-sky-500 border-sky-700 text-white'
                                                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-sky-400'
                                            }`}
                                        >
                                            <span className="text-xs font-black block leading-tight">{opt.label}</span>
                                            <span className={`text-[10px] font-japanese font-bold block mt-0.5 ${paper === opt.id ? 'text-white/85' : 'text-slate-400'}`}>
                                                {opt.sub}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    disabled={Boolean(feedback) || paper === 'tome'}
                                    onClick={handleToggleFlyers}
                                    className={`p-3 rounded-xl border-2 border-b-4 flex items-center justify-between gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-0.5 ${
                                        flyers
                                            ? 'bg-orange-500 border-orange-700 text-white'
                                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-orange-400'
                                    }`}
                                >
                                    <div className="text-left">
                                        <span className="text-xs font-black block">2. 🏷️ Lồng tờ quảng cáo (折り込み)</span>
                                        <span className={`text-[10px] font-semibold ${flyers ? 'text-orange-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                            {flyers ? 'Đã kẹp tập tờ rơi AEON vào giữa báo' : 'Bấm để kẹp tờ rơi quảng cáo'}
                                        </span>
                                    </div>
                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${flyers ? 'bg-white text-orange-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                                        {flyers ? '✓' : '+'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    disabled={Boolean(feedback) || paper === 'tome'}
                                    onClick={handleToggleRainWrap}
                                    className={`p-3 rounded-xl border-2 border-b-4 flex items-center justify-between gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-0.5 ${
                                        rainWrap
                                            ? 'bg-cyan-600 border-cyan-800 text-white'
                                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-cyan-400'
                                    }`}
                                >
                                    <div className="text-left">
                                        <span className="text-xs font-black block">3. 💧 Bọc túi nilong mưa (ビニール袋)</span>
                                        <span className={`text-[10px] font-semibold ${rainWrap ? 'text-cyan-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                            {rainWrap ? 'Đã luồn túi nilong chống thấm 100%' : 'Bấm để bọc nilong khi trời mưa'}
                                        </span>
                                    </div>
                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${rainWrap ? 'bg-white text-cyan-700' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                                        {rainWrap ? '✓' : '+'}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* 1-Tap Vocab Chips synced to QuizKi SRS */}
                        {order.vocab?.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="text-[10px] font-black text-slate-400 uppercase">Từ vựng phát báo:</span>
                                {order.vocab.map((v) => {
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
                        )}

                        {/* Submit OR Feedback */}
                        {!feedback ? (
                            <button
                                type="button"
                                onClick={handleCheckOrder}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Bike className="w-4 h-4" /> Xác nhận & Xếp lên xe Super Cub
                            </button>
                        ) : (
                            <div className="space-y-2.5 animate-fade-in">
                                <div className={`p-3 rounded-2xl border-2 ${
                                    feedback.ok
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                                        : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700'
                                }`}>
                                    {feedback.ok ? (
                                        <>
                                            <p className="text-xs sm:text-sm font-japanese font-black text-emerald-800 dark:text-emerald-200">
                                                ✨ {order.successJa}
                                            </p>
                                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                                                {order.successVi}
                                            </p>
                                        </>
                                    ) : (
                                        <div className="space-y-1">
                                            <p className="text-xs font-black text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                                                <AlertTriangle className="w-4 h-4 shrink-0" /> Senpai nhắc nhỏ:
                                            </p>
                                            {feedback.mistakes.map((m, idx) => (
                                                <p key={idx} className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                                                    • {m}
                                                </p>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="w-full py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-800 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <span>{roundIdx + 1 < PREP_ORDERS.length ? 'Đơn tiếp theo' : 'Hoàn tất ca chuẩn bị'}</span>
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    /* Summary Screen */
                    <div className="p-6 text-center space-y-4">
                        <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <PackageCheck className="w-9 h-9" />
                        </div>
                        <div>
                            <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-black">
                                02:55 AM • SẴN SÀNG XUẤT PHÁT!
                            </span>
                            <h4 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                                Hoàn thành Chuẩn bị Báo ASAHI ({perfectCount}/{PREP_ORDERS.length} chuẩn xác!)
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                                Giỏ xe Honda Super Cub đã đầy ắp báo bọc nilong kín nước & tờ rơi gọn gàng. Giờ hãy leo lên xe Super Cub góc phải tiệm để ra Khu phố phát báo trời mưa nhé!
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-800 dark:text-white">
                            <span className="text-amber-600 dark:text-amber-400">+¥{(650 + perfectCount * 100).toLocaleString()}</span>
                            <span>•</span>
                            <span className="text-emerald-600 dark:text-emerald-400">+★{perfectCount >= 3 ? 3 : 2}</span>
                            <span>•</span>
                            <span className="text-sky-600 dark:text-sky-400">+26 XP</span>
                        </div>
                        <button
                            type="button"
                            onClick={handleClaimDone}
                            className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                        >
                            <Sparkles className="w-4 h-4" /> Nhận lương ca chuẩn bị & Tiếp tục
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AsahiPrepMiniGameModal;
