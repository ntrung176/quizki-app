import React from 'react';
import { X, Hand, Coffee, UserPlus, MessageCircle, Check, Swords } from 'lucide-react';

/**
 * Interactive Social Menu when clicking a Live Remote Online Player's 3D Avatar
 * Supports Greeting, Gifting a Hot Japanese Boss Coffee (-¥130), Adding LINE Friend & Opening 1-on-1 DM!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanRemotePlayerMenu = ({
    player,
    yen = 0,
    isFriend = false,
    onGreet,
    onGiftCoffee,
    onChallengeDuel,
    onAddLineFriend,
    onOpenLineDm,
    onClose,
}) => {
    if (!player) return null;

    return (
        <div className="fixed inset-0 z-[106] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
            <div
                className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="bg-gradient-to-r from-sky-600 to-teal-600 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h4 className="text-sm font-black truncate">
                            {player.isRiding ? '🛵 ' : player.isSeated ? '🪑 ' : '🧑 '}{player.name}
                        </h4>
                        <p className="text-[10px] text-sky-100 font-bold">
                            Ngày {player.day || 1} • Đang online cùng khu với bạn
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="p-1 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-3.5 space-y-2">
                    <button
                        type="button"
                        onClick={() => { onGreet?.(player); onClose(); }}
                        className="w-full py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Hand className="w-4 h-4" /> Chào tiếng Nhật 「おはよう！」
                    </button>

                    <button
                        type="button"
                        onClick={() => { onChallengeDuel?.(player); onClose(); }}
                        className="w-full py-2.5 px-3 rounded-xl bg-orange-500 hover:bg-orange-400 border-b-3 border-orange-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Swords className="w-4 h-4" /> Thách đấu SRS 5 câu (1v1)
                    </button>

                    <button
                        type="button"
                        disabled={yen < 130}
                        onClick={() => { onGiftCoffee?.(player); onClose(); }}
                        className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 border-b-3 border-amber-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Coffee className="w-4 h-4" /> Tặng lon cà phê nóng Boss (-¥130)
                    </button>

                    {isFriend ? (
                        <button
                            type="button"
                            onClick={() => { onClose(); onOpenLineDm?.(player.uid); }}
                            className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <MessageCircle className="w-4 h-4" /> Nhắn tin riêng trên LINE <Check className="w-3.5 h-3.5" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => { onAddLineFriend?.(player); onClose(); }}
                            className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <UserPlus className="w-4 h-4" /> Kết bạn LINE ngay
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JapanRemotePlayerMenu;
