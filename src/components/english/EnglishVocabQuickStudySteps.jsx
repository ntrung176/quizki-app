import React from 'react';
import {
    ChevronRight, Volume2, Sparkles, CheckCircle2, XCircle,
    RotateCcw, Lightbulb, Trophy, Loader2
} from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playFlipSound } from '../../utils/soundEffects';

const maskWordInExample = (example = '', target = '') => {
    if (!example || !target) return example;
    const escaped = target.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return example.replace(new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi'), '_____');
};

export const QuickStudyFlashcardStep = ({
    word, idx, total, accent, flipped, setFlipped, getDisplayMeaning, onAdvance
}) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center justify-between text-xs font-extrabold text-slate-400">
            <span>Thẻ {idx + 1} / {total}</span>
            <div className="flex items-center gap-1.5">
                {word.cefr && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-black">
                        {word.cefr}
                    </span>
                )}
                {word.pos && (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                        {word.pos}
                    </span>
                )}
            </div>
        </div>

        <div
            onClick={() => { playFlipSound(); setFlipped(f => !f); }}
            className="min-h-[210px] rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border-2 border-dashed border-slate-200 dark:border-slate-700 p-5 flex flex-col items-center justify-center text-center space-y-3 cursor-pointer hover:border-emerald-400 transition-colors"
        >
            <button
                type="button"
                onClick={(e) => { e.stopPropagation(); speakEnglishWithAccent(word.front, accent); }}
                className="w-12 h-12 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white flex items-center justify-center cursor-pointer"
                title="Nghe phát âm"
            >
                <Volume2 className="w-6 h-6" />
            </button>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{word.front}</h3>
            <div className="flex items-center justify-center gap-2 flex-wrap">
                {word.ipa && (
                    <span className="text-xs sm:text-sm font-mono text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 px-2.5 py-0.5 rounded-lg">
                        {word.ipaUk ? `US ${word.ipa}` : word.ipa}
                    </span>
                )}
                {word.ipaUk && (
                    <span className="text-xs sm:text-sm font-mono text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-0.5 rounded-lg">
                        UK {word.ipaUk}
                    </span>
                )}
            </div>

            {flipped ? (
                <div className="w-full pt-3 mt-1 border-t border-slate-200 dark:border-slate-700 space-y-2 animate-fade-in">
                    <p className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-400">
                        {getDisplayMeaning(word)}
                    </p>
                    {word.collocations && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                            <strong>Collocations:</strong> {word.collocations}
                        </p>
                    )}
                    {word.example && (
                        <div
                            onClick={(e) => { e.stopPropagation(); speakEnglishWithAccent(word.example, accent); }}
                            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-left space-y-0.5 hover:border-sky-300"
                        >
                            <p className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                <span>{word.example}</span>
                            </p>
                            {word.exampleMeaning && <p className="text-slate-500 pl-5">{word.exampleMeaning}</p>}
                        </div>
                    )}
                </div>
            ) : (
                <p className="text-xs font-bold text-slate-400 pt-1">
                    Chạm thẻ (hoặc phím Space) để xem nghĩa & ví dụ
                </p>
            )}
        </div>

        <div className="flex items-center justify-between gap-2">
            <button
                type="button"
                onClick={() => { playFlipSound(); setFlipped(f => !f); }}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 cursor-pointer"
            >
                {flipped ? 'Ẩn nghĩa' : 'Xem nghĩa'}
            </button>
            <button
                type="button"
                onClick={onAdvance}
                className="flex-1 py-2.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
                {idx + 1 < total ? 'Từ tiếp theo' : 'Vào Trắc nghiệm'} <ChevronRight className="w-4 h-4" />
            </button>
        </div>
    </div>
);

