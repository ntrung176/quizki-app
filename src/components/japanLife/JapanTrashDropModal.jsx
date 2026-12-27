import React, { useState, useMemo } from 'react';
import { X, Trash2, CheckCircle2, Check, Plus, Calendar } from 'lucide-react';
import {
    GARBAGE_BAG_TYPES,
    getTodayGarbageRule,
    TRASH_STATION_VOCAB,
} from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, playNewspaperRustleSfx } from '../../services/japanLifeAudioEngine';
import { sfxVictoryFanfare, sfxFailThud } from '../vocabGames/gameAudioEngine';
import FuriganaText from '../ui/FuriganaText';

/**
 * Interactive Osaka Garbage Collection Station Modal (ゴミ集積所 — 防鳥ネット)
 * Player checks today's Japanese weekday (月〜日), selects the matching sorted bag,
 * and drops it neatly under the green anti-crow net!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanTrashDropModal = ({
    day = 1,
    trashDoneToday = false,
    soundEnabled = true,
    existingFrontSet = new Set(),
    onCompleteTrashDrop,
    onSaveSingleVocab,
    onClose,
}) => {
    const rule = useMemo(() => getTodayGarbageRule(day), [day]);
    const [feedback, setFeedback] = useState(null); // { ok: boolean, messageJa, messageVi }

    const handleDropBag = (bag) => {
        if (trashDoneToday || feedback?.ok) return;
        if (bag.id === rule.requiredBagId) {
            if (soundEnabled) {
                playNewspaperRustleSfx();
                setTimeout(() => sfxVictoryFanfare(), 160);
                playGameAiVoice(`完璧！今日は${rule.weekdayJa}曜日だから、${bag.ja.split('（')[0]}の日だね！防鳥ネットもきちんと掛けたよ！`, 'female');
            }
            setFeedback({
                ok: true,
                messageJa: `完璧(かんぺき)！防鳥(ぼうちょう)ネットをしっかり掛(か)けてゴミ出(だ)し完了(かんりょう)！`,
                messageVi: `Hoàn hảo! Bạn đã bỏ đúng "${bag.label}" theo lịch ${rule.weekdayVi} Osaka & kéo kín lưới xanh chống quạ! (+★2 & +18 XP)`,
            });
            onCompleteTrashDrop?.(bag);
        } else {
            if (soundEnabled) {
                sfxFailThud();
                playGameAiVoice(`あっ、それは${bag.daysLabel}だよ！今日は${rule.weekdayJa}曜日だから表をよく見てね！`, 'female');
            }
            setFeedback({
                ok: false,
                messageJa: `おっと！それは違(ちが)う曜日(ようび)のゴミだよ！今日(きょう)は「${rule.weekdayJa}曜日」だから看板(かんばん)を見(み)てね！`,
                messageVi: `Khoan đã! Túi "${bag.label}" thu vào ${bag.daysLabel}. Hôm nay là ${rule.weekdayVi} (${rule.weekdayJa}曜日) — xem lại bảng lịch TP. Osaka phía trên nhé!`,
            });
        }
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]">
                {/* Header */}
                <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-cyan-600 px-5 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
                    <div>
                        <h3 className="text-base font-black flex items-center gap-2">
                            <Trash2 className="w-5 h-5 text-amber-300" />
                            <span>Khu Tập Kết Đổ Rác (ゴミ集積所)</span>
                        </h3>
                        <p className="text-[11px] text-emerald-100 font-semibold flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Hôm nay: Ngày {day} • {rule.weekdayVi} ({rule.weekdayJa}曜日) • Lịch TP. Osaka</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
                    {/* Official Osaka Neighborhood Trash Board */}
                    <div className="p-3.5 rounded-2xl bg-emerald-950 text-emerald-50 border-2 border-emerald-500 space-y-1.5">
                        <p className="text-xs font-black text-amber-300 tracking-wide">
                            📋 BẢNG LỊCH ĐỔ RÁC QUẬN TENNOJI – OSAKA (08:30 AM)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] font-bold">
                            <div className="px-2.5 py-1.5 rounded-xl bg-white/10">
                                <p className="text-amber-200">🔥 月・木 (T2, T5)</p>
                                <p className="font-japanese">燃えるゴミ</p>
                            </div>
                            <div className="px-2.5 py-1.5 rounded-xl bg-white/10">
                                <p className="text-emerald-300">♻️ 水 (Thứ 4)</p>
                                <p className="font-japanese">資源ゴミ (PET/Lon)</p>
                            </div>
                            <div className="px-2.5 py-1.5 rounded-xl bg-white/10">
                                <p className="text-sky-300">🧴 火・金・土日</p>
                                <p className="font-japanese">プラスチック容器</p>
                            </div>
                        </div>
                        <p className="text-[11px] text-emerald-200/90 pt-0.5">
                            ⚠️ {rule.deadlineVi}
                        </p>
                    </div>

                    {trashDoneToday && !feedback && (
                        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 text-xs font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                            <span>Hôm nay ({rule.weekdayVi}) bạn đã mang túi {rule.bag.icon} {rule.bag.label} ra khu tập kết gọn gàng rồi! Hẹn lịch ngày mai nhé!</span>
                        </div>
                    )}

                    {feedback && (
                        <div className={`p-3 rounded-2xl border-2 space-y-1 animate-fade-in ${
                            feedback.ok
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-900 dark:text-emerald-100'
                                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100'
                        }`}>
                            <p className="text-xs font-japanese font-black leading-loose">
                                <FuriganaText text={feedback.messageJa} compact />
                            </p>
                            <p className="text-xs font-semibold">{feedback.messageVi}</p>
                        </div>
                    )}

                    {/* Bag Selection */}
                    <div className="space-y-2">
                        <p className="text-xs font-black text-slate-700 dark:text-slate-200">
                            Chọn đúng túi rác cần đưa ra khu tập kết hôm nay ({rule.weekdayVi} • {rule.weekdayJa}曜日):
                        </p>
                        {GARBAGE_BAG_TYPES.map((bag) => (
                            <button
                                key={bag.id}
                                type="button"
                                disabled={trashDoneToday || feedback?.ok}
                                onClick={() => handleDropBag(bag)}
                                className={`w-full p-3 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3 transition-all ${
                                    trashDoneToday || feedback?.ok
                                        ? 'opacity-65 cursor-default bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                                        : 'bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer active:translate-y-0.5'
                                }`}
                            >
                                <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${bag.bagColor} text-white flex items-center justify-center text-2xl shrink-0 shadow-sm`}>
                                    {bag.icon}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-black text-slate-900 dark:text-white">{bag.label}</p>
                                    <p className="text-[11px] font-japanese font-bold text-sky-700 dark:text-sky-300">{bag.ja}</p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{bag.exampleVi}</p>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* 1-Tap QuizKi SRS Vocab Chips */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] font-black uppercase text-slate-400">📚 Từ vựng Đổ rác chuẩn Nhật (Bấm để lưu vào SRS QuizKi):</p>
                        <div className="flex flex-wrap gap-1.5">
                            {TRASH_STATION_VOCAB.map((v) => {
                                const saved = existingFrontSet.has(normalizeJaKey(v.front));
                                return (
                                    <button
                                        key={v.front}
                                        type="button"
                                        onClick={() => {
                                            if (soundEnabled) playGameAiVoice(v.front, 'female');
                                            if (!saved) onSaveSingleVocab?.(v, 'Đổ Rác Osaka');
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

export default JapanTrashDropModal;
