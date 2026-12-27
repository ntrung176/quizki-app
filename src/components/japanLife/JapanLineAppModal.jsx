import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    X, MessageCircle, Users, Receipt, Send, ChevronLeft, UserPlus, Check,
    Navigation, Volume2, Eye, EyeOff, Trash2, CheckCircle2, Clock, Swords
} from 'lucide-react';
import FuriganaText from '../ui/FuriganaText';
import {
    buildNpcLineThreads,
    LINE_QUICK_STICKERS,
    subscribeLineDm,
    sendLineDm,
} from '../../services/japanLifeLineService';
import { UTILITY_BILLS_CATALOG, getTodayGarbageRule, isBillPaidForCycle } from '../../data/japanLifeEconomyData';
import { playGameAiVoice, playLineMessagePing } from '../../services/japanLifeAudioEngine';

/**
 * Authentic Japanese LINE Mobile App inside Tadaima Kansai 3D
 * - Official Japanese notifications from Tenchō Saito, Hikari School, Rakuten Mobile,
 *   Kansai Electric/Water/Gas Utilities, and Landlord Tanaka (Osaka Garbage Schedule)
 * - Add Online QuizKi Players as LINE Friends & Real-Time 1-on-1 DM Chat
 * - Quick Utility Bills & Daily Garbage Chore Dashboard
 * Strictly zero purple/violet/indigo palette (Emerald/Teal/Sky/Amber/Slate).
 */
