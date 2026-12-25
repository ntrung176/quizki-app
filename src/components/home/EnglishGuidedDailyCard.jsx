import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Layers, BookOpen, Repeat, Play, CheckCircle2, Loader2 } from 'lucide-react';
import { ROUTES } from '../../router';
import { loadEnglishCorpusManifest } from '../../services/englishCorpusService';
import {
    loadEnglishGrammarManifest,
    readLocalEnglishGrammarSrs,
    syncEnglishGrammarSrsFromCloud,
    getDueEnglishGrammarIds
} from '../../services/englishGrammarSrsService';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    setEnglishGuidedGoal
} from '../../services/englishProgressService';

const GUIDED_TRACKS = [
    {
        id: 'beginner',
        label: 'A1–A2 Cơ bản',
        vocabPacks: ['cefr_a1', 'cefr_a2'],
        grammarBookId: 'red',
        bookShort: 'Bìa Đỏ'
    },
    {
        id: 'intermediate',
        label: 'B1–B2 TOEIC',
        vocabPacks: ['cefr_b1', 'cefr_b2'],
        grammarBookId: 'blue',
        bookShort: 'Bìa Xanh Dương'
    },
    {
        id: 'advanced',
        label: 'C1–C2 IELTS',
        vocabPacks: ['cefr_c1', 'cefr_c2'],
        grammarBookId: 'green',
        bookShort: 'Bìa Xanh Lá'
    }
];

const UNIT_SIZE = 25;

