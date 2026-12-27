import React, { useState, useEffect } from 'react';
import {
    X, Receipt, Coins, CheckCircle2, Check, Plus, Volume2, RotateCcw, Sparkles, AlertTriangle
} from 'lucide-react';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice, playCashRegisterSfx } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';
import FuriganaText from '../ui/FuriganaText';

const SHUKIN_HOUSEHOLDS = [
    {
        id: 'sh_yamada',
        resident: 'Cụ Yamada (山田様 • 1丁目)',
        plan: 'Báo sáng Asahi (朝刊 1 tháng)',
        feeYen: 4400,
        paidYen: 5000,
        changeYen: 600,
        greetingJa: 'あら、朝日新聞の学生さん！今月の新聞代ね、はい5,000円！お釣りはいくらだったかしら？',
        greetingVi: 'À, cháu sinh viên báo Asahi! Tiền báo tháng này ¥4,400, cụ đưa tờ ¥5,000 nhé — tiền thừa là bao nhiêu nhỉ?',
    },
    {
        id: 'sh_suzuki',
        resident: 'Chị Suzuki (鈴木様 • 1丁目)',
        plan: 'Báo sáng Asahi + Tờ rơi',
        feeYen: 4400,
        paidYen: 10000,
        changeYen: 5600,
        greetingJa: 'いつも雨の日も丁寧にありがとう！1万円札しかなくてごめんね、お釣りお願いできる？',
        greetingVi: 'Cảm ơn em trời mưa vẫn giao kỹ! Chị chỉ có tờ 1 man (¥10,000), em thối tiền thừa giúp chị nhé?',
    },
    {
        id: 'sh_mori',
        resident: 'Văn phòng bác Mori (森商事 • 2丁目)',
        plan: 'Báo Kinh tế Nikkei (日経 1 tháng)',
        feeYen: 4900,
        paidYen: 5000,
        changeYen: 100,
        greetingJa: '日経新聞の集金ご苦労様！はい5,000円。領収書も会社の宛名でよろしくね！',
        greetingVi: 'Vất vả đi thu tiền báo Nikkei rồi! Của chú hết ¥4,900, gửi cháu ¥5,000 và cho xin biên lai nhé!',
    },
    {
        id: 'sh_takahashi',
        resident: 'Tiệm hoa Takahashi (高橋花店 • 1丁目)',
        plan: '2 bộ báo Asahi + Sponichi',
        feeYen: 8800,
        paidYen: 10000,
        changeYen: 1200,
        greetingJa: '2部ぶんの8,800円ね！はい1万円。お釣りと領収書をお願いね、おおきに！',
        greetingVi: '2 bộ báo hết ¥8,800 nhé! Gửi cháu 1 man (¥10,000), cho cô xin tiền thừa và biên lai nha, cảm ơn (Ōkini)!',
    },
];

const SHUKIN_VOCAB = [
    { front: '集金', hiragana: 'しゅうきん', sinoVietnamese: 'TẬP KIM', back: 'Đi thu tiền (thu tiền báo hàng tháng tại nhà khách)', pos: 'N/Vs', level: 'N3', example: '月末に朝日新聞の集金に伺います。', exampleMeaning: 'Cuối tháng tôi đến nhà khách thu tiền báo Asahi.' },
    { front: '領収書', hiragana: 'りょうしゅうしょ', sinoVietnamese: 'LĨNH THU THƯ', back: 'Biên lai thu tiền / Hóa đơn xác nhận đã đóng', pos: 'N', level: 'N3', example: 'お釣りとお渡しする領収書を確認します。', exampleMeaning: 'Tôi kiểm tra tiền thừa và biên lai trao cho khách.' },
    { front: 'お釣り', hiragana: 'おつり', back: 'Tiền thừa / Tiền thối lại', pos: 'N', level: 'N5', example: '600円のお釣りでございます。', exampleMeaning: 'Xin gửi lại quý khách 600 Yên tiền thừa ạ.' },
    { front: 'ご愛読', hiragana: 'ごあいどく', sinoVietnamese: 'ÁI ĐỘC', back: 'Sự yêu mến đón đọc (kính ngữ dùng cho độc giả báo)', pos: 'N', level: 'N2', example: 'いつもご愛読ありがとうございます。', exampleMeaning: 'Cảm ơn quý khách luôn đón đọc báo của chúng tôi.' },
];

