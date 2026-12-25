import './App.css';
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { auth, db, appId } from './config/firebase';
import { AlertTriangle, CheckCircle, Wrench } from 'lucide-react';
import MaintenanceScreen from './components/ui/MaintenanceScreen';
import { updateAdminConfig } from './utils/adminSettings';
import AppRoutes from './components/AppRoutes';
import { Sidebar } from './components/layout';
import OnboardingTour from './components/ui/OnboardingTour';
import UpdateNotification from './components/ui/UpdateNotification';
import { FocusProvider } from './context/FocusContext';
import FocusSessionModal from './components/ui/FocusSessionModal';
import GlobalModalsContainer from './components/containers/GlobalModalsContainer';
import VocabularySelectionLookup from './components/ui/VocabularySelectionLookup';
import FeedbackChatbox from './components/ui/FeedbackChatbox';
import AdminFloatingSupportChatbox from './components/ui/AdminFloatingSupportChatbox';
import AppBackground from './components/ui/AppBackground';
import BackgroundSelectModal from './components/ui/BackgroundSelectModal';
import LevelUpModal from './components/ui/LevelUpModal';
import { useAppLogic } from './hooks/useAppLogic';
import MobileDebugConsole from './components/ui/MobileDebugConsole';
import DevToolsGuard from './components/ui/DevToolsGuard';
import { useDevToolsGuard } from './hooks/useDevToolsGuard';
import ScrollToTop from './components/ui/ScrollToTop';
import { preloadCoreData } from './utils/dataPreloader';
import DictionaryModal from './components/dictionary/DictionaryModal';

