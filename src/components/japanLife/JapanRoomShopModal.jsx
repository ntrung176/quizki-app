import React from 'react';
import { X, Home, Check, Sparkles, Wallet } from 'lucide-react';
import { APARTMENT_DECOR_CATALOG } from '../../data/japanLifeDailyPlan';
import { playGameAiVoice, playCashRegisterSfx } from '../../services/japanLifeAudioEngine';
import { sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Interactive 3D Osaka Apartment Furniture & Decor Shop (家具・インテリア)
 * Every purchased item renders VISIBLY in 3D inside the player's Osaka Apartment!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanRoomShopModal = ({
    yen = 0,
    ownedDecor = [],
    soundEnabled = true,
    onBuyDecor,
    onClose,
}) => {
    const ownedSet = new Set(ownedDecor || []);

    const handleBuy = (item) => {
        if (ownedSet.has(item.id)) return;
        if (yen < item.price) {
            if (soundEnabled) sfxFailThud();
            return;
        }
        if (soundEnabled) {
            playCashRegisterSfx();
            setTimeout(() => sfxVictoryFanfare(), 240);
            playGameAiVoice(`${item.ja}を購入しました！お部屋にすぐ飾りますね！`, 'female');
        }
        onBuyDecor?.(item);
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/78 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 shadow-2xl overflow-hidden flex flex-col max-h-[86dvh]">
                <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 px-5 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
                    <div>
                        <h3 className="text-base font-black flex items-center gap-2">
                            <Home className="w-5 h-5 text-amber-300" />
                            <span>Trang Trí Phòng Trọ Osaka 3D (家具ショップ)</span>
                        </h3>
                        <p className="text-[11px] text-emerald-100 font-semibold">
                            Dùng tiền lương mua đồ nội thất — hiển thị trực tiếp ngay trong phòng 3D của bạn!
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex items-center justify-between">
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                            <Wallet className="w-4 h-4 text-amber-600" />
                            Ví hiện có: <span className="font-mono text-amber-700 dark:text-amber-300">¥{yen.toLocaleString()}</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                            Đã sở hữu {ownedSet.size}/{APARTMENT_DECOR_CATALOG.length}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {APARTMENT_DECOR_CATALOG.map((item) => {
                            const owned = ownedSet.has(item.id);
                            const canAfford = yen >= item.price;
                            return (
                                <div
                                    key={item.id}
                                    className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-2.5 ${
                                        owned
                                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                            : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="text-2xl">{item.icon}</span>
                                            <span className="font-mono text-sm font-black text-amber-600 dark:text-amber-300">
                                                ¥{item.price.toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">{item.name}</p>
                                        <p className="text-[11px] font-japanese font-bold text-sky-700 dark:text-sky-300">{item.ja}</p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{item.descVi}</p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={owned || !canAfford}
                                        onClick={() => handleBuy(item)}
                                        className={`w-full py-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                                            owned
                                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-default'
                                                : canAfford
                                                    ? 'bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white cursor-pointer'
                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                                        }`}
                                    >
                                        {owned ? (
                                            <><Check className="w-3.5 h-3.5" /> Đã đặt trong phòng 3D</>
                                        ) : canAfford ? (
                                            <><Sparkles className="w-3.5 h-3.5" /> Mua & Đặt ngay (+{item.fluencyBonus} Giao tiếp)</>
                                        ) : (
                                            <span>Thiếu ¥{(item.price - yen).toLocaleString()}</span>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JapanRoomShopModal;
