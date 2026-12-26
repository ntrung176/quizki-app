import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
    Volume2, RotateCcw, CheckCircle2, ArrowRight,
    Lightbulb, Eye, EyeOff, Headphones, Sparkles
} from 'lucide-react';
import { ENGLISH_DICTATION_SETS } from '../../data/english/englishPracticeData';
import {
    ENGLISH_ACCENTS,
    speakEnglishWithAccent,
    speakEnglishDialogue,
    stopEnglishDialogue
} from '../../utils/audio';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    markDictationCompleted
} from '../../services/englishProgressService';

const normalizeToken = (word) =>
    String(word || '')
        .toLowerCase()
        .replace(/[^a-z0-9']/g, '')
        .trim();

export const diffDictationWords = (expectedSentence, typedSentence) => {
    const expectedTokens = String(expectedSentence || '').trim().split(/\s+/).filter(Boolean);
    const typedTokens = String(typedSentence || '').trim().split(/\s+/).filter(Boolean);
    const typedNorm = typedTokens.map(normalizeToken);

    let matchedCount = 0;
    let cursor = 0;
    const details = expectedTokens.map((raw) => {
        const target = normalizeToken(raw);
        let foundIdx = -1;
        // Look ahead up to 3 tokens for tolerance when learner skips a word
        for (let i = cursor; i < Math.min(typedNorm.length, cursor + 3); i++) {
            if (typedNorm[i] === target && target !== '') {
                foundIdx = i;
                break;
            }
        }
        if (foundIdx !== -1) {
            matchedCount++;
            cursor = foundIdx + 1;
            return { expected: raw, status: 'correct' };
        }
        return { expected: raw, status: 'missed' };
    });

    const accuracy = expectedTokens.length > 0
        ? Math.round((matchedCount / expectedTokens.length) * 100)
        : 0;

    return { details, matchedCount, total: expectedTokens.length, accuracy };
};

const EnglishDictationLab = ({ userId, awardXP }) => {
    const [selectedSetId, setSelectedSetId] = useState(ENGLISH_DICTATION_SETS[0].id);
    const [itemIdx, setItemIdx] = useState(0);
    const [accentOverride, setAccentOverride] = useState('auto'); // 'auto' | 'random' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA'
    const [speed, setSpeed] = useState(1.0);
    const [lastPlayedAccent, setLastPlayedAccent] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [activeSpeaker, setActiveSpeaker] = useState(null);

    const [typedText, setTypedText] = useState('');
    const [checkedResult, setCheckedResult] = useState(null);
    const [hintWordCount, setHintWordCount] = useState(0);
    const [showTranslation, setShowTranslation] = useState(false);
    const [completedIds, setCompletedIds] = useState(() => new Set(readLocalEnglishProgress(userId).dictationCompletedIds || []));
    const inputRef = useRef(null);

    useEffect(() => {
        let active = true;
        setCompletedIds(new Set(readLocalEnglishProgress(userId).dictationCompletedIds || []));
        if (userId) {
            syncEnglishProgressFromCloud(userId).then(p => {
                if (active) setCompletedIds(new Set(p.dictationCompletedIds || []));
            }).catch(() => {});
        }
        return () => { active = false; };
    }, [userId]);

    const activeSet = useMemo(
        () => ENGLISH_DICTATION_SETS.find(s => s.id === selectedSetId) || ENGLISH_DICTATION_SETS[0],
        [selectedSetId]
    );
    const currentItem = activeSet.items[itemIdx] || activeSet.items[0];

    const resolveAccentForCurrent = () => {
        if (accentOverride === 'auto') return currentItem.accent || 'en-US';
        return accentOverride;
    };

    const handlePlay = async () => {
        if (!currentItem) return;
        setIsPlaying(true);
        setActiveSpeaker(null);
        try {
            if (Array.isArray(currentItem.dialogueTurns) && currentItem.dialogueTurns.length > 0) {
                await speakEnglishDialogue(currentItem.dialogueTurns, {
                    rate: speed,
                    onTurnChange: (_, turn) => setActiveSpeaker(turn)
                });
                setLastPlayedAccent(currentItem.accent || 'en-US');
            } else {
                const played = await speakEnglishWithAccent(currentItem.text, resolveAccentForCurrent(), speed);
                setLastPlayedAccent(played);
            }
        } finally {
            setIsPlaying(false);
            setActiveSpeaker(null);
            inputRef.current?.focus();
        }
    };

    useEffect(() => () => stopEnglishDialogue(), []);

    const handleCheck = (e) => {
        e?.preventDefault();
        if (!typedText.trim()) return;
        const result = diffDictationWords(currentItem.text, typedText);
        setCheckedResult(result);

        if (result.accuracy >= 85) {
            playCorrectSound();
            if (!completedIds.has(currentItem.id)) {
                setCompletedIds(prev => new Set(prev).add(currentItem.id));
                markDictationCompleted(userId, currentItem.id);
                if (awardXP) awardXP(10, 'Dictation TOEIC/IELTS');
            }
        } else {
            playIncorrectSound();
        }
    };

    const handleRevealNextWord = () => {
        const expectedWords = currentItem.text.split(/\s+/);
        const nextCount = Math.min(expectedWords.length, hintWordCount + 1);
        setHintWordCount(nextCount);
        setTypedText(expectedWords.slice(0, nextCount).join(' ') + ' ');
        inputRef.current?.focus();
    };

    const goToItem = (nextIdx) => {
        const safe = (nextIdx + activeSet.items.length) % activeSet.items.length;
        setItemIdx(safe);
        setTypedText('');
        setCheckedResult(null);
        setHintWordCount(0);
        setShowTranslation(false);
        setLastPlayedAccent(null);
    };

    const accentMeta = ENGLISH_ACCENTS.find(a => a.id === (lastPlayedAccent || currentItem.accent)) || ENGLISH_ACCENTS[0];

    return (
        <div className="space-y-3.5">
            {/* Compact Set Selector Strip — Keeps Dictation Player Immediately Visible Above the Fold */}
            <div className="bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                        Chọn bộ luyện nghe ({ENGLISH_DICTATION_SETS.length} bộ • {ENGLISH_DICTATION_SETS.reduce((s, x) => s + x.items.length, 0)} câu)
                    </span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        Đang học: {activeSet.title}
                    </span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {ENGLISH_DICTATION_SETS.map((set, idx) => {
                        const isSelected = set.id === activeSet.id;
                        const doneCount = set.items.filter(it => completedIds.has(it.id)).length;
                        return (
                            <button
                                key={set.id}
                                type="button"
                                onClick={() => {
                                    setSelectedSetId(set.id);
                                    setItemIdx(0);
                                    setTypedText('');
                                    setCheckedResult(null);
                                    setHintWordCount(0);
                                    setShowTranslation(false);
                                }}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                                    isSelected
                                        ? 'bg-sky-500 text-white border-sky-600 shadow-xs'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-300'
                                }`}
                            >
                                <span>{idx + 1}. {set.badge.split('•').pop().trim()}</span>
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                                }`}>
                                    {doneCount}/{set.items.length}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Dictation Stage */}
            <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5 shadow-xs">
                {/* Top Controls: Progress + Accent + Speed */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-black">
                            <Headphones className="w-3.5 h-3.5" />
                            Câu {itemIdx + 1} / {activeSet.items.length}
                        </span>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            {accentMeta.flag} {accentMeta.label}
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        <select
                            value={accentOverride}
                            onChange={(e) => setAccentOverride(e.target.value)}
                            className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                        >
                            <option value="auto">🎯 Giọng chuẩn đề</option>
                            <option value="random">🎲 Random 4 giọng</option>
                            {ENGLISH_ACCENTS.map(a => (
                                <option key={a.id} value={a.id}>{a.flag} {a.label}</option>
                            ))}
                        </select>

                        {[0.8, 1.0, 1.15].map(r => (
                            <button
                                key={r}
                                type="button"
                                onClick={() => setSpeed(r)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer border ${
                                    speed === r
                                        ? 'bg-emerald-500 text-white border-emerald-600'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                            >
                                {r}x
                            </button>
                        ))}
                    </div>
                </div>

                {/* Optional 2-Voice Conversational Lead Context */}
                {currentItem.leadText && (
                    <div className="p-3.5 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                                🎙️ Người 1 ({currentItem.leadSpeaker}) hỏi:
                            </span>
                            {activeSpeaker && (
                                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black animate-pulse ${
                                    activeSpeaker.gender === 'male'
                                        ? 'bg-sky-500 text-white'
                                        : 'bg-rose-500 text-white'
                                }`}>
                                    {activeSpeaker.gender === 'male' ? '👨' : '👩'} {activeSpeaker.speaker} đang nói...
                                </span>
                            )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                            &ldquo;{currentItem.leadText}&rdquo;
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            → Nhiệm vụ của bạn: nghe &amp; chép lại câu trả lời của Người 2!
                        </p>
                    </div>
                )}

                {/* Big Audio Trigger */}
                <div className="flex flex-col items-center justify-center py-2 space-y-3">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePlay}
                            className={`px-6 py-3.5 rounded-2xl border-2 border-b-4 active:translate-y-0.5 active:border-b-2 font-black text-sm flex items-center gap-2.5 transition-all cursor-pointer shadow-sm ${
                                isPlaying
                                    ? 'bg-sky-600 border-sky-800 text-white scale-[0.99]'
                                    : 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
                            }`}
                        >
                            <Volume2 className={`w-5 h-5 ${isPlaying ? 'animate-pulse' : ''}`} />
                            <span>
                                {isPlaying
                                    ? 'Đang phát...'
                                    : (Array.isArray(currentItem.dialogueTurns) ? 'Nghe hội thoại 2 giọng' : 'Nghe câu tiếng Anh')}
                            </span>
                        </button>
                        {isPlaying && (
                            <button
                                type="button"
                                onClick={() => {
                                    stopEnglishDialogue();
                                    setIsPlaying(false);
                                    setActiveSpeaker(null);
                                }}
                                className="px-3.5 py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-400 border-2 border-b-4 border-rose-700 text-white font-black text-xs cursor-pointer"
                            >
                                Dừng
                            </button>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium">
                        Mẹo: Nghe kỹ nối âm và đuôi số nhiều (-s/-es/-ed), sau đó gõ lại nguyên câu bên dưới.
                    </p>
                </div>

                {/* Typing Form */}
                <form onSubmit={handleCheck} className="space-y-3">
                    <textarea
                        ref={inputRef}
                        rows={2}
                        value={typedText}
                        onChange={(e) => {
                            setTypedText(e.target.value);
                            if (checkedResult) setCheckedResult(null);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleCheck();
                            }
                        }}
                        placeholder="Gõ chính xác câu tiếng Anh bạn vừa nghe được..."
                        className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 outline-none text-sm sm:text-base font-bold text-slate-800 dark:text-white resize-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleRevealNextWord}
                                className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                            >
                                <Lightbulb className="w-3.5 h-3.5" /> Gợi ý 1 từ
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowTranslation(v => !v)}
                                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                                {showTranslation ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {showTranslation ? 'Ẩn nghĩa' : 'Xem nghĩa gợi ý'}
                            </button>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                disabled={!typedText.trim()}
                                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white text-xs sm:text-sm font-black cursor-pointer disabled:opacity-40"
                            >
                                Kiểm tra (Enter)
                            </button>
                            <button
                                type="button"
                                onClick={() => goToItem(itemIdx + 1)}
                                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-black flex items-center gap-1 cursor-pointer"
                            >
                                Câu tiếp <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </form>

                {showTranslation && (
                    <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60 text-xs font-semibold text-sky-900 dark:text-sky-200">
                        Dịch gợi ý: {currentItem.vi}
                    </div>
                )}

                {/* Word-by-word Diff Result */}
                {checkedResult && (
                    <div className={`p-4 rounded-2xl border-2 space-y-3 ${
                        checkedResult.accuracy >= 85
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                            : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                    }`}>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black flex items-center gap-1.5 text-slate-900 dark:text-white">
                                <CheckCircle2 className={`w-4 h-4 ${checkedResult.accuracy >= 85 ? 'text-emerald-600' : 'text-amber-600'}`} />
                                Độ chính xác: {checkedResult.accuracy}% ({checkedResult.matchedCount}/{checkedResult.total} từ)
                            </span>
                            <button
                                type="button"
                                onClick={() => { setTypedText(''); setCheckedResult(null); handlePlay(); }}
                                className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" /> Nghe & gõ lại
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 leading-relaxed">
                            {checkedResult.details.map((d, idx) => (
                                <span
                                    key={idx}
                                    className={`px-2 py-0.5 rounded-lg text-sm font-bold ${
                                        d.status === 'correct'
                                            ? 'bg-emerald-200/70 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200'
                                            : 'bg-rose-200/80 dark:bg-rose-900/60 text-rose-900 dark:text-rose-200 underline decoration-wavy'
                                    }`}
                                >
                                    {d.expected}
                                </span>
                            ))}
                        </div>

                        <div className="text-xs space-y-1 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                            <p className="font-bold text-slate-700 dark:text-slate-200">📖 {currentItem.vi}</p>
                            {currentItem.tip && (
                                <p className="text-slate-600 dark:text-slate-400 flex items-start gap-1">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                    <span>{currentItem.tip}</span>
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EnglishDictationLab;