const DENOMS = [
    { val: 5000, label: '¥5,000', cls: 'bg-sky-600 hover:bg-sky-500 border-sky-800 text-white' },
    { val: 1000, label: '¥1,000', cls: 'bg-teal-600 hover:bg-teal-500 border-teal-800 text-white' },
    { val: 500, label: '¥500', cls: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-slate-950' },
    { val: 100, label: '¥100', cls: 'bg-slate-200 hover:bg-slate-100 border-slate-400 text-slate-900' },
];

/**
 * Interactive Monthly Newspaper Fee Collection Mini-Game (集金 — Shūkin)
 * Visit 4 Osaka households, calculate exact Japanese Yen change (お釣り), and hand over stamped 領収書!
 * Pays real Collection Commission Wage (+¥1,600) into the player's wallet!
 * Strictly zero purple/violet/indigo palette.
 */
const AsahiShukinModal = ({
    soundEnabled = true,
    existingFrontSet = new Set(),
    onCompleteShukin,
    onSaveSingleVocab,
    onClose,
}) => {
    const [idx, setIdx] = useState(0);
    const [givenChange, setGivenChange] = useState(0);
    const [feedback, setFeedback] = useState(null); // { ok, msg }
    const [doneAll, setDoneAll] = useState(false);

    const house = SHUKIN_HOUSEHOLDS[idx] || null;

    useEffect(() => {
        if (house?.greetingJa && soundEnabled && !doneAll) {
            playGameAiVoice(house.greetingJa, idx % 2 === 0 ? 'female' : 'male');
        }
        return () => { stopGameAiVoice(); };
    }, [idx, house?.greetingJa, soundEnabled, doneAll]);

    const handleConfirmChange = () => {
        if (!house || feedback?.ok) return;
        if (givenChange !== house.changeYen) {
            if (soundEnabled) sfxFailThud();
            setFeedback({
                ok: false,
                msg: `Chưa khớp tiền thừa! Khách đưa ¥${house.paidYen.toLocaleString()} − Tiền báo ¥${house.feeYen.toLocaleString()} = cần thối đúng ¥${house.changeYen.toLocaleString()} (bạn đang chọn ¥${givenChange.toLocaleString()}).`,
            });
            return;
        }
        if (soundEnabled) {
            playCashRegisterSfx();
            sfxComboHit(idx + 2);
            playGameAiVoice(`${house.changeYen}円のお釣りと領収書でございます！いつもご愛読ありがとうございます！`, 'male');
        }
        setFeedback({
            ok: true,
            msg: `✓ Chính xác! Đã thối ¥${house.changeYen.toLocaleString()} & trao biên lai 領収書 bằng hai tay cho ${house.resident}!`,
        });

        setTimeout(() => {
            if (idx + 1 < SHUKIN_HOUSEHOLDS.length) {
                setIdx((i) => i + 1);
                setGivenChange(0);
                setFeedback(null);
            } else {
                setDoneAll(true);
                if (soundEnabled) sfxVictoryFanfare();
            }
        }, 900);
    };

    const handleClaimCommission = () => {
        stopGameAiVoice();
        onCompleteShukin?.({ commissionYen: 1600, households: SHUKIN_HOUSEHOLDS.length });
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 shadow-2xl overflow-hidden my-auto">
                <div className="bg-gradient-to-r from-sky-700 via-teal-600 to-emerald-600 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <Receipt className="w-5 h-5 text-amber-300 shrink-0" />
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Đi Thu Tiền Báo Cuối Tháng (集金・お釣り計算)
                            </h3>
                            <p className="text-[11px] text-sky-100 font-bold">
                                Hộ {Math.min(idx + 1, SHUKIN_HOUSEHOLDS.length)}/{SHUKIN_HOUSEHOLDS.length} • Thối đúng tiền thừa & giao biên lai 領収書
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={() => { stopGameAiVoice(); onClose(); }} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5 max-h-[78dvh] overflow-y-auto">
                    {!doneAll && house ? (
                        <>
                            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-black text-sky-700 dark:text-sky-300">{house.resident}</span>
                                    <button
                                        type="button"
                                        onClick={() => playGameAiVoice(house.greetingJa, idx % 2 === 0 ? 'female' : 'male')}
                                        className="p-1.5 rounded-lg bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 cursor-pointer"
                                    >
                                        <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                                <p className="text-xs font-japanese font-bold text-slate-900 dark:text-white leading-loose">
                                    <FuriganaText text={house.greetingJa} compact />
                                </p>
                                <p className="text-[11px] text-slate-600 dark:text-slate-300">{house.greetingVi}</p>
                            </div>

                            {/* Receipt Calculation Display */}
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                    <p className="text-[10px] font-black text-slate-400 uppercase">Tiền báo</p>
                                    <p className="font-mono text-sm font-black text-slate-900 dark:text-white">¥{house.feeYen.toLocaleString()}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-800">
                                    <p className="text-[10px] font-black text-sky-500 uppercase">Khách đưa</p>
                                    <p className="font-mono text-sm font-black text-sky-700 dark:text-sky-300">¥{house.paidYen.toLocaleString()}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400">
                                    <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-300 uppercase">Đang thối</p>
                                    <p className="font-mono text-sm font-black text-emerald-700 dark:text-emerald-200">¥{givenChange.toLocaleString()}</p>
                                </div>
                            </div>

                            {/* Authentic Yen Bill & Coin Buttons */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-black text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                                        <Coins className="w-3.5 h-3.5 text-amber-500" /> Bấm chọn tờ tiền / đồng xu thối lại (お釣り):
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => { setGivenChange(0); setFeedback(null); }}
                                        className="text-[10px] font-black text-rose-500 inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                        <RotateCcw className="w-3 h-3" /> Xóa chọn lại
                                    </button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {DENOMS.map((d) => (
                                        <button
                                            key={d.val}
                                            type="button"
                                            onClick={() => { setGivenChange((c) => c + d.val); setFeedback(null); }}
                                            className={`py-2.5 rounded-xl border-b-4 active:translate-y-0.5 font-mono text-xs font-black cursor-pointer ${d.cls}`}
                                        >
                                            +{d.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {feedback && (
                                <div className={`p-2.5 rounded-xl border text-xs font-bold flex items-start gap-1.5 animate-fade-in ${
                                    feedback.ok
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-200'
                                        : 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-200'
                                }`}>
                                    {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                                    <span>{feedback.msg}</span>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={handleConfirmChange}
                                disabled={feedback?.ok}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm cursor-pointer shadow-md"
                            >
                                🧾 Trao tiền thừa ¥{givenChange.toLocaleString()} & Biên lai 領収書
                            </button>
                        </>
                    ) : (
                        <div className="py-4 text-center space-y-3.5 animate-fade-in">
                            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-400 text-emerald-500 flex items-center justify-center text-3xl">
                                💴
                            </div>
                            <div>
                                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                                    Hoàn tất ca Thu tiền báo 集金 4/4 hộ!
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                    Sở trưởng Saito cực kỳ hài lòng! Bạn nhận phụ cấp thu tiền báo <b>+¥1,600</b>, <b>+★3</b>, <b>+30 XP</b> và <b>+10 Uy tín</b>!
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleClaimCommission}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <Sparkles className="w-4 h-4" /> Nhận phụ cấp 集金 (+¥1,600 vào ví)
                            </button>
                        </div>
                    )}

                    {/* 1-Tap QuizKi SRS Vocab Chips */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] font-black uppercase text-slate-400">📚 Từ vựng Thu tiền báo (Bấm lưu vào SRS QuizKi):</p>
                        <div className="flex flex-wrap gap-1.5">
                            {SHUKIN_VOCAB.map((v) => {
                                const saved = existingFrontSet.has(normalizeJaKey(v.front));
                                return (
                                    <button
                                        key={v.front}
                                        type="button"
                                        onClick={() => {
                                            if (soundEnabled) playGameAiVoice(v.front, 'male');
                                            if (!saved) onSaveSingleVocab?.(v, 'Thu Tiền Báo ASAHI');
                                        }}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border cursor-pointer ${
                                            saved
                                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                                : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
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
        </div>
    );
};

export default AsahiShukinModal;