const JapanLineAppModal = ({
    gameState,
    localUid,
    localName = 'Bạn',
    allOnlinePlayers = [],
    initialThreadId = null,
    soundEnabled = true,
    onAddFriend,
    onChallengeDuel,
    onJumpToAction,
    onTeleportToPlayer,
    onClose,
}) => {
    const [activeTab, setActiveTab] = useState('chats'); // 'chats' | 'friends' | 'bills'
    const [selectedThread, setSelectedThread] = useState(null); // { id, isNpc, ... }
    const [showVi, setShowVi] = useState(false); // Default OFF Vietnamese translation!
    const [dmMessages, setDmMessages] = useState([]);
    const [dmInput, setDmInput] = useState('');
    const dmEndRef = useRef(null);

    const npcThreads = useMemo(() => buildNpcLineThreads(gameState), [gameState]);
    const friends = useMemo(() => gameState?.lineFriends || [], [gameState?.lineFriends]);
    const friendUidSet = useMemo(() => new Set(friends.map((f) => f.uid)), [friends]);
    const paidMap = gameState?.utilityBillsPaid || {};
    const trashRule = useMemo(() => getTodayGarbageRule(gameState?.day || 1), [gameState?.day]);

    // Auto-select initial friend/NPC thread if requested
    useEffect(() => {
        if (!initialThreadId) return;
        const npc = npcThreads.find((t) => t.id === initialThreadId);
        if (npc) {
            setSelectedThread(npc);
            setActiveTab('chats');
            return;
        }
        const fr = friends.find((f) => f.uid === initialThreadId);
        if (fr) {
            setSelectedThread({ id: fr.uid, isNpc: false, uid: fr.uid, name: fr.name, day: fr.day });
            setActiveTab('chats');
        }
    }, [initialThreadId, npcThreads, friends]);

    // Live subscribe to 1-on-1 DM when a Friend thread is open
    useEffect(() => {
        if (!selectedThread || selectedThread.isNpc) {
            setDmMessages([]);
            return undefined;
        }
        let prevCount = 0;
        const unsub = subscribeLineDm({
            localUid,
            peerUid: selectedThread.uid,
            onMessages: (list) => {
                if (list.length > prevCount && prevCount > 0) {
                    const last = list[list.length - 1];
                    if (last?.fromUid !== localUid && soundEnabled) {
                        playLineMessagePing();
                    }
                }
                prevCount = list.length;
                setDmMessages(list);
            },
        });
        return unsub;
    }, [selectedThread, localUid, soundEnabled]);

    useEffect(() => {
        dmEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [dmMessages.length, selectedThread?.id]);

    const handleSendDm = async (customText = null) => {
        const text = customText ?? dmInput;
        if (!text.trim() || !selectedThread || selectedThread.isNpc) return;
        if (!customText) setDmInput('');
        if (soundEnabled) playLineMessagePing();
        await sendLineDm({
            localUid,
            localName,
            peerUid: selectedThread.uid,
            text,
        });
    };

    const unpaidBillsCount = UTILITY_BILLS_CATALOG.filter((b) => !isBillPaidForCycle(paidMap, b.id, gameState?.day || 1)).length;

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fade-in">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 shadow-2xl overflow-hidden flex flex-col h-[84dvh] max-h-[680px]">
                {/* Authentic LINE Green App Top Bar */}
                <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        {selectedThread ? (
                            <button
                                type="button"
                                onClick={() => setSelectedThread(null)}
                                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                        ) : (
                            <span className="w-8 h-8 rounded-2xl bg-white text-emerald-600 font-black text-xs flex items-center justify-center shadow-xs shrink-0">
                                LINE
                            </span>
                        )}
                        <div className="min-w-0">
                            <h3 className="text-sm font-black truncate">
                                {selectedThread ? selectedThread.name : 'LINE • Osaka Life'}
                            </h3>
                            <p className="text-[10px] text-emerald-100 font-bold truncate">
                                {selectedThread
                                    ? (selectedThread.isNpc ? selectedThread.roleLabel : 'Nhắn tin trực tiếp 1-1')
                                    : `${allOnlinePlayers.length + 1} người online toàn game • ${friends.length} bạn bè`}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        {selectedThread?.isNpc && (
                            <button
                                type="button"
                                onClick={() => setShowVi((v) => !v)}
                                className="px-2 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                {showVi ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                {showVi ? 'Ẩn dịch' : 'Dịch'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* MAIN BODY: Either Active Thread Conversation OR Tab List */}
                {selectedThread ? (
                    <div className="flex-1 flex flex-col min-h-0 bg-sky-50/70 dark:bg-slate-950">
                        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                            {selectedThread.isNpc ? (
                                <>
                                    {selectedThread.messages.map((m) => (
                                        <div key={m.id} className="flex items-start gap-2">
                                            <span className={`w-8 h-8 rounded-full ${selectedThread.badgeColor} text-white flex items-center justify-center text-base shrink-0 shadow-xs`}>
                                                {selectedThread.avatar}
                                            </span>
                                            <div className="max-w-[82%] space-y-1">
                                                <div className="p-2.5 rounded-2xl rounded-tl-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-1">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="text-xs font-japanese font-bold text-slate-900 dark:text-white leading-loose">
                                                            <FuriganaText text={m.ja} compact />
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => playGameAiVoice(m.ja, selectedThread.id === 'npc_tencho' ? 'male' : 'female')}
                                                            className="p-1 rounded-lg bg-sky-50 dark:bg-slate-700 text-sky-600 dark:text-sky-300 cursor-pointer shrink-0"
                                                            title="Nghe tin nhắn"
                                                        >
                                                            <Volume2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                    {showVi && (
                                                        <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold border-t border-slate-100 dark:border-slate-700 pt-1">
                                                            {m.vi}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="text-[9px] text-slate-400 font-mono pl-1">{m.time}</span>
                                            </div>
                                        </div>
                                    ))}

                                    {selectedThread.action && (
                                        <div className="pt-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onClose();
                                                    onJumpToAction?.(selectedThread.action);
                                                }}
                                                className="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                                            >
                                                <Navigation className="w-3.5 h-3.5" />
                                                {selectedThread.action.label}
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    {dmMessages.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-10 font-semibold">
                                            Hai bạn đã kết bạn trên LINE! Gửi lời chào tiếng Nhật hoặc sticker cho {selectedThread.name} nhé!
                                        </p>
                                    ) : (
                                        dmMessages.map((m) => {
                                            const isMine = m.fromUid === localUid;
                                            return (
                                                <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                                                    <div
                                                        className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs font-semibold shadow-xs break-words ${
                                                            isMine
                                                                ? 'bg-emerald-500 text-white rounded-br-sm'
                                                                : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                                                        }`}
                                                    >
                                                        {m.text}
                                                    </div>
                                                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 px-1">
                                                        {isMine ? '既読 ' : ''}
                                                        {new Date(m.createdAt || Date.now()).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={dmEndRef} />
                                </>
                            )}
                        </div>

                        {/* Friend DM Quick Stickers + Input */}
                        {!selectedThread.isNpc && (
                            <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
                                <div className="px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 dark:border-slate-800">
                                    {LINE_QUICK_STICKERS.map((st) => (
                                        <button
                                            key={st.id}
                                            type="button"
                                            onClick={() => handleSendDm(`${st.emoji} ${st.text}`)}
                                            title={st.vi}
                                            className="px-2 py-1 rounded-xl bg-emerald-50 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-slate-700 border border-emerald-200 dark:border-slate-700 text-[10px] font-black text-emerald-800 dark:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
                                        >
                                            {st.emoji} <span className="font-japanese">{st.text}</span>
                                        </button>
                                    ))}
                                </div>
                                <form
                                    onSubmit={(e) => { e.preventDefault(); handleSendDm(); }}
                                    className="p-2.5 flex items-center gap-2"
                                >
                                    <input
                                        type="text"
                                        value={dmInput}
                                        onChange={(e) => setDmInput(e.target.value)}
                                        maxLength={200}
                                        placeholder={`Nhắn LINE tới ${selectedThread.name}...`}
                                        className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                                    />
                                    <button
                                        type="submit"
                                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Tab Contents */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50 dark:bg-slate-950">
                            {activeTab === 'chats' && (
                                <>
                                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                                        📢 Thông báo chính thức (Nhật Bản)
                                    </p>
                                    {npcThreads.map((t) => {
                                        const last = t.messages[t.messages.length - 1];
                                        return (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() => setSelectedThread(t)}
                                                className="w-full p-2.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-emerald-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-left cursor-pointer transition-colors"
                                            >
                                                <span className={`w-10 h-10 rounded-full ${t.badgeColor} text-white flex items-center justify-center text-lg shrink-0 shadow-xs`}>
                                                    {t.avatar}
                                                </span>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-xs font-black text-slate-900 dark:text-white truncate">{t.name}</span>
                                                        <span className="text-[10px] text-slate-400 font-mono shrink-0">{t.lastTime}</span>
                                                    </div>
                                                    <p className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                        {last?.ja}
                                                    </p>
                                                </div>
                                                {t.unread > 0 && (
                                                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                                                        {t.unread}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}

                                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1 pt-2">
                                        💚 Bạn bè LINE ({friends.length})
                                    </p>
                                    {friends.length === 0 ? (
                                        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                                                Chưa có bạn bè LINE nào. Qua tab <b>Kết bạn</b> để kết bạn với người chơi đang online nhé!
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('friends')}
                                                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-black cursor-pointer"
                                            >
                                                👥 Tìm bạn đang online ({allOnlinePlayers.length})
                                            </button>
                                        </div>
                                    ) : (
                                        friends.map((fr) => {
                                            const livePeer = allOnlinePlayers.find((p) => p.uid === fr.uid);
                                            return (
                                                <button
                                                    key={fr.uid}
                                                    type="button"
                                                    onClick={() => setSelectedThread({ id: fr.uid, isNpc: false, uid: fr.uid, name: fr.name, day: fr.day })}
                                                    className="w-full p-2.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-emerald-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="relative">
                                                            <span className="w-10 h-10 rounded-full bg-sky-500 text-white font-black text-sm flex items-center justify-center">
                                                                {(fr.name || 'U').slice(0, 1).toUpperCase()}
                                                            </span>
                                                            {livePeer && (
                                                                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">{fr.name}</p>
                                                            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
                                                                {livePeer ? `🟢 Online tại ${livePeer.zoneName || livePeer.zoneId}` : `Ngày ${fr.day || 1} • Nhấn để nhắn LINE`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <span
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onClose();
                                                                onChallengeDuel?.({ uid: fr.uid, name: fr.name, day: fr.day });
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    e.stopPropagation();
                                                                    onClose();
                                                                    onChallengeDuel?.({ uid: fr.uid, name: fr.name, day: fr.day });
                                                                }
                                                            }}
                                                            className="px-2 py-1 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                            title={`Thách đấu SRS 5 câu với ${fr.name}`}
                                                        >
                                                            <Swords className="w-3 h-3" /> Đấu
                                                        </span>
                                                        <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                                                            Nhắn tin
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })
                                    )}
                                </>
                            )}

                            {activeTab === 'friends' && (
                                <>
                                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                                        🌐 Toàn thế giới Osaka đang có <b>{allOnlinePlayers.length + 1}</b> người chơi online (bao gồm bạn). Kết bạn LINE để nhắn tin riêng & tới gặp nhau ngay!
                                    </div>
                                    {allOnlinePlayers.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-8 font-semibold">
                                            Hiện chưa có người chơi nào khác online. Rủ bạn bè vào mục Sống tại Nhật để kết bạn LINE nhé!
                                        </p>
                                    ) : (
                                        allOnlinePlayers.map((p) => {
                                            const isFriend = friendUidSet.has(p.uid);
                                            return (
                                                <div
                                                    key={p.uid}
                                                    className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                                                            🟢 {p.name} <span className="text-[10px] text-slate-400">• Ngày {p.day || 1}</span>
                                                        </p>
                                                        <p className="text-[10px] font-bold text-sky-600 dark:text-sky-400 truncate">
                                                            📍 {p.zoneName || p.zoneId} {p.isRiding ? '• 🛵 Đang chạy xe' : p.isSeated ? '• 🪑 Đang ngồi' : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => { onClose(); onChallengeDuel?.(p); }}
                                                            className="px-2 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                            title={`Thách đấu SRS 5 câu với ${p.name}`}
                                                        >
                                                            <Swords className="w-3 h-3" /> Đấu
                                                        </button>
                                                        {isFriend ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedThread({ id: p.uid, isNpc: false, uid: p.uid, name: p.name, day: p.day });
                                                                    setActiveTab('chats');
                                                                }}
                                                                className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <Check className="w-3 h-3" /> Nhắn
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => onAddFriend?.(p)}
                                                                className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <UserPlus className="w-3 h-3" /> Kết bạn
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => { onClose(); onTeleportToPlayer?.(p); }}
                                                            className="px-2 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-[10px] font-black cursor-pointer"
                                                            title={`Dịch chuyển tới ${p.zoneName || p.zoneId}`}
                                                        >
                                                            ✈️ Gặp
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </>
                            )}

                            {activeTab === 'bills' && (
                                <div className="space-y-3">
                                    {/* Utility Bills Card */}
                                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-black text-slate-900 dark:text-white">
                                                💳 Hóa đơn sinh hoạt (公共料金)
                                            </h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                                unpaidBillsCount === 0
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                            }`}>
                                                {unpaidBillsCount === 0 ? 'Đã đóng hết ✓' : `Còn ${unpaidBillsCount} hóa đơn`}
                                            </span>
                                        </div>
                                        <div className="space-y-1.5">
                                            {UTILITY_BILLS_CATALOG.map((b) => {
                                                const paid = isBillPaidForCycle(paidMap, b.id, gameState?.day || 1);
                                                return (
                                                    <div key={b.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                                        <span className="font-bold text-slate-700 dark:text-slate-200">
                                                            {b.icon} {b.label} <span className="text-[10px] font-japanese text-slate-400">({b.ja.split('（')[0]})</span>
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-black text-amber-600 dark:text-amber-400">¥{b.amountYen.toLocaleString()}</span>
                                                            {paid ? (
                                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                            ) : (
                                                                <Clock className="w-4 h-4 text-rose-500" />
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                onJumpToAction?.({ targetZone: 'konbini', hotspotId: 'kb_utility_bills' });
                                            }}
                                            className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black cursor-pointer"
                                        >
                                            🏪 Tới Konbini 24h Namba thanh toán
                                        </button>
                                    </div>

                                    {/* Today's Garbage Rule Card */}
                                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                                <Trash2 className="w-3.5 h-3.5 text-emerald-500" />
                                                Lịch đổ rác hôm nay ({trashRule.weekdayVi} • {trashRule.weekdayJa})
                                            </h4>
                                            {gameState?.dailyShift?.trashDoneToday ? (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">Đã đổ ✓</span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">Chưa đổ</span>
                                            )}
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                                            <p className="font-black text-emerald-900 dark:text-emerald-200">
                                                {trashRule.bag.icon} {trashRule.bag.label}
                                            </p>
                                            <p className="text-[11px] font-japanese text-emerald-700 dark:text-emerald-300 mt-0.5">
                                                {trashRule.bag.ja}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                onJumpToAction?.({ targetZone: 'trash_yard', hotspotId: 'yard_trash_station' });
                                            }}
                                            className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer"
                                        >
                                            ♻️ Ra Sân Chung Cư & Khu Tập Kết Đổ Rác (ゴミ集積所)
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Authentic LINE Bottom Navigation Bar */}
                        <div className="grid grid-cols-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                            <button
                                type="button"
                                onClick={() => setActiveTab('chats')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
                                    activeTab === 'chats' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                                }`}
                            >
                                <MessageCircle className="w-4 h-4" />
                                <span>Trò chuyện</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('friends')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
                                    activeTab === 'friends' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                                }`}
                            >
                                <Users className="w-4 h-4" />
                                <span>Kết bạn ({allOnlinePlayers.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('bills')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer relative ${
                                    activeTab === 'bills' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                                }`}
                            >
                                <Receipt className="w-4 h-4" />
                                <span>Hóa đơn & Rác</span>
                                {(unpaidBillsCount > 0 || !gameState?.dailyShift?.trashDoneToday) && (
                                    <span className="absolute top-1.5 right-6 w-2 h-2 rounded-full bg-rose-500" />
                                )}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default JapanLineAppModal;
