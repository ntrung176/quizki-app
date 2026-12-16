import React, { useState, useMemo, useEffect } from 'react';
import {
    Plus, Check, Layers, Sparkles,
    ChevronLeft, Loader2, Search, Database, ChevronRight
} from 'lucide-react';
import { ENGLISH_VOCAB_DECKS } from '../../data/english/englishVocabDecks';
import {
    loadEnglishCorpusManifest,
    loadEnglishCorpusPack,
    loadEnglishThemedDecks
} from '../../services/englishCorpusService';
import { ENGLISH_ACCENTS, getEnglishAccent, setEnglishAccent, speakEnglishWithAccent } from '../../utils/audio';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { showToast } from '../../utils/toast';
import EnglishVocabDetailView from './EnglishVocabDetailView';

const ACCENT_STYLES = {
    emerald: {
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        border: 'hover:border-emerald-400 dark:hover:border-emerald-500',
        btn: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
    },
    sky: {
        badge: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        border: 'hover:border-sky-400 dark:hover:border-sky-500',
        btn: 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
    },
    teal: {
        badge: 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        border: 'hover:border-teal-400 dark:hover:border-teal-500',
        btn: 'bg-teal-500 hover:bg-teal-400 border-teal-700 text-white'
    },
    amber: {
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        border: 'hover:border-amber-400 dark:hover:border-amber-500',
        btn: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-white'
    }
};

const UNIT_SIZE = 25;

