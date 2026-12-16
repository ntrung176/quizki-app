import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { onAuthStateChanged, signOut, getRedirectResult } from 'firebase/auth';
import { doc, onSnapshot, collection, query, updateDoc, deleteDoc, getDocs, writeBatch, orderBy, limit, setDoc, increment } from 'firebase/firestore';
import { auth, db, appId } from '../config/firebase';
import { subscribeAdminConfig, hasAdminPrivileges } from '../utils/adminSettings';
import { getSharedBookGroups } from '../utils/bookService';
import { getSharedKanjiList, getSharedVocabList, getSharedKanjiSrs, clearUserSrsCache, getSharedKanjiProgress, clearKanjiProgressCache } from '../utils/kanjiService';
import { clearUserGrammarSrsCache } from '../utils/grammarService';
import { getOpenRouterKeys } from '../utils/aiProvider';
import { syncCurrentUserCreditsCache, clearCurrentUserCreditsCache, syncAdminModeratorsList, syncDynamicFeatureCreditCosts, WELCOME_AI_CREDITS } from '../utils/aiCreditManager';
import { XP_POLICY, XP_SOURCE_LIMITS, sanitizeXpAward, commitValidatedXpTransaction } from '../utils/xpService';
import { getCachedUserStreak, saveCachedUserStreak, clearAllLocalStreakCaches } from '../utils/streakHelper';
import { setExplanationLanguage } from '../utils/explanationLanguage';