export const QuickStudyMcqStep = ({
    word, idx, total, score, accent, options, picked, getDisplayMeaning, onPick, onAdvance
}) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-extrabold text-slate-400">
            <span>Trắc nghiệm {idx + 1} / {total}</span>
            <span className="text-emerald-600 dark:text-emerald-400">Đúng: {score}</span>
        </div>

        <div className="text-center py-3 space-y-2">
            <button
                type="button"
                onClick={() => speakEnglishWithAccent(word.front, accent)}
                className="mx-auto w-11 h-11 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center cursor-pointer"
            >
                <Volume2 className="w-5 h-5" />
            </button>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{word.front}</h3>
            {word.ipa && <p className="text-xs font-mono text-sky-600 dark:text-sky-400">{word.ipa}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {options.map((opt, oIdx) => {
                const isCorrect = opt.front.toLowerCase() === word.front.toLowerCase();
                const isPicked = picked?.front?.toLowerCase() === opt.front.toLowerCase();
                let cls = 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-sky-400';
                if (picked) {
                    if (isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                    else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
                    else cls = 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-400 opacity-60';
                }
                return (
                    <button
                        key={opt.front}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => onPick(opt)}
                        className={`p-3.5 rounded-2xl border-2 text-left text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer disabled:cursor-default ${cls}`}
                    >
                        <span><strong className="text-slate-400 mr-1.5">{oIdx + 1}.</strong>{getDisplayMeaning(opt)}</span>
                        {picked && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        {picked && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                    </button>
                );
            })}
        </div>

        {picked && !picked.ok && (
            <button
                type="button"
                onClick={onAdvance}
                className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
                Câu tiếp theo <ChevronRight className="w-4 h-4" />
            </button>
        )}
    </div>
);

export const QuickStudyTypingStep = ({
    word, idx, total, score, accent, inputRef, typedValue, setTypedValue,
    status, showHint, setShowHint, getDisplayMeaning, onCheck, onRetry, onAdvance
}) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-extrabold text-slate-400">
            <span>Gõ từ nhớ sâu {idx + 1} / {total}</span>
            <span className="text-emerald-600 dark:text-emerald-400">Đúng: {score}</span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5">
                {word.cefr && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                        {word.cefr}
                    </span>
                )}
                {word.pos && (
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase">
                        {word.pos}
                    </span>
                )}
            </div>
            <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">{getDisplayMeaning(word)}</p>
            {word.example && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 italic">
                    &ldquo;{maskWordInExample(word.example, word.front)}&rdquo;
                </p>
            )}
            {showHint && (
                <p className="text-xs font-mono font-black text-amber-600 dark:text-amber-400">
                    Gợi ý: {word.front.slice(0, Math.min(2, word.front.length))}{'•'.repeat(Math.max(1, word.front.length - 2))} ({word.front.length} chữ cái)
                </p>
            )}
        </div>

        <div className="flex gap-2">
            <input
                ref={inputRef}
                type="text"
                value={typedValue}
                disabled={Boolean(status?.ok)}
                onChange={(e) => setTypedValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onCheck(); }}
                placeholder="Gõ từ tiếng Anh tương ứng..."
                className={`flex-1 px-4 py-3 rounded-2xl border-2 text-base font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none ${
                    status?.ok
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/40'
                        : status && !status.ok
                            ? 'border-rose-400'
                            : 'border-slate-200 dark:border-slate-700 focus:border-emerald-400'
                }`}
            />
            <button
                type="button"
                disabled={!typedValue.trim() || Boolean(status?.ok)}
                onClick={onCheck}
                className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-sm font-black cursor-pointer disabled:opacity-45 shrink-0"
            >
                Kiểm tra
            </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                    <Lightbulb className="w-3.5 h-3.5" /> Gợi ý chữ đầu
                </button>
                <button
                    type="button"
                    onClick={() => speakEnglishWithAccent(word.front, accent)}
                    className="px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                    <Volume2 className="w-3.5 h-3.5" /> Nghe phát âm
                </button>
            </div>
            <button type="button" onClick={onAdvance} className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer">
                Bỏ qua →
            </button>
        </div>

        {status && !status.ok && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 animate-fade-in">
                <div className="text-xs text-rose-900 dark:text-rose-200">
                    <span className="font-black">Chưa đúng</span> — Bạn gõ: <strong className="line-through">{status.typed}</strong> → Đáp án: <strong className="text-emerald-700 dark:text-emerald-400 text-sm">{word.front}</strong>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={onRetry}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" /> Gõ lại
                    </button>
                    <button type="button" onClick={onAdvance} className="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-black cursor-pointer">
                        Từ tiếp theo →
                    </button>
                </div>
            </div>
        )}
    </div>
);

export const QuickStudyDoneStep = ({
    title, totalWords, mcqScore, mcqTotal, typingScore, typingTotal, autoSrsState, hasNextUnit, onNextUnit, onExit
}) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-300 dark:border-emerald-800 p-6 sm:p-8 text-center space-y-5 shadow-sm animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Trophy className="w-9 h-9" />
        </div>
        <div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Hoàn thành bài học! 🎉</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">{title}</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <p className="text-xl font-black text-emerald-700 dark:text-emerald-300">{totalWords}</p>
                <p className="text-[11px] font-bold text-slate-500">Từ đã học</p>
            </div>
            <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                <p className="text-xl font-black text-sky-700 dark:text-sky-300">{mcqScore}/{mcqTotal}</p>
                <p className="text-[11px] font-bold text-slate-500">Trắc nghiệm</p>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <p className="text-xl font-black text-amber-700 dark:text-amber-300">{typingScore}/{typingTotal}</p>
                <p className="text-[11px] font-bold text-slate-500">Gõ nhớ sâu</p>
            </div>
        </div>

        <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-200 inline-flex items-center gap-2">
            {autoSrsState.saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Đang tự động đưa {totalWords} từ vào Sổ tay Anki SRS...</>
            ) : (
                <><Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                    {autoSrsState.savedCount > 0
                        ? `Đã tự động lưu ${autoSrsState.savedCount} từ mới vào lịch nhắc ôn Anki SRS!`
                        : `Toàn bộ ${totalWords} từ này đã nằm trong lịch ôn Anki SRS của bạn!`}
                </>
            )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {hasNextUnit && onNextUnit && (
                <button
                    type="button"
                    onClick={onNextUnit}
                    className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                    Học Unit tiếp theo <ChevronRight className="w-4 h-4" />
                </button>
            )}
            <button
                type="button"
                onClick={onExit}
                className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-black cursor-pointer"
            >
                Quay lại danh sách
            </button>
        </div>
    </div>
);