const EnglishVocabDeckBrowser = ({
    allCards = [],
    onAddFolder,
    onSaveNewCard,
    awardXP
}) => {
    const { explanationLanguage, isEnglishExplanation, setExplanationLanguage } = useExplanationLanguage();
    const [trackFilter, setTrackFilter] = useState('all'); // 'all' | 'toeic' | 'ielts'
    const [selectedDeckId, setSelectedDeckId] = useState(null);
    const [selectedCorpusPackId, setSelectedCorpusPackId] = useState(null);
    const [themedDecks, setThemedDecks] = useState(ENGLISH_VOCAB_DECKS);
    const [corpusManifest, setCorpusManifest] = useState(null);
    const [loadedPack, setLoadedPack] = useState(null);
    const [isLoadingPack, setIsLoadingPack] = useState(false);
    const [unitPage, setUnitPage] = useState(0);
    const [catalogSearch, setCatalogSearch] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [accent, setAccentState] = useState(() => getEnglishAccent());
    const [speakingWord, setSpeakingWord] = useState(null);
    const [importingKey, setImportingKey] = useState(null);
    const [importedKeys, setImportedKeys] = useState(() => new Set());

    useEffect(() => {
        let active = true;
        loadEnglishThemedDecks()
            .then(data => {
                if (active && Array.isArray(data?.decks) && data.decks.length > 0) {
                    setThemedDecks(data.decks);
                }
            })
            .catch(() => {});
        loadEnglishCorpusManifest()
            .then(data => { if (active) setCorpusManifest(data); })
            .catch(() => {});
        return () => { active = false; };
    }, []);

    const handleOpenCorpusPack = async (packId) => {
        setSelectedCorpusPackId(packId);
        setSelectedDeckId(null);
        setUnitPage(0);
        setSearchQuery('');
        setIsLoadingPack(true);
        try {
            const pack = await loadEnglishCorpusPack(packId);
            setLoadedPack(pack);
        } catch (err) {
            showToast('Không thể tải gói từ vựng mở: ' + err.message, 'error');
            setSelectedCorpusPackId(null);
        } finally {
            setIsLoadingPack(false);
        }
    };

    const existingFrontSet = useMemo(() => {
        return new Set(
            (allCards || [])
                .map(c => String(c.front || '').trim().toLowerCase())
                .filter(Boolean)
        );
    }, [allCards]);

    const filteredCuratedDecks = useMemo(() => {
        const q = catalogSearch.trim().toLowerCase();
        return themedDecks.filter(d => {
            if (trackFilter !== 'all' && d.track !== trackFilter) return false;
            if (!q) return true;
            return (d.title || '').toLowerCase().includes(q)
                || (d.subtitle || '').toLowerCase().includes(q)
                || (d.badge || '').toLowerCase().includes(q);
        });
    }, [themedDecks, trackFilter, catalogSearch]);

    const totalThemedWords = useMemo(
        () => themedDecks.reduce((sum, d) => sum + (d.words?.length || 0), 0),
        [themedDecks]
    );

    const filteredCorpusPacks = useMemo(
        () => (corpusManifest?.packs || []).filter(p => trackFilter === 'all' || p.track === trackFilter),
        [corpusManifest, trackFilter]
    );

    const selectedCuratedDeck = useMemo(
        () => themedDecks.find(d => d.id === selectedDeckId) || null,
        [themedDecks, selectedDeckId]
    );

    const activeSource = selectedCuratedDeck || loadedPack;
    const isCorpusView = Boolean(selectedCorpusPackId && loadedPack);

    const { visibleWords, totalUnits, unitWords } = useMemo(() => {
        if (!activeSource) return { visibleWords: [], totalUnits: 0, unitWords: [] };
        const q = searchQuery.trim().toLowerCase();
        const allWords = activeSource.words || [];

        if (q) {
            const matched = allWords.filter(w =>
                w.front.toLowerCase().includes(q)
                || w.back.toLowerCase().includes(q)
                || (w.wordFamily || '').toLowerCase().includes(q)
                || (w.synonym || '').toLowerCase().includes(q)
            );
            return {
                visibleWords: matched.slice(0, 60),
                totalUnits: Math.ceil(allWords.length / UNIT_SIZE),
                unitWords: matched.slice(0, 25)
            };
        }

        if (!isCorpusView) {
            return { visibleWords: allWords, totalUnits: 1, unitWords: allWords };
        }

        const units = Math.max(1, Math.ceil(allWords.length / UNIT_SIZE));
        const safePage = Math.min(unitPage, units - 1);
        const slice = allWords.slice(safePage * UNIT_SIZE, (safePage + 1) * UNIT_SIZE);
        return { visibleWords: slice, totalUnits: units, unitWords: slice };
    }, [activeSource, searchQuery, isCorpusView, unitPage]);

    const handleChangeAccent = (nextAccent) => {
        setEnglishAccent(nextAccent);
        setAccentState(nextAccent);
    };

    const handleSpeak = async (text, key) => {
        setSpeakingWord(key);
        try {
            await speakEnglishWithAccent(text, accent, 1.0);
        } finally {
            setSpeakingWord(null);
        }
    };

    const handleImportWordsToSrs = async (wordsToImport, folderTitle, folderDesc, key) => {
        if (!onSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu bộ từ vựng vào Sổ tay SRS!', 'warning');
            return;
        }
        const newWords = wordsToImport.filter(w => !existingFrontSet.has(w.front.trim().toLowerCase()));
        if (newWords.length === 0) {
            showToast(`Toàn bộ ${wordsToImport.length} từ trong bài này đã có sẵn trong Sổ tay của bạn!`, 'info');
            setImportedKeys(prev => new Set(prev).add(key));
            return;
        }

        setImportingKey(key);
        try {
            let folderId = null;
            if (onAddFolder) {
                folderId = await onAddFolder(folderTitle, folderDesc || '');
            }
            let savedCount = 0;
            for (const w of newWords) {
                const combinedNuance = [
                    w.collocations ? `Collocations: ${w.collocations}` : '',
                    w.nuance || ''
                ].filter(Boolean).join('\n');

                const ok = await onSaveNewCard({
                    front: w.front,
                    back: w.back,
                    ipa: w.ipa,
                    pos: w.pos,
                    level: w.level,
                    wordFamily: w.wordFamily || '',
                    synonym: w.synonym || '',
                    example: w.example || '',
                    exampleMeaning: w.exampleMeaning || '',
                    nuance: combinedNuance,
                    targetLanguage: 'en',
                    folderId,
                    action: 'continue'
                });
                if (ok !== false) savedCount++;
            }
            setImportedKeys(prev => new Set(prev).add(key));
            const skipped = wordsToImport.length - newWords.length;
            showToast(
                skipped > 0
                    ? `Đã lưu ${savedCount} từ mới vào Sổ tay SRS (bỏ qua ${skipped} từ trùng)!`
                    : `Đã lưu thành công ${savedCount} từ vào Sổ tay SRS!`,
                'success'
            );
            if (awardXP && savedCount > 0) awardXP(Math.min(20, savedCount * 2));
        } catch (err) {
            console.error('Import English vocab error:', err);
            showToast('Có lỗi khi lưu từ vựng. Vui lòng thử lại.', 'error');
        } finally {
            setImportingKey(null);
        }
    };

    const handleSaveSingleWord = async (word) => {
        if (!onSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu từ vựng!', 'warning');
            return;
        }
        if (existingFrontSet.has(word.front.trim().toLowerCase())) {
            showToast(`"${word.front}" đã có sẵn trong Sổ tay SRS của bạn.`, 'info');
            return;
        }
        try {
            await onSaveNewCard({
                front: word.front,
                back: word.back,
                ipa: word.ipa,
                pos: word.pos,
                level: word.level,
                wordFamily: word.wordFamily || '',
                synonym: word.synonym || '',
                example: word.example || '',
                exampleMeaning: word.exampleMeaning || '',
                nuance: [word.collocations ? `Collocations: ${word.collocations}` : '', word.nuance || ''].filter(Boolean).join('\n'),
                targetLanguage: 'en',
                action: 'continue'
            });
            showToast(`Đã lưu "${word.front}" vào Sổ tay SRS!`, 'success');
        } catch (_) {
            showToast('Không thể lưu từ vựng.', 'error');
        }
    };

    // Compact Accent + Explanation Language Bar Helper (Fixes item.id bug)
    const renderAccentBar = () => (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-800/70 rounded-2xl px-3 py-2 border border-slate-200/80 dark:border-slate-700/80">
            <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mr-1">
                    Giọng:
                </span>
                {[...ENGLISH_ACCENTS, { id: 'random', short: '4 giọng', flag: '🎲' }].map(item => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => handleChangeAccent(item.id)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                            accent === item.id
                                ? 'bg-sky-500 text-white border-b-2 border-sky-700 shadow-xs'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-sky-300'
                        }`}
                    >
                        {item.flag} {item.short}
                    </button>
                ))}
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                {[
                    { id: 'vi', label: '🇻🇳 EN→VI' },
                    { id: 'en', label: '🇬🇧 EN→EN' }
                ].map(opt => (
                    <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExplanationLanguage(opt.id)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                            explanationLanguage === opt.id
                                ? (opt.id === 'en' ? 'bg-sky-500 text-white' : 'bg-emerald-500 text-white')
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>
        </div>
    );

    // DETAIL VIEW (Curated Deck OR Lazy-Loaded Open Corpus Pack)
    if (selectedDeckId || selectedCorpusPackId) {
        if (isLoadingPack || !activeSource) {
            return (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                    <p className="text-sm font-bold">Đang nạp kho từ vựng chuẩn mở...</p>
                </div>
            );
        }

        return (
            <EnglishVocabDetailView
                activeSource={activeSource}
                style={ACCENT_STYLES[activeSource.accent || activeSource.accentColor] || ACCENT_STYLES.emerald}
                isCorpusView={isCorpusView}
                unitPage={unitPage}
                setUnitPage={setUnitPage}
                totalUnits={totalUnits}
                unitSize={UNIT_SIZE}
                unitWords={unitWords}
                visibleWords={visibleWords}
                existingFrontSet={existingFrontSet}
                importingKey={importingKey}
                importedKeys={importedKeys}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                speakingWord={speakingWord}
                renderAccentBar={renderAccentBar}
                onBack={() => {
                    setSelectedDeckId(null);
                    setSelectedCorpusPackId(null);
                    setLoadedPack(null);
                    setSearchQuery('');
                }}
                onImportWords={handleImportWordsToSrs}
                onSpeak={handleSpeak}
                onSaveSingleWord={handleSaveSingleWord}
            />
        );
    }

    // DECK CATALOG VIEW (Streamlined & Scannable)
    return (
        <div className="space-y-4 animate-fade-in">
            {/* Compact Filter + Search + Accent Toolbar */}
            <div className="bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3 space-y-2.5 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
                        {[
                            { id: 'all', label: 'Tất cả' },
                            { id: 'toeic', label: 'TOEIC' },
                            { id: 'ielts', label: 'IELTS' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setTrackFilter(tab.id)}
                                className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                    trackFilter === tab.id
                                        ? 'bg-emerald-500 text-white shadow-xs'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <div className="relative flex-1 sm:max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={catalogSearch}
                            onChange={(e) => setCatalogSearch(e.target.value)}
                            placeholder="Tìm chủ đề (Hợp đồng, Phrasal Verbs, AI...)"
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-400"
                        />
                    </div>
                </div>

                {renderAccentBar()}
            </div>

            {/* SECTION 1: Curated Themed TOEIC & IELTS Decks */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                            {themedDecks.length} Bộ Chủ Đề Trọng Tâm ({totalThemedWords} từ)
                        </h3>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">
                        {isEnglishExplanation ? 'EN→EN Focus' : 'IPA • Word Family • Ví dụ'}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredCuratedDecks.map(deck => {
                        const style = ACCENT_STYLES[deck.accent || deck.accentColor] || ACCENT_STYLES.emerald;
                        const savedCount = (deck.words || []).filter(w => existingFrontSet.has(w.front.trim().toLowerCase())).length;
                        return (
                            <div
                                key={deck.id}
                                onClick={() => {
                                    setSelectedDeckId(deck.id);
                                    setSelectedCorpusPackId(null);
                                }}
                                className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.border} p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                                            {deck.badge}
                                        </span>
                                        <span className="text-xs font-extrabold text-slate-400 flex items-center gap-1">
                                            <Layers className="w-3.5 h-3.5" /> {(deck.words || []).length} từ
                                        </span>
                                    </div>
                                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                        {deck.title}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {deck.subtitle}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <span className="text-[11px] font-bold text-slate-400">
                                        {savedCount > 0 ? `Đã lưu ${savedCount}/${(deck.words || []).length} từ` : 'IPA + Word Family + Paraphrase + Ví dụ'}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={importingKey === deck.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleImportWordsToSrs(
                                                deck.words || [],
                                                `${deck.badge.split('•')[0].trim()} — ${deck.title}`,
                                                deck.subtitle,
                                                deck.id
                                            );
                                        }}
                                        className={`px-3 py-1.5 rounded-xl border-b-3 active:translate-y-0.5 active:border-b-0 text-xs font-black inline-flex items-center gap-1 cursor-pointer ${style.btn}`}
                                    >
                                        {importingKey === deck.id ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : savedCount === (deck.words || []).length && savedCount > 0 ? (
                                            <><Check className="w-3.5 h-3.5" /> Đã lưu</>
                                        ) : (
                                            <><Plus className="w-3.5 h-3.5" /> Lưu SRS</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* SECTION 2: Full 6,532-Word Open Corpus Library (Deep Expansion) */}
            {filteredCorpusPacks.length > 0 && (
                <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-500" />
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                            Kho Từ Mở Rộng ({corpusManifest.totalWords.toLocaleString()} từ NGSL / TSL / BSL / NAWL)
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {filteredCorpusPacks.map(pack => {
                            const style = ACCENT_STYLES[pack.accent] || ACCENT_STYLES.emerald;
                            const units = Math.ceil(pack.total / (pack.unitSize || UNIT_SIZE));
                            return (
                                <div
                                    key={pack.id}
                                    onClick={() => handleOpenCorpusPack(pack.id)}
                                    className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.border} p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                                                {pack.badge}
                                            </span>
                                            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                                                {pack.total.toLocaleString()} từ • {units} Unit
                                            </span>
                                        </div>
                                        <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                            {pack.title}
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                            {pack.subtitle}
                                        </p>
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                                        <span className="text-[11px] font-bold text-slate-400 truncate max-w-[65%]">
                                            IPA US/UK + Nghĩa đã làm sạch + Word Family
                                        </span>
                                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                            Mở lộ trình <ChevronRight className="w-3.5 h-3.5" />
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default EnglishVocabDeckBrowser;