export const useAppAuthAndProfile = ({ setAllCards, setReviewCards, setView, setEditingCard, setNotification }) => {
    const [authReady, setAuthReady] = useState(false);
    const [userId, setUserId] = useState(null);
    const [rawProfile, setProfile] = useState(() => {
        try {
            const cached = localStorage.getItem('quizki_cached_user_profile');
            return cached ? JSON.parse(cached) : null;
        } catch (_) {
            return null;
        }
    });
    const [isProfileLoading, setIsProfileLoading] = useState(() => {
        try {
            return !localStorage.getItem('quizki_cached_user_profile');
        } catch (_) {
            return true;
        }
    });
    const rawProfileRef = useRef(rawProfile);
    useEffect(() => {
        rawProfileRef.current = rawProfile;
    }, [rawProfile]);
    const [adminConfig, setAdminConfig] = useState(null);
    const [activePopup, setActivePopup] = useState(null);
    const [geminiApiKeys] = useState(() => getOpenRouterKeys());
    // Authoritative per-user cloud streak state (NEVER initialized from unscoped localStorage; always reset on account switch/logout)
    const [cloudStreakInfo, setCloudStreakInfo] = useState({ userId: null, streak: 0, lastStudyDate: null });
    const cloudStreak = cloudStreakInfo.userId === userId ? cloudStreakInfo.streak : 0;
    const cloudLastStudyDate = cloudStreakInfo.userId === userId ? cloudStreakInfo.lastStudyDate : null;

    // Reset cloud streak state immediately whenever userId changes (prevents cross-account leakage!)
    useEffect(() => {
        if (!userId) {
            setCloudStreakInfo({ userId: null, streak: 0, lastStudyDate: null });
            return;
        }
        const scopedCache = getCachedUserStreak(userId);
        setCloudStreakInfo({
            userId,
            streak: scopedCache.streak || 0,
            lastStudyDate: scopedCache.lastStudyDate || null,
        });
    }, [userId]);

    const settingsDocPath = useMemo(() => {
        if (!userId) return null;
        return `artifacts/${appId}/users/${userId}/settings/profile`;
    }, [userId]);

    const publicStatsCollectionPath = useMemo(() => `artifacts/${appId}/public/data/userStats`, []);

    // Firestore listener for User Profile Settings
    useEffect(() => {
        if (!authReady) return;
        if (!settingsDocPath) {
            setProfile(null);
            setIsProfileLoading(false);
            return;
        }

        if (!rawProfileRef.current) {
            setIsProfileLoading(true);
        }

        const docRef = doc(db, settingsDocPath);
        let initCreditsAttempted = false;
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                if ((data.aiCreditsRemaining === undefined || data.aiCreditsRemaining === null) && !initCreditsAttempted) {
                    initCreditsAttempted = true;
                    updateDoc(docRef, { aiCreditsRemaining: WELCOME_AI_CREDITS }).catch(() => { });
                }
                setProfile(data);
                try {
                    localStorage.setItem('quizki_cached_user_profile', JSON.stringify(data));
                } catch (_) { }

                // Đồng bộ số streak & ngày học gần nhất từ Firestore profile (trực tiếp từ server, KHÔNG dùng Math.max latch)
                if (data && typeof data === 'object' && (data.streak !== undefined || data.lastStudyDate !== undefined)) {
                    const pStreak = Math.max(0, Math.floor(Number(data.streak || 0)));
                    const pDate = typeof data.lastStudyDate === 'string' ? data.lastStudyDate : null;
                    setCloudStreakInfo(prev => {
                        if (prev.userId !== userId) {
                            return { userId, streak: pStreak, lastStudyDate: pDate };
                        }
                        return {
                            userId,
                            streak: pStreak,
                            lastStudyDate: pDate || prev.lastStudyDate,
                        };
                    });
                    saveCachedUserStreak(userId, pStreak, pDate);
                    try {
                        window.dispatchEvent(new CustomEvent('quizki-streak-synced', {
                            detail: { userId, streak: pStreak, lastStudyDate: pDate }
                        }));
                    } catch (_) { }
                }
                // Sync cloud appSettings across Web and Mobile
                if (data.appSettings && typeof data.appSettings === 'object') {
                    try {
                        const currentLocal = JSON.parse(localStorage.getItem('quizki-settings') || '{}');
                        const merged = { ...currentLocal, ...data.appSettings };
                        localStorage.setItem('quizki-settings', JSON.stringify(merged));
                        if (data.appSettings.ttsVoice) {
                            localStorage.setItem('quizki_tts_voice', data.appSettings.ttsVoice);
                        }
                        if (data.appSettings.isDarkMode !== undefined) {
                            localStorage.setItem('darkMode', data.appSettings.isDarkMode ? 'true' : 'false');
                        }
                        if (data.appSettings.furiganaColor) {
                            document.documentElement.style.setProperty('--furigana-color', data.appSettings.furiganaColor);
                        }
                        if (data.appSettings.furiganaFontSize) {
                            document.documentElement.style.setProperty('--furigana-font-size', data.appSettings.furiganaFontSize);
                        }
                        if (data.appSettings.explanationLanguage === 'en' || data.appSettings.explanationLanguage === 'vi') {
                            setExplanationLanguage(data.appSettings.explanationLanguage);
                        }
                        window.dispatchEvent(new Event('quizki-settings-changed'));
                    } catch (_) { }
                }
            } else {
                if (!initCreditsAttempted) {
                    initCreditsAttempted = true;
                    setDoc(docRef, { aiCreditsRemaining: WELCOME_AI_CREDITS }).catch(() => { });
                }
                setProfile({ aiCreditsRemaining: WELCOME_AI_CREDITS });
            }
            setIsProfileLoading(false);
        }, (error) => {
            console.error("Lỗi tải thông tin cá nhân:", error);
            setIsProfileLoading(false);
        });

        return () => unsubscribe();
    }, [authReady, settingsDocPath]);

    // Real-time synchronization of authoritative cloud streak from publicStats (strictly scoped to userId)
    useEffect(() => {
        if (!authReady || !userId || !db || !publicStatsCollectionPath) return;

        const statsDocRef = doc(db, publicStatsCollectionPath, userId);
        const unsubscribe = onSnapshot(statsDocRef, (snap) => {
            if (snap.exists()) {
                const sData = snap.data();
                const sStreak = Math.max(0, Math.floor(Number(sData?.streak || 0)));
                const sDate = typeof sData?.lastStudyDate === 'string' ? sData.lastStudyDate : null;
                setCloudStreakInfo(prev => {
                    if (prev.userId !== userId) {
                        return { userId, streak: sStreak, lastStudyDate: sDate };
                    }
                    // Prefer the fresher date; if both dates match or both absent, trust server snapshot directly (allows Admin reset to 0)
                    if (sData?.streakRestoredAt || sStreak === 0 || !prev.lastStudyDate || (sDate && sDate >= prev.lastStudyDate)) {
                        return { userId, streak: sStreak, lastStudyDate: sDate };
                    }
                    return prev;
                });
                saveCachedUserStreak(userId, sStreak, sDate);
                try {
                    window.dispatchEvent(new CustomEvent('quizki-streak-synced', {
                        detail: { userId, streak: sStreak, lastStudyDate: sDate }
                    }));
                } catch (_) {}
            }
        }, (err) => {
            console.warn('⚠️ Lỗi lắng nghe publicStats cho streak:', err);
        });

        return () => unsubscribe();
    }, [authReady, userId, publicStatsCollectionPath]);

    const isAdmin = useMemo(() => {
        const rawEnv = import.meta.env.VITE_ADMIN_EMAIL || '';
        const adminEmailEnv = rawEnv.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
        const currentEmail = (auth?.currentUser?.email || '').trim().toLowerCase();
        const developerEmails = ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'];
        return (!!adminEmailEnv && currentEmail === adminEmailEnv) || developerEmails.includes(currentEmail);
    }, [authReady, userId, auth?.currentUser?.email]);

    const profile = useMemo(() => {
        if (!rawProfile) return null;
        const overrides = {};
        if (rawProfile.premiumExpiresAt) {
            const expiryTime = rawProfile.premiumExpiresAt.toDate ? rawProfile.premiumExpiresAt.toDate().getTime() : Number(rawProfile.premiumExpiresAt || 0);
            if (expiryTime && expiryTime < Date.now()) {
                overrides.isPremiumUnlocked = false;
                overrides.unlockedSpecializedPackages = (rawProfile.unlockedSpecializedPackages || []).filter(
                    pkg => !['premium_1m', 'premium_1y', 'premium_3y', 'premium', 'vocab_zen', 'grammar_zen', 'kanji_zen', 'jlpt_prep'].includes(pkg)
                );
            }
        }
        const isPrivilegedTester = isAdmin || Boolean(userId && adminConfig?.moderators?.includes(userId));
        const tier = isPrivilegedTester ? rawProfile.trialPricingTier : null;
        if (!isPrivilegedTester && rawProfile.trialPricingTier) {
            overrides.trialPricingTier = null;
        }
        if (tier) {
            if (tier === 'free') {
                overrides.isPremiumUnlocked = false;
                overrides.unlockedSpecializedPackages = [];
            } else if (tier === 'premium_1m') {
                overrides.isPremiumUnlocked = true;
                overrides.unlockedSpecializedPackages = ['premium_1m', 'premium', 'vocab_zen', 'grammar_zen', 'kanji_zen', 'jlpt_prep'];
            } else if (tier === 'premium_1y') {
                overrides.isPremiumUnlocked = true;
                overrides.unlockedSpecializedPackages = ['premium_1y', 'premium', 'vocab_zen', 'grammar_zen', 'kanji_zen', 'jlpt_prep'];
            } else if (tier === 'premium_3y') {
                overrides.isPremiumUnlocked = true;
                overrides.unlockedSpecializedPackages = ['premium_3y', 'premium', 'vocab_zen', 'grammar_zen', 'kanji_zen', 'jlpt_prep'];
            }
        }
        return { ...rawProfile, ...overrides };
    }, [rawProfile, isAdmin, adminConfig?.moderators, userId]);

    useEffect(() => {
        const unsubscribe = subscribeAdminConfig(setAdminConfig);
        return () => { if (unsubscribe) unsubscribe(); };
    }, []);

    const hasPremium = useMemo(() => {
        if (!profile) return false;
        const isPremiumUser = (profile.unlockedSpecializedPackages && (
            profile.unlockedSpecializedPackages.includes('premium') ||
            profile.unlockedSpecializedPackages.includes('premium_1m') ||
            profile.unlockedSpecializedPackages.includes('premium_1y') ||
            profile.unlockedSpecializedPackages.includes('premium_3y') ||
            profile.unlockedSpecializedPackages.includes('vocab_zen') ||
            profile.unlockedSpecializedPackages.includes('grammar_zen') ||
            profile.unlockedSpecializedPackages.includes('kanji_zen') ||
            profile.unlockedSpecializedPackages.includes('jlpt_prep')
        )) || false;

        return (
            profile.isPremiumUnlocked === true ||
            profile.isPremium === true ||
            isPremiumUser ||
            (profile.premiumExpiresAt && (() => {
                try {
                    const exp = profile.premiumExpiresAt.toDate ? profile.premiumExpiresAt.toDate() : new Date(profile.premiumExpiresAt);
                    return exp > new Date();
                } catch (e) {
                    return false;
                }
            })())
        ) || false;
    }, [profile]);

    const canUserUseAI = useMemo(() => {
        if (!userId) return false;
        if (isAdmin || adminConfig?.moderators?.includes(userId)) return true;
        return true; // Controlled dynamically via AI Credit balance & InsufficientAiCreditsError
    }, [userId, isAdmin, adminConfig]);

    const userHasAdminPrivileges = useMemo(() => {
        const hasPriv = hasAdminPrivileges(adminConfig, userId, isAdmin);
        if (typeof window !== 'undefined') {
            window.__QUIZKI_IS_ADMIN__ = Boolean(hasPriv);
            try {
                sessionStorage.setItem('quizki_is_admin', hasPriv ? 'true' : 'false');
            } catch (_) { }
        }
        return hasPriv;
    }, [adminConfig, userId, isAdmin]);

    // Sync AI credits, verified moderators & dynamic feature costs cleanly
    useEffect(() => {
        syncAdminModeratorsList(adminConfig?.moderators);
        syncDynamicFeatureCreditCosts(adminConfig?.aiFeatureCosts);
        if (!userId) {
            clearCurrentUserCreditsCache();
            return;
        }
        const effectiveCredits = profile?.aiCreditsRemaining ?? WELCOME_AI_CREDITS;
        syncCurrentUserCreditsCache(userId, effectiveCredits, Boolean(userHasAdminPrivileges), {
            isSimulatingTier: Boolean(profile?.trialPricingTier)
        });
    }, [userId, profile?.aiCreditsRemaining, profile?.trialPricingTier, userHasAdminPrivileges, adminConfig?.moderators, adminConfig?.aiFeatureCosts]);

    // Keep React profile state & cached profile immediately in sync when AI credits are deducted
    useEffect(() => {
        if (!userId || typeof window === 'undefined') return undefined;
        const handleCreditsUpdated = (e) => {
            const detail = e?.detail;
            if (!detail || detail.userId !== userId || typeof detail.remaining !== 'number') return;
            setProfile((prev) => {
                if (prev && prev.aiCreditsRemaining === detail.remaining) return prev;
                const next = { ...(prev || {}), aiCreditsRemaining: detail.remaining };
                try {
                    localStorage.setItem('quizki_cached_user_profile', JSON.stringify(next));
                } catch (_) { }
                return next;
            });
        };
        window.addEventListener('quizki-ai-credits-updated', handleCreditsUpdated);
        return () => window.removeEventListener('quizki-ai-credits-updated', handleCreditsUpdated);
    }, [userId]);

    useEffect(() => {
        if (!userId || !db) return;
        const q = query(collection(db, `artifacts/${appId}/globalNotifications`), orderBy('createdAt', 'desc'), limit(20));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const popupNotif = list.find(n => n.type === 'popup');
            if (popupNotif) {
                let dismissed = [];
                try {
                    dismissed = JSON.parse(localStorage.getItem('quizki_dismissed_popups') || '[]');
                } catch (e) {
                    dismissed = [];
                }
                if (!dismissed.includes(popupNotif.id)) {
                    setActivePopup(popupNotif);
                }
            } else {
                setActivePopup(null);
            }
        }, (error) => {
            console.error('Error loading global notifications for popup:', error);
        });
        return () => unsubscribe();
    }, [userId]);

    const handleDismissPopup = () => {
        if (!activePopup) return;
        let dismissed = [];
        try {
            dismissed = JSON.parse(localStorage.getItem('quizki_dismissed_popups') || '[]');
        } catch (e) {
            dismissed = [];
        }
        if (!dismissed.includes(activePopup.id)) {
            dismissed.push(activePopup.id);
            localStorage.setItem('quizki_dismissed_popups', JSON.stringify(dismissed));
        }
        setActivePopup(null);
    };

    const handleAdminDeleteUserData = useCallback(async (targetUserId) => {
        if (!db || !appId || !targetUserId) return;
        if (!userHasAdminPrivileges) {
            setNotification("Bạn không có quyền thực hiện chức năng này.");
            return;
        }
        try {
            setNotification("Đang xóa dữ liệu người dùng...");

            const deleteInBatches = async (collectionPath) => {
                const snapshot = await getDocs(collection(db, collectionPath));
                const docsArray = snapshot.docs;
                const batchSize = 500;
                for (let i = 0; i < docsArray.length; i += batchSize) {
                    const batch = writeBatch(db);
                    const chunk = docsArray.slice(i, i + batchSize);
                    chunk.forEach(docSnap => {
                        batch.delete(docSnap.ref);
                    });
                    await batch.commit();
                }
                return docsArray.length;
            };

            const vocabCount = await deleteInBatches(`artifacts/${appId}/users/${targetUserId}/vocabulary`);
            const actCount = await deleteInBatches(`artifacts/${appId}/users/${targetUserId}/dailyActivity`);
            const kanjiSrsCount = await deleteInBatches(`artifacts/${appId}/users/${targetUserId}/kanjiSRS`);

            const profileDocRef = doc(db, `artifacts/${appId}/users/${targetUserId}/settings/profile`);
            await deleteDoc(profileDocRef).catch(e => console.log('Profile delete skipped:', e.message));

            const userRoot = doc(db, `artifacts/${appId}/users/${targetUserId}`);
            await deleteDoc(userRoot).catch(e => console.log('User root delete skipped:', e.message));

            const statsDocRef = doc(db, publicStatsCollectionPath, targetUserId);
            await deleteDoc(statsDocRef).catch(e => console.log('Stats delete skipped:', e.message));

            setNotification(`Đã xoá toàn bộ dữ liệu của người dùng (${vocabCount} từ vựng, ${actCount} hoạt động, ${kanjiSrsCount} kanji SRS).`);
        } catch (e) {
            console.error("Lỗi xoá dữ liệu người dùng bởi admin:", e);
            setNotification(`Lỗi khi xoá dữ liệu người dùng: ${e.message}`);
        }
    }, [userHasAdminPrivileges, publicStatsCollectionPath, setNotification]);

    const callbacksRef = useRef({ setAllCards, setReviewCards, setView, setEditingCard, setNotification });
    useEffect(() => {
        callbacksRef.current = { setAllCards, setReviewCards, setView, setEditingCard, setNotification };
    });

    useEffect(() => {
        const handleRedirect = async () => {
            if (!auth) return;
            try {
                const result = await getRedirectResult(auth);
                if (result?.user) {
                    console.log("Google Redirect Sign-In Success:", result.user.email);
                }
            } catch (err) {
                console.error("[Quizki Auth] Lỗi Google Redirect:", err);
                if (callbacksRef.current.setNotification) callbacksRef.current.setNotification("Đăng nhập bằng Google không thành công hoặc đã bị hủy.");
            }
        };
        handleRedirect();

        if (!auth) {
            setAuthReady(true);
            return undefined;
        }

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user && !user.emailVerified) {
                if (typeof window !== 'undefined' && window.__quizki_registration_syncing) {
                    setAuthReady(true);
                    return;
                }
                if (callbacksRef.current.setNotification) callbacksRef.current.setNotification("Email chưa xác thực. Vui lòng kiểm tra hộp thư và bấm link xác nhận, sau đó đăng nhập lại.");
                signOut(auth);
                setUserId(null);
                setAuthReady(true);
                return;
            }
            if (user) {
                setUserId(user.uid);
                if (callbacksRef.current.setNotification) callbacksRef.current.setNotification('');
            } else {
                setUserId(null);
                setCloudStreakInfo({ userId: null, streak: 0, lastStudyDate: null });
                if (callbacksRef.current.setAllCards) callbacksRef.current.setAllCards([]);
                if (callbacksRef.current.setReviewCards) callbacksRef.current.setReviewCards([]);
                setProfile(null);
                if (callbacksRef.current.setView) callbacksRef.current.setView('HOME');
                if (callbacksRef.current.setEditingCard) callbacksRef.current.setEditingCard(null);
                if (callbacksRef.current.setNotification) callbacksRef.current.setNotification('');
                clearUserSrsCache();
                clearKanjiProgressCache();
                clearUserGrammarSrsCache();
                clearAllLocalStreakCaches();

                // Clear all account-specific cached keys from localStorage
                localStorage.removeItem('quizki_cached_user_profile');
                localStorage.removeItem('quizki_cached_vocab_list');
                localStorage.removeItem('quizki_cached_home_vocab_stats');
                localStorage.removeItem('quizki_cached_kanji_srs_stats');
                localStorage.removeItem('quizki_cached_grammar_srs_stats');
                localStorage.removeItem('quizki_cached_leaderboard');
                localStorage.removeItem('quizki_vocab_review_session');
                localStorage.removeItem('quizki_kanji_review_session');
                localStorage.removeItem('quizki_grammar_review_session');
                localStorage.removeItem('quizki_saved_folders');
                localStorage.removeItem('last_kanji_lesson');

                for (let i = localStorage.length - 1; i >= 0; i--) {
                    const key = localStorage.key(i);
                    if (key && (
                        key.startsWith('study_completed_') ||
                        key.startsWith('study_progress_') ||
                        key.startsWith('quizki_cached_kanji_srs_') ||
                        key.startsWith('quizki_cached_grammar_srs_') ||
                        key.startsWith('quizki_cached_kanji_progress_') ||
                        key.startsWith('study_sets_') ||
                        key.startsWith('saved_folders_') ||
                        key.startsWith('quizki_study_sets_') ||
                        key.startsWith('quizki_folders_') ||
                        key.startsWith('quizki_jlpt_') ||
                        key.startsWith('lesson_')
                    )) {
                        localStorage.removeItem(key);
                    }
                }

                try {
                    window.dispatchEvent(new Event('srs-updated'));
                    window.dispatchEvent(new Event('quizki-user-logged-out'));
                } catch (_) { }
            }
            setAuthReady(true);
        });

        return () => unsubscribe();
    }, []);

    const syncedLoginMetaUidRef = useRef(null);

    // Defer identity/publicStats sync until after initial profile hydration so login writes never compete with read streams
    useEffect(() => {
        if (!authReady || !userId || isProfileLoading || !db || !appId) return;
        if (syncedLoginMetaUidRef.current === userId) return;
        const user = auth?.currentUser;
        if (!user || user.uid !== userId) return;

        const timer = setTimeout(() => {
            syncedLoginMetaUidRef.current = userId;
            const userEmail = (user.email || '').trim();
            const fallbackDisplayName = user.displayName || (userEmail ? userEmail.split('@')[0] : 'Người học');
            const userPhoto = user.photoURL || '';
            const now = Date.now();

            const statsDocRef = doc(db, `artifacts/${appId}/public/data/userStats`, user.uid);
            const cur = rawProfileRef.current;
            setDoc(statsDocRef, {
                userId: user.uid,
                email: userEmail,
                displayName: cur?.displayName || fallbackDisplayName,
                photoURL: cur?.photoURL || userPhoto,
                lastLoginAt: now,
                lastActive: now,
                updatedAt: now
            }, { merge: true }).catch(err => console.warn('Auto-sync userStats on login warning:', err));

            if (!cur || cur.email !== userEmail || !cur.displayName || (userPhoto && !cur.photoURL)) {
                const profileDocRef = doc(db, `artifacts/${appId}/users/${user.uid}/settings/profile`);
                setDoc(profileDocRef, {
                    email: userEmail,
                    displayName: cur?.displayName || fallbackDisplayName,
                    photoURL: cur?.photoURL || userPhoto,
                    updatedAt: now
                }, { merge: true }).catch(err => console.warn('Auto-sync profile on login warning:', err));
            }
        }, 2500);

        return () => clearTimeout(timer);
    }, [authReady, userId, isProfileLoading]);

    // Defer background kanji progress/srs sync so startup auth/vocab/profile streams finish first
    useEffect(() => {
        if (!userId) return;
        const timer = setTimeout(() => {
            getSharedKanjiSrs(userId).catch(() => { });
            getSharedKanjiProgress(userId).catch(() => { });
        }, 2500);
        return () => clearTimeout(timer);
    }, [userId]);

    // Anti-cheat XP queue: coalesces rapid legitimate awards into a single server-validated transaction
    // respecting per-source cooldowns, event deduplication, 150 XP/write cap, and 3,000 XP/24h cap.
    const pendingXpRef = useRef({ amount: 0, source: 'general' });
    const xpFlushTimerRef = useRef(null);
    const lastXpFlushAtRef = useRef(0);
    const xpFlushingRef = useRef(false);
    const lastSourceAwardAtRef = useRef({});
    const seenEventKeysRef = useRef(new Set());

    const flushQueuedXp = useCallback(async () => {
        if (xpFlushingRef.current || !userId || !db || !appId) return;
        const queued = pendingXpRef.current.amount;
        if (queued <= 0) return;

        const now = Date.now();
        const waitMs = XP_POLICY.WRITE_COOLDOWN_MS - (now - lastXpFlushAtRef.current);
        if (waitMs > 0) {
            if (xpFlushTimerRef.current) clearTimeout(xpFlushTimerRef.current);
            xpFlushTimerRef.current = setTimeout(() => {
                xpFlushTimerRef.current = null;
                flushQueuedXp();
            }, waitMs + 80);
            return;
        }

        const chunk = Math.min(queued, XP_POLICY.MAX_XP_PER_WRITE);
        const src = pendingXpRef.current.source || 'general';
        pendingXpRef.current.amount = Math.max(0, queued - chunk);
        xpFlushingRef.current = true;
        lastXpFlushAtRef.current = Date.now();

        try {
            const cur = rawProfileRef.current;
            const res = await commitValidatedXpTransaction({
                userId,
                amount: chunk,
                source: src,
                displayName: cur?.displayName || auth?.currentUser?.displayName || 'User',
                photoURL: cur?.photoURL || auth?.currentUser?.photoURL || '',
                publicStatsCollectionPath,
            });

            if (res && typeof res.newXp === 'number') {
                setProfile(prev => prev ? { ...prev, xp: res.newXp, score: res.newXp, totalXp: res.newXp } : prev);
            }

            if (res?.deferredByCooldown || res?.initializedProfile) {
                pendingXpRef.current.amount = Math.min(XP_POLICY.MAX_XP_PER_24H, pendingXpRef.current.amount + chunk);
            }
        } catch (err) {
            console.warn('⚠️ Error committing validated XP:', err);
        } finally {
            xpFlushingRef.current = false;
            if (pendingXpRef.current.amount > 0) {
                if (xpFlushTimerRef.current) clearTimeout(xpFlushTimerRef.current);
                xpFlushTimerRef.current = setTimeout(() => {
                    xpFlushTimerRef.current = null;
                    flushQueuedXp();
                }, XP_POLICY.WRITE_COOLDOWN_MS + 120);
            }
        }
    }, [userId, publicStatsCollectionPath]);

    useEffect(() => {
        pendingXpRef.current = { amount: 0, source: 'general' };
        lastSourceAwardAtRef.current = {};
        seenEventKeysRef.current = new Set();
        lastXpFlushAtRef.current = 0;
        if (xpFlushTimerRef.current) {
            clearTimeout(xpFlushTimerRef.current);
            xpFlushTimerRef.current = null;
        }
        return () => {
            if (xpFlushTimerRef.current) clearTimeout(xpFlushTimerRef.current);
        };
    }, [userId]);

    const awardXP = useCallback(async (amount, source = 'general', options = {}) => {
        if (!userId || !amount || amount <= 0) return;

        // Deduplicate one-time events (e.g., completing same day or same daily quest)
        const eventKey = options?.eventKey ? String(options.eventKey) : '';
        if (eventKey) {
            if (seenEventKeysRef.current.has(eventKey)) return;
            seenEventKeysRef.current.add(eventKey);
        }

        const safeSource = XP_SOURCE_LIMITS[source] ? source : 'general';
        const srcCfg = XP_SOURCE_LIMITS[safeSource];
        const now = Date.now();
        if (srcCfg.cooldownMs > 0) {
            const lastAt = lastSourceAwardAtRef.current[safeSource] || 0;
            if (now - lastAt < srcCfg.cooldownMs) return;
            lastSourceAwardAtRef.current[safeSource] = now;
        }

        const safeDelta = sanitizeXpAward(amount, safeSource);
        if (safeDelta <= 0) return;

        pendingXpRef.current.amount = Math.min(XP_POLICY.MAX_XP_PER_24H, pendingXpRef.current.amount + safeDelta);
        pendingXpRef.current.source = safeSource;

        // Flush immediately if cooldown passed, else batch smoothly into the next safe window
        if (now - lastXpFlushAtRef.current >= XP_POLICY.WRITE_COOLDOWN_MS && !xpFlushingRef.current) {
            await flushQueuedXp();
        } else if (!xpFlushTimerRef.current) {
            const delay = Math.max(200, XP_POLICY.WRITE_COOLDOWN_MS - (now - lastXpFlushAtRef.current) + 80);
            xpFlushTimerRef.current = setTimeout(() => {
                xpFlushTimerRef.current = null;
                flushQueuedXp();
            }, delay);
        }
    }, [userId, flushQueuedXp]);

    const handleUpdateProfileName = useCallback(async (newName) => {
        if (!userId || !newName || !newName.trim()) return;
        const cleanName = newName.trim();

        if (auth?.currentUser) {
            try {
                const { updateProfile } = await import('firebase/auth');
                await updateProfile(auth.currentUser, { displayName: cleanName });
            } catch (e) {
                console.warn("Lỗi cập nhật Auth displayName:", e);
            }
        }

        if (db && appId) {
            const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
            await updateDoc(profileRef, {
                displayName: cleanName,
                updatedAt: Date.now()
            }).catch(async () => {
                await setDoc(profileRef, { displayName: cleanName, updatedAt: Date.now() }, { merge: true });
            });

            if (publicStatsCollectionPath) {
                const statsRef = doc(db, publicStatsCollectionPath, userId);
                await setDoc(statsRef, {
                    displayName: cleanName,
                    updatedAt: Date.now()
                }, { merge: true }).catch(() => { });
            }
        }

        setProfile(prev => prev ? { ...prev, displayName: cleanName } : { displayName: cleanName });
    }, [userId, publicStatsCollectionPath]);

    const handleUpdateAvatar = useCallback(async (newAvatar) => {
        if (!userId) return;

        if (db && appId) {
            const isPhoto = typeof newAvatar === 'string' && (newAvatar.startsWith('data:image/') || newAvatar.startsWith('http'));
            const updatePayload = {
                avatar: newAvatar,
                photoURL: isPhoto ? newAvatar : '',
                updatedAt: Date.now()
            };

            const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
            await updateDoc(profileRef, updatePayload).catch(async () => {
                await setDoc(profileRef, updatePayload, { merge: true });
            });

            if (publicStatsCollectionPath) {
                const statsRef = doc(db, publicStatsCollectionPath, userId);
                await setDoc(statsRef, {
                    avatar: newAvatar,
                    photoURL: isPhoto ? newAvatar : '',
                    updatedAt: Date.now()
                }, { merge: true }).catch(() => { });
            }
        }

        setProfile(prev => prev ? { ...prev, avatar: newAvatar } : { avatar: newAvatar });
    }, [userId, publicStatsCollectionPath]);

    const handleChangePassword = useCallback(async (oldPassword, newPassword) => {
        if (!auth?.currentUser) throw new Error('Người dùng chưa đăng nhập');
        const { updatePassword, EmailAuthProvider, reauthenticateWithCredential } = await import('firebase/auth');
        const user = auth.currentUser;
        const isPasswordUser = user.providerData.some(p => p.providerId === 'password');

        if (isPasswordUser && oldPassword) {
            const credential = EmailAuthProvider.credential(user.email, oldPassword);
            await reauthenticateWithCredential(user, credential);
        }
        await updatePassword(user, newPassword);
    }, []);

    return {
        authReady,
        userId,
        rawProfile,
        setProfile,
        profile,
        isProfileLoading,
        isAdmin,
        adminConfig,
        hasPremium,
        canUserUseAI,
        userHasAdminPrivileges,
        activePopup,
        handleDismissPopup,
        handleAdminDeleteUserData,
        handleUpdateProfileName,
        handleUpdateAvatar,
        handleChangePassword,
        awardXP,
        geminiApiKeys,
        publicStatsCollectionPath,
        cloudStreak,
        cloudLastStudyDate
    };
};
