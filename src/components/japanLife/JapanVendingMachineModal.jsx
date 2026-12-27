import React, { useState } from 'react';
import { X, Volume2, CreditCard, Coins, Check, Plus, Sparkles, Zap } from 'lucide-react';
import { VENDING_DRINKS, VENDING_VOCAB } from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import {
    playGameAiVoice,
    stopGameAiVoice,
    playVendingDropSfx,
    playSuicaBeep,
} from '../../services/japanLifeAudioEngine';
import { sfxFailThud, sfxGoldClink } from '../vocabGames/gameAudioEngine';

/**
 * Authentic Interactive Japanese Vending Machine (自動販売機 / 自販機)
 * - Features classic RED (あったか〜い HOT) & BLUE (つめた〜い COLD) rows
 * - Supports Cash (現金) & ICOCA Touch (ICカード) real Yen spending
 * - Animated drink dispensing chute + Energy restoration + Inventory + QuizKi SRS vocab sync
 * Strictly zero purple/violet/indigo palette.
 */
const JapanVendingMachineModal = ({
    yen = 0,
    energy = 10,
    maxEnergy = 10,
    soundEnabled = true,
    existingFrontSet,
    onBuyDrink,
    onSaveSingleVocab,
    onClose,
}) => {
    const [payMethod, setPayMethod] = useState('icoca'); // 'icoca' | 'cash'
    const [dispensing, setDispensing] = useState(null);
    const [lastDrink, setLastDrink] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [savingFront, setSavingFront] = useState(null);

    const hotDrinks = VENDING_DRINKS.filter((d) => d.temp === 'hot');
    const coldDrinks = VENDING_DRINKS.filter((d) => d.temp === 'cold');

    const handlePurchase = (drink) => {
        if (dispensing) return;
        if (yen < drink.price) {
            if (soundEnabled) sfxFailThud();
            setErrorMsg(`Không đủ Yên! Cần ¥${drink.price} (Ví hiện có ¥${yen.toLocaleString()}). Đi làm ca báo ASAHI kiếm lương nhé!`);
            return;
        }
        setErrorMsg('');
        setDispensing(drink);
        if (soundEnabled) {
            if (payMethod === 'icoca') playSuicaBeep();
            else sfxGoldClink();
            setTimeout(() => playVendingDropSfx(), 220);
        }
        setTimeout(() => {
            onBuyDrink(drink, payMethod);
            setLastDrink(drink);
            setDispensing(null);
            if (soundEnabled && drink.commentJa) {
                playGameAiVoice(drink.commentJa, 'male');
            }
        }, 420);
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, 'Máy Bán Nước Tự Động Nhật');
        } finally {
            setSavingFront(null);
        }
    };

    const renderDrinkCard = (drink) => {
        const isHot = drink.temp === 'hot';
        const isBusy = dispensing?.id === drink.id;
        return (
            <button
                key={drink.id}
                type="button"
                disabled={Boolean(dispensing)}
                onClick={() => handlePurchase(drink)}
                className={`group rounded-2xl bg-slate-800/95 hover:bg-slate-700 border-2 overflow-hidden text-left transition-all cursor-pointer active:scale-95 flex flex-col justify-between ${
                    isHot ? 'border-rose-500/70 hover:border-rose-400' : 'border-sky-500/70 hover:border-sky-400'
                }`}
            >
                <div className={`p-2.5 bg-gradient-to-b ${drink.canColor} flex items-center justify-between`}>
                    <span className="text-2xl drop-shadow">{drink.icon}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-950/75 text-amber-300 font-mono font-black text-[11px]">
                        ¥{drink.price}
                    </span>
                </div>
                <div className="p-2 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                        <p className="text-[11px] font-japanese font-black text-white leading-tight line-clamp-1">
                            {drink.ja}
                        </p>
                        <p className="text-[10px] text-slate-300 font-semibold leading-tight line-clamp-1 mt-0.5">
                            {drink.name}
                        </p>
                    </div>
                    <div className={`mt-1 px-2 py-0.5 rounded-md text-center text-[10px] font-black text-white ${
                        isHot ? 'bg-rose-600' : 'bg-sky-600'
                    }`}>
                        {isBusy ? 'ガタンッ...' : isHot ? 'あったか〜い • MUA' : 'つめた〜い • MUA'}
                    </div>
                </div>
            </button>
        );
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-2xl rounded-3xl bg-slate-900 border-4 border-sky-500 shadow-2xl overflow-hidden my-auto text-white">
                {/* Vending Machine Top Lightbox Header */}
                <div className="bg-gradient-to-r from-sky-700 via-cyan-600 to-teal-600 px-4 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
                            <span>🥤 Máy Bán Nước Tự Động</span>
                            <span className="font-japanese text-amber-200 text-xs sm:text-sm">(自動販売機)</span>
                        </h3>
                        <p className="text-[11px] text-sky-100 font-bold">
                            Chọn nước Nóng (đỏ) hoặc Lạnh (xanh) • Dùng tiền ví thật hồi thể lực!
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Digital Wallet + Payment Method Strip */}
                <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-500/60 text-amber-300 font-mono font-black text-xs">
                            Ví: ¥{yen.toLocaleString()}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-emerald-500/60 text-emerald-300 font-mono font-black text-xs inline-flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5" /> Thể lực: {energy}/{maxEnergy}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setPayMethod('icoca')}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black inline-flex items-center gap-1 border cursor-pointer ${
                                payMethod === 'icoca'
                                    ? 'bg-sky-600 border-sky-400 text-white'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                        >
                            <CreditCard className="w-3.5 h-3.5" /> Quẹt ICOCA
                        </button>
                        <button
                            type="button"
                            onClick={() => setPayMethod('cash')}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black inline-flex items-center gap-1 border cursor-pointer ${
                                payMethod === 'cash'
                                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                        >
                            <Coins className="w-3.5 h-3.5" /> Bỏ xu (現金)
                        </button>
                    </div>
                </div>

                {/* Drinks Showcase Shelves */}
                <div className="p-4 space-y-3.5 max-h-[72dvh] overflow-y-auto">
                    {/* HOT ROW */}
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black font-japanese">
                                🔥 あったか〜い (NÓNG ẤM)
                            </span>
                            <span className="text-[11px] text-slate-400 font-semibold">Tuyệt vời cho ca phát báo sáng sớm!</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {hotDrinks.map(renderDrinkCard)}
                        </div>
                    </div>

                    {/* COLD ROW */}
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black font-japanese">
                                ❄️ つめた〜い (MÁT LẠNH)
                            </span>
                            <span className="text-[11px] text-slate-400 font-semibold">Giải khát bù điện giải tức thì!</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {coldDrinks.map(renderDrinkCard)}
                        </div>
                    </div>

                    {errorMsg && (
                        <p className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500 text-rose-200 text-xs font-bold">
                            ⚠️ {errorMsg}
                        </p>
                    )}

                    {/* Bottom Pickup Chute (取り出し口) */}
                    <div className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-700 flex items-center justify-between gap-3">
                        {lastDrink ? (
                            <div className="flex items-center gap-3 min-w-0 flex-1 animate-fade-in">
                                <span className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-2xl shrink-0">
                                    {lastDrink.icon}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-xs font-black text-emerald-300 flex items-center gap-1">
                                        <Sparkles className="w-3.5 h-3.5" /> ガタンッ! Đã mua {lastDrink.name} (-¥{lastDrink.price}, +{lastDrink.energyRestore} Thể lực)
                                    </p>
                                    <p className="text-[11px] font-japanese text-amber-200 mt-0.5">{lastDrink.commentJa}</p>
                                    <p className="text-[11px] text-slate-300">{lastDrink.commentVi}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => playGameAiVoice(lastDrink.commentJa, 'male')}
                                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer shrink-0"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 font-semibold text-center w-full py-1">
                                [ 取り出し口 — Ngăn nhận lon nước ] Bấm chọn bất kỳ lon nước nào phía trên để mua ngay!
                            </p>
                        )}
                    </div>

                    {/* 1-Tap SRS Vocab Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ vựng 自販機:</span>
                        {VENDING_VOCAB.map((v) => {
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
                                            ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                                            : 'bg-sky-950/70 hover:bg-sky-900 text-sky-200 border-sky-700'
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

export default JapanVendingMachineModal;
