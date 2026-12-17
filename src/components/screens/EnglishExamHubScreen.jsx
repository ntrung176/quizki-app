import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Headphones, FileText, PenTool, Award, Zap, BookOpen
} from 'lucide-react';
import { ROUTES } from '../../router';
import {
    ENGLISH_DICTATION_SETS,
    TOEIC_PART5_QUESTIONS,
    ENGLISH_WRITING_PROMPTS
} from '../../data/english/englishPracticeData';
import { ENGLISH_READING_PASSAGES } from '../../data/english/englishReadingData';
import { ENGLISH_MINI_TESTS } from '../../data/english/englishMiniTestData';
import EnglishDictationLab from '../english/EnglishDictationLab';
import ToeicPart5Drill from '../english/ToeicPart5Drill';
import EnglishReadingStudio from '../english/EnglishReadingStudio';
import EnglishWritingExaminer from '../english/EnglishWritingExaminer';
import EnglishMiniTestLab from '../english/EnglishMiniTestLab';

const EnglishExamHubScreen = ({
    userId,
    allCards = [],
    handleSaveNewCard,
    awardXP,
    aiCreditsRemaining = null,
    canUserUseAI = true
}) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const totalDictation = useMemo(
        () => ENGLISH_DICTATION_SETS.reduce((s, set) => s + (set.items?.length || 0), 0),
        []
    );
    const examTabs = useMemo(() => [
        { id: 'listening', label: `Nghe (${totalDictation})`, short: 'Nghe', icon: Headphones },
        { id: 'reading', label: 'Đọc & Part 5', short: 'Đọc hiểu', icon: FileText },
        { id: 'writing', label: `Viết AI (${ENGLISH_WRITING_PROMPTS.length})`, short: 'Viết AI', icon: PenTool },
        { id: 'minitest', label: `Thi thử (${ENGLISH_MINI_TESTS.length})`, short: 'Thi thử', icon: Award }
    ], [totalDictation]);

    const rawTab = searchParams.get('tab');

    // Backwards-compatible redirects for separated standalone pillars
    useEffect(() => {
        if (rawTab === 'vocab') {
            navigate(ROUTES.ENGLISH_VOCAB, { replace: true });
        } else if (rawTab === 'grammar') {
            navigate(ROUTES.ENGLISH_GRAMMAR, { replace: true });
        } else if (rawTab === 'speaking') {
            navigate(ROUTES.ENGLISH_SPEAKING, { replace: true });
        }
    }, [rawTab, navigate]);

    const normalizeTab = (t) => {
        if (t === 'dictation' || t === 'listening') return 'listening';
        if (t === 'part5' || t === 'reading') return 'reading';
        if (t === 'writing') return 'writing';
        if (t === 'minitest') return 'minitest';
        return 'listening';
    };

    const [activeTab, setActiveTab] = useState(() => normalizeTab(rawTab));
    const [readingMode, setReadingMode] = useState(() => (rawTab === 'part5' ? 'part5' : 'passages'));

    useEffect(() => {
        if (!rawTab) return;
        if (rawTab === 'part5') {
            setActiveTab('reading');
            setReadingMode('part5');
        } else if (['listening', 'dictation', 'reading', 'writing', 'minitest'].includes(rawTab)) {
            setActiveTab(normalizeTab(rawTab));
        }
    }, [rawTab]);

    const handleTabSwitch = (tabId) => {
        const normalized = normalizeTab(tabId);
        setActiveTab(normalized);
        if (tabId === 'part5') setReadingMode('part5');
        if (tabId === 'reading') setReadingMode('passages');
        setSearchParams({ tab: normalized }, { replace: true });
    };

    const handleJumpFromMiniTest = (target) => {
        if (target === 'grammar') {
            navigate(ROUTES.ENGLISH_GRAMMAR);
        } else if (target === 'part5') {
            setActiveTab('reading');
            setReadingMode('part5');
            setSearchParams({ tab: 'reading' }, { replace: true });
        } else {
            handleTabSwitch(target);
        }
    };

    return (
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-2 pb-6 space-y-3.5">
            {/* Clean Single-Row 4-Tab Bar (Zero Redundant Header Bloat) */}
            <div className="grid grid-cols-4 gap-1.5 bg-slate-100/95 dark:bg-slate-800/85 p-1.5 rounded-2xl border-2 border-slate-200/70 dark:border-slate-700/70">
                {examTabs.map(tab => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleTabSwitch(tab.id)}
                            className={`flex items-center justify-center gap-1.5 py-2 sm:py-2.5 px-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none ${
                                isActive
                                    ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 border-2 border-emerald-400/50 border-b-4 border-b-emerald-500 shadow-sm active:translate-y-0.5 active:border-b-2'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-700/50 border-2 border-transparent'
                            }`}
                        >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="hidden sm:inline truncate">{tab.label}</span>
                            <span className="sm:hidden truncate">{tab.short}</span>
                        </button>
                    );
                })}
            </div>

            {/* Tab 1: Listening Dictation */}
            {activeTab === 'listening' && <EnglishDictationLab userId={userId} awardXP={awardXP} />}

            {/* Tab 2: Reading & TOEIC Part 5 (clean 2-pill sub-switch) */}
            {activeTab === 'reading' && (
                <div className="space-y-3.5">
                    <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-2xs">
                        <button
                            type="button"
                            onClick={() => setReadingMode('passages')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                readingMode === 'passages'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <BookOpen className="w-4 h-4" /> Đọc hiểu ({ENGLISH_READING_PASSAGES.length} bài)
                        </button>
                        <button
                            type="button"
                            onClick={() => setReadingMode('part5')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                readingMode === 'part5'
                                    ? 'bg-sky-500 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <Zap className="w-4 h-4" /> TOEIC Part 5 ({TOEIC_PART5_QUESTIONS.length} câu)
                        </button>
                    </div>

                    {readingMode === 'passages' ? (
                        <EnglishReadingStudio
                            allCards={allCards}
                            onSaveNewCard={handleSaveNewCard}
                            awardXP={awardXP}
                        />
                    ) : (
                        <ToeicPart5Drill userId={userId} awardXP={awardXP} />
                    )}
                </div>
            )}

            {/* Tab 3: Writing AI Examiner */}
            {activeTab === 'writing' && (
                <EnglishWritingExaminer
                    userId={userId}
                    aiCreditsRemaining={aiCreditsRemaining}
                    canUserUseAI={canUserUseAI}
                    awardXP={awardXP}
                />
            )}

            {/* Tab 4: Timed Diagnostic Mini-Tests */}
            {activeTab === 'minitest' && (
                <EnglishMiniTestLab
                    userId={userId}
                    awardXP={awardXP}
                    onJumpToTab={handleJumpFromMiniTest}
                />
            )}
        </div>
    );
};

export default EnglishExamHubScreen;
