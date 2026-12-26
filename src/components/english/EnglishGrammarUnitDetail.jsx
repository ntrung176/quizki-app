import React, { useState, useEffect } from 'react';
import {
    Volume2, CheckCircle2, XCircle, AlertTriangle, Bookmark, BookmarkCheck,
    ChevronLeft, ChevronRight, Sparkles, PenTool, RotateCcw
} from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import EnglishLookupText from './EnglishLookupText';

const normalizeFillAnswer = (str = '') =>
    String(str || '')
        .trim()
        .toLowerCase()
        .replace(/[’`]/g, "'")
        .replace(/\s+/g, ' ')
        .replace(/[.?!]+$/, '');

const EnglishGrammarUnitDetail = ({
    unit,
    backLabel = 'Danh sách bài học',
    isInSrs = false,
    isCompleted = false,
    hasPrev = false,
    hasNext = false,
    allCards = [],
    onSaveNewCard,
    onBack,
    onPrev,
    onNext,
    onToggleSrs,
    onMarkCompleted,
    awardXP
}) => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [mcqAnswers, setMcqAnswers] = useState({});
    const [fillInputs, setFillInputs] = useState({});
    const [fillResults, setFillResults] = useState({});
    const [exerciseTab, setExerciseTab] = useState('mcq'); // 'mcq' | 'fill'

    // Reset local exercise state whenever switching unit
    useEffect(() => {
        setMcqAnswers({});
        setFillInputs({});
        setFillResults({});
        setExerciseTab('mcq');
    }, [unit?.id]);

    if (!unit) return null;

    const quizList = Array.isArray(unit.quiz) ? unit.quiz : [];
    const fillList = Array.isArray(unit.fill) ? unit.fill : [];

    const resolvedSummary = isEnglishExplanation && unit.summaryEn
        ? unit.summaryEn
        : isJapaneseExplanation && unit.summaryJa
            ? unit.summaryJa
            : (unit.summary || '');

    const checkAllCompleted = (nextMcq, nextFill) => {
        const mcqDone = quizList.every((_, i) => nextMcq[i] !== undefined);
        const fillDone = fillList.length === 0 || fillList.every((_, i) => nextFill[i] !== undefined);
        if (mcqDone && fillDone && !isCompleted) {
            onMarkCompleted?.(unit.id);
        }
    };

    const handlePickMcq = (qIdx, optIdx) => {
        if (mcqAnswers[qIdx] !== undefined) return;
        const next = { ...mcqAnswers, [qIdx]: optIdx };
        setMcqAnswers(next);
        if (optIdx === quizList[qIdx].answer) {
            playCorrectSound();
            awardXP?.(5);
        } else {
            playIncorrectSound();
        }
        checkAllCompleted(next, fillResults);
    };

    const handleCheckFill = (fIdx) => {
        const raw = fillInputs[fIdx] || '';
        if (!raw.trim()) return;
        const item = fillList[fIdx];
        const normInput = normalizeFillAnswer(raw);
        const accepted = [item.answer, ...(item.alts || [])].map(normalizeFillAnswer);
        const ok = accepted.includes(normInput);

        const next = { ...fillResults, [fIdx]: { ok, typed: raw.trim() } };
        setFillResults(next);
        if (ok) {
            playCorrectSound();
            awardXP?.(6);
        } else {
            playIncorrectSound();
        }
        checkAllCompleted(mcqAnswers, next);
    };

    const handleRetryFill = (fIdx) => {
        setFillResults(prev => {
            const copy = { ...prev };
            delete copy[fIdx];
            return copy;
        });
    };

    const mcqDoneCount = quizList.filter((_, i) => mcqAnswers[i] !== undefined).length;
    const mcqCorrectCount = quizList.filter((q, i) => mcqAnswers[i] === q.answer).length;
    const fillDoneCount = fillList.filter((_, i) => fillResults[i] !== undefined).length;
    const fillCorrectCount = fillList.filter((_, i) => fillResults[i]?.ok).length;

    return (
        <div className="space-y-4 animate-fade-in">
            {/* ZONE 1: GRAMMAR THEORY (LEFT PAGE) */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" /> {backLabel}
                    </button>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        {(hasPrev || hasNext) && (
                            <div className="inline-flex items-center gap-1 mr-1">
                                <button
                                    type="button"
                                    disabled={!hasPrev}
                                    onClick={onPrev}
                                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                                    title="Unit trước"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    disabled={!hasNext}
                                    onClick={onNext}
                                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                                    title="Unit tiếp theo"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={(e) => onToggleSrs?.(unit, e)}
                            className={`px-3.5 py-1.5 rounded-xl border-b-3 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                isInSrs
                                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                                    : 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
                            }`}
                        >
                            {isInSrs
                                ? <><BookmarkCheck className="w-3.5 h-3.5" /> Đã lưu ôn SRS</>
                                : <><Bookmark className="w-3.5 h-3.5" /> Lưu vào Ôn tập SRS</>}
                        </button>
                    </div>
                </div>

                <div>
                    <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                        {unit.level && (
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                                {unit.level}
                            </span>
                        )}
                        {unit.badge && (
                            <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-black">
                                {unit.badge}
                            </span>
                        )}
                        {isCompleted && (
                            <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-[11px] font-black inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Đã hoàn thành
                            </span>
                        )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug">
                        {unit.unit ? `Unit ${unit.unit}: ${unit.title}` : unit.title}
                    </h2>
                    {unit.titleVi && (
                        <p className="text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-400 mt-0.5">
                            {unit.titleVi}
                        </p>
                    )}
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {resolvedSummary}
                    </p>
                </div>

                {/* Formulas */}
                {Array.isArray(unit.formulas) && unit.formulas.length > 0 && (
                    <div className="space-y-2">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                            Công thức & Dấu hiệu nhận biết
                        </h3>
                        <div className="grid grid-cols-1 gap-2">
                            {unit.formulas.map((f, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                                    <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">{f.name}</p>
                                    <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">{f.pattern}</p>
                                    {f.signal && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            <strong>Ghi chú:</strong> {f.signal}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Traps */}
                {Array.isArray(unit.traps) && unit.traps.length > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-1.5">
                        <p className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Lỗi thường gặp & Bẫy đề thi
                        </p>
                        <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 list-disc pl-4">
                            {unit.traps.map((trap, idx) => <li key={idx}>{trap}</li>)}
                        </ul>
                    </div>
                )}

                {/* Audio Examples */}
                {Array.isArray(unit.examples) && unit.examples.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                                Ví dụ thực tế (Có phát âm)
                            </h3>
                            <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                                Chạm vào bất kỳ từ nào để tra nghĩa & lưu SRS
                            </span>
                        </div>
                        {unit.examples.map((ex, idx) => (
                            <div key={idx} className="p-3 rounded-2xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60 flex items-start gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => speakEnglishWithAccent(ex.en)}
                                    className="w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                    title="Nghe phát âm"
                                >
                                    <Volume2 className="w-4 h-4" />
                                </button>
                                <div className="text-xs sm:text-sm space-y-0.5 flex-1 min-w-0">
                                    <EnglishLookupText
                                        text={ex.en}
                                        className="font-bold text-slate-900 dark:text-white"
                                        allCards={allCards}
                                        onSaveNewCard={onSaveNewCard}
                                        awardXP={awardXP}
                                    />
                                    <p className="text-slate-600 dark:text-slate-300">{ex.vi}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ZONE 2: MULTI-FORMAT PRACTICE EXERCISES (RIGHT PAGE: MCQ + GAP-FILL TYPING) */}
            {(quizList.length > 0 || fillList.length > 0) && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={() => setExerciseTab('mcq')}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                    exerciseTab === 'mcq'
                                        ? 'bg-emerald-500 text-white shadow-xs'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5" /> Trắc nghiệm ({mcqDoneCount}/{quizList.length})
                            </button>
                            {fillList.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setExerciseTab('fill')}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                        exerciseTab === 'fill'
                                            ? 'bg-sky-500 text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <PenTool className="w-3.5 h-3.5" /> Điền từ tự luận ({fillDoneCount}/{fillList.length})
                                </button>
                            )}
                        </div>

                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                            Đúng: {mcqCorrectCount + fillCorrectCount}/{quizList.length + fillList.length}
                        </span>
                    </div>

                    {/* TAB A: MULTIPLE CHOICE */}
                    {exerciseTab === 'mcq' && (
                        <div className="space-y-3.5">
                            {quizList.map((qItem, qIdx) => {
                                const picked = mcqAnswers[qIdx];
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
                                                        onClick={() => handlePickMcq(qIdx, oIdx)}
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
                                                <strong className="text-emerald-600 dark:text-emerald-400">
                                                    {isEnglishExplanation ? 'Explanation:' : 'Giải thích:'}
                                                </strong>{' '}
                                                {isEnglishExplanation && qItem.explainEn ? qItem.explainEn : qItem.explain}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* TAB B: GAP-FILL TYPING */}
                    {exerciseTab === 'fill' && fillList.length > 0 && (
                        <div className="space-y-3.5">
                            {fillList.map((fItem, fIdx) => {
                                const res = fillResults[fIdx];
                                return (
                                    <div key={fIdx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                                            <span className="text-sky-600 dark:text-sky-400 font-black mr-1.5">Điền {fIdx + 1}.</span>
                                            {fItem.q}
                                        </p>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                                type="text"
                                                value={fillInputs[fIdx] || ''}
                                                disabled={Boolean(res?.ok)}
                                                onChange={(e) => setFillInputs(prev => ({ ...prev, [fIdx]: e.target.value }))}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleCheckFill(fIdx);
                                                }}
                                                placeholder="Gõ đáp án cần điền vào chỗ trống..."
                                                className={`flex-1 px-3.5 py-2 rounded-xl border-2 text-sm font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none ${
                                                    res?.ok
                                                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                                                        : res && !res.ok
                                                            ? 'border-rose-400'
                                                            : 'border-slate-200 dark:border-slate-700 focus:border-sky-400'
                                                }`}
                                            />
                                            {!res?.ok ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleCheckFill(fIdx)}
                                                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black cursor-pointer shrink-0"
                                                >
                                                    Kiểm tra
                                                </button>
                                            ) : (
                                                <span className="px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black inline-flex items-center gap-1 shrink-0">
                                                    <CheckCircle2 className="w-4 h-4" /> Chính xác!
                                                </span>
                                            )}
                                        </div>
                                        {res && (
                                            <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                                                res.ok
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                                            }`}>
                                                {!res.ok && (
                                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                                        <p className="font-black">
                                                            Đáp án đúng: <span className="underline">{fItem.answer}</span>
                                                            {fItem.alts?.length > 0 ? ` (hoặc: ${fItem.alts.join(' / ')})` : ''}
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRetryFill(fIdx)}
                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
                                                        >
                                                            <RotateCcw className="w-3 h-3" /> Gõ lại
                                                        </button>
                                                    </div>
                                                )}
                                                <p className="text-slate-700 dark:text-slate-300">{fItem.explain}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Next Unit Footer CTA */}
                    {(hasNext || !isInSrs) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                            {!isInSrs ? (
                                <button
                                    type="button"
                                    onClick={(e) => onToggleSrs?.(unit, e)}
                                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Bookmark className="w-3.5 h-3.5" /> Lưu bài này vào Ôn tập SRS
                                </button>
                            ) : (
                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                    <BookmarkCheck className="w-4 h-4" /> Đã nằm trong lịch nhắc ôn Anki SRS
                                </span>
                            )}
                            {hasNext && (
                                <button
                                    type="button"
                                    onClick={onNext}
                                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                    Unit tiếp theo <ChevronRight className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default EnglishGrammarUnitDetail;
