import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
    X, Users, Send, Hand, MessageCircle, Wifi, Info, Mic, MicOff,
    UserPlus, Navigation, Check, Swords
} from 'lucide-react';
import { QUICK_JAPAN_EMOTES } from '../../services/japanLifeMultiplayerService';
import { playGameAiVoice } from '../../services/japanLifeAudioEngine';

/**
 * Global Online Multiplayer & Live Voice Chat Panel for Tadaima Kansai 3D
 * - Shows TRUE total online players across ALL 12 Osaka 3D zones (not just current room!)
 * - Separates "Cùng khu vực" vs "Đang ở khu khác" with 1-tap Teleport (✈️ Tới gặp) & LINE Add Friend
 * - Built-in WebRTC Live Voice Chat (🎙️ Micro) toggle for talking directly to nearby players!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanOnlineSocialModal = ({
    activeZoneId = '',
    zoneName = '',
    onlineStatus = 'live', // 'live' | 'needs_rules' | 'guest' | 'local_only'
    allOnlinePlayers = [],
    sameZonePlayers = [],
    messages = [],
    localName = 'Bạn',
    soundEnabled = true,
    micEnabled = false,
    isMicSpeaking = false,
    voicePeersCount = 0,
    lineFriends = [],
    onToggleMic,
    onSendEmote,
    onSendChat,
    onGreetPlayer,
    onChallengeDuel,
    onTeleportToZone,
    onAddLineFriend,
    onOpenLineChat,
    onClose,
}) => {
    const [chatText, setChatText] = useState('');
    const [activeTab, setActiveTab] = useState('players'); // 'players' | 'chat'
    const endRef = useRef(null);

    const friendUidSet = useMemo(() => new Set((lineFriends || []).map((f) => f.uid)), [lineFriends]);
    const otherZonePlayers = useMemo(
        () => (allOnlinePlayers || []).filter((p) => p.zoneId !== activeZoneId),
        [allOnlinePlayers, activeZoneId]
    );
    const totalOnlineCount = (allOnlinePlayers || []).length + 1;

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
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 dark:border-sky-600 shadow-2xl overflow-hidden flex flex-col max-h-[84dvh]">
                {/* Header */}
                <div className="bg-gradient-to-r from-sky-700 via-cyan-600 to-teal-600 px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                        <h3 className="text-sm font-black flex items-center gap-2 truncate">
                            <Wifi className="w-4 h-4 text-emerald-300 shrink-0" />
                            <span>Online Toàn Game • {totalOnlineCount} người</span>
                        </h3>
                        <p className="text-[11px] text-sky-100 font-bold truncate">
                            Tại {zoneName}: {sameZonePlayers.length + 1} người • Khu khác: {otherZonePlayers.length} người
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

                {/* Live WebRTC Voice Chat Control Bar */}
                <div className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                    micEnabled
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800'
                }`}>
                    <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            {micEnabled ? (
                                <span className={`inline-block w-2 h-2 rounded-full ${isMicSpeaking ? 'bg-emerald-500 animate-ping' : 'bg-emerald-500'}`} />
                            ) : null}
                            <span>🎙️ Voice Chat trực tiếp ({zoneName})</span>
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {micEnabled
                                ? (isMicSpeaking ? 'Đang thu giọng nói của bạn...' : `Mic đang bật • Kết nối ${voicePeersCount} người cùng khu`)
                                : 'Bật micro để nói chuyện trực tiếp với người chơi cùng khu vực'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onToggleMic}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 border-b-2 active:translate-y-0.5 ${
                            micEnabled
                                ? 'bg-rose-500 hover:bg-rose-400 border-rose-700 text-white'
                                : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                        }`}
                    >
                        {micEnabled ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        <span>{micEnabled ? 'Tắt Mic' : 'Bật Mic'}</span>
                    </button>
                </div>

                {/* Status Hint if Guest or Firestore Rules not deployed yet */}
                {(onlineStatus === 'guest' || onlineStatus === 'needs_rules') && (
                    <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5 shrink-0">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>
                            {onlineStatus === 'guest'
                                ? 'Đăng nhập tài khoản QuizKi để gặp người chơi trực tuyến từ mọi thiết bị!'
                                : 'Đang đồng bộ đa tab cục bộ. Hãy deploy firestore.rules để online & voice nhiều thiết bị!'}
                        </span>
                    </div>
                )}

                {/* Tabs */}
                <div className="grid grid-cols-2 gap-1 p-2 bg-slate-100 dark:bg-slate-950/70 shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveTab('players')}
                        className={`py-1.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'players'
                                ? 'bg-sky-600 text-white shadow'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Users className="w-3.5 h-3.5" /> Online toàn game ({totalOnlineCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('chat')}
                        className={`py-1.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'chat'
                                ? 'bg-sky-600 text-white shadow'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                    >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat khu này & Emote
                    </button>
                </div>

                {/* Quick Japanese Emotes Bar */}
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
                                placeholder="Nhắn tiếng Nhật hoặc tiếng Việt với người chơi quanh đây..."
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
                    <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[240px]">
                        {/* Local Player Row */}
                        <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs font-black text-emerald-800 dark:text-emerald-200 truncate">
                                    ⭐ {localName} (Bạn) {micEnabled ? '🎙️' : ''}
                                </p>
                                <p className="text-[10px] font-bold text-emerald-700/80 dark:text-emerald-300/80 truncate">
                                    Đang ở {zoneName}
                                </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black shrink-0">LIVE</span>
                        </div>

                        {/* Same Zone Players */}
                        {sameZonePlayers.length > 0 && (
                            <div className="space-y-1.5">
                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                                    📍 Cùng khu vực {zoneName} ({sameZonePlayers.length})
                                </p>
                                {sameZonePlayers.map((rp) => {
                                    const isFriend = friendUidSet.has(rp.uid);
                                    return (
                                        <div key={rp.uid} className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                                    {rp.isRiding ? '🛵 ' : rp.isSeated ? '🪑 ' : '🧑 '}{rp.name} {rp.micActive ? '🎙️' : ''}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                                    Ngày {rp.day || 1} • {rp.isRiding ? 'Đang chạy Super Cub' : rp.isSeated ? 'Đang ngồi ghế' : 'Đang đi bộ'}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => onGreetPlayer(rp)}
                                                    className="px-2 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Hand className="w-3 h-3" /> Chào
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => { onClose(); onChallengeDuel?.(rp); }}
                                                    className="px-2 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                    title={`Thách đấu SRS 5 câu (1v1) với ${rp.name}`}
                                                >
                                                    <Swords className="w-3 h-3" /> Đấu
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => isFriend ? onOpenLineChat?.(rp.uid) : onAddLineFriend?.(rp)}
                                                    className="px-2 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    {isFriend ? <Check className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />} LINE
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Players in OTHER Osaka Zones (Full-Game Global Count!) */}
                        {otherZonePlayers.length > 0 && (
                            <div className="space-y-1.5">
                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                                    🌍 Đang online ở khu vực khác ({otherZonePlayers.length})
                                </p>
                                {otherZonePlayers.map((rp) => {
                                    const isFriend = friendUidSet.has(rp.uid);
                                    return (
                                        <div key={rp.uid} className="p-2.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                                    🟢 {rp.name} {rp.micActive ? '🎙️' : ''}
                                                </p>
                                                <p className="text-[10px] font-bold text-sky-600 dark:text-sky-400 truncate">
                                                    📍 {rp.zoneName || rp.zoneId} • Ngày {rp.day || 1}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => { onClose(); onChallengeDuel?.(rp); }}
                                                    className="px-2 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                    title={`Thách đấu SRS 5 câu (1v1) với ${rp.name}`}
                                                >
                                                    <Swords className="w-3 h-3" /> Đấu
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => { onClose(); onTeleportToZone?.(rp.zoneId); }}
                                                    className="px-2 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Navigation className="w-3 h-3" /> Tới gặp
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => isFriend ? onOpenLineChat?.(rp.uid) : onAddLineFriend?.(rp)}
                                                    className="px-2 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    {isFriend ? <Check className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />} LINE
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {allOnlinePlayers.length === 0 && (
                            <p className="text-xs text-slate-400 text-center py-6 font-semibold">
                                Hiện chỉ có bạn đang online trong thế giới Osaka. Mở thêm tab hoặc rủ bạn bè vào chơi cùng để gặp nhau, kết bạn LINE và bật Mic nói chuyện trực tiếp nhé!
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default JapanOnlineSocialModal;
