import React, { useState, useEffect, useMemo } from 'react';
import {
    X, GraduationCap, BookOpen, Languages, Sparkles, Volume2, Repeat2,
    ChevronLeft, ChevronRight, Check, Plus, CheckCircle2, XCircle, Loader2, Award
} from 'lucide-react';
import FuriganaText, { stripOnlyFuriganaBrackets } from '../ui/FuriganaText';
import JapanSchoolSrsPeriod from './JapanSchoolSrsPeriod';
import {
    JLPT_LEVELS,
    loadSchoolKanjiLesson,
    loadSchoolVocabLesson,
    loadSchoolGrammarLesson,
} from '../../services/japanLifeSchoolDataService';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

/**
 * Interactive Japanese Language School Classroom (ヒカリ日本語学校 • N5 -> N1 • Ngày 1, 2, 3, 4...)
 * Directly integrates QuizKi's REAL Kanji (2,530), Textbook Vocabulary (Minna/Tango/Mimikara/Soumatome),
 * and Grammar (2,145) datasets with Day-by-Day curriculum, Quick Classroom Quiz, and 1-tap SRS sync!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanLanguageSchoolModal = ({
    initialSubject = 'kanji', // 'kanji' | 'vocab' | 'grammar' | 'srs'
    initialLevel = 'N5',
    currentGameDay = 1,
    userId = null,
    vocabDueCards = [],
    vocabAllCards = [],
    onRateVocabSrs,
    awardXP,
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onCompleteClass,
    onClose,
}) => {
    const [subject, setSubject] = useState(initialSubject);
    const [level, setLevel] = useState(JLPT_LEVELS.includes(initialLevel) ? initialLevel : 'N5');
    const [studyDay, setStudyDay] = useState(Math.max(1, Number(currentGameDay) || 1));
    const [selectedBookKey, setSelectedBookKey] = useState('');

    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [lessonData, setLessonData] = useState(null);
    const [liveRefreshTick, setLiveRefreshTick] = useState(0);

    // Live-reload whenever QuizKi receives fresh Firestore book/kanji/grammar patches!
    useEffect(() => {
        const bump = () => setLiveRefreshTick((t) => t + 1);
        window.addEventListener('books-cache-updated', bump);
        window.addEventListener('kanji-cache-updated', bump);
        window.addEventListener('grammar-cache-updated', bump);
        return () => {
            window.removeEventListener('books-cache-updated', bump);
            window.removeEventListener('kanji-cache-updated', bump);
            window.removeEventListener('grammar-cache-updated', bump);
        };
    }, []);

    // Classroom mode: 'study' (Học bài hôm nay) | 'quiz' (Kiểm tra nhanh cuối tiết) | 'done'
    const [mode, setMode] = useState('study');
    const [quizIdx, setQuizIdx] = useState(0);
    const [quizScore, setQuizScore] = useState(0);
    const [pickedIdx, setPickedIdx] = useState(null);
    const [savingFront, setSavingFront] = useState(null);

    useEffect(() => {
        if (subject === 'srs') {
            setLoading(false);
            setErrorMsg('');
            return undefined;
        }
        let mounted = true;
        setLoading(true);
        setErrorMsg('');
        setMode('study');
        setQuizIdx(0);
        setQuizScore(0);
        setPickedIdx(null);

        const loader = subject === 'kanji'
            ? loadSchoolKanjiLesson(level, studyDay)
            : subject === 'vocab'
                ? loadSchoolVocabLesson(level, studyDay, selectedBookKey)
                : loadSchoolGrammarLesson(level, studyDay);

        loader
            .then((data) => {
                if (!mounted) return;
                setLessonData(data);
                if (subject === 'vocab' && data.selectedBook && !selectedBookKey) {
                    setSelectedBookKey(data.selectedBook.key);
                }
            })
            .catch((err) => {
                if (!mounted) return;
                setErrorMsg(err?.message || 'Không tải được dữ liệu bài học.');
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
            stopGameAiVoice();
        };
    }, [subject, level, studyDay, selectedBookKey, liveRefreshTick]);

    // Build 4 quick classroom test questions directly from today's REAL lesson items!
    const quizQuestions = useMemo(() => {
        if (!lessonData?.items?.length) return [];
        const items = lessonData.items;
        const pool = lessonData.allLevelPool || lessonData.allBookPool || items;

        return items.slice(0, Math.min(4, items.length)).map((item) => {
            let promptMain = '';
            let promptSub = '';
            let correctText = '';
            const distractors = [];
            const seen = new Set();

            if (subject === 'kanji') {
                promptMain = item.character;
                promptSub = `Âm Hán Việt / Nghĩa của chữ Kanji (${item.level || level})`;
                correctText = [item.sinoViet, item.meaningVi || item.meaning].filter(Boolean).join(' — ');
                seen.add(correctText);
                const shuffled = [...pool].sort(() => Math.random() - 0.5);
                for (const p of shuffled) {
                    if (distractors.length >= 3) break;
                    const txt = [p.sinoViet, p.meaningVi || p.meaning].filter(Boolean).join(' — ');
                    if (txt && !seen.has(txt)) { seen.add(txt); distractors.push(txt); }
                }
            } else if (subject === 'vocab') {
                promptMain = stripOnlyFuriganaBrackets(item.front);
                promptSub = item.hiragana ? `Đọc: ${item.hiragana}` : 'Chọn nghĩa tiếng Việt đúng';
                correctText = item.back;
                seen.add(correctText);
                const shuffled = [...pool].sort(() => Math.random() - 0.5);
                for (const p of shuffled) {
                    if (distractors.length >= 3) break;
                    const txt = p.back;
                    if (txt && !seen.has(txt)) { seen.add(txt); distractors.push(txt); }
                }
            } else {
                promptMain = item.pattern;
                promptSub = item.structureText || `Ngữ pháp ${level}`;
                correctText = item.meaningShort || item.meaningFull;
                seen.add(correctText);
                const shuffled = [...pool].sort(() => Math.random() - 0.5);
                for (const p of shuffled) {
                    if (distractors.length >= 3) break;
                    const txt = p.meaningShort || p.meaningFull;
                    if (txt && !seen.has(txt)) { seen.add(txt); distractors.push(txt); }
                }
            }

            const options = [
                { label: correctText, isCorrect: true },
                ...distractors.slice(0, 3).map((d) => ({ label: d, isCorrect: false })),
            ].sort(() => Math.random() - 0.5);

            return { item, promptMain, promptSub, options };
        });
    }, [lessonData, subject, level]);

    const handlePickQuizOption = (opt, idx) => {
        if (pickedIdx !== null) return;
        setPickedIdx(idx);
        const ok = Boolean(opt.isCorrect);
        const nextScore = ok ? quizScore + 1 : quizScore;
        if (ok) {
            setQuizScore(nextScore);
            if (soundEnabled) sfxComboHit(quizIdx + 2);
        } else if (soundEnabled) {
            sfxFailThud();
        }

        setTimeout(() => {
            if (quizIdx + 1 < quizQuestions.length) {
                setQuizIdx((i) => i + 1);
                setPickedIdx(null);
            } else {
                setMode('done');
                if (soundEnabled) {
                    sfxVictoryFanfare();
                    playGameAiVoice('今日の授業お疲れ様でした！とてもよくできましたね！', 'female');
                }
                onCompleteClass?.({
                    subject,
                    level,
                    studyDay,
                    score: nextScore,
                    total: quizQuestions.length,
                });
            }
        }, 680);
    };

    const handleSaveWord = async (v) => {
        setSavingFront(v.front);
        try {
            await onSaveSingleVocab(v, `Trường Nhật Ngữ (${level} • Ngày ${studyDay})`);
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500 dark:border-emerald-600 shadow-2xl overflow-hidden my-auto">
                {/* Chalkboard Classroom Header */}
                <div className="bg-gradient-to-r from-emerald-800 via-teal-700 to-sky-700 px-4 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                            <GraduationCap className="w-5 h-5 text-amber-300" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black truncate">
                                Trường Nhật Ngữ Hikari Osaka (ヒカリ日本語学校)
                            </h3>
                            <p className="text-[11px] text-emerald-100 font-bold truncate">
                                Giáo trình chuẩn dữ liệu app QuizKi • N5 → N1 • Học theo Ngày 1, 2, 3, 4...
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopGameAiVoice(); onClose(); }}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Subject + JLPT Level (N5..N1) + Day 1,2,3,4... Selector Bar */}
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {/* 4 School Periods: Kanji, Textbook Vocab, Grammar, AND Real Unified SRS Review Class! */}
                        <div className="flex items-center gap-1 flex-wrap">
                            {[
                                { id: 'kanji', label: '🈳 Kanji', icon: Languages },
                                { id: 'vocab', label: '📘 Từ vựng Sách', icon: BookOpen },
                                { id: 'grammar', label: '📐 Ngữ pháp', icon: GraduationCap },
                                { id: 'srs', label: '🔁 Tiết Ôn SRS', icon: Repeat2 },
                            ].map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => { setSubject(s.id); setSelectedBookKey(''); }}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                        subject === s.id
                                            ? (s.id === 'srs' ? 'bg-sky-600 text-white shadow' : 'bg-emerald-600 text-white shadow')
                                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                                    }`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>

                        {/* Day 1, 2, 3, 4... Stepper (hidden during unified SRS period) */}
                        {subject !== 'srs' && (
                        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                            <button
                                type="button"
                                disabled={studyDay <= 1}
                                onClick={() => setStudyDay((d) => Math.max(1, d - 1))}
                                className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-black text-sky-700 dark:text-sky-300 px-1">
                                Ngày {studyDay} {lessonData?.totalDays ? `(${lessonData.effectiveDay}/${lessonData.totalDays})` : ''}
                            </span>
                            <button
                                type="button"
                                onClick={() => setStudyDay((d) => d + 1)}
                                className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        )}
                    </div>

                    {/* JLPT Level Pills N5 -> N1 + Optional Book Dropdown (shown for Kanji/Vocab/Grammar lessons) */}
                    {subject !== 'srs' && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                            {JLPT_LEVELS.map((lv) => (
                                <button
                                    key={lv}
                                    type="button"
                                    onClick={() => { setLevel(lv); setSelectedBookKey(''); }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                                        level === lv
                                            ? 'bg-sky-600 text-white shadow-xs'
                                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-sky-400'
                                    }`}
                                >
                                    {lv}
                                </button>
                            ))}
                        </div>

                        {subject === 'vocab' && lessonData?.books?.length > 0 && (
                            <select
                                value={selectedBookKey || lessonData.selectedBook?.key || ''}
                                onChange={(e) => { setSelectedBookKey(e.target.value); setStudyDay(1); }}
                                className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 max-w-[260px]"
                            >
                                {lessonData.books.map((bk) => (
                                    <option key={bk.key} value={bk.key}>
                                        📚 {bk.groupName} — {bk.bookName} ({bk.totalWords} từ)
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    )}
                </div>

                {/* Classroom Body */}
                <div className="p-4 sm:p-5 space-y-3.5 max-h-[70dvh] overflow-y-auto">
                    {subject === 'srs' ? (
                        <JapanSchoolSrsPeriod
                            userId={userId}
                            vocabDueCards={vocabDueCards}
                            vocabAllCards={vocabAllCards}
                            soundEnabled={soundEnabled}
                            onRateVocabSrs={onRateVocabSrs}
                            awardXP={awardXP}
                            onCompletePeriod={({ reviewedCount }) => {
                                onCompleteClass?.({
                                    subject: 'srs',
                                    level: 'SRS',
                                    studyDay: currentGameDay,
                                    score: reviewedCount,
                                    total: reviewedCount,
                                });
                            }}
                        />
                    ) : loading ? (
                        <div className="py-12 text-center space-y-2 text-slate-500">
                            <Loader2 className="w-7 h-7 animate-spin mx-auto text-emerald-500" />
                            <p className="text-xs font-bold">Đang mở giáo trình thật từ kho dữ liệu QuizKi...</p>
                        </div>
                    ) : errorMsg ? (
                        <p className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-400 text-xs font-bold text-rose-700 dark:text-rose-200">
                            ⚠️ {errorMsg}
                        </p>
                    ) : mode === 'study' && lessonData?.items?.length > 0 ? (
                        /* ==================== PHASE 1: DAILY CLASSROOM LESSON ==================== */
                        <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                                    {subject === 'kanji'
                                        ? `🈳 Tiết Kanji ${level} • Ngày ${studyDay} (${lessonData.items.length} chữ / kho ${lessonData.totalItems} Kanji)`
                                        : subject === 'vocab'
                                            ? `📘 ${lessonData.selectedBook?.bookName} • ${lessonData.lessonTitle} (${lessonData.items.length} từ)`
                                            : `📐 Tiết Ngữ pháp ${level} • Ngày ${studyDay} (${lessonData.items.length} mẫu / kho ${lessonData.totalItems} mẫu)`}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => { setMode('quiz'); setQuizIdx(0); setQuizScore(0); setPickedIdx(null); }}
                                    className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-3 border-amber-600 text-slate-950 text-xs font-black cursor-pointer shadow-xs"
                                >
                                    ✏️ Kiểm tra cuối tiết ({quizQuestions.length} câu) →
                                </button>
                            </div>

                            {/* KANJI CARDS */}
                            {subject === 'kanji' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {lessonData.items.map((k) => (
                                        <div key={k.id || k.character} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-start gap-3">
                                            <button
                                                type="button"
                                                onClick={() => playGameAiVoice(k.character, 'female')}
                                                className="w-14 h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-japanese text-3xl font-black flex items-center justify-center shrink-0 shadow cursor-pointer"
                                                title="Bấm nghe phát âm"
                                            >
                                                {k.character}
                                            </button>
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-black">
                                                        {k.sinoViet || 'HÁN TỰ'}
                                                    </span>
                                                    <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                                                        {k.meaningVi || k.meaning}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] font-japanese text-sky-700 dark:text-sky-300 font-bold">
                                                    {k.onyomi ? `音: ${k.onyomi}` : ''} {k.kunyomi ? `• 訓: ${k.kunyomi}` : ''}
                                                </p>
                                                {k.mnemonic && (
                                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                                        💡 {k.mnemonic}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* TEXTBOOK VOCAB CARDS (WITH 1-TAP SAVE TO QUIZKI SRS!) */}
                            {subject === 'vocab' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {lessonData.items.map((v) => {
                                        const cleanWord = stripOnlyFuriganaBrackets(v.front);
                                        const saved = existingFrontSet.has(normalizeJaKey(cleanWord)) || existingFrontSet.has(normalizeJaKey(v.front));
                                        return (
                                            <div key={v.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-base font-japanese font-black text-slate-900 dark:text-white">
                                                            <FuriganaText text={cleanWord} knownReading={v.hiragana} compact />
                                                        </p>
                                                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                                            {v.back} {v.sinoVietnamese ? <span className="text-amber-600 dark:text-amber-400 text-[10px]">({v.sinoVietnamese})</span> : null}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => playGameAiVoice(cleanWord, 'female')}
                                                            className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 text-sky-600 dark:text-sky-300 cursor-pointer"
                                                        >
                                                            <Volume2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={saved || savingFront === v.front}
                                                            onClick={() => handleSaveWord({ ...v, front: cleanWord })}
                                                            className={`px-2 py-1 rounded-lg text-[10px] font-black inline-flex items-center gap-0.5 border cursor-pointer ${
                                                                saved
                                                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                                                                    : 'bg-sky-600 hover:bg-sky-500 text-white border-sky-700'
                                                            }`}
                                                        >
                                                            {saved ? <><Check className="w-3 h-3" /> SRS</> : <><Plus className="w-3 h-3" /> Lưu</>}
                                                        </button>
                                                    </div>
                                                </div>
                                                {v.example && (
                                                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-japanese leading-relaxed">
                                                        <FuriganaText text={v.example} compact />
                                                        {v.exampleMeaning ? <span className="block text-[10px] font-sans text-slate-400">{v.exampleMeaning}</span> : null}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* GRAMMAR PATTERN CARDS */}
                            {subject === 'grammar' && (
                                <div className="space-y-2.5">
                                    {lessonData.items.map((g) => (
                                        <div key={g.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black mr-1.5">
                                                        {g.level}
                                                    </span>
                                                    <span className="text-sm sm:text-base font-japanese font-black text-slate-900 dark:text-white">
                                                        {g.pattern}
                                                    </span>
                                                    <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 ml-2">
                                                        — {g.meaningShort}
                                                    </span>
                                                </div>
                                                {g.examples?.[0]?.plainJa && (
                                                    <button
                                                        type="button"
                                                        onClick={() => playGameAiVoice(g.examples[0].plainJa, 'female')}
                                                        className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 cursor-pointer shrink-0"
                                                    >
                                                        <Volume2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                            {g.structureText && (
                                                <p className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-[11px] font-japanese font-bold text-amber-800 dark:text-amber-300">
                                                    Cách kết hợp: {g.structureText}
                                                </p>
                                            )}
                                            {g.meaningFull && g.meaningFull !== g.meaningShort && (
                                                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                                                    {g.meaningFull}
                                                </p>
                                            )}
                                            {g.examples?.length > 0 && (
                                                <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                                                    {g.examples.map((ex, i) => (
                                                        <div key={i} className="text-xs">
                                                            <p className="font-japanese font-bold text-slate-800 dark:text-slate-100">
                                                                • <FuriganaText text={ex.ja} compact />
                                                            </p>
                                                            {ex.vi && <p className="text-[11px] text-slate-500 dark:text-slate-400 ml-2">{ex.vi}</p>}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => { setMode('quiz'); setQuizIdx(0); setQuizScore(0); setPickedIdx(null); }}
                                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm cursor-pointer shadow-md"
                            >
                                ✏️ Đã học xong bài Ngày {studyDay} → Làm bài kiểm tra cuối tiết nhận điểm chuyên cần!
                            </button>
                        </div>
                    ) : mode === 'quiz' && quizQuestions[quizIdx] ? (
                        /* ==================== PHASE 2: QUICK CLASSROOM TEST ==================== */
                        <div className="space-y-3.5 animate-fade-in">
                            <div className="flex items-center justify-between">
                                <span className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-black">
                                    Câu kiểm tra {quizIdx + 1}/{quizQuestions.length}
                                </span>
                                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                    Đúng: {quizScore}/{quizQuestions.length}
                                </span>
                            </div>

                            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                                <p className="text-3xl sm:text-4xl font-japanese font-black text-slate-900 dark:text-white">
                                    {quizQuestions[quizIdx].promptMain}
                                </p>
                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                    {quizQuestions[quizIdx].promptSub}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {quizQuestions[quizIdx].options.map((opt, idx) => {
                                    let cls = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-slate-800 dark:text-white';
                                    if (pickedIdx !== null) {
                                        if (opt.isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-200';
                                        else if (pickedIdx === idx) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-200';
                                        else cls = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-50';
                                    }
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={pickedIdx !== null}
                                            onClick={() => handlePickQuizOption(opt, idx)}
                                            className={`p-3 rounded-2xl border-2 border-b-4 text-left text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer transition-all ${cls}`}
                                        >
                                            <span>{opt.label}</span>
                                            {pickedIdx !== null && opt.isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                            {pickedIdx !== null && pickedIdx === idx && !opt.isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : mode === 'done' ? (
                        /* ==================== PHASE 3: CLASS COMPLETE ==================== */
                        <div className="py-5 text-center space-y-4 animate-fade-in">
                            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-400 flex items-center justify-center">
                                <Award className="w-9 h-9 text-emerald-500" />
                            </div>
                            <div>
                                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                                    Hoàn thành tiết học {level} • Ngày {studyDay}!
                                </h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                    Kết quả kiểm tra: <b>{quizScore}/{quizQuestions.length} câu đúng</b> • Đã điểm danh chuyên cần Trường Nhật Ngữ (+★3, +28 XP)!
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => { setStudyDay((d) => d + 1); setMode('study'); }}
                                    className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 border-b-3 border-sky-800 text-white text-xs font-black cursor-pointer"
                                >
                                    Học tiếp Ngày {studyDay + 1} →
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { stopGameAiVoice(); onClose(); }}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Sparkles className="w-4 h-4" /> Tan lớp • Về lớp 3D
                                </button>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
};

export default JapanLanguageSchoolModal;
