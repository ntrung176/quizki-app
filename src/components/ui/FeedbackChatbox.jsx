import React, { useState, useEffect, useRef } from 'react';
import { db, auth, appId } from '../../config/firebase';
import { collection, addDoc, onSnapshot, serverTimestamp, setDoc, doc, updateDoc } from 'firebase/firestore'
import { MessageSquare, X, Send, Image as ImageIcon, Loader2, CornerUpLeft, Smile } from 'lucide-react'
import { isUserOnline } from '../../utils/userActivityHelper'

// Hàm nén ảnh về định dạng jpeg chất lượng 0.7 và giới hạn kích thước tối đa 1200px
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

                // Tính toán kích thước mới duy trì tỷ lệ khung hình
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

                // Xuất ảnh sang định dạng JPEG chất lượng thấp hơn
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
};

const FeedbackChatbox = ({ userId, profile, isAdmin }) => {
    const [isOpen, setIsOpen] = useState(false);

    // Listen to global event from Sidebar to open Chatbox with Admin
    useEffect(() => {
        const handleOpenAdminChat = () => setIsOpen(true);
        window.addEventListener('open-admin-chat', handleOpenAdminChat);
        return () => window.removeEventListener('open-admin-chat', handleOpenAdminChat);
    }, []);

    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [selectedImage, setSelectedImage] = useState(null); // base64 string
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [hasNewMessage, setHasNewMessage] = useState(false);
    const [hasUnreadAdmin, setHasUnreadAdmin] = useState(false);
    const [adminLastActive, setAdminLastActive] = useState(null);
    const [, setRelativeTimeTick] = useState(0);

    // Refresh relative admin activity status every 30s while chatbox is open
    useEffect(() => {
        if (!isOpen) return;
        const timer = setInterval(() => {
            setRelativeTimeTick((prev) => prev + 1);
        }, 30000);
        return () => clearInterval(timer);
    }, [isOpen]);

    const isAdminOnline = isUserOnline(adminLastActive);

    const getUnreadCount = () => {
        if (!hasNewMessage) return 0;
        let count = 0;
        for (let i = messages.length - 1; i >= 0; i--) {
            if (messages[i].isAdmin) {
                count++;
            } else {
                break;
            }
        }
        return count;
    };

    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const chatContainerRef = useRef(null);
    const textareaRef = useRef(null);

    // Auto-resize textarea height
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [inputText]);

    const chatPath = `artifacts/${appId}/forum/support_chat_${userId}/comments`;
    const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${userId}`);

    const [replyingTo, setReplyingTo] = useState(null);
    const [activeReactionPicker, setActiveReactionPicker] = useState(null);
    const [activePreviewImage, setActivePreviewImage] = useState(null);

    const handleReact = async (msgId, emoji) => {
        try {
            const msgRef = doc(db, chatPath, msgId);
            const msg = messages.find(m => m.id === msgId);
            const currentReactions = msg?.reactions || {};
            const newReactions = { ...currentReactions };

            if (newReactions[userId] === emoji) {
                delete newReactions[userId];
            } else {
                newReactions[userId] = emoji;
            }

            await updateDoc(msgRef, { reactions: newReactions });
        } catch (e) {
            console.error("Error setting reaction:", e);
        }
    };

    // Subscribe to chat messages
    useEffect(() => {
        if (!userId || !db) return;

        let safetyTimer;
        if (isOpen && messages.length === 0) {
            setLoading(true);
            safetyTimer = setTimeout(() => {
                setLoading(false);
            }, 2500);
        }
        const q = collection(db, chatPath);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            clearTimeout(safetyTimer);
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Sort client-side by createdAt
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
            setLoading(false);
        }, (error) => {
            clearTimeout(safetyTimer);
            console.error("Error loading chat messages:", error);
            setLoading(false);
        });

        return () => {
            clearTimeout(safetyTimer);
            unsubscribe();
        };
    }, [userId, isOpen]);

    // Keep track of unread messages and admin read status
    useEffect(() => {
        if (!userId || !db) return;

        const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${userId}`);
        const unsubscribe = onSnapshot(statusDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setHasNewMessage(!!data.hasUnreadUser);
                setHasUnreadAdmin(!!data.hasUnreadAdmin);
                setAdminLastActive(data.adminLastActive || null);

                if (isOpen && data.hasUnreadUser) {
                    setDoc(statusDocRef, { hasUnreadUser: false }, { merge: true }).catch(console.error);
                }
            }
        }, (error) => {
            console.error("Error listening to unread status:", error);
        });

        return () => unsubscribe();
    }, [userId, isOpen]);

    // Heartbeat to update user presence in this chat thread
    useEffect(() => {
        if (!isOpen || !userId || !db) return;
        const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${userId}`);
        const updateUserPresence = async () => {
            try {
                const { setDoc, serverTimestamp } = await import('firebase/firestore');
                await setDoc(statusDocRef, {
                    userLastActive: serverTimestamp()
                }, { merge: true });
            } catch (e) {
                // silent catch
            }
        };

        updateUserPresence();
        const interval = setInterval(updateUserPresence, 45000); // 45 seconds heartbeat
        return () => clearInterval(interval);
    }, [isOpen, userId]);

    // Mark as read when chatbox is opened
    useEffect(() => {
        if (isOpen && userId && db) {
            const markAsRead = async () => {
                try {
                    const statusDocRef = doc(db, `artifacts/${appId}/forum`, `support_chat_${userId}`);
                    await setDoc(statusDocRef, {
                        hasUnreadUser: false
                    }, { merge: true });
                    setHasNewMessage(false);
                    setUnreadCount(0);
                } catch (e) {
                    console.error("Error marking messages as read:", e);
                }
            };
            markAsRead();
        }
    }, [isOpen, userId]);

    // Scroll to bottom on open
    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [isOpen]);

    // Listen to custom events to toggle/open chat from mobile header
    useEffect(() => {
        const handleToggleChat = () => setIsOpen(prev => !prev);
        const handleOpenChat = () => setIsOpen(true);
        window.addEventListener('toggle-support-chat', handleToggleChat);
        window.addEventListener('open-support-chat', handleOpenChat);
        return () => {
            window.removeEventListener('toggle-support-chat', handleToggleChat);
            window.removeEventListener('open-support-chat', handleOpenChat);
        };
    }, []);

    // Handle image select & convert to base64 with compression
    const handleImageSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Giới hạn 2MB cho file đầu vào
        if (file.size > 2 * 1024 * 1024) {
            alert('Hình ảnh quá lớn! Vui lòng chọn ảnh nhỏ hơn 2 MB.');
            return;
        }

        setLoading(true);
        try {
            const compressedBase64 = await compressImage(file);
            setSelectedImage(compressedBase64);
        } catch (error) {
            console.error("Lỗi khi nén ảnh:", error);
            alert("Lỗi khi xử lý hình ảnh.");
        } finally {
            setLoading(false);
        }
    };

    // Handle paste event (e.g. Ctrl+V image) with compression
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (!file) continue;

                // Giới hạn 2MB cho file dán vào
                if (file.size > 2 * 1024 * 1024) {
                    alert('Hình ảnh dán quá lớn! Vui lòng chọn ảnh nhỏ hơn 2 MB.');
                    return;
                }

                setLoading(true);
                try {
                    const compressedBase64 = await compressImage(file);
                    setSelectedImage(compressedBase64);
                } catch (error) {
                    console.error("Lỗi khi nén ảnh dán:", error);
                } finally {
                    setLoading(false);
                }
                e.preventDefault(); // Prevent pasting binary text/file name in text input
                break;
            }
        }
    };

    // Send Message
    const handleSendMessage = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const actualSenderId = auth?.currentUser?.uid || userId;
        if ((!inputText.trim() && !selectedImage) || sending || !actualSenderId) return;

        setSending(true);
        const textToSend = inputText.trim();
        const imageToSend = selectedImage;

        // Reset textarea height to default
        if (textareaRef.current) {
            textareaRef.current.style.height = '36px';
        }

        const replyToPayload = replyingTo ? {
            senderName: replyingTo.senderName,
            text: replyingTo.text || '',
            imageUrl: replyingTo.imageUrl || null
        } : null;

        // Clear input early for better UX
        setInputText('');
        setSelectedImage(null);
        setReplyingTo(null);

        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Send timeout')), 7000));

        try {
            const sendPromise = (async () => {
                await addDoc(collection(db, chatPath), {
                    userId: actualSenderId,
                    authorId: actualSenderId,
                    senderId: actualSenderId,
                    senderName: profile?.displayName || auth?.currentUser?.displayName || 'Người dùng',
                    text: textToSend,
                    imageUrl: imageToSend || null,
                    isAdmin: false,
                    isSupportChat: true,
                    createdAt: serverTimestamp(),
                    replyTo: replyToPayload
                });

                await setDoc(statusDocRef, {
                    isSupportChat: true,
                    userId: actualSenderId,
                    authorId: actualSenderId,
                    senderName: profile?.displayName || auth?.currentUser?.displayName || 'Người dùng',
                    email: profile?.email || auth?.currentUser?.email || '',
                    text: textToSend,
                    isAdminReply: false,
                    hasUnreadAdmin: true,
                    hasUnreadUser: false,
                    userLastActive: serverTimestamp(),
                    updatedAt: serverTimestamp()
                }, { merge: true });
            })();

            await Promise.race([sendPromise, timeoutPromise]);

            // Trigger scroll
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        } catch (error) {
            console.error("Error sending support message:", error);
            // Restore input on failure
            setInputText(textToSend);
            setSelectedImage(imageToSend);
            alert("Không thể gửi tin nhắn. Vui lòng kiểm tra kết nối mạng và thử lại.");
        } finally {
            setSending(false);
        }
    };

    return (
        <>
            {/* Chatbox Container - Anchored beside Sidebar menu */}
            {isOpen && (
                <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 sm:right-auto sm:left-4 lg:bottom-4 lg:left-68 z-55 w-auto sm:w-[390px] max-w-[calc(100vw-24px)] h-[490px] sm:h-[540px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden animate-fade-in font-sans">
                    {/* Duolingo Header */}
                    <div className="bg-emerald-500 dark:bg-emerald-600 border-b-4 border-emerald-700/80 px-4 py-3.5 flex items-center justify-between text-white shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-white/20 border-2 border-white/25 border-b-3 border-b-black/15 flex items-center justify-center shrink-0">
                                <MessageSquare className="w-5 h-5 text-white stroke-[2.3]" />
                            </div>
                            <div>
                                <h3 className="text-sm font-black tracking-tight leading-none">Hỗ trợ &amp; Báo lỗi</h3>
                                <div className="flex items-center gap-1.5 mt-1.5">
                                    <span className={`w-2 h-2 rounded-full ${isAdminOnline ? 'bg-lime-200 ring-2 ring-white/40 animate-pulse' : 'bg-emerald-200/90'}`} />
                                    <span className="text-[11px] text-emerald-50 font-bold">
                                        {isAdminOnline ? 'Quản trị viên đang online' : 'Thường trả lời trong ngày'}
                                    </span>
                                </div>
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

                    {/* Message Area */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 bg-slate-50 dark:bg-slate-950 space-y-3">
                        {loading ? (
                            <div className="h-full flex items-center justify-center">
                                <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2.5">
                                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-500">
                                    <MessageSquare className="w-7 h-7" />
                                </div>
                                <p className="text-sm font-black text-slate-700 dark:text-slate-200">Xin chào!</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[240px]">
                                    Bạn có thể gửi phản hồi lỗi, đính kèm ảnh chụp màn hình hoặc yêu cầu hỗ trợ ở đây. Ban quản trị sẽ phản hồi sớm nhất có thể.
                                </p>
                            </div>
                        ) : (() => {
                            const lastUserMsgIndex = [...messages].reverse().findIndex(msg => !msg.isAdmin);
                            const actualLastUserMsgIndex = lastUserMsgIndex !== -1 ? messages.length - 1 - lastUserMsgIndex : -1;
                            return messages.map((msg, index) => {
                                const isSelf = !msg.isAdmin;
                                const isLastUserMsg = index === actualLastUserMsgIndex;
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
                                            {isSelf ? 'Bạn' : 'Hỗ trợ QuizKi'}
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
                                                        onClick={() => setReplyingTo({ id: msg.id, senderName: msg.isAdmin ? 'Ban quản trị' : 'Bạn', text: msg.text, imageUrl: msg.imageUrl })}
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
                                                        onClick={() => setReplyingTo({ id: msg.id, senderName: msg.isAdmin ? 'Ban quản trị' : 'Bạn', text: msg.text, imageUrl: msg.imageUrl })}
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
                                        {isSelf && isLastUserMsg && (
                                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 mr-1">
                                                {hasUnreadAdmin ? '✓ Đã gửi' : '✓✓ Đã đọc'}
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
                    <form onSubmit={handleSendMessage} className="p-3 bg-white dark:bg-slate-900 border-t-2 border-slate-200 dark:border-slate-800 flex items-center gap-2">
                        {/* Clip Button for Image */}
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
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage(e);
                                }
                            }}
                            onPaste={handlePaste}
                            className="flex-1 py-2.5 px-3.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:border-sky-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 resize-none max-h-[120px] min-h-[40px] leading-relaxed scrollbar-hide transition-colors"
                            placeholder="Nhập nội dung tin nhắn..."
                        />

                        {/* Send Button */}
                        <button
                            type="submit"
                            disabled={(!inputText.trim() && !selectedImage) || sending}
                            className="w-10 h-10 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
                        >
                            {sending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                        </button>
                    </form>
                </div>
            )}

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

export default FeedbackChatbox;
