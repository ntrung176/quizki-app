import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAuth } from 'firebase/auth';
import {
    Volume2, CheckCircle2, XCircle, AlertTriangle, Bookmark, BookmarkCheck,
    ChevronLeft, BookOpen, Award, Sparkles, Search, Play, Loader2, Plus
} from 'lucide-react';
import { ENGLISH_GRAMMAR_TOPICS } from '../../data/english/englishGrammarData';
import {
    loadEnglishGrammar60,
    readLocalEnglishGrammarSrs,
    syncEnglishGrammarSrsFromCloud,
    saveGrammarPointToSrs,
    removeGrammarPointFromSrs,
    getDueEnglishGrammarIds
} from '../../services/englishGrammarSrsService';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { showToast } from '../../utils/toast';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    markEnglishGrammarDone
} from '../../services/englishProgressService';
import EnglishGrammarSrsReview from './EnglishGrammarSrsReview';

const MODULE_COLORS = {
    emerald: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    sky: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    teal: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    amber: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    rose: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
};

const EnglishGrammarStudio = ({ userId: propUserId, awardXP }) => {
    const userId = propUserId || getAuth().currentUser?.uid || null;
    const [searchParams, setSearchParams] = useSearchParams();
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const resolveSummary = (item) => (
        isEnglishExplanation && item?.summaryEn
            ? item.summaryEn
            : isJapaneseExplanation && item?.summaryJa
                ? item.summaryJa
                : (item?.summary || '')
    );
    const [modules, setModules] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeModuleId, setActiveModuleId] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopicId, setSelectedTopicId] = useState(() => searchParams.get('topic') || null);
    const [isSrsReviewOpen, setIsSrsReviewOpen] = useState(false);

    const [srsMap, setSrsMap] = useState(() => readLocalEnglishGrammarSrs(userId));
    const [answers, setAnswers] = useState({});
    const [completedTopics, setCompletedTopics] = useState(
        () => new Set(readLocalEnglishProgress(userId).grammarDoneIds || [])
    );

    useEffect(() => {
        const qTopic = searchParams.get('topic');
        if (qTopic) {
            setSelectedTopicId(qTopic);
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    // Load full 60-point English grammar DB (fallback cleanly to built-in 12 core topics)
    useEffect(() => {
        let mounted = true;
        loadEnglishGrammar60()
            .then(data => {
                if (mounted && Array.isArray(data?.modules) && data.modules.length > 0) {
                    setModules(data.modules);
                } else if (mounted) {
                    setModules([{ id: 'core', title: '12 Chuyên đề Ngữ pháp cốt lõi', level: 'A2–C1', badge: 'TOEIC & IELTS', color: 'teal', items: ENGLISH_GRAMMAR_TOPICS }]);
                }
            })
            .catch(() => {
                if (mounted) {
                    setModules([{ id: 'core', title: '12 Chuyên đề Ngữ pháp cốt lõi', level: 'A2–C1', badge: 'TOEIC & IELTS', color: 'teal', items: ENGLISH_GRAMMAR_TOPICS }]);
                }
            })
            .finally(() => { if (mounted) setIsLoading(false); });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        if (!userId) return;
        syncEnglishGrammarSrsFromCloud(userId).then(setSrsMap).catch(() => {});
        syncEnglishProgressFromCloud(userId)
            .then(p => setCompletedTopics(new Set(p.grammarDoneIds || [])))
            .catch(() => {});
    }, [userId]);

    const allPoints = useMemo(
        () => modules.flatMap(m => (m.items || []).map(it => ({ ...it, _color: m.color || 'teal', _moduleId: m.id, _moduleTitle: m.title }))),
        [modules]
    );

    const dueIds = useMemo(() => getDueEnglishGrammarIds(srsMap), [srsMap]);
    const duePoints = useMemo(() => {
        const byId = new Map(allPoints.map(p => [p.id, p]));
        return dueIds.map(id => byId.get(id)).filter(Boolean);
    }, [allPoints, dueIds]);

    const savedCount = Object.keys(srsMap || {}).length;

    const visiblePoints = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return allPoints.filter(p => {
            if (activeModuleId !== 'all' && p._moduleId !== activeModuleId) return false;
            if (!q) return true;
            return (p.title || '').toLowerCase().includes(q)
                || (p.summary || '').toLowerCase().includes(q)
                || (p.level || '').toLowerCase().includes(q);
        });
    }, [allPoints, activeModuleId, searchQuery]);

    const activeTopic = allPoints.find(p => p.id === selectedTopicId) || null;

    const handleToggleSrs = async (point, e) => {
        e?.stopPropagation?.();
        if (srsMap[point.id]) {
            const next = await removeGrammarPointFromSrs(userId, point.id);
            setSrsMap(next);
            window.dispatchEvent(new CustomEvent('srs-updated'));
            showToast(`Đã bỏ "${point.title}" khỏi hàng đợi ôn SRS.`, 'info');
        } else {
            const next = await saveGrammarPointToSrs(userId, point.id);
            setSrsMap(next);
            window.dispatchEvent(new CustomEvent('srs-updated'));
            showToast(`Đã lưu "${point.title}" vào Ôn tập Ngữ pháp SRS!`, 'success');
        }
    };

    const handleSaveModuleToSrs = async (mod) => {
        let next = { ...srsMap };
        let added = 0;
        for (const pt of mod.items || []) {
            if (!next[pt.id]) {
                next = await saveGrammarPointToSrs(userId, pt.id);
                added++;
            }
        }
        setSrsMap(next);
        window.dispatchEvent(new CustomEvent('srs-updated'));
        showToast(
            added > 0 ? `Đã thêm ${added} điểm ngữ pháp của "${mod.title}" vào SRS!` : 'Tất cả bài trong chặng này đã có trong SRS.',
            added > 0 ? 'success' : 'info'
        );
    };

    const handleSelectOption = (topic, qIdx, optIdx) => {
        const key = `${topic.id}_${qIdx}`;
        if (answers[key] !== undefined) return;
        const nextAnswers = { ...answers, [key]: optIdx };
        setAnswers(nextAnswers);

        const isCorrect = optIdx === topic.quiz[qIdx].answer;
        if (isCorrect) {
            playCorrectSound();
            if (awardXP) awardXP(5);
        } else {
            playIncorrectSound();
        }

        const allAnswered = topic.quiz.every((_, idx) => nextAnswers[`${topic.id}_${idx}`] !== undefined);
        if (allAnswered && !completedTopics.has(topic.id)) {
            const nextDone = new Set(completedTopics).add(topic.id);
            setCompletedTopics(nextDone);
            markEnglishGrammarDone(userId, topic.id);
            if (awardXP) awardXP(10);
        }
    };

    // SRS REVIEW SESSION VIEW
    if (isSrsReviewOpen) {
        return (
            <EnglishGrammarSrsReview
                userId={userId}
                duePoints={duePoints}
                srsMap={srsMap}
                onSrsMapUpdate={setSrsMap}
                onExit={() => setIsSrsReviewOpen(false)}
                awardXP={awardXP}
            />
        );
    }

    // SINGLE GRAMMAR LESSON DETAIL VIEW
    if (activeTopic) {
        const isInSrs = Boolean(srsMap[activeTopic.id]);
        const answeredCount = (activeTopic.quiz || []).filter((_, i) => answers[`${activeTopic.id}_${i}`] !== undefined).length;
        const correctCount = (activeTopic.quiz || []).filter((q, i) => answers[`${activeTopic.id}_${i}`] === q.answer).length;

        return (
            <div className="space-y-4 animate-fade-in">
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={() => setSelectedTopicId(null)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" /> Danh sách {allPoints.length} chuyên đề
                        </button>
                        <button
                            type="button"
                            onClick={(e) => handleToggleSrs(activeTopic, e)}
                            className={`px-3.5 py-1.5 rounded-xl border-b-3 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                isInSrs
                                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                                    : 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
                            }`}
                        >
                            {isInSrs ? <><BookmarkCheck className="w-3.5 h-3.5" /> Đã lưu ôn SRS</> : <><Bookmark className="w-3.5 h-3.5" /> Lưu vào Ôn tập SRS</>}
                        </button>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                                {activeTopic.level}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-black">
                                {activeTopic.badge}
                            </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">{activeTopic.title}</h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">{resolveSummary(activeTopic)}</p>
                    </div>

                    {/* Formulas */}
                    <div className="space-y-2.5">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Công thức & Dấu hiệu nhận biết</h3>
                        <div className="grid grid-cols-1 gap-2.5">
                            {(activeTopic.formulas || []).map((f, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                    <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">{f.name}</p>
                                    <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">{f.pattern}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400"><strong>Dấu hiệu:</strong> {f.signal}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Traps */}
                    {Array.isArray(activeTopic.traps) && activeTopic.traps.length > 0 && (
                        <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-1.5">
                            <p className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                                <AlertTriangle className="w-4 h-4" /> Bẫy thi TOEIC & IELTS cần tránh
                            </p>
                            <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 list-disc pl-4">
                                {activeTopic.traps.map((trap, idx) => <li key={idx}>{trap}</li>)}
                            </ul>
                        </div>
                    )}

                    {/* Audio Examples */}
                    <div className="space-y-2">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Ví dụ chuẩn đề thi</h3>
                        {(activeTopic.examples || []).map((ex, idx) => (
                            <div key={idx} className="p-3 rounded-2xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60 flex items-start gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => speakEnglishWithAccent(ex.en)}
                                    className="w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                                <div className="text-xs sm:text-sm space-y-0.5">
                                    <p className="font-bold text-slate-900 dark:text-white">{ex.en}</p>
                                    <p className="text-slate-600 dark:text-slate-300">{ex.vi}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Practice Quiz */}
                {(activeTopic.quiz || []).length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-emerald-500" /> Thực chiến nhanh ({answeredCount}/{activeTopic.quiz.length})
                            </h3>
                            {answeredCount === activeTopic.quiz.length && (
                                <span className="px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                                    Đúng {correctCount}/{activeTopic.quiz.length}
                                </span>
                            )}
                        </div>
                        <div className="space-y-4">
                            {activeTopic.quiz.map((qItem, qIdx) => {
                                const picked = answers[`${activeTopic.id}_${qIdx}`];
                                const hasAnswered = picked !== undefined;
                                return (
                                    <div key={qIdx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                                            <span className="text-emerald-600 dark:text-emerald-400 font-black mr-1.5">Q{qIdx + 1}.</span>
                                            {qItem.q}
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {(qItem.options || []).map((opt, oIdx) => {
                                                const isCorrect = oIdx === qItem.answer;
                                                const isPicked = picked === oIdx;
                                                let cls = 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-sky-400';
                                                if (hasAnswered) {
                                                    if (isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                                                    else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
                                                    else cls = 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 opacity-65';
                                                }
                                                return (
                                                    <button
                                                        key={oIdx}
                                                        type="button"
                                                        disabled={hasAnswered}
                                                        onClick={() => handleSelectOption(activeTopic, qIdx, oIdx)}
                                                        className={`p-2.5 rounded-xl border-2 text-left text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer disabled:cursor-default ${cls}`}
                                                    >
                                                        <span>({String.fromCharCode(65 + oIdx)}) {opt}</span>
                                                        {hasAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                                        {hasAnswered && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        {hasAnswered && (
                                            <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                                                <strong className="text-emerald-600 dark:text-emerald-400">{isEnglishExplanation ? 'Explanation:' : 'Giải thích:'}</strong>{' '}
                                                {isEnglishExplanation && qItem.explainEn ? qItem.explainEn : qItem.explain}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
                <p className="text-sm font-bold">Đang nạp lộ trình Ngữ pháp Tiếng Anh A1 → C2...</p>
            </div>
        );
    }

    // MAIN 120-POINT CEFR A1-C2 GRAMMAR CATALOG + SRS LAUNCHER
    const currentModObj = modules.find(m => m.id === activeModuleId);

    return (
        <div className="space-y-4 animate-fade-in">
            {/* SRS Bar & Header */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs">
                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-teal-500" /> Lộ Trình {allPoints.length} Chuyên Đề Ngữ Pháp Tiếng Anh (A1 → C2)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Đã hoàn thành bài tập: <strong>{completedTopics.size}/{allPoints.length}</strong> • Đã lưu SRS: <strong>{savedCount}</strong> • Cần ôn ngay: <strong className="text-rose-500">{duePoints.length}</strong>
                    </p>
                </div>

                <button
                    type="button"
                    disabled={duePoints.length === 0}
                    onClick={() => setIsSrsReviewOpen(true)}
                    className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                >
                    <Play className="w-4 h-4 fill-current" /> Ôn tập Ngữ pháp SRS ({duePoints.length})
                </button>
            </div>

            {/* Module Filter Pills + Search */}
            <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveModuleId('all')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                            activeModuleId === 'all'
                                ? 'bg-teal-500 text-white border-b-2 border-teal-700'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                    >
                        Tất cả ({allPoints.length})
                    </button>
                    {modules.map(m => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => setActiveModuleId(m.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                activeModuleId === m.id
                                    ? 'bg-teal-500 text-white border-b-2 border-teal-700'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-teal-300'
                            }`}
                        >
                            {m.title.split(':')[0]} • {m.level} ({m.items?.length || 0})
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm nhanh điểm ngữ pháp (vd: inversion, which vs that, passive, subjunctive...)"
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-teal-400"
                        />
                    </div>
                    {currentModObj && (
                        <button
                            type="button"
                            onClick={() => handleSaveModuleToSrs(currentModObj)}
                            className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" /> Lưu cả chặng vào SRS
                        </button>
                    )}
                </div>
            </div>

            {/* Grammar Points Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visiblePoints.map(topic => {
                    const isDone = completedTopics.has(topic.id);
                    const isInSrs = Boolean(srsMap[topic.id]);
                    const badgeCls = MODULE_COLORS[topic._color] || MODULE_COLORS.teal;
                    return (
                        <div
                            key={topic.id}
                            onClick={() => setSelectedTopicId(topic.id)}
                            className="text-left bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-500 p-4 space-y-2 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-black ${badgeCls}`}>
                                    {topic.level} • {topic.badge}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {isDone && (
                                        <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={(e) => handleToggleSrs(topic, e)}
                                        className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                                            isInSrs
                                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-sky-600'
                                        }`}
                                        title={isInSrs ? 'Đã lưu SRS (Bấm để bỏ)' : 'Lưu vào Ôn tập SRS'}
                                    >
                                        {isInSrs ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                {topic.title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                {resolveSummary(topic)}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnglishGrammarStudio;
