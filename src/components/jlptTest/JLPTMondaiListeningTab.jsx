import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Headphones, Lock, Unlock, Award, PlusCircle, Loader2, Edit3, Trash2
} from 'lucide-react';
import { ROUTES } from '../../router';
import {
    getTestQuestionCount,
    getTestStatus as resolveTestStatus,
    getTestScore as resolveTestScore
} from './jlptConstants';
import JLPTCardActionButtons from './JLPTCardActionButtons';
import { loadJLPTLevelData, ensureFullTestLoaded } from '../../services/jlptDataService';
import {
    getMondaiListForLevel,
    resolveQuestionMondai,
    parseYearlyExamMeta,
    testHasListening
} from './jlptYearlyConstants';

const isStandaloneMondaiDoc = (t) => Boolean(
    t?.category === 'mondai_listening'
    || (t?.isSkillTest && Number(t?.mondaiNumber) > 0)
);

const isMockExamDoc = (t) => Boolean(
    t?.category === 'mock'
    || t?.isMockExam
    || String(t?.bookSlug || '').startsWith('mock_')
);

const JLPTMondaiListeningTab = ({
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
    handleToggleTestPremium,
    setShowPremiumModal,
    setLockedPkgName
}) => {
    const activeLevel = selectedLevel && selectedLevel !== 'all' ? selectedLevel : 'N3';
    const mondaiList = useMemo(() => getMondaiListForLevel(activeLevel), [activeLevel]);
    const [selectedMondai, setSelectedMondai] = useState(1);
    const [hydratedLevelKey, setHydratedLevelKey] = useState('');

    // Keep activeMondai valid when switching between N5/N4 (4 Mondais) and N3/N2/N1 (5 Mondais)
    const activeMondai = mondaiList.some((m) => m.mondai === selectedMondai)
        ? selectedMondai
        : (mondaiList[0]?.mondai || 1);

    const listeningCandidates = useMemo(
        () => tests.filter((t) => t?.level === activeLevel && testHasListening(t)),
        [tests, activeLevel]
    );
    const needsHydrate = useMemo(
        () => listeningCandidates.some((t) => !Array.isArray(t.sections) || t.sections.length === 0),
        [listeningCandidates]
    );
    const loadingLevelBank = needsHydrate && hydratedLevelKey !== activeLevel;

    // Hydrate listening tests of activeLevel so per-exam Mondai packs always have full questions & audio
    useEffect(() => {
        if (!needsHydrate) return undefined;
        let mounted = true;
        Promise.all(
            listeningCandidates.map((t) =>
                t.chunkFile ? ensureFullTestLoaded(t.id, t.level) : Promise.resolve(t)
            )
        )
            .catch(() => loadJLPTLevelData(activeLevel))
            .finally(() => {
                if (mounted) setHydratedLevelKey(activeLevel);
            });
        return () => { mounted = false; };
    }, [activeLevel, listeningCandidates, needsHydrate]);

    const getTestStatus = (test) => resolveTestStatus(test, completedTests, savedProgresses);
    const getTestScore = (test) => resolveTestScore(test, completedTests);

    // Build per-exam Mondai packs for each Mondai (no cross-year compilation; 1 pack = 1 Mondai of 1 exam)
    const packsByMondai = useMemo(() => {
        const map = new Map();
        const coveredPeriodByMondai = new Map();

        mondaiList.forEach((m) => {
            map.set(m.mondai, []);
            coveredPeriodByMondai.set(m.mondai, new Set());
        });

        const levelTests = tests
            .filter((t) => t?.level === activeLevel && testHasListening(t))
            .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));

        // 1. Standalone saved Mondai listening packs take priority (editable/deletable directly)
        levelTests.forEach((t) => {
            if (!isStandaloneMondaiDoc(t)) return;
            const mNum = Number(t.mondaiNumber);
            if (!map.has(mNum)) return;

            const yearMeta = parseYearlyExamMeta(t);
            const year = yearMeta.year || (Number(t.examYear) >= 2000 ? Number(t.examYear) : 0);
            const session = yearMeta.session || (t.examSession ? String(t.examSession).padStart(2, '0') : '');
            const periodKey = year && session ? `${year}-${session}` : (yearMeta.periodKey || '');
            const dedupKey = periodKey ? `period:${periodKey}` : `id:${t.id}`;

            const covered = coveredPeriodByMondai.get(mNum);
            if (covered.has(dedupKey)) return;
            covered.add(dedupKey);

            map.get(mNum).push({
                test: t,
                year,
                session,
                periodKey,
                isDerived: false,
                sourceExam: null
            });
        });

        // 2. Single-exam Mondai packs derived from full yearly / mock exams not yet split into standalone packs
        levelTests.forEach((t) => {
            if (isStandaloneMondaiDoc(t)) return;
            const yearMeta = parseYearlyExamMeta(t);
            const isMock = isMockExamDoc(t);
            const year = isMock ? 0 : (yearMeta.year || (Number(t.examYear) >= 2000 ? Number(t.examYear) : 0));
            const session = isMock ? '' : (yearMeta.session || (t.examSession ? String(t.examSession).padStart(2, '0') : ''));
            const periodKey = year && session ? `${year}-${session}` : '';

            const qsByMondai = new Map();
            (t.sections || []).forEach((sec) => {
                const isListenSec = sec?.type === 'listening' || /聴解|nghe|listening/i.test(sec?.title || '');
                if (!isListenSec || !Array.isArray(sec.questions)) return;
                sec.questions.forEach((q) => {
                    const mNum = resolveQuestionMondai(q, sec.title);
                    if (!map.has(mNum)) return;
                    if (!qsByMondai.has(mNum)) qsByMondai.set(mNum, []);
                    qsByMondai.get(mNum).push(q);
                });
            });

            const fullExamAudio = String(
                t.fullListeningAudioUrl
                || (t.sections || []).find((s) => s?.type === 'listening' && s?.fullAudioUrl)?.fullAudioUrl
                || ''
            ).trim();

            qsByMondai.forEach((qs, mNum) => {
                if (!qs.length) return;
                const dedupKey = periodKey ? `period:${periodKey}` : `exam:${t.id}`;
                const covered = coveredPeriodByMondai.get(mNum);
                if (covered.has(dedupKey)) return;
                covered.add(dedupKey);

                const mMeta = mondaiList.find((m) => m.mondai === mNum) || { mondai: mNum, ja: '', vi: '' };
                const explicitMondaiAudio = String(t.mondaiAudioUrls?.[mNum] || '').trim();
                const normalizedQs = qs.map((q) => {
                    const nextQ = { ...q, mondai: mNum };
                    delete nextQ.sourceBadgeLabel;
                    if (explicitMondaiAudio && !explicitMondaiAudio.startsWith('blob:')) {
                        nextQ.audioUrl = explicitMondaiAudio;
                        delete nextQ.audioStartSec;
                        delete nextQ.audioEndSec;
                    }
                    return nextQ;
                });

                const derivedTest = {
                    id: `jlpt-mondai-view-${t.id}-m${mNum}`,
                    title: t.title,
                    level: activeLevel,
                    timeLimit: 15,
                    isSkillTest: true,
                    skillType: 'listening',
                    category: 'mondai_listening',
                    mondaiNumber: mNum,
                    examYear: year || null,
                    examSession: session || '',
                    sourceName: t.sourceName || '',
                    isMockExam: isMock,
                    hasListening: true,
                    isPremium: Boolean(t.isPremium),
                    updatedAt: t.updatedAt || t.createdAt || 0,
                    ...(explicitMondaiAudio ? { mondaiAudioUrls: { [mNum]: explicitMondaiAudio } } : {}),
                    ...(fullExamAudio ? { fullListeningAudioUrl: fullExamAudio } : {}),
                    sections: [
                        {
                            type: 'listening',
                            title: `Mondai ${mNum}: ${mMeta.ja}${mMeta.vi ? ` · ${mMeta.vi}` : ''}`,
                            questions: normalizedQs
                        }
                    ]
                };

                map.get(mNum).push({
                    test: derivedTest,
                    year,
                    session,
                    periodKey,
                    isDerived: true,
                    sourceExam: t
                });
            });
        });

        return map;
    }, [tests, activeLevel, mondaiList]);

    const activeMeta = useMemo(
        () => mondaiList.find((m) => m.mondai === activeMondai) || mondaiList[0],
        [mondaiList, activeMondai]
    );

    // Filter active Mondai packs & group strictly by year (newest -> oldest), plus mock/other group at bottom
    const { yearGroups, otherPacks, totalVisibleCount } = useMemo(() => {
        const rawPacks = packsByMondai.get(activeMondai) || [];
        const q = searchQuery.toLowerCase().trim();

        const filtered = rawPacks.filter(({ test, year, periodKey }) => {
            if (!q) return true;
            return (test.title || '').toLowerCase().includes(q)
                || (test.sourceName || '').toLowerCase().includes(q)
                || String(year || '').includes(q)
                || (periodKey || '').includes(q);
        });

        const byYear = new Map();
        const others = [];

        filtered.forEach((entry) => {
            if (entry.year > 0) {
                if (!byYear.has(entry.year)) byYear.set(entry.year, []);
                byYear.get(entry.year).push(entry);
            } else {
                others.push(entry);
            }
        });

        const sortedYearGroups = Array.from(byYear.entries())
            .sort(([yA], [yB]) => yB - yA)
            .map(([year, items]) => ({
                year,
                items: items.sort((a, b) => {
                    const sessDiff = Number(b.session || 0) - Number(a.session || 0);
                    if (sessDiff !== 0) return sessDiff;
                    return String(a.test.title || '').localeCompare(String(b.test.title || ''), 'vi');
                })
            }));

        others.sort((a, b) => (Number(b.test.updatedAt) || 0) - (Number(a.test.updatedAt) || 0));

        return {
            yearGroups: sortedYearGroups,
            otherPacks: others,
            totalVisibleCount: filtered.length
        };
    }, [packsByMondai, activeMondai, searchQuery]);

    const renderPackCard = ({ test, year, session, isDerived, sourceExam }) => {
        const status = getTestStatus(test);
        const score = getTestScore(test);
        const qCount = getTestQuestionCount(test);
        const locked = (test.level !== 'N5' || test.isPremium) && !hasPremiumAccess;
        const rawTitle = String(test.title || '').trim();
        const sessionLabel = year && session ? `Kỳ Tháng ${session}/${year}` : '';
        const pillText = test.sourceName
            ? test.sourceName
            : (sessionLabel && !rawTitle.includes(String(year)) ? sessionLabel : '');

        return (
            <div
                key={test.id}
                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 p-3.5 sm:p-4 hover:border-amber-400 dark:hover:border-amber-500 sm:hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {pillText && (
                                <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black">
                                    {pillText}
                                </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[11px] flex items-center gap-1">
                                <Headphones className="w-3 h-3" />
                                1 audio Mondai
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                            {canEdit && !isDerived && handleToggleTestPremium && (
                                <button
                                    type="button"
                                    onClick={(e) => handleToggleTestPremium(e, test)}
                                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500 cursor-pointer"
                                    title="Đổi trạng thái Premium"
                                >
                                    {test.isPremium ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                                </button>
                            )}
                            {status === 'completed' && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                    ✓ {score !== null ? `${score}%` : 'Xong'}
                                </span>
                            )}
                        </div>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {rawTitle}
                    </h4>

                    <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                            <Award className="w-3.5 h-3.5 text-emerald-500" />
                            {qCount} câu
                        </span>
                    </div>
                </div>

                <div className="pt-2.5 border-t-2 border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        {canEdit && onEditTest && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEditTest(isDerived && sourceExam ? sourceExam : test);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:hover:bg-sky-900/60 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                                title={isDerived ? 'Sửa đề gốc' : 'Sửa trực tiếp bộ nghe này'}
                            >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Sửa đề</span>
                            </button>
                        )}
                        {canEdit && !isDerived && onDeleteTest && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteTest(test);
                                }}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                title="Xóa bài nghe này"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <JLPTCardActionButtons
                        test={test}
                        status={status}
                        isLocked={locked}
                        startTest={startTest}
                        reviewTest={reviewTest}
                        setLockedPkgName={setLockedPkgName}
                        setShowPremiumModal={setShowPremiumModal}
                        startLabel="Luyện nghe"
                    />
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-3.5 sm:space-y-4 animate-fade-in">
            {/* Minimalist Mondai switcher bar */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200 dark:border-slate-800 border-b-3 sm:border-b-4 border-b-slate-300 dark:border-b-slate-950 px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                        {mondaiList.map((m) => {
                            const isActive = m.mondai === activeMondai;
                            const count = (packsByMondai.get(m.mondai) || []).length;
                            return (
                                <button
                                    key={`${activeLevel}-m${m.mondai}`}
                                    type="button"
                                    onClick={() => setSelectedMondai(m.mondai)}
                                    className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl border-2 border-b-4 text-[11px] sm:text-xs font-black transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer select-none flex items-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                                        isActive
                                            ? 'bg-amber-500 hover:bg-amber-400 border-amber-600 border-b-amber-700 text-white'
                                            : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    <span>Mondai {m.mondai}</span>
                                    {count > 0 && (
                                        <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-black leading-none ${
                                            isActive
                                                ? 'bg-white/25 text-white'
                                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
                                        }`}>
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}

                        {canEdit && (
                            <Link
                                to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=mondai&level=${activeLevel}&mondai=${activeMondai}`}
                                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-[11px] sm:text-xs font-black flex items-center gap-1 sm:gap-1.5 transition-all select-none shrink-0 sm:ml-auto"
                            >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Soạn M{activeMondai}</span>
                            </Link>
                        )}
                    </div>
                </div>

                {activeMeta && (
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                            <span className="font-japanese">問題{activeMeta.mondai} · {activeMeta.ja}</span>
                            <span className="text-emerald-600 dark:text-emerald-400 ml-1.5">— {activeMeta.vi}</span>
                        </span>
                        {loadingLevelBank && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 dark:text-sky-400 shrink-0">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Đang nạp...
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Yearly-sorted Mondai packs */}
            {totalVisibleCount > 0 ? (
                <div className="space-y-4">
                    {yearGroups.map(({ year, items }) => (
                        <div
                            key={year}
                            className="bg-slate-50/80 dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 border-b-slate-300/70 dark:border-b-slate-950 p-2.5 sm:p-4 space-y-2.5 sm:space-y-3"
                        >
                            <div className="flex items-center justify-between px-1">
                                <span className="px-3.5 py-1 rounded-2xl bg-slate-900 dark:bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 text-white font-black text-xs font-mono">
                                    Năm {year}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {items.map((entry) => renderPackCard(entry))}
                            </div>
                        </div>
                    ))}

                    {otherPacks.length > 0 && (
                        <div className="bg-slate-50/80 dark:bg-slate-900/50 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 border-b-slate-300/70 dark:border-b-slate-950 p-4 space-y-3">
                            <div className="flex items-center justify-between px-1">
                                <span className="px-3.5 py-1 rounded-2xl bg-emerald-600 border-2 border-emerald-700 border-b-4 border-b-emerald-800 text-white font-black text-xs">
                                    Đề thi thử / Khác
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {otherPacks.map((entry) => renderPackCard(entry))}
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 border-b-4 p-10 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 border-2 border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto">
                        <Headphones className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800 dark:text-white">
                        Chưa có bài nghe {activeLevel} · Mondai {activeMondai}
                    </h4>
                    {canEdit && (
                        <div className="pt-1">
                            <Link
                                to={`${ROUTES.JLPT_ADMIN}?mode=studio&authorMode=mondai&level=${activeLevel}&mondai=${activeMondai}`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs font-black transition-all"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Soạn Mondai {activeMondai}</span>
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default JLPTMondaiListeningTab;
