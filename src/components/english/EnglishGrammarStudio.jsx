import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAuth } from 'firebase/auth';
import { BookOpen, Play, Loader2, Sparkles } from 'lucide-react';
import {
    loadEnglishGrammarManifest,
    loadEnglishGrammarBook,
    loadEnglishGrammarAppendix,
    loadEnglishGrammar60,
    resolveEnglishGrammarPointsByIds,
    readLocalEnglishGrammarSrs,
    syncEnglishGrammarSrsFromCloud,
    saveGrammarPointToSrs,
    saveManyGrammarPointsToSrs,
    removeGrammarPointFromSrs,
    getDueEnglishGrammarIds
} from '../../services/englishGrammarSrsService';
import { showToast } from '../../utils/toast';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    markEnglishGrammarDone
} from '../../services/englishProgressService';
import EnglishGrammarBooksLobby from './EnglishGrammarBooksLobby';
import EnglishGrammarBookBrowser from './EnglishGrammarBookBrowser';
import EnglishGrammarUnitDetail from './EnglishGrammarUnitDetail';
import EnglishGrammarAppendixView from './EnglishGrammarAppendixView';
import EnglishGrammarQuick120View from './EnglishGrammarQuick120View';
import EnglishGrammarSrsReview from './EnglishGrammarSrsReview';

const AUTO_SRS_STORAGE_KEY = 'quizki_en_grammar_auto_srs';

