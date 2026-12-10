import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import LoadingIndicator from '../ui/LoadingIndicator';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, BookOpen, CheckCircle, Zap, Cpu } from 'lucide-react'
import { db, appId } from '../../config/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getSharedKanjiList, getCachedKanjiList, getSharedKanjiProgress, getCachedKanjiProgress } from '../../utils/kanjiService';
import { ROUTES } from '../../router';
import { getJotobaKanjiData } from '../../data/jotobaKanjiData';
import { TopTabBar, PremiumLockedModal } from '../ui';
import { KANJI_TABS } from '../../config/tabs';
import useMenuTransition from '../../hooks/useMenuTransition';
// JLPT Levels configuration
const JLPT_CONFIG = {
    N5: { label: 'N5', sublabel: 'Cơ bản', color: 'emerald', totalDays: 12, kanjiPerDay: 10, gradient: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-500', light: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-300 dark:border-emerald-700' },
    N4: { label: 'N4', sublabel: 'Sơ cấp', color: 'sky', totalDays: 21, kanjiPerDay: 10, gradient: 'from-sky-500 to-cyan-500', bg: 'bg-sky-500', light: 'bg-sky-50 dark:bg-sky-900/20', text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-300 dark:border-sky-700' },
    N3: { label: 'N3', sublabel: 'Trung cấp', color: 'cyan', totalDays: 38, kanjiPerDay: 10, gradient: 'from-cyan-500 to-teal-500', bg: 'bg-cyan-500', light: 'bg-cyan-50 dark:bg-cyan-900/20', text: 'text-cyan-600 dark:text-cyan-400', border: 'border-cyan-300 dark:border-cyan-700' },
    N2: { label: 'N2', sublabel: 'Thượng trung cấp', color: 'amber', totalDays: 51, kanjiPerDay: 10, gradient: 'from-orange-500 to-amber-500', bg: 'bg-amber-500', light: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-300 dark:border-amber-700' },
    N1: { label: 'N1', sublabel: 'Cao cấp', color: 'rose', totalDays: 131, kanjiPerDay: 10, gradient: 'from-rose-500 to-pink-500', bg: 'bg-rose-500', light: 'bg-rose-50 dark:bg-rose-900/20', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-300 dark:border-rose-700' },
};
const KanjiStudyScreen = ({ profile = null, isAdmin = false }) => {
    const { t } = useLanguage();
    const fadeWholePage = useMenuTransition();
    const navigate = useNavigate();
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [lockedPkgName, setLockedPkgName] = useState('Kanji Zen');
    const [selectedLevel, setSelectedLevel] = useState('N5');
    
    const [kanjiList, setKanjiList] = useState(() => getCachedKanjiList() || []);
    const [completedDays, setCompletedDays] = useState(() => getCachedKanjiProgress() || {});
    const [loading, setLoading] = useState(() => {
        const hasKanji = !!getCachedKanjiList();
        const hasProgress = !!getCachedKanjiProgress();
        return !(hasKanji && hasProgress);
    });
    
    const userId = getAuth().currentUser?.uid;

    // Helper to determine initial uncompleted day synchronously
    const initialDay = useMemo(() => {
        if (kanjiList.length === 0) return 1;
        const levelKanjiItems = kanjiList.filter(k => k.level === selectedLevel);
        const levelDaysCount = Math.ceil(levelKanjiItems.length / 10) || JLPT_CONFIG[selectedLevel]?.totalDays || 12;
        for (let d = 1; d <= levelDaysCount; d++) {
            if (!completedDays[`${selectedLevel}_${d}`]) {
                return d;
            }
        }
        return levelDaysCount;
    }, [kanjiList, selectedLevel, completedDays]);

    const [currentDay, setCurrentDay] = useState(() => initialDay);

    // Keep currentDay in sync if initialDay changes (e.g. after loading completed)
    useEffect(() => {
        setCurrentDay(initialDay);
    }, [initialDay]);

    // Load kanji and progress from Firebase/Cache
    useEffect(() => {
        let isMounted = true;
        const safetyTimer = setTimeout(() => {
            if (isMounted) setLoading(false);
        }, 2000);

        const loadData = async () => {
            try {
                const kanjiData = await getSharedKanjiList();
                if (isMounted) setKanjiList(kanjiData);
                if (userId) {
                    const progress = await getSharedKanjiProgress(userId);
                    if (isMounted) setCompletedDays(progress);
                }
            } catch (e) {
                console.error('Error loading kanji:', e);
            } finally {
                clearTimeout(safetyTimer);
                if (isMounted) setLoading(false);
            }
        };
        loadData();

        return () => {
            isMounted = false;
            clearTimeout(safetyTimer);
        };
    }, [userId]);

    // Precompute total days for each level once kanjiList changes to avoid doing it in tabs rendering loop
    const levelDaysMap = useMemo(() => {
        const map = {};
        Object.keys(JLPT_CONFIG).forEach(lvl => {
            const count = kanjiList.filter(k => k.level === lvl).length;
            map[lvl] = Math.ceil(count / 10) || JLPT_CONFIG[lvl]?.totalDays || 12;
        });
        return map;
    }, [kanjiList]);

    // Precompute completed status for each level
    const completedLevelsMap = useMemo(() => {
        const map = {};
        Object.keys(JLPT_CONFIG).forEach(lvl => {
            const levelDays = levelDaysMap[lvl] || 12;
            let isCompleted = true;
            for (let d = 1; d <= levelDays; d++) {
                if (!completedDays[`${lvl}_${d}`]) {
                    isCompleted = false;
                    break;
                }
            }
            map[lvl] = isCompleted;
        });
        return map;
    }, [levelDaysMap, completedDays]);

    // Get kanji for selected level, sorted matching Tra cứu Kanji (OpenJLPT order → stroke count → frequency)
    const levelKanji = useMemo(() => {
        const filtered = kanjiList.filter(k => k.level === selectedLevel);
        const mapped = filtered.map(k => {
            const jData = getJotobaKanjiData(k.character);
            return {
                item: k,
                openJlptOrder: k.openJlptOrder || jData?.openJlptOrder || 9999,
                stroke: jData?.stroke_count || parseInt(k.strokeCount) || 999,
                freq: jData?.frequency || 9999
            };
        });
        mapped.sort((a, b) => {
            if (a.openJlptOrder !== b.openJlptOrder) return a.openJlptOrder - b.openJlptOrder;
            if (a.stroke !== b.stroke) return a.stroke - b.stroke;
            return a.freq - b.freq;
        });
        return mapped.map(x => x.item);
    }, [kanjiList, selectedLevel]);

    // Calculate total days for level
    const totalDays = useMemo(() => {
        return levelDaysMap[selectedLevel] || 12;
    }, [levelDaysMap, selectedLevel]);

    // Get kanji for current day (10 kanji per day)
    const todayKanji = useMemo(() => {
        const startIndex = (currentDay - 1) * 10;
        return levelKanji.slice(startIndex, startIndex + 10);
    }, [levelKanji, currentDay]);

    // Check if a specific day is completed
    const isDayCompleted = (lvl, d) => {
        return !!completedDays[`${lvl}_${d}`];
    };

    // Count completed days for selected level
    const completedDaysCount = useMemo(() => {
        let count = 0;
        for (let d = 1; d <= totalDays; d++) {
            if (isDayCompleted(selectedLevel, d)) count++;
        }
        return count;
    }, [completedDays, selectedLevel, totalDays]);

    // Calculate stats
    const stats = useMemo(() => {
        const totalKanji = levelKanji.length;
        const kanjiLearned = completedDaysCount * 10;
        const progress = totalKanji > 0 ? Math.round((kanjiLearned / totalKanji) * 100) : 0;
        return {
            daysProgress: `${completedDaysCount}/${totalDays}`,
            kanjiLearned: Math.min(kanjiLearned, totalKanji),
            streak: completedDaysCount,
            progressPercent: progress,
            totalKanji,
        };
    }, [levelKanji, completedDaysCount, totalDays]);

    // Auto-set current day to next uncompleted day (fallback / sync)
    useEffect(() => {
        if (loading || kanjiList.length === 0) return;
        let nextDay = 1;
        for (let d = 1; d <= totalDays; d++) {
            if (!isDayCompleted(selectedLevel, d)) {
                nextDay = d;
                break;
            }
            nextDay = totalDays;
        }
        if (currentDay !== nextDay) {
            setCurrentDay(nextDay);
        }
    }, [selectedLevel, completedDays, totalDays, loading, kanjiList]);

    const hasKanjiAccess = isAdmin || profile?.isPremiumUnlocked || profile?.isPremium || (profile?.unlockedSpecializedPackages || []).includes('kanji_zen') || (profile?.unlockedSpecializedPackages || []).includes('premium');

    const handleStartStudy = () => {
        if (selectedLevel !== 'N5' && !hasKanjiAccess) {
            setLockedPkgName('Kanji Zen');
            setShowPremiumModal(true);
            return;
        }
        navigate(`${ROUTES.KANJI_STUDY}/lesson?level=${selectedLevel}&day=${currentDay}`);
    };

    const isLevelCompleted = (levelKey) => {
        return !!completedLevelsMap[levelKey];
    };
    const config = JLPT_CONFIG[selectedLevel];
    const progressRadius = 50;
    const progressCircumference = 2 * Math.PI * progressRadius;
    const progressOffset = progressCircumference - (stats.progressPercent / 100) * progressCircumference;
    const dayNumbers = useMemo(() => Array.from({ length: totalDays }, (_, i) => i + 1), [totalDays]);
    const isCurrentDayDone = isDayCompleted(selectedLevel, currentDay);

    if (loading) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={KANJI_TABS} />
                <div className="animate-fade-in">
                    <LoadingIndicator text={t('kanji.loadingRoadmap', 'Đang tải lộ trình học...')} />
                </div>
            </div>
        );
    }
    return (
        <div className="w-full pb-28 sm:pb-16 transition-colors duration-300">
            <TopTabBar tabs={KANJI_TABS} />
            <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-8 space-y-3 sm:space-y-4 mt-2.5 sm:mt-4 animate-fade-in">
                {/* 1. Level Progression Tabs (Compact 5-col segmented bar right on top) */}
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-2xl grid grid-cols-5 gap-1 sm:gap-1.5 select-none border border-slate-200/90 dark:border-slate-800 shadow-xs">
                    {Object.entries(JLPT_CONFIG).map(([level, cfg]) => {
                        const isSelected = selectedLevel === level;
                        const isCompleted = isLevelCompleted(level);
                        const isLocked = level !== 'N5' && !hasKanjiAccess;
                        return (
                            <button
                                type="button"
                                key={level}
                                onClick={() => {
                                    if (isLocked) {
                                        setLockedPkgName('Kanji Zen');
                                        setShowPremiumModal(true);
                                    } else {
                                        setSelectedLevel(level);
                                        const levelKanjiItems = kanjiList.filter(k => k.level === level);
                                        const levelDaysCount = Math.ceil(levelKanjiItems.length / 10) || JLPT_CONFIG[level]?.totalDays || 12;
                                        let nextDay = 1;
                                        for (let d = 1; d <= levelDaysCount; d++) {
                                            if (!completedDays[`${level}_${d}`]) {
                                                nextDay = d;
                                                break;
                                            }
                                            nextDay = levelDaysCount;
                                        }
                                        setCurrentDay(nextDay);
                                    }
                                }}
                                className={`py-2 sm:py-2.5 px-1 sm:px-2 rounded-xl text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none active:scale-95 ${isSelected
                                        ? 'bg-emerald-500 text-white shadow-sm border-b-2 border-emerald-700'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                                    }`}
                            >
                                <div className="flex items-center gap-0.5 sm:gap-1">
                                    <span className={`text-xs sm:text-sm font-black ${isSelected ? 'text-white' : 'text-slate-700 dark:text-slate-300'} flex items-center gap-0.5`}>
                                        {cfg.label}
                                        {isLocked && <span className="text-[9px]">🔒</span>}
                                    </span>
                                    {isCompleted && (
                                        <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-black ${isSelected ? 'bg-white text-emerald-600' : 'bg-emerald-500 text-white'}`}>✓</span>
                                    )}
                                </div>
                                <span className={`hidden sm:inline-block text-[9px] font-bold tracking-wide truncate max-w-full ${isSelected ? 'text-emerald-50' : 'text-slate-400 dark:text-slate-500'}`}>
                                    {cfg.sublabel}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* 2. Unified Compact Hero + Progress Card (Replaces duplicate stacked progress cards) */}
                <div className="relative overflow-hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-slate-800 dark:text-slate-100 shadow-xs">
                    <div className="absolute -top-10 -right-10 w-44 h-44 bg-emerald-500/8 dark:bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

                    <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-5">
                        <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                                    JLPT {selectedLevel} • {config.sublabel}
                                </span>
                                <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                    {stats.daysProgress} ngày
                                </span>
                            </div>

                            <h1 className="text-base sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
                                {t('kanji.conquerKanji', 'Lộ trình học Kanji')} {selectedLevel}
                            </h1>

                            <p className="text-[11.5px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold leading-snug">
                                10 chữ/ngày • Đã học <span className="text-emerald-600 dark:text-emerald-400 font-black">{stats.kanjiLearned}/{stats.totalKanji}</span> chữ ({totalDays} ngày)
                            </p>
                        </div>

                        {/* Compact Circular Progress Gauge */}
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 bg-slate-50 dark:bg-slate-950/80 rounded-full p-1 border border-slate-200/90 dark:border-slate-800 flex items-center justify-center">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                                <circle cx="60" cy="60" r={progressRadius} fill="none" stroke="rgba(148, 163, 184, 0.2)" strokeWidth="10" />
                                <circle cx="60" cy="60" r={progressRadius} fill="none" stroke="#10b981" strokeWidth="10" strokeLinecap="round"
                                    strokeDasharray={progressCircumference} strokeDashoffset={progressOffset}
                                    className="transition-all duration-700 ease-out" />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-xs sm:text-base font-black font-mono tabular-nums text-slate-900 dark:text-white leading-none">{stats.progressPercent}%</span>
                                <span className="text-[7px] sm:text-[8px] text-emerald-600 dark:text-emerald-400 font-bold uppercase mt-0.5">{t('kanji.progress', 'Tiến độ')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Linear bar + CTA row */}
                    <div className="relative z-10 mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="text-slate-600 dark:text-slate-300">
                                    Ngày {currentDay} / {totalDays}
                                </span>
                                <span className={isCurrentDayDone ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'text-amber-600 dark:text-amber-400 font-extrabold'}>
                                    {isCurrentDayDone ? '✓ Đã hoàn thành' : `${todayKanji.length} chữ cần học`}
                                </span>
                            </div>
                            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                                    style={{ width: `${Math.max(stats.progressPercent, isCurrentDayDone ? 100 : 6)}%` }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleStartStudy}
                            className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl sm:rounded-2xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px] select-none shrink-0"
                        >
                            <Zap className="w-4 h-4 fill-current" />
                            <span>{isCurrentDayDone ? `Ôn lại ngày ${currentDay}` : `Học ngày ${currentDay}`}</span>
                        </button>
                    </div>
                </div>

                {/* 3. Interactive Day Selector Strip (Native mobile horizontal/scrollable day pills) */}
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('kanji.selectDay', 'Chọn ngày học')}
                            </span>
                            <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">
                                Ngày {currentDay}/{totalDays}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setCurrentDay(d => Math.max(1, d - 1))}
                                disabled={currentDay <= 1}
                                className="w-8 h-8 rounded-xl border border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center"
                                aria-label="Ngày trước"
                            >
                                <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-slate-300 stroke-[2.5]" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentDay(d => Math.min(totalDays, d + 1))}
                                disabled={currentDay >= totalDays}
                                className="w-8 h-8 rounded-xl border border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center"
                                aria-label="Ngày sau"
                            >
                                <ChevronRight className="w-4 h-4 text-slate-700 dark:text-slate-300 stroke-[2.5]" />
                            </button>
                        </div>
                    </div>

                    {/* Horizontal scrollable day pills */}
                    <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 custom-scrollbar -mx-0.5 px-0.5">
                        {dayNumbers.map((dayNum) => {
                            const done = isDayCompleted(selectedLevel, dayNum);
                            const active = currentDay === dayNum;
                            return (
                                <button
                                    type="button"
                                    key={dayNum}
                                    onClick={() => setCurrentDay(dayNum)}
                                    className={`relative shrink-0 min-w-[44px] h-11 px-2.5 rounded-xl font-black text-xs transition-all cursor-pointer select-none flex flex-col items-center justify-center active:scale-95 ${
                                        active
                                            ? 'bg-emerald-500 text-white border-b-3 border-emerald-700 shadow-sm'
                                            : done
                                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/70'
                                                : 'bg-slate-100/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                                    }`}
                                >
                                    <span className="leading-none font-mono">{dayNum}</span>
                                    {done && (
                                        <span className={`text-[8px] font-black mt-0.5 leading-none ${active ? 'text-emerald-100' : 'text-emerald-500'}`}>
                                            ✓
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 4. "Kanji Ngày X" Dense Mobile Tile Grid (Matches Tra cứu Kanji native aesthetic) */}
                <div id="lesson-panel" className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs space-y-3.5">
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                                    {t('kanji.kanjiOfDay', 'Kanji ngày {day}').replace('{day}', currentDay)}
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                                    {todayKanji.length} chữ Hán • JLPT {selectedLevel}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleStartStudy}
                            className="flex items-center gap-1.5 px-3.5 sm:px-5 py-2 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-3 border-emerald-700 text-white text-[11px] sm:text-xs font-black tracking-wide uppercase rounded-xl transition-all shadow-xs cursor-pointer select-none shrink-0"
                        >
                            <Zap className="w-3.5 h-3.5 fill-current text-white" />
                            {t('kanji.learnNow', 'Học ngay')}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
                        {todayKanji.length > 0 ? (
                            todayKanji.map((kanji, index) => {
                                const jData = getJotobaKanjiData(kanji.character);
                                const meaningTip = kanji.sinoViet || jData?.sinoViet || '';
                                const translation = kanji.meaning || jData?.meaningVi || jData?.meanings?.slice(0, 2).join(', ') || '';
                                const strokes = jData?.stroke_count || kanji.strokeCount || 8;
                                return (
                                    <button
                                        type="button"
                                        key={kanji.id || index}
                                        onClick={handleStartStudy}
                                        className="relative flex flex-col items-center justify-center text-center bg-slate-50/90 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 border border-b-3 border-slate-200/90 dark:border-slate-700/80 hover:border-emerald-400 dark:hover:border-emerald-600 rounded-2xl p-3 sm:p-3.5 transition-all active:translate-y-0.5 cursor-pointer group"
                                    >
                                        <span className="absolute top-2 left-2 text-[9px] bg-slate-200/70 dark:bg-slate-700/80 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-md font-bold font-mono">
                                            {strokes} nét
                                        </span>
                                        {isCurrentDayDone && (
                                            <CheckCircle className="absolute top-2 right-2 w-3.5 h-3.5 text-emerald-500" />
                                        )}
                                        <div className="font-japanese text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mt-3 mb-1.5 group-hover:scale-105 transition-transform">
                                            {kanji.character}
                                        </div>
                                        <h4 className="text-[11px] font-black text-sky-600 dark:text-cyan-400 uppercase tracking-wider truncate w-full">
                                            {meaningTip || '—'}
                                        </h4>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold truncate w-full mt-0.5">
                                            {translation || '—'}
                                        </p>
                                    </button>
                                );
                            })
                        ) : (
                            Array.from({ length: 10 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl p-3.5 h-28 gap-2"
                                >
                                    <div className="w-10 h-10 bg-white dark:bg-slate-800 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-center text-slate-300 text-xl font-bold font-japanese">
                                        ?
                                    </div>
                                    <div className="w-12 h-2.5 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                                    <div className="w-16 h-2 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
            {/* Premium Locked Modal */}
            <PremiumLockedModal 
                isOpen={showPremiumModal} 
                onClose={() => setShowPremiumModal(false)} 
                pkgName={lockedPkgName} 
            />
        </div>
    );
};
export default KanjiStudyScreen;
