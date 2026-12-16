import React, { useState, useMemo } from 'react';
import {
    BookOpen, CheckCircle2, XCircle, Volume2, Plus, Highlighter,
    ChevronLeft, Sparkles, Clock, RotateCcw, FileText, ArrowRightLeft
} from 'lucide-react';
import { ENGLISH_READING_PASSAGES } from '../../data/english/englishReadingData';
import { speakEnglishWithAccent } from '../../utils/audio';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import { showToast } from '../../utils/toast';

const TYPE_FILTERS = [
    { id: 'all', label: 'Tất cả bài đọc' },
    { id: 'toeic_p6', label: 'TOEIC Part 6' },
    { id: 'toeic_p7', label: 'TOEIC Part 7' },
    { id: 'ielts_reading', label: 'IELTS Reading' }
];

const EnglishReadingStudio = ({ allCards = [], onSaveNewCard, awardXP }) => {
    const [typeFilter, setTypeFilter] = useState('all');
    const [selectedId, setSelectedId] = useState(null);
    const [mobilePane, setMobilePane] = useState('passage'); // 'passage' | 'questions'
    const [answers, setAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [highlightedParagraphs, setHighlightedParagraphs] = useState(() => new Set());
    const [selectedWordInfo, setSelectedWordInfo] = useState(null); // { word, sentence }

    const existingFrontSet = useMemo(() => {
        return new Set((allCards || []).map(c => String(c.front || '').trim().toLowerCase()).filter(Boolean));
    }, [allCards]);

    const filteredPassages = useMemo(() => {
        return ENGLISH_READING_PASSAGES.filter(p => typeFilter === 'all' || p.type === typeFilter);
    }, [typeFilter]);

    const activePassage = useMemo(
        () => ENGLISH_READING_PASSAGES.find(p => p.id === selectedId) || null,
        [selectedId]
    );

    const openPassage = (passage) => {
        setSelectedId(passage.id);
        setAnswers({});
        setSubmitted(false);
        setHighlightedParagraphs(new Set());
        setSelectedWordInfo(null);
        setMobilePane('passage');
    };

    const toggleParagraphHighlight = (key) => {
        setHighlightedParagraphs(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const handleWordClick = (rawToken, paragraphText) => {
        const clean = rawToken.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, '');
        if (!clean || clean.length < 2) return;
        speakEnglishWithAccent(clean);
        // Extract surrounding sentence as context example
        const sentences = paragraphText.split(/(?<=[.!?])\s+/);
        const matchedSentence = sentences.find(s => s.toLowerCase().includes(clean.toLowerCase())) || paragraphText.slice(0, 150);
        setSelectedWordInfo({ word: clean, sentence: matchedSentence.trim() });
    };

    const handleQuickSaveWord = async () => {
        if (!selectedWordInfo) return;
        if (!onSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu từ vào Sổ tay SRS!', 'warning');
            return;
        }
        const lower = selectedWordInfo.word.toLowerCase();
        if (existingFrontSet.has(lower)) {
            showToast(`"${selectedWordInfo.word}" đã có sẵn trong Sổ tay SRS!`, 'info');
            return;
        }
        try {
            await onSaveNewCard({
                front: selectedWordInfo.word,
                back: '(Bấm AI bổ sung nghĩa hoặc chỉnh sửa trong Sổ tay)',
                ipa: '',
                pos: '',
                level: activePassage?.level || 'B2',
                example: selectedWordInfo.sentence,
                exampleMeaning: '',
                nuance: `Lưu từ bài đọc: ${activePassage?.title || 'Reading Studio'}`,
                targetLanguage: 'en',
                action: 'continue'
            });
            showToast(`Đã lưu "${selectedWordInfo.word}" kèm câu ngữ cảnh vào Sổ tay SRS!`, 'success');
            setSelectedWordInfo(null);
        } catch (_) {
            showToast('Không thể lưu từ vựng.', 'error');
        }
    };

    const handleSubmit = () => {
        if (!activePassage) return;
        setSubmitted(true);
        const correct = activePassage.questions.filter(q => answers[q.id] === q.correctIndex).length;
        if (correct >= Math.ceil(activePassage.questions.length * 0.6)) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }
        if (awardXP && correct > 0) {
            awardXP(correct * 8);
        }
    };

    if (activePassage) {
        const totalQs = activePassage.questions.length;
        const answeredCount = activePassage.questions.filter(q => answers[q.id] !== undefined).length;
        const correctCount = activePassage.questions.filter(q => answers[q.id] === q.correctIndex).length;

        return (
            <div className="space-y-3.5 animate-fade-in">
                {/* Top Sticky Control Bar */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSelectedId(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                            <ChevronLeft className="w-4 h-4" /> Danh sách
                        </button>
                        <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                {activePassage.badge}
                            </span>
                            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                                {activePassage.title}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {submitted ? (
                            <>
                                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                                    Kết quả: {correctCount}/{totalQs} câu đúng
                                </span>
                                <button
                                    type="button"
                                    onClick={() => openPassage(activePassage)}
                                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" /> Làm lại
                                </button>
                            </>
                        ) : (
                            <span className="text-xs font-extrabold text-slate-500">
                                Đã chọn {answeredCount}/{totalQs}
                            </span>
                        )}
                    </div>
                </div>

                {/* Clicked Word Floating Action Bar (Pronounce + Save to SRS) */}
                {selectedWordInfo && (
                    <div className="bg-sky-50 dark:bg-sky-950/50 border-2 border-sky-300 dark:border-sky-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5 animate-fade-in">
                        <div className="flex items-center gap-2 min-w-0">
                            <button
                                type="button"
                                onClick={() => speakEnglishWithAccent(selectedWordInfo.word)}
                                className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                                <Volume2 className="w-4 h-4" />
                            </button>
                            <div className="min-w-0">
                                <p className="text-sm font-black text-sky-900 dark:text-sky-100">
                                    {selectedWordInfo.word}
                                </p>
                                <p className="text-[11px] text-sky-700 dark:text-sky-300 truncate max-w-md">
                                    Ngữ cảnh: &ldquo;{selectedWordInfo.sentence}&rdquo;
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={handleQuickSaveWord}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" /> Lưu vào SRS
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedWordInfo(null)}
                                className="px-2 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 text-xs font-bold cursor-pointer"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                )}

                {/* Mobile Pane Switcher */}
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMobilePane('passage')}
                        className={`py-2 rounded-xl text-xs font-black cursor-pointer ${
                            mobilePane === 'passage'
                                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                                : 'text-slate-500'
                        }`}
                    >
                        <FileText className="w-3.5 h-3.5 inline mr-1" /> Bài đọc
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobilePane('questions')}
                        className={`py-2 rounded-xl text-xs font-black cursor-pointer ${
                            mobilePane === 'questions'
                                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                                : 'text-slate-500'
                        }`}
                    >
                        Câu hỏi ({answeredCount}/{totalQs})
                    </button>
                </div>

                {/* Split-Screen Main Area (Desktop 12-col split; Mobile toggles panes) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* LEFT PANE: Interactive Passage with Highlighting & Tap-to-Save Words */}
                    <div className={`lg:col-span-7 space-y-3.5 ${mobilePane === 'questions' ? 'hidden lg:block' : 'block'}`}>
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs lg:max-h-[74vh] lg:overflow-y-auto">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                                <span>💡 Chạm vào bất kỳ từ nào để nghe phát âm & lưu thẳng vào SRS</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 shrink-0">
                                    <Highlighter className="w-3.5 h-3.5" /> Bôi vàng đoạn
                                </span>
                            </div>

                            {activePassage.documents.map((doc, dIdx) => (
                                <div key={dIdx} className="space-y-3">
                                    <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200">
                                        {doc.heading}
                                    </div>
                                    {doc.paragraphs.map((para, pIdx) => {
                                        const pKey = `${dIdx}_${pIdx}`;
                                        const isHl = highlightedParagraphs.has(pKey);
                                        return (
                                            <div
                                                key={pKey}
                                                className={`group relative rounded-2xl p-3 transition-colors leading-relaxed text-sm sm:text-[15px] ${
                                                    isHl
                                                        ? 'bg-amber-100/80 dark:bg-amber-900/35 border border-amber-300 dark:border-amber-700'
                                                        : 'bg-slate-50/70 dark:bg-slate-800/40 border border-transparent hover:border-slate-200 dark:hover:border-slate-700'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => toggleParagraphHighlight(pKey)}
                                                    className={`float-right ml-2 mb-1 p-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                                                        isHl
                                                            ? 'bg-amber-400 text-slate-950'
                                                            : 'bg-white dark:bg-slate-800 text-slate-400 hover:text-amber-600 border border-slate-200 dark:border-slate-700'
                                                    }`}
                                                    title="Đánh dấu bôi vàng đoạn dẫn chứng"
                                                >
                                                    <Highlighter className="w-3.5 h-3.5" />
                                                </button>
                                                <p className="text-slate-800 dark:text-slate-100">
                                                    {para.split(/(\s+)/).map((tok, tIdx) => {
                                                        if (/^\s+$/.test(tok)) return tok;
                                                        if (/^\[\d+\]$/.test(tok)) {
                                                            return (
                                                                <span
                                                                    key={tIdx}
                                                                    className="inline-block px-2 py-0.5 mx-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-black text-xs border border-emerald-300 dark:border-emerald-700"
                                                                >
                                                                    {tok}
                                                                </span>
                                                            );
                                                        }
                                                        return (
                                                            <span
                                                                key={tIdx}
                                                                onClick={() => handleWordClick(tok, para)}
                                                                className="hover:bg-sky-100 dark:hover:bg-sky-900/60 hover:text-sky-700 dark:hover:text-sky-300 rounded px-0.5 cursor-pointer transition-colors"
                                                            >
                                                                {tok}
                                                            </span>
                                                        );
                                                    })}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* RIGHT PANE: Questions + Paraphrase Evidence */}
                    <div className={`lg:col-span-5 space-y-3.5 ${mobilePane === 'passage' ? 'hidden lg:block' : 'block'}`}>
                        <div className="space-y-3 lg:max-h-[74vh] lg:overflow-y-auto pr-0.5">
                            {activePassage.questions.map((q, qIdx) => {
                                const picked = answers[q.id];
                                return (
                                    <div
                                        key={q.id}
                                        className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs"
                                    >
                                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                                            <span className="text-emerald-600 dark:text-emerald-400 mr-1.5">Q{qIdx + 1}.</span>
                                            {q.prompt}
                                        </p>

                                        <div className={`grid gap-2 ${q.type === 'tfng' ? 'grid-cols-3' : 'grid-cols-1'}`}>
                                            {q.options.map((opt, oIdx) => {
                                                const isPicked = picked === oIdx;
                                                const isCorrect = oIdx === q.correctIndex;
                                                let cls = isPicked
                                                    ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-800 dark:text-sky-200'
                                                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-300';
                                                if (submitted) {
                                                    if (isCorrect) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                                                    else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
                                                    else cls = 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-400 opacity-60';
                                                }
                                                return (
                                                    <button
                                                        key={oIdx}
                                                        type="button"
                                                        disabled={submitted}
                                                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: oIdx }))}
                                                        className={`p-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer disabled:cursor-default ${
                                                            q.type === 'tfng' ? 'justify-center text-center' : 'text-left'
                                                        } ${cls}`}
                                                    >
                                                        <span>{q.type === 'tfng' ? opt : `(${String.fromCharCode(65 + oIdx)}) ${opt}`}</span>
                                                        {submitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                                                        {submitted && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {submitted && (
                                            <div className="space-y-1.5 pt-1">
                                                {q.paraphrase && (
                                                    <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-800 dark:text-teal-200 flex items-start gap-1.5">
                                                        <ArrowRightLeft className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                                        <span><strong>Paraphrase:</strong> {q.paraphrase}</span>
                                                    </div>
                                                )}
                                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                                    <strong className="text-emerald-600 dark:text-emerald-400">Giải thích:</strong> {q.explanation}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {!submitted && (
                                <button
                                    type="button"
                                    disabled={answeredCount < totalQs}
                                    onClick={handleSubmit}
                                    className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                >
                                    <Sparkles className="w-4 h-4" /> Nộp bài & Xem ánh xạ Paraphrase
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Passage Catalog
    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    {TYPE_FILTERS.map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTypeFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                                typeFilter === tab.id
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <span className="text-xs font-bold text-slate-500">
                    Split-screen • Highlight dẫn chứng • Chạm từ lưu SRS
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredPassages.map(p => (
                    <button
                        key={p.id}
                        type="button"
                        onClick={() => openPassage(p)}
                        className="text-left bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500 p-4 sm:p-5 space-y-2.5 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black">
                                {p.badge}
                            </span>
                            <span className="text-[11px] font-bold text-slate-400 inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> ~{p.recommendedMinutes} phút
                            </span>
                        </div>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                            {p.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {p.level} • {p.documents.length} văn bản • {p.questions.length} câu hỏi kèm ánh xạ Paraphrase
                        </p>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default EnglishReadingStudio;
