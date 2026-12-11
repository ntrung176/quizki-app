import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
    BookOpen, Clock, Calendar,
    Headphones, Search, X, AlertCircle,
    Repeat, Sparkles
} from 'lucide-react';
import { ROUTES } from '../../router';
import JLPTBooksCollectionTab from './JLPTBooksCollectionTab';
import JLPTDrillsTab from './JLPTDrillsTab';
import JLPTWrongQuestionsTab from './JLPTWrongQuestionsTab';
import JLPTYearlyExamsTab from './JLPTYearlyExamsTab';
import JLPTMondaiListeningTab from './JLPTMondaiListeningTab';

const MAIN_TABS = [
    { id: 'books', label: 'Kho Sách Luyện Thi', shortLabel: 'Kho sách', icon: BookOpen, desc: 'Tuyển tập giáo trình & luyện theo kỹ năng' },
    { id: 'yearly', label: 'Đề JLPT', shortLabel: 'Đề JLPT', icon: Calendar, desc: 'Đề thi chính thức các năm & Đề thi thử' },
    { id: 'listening_mondai', label: 'Nghe Theo Mondai', shortLabel: 'Nghe', icon: Headphones, desc: 'Luyện nghe theo từng Mondai của mỗi đề' },
    { id: 'drills', label: 'Ôn Tập Phản Xạ', shortLabel: 'Phản xạ', icon: Repeat, desc: 'Drills phản xạ ngữ pháp' },
    { id: 'wrong', label: 'Sổ Tay Câu Sai', shortLabel: 'Câu sai', icon: AlertCircle, desc: 'Ôn luyện lại các câu làm sai' },
];

