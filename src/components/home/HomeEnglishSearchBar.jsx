import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, X, Volume2, Plus, Check, BookOpen, Repeat2, Loader2, ArrowRight
} from 'lucide-react';
import { ROUTES } from '../../router';
import {
    loadEnglishThemedDecks,
    loadEnglishCorpusPack
} from '../../services/englishCorpusService';
import { loadEnglishGrammar60, loadEnglishGrammarManifest } from '../../services/englishGrammarSrsService';
import { speakEnglishWithAccent, getEnglishAccent } from '../../utils/audio';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { showToast } from '../../utils/toast';

let cachedSearchIndex = null;
let loadingPromise = null;

const loadEnglishSearchIndex = async () => {
    if (cachedSearchIndex) return cachedSearchIndex;
    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {
        const [themedData, grammarData, grammarManifest, tsl, nawl, bsl, ngsl] = await Promise.all([
            loadEnglishThemedDecks().catch(() => null),
            loadEnglishGrammar60().catch(() => null),
            loadEnglishGrammarManifest().catch(() => null),
            loadEnglishCorpusPack('tsl').catch(() => null),
            loadEnglishCorpusPack('nawl').catch(() => null),
            loadEnglishCorpusPack('bsl').catch(() => null),
            loadEnglishCorpusPack('ngsl').catch(() => null)
        ]);

        const wordMap = new Map();
        // Priority 1: Curated themed decks (richest metadata + EN/JA defs)
        for (const deck of themedData?.decks || []) {
            for (const w of deck.words || []) {
                const key = String(w.front || '').trim().toLowerCase();
                if (!key || wordMap.has(key)) continue;
                wordMap.set(key, {
                    front: w.front,
                    ipa: w.ipa || '',
                    pos: w.pos || '',
                    level: w.level || deck.level || 'TOEIC/IELTS',
                    back: w.back || '',
                    definitionEn: w.definitionEn || '',
                    meaningJa: w.meaningJa || '',
                    wordFamily: w.wordFamily || '',
                    synonym: w.synonym || '',
                    collocations: w.collocations || '',
                    example: w.example || '',
                    exampleMeaning: w.exampleMeaning || '',
                    nuance: w.nuance || '',
                    source: deck.badge || 'Chủ đề'
                });
            }
        }

        // Priority 2: 5,400+ unique CEFR A1-C2 open corpus words
        for (const pack of [tsl, nawl, bsl, ngsl]) {
            if (!pack?.words) continue;
            for (const w of pack.words) {
                const key = String(w.front || '').trim().toLowerCase();
                if (!key || wordMap.has(key)) continue;
                wordMap.set(key, {
                    front: w.front,
                    ipa: w.ipa || '',
                    ipaUk: w.ipaUk || '',
                    pos: w.pos || '',
                    cefr: w.cefr || '',
                    level: w.cefr || w.level || pack.badge || 'Corpus',
                    back: w.back || '',
                    definitionEn: w.definitionEn || '',
                    meaningJa: w.meaningJa || '',
                    wordFamily: w.wordFamily || '',
                    synonym: w.synonym || '',
                    collocations: w.collocations || '',
                    example: w.example || '',
                    exampleMeaning: w.exampleMeaning || '',
                    nuance: '',
                    source: pack.badge || pack.id?.toUpperCase() || 'Open Corpus'
                });
            }
        }

        const grammarList = [];
        for (const u of grammarManifest?.index || []) {
            grammarList.push({
                id: u.id,
                title: `Unit ${u.unit}: ${u.title}`,
                level: u.level || 'B1',
                summary: u.titleVi || u.summary || '',
                summaryEn: u.summary || '',
                summaryJa: '',
                moduleTitle: u.bookId === 'red' ? 'Bìa Đỏ' : u.bookId === 'blue' ? 'Bìa Xanh Dương' : 'Bìa Xanh Lá'
            });
        }
        for (const mod of grammarData?.modules || []) {
            for (const item of mod.items || []) {
                grammarList.push({
                    id: item.id,
                    title: item.title,
                    level: item.level || mod.level,
                    summary: item.summary || '',
                    summaryEn: item.summaryEn || '',
                    summaryJa: item.summaryJa || '',
                    moduleTitle: mod.title
                });
            }
        }

        cachedSearchIndex = {
            words: [...wordMap.values()],
            grammar: grammarList
        };
        return cachedSearchIndex;
    })();

    return loadingPromise;
};