const EnglishGrammarStudio = ({ userId: propUserId, allCards = [], onSaveNewCard, awardXP }) => {
    const userId = propUserId || getAuth().currentUser?.uid || null;
    const [searchParams, setSearchParams] = useSearchParams();

    // Navigation modes: 'lobby' | 'book' | 'appendix' | 'quick120' | 'srs'
    const [viewMode, setViewMode] = useState('lobby');
    const [manifest, setManifest] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Book view state
    const [activeBook, setActiveBook] = useState(null);
    const [activeSectionId, setActiveSectionId] = useState('all');
    const [bookSearch, setBookSearch] = useState('');
    const [selectedUnitId, setSelectedUnitId] = useState(null);

    // Quick 120 CEFR track state
    const [quickModules, setQuickModules] = useState([]);
    const [activeQuickModId, setActiveQuickModId] = useState('all');
    const [quickSearch, setQuickSearch] = useState('');

    // Appendix state
    const [appendixData, setAppendixData] = useState(null);

    // SRS & Progress state
    const [srsMap, setSrsMap] = useState(() => readLocalEnglishGrammarSrs(userId));
    const [duePointsResolved, setDuePointsResolved] = useState([]);
    const [isLoadingSrs, setIsLoadingSrs] = useState(false);
    const [autoSrs, setAutoSrs] = useState(() => {
        try { return localStorage.getItem(AUTO_SRS_STORAGE_KEY) !== 'false'; } catch { return true; }
    });
    const [completedTopics, setCompletedTopics] = useState(
        () => new Set(readLocalEnglishProgress(userId).grammarDoneIds || [])
    );

    const handleToggleAutoSrs = () => {
        setAutoSrs(prev => {
            const next = !prev;
            try { localStorage.setItem(AUTO_SRS_STORAGE_KEY, String(next)); } catch (_) {}
            showToast(
                next ? 'Đã bật: Tự động đưa bài học xong vào lịch ôn Anki SRS!' : 'Đã tắt tự động đưa vào SRS (bạn vẫn có thể lưu thủ công).',
                'info'
            );
            return next;
        });
    };

    const openBookById = async (bookId, targetUnitId = null) => {
        setIsLoading(true);
        try {
            const book = await loadEnglishGrammarBook(bookId);
            setActiveBook(book);
            setActiveSectionId('all');
            setBookSearch('');
            setSelectedUnitId(targetUnitId);
            setViewMode('book');
        } catch (err) {
            showToast('Không thể tải dữ liệu sách ngữ pháp: ' + err.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const openQuickTrack = async (targetTopicId = null) => {
        setIsLoading(true);
        try {
            const db = await loadEnglishGrammar60();
            setQuickModules(db?.modules || []);
            setActiveQuickModId('all');
            setQuickSearch('');
            setSelectedUnitId(targetTopicId);
            setViewMode('quick120');
        } catch (err) {
            showToast('Không thể tải lộ trình 120 chuyên đề: ' + err.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const openAppendix = async () => {
        setIsLoading(true);
        try {
            const data = await loadEnglishGrammarAppendix();
            setAppendixData(data);
            setSelectedUnitId(null);
            setViewMode('appendix');
        } catch (err) {
            showToast('Không thể tải Bản Mở Rộng: ' + err.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Initial manifest load + URL deep-link support (?topic=red_u001 or ?topic=en_g01)
    useEffect(() => {
        let mounted = true;
        loadEnglishGrammarManifest()
            .then(m => { if (mounted) setManifest(m); })
            .catch(() => {})
            .finally(() => { if (mounted) setIsLoading(false); });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        const qTopic = searchParams.get('topic');
        if (!qTopic) return;
        setSearchParams({}, { replace: true });
        if (qTopic.startsWith('red_')) openBookById('red', qTopic);
        else if (qTopic.startsWith('blue_')) openBookById('blue', qTopic);
        else if (qTopic.startsWith('green_')) openBookById('green', qTopic);
        else openQuickTrack(qTopic);
    }, [searchParams, setSearchParams]);

    useEffect(() => {
        if (!userId) return;
        syncEnglishGrammarSrsFromCloud(userId).then(setSrsMap).catch(() => {});
        syncEnglishProgressFromCloud(userId)
            .then(p => setCompletedTopics(new Set(p.grammarDoneIds || [])))
            .catch(() => {});
    }, [userId]);

    const dueIds = useMemo(() => getDueEnglishGrammarIds(srsMap), [srsMap]);
    const savedCount = Object.keys(srsMap || {}).length;

    const handleLaunchSrs = async () => {
        if (dueIds.length === 0) return;
        setIsLoadingSrs(true);
        try {
            const resolved = await resolveEnglishGrammarPointsByIds(dueIds);
            setDuePointsResolved(resolved);
            setViewMode('srs');
        } catch {
            showToast('Không thể nạp phiên ôn SRS lúc này.', 'error');
        } finally {
            setIsLoadingSrs(false);
        }
    };

    const handleToggleSrs = async (unit, e) => {
        e?.stopPropagation?.();
        if (!unit?.id) return;
        if (srsMap[unit.id]) {
            const next = await removeGrammarPointFromSrs(userId, unit.id);
            setSrsMap(next);
            window.dispatchEvent(new CustomEvent('srs-updated'));
            showToast(`Đã bỏ "${unit.title}" khỏi hàng đợi ôn SRS.`, 'info');
        } else {
            const next = await saveGrammarPointToSrs(userId, unit.id);
            setSrsMap(next);
            window.dispatchEvent(new CustomEvent('srs-updated'));
            showToast(`Đã lưu "${unit.title}" vào Ôn tập Ngữ pháp SRS!`, 'success');
        }
    };

    const handleSaveManyToSrs = async (ids, label) => {
        const { nextMap, added } = await saveManyGrammarPointsToSrs(userId, ids);
        setSrsMap(nextMap);
        window.dispatchEvent(new CustomEvent('srs-updated'));
        showToast(
            added > 0 ? `Đã thêm ${added} bài của "${label}" vào hàng đợi Anki SRS!` : `Tất cả bài trong "${label}" đã có sẵn trong SRS.`,
            added > 0 ? 'success' : 'info'
        );
    };

    const handleMarkCompleted = async (id) => {
        if (!id || completedTopics.has(id)) return;
        setCompletedTopics(prev => new Set(prev).add(id));
        markEnglishGrammarDone(userId, id);
        awardXP?.(10);
        if (autoSrs && !srsMap[id] && !String(id).startsWith('supp_')) {
            try {
                const next = await saveGrammarPointToSrs(userId, id);
                setSrsMap(next);
                window.dispatchEvent(new CustomEvent('srs-updated'));
                showToast('Hoàn thành bài học & đã tự động đưa vào lịch ôn SRS!', 'success');
            } catch (_) {}
        }
    };

    // Flatten current Book units for smooth list + Prev/Next navigation
    const flatBookUnits = useMemo(
        () => (activeBook?.sections || []).flatMap(s => (s.units || []).map(u => ({ ...u, _sectionTitle: s.title }))),
        [activeBook]
    );
    const filteredBookUnits = useMemo(() => {
        const q = bookSearch.trim().toLowerCase();
        return flatBookUnits.filter(u => {
            if (activeSectionId !== 'all' && u.sectionId !== activeSectionId) return false;
            if (!q) return true;
            return (u.title || '').toLowerCase().includes(q)
                || (u.titleVi || '').toLowerCase().includes(q)
                || (u.summary || '').toLowerCase().includes(q)
                || `unit ${u.unit}`.includes(q);
        });
    }, [flatBookUnits, activeSectionId, bookSearch]);

    const flatQuickUnits = useMemo(
        () => quickModules.flatMap(m => (m.items || []).map(it => ({ ...it, _moduleId: m.id, _color: m.color || 'teal' }))),
        [quickModules]
    );
    const filteredQuickUnits = useMemo(() => {
        const q = quickSearch.trim().toLowerCase();
        return flatQuickUnits.filter(u => {
            if (activeQuickModId !== 'all' && u._moduleId !== activeQuickModId) return false;
            if (!q) return true;
            return (u.title || '').toLowerCase().includes(q)
                || (u.summary || '').toLowerCase().includes(q)
                || (u.level || '').toLowerCase().includes(q);
        });
    }, [flatQuickUnits, activeQuickModId, quickSearch]);

    // 1. SRS REVIEW VIEW
    if (viewMode === 'srs') {
        return (
            <EnglishGrammarSrsReview
                userId={userId}
                duePoints={duePointsResolved}
                srsMap={srsMap}
                onSrsMapUpdate={setSrsMap}
                onExit={() => setViewMode('lobby')}
                awardXP={awardXP}
            />
        );
    }

    // 2. UNIT DETAIL VIEW (for either 3-Book Units OR Quick 120 Track)
    if (selectedUnitId && (viewMode === 'book' || viewMode === 'quick120')) {
        const list = viewMode === 'book' ? flatBookUnits : flatQuickUnits;
        const idx = list.findIndex(u => u.id === selectedUnitId);
        const currentUnit = idx >= 0 ? list[idx] : null;
        if (currentUnit) {
            return (
                <EnglishGrammarUnitDetail
                    unit={currentUnit}
                    backLabel={viewMode === 'book' ? `${activeBook?.code || 'Sách'} (${flatBookUnits.length} Unit)` : `120 Chuyên đề CEFR`}
                    isInSrs={Boolean(srsMap[currentUnit.id])}
                    isCompleted={completedTopics.has(currentUnit.id)}
                    hasPrev={idx > 0}
                    hasNext={idx >= 0 && idx < list.length - 1}
                    allCards={allCards}
                    onSaveNewCard={onSaveNewCard}
                    onBack={() => setSelectedUnitId(null)}
                    onPrev={() => idx > 0 && setSelectedUnitId(list[idx - 1].id)}
                    onNext={() => idx < list.length - 1 && setSelectedUnitId(list[idx + 1].id)}
                    onToggleSrs={handleToggleSrs}
                    onMarkCompleted={handleMarkCompleted}
                    awardXP={awardXP}
                />
            );
        }
    }

    // 3. APPENDIX & SUPPLEMENTARY VIEW
    if (viewMode === 'appendix') {
        return (
            <EnglishGrammarAppendixView
                appendixData={appendixData}
                allCards={allCards}
                onSaveNewCard={onSaveNewCard}
                completedTopics={completedTopics}
                onMarkCompleted={handleMarkCompleted}
                awardXP={awardXP}
                onBack={() => setViewMode('lobby')}
            />
        );
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Persistent Top SRS Strip */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs">
                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-emerald-500 shrink-0" />
                        Hệ Thống Ngữ Pháp Tiếng Anh Chuẩn ({manifest?.totalUnits || 365} Unit • A1 → C2)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        3 Tập (Đỏ – Xanh Dương – Xanh Lá) + Bản Mở Rộng • Đã học: <strong>{completedTopics.size}</strong> • Đã lưu SRS: <strong>{savedCount}</strong> • Cần ôn ngay: <strong className="text-rose-500">{dueIds.length}</strong>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={handleToggleAutoSrs}
                        title="Tự động lưu Unit vào lịch ôn SRS khi làm xong bài tập"
                        className={`px-3 py-2 rounded-2xl border-2 text-[11px] sm:text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                            autoSrs
                                ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-300 dark:border-teal-800 text-teal-700 dark:text-teal-300'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Tự động SRS: {autoSrs ? 'Bật' : 'Tắt'}
                    </button>

                    <button
                        type="button"
                        disabled={dueIds.length === 0 || isLoadingSrs}
                        onClick={handleLaunchSrs}
                        className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                        {isLoadingSrs
                            ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang mở SRS...</>
                            : <><Play className="w-4 h-4 fill-current" /> Ôn tập Ngữ pháp SRS ({dueIds.length})</>}
                    </button>
                </div>
            </div>

            {isLoading && (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                    <p className="text-sm font-bold">Đang nạp giáo trình Ngữ pháp Tiếng Anh...</p>
                </div>
            )}

            {/* LOBBY VIEW: 3 BOOKS + APPENDIX + QUICK 120 */}
            {!isLoading && viewMode === 'lobby' && (
                <EnglishGrammarBooksLobby
                    manifest={manifest}
                    completedTopics={completedTopics}
                    srsMap={srsMap}
                    onOpenBook={(bookId) => openBookById(bookId)}
                    onOpenAppendix={openAppendix}
                    onOpenQuickTrack={() => openQuickTrack()}
                    onJumpToUnit={(bookId, unitId) => openBookById(bookId, unitId)}
                />
            )}

            {/* BOOK CHAPTER & UNIT BROWSER */}
            {!isLoading && viewMode === 'book' && activeBook && (
                <EnglishGrammarBookBrowser
                    activeBook={activeBook}
                    flatBookUnits={flatBookUnits}
                    filteredBookUnits={filteredBookUnits}
                    activeSectionId={activeSectionId}
                    setActiveSectionId={setActiveSectionId}
                    bookSearch={bookSearch}
                    setBookSearch={setBookSearch}
                    completedTopics={completedTopics}
                    srsMap={srsMap}
                    onBackToLobby={() => { setViewMode('lobby'); setActiveBook(null); }}
                    onSelectUnit={setSelectedUnitId}
                    onToggleSrs={handleToggleSrs}
                    onSaveManyToSrs={handleSaveManyToSrs}
                />
            )}

            {/* QUICK 120 CEFR TRACK VIEW */}
            {!isLoading && viewMode === 'quick120' && (
                <EnglishGrammarQuick120View
                    quickModules={quickModules}
                    flatQuickUnits={flatQuickUnits}
                    filteredQuickUnits={filteredQuickUnits}
                    activeQuickModId={activeQuickModId}
                    setActiveQuickModId={setActiveQuickModId}
                    quickSearch={quickSearch}
                    setQuickSearch={setQuickSearch}
                    completedTopics={completedTopics}
                    srsMap={srsMap}
                    onBack={() => setViewMode('lobby')}
                    onSelectTopic={setSelectedUnitId}
                    onToggleSrs={handleToggleSrs}
                    onSaveModuleToSrs={handleSaveManyToSrs}
                />
            )}
        </div>
    );
};

export default EnglishGrammarStudio;