const JLPTTestDashboard = ({
    tests = [],
    completedTests = {},
    savedProgresses = {},
    targetLevel = 'N5',
    activeMainTab: externalActiveMainTab,
    setActiveMainTab: externalSetActiveMainTab,
    selectedLevel: externalSelectedLevel,
    setSelectedLevel: externalSetSelectedLevel,
    searchQuery: externalSearchQuery,
    setSearchQuery: externalSetSearchQuery,
    canEdit,
    onEditTest,
    onDeleteTest,
    onOpenQuestionSearch,
    hasPremiumAccess,
    startTest,
    reviewTest,
    handleStartPrint,
    handleToggleTestPremium,
    handleToggleTestFixed,
    setShowPremiumModal,
    setLockedPkgName,
    notification,
    wrongQuestions = {},
    onRemoveWrongQuestion,
    onClearAllWrongQuestions,
    onStartPracticeWrong,
    onAddFlashcard
}) => {
    const [internalActiveMainTab, setInternalActiveMainTab] = useState('books');
    const [internalSelectedLevel, setInternalSelectedLevel] = useState(targetLevel || 'N5');
    const [internalSearchQuery, setInternalSearchQuery] = useState('');

    const activeMainTab = externalActiveMainTab !== undefined ? externalActiveMainTab : internalActiveMainTab;
    const setActiveMainTab = externalSetActiveMainTab || setInternalActiveMainTab;

    const selectedLevel = externalSelectedLevel !== undefined ? externalSelectedLevel : internalSelectedLevel;
    const setSelectedLevel = externalSetSelectedLevel || setInternalSelectedLevel;

    const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
    const setSearchQuery = externalSetSearchQuery || setInternalSearchQuery;

    // JLPT Countdown calculation
    const jlptCountdown = (() => {
        const now = new Date();
        const julyExam = new Date(2026, 6, 5);
        const decExam = new Date(2026, 11, 6);
        let target = julyExam;
        if (now > julyExam) target = decExam;
        if (now > decExam) target = new Date(2027, 6, 4);
        const diffTime = target - now;
        return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    })();

    return (
        <div className="jlpt-screen w-full bg-transparent px-3 pt-3 pb-2 sm:px-5 sm:pt-5 sm:pb-2 md:px-8 md:pt-6 md:pb-2 font-sans animate-fade-in text-slate-900 dark:text-slate-100">
            {notification && (
                <div className="fixed bottom-24 sm:bottom-6 right-4 sm:right-6 z-50 bg-slate-900/95 dark:bg-slate-800/95 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl border-2 border-slate-700/60 flex items-center gap-2 text-xs font-bold backdrop-blur-md animate-fade-in pointer-events-none">
                    <span>{notification}</span>
                </div>
            )}

            <div className="max-w-6xl mx-auto space-y-3 sm:space-y-5">
                {/* 1. Compact Header + Countdown Badge + Admin Actions (redundant h1 hidden on mobile) */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <h1 className="hidden sm:block text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                            Luyện Thi JLPT
                        </h1>
                        <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border-2 border-rose-200 dark:border-rose-800 border-b-3 sm:border-b-4 border-b-rose-300 dark:border-b-rose-950 text-[11px] sm:text-xs font-black tabular-nums">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span className="sm:hidden">Còn {jlptCountdown} ngày</span>
                            <span className="hidden sm:inline">Kỳ thi JLPT: Còn {jlptCountdown} ngày</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                        {canEdit && (
                            <>
                                <button
                                    type="button"
                                    onClick={onOpenQuestionSearch}
                                    className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 border-2 border-emerald-600 border-b-3 sm:border-b-4 border-b-emerald-700 active:border-b-2 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all flex items-center gap-1 sm:gap-2 shadow-xs cursor-pointer select-none"
                                    title="Tìm kiếm và sửa nhanh câu hỏi trên toàn bộ đề thi (Ctrl + K)"
                                >
                                    <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                                    <span>Tìm & Sửa</span>
                                    <span className="hidden md:inline-block px-1.5 py-0.5 text-[10px] bg-emerald-700/80 rounded-lg font-mono">
                                        Ctrl+K
                                    </span>
                                </button>
                                <Link 
                                    to={`${ROUTES.JLPT_ADMIN}?mode=studio`}
                                    className="px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 border-2 border-sky-600 border-b-3 sm:border-b-4 border-b-sky-700 active:border-b-2 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all flex items-center gap-1 sm:gap-2 shadow-xs cursor-pointer select-none"
                                >
                                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    <span className="sm:hidden">Soạn đề</span>
                                    <span className="hidden sm:inline">Studio Soạn Đề</span>
                                </Link>
                            </>
                        )}
                    </div>
                </div>

                {/* 2. Duolingo Control Bar: N5–N1 5-col Level Strip + Search */}
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 p-2.5 sm:p-3 shadow-xs flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div className="grid grid-cols-5 sm:flex sm:flex-wrap items-center gap-1.5">
                        {['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => {
                            const isActive = selectedLevel === lvl;
                            return (
                                <button
                                    key={lvl}
                                    type="button"
                                    onClick={() => setSelectedLevel(lvl)}
                                    className={`px-2 sm:px-4 py-2 text-xs sm:text-sm font-black uppercase tracking-wider rounded-xl sm:rounded-2xl border sm:border-2 border-b-3 sm:border-b-4 transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer select-none text-center ${
                                        isActive
                                            ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-600 border-b-emerald-700 text-white shadow-xs'
                                            : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    {lvl}
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative flex-1 sm:max-w-xs">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm kiếm sách, đề thi..."
                            className="w-full bg-slate-50 dark:bg-slate-950 border sm:border-2 border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl pl-9 pr-9 py-2 text-[15px] sm:text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
                        />
                        {searchQuery && (
                            <button 
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* 3. Duolingo Tab Navigation Switcher (5-col full-fit grid on mobile — ZERO right-edge cutoff!) */}
                <div className="grid grid-cols-5 gap-1 sm:flex sm:items-center sm:gap-2">
                    {MAIN_TABS.map(tab => {
                        const Icon = tab.icon;
                        const isSelected = activeMainTab === tab.id;
                        const wrongCount = tab.id === 'wrong' ? Object.keys(wrongQuestions || {}).length : 0;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveMainTab(tab.id)}
                                className={`relative sm:flex-1 py-1.5 px-1 sm:py-2.5 sm:px-4 rounded-xl sm:rounded-2xl border-2 border-b-4 transition-all duration-150 cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 active:translate-y-0.5 active:border-b-2 select-none text-[10px] sm:text-sm font-black leading-tight min-w-0 ${
                                    isSelected
                                        ? 'bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 text-white shadow-xs'
                                        : 'bg-white/95 hover:bg-slate-50 dark:bg-slate-900/95 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300 hover:border-sky-300 dark:hover:border-sky-700'
                                }`}
                            >
                                <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-sky-500'}`} />
                                <span className="sm:hidden truncate max-w-full">{tab.shortLabel}</span>
                                <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
                                {wrongCount > 0 && (
                                    <span className={`absolute -top-1.5 -right-1 sm:static min-w-[16px] px-1 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black shrink-0 tabular-nums leading-none shadow-xs sm:shadow-none ${
                                        isSelected
                                            ? 'bg-white text-rose-600'
                                            : 'bg-rose-500 text-white'
                                    }`}>
                                        {wrongCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* 4. Active Tab Content Rendering */}
                {activeMainTab === 'books' && (
                    <JLPTBooksCollectionTab
                        tests={tests}
                        completedTests={completedTests}
                        savedProgresses={savedProgresses}
                        selectedLevel={selectedLevel}
                        searchQuery={searchQuery}
                        canEdit={canEdit}
                        onEditTest={onEditTest}
                        onDeleteTest={onDeleteTest}
                        hasPremiumAccess={hasPremiumAccess}
                        startTest={startTest}
                        reviewTest={reviewTest}
                        handleStartPrint={handleStartPrint}
                        handleToggleTestPremium={handleToggleTestPremium}
                        handleToggleTestFixed={handleToggleTestFixed}
                        setShowPremiumModal={setShowPremiumModal}
                        setLockedPkgName={setLockedPkgName}
                    />
                )}

                {activeMainTab === 'yearly' && (
                    <JLPTYearlyExamsTab
                        tests={tests}
                        completedTests={completedTests}
                        savedProgresses={savedProgresses}
                        selectedLevel={selectedLevel}
                        searchQuery={searchQuery}
                        canEdit={canEdit}
                        onEditTest={onEditTest}
                        onDeleteTest={onDeleteTest}
                        hasPremiumAccess={hasPremiumAccess}
                        startTest={startTest}
                        reviewTest={reviewTest}
                        handleStartPrint={handleStartPrint}
                        handleToggleTestPremium={handleToggleTestPremium}
                        handleToggleTestFixed={handleToggleTestFixed}
                        setShowPremiumModal={setShowPremiumModal}
                        setLockedPkgName={setLockedPkgName}
                    />
                )}

                {activeMainTab === 'listening_mondai' && (
                    <JLPTMondaiListeningTab
                        tests={tests}
                        completedTests={completedTests}
                        savedProgresses={savedProgresses}
                        selectedLevel={selectedLevel}
                        searchQuery={searchQuery}
                        canEdit={canEdit}
                        onEditTest={onEditTest}
                        onDeleteTest={onDeleteTest}
                        hasPremiumAccess={hasPremiumAccess}
                        startTest={startTest}
                        reviewTest={reviewTest}
                        handleToggleTestPremium={handleToggleTestPremium}
                        setShowPremiumModal={setShowPremiumModal}
                        setLockedPkgName={setLockedPkgName}
                    />
                )}

                {activeMainTab === 'drills' && (
                    <JLPTDrillsTab
                        selectedLevel={selectedLevel}
                        searchQuery={searchQuery}
                    />
                )}

                {activeMainTab === 'wrong' && (
                    <JLPTWrongQuestionsTab
                        selectedLevel={selectedLevel}
                        searchQuery={searchQuery}
                        wrongQuestions={wrongQuestions}
                        onRemoveWrongQuestion={onRemoveWrongQuestion}
                        onClearAllWrongQuestions={onClearAllWrongQuestions}
                        onStartPracticeWrong={onStartPracticeWrong}
                        onAddFlashcard={onAddFlashcard}
                    />
                )}
            </div>
        </div>
    );
};

export default JLPTTestDashboard;
