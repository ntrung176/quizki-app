import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Volume2, Edit, CheckCircle, Eye, Edit3, Plus } from 'lucide-react';
import { getAuth } from 'firebase/auth';
import { TopTabBar } from '../ui';
import { GRAMMAR_TABS } from '../../config/tabs';
import { getGrammarNotebookById, getCachedGrammarNotebooks, findNotebookInAnyLocalStorage, saveGrammarNotebook } from '../../utils/grammarNotebookService';
import { speakExampleSentence } from '../../utils/audio';
import { showToast } from '../../utils/toast';
import FuriganaText from '../ui/FuriganaText';
import { renderFormattedContent } from '../grammar/GrammarFlashcard';

export const GrammarNotebookStudyScreen = () => {
    const navigate = useNavigate();
    const { notebookId } = useParams();
    const auth = getAuth();
    const [userId, setUserId] = useState(() => auth?.currentUser?.uid || null);

    // Sync auth state on mount / reload
    useEffect(() => {
        const unsub = auth.onAuthStateChanged(user => {
            if (user?.uid && user.uid !== userId) {
                setUserId(user.uid);
            }
        });
        return () => unsub?.();
    }, [userId]);

    const [notebook, setNotebook] = useState(() => {
        const cached = getCachedGrammarNotebooks(userId);
        return cached.find(nb => nb && nb.id === notebookId) || findNotebookInAnyLocalStorage(notebookId) || null;
    });
    const [loading, setLoading] = useState(() => !notebook);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [showRenameModal, setShowRenameModal] = useState(false);
    const [renameTitle, setRenameTitle] = useState('');

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            const localFound = notebook || findNotebookInAnyLocalStorage(notebookId);
            if (localFound && !notebook) {
                setNotebook(localFound);
                setLoading(false);
            }

            try {
                const data = await getGrammarNotebookById(userId, notebookId);
                if (!isMounted) return;

                if (data && data.items && data.items.length > 0) {
                    setNotebook(data);
                } else if (data) {
                    showToast('Sổ tay này chưa có mẫu ngữ pháp nào. Vui lòng thêm mẫu trước.', 'info');
                    navigate(`/grammar/notebook/${notebookId}/edit`);
                } else if (!localFound) {
                    showToast('Không tìm thấy sổ tay', 'error');
                    navigate('/grammar/notebook');
                }
            } catch (e) {
                console.warn('Error loading study notebook:', e);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        load();
        return () => { isMounted = false; };
    }, [notebookId, userId, navigate]);

    const items = notebook?.items || [];
    const currentItem = items[currentIndex];

    // Keyboard navigation: Space (Flip), Left (Prev), Right (Next)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (isFinished || items.length === 0) return;

            if (e.code === 'Space') {
                e.preventDefault();
                setIsFlipped(prev => !prev);
            } else if (e.code === 'ArrowRight') {
                e.preventDefault();
                handleNext();
            } else if (e.code === 'ArrowLeft') {
                e.preventDefault();
                handlePrev();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIndex, isFinished, items.length, isFlipped]);

    const handleNext = () => {
        if (currentIndex < items.length - 1) {
            setIsFlipped(false);
            setCurrentIndex(prev => prev + 1);
        } else {
            setIsFinished(true);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setIsFlipped(false);
            setCurrentIndex(prev => prev - 1);
        }
    };

    const handleRestart = () => {
        setCurrentIndex(0);
        setIsFlipped(false);
        setIsFinished(false);
    };

    // Rename notebook directly from study screen
    const handleRenameNotebook = async () => {
        if (!renameTitle.trim() || !notebook) return;
        try {
            const updated = await saveGrammarNotebook(userId, {
                ...notebook,
                title: renameTitle.trim()
            });
            setNotebook(updated);
            showToast('Đã đổi tên sổ tay thành công!', 'success');
            setShowRenameModal(false);
        } catch (e) {
            console.error('Error renaming notebook:', e);
            showToast('Lỗi khi đổi tên sổ tay', 'error');
        }
    };

    if (loading) {
        return (
            <div className="w-full flex-1 pb-2">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="py-20 text-center text-slate-400 font-medium animate-pulse">
                    Đang nạp flashcard ngữ pháp...
                </div>
            </div>
        );
    }

    if (!notebook || items.length === 0) return null;

    return (
        <div className="w-full pb-2 bg-transparent">
            <TopTabBar tabs={GRAMMAR_TABS} />

            <div className="max-w-4xl mx-auto px-3 sm:px-6 mt-2.5 sm:mt-4 space-y-4 sm:space-y-6 animate-fade-in">
                {/* Header Action Bar */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3 flex-wrap">
                    <button
                        type="button"
                        onClick={() => navigate('/grammar/notebook')}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 transition-colors cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        <span className="hidden sm:inline">Sổ tay ngữ pháp</span>
                    </button>

                    <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-300 truncate max-w-[150px] sm:max-w-xs">
                            {notebook.title}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setRenameTitle(notebook.title);
                                setShowRenameModal(true);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                            title="Đổi tên sổ tay"
                        >
                            <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-black text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2.5 py-0.5 rounded-lg">
                            {currentIndex + 1} / {items.length}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Quick Add Pattern button */}
                        <button
                            type="button"
                            onClick={() => navigate(`/grammar/notebook/${notebook.id}/edit?action=add&scrollToBottom=true`)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 hover:border-sky-300 font-black text-xs transition-all cursor-pointer active:translate-y-0.5 select-none"
                            title="Thêm nhanh mẫu ngữ pháp vào sổ tay"
                        >
                            <Plus className="w-3.5 h-3.5 text-sky-500 stroke-[2.5]" />
                            <span className="hidden sm:inline">Thêm mẫu</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate(`/grammar/notebook/${notebook.id}/edit?scrollToBottom=true`)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-300 font-black text-xs transition-all cursor-pointer active:translate-y-0.5 select-none"
                            title="Sửa sổ tay"
                        >
                            <Edit className="w-3.5 h-3.5 text-sky-500" />
                            <span className="hidden sm:inline">Sửa</span>
                        </button>
                    </div>
                </div>

                {isFinished ? (
                    /* Completed State */
                    <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-sm">
                        <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                            <CheckCircle className="w-10 h-10" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                                Hoàn thành ôn tập! 🎉
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Bạn đã xem hết {items.length} mẫu ngữ pháp trong sổ tay <strong>{notebook.title}</strong>.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                            <button
                                type="button"
                                onClick={handleRestart}
                                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-b-4 border-sky-700 text-white font-black text-sm shadow-md transition-all cursor-pointer select-none active:translate-y-0.5 active:border-b-2"
                            >
                                <RotateCcw className="w-4 h-4" />
                                <span>Ôn tập lại từ đầu</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/grammar/notebook')}
                                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-sm transition-all cursor-pointer"
                            >
                                <span>Về danh sách sổ tay</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Study Flashcard with 3D Flip — Big Square Deck Style & Slow Glitch-Free Flip */
                    <div className="space-y-4 max-w-[600px] mx-auto w-full">
                        <div className="w-full select-none cursor-pointer relative pb-3.5">
                            <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-6 right-6 h-10 rounded-b-[28px] bg-slate-100/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/60 shadow-sm" />
                            <div aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-3 right-3 h-10 rounded-b-[28px] bg-white/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-md" />
                            <div
                                className="relative z-10 w-full aspect-[1.04/1] min-h-[395px] sm:min-h-[500px] max-h-[min(580px,calc(100dvh-210px))]"
                                style={{ perspective: '1600px', WebkitPerspective: '1600px' }}
                            >
                                <div
                                    onClick={() => setIsFlipped(prev => !prev)}
                                    className="relative w-full h-full"
                                    style={{
                                        transformStyle: 'preserve-3d',
                                        WebkitTransformStyle: 'preserve-3d',
                                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                        WebkitTransform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                        transition: 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                                        WebkitTransition: '-webkit-transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                                        willChange: 'transform',
                                    }}
                                >
                                    {/* FRONT SIDE */}
                                    <div
                                        className="absolute inset-0 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/90 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 w-full h-full"
                                        style={{
                                            WebkitBackfaceVisibility: 'hidden',
                                            backfaceVisibility: 'hidden',
                                            transform: 'rotateY(0deg)',
                                            WebkitTransform: 'rotateY(0deg)',
                                            pointerEvents: isFlipped ? 'none' : 'auto',
                                        }}
                                    >
                                        <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden p-5 sm:p-7 flex flex-col justify-between">
                                            <div className="flex items-center justify-between">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        speakExampleSentence(currentItem.pattern);
                                                    }}
                                                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-sky-100/90 hover:bg-sky-200/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-200/60 dark:border-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-2xs shrink-0"
                                                    title="Nghe phát âm"
                                                >
                                                    <Volume2 className="w-5 h-5" />
                                                </button>
                                            </div>

                                            <div className="my-auto py-4 text-center space-y-4">
                                                <h2 className="text-4xl sm:text-5xl md:text-[56px] font-black text-slate-900 dark:text-white font-japanese tracking-tight break-words px-2">
                                                    {currentItem.pattern}
                                                </h2>

                                                {currentItem.connection && (
                                                    <div className="flex justify-center pt-1">
                                                        <div className={`inline-flex items-center gap-2 px-4 py-2 bg-sky-50/80 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/80 rounded-2xl font-japanese font-bold text-sky-700 dark:text-sky-300 shadow-2xs max-w-full text-center break-words ${String(currentItem.connection).length > 70
                                                            ? 'text-xs sm:text-sm leading-relaxed max-h-32 overflow-y-auto custom-scrollbar'
                                                            : 'text-sm sm:text-base'
                                                            }`}>
                                                            <span>{renderFormattedContent(currentItem.connection, 'nb-conn')}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="h-2 shrink-0" />
                                        </div>
                                    </div>

                                    {/* BACK SIDE */}
                                    <div
                                        className="absolute inset-0 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/90 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 w-full h-full"
                                        style={{
                                            WebkitBackfaceVisibility: 'hidden',
                                            backfaceVisibility: 'hidden',
                                            transform: 'rotateY(180deg)',
                                            WebkitTransform: 'rotateY(180deg)',
                                            pointerEvents: isFlipped ? 'auto' : 'none',
                                        }}
                                    >
                                        <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden p-5 sm:p-7 flex flex-col justify-between">
                                            <div className="flex items-center justify-between shrink-0 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            speakExampleSentence(currentItem.pattern);
                                                        }}
                                                        className="w-9 h-9 rounded-full bg-sky-100/90 hover:bg-sky-200/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-200/60 dark:border-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0"
                                                        title="Nghe phát âm"
                                                    >
                                                        <Volume2 className="w-4 h-4" />
                                                    </button>
                                                    <span className="text-sm font-black text-slate-800 dark:text-white font-japanese truncate max-w-[280px] sm:max-w-[380px]">
                                                        {currentItem.pattern}
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-full min-w-0 custom-scrollbar my-3 pr-1 space-y-3.5 text-left"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="space-y-1">
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                                        Ý NGHĨA
                                                    </span>
                                                    <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 leading-snug break-words">
                                                        {renderFormattedContent(currentItem.meaning, 'nb-mean')}
                                                    </p>
                                                </div>

                                                {currentItem.usageScope && (
                                                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                                                        <span className="font-bold text-slate-700 dark:text-slate-200 mr-1.5">Cách dùng:</span>
                                                        {renderFormattedContent(currentItem.usageScope, 'nb-usage')}
                                                    </div>
                                                )}

                                                {currentItem.notes && (
                                                    <div className="p-3 bg-amber-500/10 dark:bg-amber-950/20 rounded-2xl border border-amber-500/30 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                                                        <span className="font-bold text-amber-600 dark:text-amber-400 mr-1.5">💡 Chú ý:</span>
                                                        {renderFormattedContent(currentItem.notes, 'nb-note')}
                                                    </div>
                                                )}

                                                {currentItem.examples && currentItem.examples.length > 0 && (
                                                    <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                                            VÍ DỤ TIÊU BIỂU
                                                        </span>
                                                        <div className="space-y-2">
                                                            {currentItem.examples.map((ex, exIdx) => {
                                                                const cleanJa = (ex.ja || '').replace(/<[^>]*>/g, '');
                                                                const cleanVi = (ex.vi || '').replace(/<[^>]*>/g, '');
                                                                return (
                                                                    <div key={exIdx} className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1 w-full max-w-full overflow-hidden">
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 font-japanese leading-relaxed break-words min-w-0 flex-1">
                                                                                <FuriganaText text={cleanJa} />
                                                                            </div>
                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    // Clean parenthesized furigana before TTS audio
                                                                                    const audioJa = cleanJa.replace(/[\(（\[【][^\)）\]】]+[\)）\]】]/g, '').trim();
                                                                                    speakExampleSentence(audioJa || cleanJa);
                                                                                }}
                                                                                className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-400 hover:text-sky-500 border border-slate-200 dark:border-slate-700 transition-colors shrink-0 cursor-pointer shadow-2xs active:translate-y-0.5"
                                                                                title="Nghe câu ví dụ"
                                                                            >
                                                                                <Volume2 className="w-3.5 h-3.5" />
                                                                            </button>
                                                                        </div>
                                                                        {cleanVi && (
                                                                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-words">
                                                                                {renderFormattedContent(cleanVi, `nb-ex-vi-${exIdx}`)}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Navigation Control Buttons Only: Prev & Next */}
                        <div className="flex items-center justify-between gap-4 max-w-md mx-auto pt-2">
                            <button
                                type="button"
                                onClick={handlePrev}
                                disabled={currentIndex === 0}
                                className="flex-1 py-3 px-5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-0.5 active:border-b-2 disabled:opacity-30 disabled:cursor-not-allowed select-none shadow-xs hover:border-slate-300 dark:hover:border-slate-600"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Thẻ trước</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleNext}
                                className="flex-1 py-3 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-b-4 border-sky-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:translate-y-0.5 active:border-b-2 select-none shadow-md"
                            >
                                <span>{currentIndex === items.length - 1 ? 'Hoàn thành' : 'Thẻ sau'}</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Rename Modal in Study Screen */}
            {showRenameModal && (
                <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                            Đổi tên sổ tay
                        </h3>
                        <input
                            type="text"
                            value={renameTitle}
                            onChange={(e) => setRenameTitle(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && renameTitle.trim()) {
                                    handleRenameNotebook();
                                }
                            }}
                            placeholder="Nhập tên mới..."
                            className="w-full text-sm font-bold px-4 py-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:border-sky-500 dark:text-white"
                            autoFocus
                        />
                        <div className="flex gap-2 justify-end pt-2">
                            <button
                                type="button"
                                onClick={() => setShowRenameModal(false)}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={handleRenameNotebook}
                                disabled={!renameTitle.trim()}
                                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-2 border-sky-700 text-white text-xs font-black transition-all cursor-pointer disabled:opacity-50"
                            >
                                Lưu tên mới
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GrammarNotebookStudyScreen;
