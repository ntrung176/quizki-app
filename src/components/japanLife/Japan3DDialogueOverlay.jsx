import React, { useState, useEffect, useMemo } from 'react';
import { Volume2, Eye, EyeOff, Check, Plus, ChevronRight, X, Lightbulb, Briefcase } from 'lucide-react';
import { CHARACTER_ROLES } from '../../data/japanLife3DData';
import { normalizeJaKey } from '../../services/japanLifeService';
import {
    playGameAiVoice,
    stopGameAiVoice,
    playAcRemoteBeep,
    playSuicaBeep,
    playVendingDropSfx,
} from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Collectible Japanese Document Modal (在留カード Residence Card & Suica IC Card)
 */
export const JapanDocumentModal = ({ itemType = 'zairyu_card', character, onClose }) => {
    if (!itemType) return null;
    const role = CHARACTER_ROLES.find((r) => r.id === character?.roleId) || CHARACTER_ROLES[0];
    const upperName = String(character?.name || 'QUIZKI LEARNER').toUpperCase();
    const isSuica = itemType === 'suica_card';

    return (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-md rounded-3xl bg-amber-50/95 dark:bg-slate-900 border-2 border-emerald-700 dark:border-emerald-600 p-5 sm:p-6 shadow-2xl space-y-4">
                <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                        🎴 BẠN VỪA NHẬN ĐƯỢC
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                        {isSuica ? (
                            <><span className="font-japanese">スイカ</span> • Thẻ tàu điện Suica IC</>
                        ) : (
                            <><span className="font-japanese">在留カード</span> • Thẻ cư trú Nhật Bản</>
                        )}
                    </h3>
                </div>

                {isSuica ? (
                    <div className="rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 p-4 text-white shadow-lg border-2 border-emerald-300 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xl font-black tracking-tight">Suica</span>
                            <span className="text-2xl">🐧</span>
                        </div>
                        <div className="text-xs font-mono opacity-90">
                            <p>OWNER: {upperName}</p>
                            <p className="mt-0.5">BALANCE: ¥2,000 • JR EAST TOKYO</p>
                        </div>
                        <div className="text-[10px] font-bold bg-white/20 rounded-lg px-2.5 py-1 inline-block">
                            Chạm thẻ tại cổng 改札 & quầy Konbini 24h!
                        </div>
                    </div>
                ) : (
                    /* Authentic-style Japanese Zairyu Card */
                    <div className="rounded-2xl bg-gradient-to-br from-white via-sky-50 to-emerald-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border-2 border-sky-200 dark:border-slate-700 p-4 shadow-md text-slate-900 dark:text-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-sky-200/80 dark:border-slate-700 pb-1.5">
                            <div className="flex items-baseline gap-1.5">
                                <span className="font-japanese font-black text-base text-slate-900 dark:text-white">在留カード</span>
                                <span className="text-[9px] font-black text-sky-700 dark:text-sky-400 tracking-wider">RESIDENCE CARD</span>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">番号 QZ10526249JP</span>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1 text-[11px] flex-1 min-w-0">
                                <p><span className="text-[9px] text-slate-400 mr-1.5">氏名</span><b className="text-sm tracking-wide">{upperName}</b></p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">国籍</span><b>ベトナム (Việt Nam)</b> • {character?.gender === 'female' ? '女 F.' : '男 M.'}</p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">住居地</span><span className="text-rose-600 dark:text-rose-400 font-semibold">(まだ空いています • chưa ghi địa chỉ)</span></p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">在留資格</span><b>{role.visaLabel}</b></p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">在留期間</span><b>1年 (2027年04月03日)</b></p>
                            </div>
                            <div className="w-16 h-20 rounded-xl bg-sky-100 dark:bg-slate-700 border border-sky-200 dark:border-slate-600 flex items-center justify-center text-3xl shrink-0">
                                {character?.gender === 'female' ? '👩' : '🧑'}
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-sky-200/70 dark:border-slate-700 text-[9px] text-slate-500 dark:text-slate-400">
                            <span>上陸許可 (成田空港支局)</span>
                            <span className="px-1.5 py-0.5 border border-rose-500 text-rose-600 dark:text-rose-400 font-japanese font-black">法務大臣</span>
                        </div>
                    </div>
                )}

                <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    {isSuica ? (
                        <>
                            <li>• Dùng để đi tàu điện Yamanote, xe buýt và thanh toán ở Konbini chỉ với 1 chạm.</li>
                            <li>• Hết tiền chỉ cần ra máy <b className="font-japanese">券売機</b> bấm nút <b className="font-japanese">チャージ</b> để nạp thêm.</li>
                        </>
                    ) : (
                        <>
                            <li>• <b>Luôn mang theo người</b> — cảnh sát kiểm tra mà không có thẻ có thể bị phạt tới 20 man Yên.</li>
                            <li>• Ô <b className="font-japanese">住居地</b> (địa chỉ) còn trống: trong vòng <b>14 ngày</b> phải ra <b className="font-japanese">市役所</b> (Ủy ban phường) nộp <b className="font-japanese">転入届</b> để ghi địa chỉ vào mặt sau.</li>
                        </>
                    )}
                </ul>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                    <Briefcase className="w-4 h-4" /> Cất vào túi
                </button>
            </div>
        </div>
    );
};

/**
 * Clean Tadaima-Style Bottom Dialogue & Choice Card overlaid onto the Live 3D Scene
 */