const EnglishGuidedDailyCard = ({
    userId,
    vocabDueCount = 0,
    isVocabSyncing = false,
    onTriggerReview
}) => {
    const navigate = useNavigate();
    const [progress, setProgress] = useState(() => readLocalEnglishProgress(userId));
    const [grammarSrsMap, setGrammarSrsMap] = useState(() => readLocalEnglishGrammarSrs(userId));
    const [vocabManifest, setVocabManifest] = useState(null);
    const [grammarManifest, setGrammarManifest] = useState(null);

    useEffect(() => {
        let active = true;
        loadEnglishCorpusManifest().then(m => { if (active) setVocabManifest(m); }).catch(() => {});
        loadEnglishGrammarManifest().then(m => { if (active) setGrammarManifest(m); }).catch(() => {});
        if (userId) {
            syncEnglishProgressFromCloud(userId).then(p => { if (active) setProgress(p); }).catch(() => {});
            syncEnglishGrammarSrsFromCloud(userId).then(s => { if (active) setGrammarSrsMap(s); }).catch(() => {});
        }
        const onProgressUpdate = () => setProgress(readLocalEnglishProgress(userId));
        const onSrsUpdate = () => setGrammarSrsMap(readLocalEnglishGrammarSrs(userId));
        window.addEventListener('english-progress-updated', onProgressUpdate);
        window.addEventListener('srs-updated', onSrsUpdate);
        return () => {
            active = false;
            window.removeEventListener('english-progress-updated', onProgressUpdate);
            window.removeEventListener('srs-updated', onSrsUpdate);
        };
    }, [userId]);

    const activeGoal = GUIDED_TRACKS.some(t => t.id === progress?.guidedGoal)
        ? progress.guidedGoal
        : 'intermediate';
    const track = GUIDED_TRACKS.find(t => t.id === activeGoal) || GUIDED_TRACKS[1];

    const handleSelectGoal = (goalId) => {
        const next = setEnglishGuidedGoal(userId, goalId);
        setProgress(next);
    };

    const nextVocab = useMemo(() => {
        const cefrPacks = vocabManifest?.cefrPacks || [];
        const doneSet = new Set(progress?.vocabUnitDoneIds || []);
        for (const packId of track.vocabPacks) {
            const pack = cefrPacks.find(p => p.id === packId);
            if (!pack) continue;
            const totalUnits = Math.max(1, Math.ceil((pack.total || 25) / UNIT_SIZE));
            let doneInPack = 0;
            let firstUndone = -1;
            for (let i = 0; i < totalUnits; i++) {
                if (doneSet.has(`${pack.id}_u${i}`)) doneInPack++;
                else if (firstUndone === -1) firstUndone = i;
            }
            if (firstUndone !== -1 || packId === track.vocabPacks[track.vocabPacks.length - 1]) {
                const idx = firstUndone === -1 ? totalUnits - 1 : firstUndone;
                const start = idx * UNIT_SIZE + 1;
                const end = Math.min((idx + 1) * UNIT_SIZE, pack.total || (idx + 1) * UNIT_SIZE);
                return {
                    packId: pack.id,
                    cefr: pack.cefr || pack.level,
                    unitIndex: idx,
                    totalUnits,
                    doneInPack,
                    start,
                    end,
                    allDone: firstUndone === -1
                };
            }
        }
        return {
            packId: track.vocabPacks[0],
            cefr: track.id === 'beginner' ? 'A1' : track.id === 'advanced' ? 'C1' : 'B1',
            unitIndex: 0,
            totalUnits: 32,
            doneInPack: 0,
            start: 1,
            end: 25,
            allDone: false
        };
    }, [vocabManifest, progress?.vocabUnitDoneIds, track]);

    const nextGrammar = useMemo(() => {
        const indexList = (grammarManifest?.index || []).filter(u => u.bookId === track.grammarBookId);
        const doneSet = new Set(progress?.grammarDoneIds || []);
        const doneInBook = indexList.filter(u => doneSet.has(u.id)).length;
        const firstUndone = indexList.find(u => !doneSet.has(u.id)) || indexList[indexList.length - 1] || null;
        return {
            unit: firstUndone,
            doneInBook,
            totalInBook: indexList.length || (track.grammarBookId === 'red' ? 115 : track.grammarBookId === 'blue' ? 145 : 105),
            allDone: indexList.length > 0 && doneInBook >= indexList.length
        };
    }, [grammarManifest, progress?.grammarDoneIds, track]);

    const grammarDueCount = useMemo(() => getDueEnglishGrammarIds(grammarSrsMap).length, [grammarSrsMap]);
    const totalDue = vocabDueCount + grammarDueCount;

    return (
        <section className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-emerald-200/90 dark:border-emerald-900/70 p-4 sm:p-5 space-y-3.5 shadow-xs">
            {/* Header + 3-Goal Track Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Compass className="w-4.5 h-4.5" />
                    </div>
                    <div>
                        <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight">
                            Lộ trình học hôm nay
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Chọn mục tiêu để học nối tiếp mỗi ngày — học xong tự lưu SRS
                        </p>
                    </div>
                </div>

                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                    {GUIDED_TRACKS.map(t => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => handleSelectGoal(t.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                                activeGoal === t.id
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 3 Direct 1-Tap Daily Targets */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* 1. Next Vocab Unit */}
                <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70 p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10.5px] font-black uppercase text-emerald-700 dark:text-emerald-300">
                            <span className="inline-flex items-center gap-1">
                                <Layers className="w-3.5 h-3.5" /> Từ vựng {nextVocab.cefr}
                            </span>
                            <span className="text-emerald-600/80 dark:text-emerald-400/80">
                                {nextVocab.doneInPack}/{nextVocab.totalUnits} Unit
                            </span>
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                            Unit {nextVocab.unitIndex + 1} (Từ #{nextVocab.start}–{nextVocab.end})
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Flashcard → Trắc nghiệm → Gõ từ
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate(`${ROUTES.ENGLISH_VOCAB}?pack=${nextVocab.packId}&unit=${nextVocab.unitIndex}&study=1`)}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 active:border-b-1 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Play className="w-3.5 h-3.5 fill-current" /> Học ngay Unit {nextVocab.unitIndex + 1}
                    </button>
                </div>

                {/* 2. Next Grammar Unit */}
                <div className="rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/70 p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10.5px] font-black uppercase text-sky-700 dark:text-sky-300">
                            <span className="inline-flex items-center gap-1">
                                <BookOpen className="w-3.5 h-3.5" /> {track.bookShort}
                            </span>
                            <span className="text-sky-600/80 dark:text-sky-400/80">
                                {nextGrammar.doneInBook}/{nextGrammar.totalInBook} Unit
                            </span>
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-1">
                            {nextGrammar.unit
                                ? `Unit ${nextGrammar.unit.unit}: ${nextGrammar.unit.title}`
                                : `Bắt đầu ${track.bookShort}`}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {nextGrammar.unit?.titleVi || 'Lý thuyết + 5 bài tập MCQ & điền từ'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate(
                            nextGrammar.unit
                                ? `${ROUTES.ENGLISH_GRAMMAR}?topic=${nextGrammar.unit.id}`
                                : ROUTES.ENGLISH_GRAMMAR
                        )}
                        className="w-full py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 active:translate-y-0.5 active:border-b-1 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {nextGrammar.unit ? `Học Unit ${nextGrammar.unit.unit}` : 'Mở Ngữ pháp'}
                    </button>
                </div>

                {/* 3. SRS Due Today */}
                <div className={`rounded-2xl p-3.5 flex flex-col justify-between gap-3 border ${
                    isVocabSyncing
                        ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/70'
                        : totalDue > 0
                            ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/70'
                            : 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200/80 dark:border-teal-800/70'
                }`}>
                    <div className="space-y-1">
                        <div className={`flex items-center justify-between gap-1 text-[10.5px] font-black uppercase ${
                            isVocabSyncing
                                ? 'text-sky-700 dark:text-sky-300'
                                : totalDue > 0
                                    ? 'text-amber-800 dark:text-amber-300'
                                    : 'text-teal-700 dark:text-teal-300'
                        }`}>
                            <span className="inline-flex items-center gap-1">
                                <Repeat className="w-3.5 h-3.5" /> Ôn tập Anki SRS
                            </span>
                            {isVocabSyncing ? (
                                <span className="px-1.5 py-0.5 rounded-md bg-sky-500 text-white text-[10px] inline-flex items-center gap-1">
                                    <Loader2 className="w-2.5 h-2.5 animate-spin" /> Đang tải
                                </span>
                            ) : totalDue > 0 && (
                                <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px]">
                                    {totalDue} đến hạn
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                            {isVocabSyncing
                                ? 'Đang đồng bộ dữ liệu...'
                                : totalDue > 0
                                    ? `${totalDue} thẻ cần ôn ngay`
                                    : 'Đã hoàn thành SRS!'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {isVocabSyncing
                                ? 'Đang tải kho từ vựng & lịch ôn từ đám mây'
                                : <>Từ vựng: <strong>{vocabDueCount}</strong> • Ngữ pháp: <strong>{grammarDueCount}</strong></>}
                        </p>
                    </div>

                    {isVocabSyncing ? (
                        <div className="w-full py-2 px-3 rounded-xl bg-sky-100/90 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-black inline-flex items-center justify-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang đồng bộ SRS...
                        </div>
                    ) : totalDue === 0 ? (
                        <div className="w-full py-2 px-3 rounded-xl bg-teal-100/90 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 text-xs font-black inline-flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Xong SRS hôm nay
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5">
                            {vocabDueCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => onTriggerReview?.('vocab')}
                                    className="flex-1 py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-3 border-amber-700 active:translate-y-0.5 active:border-b-1 text-white text-xs font-black cursor-pointer truncate"
                                >
                                    Ôn Từ ({vocabDueCount})
                                </button>
                            )}
                            {grammarDueCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => navigate(ROUTES.ENGLISH_GRAMMAR)}
                                    className="flex-1 py-2 px-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 border-b-3 border-teal-700 active:translate-y-0.5 active:border-b-1 text-white text-xs font-black cursor-pointer truncate"
                                >
                                    Ngữ pháp ({grammarDueCount})
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default EnglishGuidedDailyCard;