const HomeEnglishSearchBar = ({ allCards = [], onSaveCard, awardXP }) => {
    const navigate = useNavigate();
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [indexData, setIndexData] = useState(() => cachedSearchIndex);
    const [isLoading, setIsLoading] = useState(false);
    const [savingKey, setSavingKey] = useState(null);
    const containerRef = useRef(null);

    const existingFrontSet = useMemo(() => (
        new Set((allCards || []).map(c => String(c.front || '').trim().toLowerCase()).filter(Boolean))
    ), [allCards]);

    const ensureIndex = async () => {
        if (indexData) return;
        setIsLoading(true);
        try {
            const loaded = await loadEnglishSearchIndex();
            setIndexData(loaded);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const { matchedWords, matchedGrammar } = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q || !indexData) return { matchedWords: [], matchedGrammar: [] };

        const exact = [];
        const starts = [];
        const contains = [];

        for (const w of indexData.words) {
            const f = w.front.toLowerCase();
            if (f === q) exact.push(w);
            else if (f.startsWith(q)) starts.push(w);
            else if (
                q.length >= 2 && (
                    f.includes(q)
                    || (w.back || '').toLowerCase().includes(q)
                    || (w.definitionEn || '').toLowerCase().includes(q)
                    || (w.meaningJa || '').toLowerCase().includes(q)
                )
            ) {
                contains.push(w);
            }
            if (exact.length + starts.length >= 12 && contains.length >= 8) break;
        }

        const words = [...exact, ...starts, ...contains].slice(0, 7);
        const grammar = indexData.grammar.filter(g =>
            g.title.toLowerCase().includes(q)
            || g.summary.toLowerCase().includes(q)
            || (g.summaryEn || '').toLowerCase().includes(q)
        ).slice(0, 3);

        return { matchedWords: words, matchedGrammar: grammar };
    }, [query, indexData]);

    const resolveMeaning = (w) => {
        if (isEnglishExplanation && w.definitionEn) return w.definitionEn;
        if (isJapaneseExplanation && w.meaningJa) return w.meaningJa;
        return w.back || w.definitionEn || '';
    };

    const handleSaveWord = async (w, e) => {
        e.stopPropagation();
        if (!onSaveCard) {
            showToast('Vui lòng đăng nhập để lưu từ vựng vào SRS!', 'warning');
            return;
        }
        const key = w.front.trim().toLowerCase();
        if (existingFrontSet.has(key)) {
            showToast(`"${w.front}" đã có sẵn trong Sổ tay SRS của bạn.`, 'info');
            return;
        }
        setSavingKey(key);
        try {
            const combinedNuance = [
                w.collocations ? `Collocations: ${w.collocations}` : '',
                w.nuance || ''
            ].filter(Boolean).join('\n');

            await onSaveCard({
                front: w.front,
                back: w.back,
                definitionEn: w.definitionEn || '',
                meaningJa: w.meaningJa || '',
                ipa: w.ipa || '',
                ipaUk: w.ipaUk || '',
                pos: w.pos || '',
                cefr: w.cefr || '',
                level: w.cefr || w.level || '',
                wordFamily: w.wordFamily || '',
                synonym: w.synonym || '',
                example: w.example || '',
                exampleMeaning: w.exampleMeaning || '',
                nuance: combinedNuance,
                targetLanguage: 'en',
                action: 'continue'
            });
            showToast(`Đã lưu "${w.front}" vào Sổ tay SRS!`, 'success');
            if (awardXP) awardXP(5, 'Tra từ điển Tiếng Anh');
        } catch (_) {
            showToast('Không thể lưu từ vựng lúc này.', 'error');
        } finally {
            setSavingKey(null);
        }
    };

    const hasResults = matchedWords.length > 0 || matchedGrammar.length > 0;

    return (
        <div ref={containerRef} className="relative z-30">
            <div className="flex items-center gap-2.5 bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-800 focus-within:border-emerald-400 dark:focus-within:border-emerald-500 px-3.5 py-2.5 shadow-xs transition-all">
                <Search className="w-4 h-4 text-emerald-500 shrink-0" />
                <input
                    type="text"
                    value={query}
                    onFocus={() => {
                        setIsOpen(true);
                        ensureIndex();
                    }}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setIsOpen(true);
                        ensureIndex();
                    }}
                    placeholder="Tra nhanh 5.400+ từ CEFR A1–C2 & 365 Unit Ngữ pháp (vd: negotiate, inversion)..."
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-bold text-slate-800 dark:text-white placeholder:text-slate-400 outline-none"
                />
                {isLoading && <Loader2 className="w-4 h-4 animate-spin text-emerald-500 shrink-0" />}
                {query && (
                    <button
                        type="button"
                        onClick={() => { setQuery(''); setIsOpen(false); }}
                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {isOpen && query.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden max-h-[68vh] overflow-y-auto p-3 space-y-3 animate-fade-in">
                    {isLoading && !indexData ? (
                        <div className="py-8 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                            <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
                            Đang nạp từ điển TOEIC/IELTS & Ngữ pháp...
                        </div>
                    ) : !hasResults ? (
                        <div className="py-6 text-center space-y-2">
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                Không tìm thấy &ldquo;{query}&rdquo; trong kho 5.400+ từ & 365 Unit Ngữ pháp.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate(ROUTES.VOCAB_ADD)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" /> Tạo thẻ mới bằng AI
                            </button>
                        </div>
                    ) : (
                        <>
                            {matchedWords.length > 0 && (
                                <div className="space-y-1.5">
                                    <div className="px-2 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                        <span className="inline-flex items-center gap-1">
                                            <BookOpen className="w-3.5 h-3.5" /> Từ vựng Tiếng Anh ({matchedWords.length})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => navigate(ROUTES.ENGLISH_VOCAB)}
                                            className="hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                        >
                                            Mở Kho Từ <ArrowRight className="w-3 h-3" />
                                        </button>
                                    </div>
                                    {matchedWords.map(w => {
                                        const key = w.front.trim().toLowerCase();
                                        const alreadySaved = existingFrontSet.has(key);
                                        return (
                                            <div
                                                key={key}
                                                className="p-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2.5"
                                            >
                                                <div className="min-w-0 flex-1 space-y-0.5">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => speakEnglishWithAccent(w.front, getEnglishAccent())}
                                                            className="w-6 h-6 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                                            title="Phát âm"
                                                        >
                                                            <Volume2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <span className="text-sm font-black text-slate-900 dark:text-white">
                                                            {w.front}
                                                        </span>
                                                        {w.cefr && (
                                                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                                                                {w.cefr}
                                                            </span>
                                                        )}
                                                        {w.ipa && (
                                                            <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                                                                {w.ipa}
                                                            </span>
                                                        )}
                                                        {w.pos && (
                                                            <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                                                {w.pos}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                                                        {resolveMeaning(w)}
                                                    </p>
                                                    {w.example && (
                                                        <p className="text-[11px] text-slate-400 italic truncate">
                                                            &ldquo;{w.example}&rdquo;
                                                        </p>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={alreadySaved || savingKey === key}
                                                    onClick={(e) => handleSaveWord(w, e)}
                                                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer transition-all ${
                                                        alreadySaved
                                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                                            : 'bg-emerald-500 hover:bg-emerald-400 border-b-2 border-emerald-700 text-white'
                                                    }`}
                                                >
                                                    {savingKey === key ? (
                                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    ) : alreadySaved ? (
                                                        <><Check className="w-3 h-3" /> Đã lưu</>
                                                    ) : (
                                                        <><Plus className="w-3 h-3" /> SRS</>
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {matchedGrammar.length > 0 && (
                                <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                                    <div className="px-2 text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                                        <Repeat2 className="w-3.5 h-3.5" /> Ngữ pháp Tiếng Anh ({matchedGrammar.length})
                                    </div>
                                    {matchedGrammar.map(g => (
                                        <button
                                            key={g.id}
                                            type="button"
                                            onClick={() => {
                                                setIsOpen(false);
                                                navigate(`${ROUTES.ENGLISH_GRAMMAR}?topic=${encodeURIComponent(g.id)}`);
                                            }}
                                            className="w-full p-2.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100/80 dark:hover:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800/70 text-left flex items-center justify-between gap-2 cursor-pointer"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="px-1.5 py-0.5 rounded-md bg-sky-500 text-white text-[10px] font-black">
                                                        {g.level}
                                                    </span>
                                                    <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                                                        {g.title}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                                                    {isEnglishExplanation && g.summaryEn ? g.summaryEn : isJapaneseExplanation && g.summaryJa ? g.summaryJa : g.summary}
                                                </p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-sky-500 shrink-0" />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default HomeEnglishSearchBar;