const Japan3DDialogueOverlay = ({
    hotspot,
    zoneName = '',
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onClose,
    onComplete,
}) => {
    const steps = hotspot?.steps || [];
    const [stepIdx, setStepIdx] = useState(0);
    const [picked, setPicked] = useState(null);
    const [showVi, setShowVi] = useState(true);
    const [savingFront, setSavingFront] = useState(null);
    const [bestHits, setBestHits] = useState(0);

    const step = steps[stepIdx];

    const shuffledChoices = useMemo(() => {
        if (!step?.choices) return [];
        return [...step.choices].sort(() => Math.random() - 0.5);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hotspot?.id, stepIdx]);

    useEffect(() => {
        if (step?.ja && soundEnabled) {
            playGameAiVoice(step.ja, hotspot?.npcVoice || 'female');
        }
        return () => { stopGameAiVoice(); };
    }, [stepIdx, step?.ja, hotspot?.npcVoice, soundEnabled]);

    if (!hotspot || !step) return null;

    const handlePick = (ch) => {
        if (picked) return;
        setPicked(ch);
        if (ch.quality === 'best') {
            setBestHits((c) => c + 1);
            if (soundEnabled) {
                if (hotspot.id === 'apt_remote') playAcRemoteBeep();
                else if (hotspot.id === 'st_ticket_machine' || hotspot.id === 'kb_register') playSuicaBeep();
                else if (hotspot.id === 'str_vending') playVendingDropSfx();
                else sfxComboHit(stepIdx + 2);
            }
        } else if (ch.quality === 'ok') {
            if (soundEnabled) sfxGoldClink();
        } else {
            if (soundEnabled) sfxFailThud();
        }
        if (ch.replyJa && soundEnabled) {
            setTimeout(() => playGameAiVoice(ch.replyJa, hotspot.npcVoice || 'female'), 260);
        }
    };

    const handleContinue = () => {
        if (stepIdx + 1 < steps.length) {
            setStepIdx((i) => i + 1);
            setPicked(null);
        } else {
            if (soundEnabled) sfxVictoryFanfare();
            onComplete({
                hotspot,
                earnedYen: hotspot.rewardYen || 300,
                earnedXp: hotspot.rewardXp || 15,
                stars: bestHits >= steps.length ? 3 : 2,
            });
        }
    };

    const handleSaveWord = async (vocabItem) => {
        setSavingFront(vocabItem.front);
        try {
            await onSaveSingleVocab(vocabItem, zoneName || hotspot.title);
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="absolute bottom-3 left-3 right-3 z-30 flex justify-center pointer-events-none">
            <div className="w-full max-w-2xl rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-emerald-700/70 dark:border-emerald-600 shadow-2xl p-3.5 sm:p-4 space-y-2.5 pointer-events-auto animate-fade-in">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                            Bước {stepIdx + 1}/{steps.length} • {hotspot.jaTitle || hotspot.title}
                        </span>
                        <p className="text-[11px] font-japanese font-bold text-slate-500 dark:text-slate-400">
                            {hotspot.npcJa} ({hotspot.npcReading})
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => playGameAiVoice(step.ja, hotspot.npcVoice || 'female')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black cursor-pointer"
                        >
                            <Volume2 className="w-3.5 h-3.5 text-sky-500" /> Nghe
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowVi((v) => !v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black cursor-pointer"
                        >
                            {showVi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            {showVi ? 'Ẩn dịch' : 'Hiện dịch'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-500 dark:text-slate-300 cursor-pointer"
                            title="Đóng hội thoại"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Japanese Prompt */}
                <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-200/80 dark:border-slate-700 space-y-0.5">
                    <p className="text-sm sm:text-base font-japanese font-black text-slate-900 dark:text-white leading-snug">
                        {step.ja}
                    </p>
                    <p className="text-[11px] font-japanese font-bold text-sky-700 dark:text-sky-400">
                        {step.reading}
                    </p>
                    {showVi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold pt-0.5">
                            {step.vi}
                        </p>
                    )}
                </div>

                {/* 1-Tap QuizKi SRS Vocab Chips */}
                {step.vocab?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ mới:</span>
                        {step.vocab.map((v) => {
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
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black border cursor-pointer transition-all ${
                                        saved
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                    }`}
                                    title={saved ? `${v.front}: ${v.back} (Đã có SRS)` : `Bấm để nghe & lưu "${v.front}" vào SRS QuizKi`}
                                >
                                    <span className="font-japanese">{v.front}</span>
                                    <span className="text-[10px] opacity-80 font-semibold">({v.back.split('(')[0].trim()})</span>
                                    {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Choices OR NPC Reaction */}
                {!picked ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {shuffledChoices.map((ch, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handlePick(ch)}
                                className="p-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border-2 border-b-3 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 text-left cursor-pointer active:translate-y-0.5 transition-all"
                            >
                                <span className="text-xs sm:text-sm font-japanese font-black text-slate-900 dark:text-white block leading-snug">
                                    {ch.ja}
                                </span>
                                <span className="text-[10px] font-japanese text-slate-500 dark:text-slate-400 block mt-0.5">
                                    {ch.reading}
                                </span>
                                {showVi && (
                                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium block mt-0.5">
                                        {ch.vi}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-2 animate-fade-in">
                        <div className={`p-2.5 rounded-xl border ${
                            picked.quality === 'best'
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                                : picked.quality === 'ok'
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700'
                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700'
                        }`}>
                            <p className="text-xs sm:text-sm font-japanese font-black text-slate-900 dark:text-white">
                                {picked.quality === 'best' ? '✨ ' : picked.quality === 'ok' ? '👍 ' : '😅 '}
                                {picked.replyJa}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">{picked.replyVi}</p>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold flex items-start gap-1.5">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <span>{picked.tip}</span>
                            </p>
                            <button
                                type="button"
                                onClick={handleContinue}
                                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                            >
                                <span>{stepIdx + 1 < steps.length ? 'Câu tiếp theo' : 'Hoàn thành'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Japan3DDialogueOverlay;
