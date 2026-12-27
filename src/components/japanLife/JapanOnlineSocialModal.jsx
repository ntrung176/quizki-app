import React, { useState, useRef, useEffect } from 'react';
import { X, Users, Send, Hand, MessageCircle, Wifi, Info } from 'lucide-react';
import { QUICK_JAPAN_EMOTES } from '../../services/japanLifeMultiplayerService';
import { playGameAiVoice } from '../../services/japanLifeAudioEngine';

/**
 * Clean Online Multiplayer Social Panel for Tadaima Kansai 3D
 * - Shows live QuizKi players currently in the same 3D Osaka zone
 * - 1-tap Japanese Greeting Emotes (pops floating speech bubble directly over 3D avatars!)
 * - Real-time Zone Chat (Vietnamese / Japanese)
 * Strictly zero purple/violet/indigo palette.
 */
const JapanOnlineSocialModal = ({
    zoneName = '',
    onlineStatus = 'live', // 'live' | 'needs_rules' | 'guest' | 'local_only'
    remotePlayers = [],
    messages = [],
    localName = 'Bạn',
    soundEnabled = true,
    onSendEmote,
    onSendChat,
    onGreetPlayer,
    onClose,
}) => {
    const [chatText, setChatText] = useState('');
    const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'players'
    const endRef = useRef(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, activeTab]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!chatText.trim()) return;
        onSendChat(chatText);
        setChatText('');
    };

    return (
        <div className="fixed inset-0 z-[105] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-in">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 dark:border-sky-600 shadow-2xl overflow-hidden flex flex-col max-h-[82dvh]">
                {/* Header */}
                <div className="bg-gradient-to-r from-sky-700 via-cyan-600 to-teal-600 px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                        <h3 className="text-sm font-black flex items-center gap-2 truncate">
                            <Wifi className="w-4 h-4 text-emerald-300 shrink-0" />
                            <span>Online 3D • {zoneName}</span>
                        </h3>
                        <p className="text-[11px] text-sky-100 font-bold">
                            {remotePlayers.length + 1} người chơi QuizKi đang ở khu vực này
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Status Hint if Guest or Firestore Rules not deployed yet */}
                {(onlineStatus === 'guest' || onlineStatus === 'needs_rules') && (
                    <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5 shrink-0">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>
                            {onlineStatus === 'guest'
                                ? 'Đăng nhập tài khoản QuizKi để gặp người chơi trực tuyến từ mọi thiết bị!'
                                : 'Chế độ thử nghiệm đa tab đang bật. Để đồng bộ online nhiều máy, hãy deploy firestore.rules lên Firebase!'}
                        </span>
                    </div>
                )}

                {/* Tabs */}
                <div className="grid grid-cols-2 gap-1 p-2 bg-slate-100 dark:bg-slate-950/70 shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveTab('chat')}
                        className={`py-1.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'chat'
                                ? 'bg-sky-600 text-white shadow'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                    >
                        <MessageCircle className="w-3.5 h-3.5" /> Trò chuyện & Biểu cảm
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('players')}
                        className={`py-1.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'players'
                                ? 'bg-sky-600 text-white shadow'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Users className="w-3.5 h-3.5" /> Người chơi quanh đây ({remotePlayers.length + 1})
                    </button>
                </div>

                {/* Quick Japanese Emotes Bar (Always 1-tap accessible!) */}
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
                    {QUICK_JAPAN_EMOTES.map((em) => (
                        <button
                            key={em.id}
                            type="button"
                            onClick={() => {
                                onSendEmote(em);
                                if (soundEnabled) playGameAiVoice(em.text, 'female');
                            }}
                            title={`${em.text} (${em.vi})`}
                            className="px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-slate-700 border border-sky-200 dark:border-slate-700 text-[11px] font-black text-sky-800 dark:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                        >
                            <span>{em.emoji}</span> <span className="font-japanese">{em.text}</span>
                        </button>
                    ))}
                </div>

                {/* Body */}
                {activeTab === 'chat' ? (
                    <>
                        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[210px]">
                            {messages.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-8 font-semibold">
                                    Chưa có tin nhắn nào tại {zoneName}. Gửi lời chào tiếng Nhật 「おはよう！」 cho mọi người nhé!
                                </p>
                            ) : (
                                messages.map((m, idx) => (
                                    <div key={m.id || idx} className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-0.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-black text-sky-700 dark:text-sky-300">
                                                {m.name} <span className="text-[10px] text-slate-400 font-bold">• Ngày {m.day || 1}</span>
                                            </span>
                                            <span className="text-[9px] text-slate-400 font-mono">
                                                {new Date(m.createdAt || Date.now()).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 break-words">
                                            {m.text}
                                        </p>
                                    </div>
                                ))
                            )}
                            <div ref={endRef} />
                        </div>

                        <form onSubmit={handleSubmit} className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
                            <input
                                type="text"
                                value={chatText}
                                onChange={(e) => setChatText(e.target.value)}
                                maxLength={150}
                                placeholder="Nhắn tiếng Nhật hoặc tiếng Việt với người chơi khác..."
                                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                            />
                            <button
                                type="submit"
                                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                <Send className="w-3.5 h-3.5" /> Gửi
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[240px]">
                        {/* Local Player Row */}
                        <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs font-black text-emerald-800 dark:text-emerald-200 truncate">
                                    ⭐ {localName} (Bạn)
                                </p>
                                <p className="text-[10px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
                                    Đang trực tuyến tại {zoneName}
                                </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">LIVE</span>
                        </div>

                        {remotePlayers.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-6 font-semibold">
                                Hiện chưa có người chơi nào khác trong khu vực này. Mở thêm tab hoặc rủ bạn bè vào cùng khu {zoneName} để gặp mặt trực tiếp trong thế giới 3D nhé!
                            </p>
                        ) : (
                            remotePlayers.map((rp) => (
                                <div key={rp.uid} className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                            {rp.isRiding ? '🛵 ' : '🧑 '}{rp.name}
                                        </p>
                                        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                            Ngày {rp.day || 1} • {rp.isRiding ? 'Đang chạy xe Super Cub' : 'Đang đi bộ'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onGreetPlayer(rp)}
                                        className="px-2.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                                    >
                                        <Hand className="w-3.5 h-3.5" /> Chào!
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default JapanOnlineSocialModal;
