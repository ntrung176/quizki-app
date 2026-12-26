import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, Layers, PenTool, HelpCircle } from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playCorrectSound, playIncorrectSound, playFlipSound, playCompletionFanfare } from '../../utils/soundEffects';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import {
    QuickStudyFlashcardStep,
    QuickStudyMcqStep,
    QuickStudyTypingStep,
    QuickStudyDoneStep
} from './EnglishVocabQuickStudySteps';

const shuffleList = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const EnglishVocabQuickStudy = ({
    title = 'Học nhanh Unit',
    unitKey = '',
    words = [],
    allPoolWords = [],
    accent = 'us',
    hasNextUnit = false,
    onCompleteAndAutoSrs,
    onNextUnit,
    onExit,
    awardXP
}) => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const canChooseBatch = words.length > 10;
    const [batchMode, setBatchMode] = useState(canChooseBatch ? 'fast10' : 'full');
    const [phase, setPhase] = useState('flashcard'); // 'flashcard' | 'mcq' | 'typing' | 'done'
    const [idx, setIdx] = useState(0);
    const [flipped, setFlipped] = useState(false);

    const [mcqOrder, setMcqOrder] = useState([]);
    const [mcqPicked, setMcqPicked] = useState(null);
    const [mcqScore, setMcqScore] = useState(0);

    const [typingOrder, setTypingOrder] = useState([]);
    const [typedValue, setTypedValue] = useState('');
    const [typingStatus, setTypingStatus] = useState(null);
    const [showHint, setShowHint] = useState(false);
    const [typingScore, setTypingScore] = useState(0);

    const [autoSrsState, setAutoSrsState] = useState({ saving: false, savedCount: 0, skipped: 0, done: false });
    const completionFiredRef = useRef(false);
    const inputRef = useRef(null);

    const studyWords = useMemo(
        () => (batchMode === 'fast10' && words.length > 10 ? words.slice(0, 10) : words),
        [words, batchMode]
    );

    const getDisplayMeaning = useCallback((w) => {
        if (!w) return '';
        if (isEnglishExplanation && w.definitionEn) return w.definitionEn;
        if (isJapaneseExplanation && w.meaningJa) return w.meaningJa;
        return w.back || w.definitionEn || '';
    }, [isEnglishExplanation, isJapaneseExplanation]);

    useEffect(() => {
        setPhase('flashcard');
        setIdx(0);
        setFlipped(false);
        setMcqOrder(shuffleList(studyWords));
        setMcqPicked(null);
        setMcqScore(0);
        setTypingOrder(shuffleList(studyWords));
        setTypedValue('');
        setTypingStatus(null);
        setShowHint(false);
        setTypingScore(0);
        setAutoSrsState({ saving: false, savedCount: 0, skipped: 0, done: false });
        completionFiredRef.current = false;
    }, [unitKey, batchMode, studyWords]);

    const currentFlash = phase === 'flashcard' ? studyWords[idx] : null;
    const currentMcq = phase === 'mcq' ? mcqOrder[idx] : null;
    const currentType = phase === 'typing' ? typingOrder[idx] : null;

    useEffect(() => {
        if (phase === 'flashcard' && currentFlash?.front) speakEnglishWithAccent(currentFlash.front, accent);
        else if (phase === 'mcq' && currentMcq?.front) speakEnglishWithAccent(currentMcq.front, accent);
        else if (phase === 'typing') setTimeout(() => inputRef.current?.focus?.(), 60);
    }, [phase, idx, currentFlash?.front, currentMcq?.front, accent]);

    useEffect(() => {
        if (phase !== 'done' || completionFiredRef.current) return;
        completionFiredRef.current = true;
        playCompletionFanfare();
        awardXP?.(15);
        if (!onCompleteAndAutoSrs) {
            setAutoSrsState({ saving: false, savedCount: 0, skipped: 0, done: true });
            return;
        }
        setAutoSrsState(prev => ({ ...prev, saving: true }));
        Promise.resolve(onCompleteAndAutoSrs(studyWords))
            .then(res => setAutoSrsState({ saving: false, savedCount: res?.savedCount || 0, skipped: res?.skipped || 0, done: true }))
            .catch(() => setAutoSrsState({ saving: false, savedCount: 0, skipped: 0, done: true }));
    }, [phase, onCompleteAndAutoSrs, studyWords, awardXP]);

    const mcqOptions = useMemo(() => {
        if (!currentMcq) return [];
        const pool = (allPoolWords.length >= 4 ? allPoolWords : studyWords)
            .filter(w => w.front.toLowerCase() !== currentMcq.front.toLowerCase() && getDisplayMeaning(w) !== getDisplayMeaning(currentMcq));
        return shuffleList([currentMcq, ...shuffleList(pool).slice(0, 3)]);
    }, [currentMcq, allPoolWords, studyWords, getDisplayMeaning]);

    const advanceFlashcard = useCallback(() => {
        if (idx + 1 < studyWords.length) {
            setIdx(i => i + 1);
            setFlipped(false);
        } else {
            setPhase('mcq');
            setIdx(0);
            setMcqPicked(null);
        }
    }, [idx, studyWords.length]);

    const advanceMcq = useCallback(() => {
        if (idx + 1 < mcqOrder.length) {
            setIdx(i => i + 1);
            setMcqPicked(null);
        } else {
            setPhase('typing');
            setIdx(0);
            setTypedValue('');
            setTypingStatus(null);
            setShowHint(false);
        }
    }, [idx, mcqOrder.length]);

    const handlePickMcq = useCallback((opt) => {
        if (mcqPicked !== null || !currentMcq) return;
        const ok = opt.front.toLowerCase() === currentMcq.front.toLowerCase();
        setMcqPicked({ front: opt.front, ok });
        if (ok) {
            setMcqScore(s => s + 1);
            playCorrectSound();
            awardXP?.(3);
            setTimeout(() => advanceMcq(), 600);
        } else {
            playIncorrectSound();
        }
    }, [mcqPicked, currentMcq, awardXP, advanceMcq]);

    const advanceTyping = useCallback(() => {
        if (idx + 1 < typingOrder.length) {
            setIdx(i => i + 1);
            setTypedValue('');
            setTypingStatus(null);
            setShowHint(false);
        } else {
            setPhase('done');
        }
    }, [idx, typingOrder.length]);

    const handleCheckTyping = () => {
        if (!currentType || !typedValue.trim() || typingStatus?.ok) return;
        const ok = typedValue.trim().toLowerCase().replace(/\s+/g, ' ') === currentType.front.trim().toLowerCase().replace(/\s+/g, ' ');
        setTypingStatus({ ok, typed: typedValue.trim() });
        if (ok) {
            setTypingScore(s => s + 1);
            playCorrectSound();
            speakEnglishWithAccent(currentType.front, accent);
            awardXP?.(5);
            setTimeout(() => advanceTyping(), 750);
        } else {
            playIncorrectSound();
        }
    };

    useEffect(() => {
        const onKey = (e) => {
            if (phase === 'flashcard') {
                if (e.code === 'Space') { e.preventDefault(); playFlipSound(); setFlipped(f => !f); }
                else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); advanceFlashcard(); }
            } else if (phase === 'mcq') {
                if (mcqPicked === null && ['1', '2', '3', '4'].includes(e.key)) {
                    const opt = mcqOptions[Number(e.key) - 1];
                    if (opt) handlePickMcq(opt);
                } else if (mcqPicked !== null && e.key === 'Enter') {
                    e.preventDefault();
                    advanceMcq();
                }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [phase, mcqPicked, mcqOptions, advanceFlashcard, advanceMcq, handlePickMcq]);

    const totalSteps = studyWords.length * 3;
    const completedSteps = phase === 'flashcard' ? idx
        : phase === 'mcq' ? studyWords.length + idx
            : phase === 'typing' ? studyWords.length * 2 + idx : totalSteps;
    const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    if (studyWords.length === 0) return null;

    return (
        <div className="max-w-2xl mx-auto space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={onExit}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" /> Thoát bài học
                    </button>

                    {canChooseBatch && phase === 'flashcard' && idx === 0 && (
                        <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={() => setBatchMode('fast10')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${batchMode === 'fast10' ? 'bg-emerald-500 text-white' : 'text-slate-500'}`}
                            >
                                Học nhanh 10 từ
                            </button>
                            <button
                                type="button"
                                onClick={() => setBatchMode('full')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${batchMode === 'full' ? 'bg-emerald-500 text-white' : 'text-slate-500'}`}
                            >
                                Cả bài ({words.length} từ)
                            </button>
                        </div>
                    )}

                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">{progressPct}%</span>
                </div>

                <div>
                    <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">{title}</p>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1.5">
                        <div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${Math.max(4, progressPct)}%` }} />
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px] font-black">
                    {[
                        { id: 'flashcard', label: '1. Xem & Nghe', icon: Layers },
                        { id: 'mcq', label: '2. Trắc nghiệm', icon: HelpCircle },
                        { id: 'typing', label: '3. Gõ nhớ sâu', icon: PenTool }
                    ].map(step => {
                        const Icon = step.icon;
                        const active = phase === step.id;
                        const passed = (step.id === 'flashcard' && phase !== 'flashcard')
                            || (step.id === 'mcq' && (phase === 'typing' || phase === 'done'))
                            || phase === 'done';
                        return (
                            <div
                                key={step.id}
                                className={`px-2 py-1.5 rounded-xl flex items-center justify-center gap-1 border ${
                                    active
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                                        : passed
                                            ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400'
                                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-400'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{step.label}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {phase === 'flashcard' && currentFlash && (
                <QuickStudyFlashcardStep
                    word={currentFlash} idx={idx} total={studyWords.length} accent={accent}
                    flipped={flipped} setFlipped={setFlipped} getDisplayMeaning={getDisplayMeaning}
                    onAdvance={advanceFlashcard}
                />
            )}

            {phase === 'mcq' && currentMcq && (
                <QuickStudyMcqStep
                    word={currentMcq} idx={idx} total={mcqOrder.length} score={mcqScore} accent={accent}
                    options={mcqOptions} picked={mcqPicked} getDisplayMeaning={getDisplayMeaning}
                    onPick={handlePickMcq} onAdvance={advanceMcq}
                />
            )}

            {phase === 'typing' && currentType && (
                <QuickStudyTypingStep
                    word={currentType} idx={idx} total={typingOrder.length} score={typingScore} accent={accent}
                    inputRef={inputRef} typedValue={typedValue} setTypedValue={setTypedValue}
                    status={typingStatus} showHint={showHint} setShowHint={setShowHint}
                    getDisplayMeaning={getDisplayMeaning} onCheck={handleCheckTyping}
                    onRetry={() => { setTypingStatus(null); setTypedValue(''); inputRef.current?.focus?.(); }}
                    onAdvance={advanceTyping}
                />
            )}

            {phase === 'done' && (
                <QuickStudyDoneStep
                    title={title} totalWords={studyWords.length}
                    mcqScore={mcqScore} mcqTotal={mcqOrder.length}
                    typingScore={typingScore} typingTotal={typingOrder.length}
                    autoSrsState={autoSrsState} hasNextUnit={hasNextUnit}
                    onNextUnit={onNextUnit} onExit={onExit}
                />
            )}
        </div>
    );
};

export default EnglishVocabQuickStudy;
