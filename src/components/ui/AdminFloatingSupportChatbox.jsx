import React, { useState, useEffect, useRef } from 'react';
import { db, auth, appId } from '../../config/firebase';
import { collection, addDoc, onSnapshot, serverTimestamp, setDoc, doc, query, where, getDoc, updateDoc } from 'firebase/firestore';
import { MessageSquare, X, Send, Image as ImageIcon, Loader2, ChevronLeft, CornerUpLeft, Smile } from 'lucide-react';
import { resolveSupportThreadUserActivity, isUserOnline, formatChatLastActive } from '../../utils/userActivityHelper';

// Image compression utility
const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.7) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
};

const AdminFloatingSupportChatbox = ({ currentUserId }) => {
    const [isOpen, setIsOpen] = useState(false);

    // Listen to global event from Sidebar to open Chatbox with Admin
    useEffect(() => {
        const handleOpenAdminChat = () => setIsOpen(true);
        window.addEventListener('open-admin-chat', handleOpenAdminChat);
        return () => window.removeEventListener('open-admin-chat', handleOpenAdminChat);
    }, []);

    const [threads, setThreads] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [replyText, setReplyText] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [sending, setSending] = useState(false);
    const [loadingThreads, setLoadingThreads] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const [replyingTo, setReplyingTo] = useState(null);
    const [activeReactionPicker, setActiveReactionPicker] = useState(null);
    const [activePreviewImage, setActivePreviewImage] = useState(null);
    const [userStatsMap, setUserStatsMap] = useState({});
    const [, setRelativeTimeTick] = useState(0);

    // Refresh relative "Hoạt động ... trước" labels every 30s while chatbox is open
    useEffect(() => {
        if (!isOpen) return;
        const timer = setInterval(() => {
            setRelativeTimeTick((prev) => prev + 1);
        }, 30000);
        return () => clearInterval(timer);
    }, [isOpen]);

    const handleReact = async (msgId, emoji) => {
        try {
            if (!selectedUserId) return;
            const chatPath = `artifacts/${appId}/forum/support_chat_${selectedUserId}/comments`;
            const msgRef = doc(db, chatPath, msgId);
            const msg = messages.find(m => m.id === msgId);
            const currentReactions = msg?.reactions || {};
            const newReactions = { ...currentReactions };

            const reactorId = currentUserId || 'admin';
            if (newReactions[reactorId] === emoji) {
                delete newReactions[reactorId];
            } else {
                newReactions[reactorId] = emoji;
            }

            await updateDoc(msgRef, { reactions: newReactions });
        } catch (e) {
            console.error("Error setting reaction:", e);
        }
    };

    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const textareaRef = useRef(null);

    // Auto-resize textarea height
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [replyText]);

    // Scroll to bottom on open or user select
    useEffect(() => {
        if (isOpen && selectedUserId) {
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }
    }, [isOpen, selectedUserId]);

    // Real-time threads subscription
    useEffect(() => {
        if (!db || !isOpen) return;

        setLoadingThreads(true);
        const safetyTimer = setTimeout(() => {
            setLoadingThreads(false);
        }, 1800);

        const q = query(
            collection(db, `artifacts/${appId}/forum`),
            where('isSupportChat', '==', true)
        );

        const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
            clearTimeout(safetyTimer);
            const threadList = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                const resolvedUserId = data.userId || (docSnap.id.startsWith('support_chat_') ? docSnap.id.replace('support_chat_', '') : docSnap.id);
                return {
                    id: docSnap.id,
                    userId: resolvedUserId,
                    displayName: data.senderName || 'Người dùng ẩn danh',
                    email: data.email || '',
                    lastMessage: {
                        text: data.text || '',
                        createdAt: data.updatedAt || data.createdAt || null,
                        isAdmin: Boolean(data.isAdminReply)
                    },
                    isAdminReply: Boolean(data.isAdminReply),
                    updatedAt: data.updatedAt || null,
                    createdAt: data.createdAt || null,
                    hasUnreadAdmin: !!data.hasUnreadAdmin,
                    hasUnreadUser: !!data.hasUnreadUser,
                    userLastActive: data.userLastActive || null
                };
            });

            // Sort threads by last activity descending
            threadList.sort((a, b) => {
                const aTime = a.lastMessage.createdAt?.toDate ? a.lastMessage.createdAt.toDate().getTime() : (a.lastMessage.createdAt || 0);
                const bTime = b.lastMessage.createdAt?.toDate ? b.lastMessage.createdAt.toDate().getTime() : (b.lastMessage.createdAt || 0);
                return bTime - aTime;
            });

            setThreads(threadList);
            setLoadingThreads(false);
        }, (error) => {
            clearTimeout(safetyTimer);
            console.error("Error loading threads in admin floating box:", error);
            setLoadingThreads(false);
        });

        return () => {
            clearTimeout(safetyTimer);
            unsubscribe();
        };
    }, [isOpen]);

    // Sync public userStats activity timestamps for all threads while chatbox is open
    const threadUserIdsKey = threads.map((t) => t.userId).filter(Boolean).sort().join('|');
    useEffect(() => {
        if (!db || !isOpen || !threadUserIdsKey) return;
        let cancelled = false;
        const userIds = threadUserIdsKey.split('|').filter(Boolean);

        const loadThreadUserStats = async () => {
            const entries = await Promise.all(
                userIds.map(async (uid) => {
                    try {
                        const snap = await getDoc(doc(db, `artifacts/${appId}/public/data/userStats`, uid));
                        return snap.exists() ? [uid, snap.data()] : null;
                    } catch (_) {
                        return null;
                    }
                })
            );
            if (cancelled) return;
            const patch = {};
            for (const entry of entries) {
                if (entry) patch[entry[0]] = entry[1];
            }
            if (Object.keys(patch).length > 0) {
                setUserStatsMap((prev) => ({ ...prev, ...patch }));
            }
        };

        loadThreadUserStats();
        return () => {
            cancelled = true;
        };
    }, [isOpen, threadUserIdsKey]);

    // Real-time subscription to the currently selected user's public userStats (matches Admin User List)
    useEffect(() => {
        if (!db || !isOpen || !selectedUserId) return;
        const statsRef = doc(db, `artifacts/${appId}/public/data/userStats`, selectedUserId);
        const unsubscribe = onSnapshot(statsRef, (snap) => {
            if (!snap.exists()) return;
            const data = snap.data();
            setUserStatsMap((prev) => ({
                ...prev,
                [selectedUserId]: data
            }));
        }, () => {
            // silent fallback to thread activity
        });
        return () => unsubscribe();
    }, [isOpen, selectedUserId]);

    // Unread count for floating badge (loaded in background if logged in)
    useEffect(() => {
        if (!db) return;
        const q = query(
            collection(db, `artifacts/${appId}/forum`),
            where('isSupportChat', '==', true)
        );
        const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
            const threadList = snapshot.docs.map(doc => doc.data());
            const unreads = threadList.filter(t => t.hasUnreadAdmin).length;
            // Document title notifier or local badge update
        });
        return () => unsubscribe();
    }, []);

    // Real-time messages subscription for selected user
    useEffect(() => {
        if (!selectedUserId || !db || !isOpen) {
            setMessages([]);
            return;
        }

        setLoadingMessages(true);
        const safetyTimer = setTimeout(() => {
            setLoadingMessages(false);
        }, 1800);

        const q = collection(db, `artifacts/${appId}/forum/support_chat_${selectedUserId}/comments`);

        const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
            clearTimeout(safetyTimer);
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Sort messages chronological
            list.sort((a, b) => {
                const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt || 0);
                const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt || 0);
                return aTime - bTime;
            });

            setMessages(prev => {
                const isFirstLoad = prev.length === 0;
                const hasNewMessages = list.length > prev.length;
                if (isFirstLoad) {
                    setTimeout(() => {
                        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
                    }, 50);
                } else if (hasNewMessages) {
                    setTimeout(() => {
                        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                }
                return list;
            });
            setLoadingMessages(false);
        }, (error) => {
            clearTimeout(safetyTimer);
            console.error("Error loading messages for user:", selectedUserId, error);
            setLoadingMessages(false);
        });

        return () => {
            clearTimeout(safetyTimer);
            unsubscribe();
        };
    }, [selectedUserId, isOpen]);

    // Mark messages as read when admin enters chat
    useEffect(() => {
        if (isOpen && selectedUserId && db) {
            const markAsRead = async () => {
                try {
                    const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${selectedUserId}`);
                    await setDoc(statusDocRef, {
                        hasUnreadAdmin: false
                    }, { merge: true });
                } catch (e) {
                    console.error("Error marking thread as read:", e);
                }
            };
            markAsRead();
        }
    }, [isOpen, selectedUserId]);

    // Heartbeat to update admin presence when chat is open
    useEffect(() => {
        if (!isOpen || !selectedUserId || !db) return;
        const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${selectedUserId}`);
        const updateAdminPresence = async () => {
            try {
                const { setDoc, serverTimestamp } = await import('firebase/firestore');
                await setDoc(statusDocRef, {
                    adminLastActive: serverTimestamp()
                }, { merge: true });
            } catch (e) {
                // silent
            }
        };

        updateAdminPresence();
        const interval = setInterval(updateAdminPresence, 45000); // 45s heartbeat
        return () => clearInterval(interval);
    }, [isOpen, selectedUserId]);

    // Handle image select
    const handleImageSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            alert('Hình ảnh quá lớn! Vui lòng chọn ảnh nhỏ hơn 2 MB.');
            return;
        }

        setLoadingMessages(true);
        try {
            const compressed = await compressImage(file);
            setSelectedImage(compressed);
        } catch (error) {
            console.error("Error processing image:", error);
            alert("Lỗi khi xử lý hình ảnh.");
        } finally {
            setLoadingMessages(false);
        }
    };

    // Handle paste event (Ctrl+V)
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (!file) continue;

                if (file.size > 2 * 1024 * 1024) {
                    alert('Hình ảnh dán quá lớn! Vui lòng chọn ảnh nhỏ hơn 2 MB.');
                    return;
                }

                setLoadingMessages(true);
                try {
                    const compressed = await compressImage(file);
                    setSelectedImage(compressed);
                } catch (error) {
                    console.error("Error processing pasted image:", error);
                } finally {
                    setLoadingMessages(false);
                }
                e.preventDefault();
                break;
            }
        }
    };

    // Send Reply
    const handleSendReply = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if ((!replyText.trim() && !selectedImage) || sending || !selectedUserId) return;

        setSending(true);
        const textToSend = replyText.trim();
        const imageToSend = selectedImage;

        const replyToPayload = replyingTo ? {
            senderName: replyingTo.senderName,
            text: replyingTo.text || '',
            imageUrl: replyingTo.imageUrl || null
        } : null;

        if (textareaRef.current) {
            textareaRef.current.style.height = '36px';
        }
        setReplyText('');
        setSelectedImage(null);
        setReplyingTo(null);

        const actualSenderId = auth?.currentUser?.uid || currentUserId || 'admin';
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Send timeout')), 7000));

        try {
            const sendPromise = (async () => {
                // Add comment/message to the subcollection
                await addDoc(collection(db, `artifacts/${appId}/forum/support_chat_${selectedUserId}/comments`), {
                    userId: selectedUserId,
                    authorId: actualSenderId,
                    senderId: actualSenderId,
                    senderName: auth?.currentUser?.displayName || 'Ban quản trị QuizKi',
                    text: textToSend,
                    imageUrl: imageToSend || null,
                    isAdmin: true,
                    isSupportChat: true,
                    createdAt: serverTimestamp(),
                    replyTo: replyToPayload
                });

                // Update status doc
                const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${selectedUserId}`);
                await setDoc(statusDocRef, {
                    isSupportChat: true,
                    userId: selectedUserId,
                    authorId: selectedUserId,
                    text: textToSend,
                    isAdminReply: true,
                    hasUnreadUser: true,
                    hasUnreadAdmin: false,
                    adminLastActive: serverTimestamp(),
                    updatedAt: serverTimestamp()
                }, { merge: true });
            })();

            await Promise.race([sendPromise, timeoutPromise]);
        } catch (error) {
            console.error("Error sending admin reply floating:", error);
            if (error?.message !== 'Send timeout') {
                setReplyText(textToSend);
                setSelectedImage(imageToSend);
                alert("Lỗi khi gửi phản hồi: " + (error?.message || ''));
            }
        } finally {
            setSending(false);
        }
    };

    const unreadCount = threads.filter(t => t.hasUnreadAdmin).length;
    const selectedThread = threads.find(t => t.userId === selectedUserId);

    return (
        <>
            {/* Admin Chatbox Container - Anchored beside Sidebar menu */}
            {isOpen && (() => {
                const selectedUserActivityMs = selectedThread
                    ? resolveSupportThreadUserActivity(selectedThread, userStatsMap[selectedThread.userId])
                    : 0;
                const selectedUserOnline = isUserOnline(selectedUserActivityMs);
                return (
                    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 sm:right-auto sm:left-4 lg:bottom-4 lg:left-68 z-55 w-auto sm:w-[400px] max-w-[calc(100vw-24px)] h-[500px] sm:h-[550px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden animate-fade-in font-sans">

                        {/* Duolingo Header */}
                        <div className="bg-emerald-500 dark:bg-emerald-600 border-b-4 border-emerald-700/80 px-4 py-3.5 flex items-center justify-between text-white shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                {selectedUserId ? (
                                    <button
                                        onClick={() => setSelectedUserId(null)}
                                        className="w-9 h-9 rounded-2xl bg-white/20 hover:bg-white/30 border-b-2 border-black/15 active:translate-y-0.5 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                                        title="Quay lại danh sách"
                                    >
                                        <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                                    </button>
                                ) : (
                                    <div className="w-10 h-10 rounded-2xl bg-white/20 border-2 border-white/25 border-b-3 border-b-black/15 flex items-center justify-center shrink-0">
                                        <MessageSquare className="w-5 h-5 text-white stroke-[2.3]" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-sm font-black tracking-tight leading-none truncate flex items-center gap-2">
                                        <span className="truncate">{selectedThread ? selectedThread.displayName : 'Admin Hỗ trợ'}</span>
                                        {selectedThread && (
                                            <span className={`w-2 h-2 rounded-full shrink-0 ${selectedUserOnline ? 'bg-lime-200 ring-2 ring-white/40 animate-pulse' : 'bg-white/45'}`} />
                                        )}
                                    </h3>
                                    <p className="text-[11px] text-emerald-50 font-bold mt-1 truncate">
                                        {selectedThread
                                            ? `${selectedUserOnline ? 'Đang online' : formatChatLastActive(selectedUserActivityMs)} · ${selectedThread.email || 'N/A'}`
                                            : `${threads.length} hội thoại${unreadCount > 0 ? ` · ${unreadCount} chưa đọc` : ''}`}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 border-b-2 border-black/15 active:translate-y-0.5 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                                title="Đóng hộp chat"
                            >
                                <X className="w-4 h-4 stroke-[2.5]" />
                            </button>
                        </div>

                        {/* Content Area */}
                        {!selectedUserId ? (
                            /* Thread List View (Duolingo tactile cards) */
                            <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-2.5 space-y-2 support-chat-scrollbar">
                                {loadingThreads ? (
                                    <div className="h-full flex items-center justify-center">
                                        <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                                    </div>
                                ) : threads.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2.5">
                                        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-500">
                                            <MessageSquare className="w-7 h-7" />
                                        </div>
                                        <p className="text-sm font-black text-slate-700 dark:text-slate-200">Chưa có tin nhắn hỗ trợ</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[230px] leading-relaxed">
                                            Tất cả yêu cầu và báo lỗi từ học viên sẽ xuất hiện tại đây khi họ bắt đầu gửi tin nhắn.
                                        </p>
                                    </div>
                                ) : (
                                    threads.map((thread, tIdx) => {
                                        const needsReply = thread.hasUnreadAdmin;
                                        const timeStr = thread.lastMessage.createdAt?.toDate
                                            ? thread.lastMessage.createdAt.toDate().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                                            : '';
                                        const threadActivityMs = resolveSupportThreadUserActivity(thread, userStatsMap[thread.userId]);
                                        const isOnlineThread = isUserOnline(threadActivityMs);
                                        const avatarStyles = [
                                            'bg-sky-100 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800 text-sky-600 dark:text-sky-300',
                                            'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300',
                                            'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-300'
                                        ];
                                        const avatarTone = avatarStyles[tIdx % avatarStyles.length];
                                        return (
                                            <div
                                                key={thread.userId}
                                                onClick={() => setSelectedUserId(thread.userId)}
                                                className={`p-3 rounded-2xl border-2 border-b-4 active:translate-y-0.5 active:border-b-2 cursor-pointer transition-all flex items-center gap-3 relative ${needsReply
                                                    ? 'bg-sky-50/90 dark:bg-sky-950/30 border-sky-300 dark:border-sky-700'
                                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600'
                                                    }`}
                                            >
                                                <div className="relative flex-shrink-0">
                                                    <div className={`w-10 h-10 rounded-2xl border-2 border-b-3 flex items-center justify-center font-black text-sm ${avatarTone}`}>
                                                        {(thread.displayName || '?')[0].toUpperCase()}
                                                    </div>
                                                    {isOnlineThread && (
                                                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900" title="Online" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2 mb-0.5">
                                                        <p className="font-black text-xs text-slate-800 dark:text-white truncate">
                                                            {thread.displayName}
                                                        </p>
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            {needsReply && (
                                                                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-500 text-white">
                                                                    Mới
                                                                </span>
                                                            )}
                                                            {timeStr && (
                                                                <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">
                                                                    {timeStr}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <p className={`text-xs truncate ${needsReply ? 'text-slate-900 dark:text-slate-100 font-bold' : 'text-slate-500 dark:text-slate-400 font-medium'}`}>
                                                        {thread.lastMessage.isAdmin ? 'Bạn: ' : ''}{thread.lastMessage.text || '[Hình ảnh]'}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        ) : (
                            /* Message Stream View */
                            <>
                                <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 bg-slate-50 dark:bg-slate-950 space-y-3 support-chat-scrollbar">
                                    {loadingMessages ? (
                                        <div className="h-full flex items-center justify-center">
                                            <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                                        </div>
                                    ) : (() => {
                                        const lastAdminMsgIndex = [...messages].reverse().findIndex(msg => msg.isAdmin);
                                        const actualLastAdminMsgIndex = lastAdminMsgIndex !== -1 ? messages.length - 1 - lastAdminMsgIndex : -1;
                                        return messages.map((msg, index) => {
                                            const isSelf = msg.isAdmin;
                                            const isLastAdminMsg = index === actualLastAdminMsgIndex;
                                            const dateObj = msg.createdAt?.toDate ? msg.createdAt.toDate() : (msg.createdAt ? new Date(msg.createdAt) : null);
                                            const formattedTime = dateObj ? dateObj.toLocaleString('vi-VN', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric'
                                            }) : '';
                                            return (
                                                <div
                                                    key={msg.id || index}
                                                    className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'} mb-2.5`}
                                                >
                                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold mb-1 px-1">
                                                        {isSelf ? 'Ban quản trị' : selectedThread?.displayName}
                                                        {formattedTime && <span className="font-semibold text-slate-400 dark:text-slate-500 ml-1.5">{formattedTime}</span>}
                                                    </span>
                                                    <div className="flex items-center gap-2 max-w-[86%] group relative">
                                                        {isSelf && (
                                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 relative">
                                                                {activeReactionPicker === msg.id && (
                                                                    <div className="absolute bottom-full mb-1.5 left-0 flex items-center gap-1 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 shadow-xl rounded-full px-2.5 py-1 z-30 flex-row">
                                                                        {['👍', '❤️', '😂', '😮', '😢', '😠'].map(emoji => (
                                                                            <button
                                                                                key={emoji}
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    handleReact(msg.id, emoji);
                                                                                    setActiveReactionPicker(null);
                                                                                }}
                                                                                className="text-base hover:scale-125 transition-transform duration-100 p-0.5 cursor-pointer"
                                                                            >
                                                                                {emoji}
                                                                            </button>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setActiveReactionPicker(activeReactionPicker === msg.id ? null : msg.id)}
                                                                    className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-amber-500 transition-colors cursor-pointer"
                                                                    title="Bày tỏ cảm xúc"
                                                                >
                                                                    <Smile className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setReplyingTo({ id: msg.id, senderName: msg.isAdmin ? 'Ban quản trị' : (selectedThread?.displayName || 'Người dùng'), text: msg.text, imageUrl: msg.imageUrl })}
                                                                    className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-sky-500 transition-colors cursor-pointer"
                                                                    title="Trả lời"
                                                                >
                                                                    <CornerUpLeft className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        )}

                                                        <div
                                                            className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium relative ${isSelf
                                                                ? 'bg-sky-500 text-white rounded-tr-sm border-2 border-sky-500 border-b-4 border-b-sky-700 shadow-xs'
                                                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-950 shadow-xs'
                                                                }`}
                                                        >
                                                            {msg.replyTo && (
                                                                <div className={`mb-2 text-[10px] rounded-xl px-2.5 py-1.5 max-w-[220px] truncate border-l-3 ${isSelf
                                                                    ? 'bg-black/15 text-sky-50 border-white/75'
                                                                    : 'bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-emerald-500'
                                                                    }`}>
                                                                    <span className={`font-black mr-1 ${isSelf ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                                                        {msg.replyTo.senderName}:
                                                                    </span>
                                                                    {msg.replyTo.text || '[Hình ảnh]'}
                                                                </div>
                                                            )}

                                                            {msg.text && <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>}

                                                            {msg.imageUrl && (
                                                                <div className="mt-2 rounded-xl overflow-hidden max-w-[205px] border-2 border-black/10 dark:border-white/10">
                                                                    <img
                                                                        src={msg.imageUrl}
                                                                        alt="Đính kèm"
                                                                        className="w-full h-auto object-cover max-h-40 cursor-zoom-in hover:opacity-95 transition-opacity"
                                                                        onClick={() => setActivePreviewImage(msg.imageUrl)}
                                                                    />
                                                                </div>
                                                            )}

                                                            {/* Reactions Display */}
                                                            {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                                                <div className={`absolute -bottom-3 ${isSelf ? 'right-2' : 'left-2'} bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 shadow-xs rounded-full px-2 py-0.5 flex items-center gap-0.5 text-[10px] z-10 select-none`}>
                                                                    {Array.from(new Set(Object.values(msg.reactions))).map((emoji, idx) => (
                                                                        <span key={idx}>{emoji}</span>
                                                                    ))}
                                                                    {Object.keys(msg.reactions).length > 1 && (
                                                                        <span className="text-slate-500 dark:text-slate-300 font-black ml-0.5">{Object.keys(msg.reactions).length}</span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {!isSelf && (
                                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 relative">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setReplyingTo({ id: msg.id, senderName: msg.isAdmin ? 'Ban quản trị' : (selectedThread?.displayName || 'Người dùng'), text: msg.text, imageUrl: msg.imageUrl })}
                                                                    className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-sky-500 transition-colors cursor-pointer"
                                                                    title="Trả lời"
                                                                >
                                                                    <CornerUpLeft className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setActiveReactionPicker(activeReactionPicker === msg.id ? null : msg.id)}
                                                                    className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-amber-500 transition-colors cursor-pointer"
                                                                    title="Bày tỏ cảm xúc"
                                                                >
                                                                    <Smile className="w-3.5 h-3.5" />
                                                                </button>
                                                                {activeReactionPicker === msg.id && (
                                                                    <div className="absolute bottom-full mb-1.5 right-0 flex items-center gap-1 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 shadow-xl rounded-full px-2.5 py-1 z-30 flex-row">
                                                                        {['👍', '❤️', '😂', '😮', '😢', '😠'].map(emoji => (
                                                                            <button
                                                                                key={emoji}
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    handleReact(msg.id, emoji);
                                                                                    setActiveReactionPicker(null);
                                                                                }}
                                                                                className="text-base hover:scale-125 transition-transform duration-100 p-0.5 cursor-pointer"
                                                                            >
                                                                                {emoji}
                                                                            </button>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    {isSelf && isLastAdminMsg && (
                                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 mr-1">
                                                            {selectedThread?.hasUnreadUser ? '✓ Đã gửi' : '✓✓ Đã đọc'}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        });
                                    })()}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Image Attachment Preview */}
                                {selectedImage && (
                                    <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800/90 border-t-2 border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <img src={selectedImage} className="w-12 h-12 object-cover rounded-xl border-2 border-slate-200 dark:border-slate-700" alt="Preview" />
                                            <span className="text-xs text-slate-600 dark:text-slate-300 font-bold">Đã chọn 1 ảnh đính kèm</span>
                                        </div>
                                        <button
                                            onClick={() => setSelectedImage(null)}
                                            className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-xl cursor-pointer transition"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}

                                {/* Reply Quoted Preview */}
                                {replyingTo && (
                                    <div className="px-3.5 py-2.5 bg-sky-50/80 dark:bg-slate-800 border-t-2 border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs animate-slide-up">
                                        <div className="flex-1 min-w-0 border-l-4 border-emerald-500 pl-2.5">
                                            <p className="font-black text-emerald-600 dark:text-emerald-400 leading-none mb-1 text-[10px] uppercase tracking-wider">
                                                Đang trả lời {replyingTo.senderName}
                                            </p>
                                            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                                                {replyingTo.text || '[Hình ảnh]'}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setReplyingTo(null)}
                                            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer ml-2"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}

                                {/* Duolingo Input Panel */}
                                <form onSubmit={handleSendReply} className="p-3 bg-white dark:bg-slate-900 border-t-2 border-slate-200 dark:border-slate-800 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 border-2 border-b-4 border-slate-200 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 text-slate-500 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 flex items-center justify-center transition-all cursor-pointer shrink-0"
                                        title="Đính kèm hình ảnh"
                                    >
                                        <ImageIcon className="w-4.5 h-4.5" />
                                    </button>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleImageSelect}
                                        accept="image/*"
                                        className="hidden"
                                    />

                                    <textarea
                                        ref={textareaRef}
                                        rows={1}
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendReply(e);
                                            }
                                        }}
                                        onPaste={handlePaste}
                                        className="flex-1 py-2.5 px-3.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:border-sky-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 resize-none max-h-[120px] min-h-[40px] leading-relaxed scrollbar-hide transition-colors"
                                        placeholder="Nhập nội dung tin nhắn..."
                                    />

                                    <button
                                        type="submit"
                                        disabled={(!replyText.trim() && !selectedImage) || sending}
                                        className="w-10 h-10 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
                                    >
                                        {sending ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Send className="w-4 h-4" />
                                        )}
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                )
            })()}

            {/* Fullscreen Image Preview Modal */}
            {activePreviewImage && (
                <div
                    className="fixed inset-0 bg-black/85 z-99 flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
                    onClick={() => setActivePreviewImage(null)}
                >
                    <button
                        onClick={() => setActivePreviewImage(null)}
                        className="absolute top-4 right-4 p-2 text-white/80 hover:text-white bg-black/45 hover:bg-black/60 rounded-full transition-all cursor-pointer"
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <img
                        src={activePreviewImage}
                        alt="Zoomed"
                        className="max-w-[95vw] max-h-[85vh] object-contain rounded-lg shadow-2xl transition-transform duration-300 ease-out"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </>
    );
};

export default AdminFloatingSupportChatbox;
