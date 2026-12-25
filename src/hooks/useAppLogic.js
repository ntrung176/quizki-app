import { useState, useEffect, useCallback, useRef } from 'react';
import { collection, onSnapshot, query, doc, setDoc } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { useTargetLanguage } from '../context/TargetLanguageContext';
import { isVocabCardDue, getLearnAheadLimitMs } from '../utils/srs';
import { shuffleArray } from '../utils/textProcessing';
import { orderReviewQueueReviewedFirst } from '../utils/srsReviewQueue';
import { initConsoleProtection } from '../utils/security';
import { getLatestActiveStudyDate } from '../utils/streakHelper';
import { readLocalEnglishGrammarSrs } from '../services/englishGrammarSrsService';
import {
    splitCardsByLanguage,
    computeEnglishGrammarStats,
    computeEnglishActivityStats
} from '../utils/englishLeaderboardHelper';
import useVersionCheck from './useVersionCheck';
import { useAppNavigation } from './useAppNavigation';
import { useAppAuthAndProfile } from './useAppAuthAndProfile';
import { useAppStudySets } from './useAppStudySets';
import { useAppVocab } from './useAppVocab';

import { showToast } from '../utils/toast';

// SECURITY: Suppress sensitive console logs in production
initConsoleProtection();

export const useAppLogic = () => {
    // 1. Navigation & Routing
    const navigation = useAppNavigation();
    const { navigate, location, tourTrigger, setTourTrigger, navigateTo, getCurrentView, view, setView } = navigation;

    // 2. Version checking
    const { updateAvailable, refresh: refreshApp, dismiss: dismissUpdate } = useVersionCheck(60000);

    // 3. Target Language Context
    const { targetLanguage, isEnglishMode } = useTargetLanguage();

    // Local UI & Session state
    const [reviewMode, setReviewMode] = useState('back');
    const [savedFilters, setSavedFilters] = useState(null);
    const [reviewCards, setReviewCards] = useState([]);
    const [notification, setNotificationState] = useState('');
    const setNotification = useCallback((msg) => {
        if (!msg) {
            setNotificationState('');
            return;
        }
        setNotificationState(msg);
        let type = 'info';
        let text = msg;
        if (typeof msg === 'object' && msg !== null) {
            type = msg.type || 'info';
            text = msg.message || JSON.stringify(msg);
        } else if (typeof msg === 'string') {
            if (msg.includes('Lỗi') || msg.includes('không thành công') || msg.includes('thất bại') || msg.includes('Lỗi:') || msg.includes('error')) {
                type = 'error';
            } else if (msg.includes('⚠️') || msg.includes('chưa') || msg.includes('giới hạn') || msg.includes('không khớp') || msg.includes('không đúng') || msg.includes('warning')) {
                type = 'warning';
            } else if (msg.includes('thành công') || msg.includes('🎉') || msg.includes('Đã') || msg.includes('success')) {
                type = 'success';
            }
        }
        showToast(text, type);
    }, []);
    const [levelUpInfo, setLevelUpInfo] = useState(null);
    const [isReviewActive, setIsReviewActive] = useState(false);
    const [isRealExamActive, setIsRealExamActive] = useState(false);
    const [editingCard, setEditingCard] = useState(null);

    const [showBatchImportModal, setShowBatchImportModal] = useState(false);
    const [batchVocabInput, setBatchVocabInput] = useState('');
    const [batchVocabList, setBatchVocabList] = useState([]);
    const [currentBatchIndex, setCurrentBatchIndex] = useState(0);
    const [isProcessingBatch, setIsProcessingBatch] = useState(false);
    const [showXpTestModal, setShowXpTestModal] = useState(false);

    const [dailyActivityLogs, setDailyActivityLogs] = useState([]);
    const [isActivityLogsLoaded, setIsActivityLogsLoaded] = useState(false);
    const [kanjiSrsPublicCount] = useState({ total: 0, mastered: 0 });
    const [studySessionData, setStudySessionData] = useState({
        learning: [],
        new: [],
        reviewing: [],
        currentBatch: [],
        currentPhase: 'multipleChoice',
        batchIndex: 0,
        allNoSrsCards: []
    });
    const [flashcardCards, setFlashcardCards] = useState([]);
    const scrollToCardIdRef = useRef(null);
    const setAllCardsRef = useRef(null);

    const [isDarkMode, setIsDarkMode] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        const result = saved === 'true';
        if (!result) {
            document.documentElement.classList.remove('dark');
            document.body.classList.remove('dark');
            document.documentElement.style.removeProperty('background-color');
            document.body.style.removeProperty('background-color');
        }
        return result;
    });

    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
        try {
            return localStorage.getItem('quizki_sidebar_collapsed') === 'true';
        } catch (e) {
            return false;
        }
    });

    useEffect(() => {
        const handleCollapseChange = (e) => {
            setIsSidebarCollapsed(!!e.detail);
        };
        window.addEventListener('sidebar-collapse-toggle', handleCollapseChange);
        return () => window.removeEventListener('sidebar-collapse-toggle', handleCollapseChange);
    }, []);

    useEffect(() => {
        const htmlElement = document.documentElement;
        const bodyElement = document.body;
        if (isDarkMode) {
            htmlElement.classList.add('dark');
            bodyElement.classList.add('dark');
        } else {
            htmlElement.classList.remove('dark');
            bodyElement.classList.remove('dark');
        }
        localStorage.setItem('darkMode', String(isDarkMode));
    }, [isDarkMode]);

    useEffect(() => {
        if (view === 'REVIEW') {
            document.body.classList.add('review-mode');
        } else {
            document.body.classList.remove('review-mode');
        }
        return () => document.body.classList.remove('review-mode');
    }, [view]);

    // 4. Auth & User Profile Hook
    const authAndProfile = useAppAuthAndProfile({
        setAllCards: (cards) => {
            if (setAllCardsRef.current) setAllCardsRef.current(cards);
        },
        setReviewCards,
        setView,
        setEditingCard,
        setNotification
    });

    const {
        authReady, userId, rawProfile, setProfile, profile, isProfileLoading,
        isAdmin, adminConfig, hasPremium, canUserUseAI, userHasAdminPrivileges,
        activePopup, handleDismissPopup, handleAdminDeleteUserData, geminiApiKeys,
        publicStatsCollectionPath, cloudStreak, cloudLastStudyDate
    } = authAndProfile;

    // Lắng nghe dữ liệu hoạt động hàng ngày (dailyActivity) từ Firestore
    useEffect(() => {
        if (!authReady || !userId || !db || !appId) {
            setDailyActivityLogs([]);
            setIsActivityLogsLoaded(true);
            return;
        }

        const activityPath = `artifacts/${appId}/users/${userId}/dailyActivity`;
        const q = query(collection(db, activityPath));
        const unsub = onSnapshot(q, (snapshot) => {
            const logs = [];
            snapshot.forEach((docSnap) => {
                logs.push({ id: docSnap.id, ...docSnap.data() });
            });
            // Sắp xếp ngày tăng dần
            logs.sort((a, b) => a.id.localeCompare(b.id));
            setDailyActivityLogs(logs);
            setIsActivityLogsLoaded(true);
        }, (err) => {
            console.warn('⚠️ Lỗi tải dailyActivityLogs:', err);
            setIsActivityLogsLoaded(true);
        });

        return () => unsub();
    }, [authReady, userId]);

    // 5. Vocabulary Cards Hook
    const vocab = useAppVocab({
        authReady,
        userId,
        dailyActivityLogs,
        savedStreak: cloudStreak,
        savedLastStudyDate: cloudLastStudyDate
    });

    const {
        allCards, setAllCards, isLoading, setIsLoading, vocabCollectionPath,
        dueCounts, memoryStats, calculatedStreak, handleUpdateCard, handleAddCard,
        handleDeleteCard, handleDeleteCards, handleSaveChanges, handleGeminiAssist, handleToggleSrs,
        handleRestoreFromLocalBackup
    } = vocab;

    const lastStatsSyncSigRef = useRef('');

    // Đồng bộ số liệu tuần và streak của người dùng vào publicStats theo thời gian thực để bảng xếp hạng (Leaderboard) hiển thị chuẩn
    useEffect(() => {
        if (!userId || !publicStatsCollectionPath || !db || !isActivityLogsLoaded || isLoading || isProfileLoading) return;

        const timer = setTimeout(() => {
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            sevenDaysAgo.setHours(0, 0, 0, 0);
            const cutoffStr = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;

            const last7DaysLogs = (dailyActivityLogs || []).filter(log => {
                if (!log || !log.id) return false;
                return String(log.id) >= cutoffStr;
            });

            const addedLast7Days = last7DaysLogs.reduce((s, l) => s + (l.newWordsAdded || 0), 0);
            const kanjiLast7Days = last7DaysLogs.reduce((s, l) => s + (l.newKanjiAdded || 0), 0);
            const reviewsLast7Days = last7DaysLogs.reduce((s, l) => s + (l.reviewsDone || 0) + (l.grammarReviewsDone || 0) + (l.cardsReviewed || 0), 0);
            const xpGainedLast7Days = last7DaysLogs.reduce((s, l) => s + (l.xpGained || 0), 0);
            const activeDaysLast7Days = last7DaysLogs.filter(l => 
                (l.newWordsAdded || 0) > 0 || 
                (l.newKanjiAdded || 0) > 0 || 
                (l.reviewsDone || 0) > 0 || 
                (l.grammarReviewsDone || 0) > 0 || 
                (l.cardsReviewed || 0) > 0 || 
                (l.xpGained || 0) > 0
            ).length;

            const formulaScore = (reviewsLast7Days * 4) + (addedLast7Days * 3) + (kanjiLast7Days * 5) + (activeDaysLast7Days * 15);
            const weeklyScore = Math.min(21000, Math.max(xpGainedLast7Days, formulaScore, reviewsLast7Days * 4));

            // Đồng bộ trung thực chuỗi streak thực tế (có thể tăng khi học hoặc tự giảm về 0 khi bỏ học) — KHÔNG latch Math.max với cache cũ
            const streakToSync = Math.max(0, Math.floor(Number(calculatedStreak) || 0));
            const latestStudyDate = getLatestActiveStudyDate({ dailyActivityLogs, allCards, userId });
            const effectiveLastStudyDate = latestStudyDate || (streakToSync > 0 ? cloudLastStudyDate : null);

            // Tách biệt số liệu Tiếng Anh (TOEIC/IELTS) và Tiếng Nhật (JLPT) cho Bảng xếp hạng
            const { enCards, enTotalCards, enMastered, jaTotalCards, jaMastered } = splitCardsByLanguage(allCards);
            const enGrammarMap = readLocalEnglishGrammarSrs(userId);
            const enGrammarStats = computeEnglishGrammarStats(enGrammarMap);
            const enStats = computeEnglishActivityStats({
                dailyActivityLogs,
                enCards,
                enGrammarSrsMap: enGrammarMap,
            });

            const syncSig = `${userId}|${streakToSync}|${effectiveLastStudyDate || ''}|${addedLast7Days}|${kanjiLast7Days}|${reviewsLast7Days}|${activeDaysLast7Days}|${weeklyScore}|${jaTotalCards}|${jaMastered}|${enTotalCards}|${enMastered}|${enGrammarStats.total}|${enGrammarStats.mastered}|${enStats.enWeeklyScore}|${enStats.enStreak}`;
            if (lastStatsSyncSigRef.current === syncSig) return;
            lastStatsSyncSigRef.current = syncSig;

            const statsRef = doc(db, publicStatsCollectionPath, userId);
            setDoc(statsRef, {
                streak: streakToSync,
                lastStudyDate: effectiveLastStudyDate,
                totalCards: jaTotalCards,
                mastered: jaMastered,
                addedLast7Days,
                kanjiAddedLast7Days: kanjiLast7Days,
                reviewsLast7Days,
                activeDaysLast7Days,
                weeklyScore,
                enTotalCards,
                enMastered,
                enGrammarTotal: enGrammarStats.total,
                enGrammarMastered: enGrammarStats.mastered,
                enWeeklyScore: enStats.enWeeklyScore,
                enStreak: enStats.enStreak,
                enLastStudyDate: enStats.enLastStudyDate,
                updatedAt: Date.now()
            }, { merge: true }).catch(() => { });

            // Đồng bộ lên user profile khi streak hoặc lastStudyDate thay đổi (bao gồm cả khi giảm về 0)
            const prevProfileStreak = Math.max(0, Math.floor(Number(rawProfile?.streak || 0)));
            const prevProfileStudyDate = rawProfile?.lastStudyDate || null;
            if (appId && (prevProfileStreak !== streakToSync || prevProfileStudyDate !== effectiveLastStudyDate)) {
                const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
                setDoc(profileRef, {
                    streak: streakToSync,
                    lastStudyDate: effectiveLastStudyDate,
                    updatedAt: Date.now()
                }, { merge: true }).catch(() => {});
            }
        }, 1500);

        return () => clearTimeout(timer);
    }, [userId, publicStatsCollectionPath, calculatedStreak, dailyActivityLogs, allCards, cloudLastStudyDate, isActivityLogsLoaded, isLoading, isProfileLoading, rawProfile?.streak, rawProfile?.lastStudyDate]);

    useEffect(() => {
        setAllCardsRef.current = setAllCards;
    }, [setAllCards]);

    // 6. Study Sets & Folders Hook
    const studySetsHook = useAppStudySets({
        authReady,
        userId,
        targetLanguage,
        allCards,
        setAllCards
    });

    const {
        folders, setFolders, isFoldersLoading, studySetsCollectionPath, activeFolders, parentFolders,
        studySets, cardFolders, handleAddFolder, handleDeleteFolder, handleUpdateFolder,
        handleAddParentFolder, handleUpdateParentFolder, handleDeleteParentFolder,
        handleMoveStudySetToParentFolder
    } = studySetsHook;

    const isReviewSessionPage = isReviewActive ||
        ['REVIEW', 'STUDY', 'FLASHCARD'].includes(view) ||
        location.pathname.startsWith('/vocab/study') ||
        location.pathname.endsWith('/flashcards') ||
        location.pathname.endsWith('/synonyms') ||
        location.pathname.startsWith('/test') ||
        (location.pathname.startsWith('/vocab/review') && (isReviewActive || (reviewCards && reviewCards.length > 0)));

    const prepareReviewCards = useCallback((mode = 'back', targetCards = null, setId = null) => {
        setReviewMode(mode);
        const cardList = targetCards || allCards;
        const now = Date.now();
        const threshold = now + getLearnAheadLimitMs();

        const filteredCards = cardList.filter(card => {
            if (setId && card.folderId !== setId) return false;
            return isVocabCardDue(card, mode, threshold);
        });

        if (filteredCards.length === 0) {
            setNotification('Không có từ vựng nào cần ôn tập ở chế độ này!');
            return false;
        }

        const orderedCards = orderReviewQueueReviewedFirst(filteredCards);
        setReviewCards(orderedCards);
        setView('REVIEW');
        return true;
    }, [allCards, setView]);

    // Real handlers from hooks
    const handleExtractVocabFromImage = vocab.handleExtractVocabFromImage;
    const handleGenerateMoreExample = useCallback(async (word) => { }, []);
    const handleBatchImport = useCallback(async (vocabText) => { }, []);
    const handleBatchSaveNext = useCallback(async () => { }, []);
    const handleBatchSkip = useCallback(() => { }, []);
    const handleExport = useCallback(() => { }, []);
    const handleNavigateToEdit = useCallback((card) => { }, []);
    const handleUpdateGoal = useCallback(async (newGoal) => { }, []);
    const handleUpdateProfileName = authAndProfile.handleUpdateProfileName;
    const handleUpdateAvatar = authAndProfile.handleUpdateAvatar;
    const handleChangePassword = authAndProfile.handleChangePassword;
    const handleSaveCardAudio = vocab.handleSaveCardAudio;
    const handleUpdateVocabSrsRating = vocab.handleUpdateVocabSrsRating;
    const handleRevertVocabSrsRating = vocab.handleRevertVocabSrsRating;
    const handleRefreshCards = useCallback(async () => { }, []);
    const awardXP = authAndProfile.awardXP;

    return {
        navigate, location, tourTrigger, setTourTrigger, updateAvailable, refreshApp, dismissUpdate,
        navigateTo, getCurrentView, view, setView, authReady, userId, reviewMode, setReviewMode,
        savedFilters, setSavedFilters, allCards, setAllCards, reviewCards, setReviewCards, isLoading,
        setIsLoading, notification, setNotification, levelUpInfo, setLevelUpInfo, isReviewActive,
        setIsReviewActive, isRealExamActive, setIsRealExamActive, isReviewSessionPage, editingCard,
        setEditingCard, showBatchImportModal, setShowBatchImportModal, batchVocabInput, setBatchVocabInput,
        batchVocabList, setBatchVocabList, currentBatchIndex, setCurrentBatchIndex, isProcessingBatch,
        setIsProcessingBatch, isDarkMode, setIsDarkMode, isSidebarCollapsed, setIsSidebarCollapsed,
        rawProfile, setProfile, profile, geminiApiKeys, isProfileLoading, dailyActivityLogs,
        isActivityLogsLoaded, kanjiSrsPublicCount, studySessionData, setStudySessionData, flashcardCards,
        setFlashcardCards, folders, setFolders, isFoldersLoading, studySetsCollectionPath, activePopup, handleDismissPopup, targetLanguage,
        isEnglishMode, activeFolders, parentFolders, studySets, cardFolders, vocabCollectionPath,
        publicStatsCollectionPath, isAdmin, adminConfig, showXpTestModal, setShowXpTestModal, hasPremium,
        canUserUseAI, userHasAdminPrivileges, handleAdminDeleteUserData, prepareReviewCards, dueCounts,
        memoryStats, calculatedStreak, scrollToCardIdRef, handleUpdateCard, handleDeleteCard, handleDeleteCards, handleAddCard,
        handleSaveChanges, handleGeminiAssist, handleExtractVocabFromImage, handleGenerateMoreExample,
        handleBatchImport, handleBatchSaveNext, handleBatchSkip, handleExport, handleNavigateToEdit,
        handleUpdateGoal, handleUpdateProfileName, handleUpdateAvatar, handleChangePassword,
        handleSaveCardAudio, handleToggleSrs, handleUpdateVocabSrsRating, handleRevertVocabSrsRating,
        handleRefreshCards, awardXP, handleAddFolder, handleDeleteFolder, handleUpdateFolder,
        handleAddParentFolder, handleUpdateParentFolder, handleDeleteParentFolder, handleMoveStudySetToParentFolder,
        handleRestoreFromLocalBackup
    };
};