const AppContent = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const appLogic = useAppLogic();
    const [showDictionaryModal, setShowDictionaryModal] = React.useState(false);
    const [dictInitialWord, setDictInitialWord] = React.useState('');
    const [showBackgroundModal, setShowBackgroundModal] = React.useState(false);

    React.useEffect(() => {
        const handleOpenBg = () => setShowBackgroundModal(true);
        window.addEventListener('quizki-open-background-picker', handleOpenBg);
        return () => window.removeEventListener('quizki-open-background-picker', handleOpenBg);
    }, []);

    React.useEffect(() => {
        const handleOpenDict = (e) => {
            setDictInitialWord(e.detail?.word || '');
            setShowDictionaryModal(true);
        };
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                setShowDictionaryModal(prev => !prev);
            }
        };
        window.addEventListener('quizki-open-dictionary', handleOpenDict);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('quizki-open-dictionary', handleOpenDict);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const {
        updateAvailable, refreshApp, dismissUpdate, setView, authReady, userId, reviewMode,
        allCards, reviewCards, isLoading, isFoldersLoading, isProfileLoading, notification, setNotification, levelUpInfo, setLevelUpInfo,
        isReviewActive, setIsReviewActive, isRealExamActive, isReviewSessionPage, editingCard,
        setEditingCard, showBatchImportModal, setShowBatchImportModal, batchVocabList, currentBatchIndex,
        isDarkMode, setIsDarkMode, isSidebarCollapsed, profile, dailyActivityLogs, isActivityLogsLoaded,
        studySessionData, setStudySessionData, setReviewCards, setReviewMode, setSavedFilters,
        setFlashcardCards, prepareReviewCards, handleUpdateCard, handleDeleteCard, handleDeleteCards, handleAddCard,
        handleSaveChanges, handleGeminiAssist, handleExtractVocabFromImage, handleGenerateMoreExample,
        handleBatchImport, handleBatchSaveNext, handleBatchSkip, handleExport, handleNavigateToEdit,
        handleUpdateGoal, handleAdminDeleteUserData, handleUpdateProfileName, handleUpdateAvatar,
        handleChangePassword, playAudio, handleSaveCardAudio, shuffleArray, handleToggleSrs,
        handleUpdateVocabSrsRating, handleRevertVocabSrsRating, handleRefreshCards, awardXP,
        handleAddFolder, handleDeleteFolder, handleUpdateFolder, handleAddParentFolder,
        handleUpdateParentFolder, handleDeleteParentFolder, handleMoveStudySetToParentFolder,
        dueCounts, memoryStats, calculatedStreak, scrollToCardIdRef, flashcardCards,
        vocabCollectionPath, publicStatsCollectionPath, userHasAdminPrivileges, adminConfig,
        canUserUseAI, hasPremium, studySets, cardFolders, parentFolders, activeFolders, savedFilters, tourTrigger,
        activePopup, handleDismissPopup, view
    } = appLogic;

    // Trigger idle background data preloading for 0ms page navigation across core modules
    React.useEffect(() => {
        if (authReady) {
            preloadCoreData();
        }
    }, [authReady]);

    const isAuthPage = location.pathname === '/login' || location.pathname === '/onboarding' || location.pathname.startsWith('/auth');
    const isMaintenanceActive = Boolean(adminConfig?.maintenanceMode);

    // Wait for authReady + adminConfig resolution (for Moderators) before arming DevTools protection.
    // Exempt /login and /auth so Admins can always sign in even if DevTools is already open.
    const isAdminCheckResolved = Boolean(authReady && (userHasAdminPrivileges || !userId || adminConfig !== null));
    const { isDevToolsBlocked, handleReload: handleDevToolsReload } = useDevToolsGuard({
        enabled: isAdminCheckResolved && !userHasAdminPrivileges && !isAuthPage,
    });

    if (isDevToolsBlocked) {
        return (
            <DevToolsGuard
                isDarkMode={isDarkMode}
                onReload={handleDevToolsReload}
            />
        );
    }

    if (authReady && isMaintenanceActive && !userHasAdminPrivileges && !isAuthPage) {
        return (
            <div className={`min-h-screen font-sans ${isDarkMode ? 'dark' : ''}`}>
                <MaintenanceScreen
                    message={adminConfig?.maintenanceMessage}
                    isAuthenticated={Boolean(userId)}
                />
            </div>
        );
    }

    const isStaticInfoPage = ['/terms', '/privacy', '/help'].includes(location.pathname);
    const isPublicWithoutAppChrome = !userId || isAuthPage || isStaticInfoPage;
    const isCreationOrEditPage = 
        location.pathname.startsWith('/vocab/edit-set') || 
        location.pathname.startsWith('/vocab/add') || 
        location.pathname.startsWith('/vocab/quick-add') ||
        location.pathname.startsWith('/grammar/notebook/create') ||
        (location.pathname.startsWith('/grammar/notebook/') && location.pathname.endsWith('/edit'));

    return (
        <div className={`min-h-[100dvh] w-full max-w-full overflow-x-clip font-sans ${isDarkMode ? 'dark text-slate-100' : 'text-slate-900'} relative transition-colors duration-200`}>
            {/* Automatic Scroll To Top on Route Change */}
            <ScrollToTop />

            {/* Automatic Eruda DevTools Mobile Debug Console for Admin (when enabled) */}
            <MobileDebugConsole isAdmin={userHasAdminPrivileges} />

            {/* Japanese Vermilion Torii Gate / Cyber Matrix / Minimal Background */}
            <AppBackground isDarkMode={isDarkMode} />

            {/* Background Theme Selector Modal */}
            <BackgroundSelectModal
                isOpen={showBackgroundModal}
                onClose={() => setShowBackgroundModal(false)}
                isDarkMode={isDarkMode}
            />

            {/* Selection text lookup popup for instant dictionary search */}
            {userId && (
                <VocabularySelectionLookup
                    allCards={flashcardCards}
                    folders={activeFolders}
                    handleAddCard={handleAddCard}
                    setNotification={setNotification}
                    isPremiumUnlocked={userHasAdminPrivileges || hasPremium}
                />
            )}

            {/* Offline Yomitan Japanese-Vietnamese Dictionary */}
            <DictionaryModal
                isOpen={showDictionaryModal}
                onClose={() => setShowDictionaryModal(false)}
                initialWord={dictInitialWord}
                folders={activeFolders}
                parentFolders={parentFolders}
                studySets={studySets}
                allCards={allCards}
                onSaveCard={handleAddCard}
                onGeminiAssist={handleGeminiAssist}
                canUserUseAI={canUserUseAI}
            />

            {/* Version Update Popup */}
            {updateAvailable && (
                <UpdateNotification onRefresh={refreshApp} onDismiss={dismissUpdate} />
            )}

            {/* Onboarding Tour */}
            {userId && <OnboardingTour trigger={tourTrigger} />}

            {/* Global Modals */}
            <GlobalModalsContainer
                activePopup={activePopup}
                handleDismissPopup={handleDismissPopup}
            />

            {/* Global Sidebar (only rendered when user is authenticated, hidden on login, landing page, and legal/help pages) */}
            {!isPublicWithoutAppChrome && (
                <Sidebar
                    currentView={view}
                    setView={setView}
                    isReviewActive={isReviewActive || isReviewSessionPage}
                    isRealExamActive={isRealExamActive}
                    isAdmin={userHasAdminPrivileges}
                    userId={userId}
                    profile={profile}
                    isProfileLoading={isProfileLoading}
                    isPremium={hasPremium}
                    allCards={allCards}
                    folders={studySets}
                    cardFolders={cardFolders}
                    isFoldersLoading={isFoldersLoading}
                    isDarkMode={isDarkMode}
                    setIsDarkMode={setIsDarkMode}
                    displayName={profile?.displayName}
                    avatar={profile?.avatar}
                />
            )}

            {/* Main view container */}
            <main className={`min-h-[100dvh] flex flex-col w-full max-w-full min-w-0 transition-[padding,margin] duration-200 ease-out ${
                isPublicWithoutAppChrome 
                    ? 'p-0' 
                    : (isReviewActive || isReviewSessionPage) 
                        ? (isSidebarCollapsed ? 'p-0 lg:pl-20' : 'p-0 lg:pl-44') 
                        : isCreationOrEditPage
                            ? (isSidebarCollapsed ? 'pt-[calc(3.5rem+env(safe-area-inset-top,0px))] pb-0 lg:pt-0 lg:pb-6 lg:pl-20' : 'pt-[calc(3.5rem+env(safe-area-inset-top,0px))] pb-0 lg:pt-0 lg:pb-6 lg:pl-44')
                            : (isSidebarCollapsed ? 'pt-[calc(3.5rem+env(safe-area-inset-top,0px))] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:pt-0 lg:pb-6 lg:pl-20' : 'pt-[calc(3.5rem+env(safe-area-inset-top,0px))] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:pt-0 lg:pb-6 lg:pl-44')
            }`}>
                {/* Maintenance Mode Active Banner (visible only to Admin/QTV) */}
                {isMaintenanceActive && userHasAdminPrivileges && (
                    <div className="bg-amber-500 border-b-2 border-amber-700 text-white text-xs font-extrabold px-4 py-2 flex flex-wrap items-center justify-between gap-2 relative z-40">
                        <div className="flex items-center gap-2">
                            <Wrench className="w-4 h-4 shrink-0" />
                            <span>CHẾ ĐỘ BẢO TRÌ ĐANG BẬT — Học viên hiện đang thấy màn hình bảo trì hệ thống.</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => navigate('/admin')}
                                className="bg-white/20 hover:bg-white/30 text-white font-bold px-2.5 py-1 rounded-lg transition-all text-[11px] cursor-pointer"
                            >
                                Trang Admin
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    const ok = await updateAdminConfig({ maintenanceMode: false }, userId);
                                    if (ok && setNotification) {
                                        setNotification('Đã tắt chế độ bảo trì hệ thống.');
                                    }
                                }}
                                className="bg-white text-amber-700 hover:bg-amber-50 font-black px-2.5 py-1 rounded-lg transition-all text-[11px] cursor-pointer"
                            >
                                Tắt bảo trì
                            </button>
                        </div>
                    </div>
                )}

                {/* Admin Test Mode Banner */}
                {profile?.trialPricingTier && (
                    <div className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 flex items-center justify-between shadow-md relative z-40">
                        <div className="flex items-center gap-2">
                            <span className="bg-white/25 text-white px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">TEST MODE</span>
                            <span>Đang giả lập gói: <strong className="underline">{profile.trialPricingTier.toUpperCase()}</strong>. {profile.trialPricingTier === 'free' ? 'Giới hạn: 3 sổ tay, 20 từ/sổ tay' : 'Không giới hạn sổ tay/từ vựng'}</span>
                        </div>
                        <button
                            onClick={async () => {
                                try {
                                    const { doc, updateDoc } = await import('firebase/firestore');
                                    const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
                                    await updateDoc(profileRef, { trialPricingTier: null, simulatedCredits: null });
                                    alert('Đã tắt giả lập, quay về tài khoản thực tế!');
                                } catch (e) { console.error(e); }
                            }}
                            className="bg-white text-emerald-700 font-bold px-2 py-0.5 rounded hover:bg-gray-100 transition-all text-[10px]"
                        >
                            Tắt giả lập
                        </button>
                    </div>
                )}

                <div className={`${isPublicWithoutAppChrome || isReviewSessionPage || ['KANJI', 'KANJI_STUDY', 'KANJI_REVIEW', 'KANJI_SAVED', 'VOCAB_REVIEW', 'VOCAB_LIST', 'VOCAB_ADD', 'VOCAB_QUICK_ADD', 'BOOKS', 'JLPT_TEST', 'JLPT_ADMIN', 'VIDEO_KAIWA'].includes(view) || location.pathname.startsWith('/books') || location.pathname.startsWith('/vocab') || location.pathname.startsWith('/kanji') || location.pathname.startsWith('/jlpt') || location.pathname.startsWith('/grammar') || location.pathname.startsWith('/kaiwa') ? 'w-full max-w-full min-w-0 flex-1 flex flex-col p-0' : 'w-full max-w-6xl min-w-0 mx-auto px-3 md:px-4 pt-3 pb-1 md:pt-5 md:pb-2 flex-1 flex flex-col'}`}>
                    <div className={`w-full max-w-full min-w-0 flex-1 flex flex-col ${isReviewSessionPage || ['KANJI', 'KANJI_STUDY', 'KANJI_REVIEW', 'KANJI_SAVED', 'VOCAB_REVIEW', 'VOCAB_LIST', 'VOCAB_ADD', 'VOCAB_QUICK_ADD', 'BOOKS', 'JLPT_TEST', 'JLPT_ADMIN', 'VIDEO_KAIWA'].includes(view) || location.pathname.startsWith('/books') || location.pathname.startsWith('/vocab') || location.pathname.startsWith('/kanji') || location.pathname.startsWith('/jlpt') || location.pathname.startsWith('/grammar') || location.pathname.startsWith('/kaiwa') ? 'bg-transparent' : ''}`}>
                        <div className={`w-full max-w-full min-w-0 flex-1 flex flex-col ${isReviewSessionPage || ['KANJI', 'KANJI_STUDY', 'KANJI_REVIEW', 'KANJI_SAVED', 'VOCAB_REVIEW', 'VOCAB_LIST', 'VOCAB_ADD', 'VOCAB_QUICK_ADD', 'BOOKS', 'JLPT_TEST', 'JLPT_ADMIN', 'VIDEO_KAIWA'].includes(view) || location.pathname.startsWith('/books') || location.pathname.startsWith('/vocab') || location.pathname.startsWith('/kanji') || location.pathname.startsWith('/jlpt') || location.pathname.startsWith('/grammar') || location.pathname.startsWith('/kaiwa') ? 'bg-transparent' : ''}`}>
                            <AppRoutes
                                authReady={authReady}
                                isAuthenticated={!!userId}
                                isLoading={isLoading}
                                isFoldersLoading={isFoldersLoading}
                                isProfileLoading={isProfileLoading}
                                userId={userId}
                                profile={profile}
                                allCards={allCards}
                                reviewCards={reviewCards}
                                reviewMode={reviewMode}
                                editingCard={editingCard}
                                dueCounts={dueCounts}
                                memoryStats={memoryStats}
                                dailyActivityLogs={dailyActivityLogs}
                                calculatedStreak={calculatedStreak}
                                isActivityLogsLoaded={isActivityLogsLoaded}
                                studySessionData={studySessionData}
                                savedFilters={savedFilters}
                                scrollToCardId={scrollToCardIdRef?.current}
                                flashcardCards={flashcardCards}
                                vocabCollectionPath={vocabCollectionPath}
                                publicStatsCollectionPath={publicStatsCollectionPath}
                                isAdmin={userHasAdminPrivileges}
                                hasPremium={hasPremium}
                                isDarkMode={isDarkMode}
                                adminConfig={adminConfig}
                                canUserUseAI={canUserUseAI}
                                userHasAdminPrivileges={userHasAdminPrivileges}
                                currentUserEmail={auth?.currentUser?.email}
                                folders={studySets}
                                cardFolders={cardFolders}
                                onAddFolder={handleAddFolder}
                                onDeleteFolder={handleDeleteFolder}
                                onRenameFolder={handleUpdateFolder}
                                parentFolders={parentFolders}
                                onAddParentFolder={handleAddParentFolder}
                                onRenameParentFolder={handleUpdateParentFolder}
                                onDeleteParentFolder={handleDeleteParentFolder}
                                onMoveStudySetToParentFolder={handleMoveStudySetToParentFolder}
                                setView={setView}
                                setEditingCard={setEditingCard}
                                setStudySessionData={setStudySessionData}
                                setReviewCards={setReviewCards}
                                setReviewMode={setReviewMode}
                                setSavedFilters={setSavedFilters}
                                setNotification={setNotification}
                                setIsDarkMode={setIsDarkMode}
                                setFlashcardCards={setFlashcardCards}
                                prepareReviewCards={prepareReviewCards}
                                handleUpdateCard={handleUpdateCard}
                                handleDeleteCard={handleDeleteCard}
                                handleDeleteCards={handleDeleteCards}
                                handleSaveNewCard={handleAddCard}
                                handleSaveChanges={handleSaveChanges}
                                handleGeminiAssist={handleGeminiAssist}
                                handleExtractVocabFromImage={handleExtractVocabFromImage}
                                handleGenerateMoreExample={handleGenerateMoreExample}
                                handleBatchImport={handleBatchImport}
                                handleBatchSaveNext={handleBatchSaveNext}
                                handleBatchSkip={handleBatchSkip}
                                handleExport={handleExport}
                                handleNavigateToEdit={handleNavigateToEdit}
                                handleUpdateGoal={handleUpdateGoal}
                                handleAdminDeleteUserData={handleAdminDeleteUserData}
                                handleUpdateProfileName={handleUpdateProfileName}
                                handleUpdateAvatar={handleUpdateAvatar}
                                handleChangePassword={handleChangePassword}
                                batchMode={batchVocabList.length > 0 && currentBatchIndex < batchVocabList.length}
                                currentBatchIndex={currentBatchIndex}
                                batchVocabList={batchVocabList}
                                setShowBatchImportModal={setShowBatchImportModal}
                                scrollToCardIdRef={scrollToCardIdRef}
                                playAudio={playAudio}
                                handleSaveCardAudio={handleSaveCardAudio}
                                shuffleArray={shuffleArray}
                                onToggleSrs={handleToggleSrs}
                                onUpdateVocabSrsRating={handleUpdateVocabSrsRating}
                                onRevertVocabSrsRating={handleRevertVocabSrsRating}
                                onRefreshCards={handleRefreshCards}
                                awardXP={awardXP}
                                isReviewActive={isReviewActive}
                                setIsReviewActive={setIsReviewActive}
                            />
                        </div>
                    </div>
                </div>
            </main>

            {/* Level Up Modal */}
            <LevelUpModal
                levelUpInfo={levelUpInfo}
                onClose={() => setLevelUpInfo(null)}
            />

            {/* Real-time floating support/bug feedback chatbox */}
            {userId && (
                userHasAdminPrivileges ? (
                    <AdminFloatingSupportChatbox currentUserId={userId} />
                ) : (
                    <FeedbackChatbox
                        userId={userId}
                        profile={profile}
                        isAdmin={userHasAdminPrivileges}
                    />
                )
            )}
            <FocusSessionModal />
        </div>
    );
};

const App = () => {
    return (
        <FocusProvider>
            <AppContent />
        </FocusProvider>
    );
};

export default App;
