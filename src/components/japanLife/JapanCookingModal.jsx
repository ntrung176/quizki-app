import React, { useState } from 'react';
import { X, Flame, UtensilsCrossed, Volume2, Check, Plus, Sparkles, Zap } from 'lucide-react';
import { COOKING_RECIPES, COOKING_VOCAB } from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice, playAcRemoteBeep } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Interactive Home Cooking Mini-Game (自炊 — Nấu ăn tự túc tiết kiệm tại Phòng trọ Osaka!)
 * Deducts real grocery Yen (¥180–¥390), interactive 3-step cooking flow, restores Energy, & syncs vocab to SRS.
 * Strictly zero purple/violet/indigo palette.
 */
const JapanCookingModal = ({
    yen = 0,
    energy = 10,
    maxEnergy = 10,
    soundEnabled = true,
    existingFrontSet,
    onFinishCook,
    onSaveSingleVocab,
    onClose,
}) => {
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [stepIdx, setStepIdx] = useState(0); // 0, 1, 2 -> 3 = done
    const [errorMsg, setErrorMsg] = useState('');
    const [savingFront, setSavingFront] = useState(null);

    const handlePickRecipe = (recipe) => {
        if (yen < recipe.costYen) {
            if (soundEnabled) sfxFailThud();
            setErrorMsg(`Cần ¥${recipe.costYen} mua nguyên liệu (Ví hiện có ¥${yen.toLocaleString()}). Đi làm báo kiếm thêm lương nhé!`);
            return;
        }
        setErrorMsg('');
        setSelectedRecipe(recipe);
        setStepIdx(0);
        if (soundEnabled) playAcRemoteBeep();
    };

    const handleNextCookStep = () => {
        if (!selectedRecipe) return;
        const next = stepIdx + 1;
        setStepIdx(next);
        if (next < selectedRecipe.steps.length) {
            if (soundEnabled) sfxComboHit(next + 1);
        } else {
            if (soundEnabled) {
                sfxVictoryFanfare();
                playGameAiVoice(selectedRecipe.resultJa, 'female');
            }
            onFinishCook(selectedRecipe);
        }
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Nấu Ăn Tự Túc Osaka');
        } finally {
            setSavingFront(null);
        }
    };

    const isDone = selectedRecipe && stepIdx >= selectedRecipe.steps.length;

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-orange-500 dark:border-orange-600 shadow-2xl overflow-hidden my-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-amber-500 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Góc Bếp Tự Nấu Ăn (自炊キッチン)
                            </h3>
                            <p className="text-[11px] text-amber-100 font-bold">
                                Ví: ¥{yen.toLocaleString()} • Thể lực: {energy}/{maxEnergy} • Rẻ hơn ăn ngoài 60%!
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
                    {!selectedRecipe ? (
                        /* STEP 0: CHOOSE RECIPE */
                        <div className="space-y-2.5">
                            <p className="text-xs font-black text-slate-600 dark:text-slate-300">
                                Chọn món tự nấu hôm nay (trừ tiền nguyên liệu siêu thị từ ví thật):
                            </p>
                            <div className="space-y-2">
                                {COOKING_RECIPES.map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => handlePickRecipe(r)}
                                        className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-amber-50 dark:hover:bg-slate-700 border-2 border-slate-200 dark:border-slate-700 hover:border-orange-400 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0">
                                                {r.icon}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                                                    {r.name}
                                                </p>
                                                <p className="text-[11px] font-japanese font-bold text-slate-500 dark:text-slate-400">
                                                    {r.ja} ({r.reading})
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 font-mono text-xs font-black block">
                                                ¥{r.costYen}
                                            </span>
                                            <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5 mt-0.5">
                                                <Zap className="w-3 h-3" /> +{r.energyRestore} TL
                                            </span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                            {errorMsg && (
                                <p className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-400 text-xs font-bold text-rose-700 dark:text-rose-200">
                                    ⚠️ {errorMsg}
                                </p>
                            )}
                        </div>
                    ) : !isDone ? (
                        /* STEP 1-3: INTERACTIVE COOKING STEPS */
                        <div className="space-y-4 py-2 text-center animate-fade-in">
                            <div className="text-5xl">{selectedRecipe.icon}</div>
                            <div>
                                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[11px] font-black">
                                    Bước nấu {stepIdx + 1}/{selectedRecipe.steps.length} • {selectedRecipe.name}
                                </span>
                                <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-2">
                                    {selectedRecipe.steps[stepIdx]}
                                </h4>
                            </div>

                            <div className="flex items-center justify-center gap-2">
                                {selectedRecipe.steps.map((_, i) => (
                                    <div
                                        key={i}
                                        className={`h-2.5 w-16 rounded-full transition-all ${
                                            i < stepIdx ? 'bg-emerald-500' : i === stepIdx ? 'bg-orange-500 animate-pulse' : 'bg-slate-200 dark:bg-slate-700'
                                        }`}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={handleNextCookStep}
                                className="w-full py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Flame className="w-5 h-5" />
                                <span>{stepIdx + 1 < selectedRecipe.steps.length ? 'Thực hiện bước này →' : 'Hoàn thành & Thưởng thức いただきます!'}</span>
                            </button>
                        </div>
                    ) : (
                        /* DONE SUMMARY */
                        <div className="space-y-3.5 py-3 text-center animate-fade-in">
                            <div className="text-5xl">{selectedRecipe.icon}</div>
                            <div>
                                <p className="text-xs font-japanese font-black text-emerald-600 dark:text-emerald-400">
                                    ✨ {selectedRecipe.resultJa}
                                </p>
                                <h4 className="text-base font-black text-slate-900 dark:text-white mt-1">
                                    {selectedRecipe.resultVi}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Chi phí nguyên liệu: <b>-¥{selectedRecipe.costYen}</b> • Hồi <b>+{selectedRecipe.energyRestore} Thể lực</b> & +12 XP!
                                </p>
                            </div>
                            <div className="flex items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => playGameAiVoice(selectedRecipe.resultJa, 'female')}
                                    className="px-3.5 py-2.5 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Volume2 className="w-4 h-4" /> Nghe lại
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { stopGameAiVoice(); onClose(); }}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Sparkles className="w-4 h-4" /> Ăn xong • Quay lại phòng!
                                </button>
                            </div>
                        </div>
                    )}

                    {/* 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ vựng nấu ăn:</span>
                        {COOKING_VOCAB.map((v) => {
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

export default JapanCookingModal;
