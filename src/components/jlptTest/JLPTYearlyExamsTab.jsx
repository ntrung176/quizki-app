import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Calendar, Clock, Headphones, Lock, Unlock, FileText, Plus,
    Printer, Sparkles, Award, PlusCircle, AlertCircle, Edit3, Trash2
} from 'lucide-react';
import { ROUTES } from '../../router';
import {
    LEVEL_GRADIENTS,
    getTestQuestionCount,
    getTestStatus as resolveTestStatus,
    getTestScore as resolveTestScore
} from './jlptConstants';
import JLPTCardActionButtons from './JLPTCardActionButtons';
import {
    JLPT_SESSIONS,
    parseYearlyExamMeta,
    testHasListening,
    getOfficialJlptTiming,
    getOfficialJlptTotalMinutes,
    loadStoredCustomJlptYears,
    getDynamicJlptYears
} from './jlptYearlyConstants';
import {
    fetchCustomJlptYears,
    saveCustomJlptYear
} from '../../services/ai/jlptAuthoringService';
import { showToast } from '../../utils/toast';

const isMockExamTest = (t) => Boolean(
    t?.category === 'mock'
    || t?.isMockExam
    || String(t?.bookSlug || '').startsWith('mock_')
);

const JLPTYearlyExamsTab = ({
    tests = [],
    completedTests = {},
    savedProgresses = {},
    selectedLevel = 'N3',
    searchQuery = '',
    canEdit = false,
    onEditTest = null,
    onDeleteTest = null,
    hasPremiumAccess = false,
    startTest,
    reviewTest,
    handleStartPrint,
    handleToggleTestPremium,
    handleToggleTestFixed,
    setShowPremiumModal,
    setLockedPkgName
}) => {
    const [subSection, setSubSection] = useState('yearly'); // 'yearly' | 'mock'
    const [customYears, setCustomYears] = useState(() => loadStoredCustomJlptYears());
    const [showAllEmptyYears, setShowAllEmptyYears] = useState(false);
    const [addingYear, setAddingYear] = useState(false);

    useEffect(() => {
        let active = true;
        fetchCustomJlptYears()
            .then((years) => {
                if (active && Array.isArray(years) && years.length > 0) {
                    setCustomYears((prev) => Array.from(new Set([...prev, ...years])).sort((a, b) => b - a));
                }
            })
            .catch(() => {});
        return () => { active = false; };
    }, []);

    const activeMatrixLevel = selectedLevel === 'all' ? 'N3' : selectedLevel;

    const getTestStatus = useCallback(
        (test) => resolveTestStatus(test, completedTests, savedProgresses),
        [completedTests, savedProgresses]
    );

    const getTestScore = (test) => resolveTestScore(test, completedTests);

    // Index all yearly tests found in tests array (strictly excluding mock exams & Mondai listening splits)
    const yearlyTests = useMemo(() => {
        const list = [];
        tests.forEach((t) => {
            if (!t || !t.id) return;
            if (t.category === 'mondai_listening' || (t.isSkillTest && t.mondaiNumber)) return;
            if (isMockExamTest(t)) return;
            const meta = parseYearlyExamMeta(t);
            if (!meta.isYearly && t.category !== 'yearly') return;
            list.push({ test: t, meta });
        });
        return list;
    }, [tests]);

    // Index all mock exams authored from books or external materials
    const mockTests = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        return tests
            .filter((t) => {
                if (!t || !t.id) return false;
                if (t.category === 'mondai_listening' || (t.isSkillTest && t.mondaiNumber)) return false;
                if (!isMockExamTest(t)) return false;
                if (selectedLevel !== 'all' && t.level !== selectedLevel) return false;
                if (q) {
                    const hit = (t.title || '').toLowerCase().includes(q)
                        || (t.sourceName || '').toLowerCase().includes(q)
                        || (t.description || '').toLowerCase().includes(q);
                    if (!hit) return false;
                }
                return true;
            })
            .sort((a, b) => {
                const ta = Number(a.updatedAt || a.createdAt || 0);
                const tb = Number(b.updatedAt || b.createdAt || 0);
                if (tb !== ta) return tb - ta;
                return String(a.title || '').localeCompare(String(b.title || ''), 'vi');
            });
    }, [tests, selectedLevel, searchQuery]);

    // Map by `${level}_${year}_${session}`
    const examSlotMap = useMemo(() => {
        const map = new Map();
        yearlyTests.forEach(({ test, meta }) => {
            if (!meta.year || !meta.session) return;
            const key = `${test.level || 'N3'}_${meta.year}_${meta.session}`;
            const prev = map.get(key);
            if (!prev || (!test.isSkillTest && prev.isSkillTest) || (testHasListening(test) && !testHasListening(prev))) {
                map.set(key, test);
            }
        });
        return map;
    }, [yearlyTests]);

    const dynamicYears = useMemo(
        () => getDynamicJlptYears(tests, customYears),
        [tests, customYears]
    );

    const nextYearToAdd = useMemo(() => {
        const maxPopulatedYear = yearlyTests.reduce((acc, { meta }) => Math.max(acc, Number(meta?.year) || 0), 2025);
        const maxCustomYear = customYears.reduce((acc, y) => Math.max(acc, Number(y) || 0), 2025);
        return Math.max(2025, maxPopulatedYear, maxCustomYear) + 1;
    }, [yearlyTests, customYears]);

    const handleAddNextYear = async () => {
        if (!canEdit || addingYear) return;
        setAddingYear(true);
        try {
            const updated = await saveCustomJlptYear(nextYearToAdd, customYears);
            setCustomYears(updated);
            showToast(`Đã thêm năm ${nextYearToAdd}`, 'success');
        } catch {
            showToast(`Không thể thêm năm ${nextYearToAdd}`, 'error');
        } finally {
            setAddingYear(false);
        }
    };

    const displayYears = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        const customSet = new Set(customYears);
        return dynamicYears.filter((yr) => {
            const matchingFilled = JLPT_SESSIONS.some((sess) => {
                const existing = examSlotMap.get(`${activeMatrixLevel}_${yr}_${sess.id}`);
                if (!existing) return false;
                if (!q) return true;
                return (existing.title || '').toLowerCase().includes(q) || String(yr).includes(q);
            });
            if (matchingFilled) return true;
            if (q) return false;
            if (canEdit && (customSet.has(yr) || showAllEmptyYears)) return true;
            return false;
        });
    }, [dynamicYears, customYears, examSlotMap, activeMatrixLevel, searchQuery, canEdit, showAllEmptyYears]);

    // Flat sorted yearly tests when selectedLevel === 'all'
    const flatYearlyTests = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        return yearlyTests
            .filter(({ test, meta }) => {
                if (selectedLevel !== 'all' && test.level !== selectedLevel) return false;
                if (q) {
                    const hit = (test.title || '').toLowerCase().includes(q)
                        || (test.description || '').toLowerCase().includes(q)
                        || (meta.periodKey || '').includes(q);
                    if (!hit) return false;
                }
                return true;
            })
            .sort((a, b) => {
                if ((b.meta.year || 0) !== (a.meta.year || 0)) return (b.meta.year || 0) - (a.meta.year || 0);
                return Number(b.meta.session || 0) - Number(a.meta.session || 0);
            });
    }, [yearlyTests, selectedLevel, searchQuery]);

    const renderFilledTestCard = (test, periodLabel) => {
        const status = getTestStatus(test);
        const score = getTestScore(test);
        const totalQ = getTestQuestionCount(test);
        const hasAudio = testHasListening(test);
        const periodMeta = parseYearlyExamMeta(test);
        const isLocked = (test.level !== 'N5' || test.isPremium) && !hasPremiumAccess;
        const lvlGradient = LEVEL_GRADIENTS[test.level] || 'from-emerald-500 to-sky-600';
        const showLevelBadge = selectedLevel === 'all';
        const rawTitle = String(test?.title || '').trim();
        const normalizedPeriod = String(periodLabel || '').trim();
        const titleAlreadyHasPeriod = Boolean(
            (periodMeta?.year && rawTitle.includes(String(periodMeta.year)))
            || (normalizedPeriod && rawTitle.toLowerCase().includes(normalizedPeriod.toLowerCase()))
        );
        const showPeriodPill = Boolean(normalizedPeriod) && !titleAlreadyHasPeriod;

        return (
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 p-3.5 sm:p-4 hover:border-emerald-400 dark:hover:border-emerald-500 sm:hover:shadow-md transition-all flex flex-col justify-between gap-3">
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {showLevelBadge && (
                                <span className={`px-2.5 py-0.5 rounded-lg bg-gradient-to-r ${lvlGradient} text-white font-black text-[11px]`}>
                                    {test.level}
                                </span>
                            )}
                            {showPeriodPill && (
                                <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-black text-[11px]">
                                    {periodLabel}
                                </span>
                            )}
                            {hasAudio ? (
                                <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[11px] flex items-center gap-1">
                                    <Headphones className="w-3 h-3" />
                                    Nghe
                                </span>
                            ) : canEdit && (
                                <Link
                                    to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=append&testId=${encodeURIComponent(test.id)}&level=${test.level}&year=${periodMeta.year || 2024}&session=${periodMeta.session || '12'}`}
                                    className="px-2.5 py-0.5 rounded-xl bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-2 border-b-sky-700 active:translate-y-0.5 text-white font-black text-[10px] flex items-center gap-1 transition-all"
                                    title="Mở Studio ghép thêm phần Nghe vào đề này mà vẫn giữ nguyên Từ vựng/Đọc"
                                >
                                    <PlusCircle className="w-3 h-3" />
                                    Thêm Nghe
                                </Link>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            {canEdit && handleToggleTestFixed && (
                                <label
                                    onClick={(e) => e.stopPropagation()}
                                    className={`flex items-center gap-1 cursor-pointer select-none text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                                        test.isFixed || test.isDataStandardized
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={!!(test.isFixed || test.isDataStandardized)}
                                        onChange={(e) => handleToggleTestFixed(e, test)}
                                        className="w-3 h-3 accent-emerald-500 cursor-pointer"
                                    />
                                    <span>{test.isFixed || test.isDataStandardized ? 'Chuẩn' : 'Mới'}</span>
                                </label>
                            )}
                            {canEdit && handleToggleTestPremium && (
                                <button
                                    type="button"
                                    onClick={(e) => handleToggleTestPremium(e, test)}
                                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 cursor-pointer"
                                >
                                    {test.isPremium ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                                </button>
                            )}
                            {status === 'completed' && (() => {
                                const testId = test?.id || test?._id;
                                const completedEntry = completedTests[testId] || completedTests[String(testId)];
                                const js = completedEntry?.jlptScore;
                                const hasJlpt = js && typeof js.totalScore === 'number';
                                const isPass = hasJlpt ? js.passed : (score !== null && score >= 60);
                                return (
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                                        isPass
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                                    }`}>
                                        {hasJlpt
                                            ? `${js.passed ? 'Đỗ' : 'Trượt'} ${js.totalScore}/${js.maxScore}đ`
                                            : (score !== null ? `✓ ${score}%` : 'Xong')}
                                    </span>
                                );
                            })()}
                        </div>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {test.title}
                    </h4>

                    <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                            <Award className="w-3.5 h-3.5 text-emerald-500" />
                            {totalQ} câu
                        </span>
                        <span>·</span>
                        {(() => {
                            const timing = getOfficialJlptTiming(test.level, test);
                            const officialMins = getOfficialJlptTotalMinutes(test, hasAudio);
                            return (
                                <span
                                    className="flex items-center gap-1"
                                    title={hasAudio ? `Thi chuẩn JLPT ${officialMins} phút (gồm ${timing.listening} phút Nghe tính riêng)` : `${officialMins} phút`}
                                >
                                    <Clock className="w-3.5 h-3.5 text-sky-500" />
                                    {officialMins} phút
                                </span>
                            );
                        })()}
                    </div>
                </div>

                <div className="pt-2.5 border-t-2 border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleStartPrint && handleStartPrint(test)}
                            className="p-2 rounded-xl border-2 border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-emerald-600 transition cursor-pointer"
                            title="In đề thi"
                        >
                            <Printer className="w-4 h-4" />
                        </button>
                        {canEdit && onEditTest && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEditTest(test);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border-2 border-sky-200 dark:border-sky-800 border-b-2 border-b-sky-300 dark:border-b-sky-900 text-[11px] font-black flex items-center gap-1 transition-all active:translate-y-0.5 cursor-pointer"
                                title="Sửa trực tiếp đề thi này"
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Sửa đề</span>
                            </button>
                        )}
                        {canEdit && onDeleteTest && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteTest(test);
                                }}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="Xóa đề thi này"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <JLPTCardActionButtons
                        test={test}
                        status={status}
                        isLocked={isLocked}
                        startTest={startTest}
                        reviewTest={reviewTest}
                        setLockedPkgName={setLockedPkgName}
                        setShowPremiumModal={setShowPremiumModal}
                    />
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-3.5 sm:space-y-4 animate-fade-in">
            {/* Minimalist 2-section switcher + Admin quick actions */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                        type="button"
                        onClick={() => setSubSection('yearly')}
                        className={`justify-center px-3 sm:px-4 py-2 rounded-xl sm:rounded-2xl border sm:border-2 border-b-3 sm:border-b-4 text-xs font-black transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer select-none flex items-center gap-1.5 sm:gap-2 ${
                            subSection === 'yearly'
                                ? 'bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 text-white'
                                : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>Đề các năm</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setSubSection('mock')}
                        className={`justify-center px-3 sm:px-4 py-2 rounded-xl sm:rounded-2xl border sm:border-2 border-b-3 sm:border-b-4 text-xs font-black transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer select-none flex items-center gap-1.5 sm:gap-2 ${
                            subSection === 'mock'
                                ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-600 border-b-emerald-700 text-white'
                                : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>Đề thi thử</span>
                        {mockTests.length > 0 && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                                subSection === 'mock'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
                            }`}>
                                {mockTests.length}
                            </span>
                        )}
                    </button>
                </div>

                {canEdit && (
                    <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                        {subSection === 'yearly' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleAddNextYear}
                                    disabled={addingYear}
                                    className="justify-center px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 border-2 border-amber-600 border-b-3 sm:border-b-4 border-b-amber-700 active:translate-y-0.5 active:border-b-2 text-white text-[11px] sm:text-xs font-black flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer select-none whitespace-nowrap"
                                    title={`Thêm năm ${nextYearToAdd} để soạn đề kỳ mới`}
                                >
                                    <Plus className="w-3.5 h-3.5 shrink-0" />
                                    <span className="sm:hidden">{nextYearToAdd}</span>
                                    <span className="hidden sm:inline">Thêm năm {nextYearToAdd}</span>
                                </button>
                                {selectedLevel !== 'all' && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAllEmptyYears((v) => !v)}
                                        className={`justify-center px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl border-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer select-none whitespace-nowrap ${
                                            showAllEmptyYears
                                                ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300'
                                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                        }`}
                                    >
                                        {showAllEmptyYears ? 'Ẩn trống' : 'Năm trống'}
                                    </button>
                                )}
                                <Link
                                    to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=yearly&level=${activeMatrixLevel}`}
                                    className="justify-center px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-3 sm:border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-[11px] sm:text-xs font-black flex items-center gap-1 sm:gap-1.5 transition-all select-none whitespace-nowrap"
                                >
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                    <span className="sm:hidden">Soạn đề</span>
                                    <span className="hidden sm:inline">Soạn đề năm</span>
                                </Link>
                            </>
                        ) : (
                            <Link
                                to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=mock&level=${activeMatrixLevel}`}
                                className="col-span-3 justify-center px-4 py-2 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-3 sm:border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs font-black flex items-center gap-1.5 transition-all select-none"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Soạn đề thi thử</span>
                            </Link>
                        )}
                    </div>
                )}
            </div>

            {subSection === 'yearly' ? (
                selectedLevel !== 'all' ? (
                    displayYears.length > 0 ? (
                        <div className="space-y-4">
                            {displayYears.map((yr) => {
                                const q = searchQuery.toLowerCase().trim();
                                return (
                                    <div
                                        key={yr}
                                        className="bg-slate-50/80 dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 border-b-slate-300/70 dark:border-b-slate-950 p-2.5 sm:p-4 space-y-2.5 sm:space-y-3"
                                    >
                                        <div className="flex items-center justify-between px-1">
                                            <span className="px-3.5 py-1 rounded-2xl bg-slate-900 dark:bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 text-white font-black text-xs font-mono">
                                                Năm {yr}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                            {JLPT_SESSIONS.map((sess) => {
                                                const isCancelled2020July = yr === 2020 && sess.id === '07';
                                                const existingTest = examSlotMap.get(`${activeMatrixLevel}_${yr}_${sess.id}`);

                                                if (existingTest) {
                                                    if (q) {
                                                        const match = (existingTest.title || '').toLowerCase().includes(q) || String(yr).includes(q);
                                                        if (!match) return null;
                                                    }
                                                    return (
                                                        <React.Fragment key={sess.id}>
                                                            {renderFilledTestCard(existingTest, `Kỳ ${sess.label}/${yr}`)}
                                                        </React.Fragment>
                                                    );
                                                }

                                                if (q || !canEdit) return null;

                                                if (isCancelled2020July) {
                                                    return (
                                                        <div
                                                            key={sess.id}
                                                            className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/40 p-4 flex items-center gap-2.5 opacity-75"
                                                        >
                                                            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                                                            <div>
                                                                <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                                                                    {activeMatrixLevel} · Tháng 07/2020
                                                                </p>
                                                                <p className="text-[11px] text-slate-400">Kỳ thi bị hủy do COVID-19</p>
                                                            </div>
                                                        </div>
                                                    );
                                                }

                                                return (
                                                    <div
                                                        key={sess.id}
                                                        className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40 p-4 flex items-center justify-between gap-3"
                                                    >
                                                        <div>
                                                            <span className="text-sm font-black text-slate-600 dark:text-slate-300">
                                                                Kỳ {sess.label}/{yr}
                                                            </span>
                                                            <p className="text-[11px] text-slate-400 mt-0.5">Chưa có đề</p>
                                                        </div>

                                                        <Link
                                                            to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=yearly&level=${activeMatrixLevel}&year=${yr}&session=${sess.id}`}
                                                            className="px-3.5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 transition-all select-none"
                                                        >
                                                            <PlusCircle className="w-3.5 h-3.5" />
                                                            <span>Soạn kỳ này</span>
                                                        </Link>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 p-10 text-center space-y-3">
                            <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-sky-500 border-2 border-sky-200 dark:border-sky-800 flex items-center justify-center mx-auto">
                                <Calendar className="w-6 h-6" />
                            </div>
                            <h4 className="text-sm font-black text-slate-800 dark:text-white">
                                Chưa có đề {activeMatrixLevel}
                            </h4>
                            {canEdit && (
                                <div className="pt-1">
                                    <Link
                                        to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=yearly&level=${activeMatrixLevel}`}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs font-black transition-all"
                                    >
                                        <Sparkles className="w-4 h-4" />
                                        <span>Soạn đề năm</span>
                                    </Link>
                                </div>
                            )}
                        </div>
                    )
                ) : flatYearlyTests.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {flatYearlyTests.map(({ test, meta }) => (
                            <React.Fragment key={test.id}>
                                {renderFilledTestCard(test, meta.periodKey || `${meta.session}/${meta.year}`)}
                            </React.Fragment>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 p-10 text-center space-y-2">
                        <h4 className="text-sm font-black text-slate-800 dark:text-white">
                            Chưa có đề các năm nào
                        </h4>
                    </div>
                )
            ) : mockTests.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mockTests.map((test) => (
                        <React.Fragment key={test.id}>
                            {renderFilledTestCard(test, test.sourceName || '')}
                        </React.Fragment>
                    ))}
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 p-10 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 border-2 border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
                        <FileText className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800 dark:text-white">
                        Chưa có đề thi thử {selectedLevel !== 'all' ? selectedLevel : ''}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        {canEdit
                            ? 'Soạn đề thi thử từ sách luyện thi hoặc tài liệu ngoài cho học viên luyện tập.'
                            : 'Các đề thi thử sẽ sớm được cập nhật.'}
                    </p>
                    {canEdit && (
                        <div className="pt-1">
                            <Link
                                to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=mock&level=${activeMatrixLevel}`}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs font-black transition-all"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Soạn đề thi thử</span>
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default JLPTYearlyExamsTab;
