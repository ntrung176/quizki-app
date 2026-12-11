import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    Search, X, Sparkles, BookOpen, Layers, FileText, ChevronRight,
    Loader2, PenTool
} from 'lucide-react';
import {
    searchDictionary,
    syncDictionary,
    isDictionaryUpToDate,
    isDictionarySyncing,
    onSyncProgress
} from '../../services/dictionaryService';
import { deconjugate } from '../../utils/japaneseDeconjugator';
import { romajiToHiragana } from '../../utils/romajiConverter';
import { JOTOBA_KANJI_DATA } from '../../data/jotobaKanjiData';
import {
    getSharedGrammarPointsList,
    subscribeGrammarSrs,
    getCachedUserGrammarSrsData,
    updateCachedUserGrammarSrs
} from '../../utils/grammarService';
import {
    subscribeKanjiSrs,
    getCachedUserSrsData,
    getSharedKanjiSrs,
    updateCachedUserSrs,
    getSharedVocabList,
    getSharedKanjiList,
    getCachedKanjiList,
    buildKanjiSrsIdentifierSet
} from '../../utils/kanjiService';
import { db, appId } from '../../config/firebase';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { showToast } from '../../utils/toast';
import { VocabResultCard, KanjiResultCard, GrammarResultCard } from './HomeSearchCards';
import HomeSaveVocabModal from './HomeSaveVocabModal';
import HomeVocabDetailModal from './HomeVocabDetailModal';
import HomeKanjiDetailModal from './HomeKanjiDetailModal';
import HomeGrammarDetailModal from './HomeGrammarDetailModal';
import HomeKanjiHandwritingModal from './HomeKanjiHandwritingModal';
import HomeSentenceTranslateCard from './HomeSentenceTranslateCard';
import PremiumLockedModal from '../ui/PremiumLockedModal';
import { isSentenceCandidate } from '../../services/sentenceTranslationService';
import { computeSinoVietnameseForWord, getSinoVietnamese } from '../../utils/kanjiHVLookup';
import { hasKanjiPremiumAccess, isKanjiLevelLockedForFree, normalizeKanjiJlptLevel } from '../../utils/kanjiAccessHelper';

const removeTones = (str) => {
    if (!str) return '';
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
};

const normalizePattern = (str) => {
    if (!str) return '';
    return str.replace(/[~～〜\.\.\.…/・\s\(\)（）\-\+]/g, '').toLowerCase().trim();
};

const cleanWord = (text) => {
    if (!text) return '';
    return String(text).split('（')[0].split('(')[0].trim().toLowerCase();
};

export default function HomeUnifiedSearchBar({
    userId,
    allCards = [],
    folders = [],
    parentFolders = [],
    onSaveCard,
    onGeminiAssist,
    canUserUseAI = true,
    awardXP,
    profile = null,
    isAdmin = false,
    hasPremium = false
}) {
    const canAccessAllKanji = useMemo(
        () => hasKanjiPremiumAccess({ isAdmin, hasPremium, profile }),
        [isAdmin, hasPremium, profile]
    );
    const [showPremiumKanjiModal, setShowPremiumKanjiModal] = useState(false);
    const [query, setQuery] = useState('');
    // Default to 'vocab' (Mazii-style, no 'all')
    const [activeTab, setActiveTab] = useState('vocab'); // 'vocab' | 'kanji' | 'grammar'
    const [isLoading, setIsLoading] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Results state
    const [vocabResults, setVocabResults] = useState([]);
    const [kanjiResults, setKanjiResults] = useState([]);
    const [grammarResults, setGrammarResults] = useState([]);

    // Modal states
    const [isHandwritingOpen, setIsHandwritingOpen] = useState(false);
    const [saveModalOpen, setSaveModalOpen] = useState(false);
    const [selectedVocabForSave, setSelectedVocabForSave] = useState(null);
    const [isAiSaveAction, setIsAiSaveAction] = useState(false);

    // Popup Detail Modals (User stays on search bar when closing)
    const [selectedVocabForDetail, setSelectedVocabForDetail] = useState(null);
    const [selectedKanjiForDetail, setSelectedKanjiForDetail] = useState(null);
    const [selectedGrammarForDetail, setSelectedGrammarForDetail] = useState(null);

    // Canonical Kanji map references for instant ID <-> character translation
    const canonicalKanjiMapRef = useRef(new Map());
    const canonicalIdToDocMapRef = useRef(new Map());

    // User SRS states for instant bookmarking feedback
    const [userKanjiSRS, setUserKanjiSRS] = useState(() => {
        const cached = getCachedUserSrsData(userId);
        return buildKanjiSrsIdentifierSet(cached, getCachedKanjiList());
    });

    const [userGrammarSRS, setUserGrammarSRS] = useState(() => {
        const cached = getCachedUserGrammarSrsData(userId);
        return new Set(cached ? Object.keys(cached) : []);
    });

    const containerRef = useRef(null);
    const inputRef = useRef(null);

    // Set of words already in user's flashcards
    const savedVocabSet = useMemo(() => {
        const set = new Set();
        (allCards || []).forEach(card => {
            const w = cleanWord(card.front);
            if (w) set.add(w);
        });
        return set;
    }, [allCards]);

    // Pre-cache all kanji entries
    const allKanjiEntries = useMemo(() => {
        return Object.values(JOTOBA_KANJI_DATA || {});
    }, []);

    const [corporaVersion, setCorporaVersion] = useState(0);
    const [isCorporaLoading, setIsCorporaLoading] = useState(false);
    const [dictSyncState, setDictSyncState] = useState(null);
    const corporaLoadedRef = useRef(false);
    const corporaPromiseRef = useRef(null);
    const grammarListRef = useRef([]);
    const sharedVocabListRef = useRef([]);

    const ensureCorporaAndDictionaryLoaded = useCallback((shouldSyncDict = false) => {
        if (shouldSyncDict && !isDictionaryUpToDate() && !isDictionarySyncing()) {
            syncDictionary({ silent: true })
                .then(() => {
                    setCorporaVersion(v => v + 1);
                    setDictSyncState(null);
                })
                .catch(() => {});
        }

        if (corporaLoadedRef.current) return Promise.resolve();
        if (corporaPromiseRef.current) return corporaPromiseRef.current;

        setIsCorporaLoading(true);
        corporaPromiseRef.current = Promise.all([
            getSharedKanjiList().then((list) => {
                if (Array.isArray(list)) {
                    const cMap = new Map();
                    const iMap = new Map();
                    list.forEach(k => {
                        const char = (k.character || k.literal || '').trim();
                        if (char) cMap.set(char, k);
                        if (k.id) iMap.set(k.id, k);
                    });
                    canonicalKanjiMapRef.current = cMap;
                    canonicalIdToDocMapRef.current = iMap;

                    const cachedSrs = getCachedUserSrsData(userId);
                    if (cachedSrs && Object.keys(cachedSrs).length > 0) {
                        setUserKanjiSRS(buildKanjiSrsIdentifierSet(cachedSrs, list));
                    }
                }
            }).catch(() => {}),
            getSharedGrammarPointsList().then((list) => {
                if (Array.isArray(list)) grammarListRef.current = list;
            }).catch(() => {}),
            getSharedVocabList().then((list) => {
                if (Array.isArray(list)) sharedVocabListRef.current = list;
            }).catch(() => {})
        ]).finally(() => {
            corporaLoadedRef.current = true;
            setIsCorporaLoading(false);
            setCorporaVersion(v => v + 1);
            corporaPromiseRef.current = null;
        });

        return corporaPromiseRef.current;
    }, [userId]);

    // Subscribe to background dictionary indexing progress & idle-warm corpora after initial cloud hydration settles
    useEffect(() => {
        const unsubProgress = onSyncProgress((progress) => {
            if (!progress) return;
            if (progress.percent >= 100) {
                setDictSyncState(null);
                setCorporaVersion(v => v + 1);
            } else {
                setDictSyncState(progress);
                if (progress.chunkCompleted) {
                    setCorporaVersion(v => v + 1);
                }
            }
        });

        const idleTimer = setTimeout(() => {
            ensureCorporaAndDictionaryLoaded(true);
        }, 3500);

        return () => {
            clearTimeout(idleTimer);
            unsubProgress();
        };
    }, [ensureCorporaAndDictionaryLoaded]);

    // Live subscriptions to user's SRS progress
    useEffect(() => {
        if (!userId) return;

        // Ensure user SRS is loaded and synchronized
        getSharedKanjiSrs(userId).then(srs => {
            if (srs) {
                setUserKanjiSRS(buildKanjiSrsIdentifierSet(srs, getCachedKanjiList()));
            }
        }).catch(() => {});

        const unsubKanji = subscribeKanjiSrs(userId, (freshSrs) => {
            if (freshSrs) {
                setUserKanjiSRS(buildKanjiSrsIdentifierSet(freshSrs, getCachedKanjiList()));
            }
        });
        const unsubGrammar = subscribeGrammarSrs(userId, (freshSrs) => {
            if (freshSrs) setUserGrammarSRS(new Set(Object.keys(freshSrs)));
        });
        return () => {
            unsubKanji?.();
            unsubGrammar?.();
        };
    }, [userId]);

    // Keyboard shortcut to focus search bar ('/' or 'Ctrl+K' / 'Cmd+K')
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
                if (e.key === 'Escape' && isDropdownOpen) {
                    setIsDropdownOpen(false);
                    inputRef.current?.blur();
                }
                return;
            }
            if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                inputRef.current?.focus();
                setIsDropdownOpen(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isDropdownOpen]);

    // Click outside listener to collapse dropdown (only when no modal is open)
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                !selectedVocabForDetail &&
                !selectedKanjiForDetail &&
                !selectedGrammarForDetail &&
                !saveModalOpen &&
                !isHandwritingOpen &&
                containerRef.current &&
                !containerRef.current.contains(e.target)
            ) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [selectedVocabForDetail, selectedKanjiForDetail, selectedGrammarForDetail, saveModalOpen, isHandwritingOpen]);

    // Multi-pillar search handler with Vietnamese search support (Debounced)
    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            setVocabResults([]);
            setKanjiResults([]);
            setGrammarResults([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const timer = setTimeout(async () => {
            try {
                // Ensure local JLPT corpora and background dictionary sync have started cleanly
                await ensureCorporaAndDictionaryLoaded(true);

                const lowerQ = trimmed.toLowerCase();
                const normQ = removeTones(trimmed);
                const normPatternQ = normalizePattern(trimmed);
                const kanaQuery = romajiToHiragana(trimmed);
                const candidateForms = Array.from(new Set([
                    trimmed,
                    lowerQ,
                    kanaQuery,
                    ...deconjugate(trimmed),
                    ...deconjugate(kanaQuery)
                ].filter(Boolean)));

                // 1. Vocabulary Search: Yomitan IndexedDB + Shared Vocab (Japanese & Vietnamese) + User Deck
                const yomitanPromise = searchDictionary(trimmed, 25).catch(() => []);

                let fallbackVocabMatches = [];
                const scoreAndPushVocab = (rawWord, reading, meaningVal, sinoViet, level, pos, exObj, allowPrefix) => {
                    const baseWord = rawWord ? String(rawWord).split('（')[0].split('(')[0].trim() : (reading || '');
                    if (!baseWord && !reading) return;
                    const wLow = String(rawWord || '').toLowerCase();
                    const baseLow = baseWord.toLowerCase();
                    const rLow = String(reading || '').toLowerCase();
                    const mRaw = Array.isArray(meaningVal) ? meaningVal.join('; ') : String(meaningVal || '');
                    const mLow = mRaw.toLowerCase();
                    const mNorm = removeTones(mLow);
                    const sinoNorm = removeTones(sinoViet || '');

                    let score = 0;
                    if (baseLow === lowerQ || wLow === lowerQ || rLow === lowerQ || (kanaQuery && (baseLow === kanaQuery || rLow === kanaQuery))) {
                        score = 1500;
                    } else if (candidateForms.some(c => c === baseLow || c === rLow)) {
                        score = 1350;
                    } else if (mLow === lowerQ || mNorm === normQ) {
                        score = 1200;
                    } else if (baseLow.startsWith(lowerQ) || rLow.startsWith(lowerQ) || (kanaQuery && (baseLow.startsWith(kanaQuery) || rLow.startsWith(kanaQuery)))) {
                        score = 1100;
                    } else if (normQ && (mNorm.startsWith(normQ + ';') || mNorm.startsWith(normQ + ' ') || mNorm.startsWith(normQ + ','))) {
                        score = 1000;
                    } else if (normQ && sinoNorm === normQ) {
                        score = 950;
                    } else if (normQ && mNorm.includes(normQ)) {
                        score = 750;
                    } else if (normQ && sinoNorm.includes(normQ)) {
                        score = 650;
                    } else if (allowPrefix && (wLow.includes(lowerQ) || rLow.includes(lowerQ))) {
                        score = 600;
                    }

                    if (score > 0) {
                        fallbackVocabMatches.push({
                            w: baseWord,
                            r: reading || '',
                            m: Array.isArray(meaningVal) ? meaningVal : (meaningVal ? [meaningVal] : []),
                            hv: sinoViet || '',
                            j: level ? String(level).replace('N', '') : null,
                            p: Array.isArray(pos) ? pos : (pos ? [pos] : []),
                            ex: exObj,
                            _score: score
                        });
                    }
                };

                const sVocab = sharedVocabListRef.current || [];
                for (const v of sVocab) {
                    if (!v) continue;
                    scoreAndPushVocab(
                        v.word,
                        v.reading,
                        v.meaning,
                        v.sinoViet || v.sinoVietnamese,
                        v.level,
                        v.pos || v.partOfSpeech,
                        (v.example || v.exampleSentence) ? {
                            ja: v.example || v.exampleSentence,
                            vi: v.exampleMeaning || v.exampleTranslation || ''
                        } : null,
                        true
                    );
                }

                for (const card of (allCards || [])) {
                    if (!card) continue;
                    scoreAndPushVocab(
                        card.front,
                        card.reading,
                        card.back || card.meaning,
                        card.sinoViet,
                        card.jlptLevel || card.level,
                        card.partOfSpeech,
                        card.example ? { ja: card.example, vi: card.exampleMeaning || '' } : null,
                        true
                    );
                }

                fallbackVocabMatches.sort((a, b) => b._score - a._score);
                const viVocabMatches = fallbackVocabMatches.slice(0, 25);

                // 2. Kanji Search: Unified DB + Jotoba + Direct Kanji Extraction
                const matchingKanji = [];
                const seenKanjiChars = new Set();

                // 2.1 First: Extract all Kanji characters present directly in the query (in the exact order the user typed / pasted)
                const kanjiRegex = /[\u4e00-\u9faf\u3400-\u4dbf]/g;
                const rawCharsInQuery = trimmed.match(kanjiRegex) || [];
                const orderedQueryChars = [];
                for (const c of rawCharsInQuery) {
                    if (!seenKanjiChars.has(c)) {
                        seenKanjiChars.add(c);
                        orderedQueryChars.push(c);
                    }
                }

                // Add all characters found directly in query with highest priority in their exact pasted order
                orderedQueryChars.forEach((char, idx) => {
                    const canonicalDoc = canonicalKanjiMapRef.current?.get(char);
                    const jData = JOTOBA_KANJI_DATA[char];
                    const sinoViet = canonicalDoc?.sinoViet || jData?.sinoViet || getSinoVietnamese(char) || computeSinoVietnameseForWord(char) || '';
                    const meaning = canonicalDoc?.meaning || canonicalDoc?.meaningVi || jData?.meaningVi || (jData?.meanings || []).join(', ') || '';
                    const level = canonicalDoc?.level || (jData?.jlpt ? `N${jData.jlpt}` : 'Mở rộng');
                    const strokeCount = canonicalDoc?.strokeCount || jData?.stroke_count || null;

                    matchingKanji.push({
                        ...(jData || {}),
                        ...(canonicalDoc || {}),
                        id: canonicalDoc?.id || `kanji_${char}`,
                        character: char,
                        literal: char,
                        sinoViet: String(sinoViet).toUpperCase(),
                        meaning: meaning,
                        meaningVi: meaning,
                        level: level,
                        strokeCount: strokeCount,
                        stroke_count: strokeCount,
                        _score: 2000 - idx // Preserves exact user paste order!
                    });
                });

                // 2.2 Next: Search by Sino-Vietnamese, Meaning, Onyomi/Kunyomi across all DB + Jotoba kanji
                const allAvailableKanjiMap = new Map();
                for (const k of allKanjiEntries) {
                    const char = k.literal || '';
                    if (char) allAvailableKanjiMap.set(char, k);
                }
                if (canonicalKanjiMapRef.current) {
                    canonicalKanjiMapRef.current.forEach((dbDoc, char) => {
                        const existing = allAvailableKanjiMap.get(char) || {};
                        allAvailableKanjiMap.set(char, { ...existing, ...dbDoc, literal: char, character: char });
                    });
                }

                for (const [char, k] of allAvailableKanjiMap.entries()) {
                    if (seenKanjiChars.has(char)) continue;

                    let score = 0;
                    const sino = removeTones(k.sinoViet || '');
                    const mVi = removeTones(k.meaningVi || k.meaning || '');
                    if (sino === normQ) score = 90;
                    else if (sino.startsWith(normQ)) score = 70;
                    else if (sino.includes(normQ)) score = 50;
                    else if (mVi === normQ) score = 65;
                    else if (mVi.includes(normQ)) score = 45;
                    else {
                        const onyomi = (Array.isArray(k.onyomi) ? k.onyomi.join(' ') : (k.onyomi || '')).toLowerCase();
                        const kunyomi = (Array.isArray(k.kunyomi) ? k.kunyomi.join(' ') : (k.kunyomi || '')).toLowerCase();
                        if (onyomi.includes(normPatternQ) || kunyomi.includes(normPatternQ)) {
                            score = 40;
                        }
                    }

                    if (score > 0) {
                        seenKanjiChars.add(char);
                        const canonicalDoc = canonicalKanjiMapRef.current?.get(char);
                        matchingKanji.push({
                            ...k,
                            id: canonicalDoc?.id || k.id || `kanji_${char}`,
                            character: char,
                            literal: char,
                            sinoViet: String(k.sinoViet || canonicalDoc?.sinoViet || getSinoVietnamese(char) || '').toUpperCase(),
                            _score: score
                        });
                    }
                }

                matchingKanji.sort((a, b) => b._score - a._score);
                const topKanji = matchingKanji.slice(0, 50); // Increased limit from 20 to 50!

                // 3. Grammar Search via In-Memory Grammar Points
                const gList = grammarListRef.current || [];
                const matchingGrammar = [];
                for (const gp of gList) {
                    if (!gp) continue;
                    const patNorm = normalizePattern(gp.pattern || gp.title || '');
                    const mNorm = removeTones([gp.meaningShort || '', gp.meaning || '', gp.meaningVi || ''].join(' '));

                    let score = 0;
                    if (patNorm === normPatternQ) score = 100;
                    else if (patNorm.startsWith(normPatternQ)) score = 80;
                    else if (patNorm.includes(normPatternQ)) score = 60;
                    else if (mNorm.includes(normQ)) score = 45;

                    if (score > 0) {
                        matchingGrammar.push({ ...gp, _score: score });
                    }
                }
                matchingGrammar.sort((a, b) => b._score - a._score);
                const topGrammar = matchingGrammar.slice(0, 20);

                const yomitanRes = await yomitanPromise;

                // Merge Yomitan results with Vietnamese matches, prioritizing highest score
                const vocabMap = new Map();
                for (const item of [...viVocabMatches, ...(yomitanRes || [])]) {
                    const key = `${item.w}|${item.r || ''}`;
                    if (!vocabMap.has(key) || (vocabMap.get(key)._score || 0) < (item._score || 0)) {
                        vocabMap.set(key, item);
                    }
                }
                const mergedVocab = Array.from(vocabMap.values()).sort((a, b) => (b._score || 0) - (a._score || 0));

                setVocabResults(mergedVocab.slice(0, 25));
                setKanjiResults(topKanji);
                setGrammarResults(topGrammar);
            } catch (err) {
                console.warn('Search execution failed:', err);
            } finally {
                setIsLoading(false);
            }
        }, 120);

        return () => clearTimeout(timer);
    }, [query, allKanjiEntries, corporaVersion, allCards, ensureCorporaAndDictionaryLoaded]);

    const getKanjiLockStatus = useCallback((kanji) => {
        if (!kanji || canAccessAllKanji) return { isLocked: false, level: '' };
        const char = kanji.literal || kanji.character;
        const canonicalDoc = char ? canonicalKanjiMapRef.current.get(char) : null;
        const rawLevel = canonicalDoc?.level ?? kanji.level ?? kanji.jlpt;
        const normalized = normalizeKanjiJlptLevel(rawLevel);
        return {
            isLocked: isKanjiLevelLockedForFree(normalized),
            level: normalized
        };
    }, [canAccessAllKanji]);

    // Quick Kanji SRS bookmark toggle
    const handleToggleKanjiBookmark = async (kanji) => {
        if (!userId) {
            showToast('Vui lòng đăng nhập để lưu Kanji vào SRS', 'error');
            return;
        }
        const char = kanji.literal || kanji.character;
        const canonicalDoc = canonicalKanjiMapRef.current.get(char);
        const docId = kanji.id || canonicalDoc?.id || `kanji_${char}`;
        const canonicalId = canonicalDoc?.id;
        const isSaved = Boolean(
            (char && userKanjiSRS.has(char)) ||
            (char && userKanjiSRS.has(`kanji_${char}`)) ||
            (docId && userKanjiSRS.has(docId)) ||
            (canonicalId && userKanjiSRS.has(canonicalId))
        );

        // Lock adding new Kanji from N4 and above (N4, N3, N2, N1, extended) for Free users
        if (!isSaved) {
            const { isLocked, level } = getKanjiLockStatus(kanji);
            if (isLocked) {
                setShowPremiumKanjiModal(true);
                showToast(
                    `Nâng cấp Premium để thêm Kanji cấp độ ${level || 'N4 trở lên'} vào SRS ôn tập!`,
                    'warning'
                );
                return;
            }
        }

        try {
            const targetDocId = canonicalId || docId;
            const srsDocRef = doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, targetDocId);
            if (isSaved) {
                await deleteDoc(srsDocRef);
                if (canonicalId && canonicalId !== targetDocId) {
                    deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, canonicalId)).catch(() => {});
                }
                if (char) {
                    deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, `kanji_${char}`)).catch(() => {});
                    deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, char)).catch(() => {});
                }
                updateCachedUserSrs(userId, targetDocId, null, char);
                setUserKanjiSRS(prev => {
                    const next = new Set(prev);
                    next.delete(char);
                    next.delete(targetDocId);
                    next.delete(docId);
                    next.delete(`kanji_${char}`);
                    if (canonicalId) next.delete(canonicalId);
                    return next;
                });
                showToast(`Đã bỏ lưu Kanji "${char}" khỏi SRS`, 'info');
            } else {
                const now = Date.now();
                const newSrs = {
                    interval: 0,
                    ease: 2.5,
                    nextReview: now,
                    lastReview: now,
                    reps: 0,
                    character: char,
                    state: 'NEW'
                };
                await setDoc(srsDocRef, newSrs, { merge: true });
                updateCachedUserSrs(userId, targetDocId, newSrs, char);
                setUserKanjiSRS(prev => {
                    const next = new Set(prev);
                    next.add(char);
                    next.add(targetDocId);
                    next.add(docId);
                    next.add(`kanji_${char}`);
                    if (canonicalId) next.add(canonicalId);
                    return next;
                });
                awardXP?.(15);
                showToast(`Đã lưu Kanji "${char}" vào danh sách ôn tập SRS`, 'success');
            }
        } catch (e) {
            console.warn('Error toggling Kanji bookmark:', e);
            showToast('Không thể cập nhật SRS lúc này', 'error');
        }
    };

    // Quick Grammar SRS bookmark toggle
    const handleToggleGrammarBookmark = async (gp) => {
        if (!userId) {
            showToast('Vui lòng đăng nhập để lưu ngữ pháp vào SRS', 'error');
            return;
        }
        const isSaved = userGrammarSRS.has(gp.id);
        const srsDocRef = doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, gp.id);

        try {
            if (isSaved) {
                await deleteDoc(srsDocRef);
                updateCachedUserGrammarSrs(userId, gp.id, null);
                setUserGrammarSRS(prev => {
                    const next = new Set(prev);
                    next.delete(gp.id);
                    return next;
                });
                showToast(`Đã bỏ lưu mẫu "${gp.pattern || gp.title}"`, 'info');
            } else {
                const now = Date.now();
                const newSrs = {
                    interval: 0,
                    ease: 2.5,
                    nextReview: now,
                    lastReview: now,
                    reps: 0,
                    state: 'NEW'
                };
                await setDoc(srsDocRef, newSrs, { merge: true });
                updateCachedUserGrammarSrs(userId, gp.id, newSrs);
                setUserGrammarSRS(prev => new Set([...prev, gp.id]));
                awardXP?.(15);
                showToast(`Đã lưu mẫu "${gp.pattern || gp.title}" vào SRS`, 'success');
            }
        } catch (e) {
            console.warn('Error toggling Grammar bookmark:', e);
            showToast('Không thể cập nhật SRS lúc này', 'error');
        }
    };

    const hasSearchText = query.trim().length > 0;
    const isSentence = isSentenceCandidate(query);

    return (
        <div ref={containerRef} className="relative w-full z-40">
            {/* Main Search Container */}
            <div className={`relative flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 rounded-2xl sm:rounded-3xl shadow-sm transition-all duration-200 overflow-hidden ${
                isDropdownOpen
                    ? 'border-emerald-500 ring-4 ring-emerald-500/10 dark:border-emerald-400'
                    : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}>
                {/* Search Input Row */}
                <div className="flex items-center px-1.5 sm:px-0">
                    <div className="pl-2.5 sm:pl-5 text-slate-400 dark:text-slate-500 flex items-center shrink-0">
                        <Search className={`w-[18px] h-[18px] sm:w-5 sm:h-5 transition-colors ${isDropdownOpen ? 'text-emerald-500' : ''}`} />
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            if (!isDropdownOpen) setIsDropdownOpen(true);
                            ensureCorporaAndDictionaryLoaded(true);
                        }}
                        onFocus={() => {
                            setIsDropdownOpen(true);
                            ensureCorporaAndDictionaryLoaded(true);
                        }}
                        placeholder="日本, nihon, Nhật Bản, nước, yêu..."
                        className="w-full py-3 sm:py-4 px-2.5 sm:px-3 bg-transparent text-[15px] sm:text-base font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none min-w-0"
                    />

                    {isLoading && (
                        <div className="pr-1.5 text-emerald-500 animate-spin shrink-0">
                            <Loader2 className="w-4 h-4" />
                        </div>
                    )}

                    {/* Clear Button */}
                    {hasSearchText && (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery('');
                                inputRef.current?.focus();
                            }}
                            className="w-8 h-8 mr-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
                            aria-label="Xóa từ khóa"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}

                    {/* Handwriting Draw Kanji Button */}
                    <button
                        type="button"
                        onClick={() => setIsHandwritingOpen(true)}
                        className="w-9 h-9 mr-1 sm:mr-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-700 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
                        title="Vẽ chữ Kanji để tra cứu"
                    >
                        <PenTool className="w-4 h-4" />
                    </button>
                </div>

                {/* Native 3-Segment Scope Filter Row */}
                <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1.5 sm:px-4 sm:py-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-850/40">
                    <button
                        type="button"
                        onClick={() => setActiveTab('vocab')}
                        className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition-all shrink-0 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                            activeTab === 'vocab'
                                ? 'bg-sky-500 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-750'
                        }`}
                    >
                        <span className="truncate">{isSentence ? 'Dịch câu' : 'Từ vựng'}</span>
                        {vocabResults.length > 0 && hasSearchText && (
                            <span className="text-[10px] opacity-85 font-black tabular-nums">({vocabResults.length})</span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('kanji')}
                        className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition-all shrink-0 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                            activeTab === 'kanji'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-750'
                        }`}
                    >
                        <span className="truncate">Hán tự</span>
                        {kanjiResults.length > 0 && hasSearchText && (
                            <span className="text-[10px] opacity-85 font-black tabular-nums">({kanjiResults.length})</span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('grammar')}
                        className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition-all shrink-0 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                            activeTab === 'grammar'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-750'
                        }`}
                    >
                        <span className="truncate">Ngữ pháp</span>
                        {grammarResults.length > 0 && hasSearchText && (
                            <span className="text-[10px] opacity-85 font-black tabular-nums">({grammarResults.length})</span>
                        )}
                    </button>
                </div>
            </div>

            {/* Results Dropdown Container */}
            {isDropdownOpen && hasSearchText && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 max-h-[70vh] flex flex-col z-40">
                    {dictSyncState && dictSyncState.percent < 100 && (
                        <div className="px-4 py-2 bg-sky-50 dark:bg-sky-950/40 border-b border-sky-200/70 dark:border-sky-800/60 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <Loader2 className="w-3.5 h-3.5 text-sky-500 animate-spin shrink-0" />
                                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 truncate">
                                    {dictSyncState.text || `Đang tải từ điển offline (${dictSyncState.percent}%)...`}
                                </span>
                            </div>
                            <span className="text-[10px] font-mono font-black text-sky-600 dark:text-sky-400 shrink-0">
                                {dictSyncState.percent}%
                            </span>
                        </div>
                    )}
                    <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
                        {/* TAB 1: VOCABULARY & SENTENCE TRANSLATION */}
                        {activeTab === 'vocab' && (
                            <>
                                {(isLoading || isCorporaLoading) && vocabResults.length === 0 && (
                                    <div className="flex items-center justify-center gap-2 py-6 text-xs font-bold text-sky-600 dark:text-sky-400">
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Đang tra cứu từ điển & kho từ JLPT...</span>
                                    </div>
                                )}
                                {/* Translation Card: Displayed for sentences, phrases, or whenever no exact dictionary words found */}
                                {(isSentence || (vocabResults.length === 0 && !isLoading && !isCorporaLoading)) && (
                                    <HomeSentenceTranslateCard
                                        query={query}
                                        onSaveCard={(cardData) => {
                                            setSelectedVocabForSave({
                                                w: cardData.front,
                                                r: cardData.reading || '',
                                                m: [cardData.back],
                                                ex: cardData.example ? { ja: cardData.example, vi: cardData.exampleMeaning } : null
                                            });
                                            setIsAiSaveAction(false);
                                            setSaveModalOpen(true);
                                        }}
                                        savedVocabSet={savedVocabSet}
                                    />
                                )}

                                {vocabResults.length > 0 && (
                                    <div className="space-y-2 pt-1">
                                        {isSentence && (
                                            <div className="flex items-center gap-2 pt-2 pb-1 px-1">
                                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                                                    Các từ vựng liên quan ({vocabResults.length})
                                                </span>
                                                <div className="h-px flex-1 bg-slate-100 dark:bg-slate-800" />
                                            </div>
                                        )}
                                        {vocabResults.map((v, idx) => {
                                            const w = cleanWord(v.w || v.r);
                                            const isSaved = savedVocabSet.has(w);
                                            return (
                                                <VocabResultCard
                                                    key={`vocab-${idx}-${w}`}
                                                    entry={v}
                                                    isSaved={isSaved}
                                                    onSelectVocab={(entry) => setSelectedVocabForDetail(entry)}
                                                    onOpenSave={(entry) => {
                                                        setSelectedVocabForSave(entry);
                                                        setIsAiSaveAction(false);
                                                        setSaveModalOpen(true);
                                                    }}
                                                    onOpenAiSave={(entry) => {
                                                        setSelectedVocabForSave(entry);
                                                        setIsAiSaveAction(true);
                                                        setSaveModalOpen(true);
                                                    }}
                                                    canUserUseAI={canUserUseAI}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}

                        {/* TAB 2: KANJI */}
                        {activeTab === 'kanji' && (
                            <>
                                {kanjiResults.length === 0 && !isLoading ? (
                                    <div className="text-center py-10 px-4">
                                        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center text-xl mb-3">
                                            🈸
                                        </div>
                                        <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                                            Không tìm thấy chữ Hán nào cho "{query}"
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                                            Thử gõ âm Hán Việt (như HÁN, THỰC) hoặc bấm icon cây bút vẽ Kanji
                                        </p>
                                    </div>
                                ) : (
                                    kanjiResults.map((k) => {
                                        const char = k.literal || k.character;
                                        const canonicalDoc = canonicalKanjiMapRef.current.get(char);
                                        const canonicalId = k.id || canonicalDoc?.id;
                                        const isBookmarked = Boolean(
                                            (char && userKanjiSRS.has(char)) ||
                                            (char && userKanjiSRS.has(`kanji_${char}`)) ||
                                            (canonicalId && userKanjiSRS.has(canonicalId)) ||
                                            (k.id && userKanjiSRS.has(k.id))
                                        );
                                        const { isLocked: isKanjiLocked } = getKanjiLockStatus(k);
                                        return (
                                            <KanjiResultCard
                                                key={`kanji-${char}`}
                                                kanji={k}
                                                isBookmarked={isBookmarked}
                                                isLockedForSave={isKanjiLocked}
                                                onToggleBookmark={handleToggleKanjiBookmark}
                                                onSelectKanji={(kanjiData) => setSelectedKanjiForDetail(kanjiData)}
                                            />
                                        );
                                    })
                                )}
                            </>
                        )}

                        {/* TAB 3: GRAMMAR */}
                        {activeTab === 'grammar' && (
                            <>
                                {grammarResults.length === 0 && !isLoading ? (
                                    <div className="text-center py-10 px-4">
                                        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 flex items-center justify-center text-xl mb-3">
                                            📑
                                        </div>
                                        <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                                            Không tìm thấy mẫu ngữ pháp nào cho "{query}"
                                        </h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                                            Thử tìm bằng cách kết hợp như "にあたって", "thể bị động", "vì"...
                                        </p>
                                    </div>
                                ) : (
                                    grammarResults.map((gp) => {
                                        const isBookmarked = userGrammarSRS.has(gp.id);
                                        return (
                                            <GrammarResultCard
                                                key={`grammar-${gp.id}`}
                                                point={gp}
                                                isBookmarked={isBookmarked}
                                                onToggleBookmark={handleToggleGrammarBookmark}
                                                onSelectGrammar={(grammarData) => setSelectedGrammarForDetail(grammarData)}
                                            />
                                        );
                                    })
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Handwriting Canvas Modal */}
            <HomeKanjiHandwritingModal
                isOpen={isHandwritingOpen}
                onClose={() => setIsHandwritingOpen(false)}
                onSelectKanji={(char) => {
                    setQuery(char);
                    setActiveTab('kanji');
                    setIsDropdownOpen(true);
                    inputRef.current?.focus();
                }}
            />

            {/* Vocabulary Detail Pop up Modal */}
            <HomeVocabDetailModal
                isOpen={!!selectedVocabForDetail}
                onClose={() => setSelectedVocabForDetail(null)}
                entry={selectedVocabForDetail}
                isSaved={selectedVocabForDetail ? savedVocabSet.has(cleanWord(selectedVocabForDetail.w || selectedVocabForDetail.r)) : false}
                onOpenSave={(entry) => {
                    setSelectedVocabForSave(entry);
                    setIsAiSaveAction(false);
                    setSaveModalOpen(true);
                }}
                onOpenAiSave={(entry) => {
                    setSelectedVocabForSave(entry);
                    setIsAiSaveAction(true);
                    setSaveModalOpen(true);
                }}
                canUserUseAI={canUserUseAI}
            />

            {/* Kanji Detail Pop up Modal */}
            <HomeKanjiDetailModal
                isOpen={!!selectedKanjiForDetail}
                onClose={() => setSelectedKanjiForDetail(null)}
                kanji={selectedKanjiForDetail}
                isBookmarked={selectedKanjiForDetail ? Boolean(
                    (selectedKanjiForDetail.literal && userKanjiSRS.has(selectedKanjiForDetail.literal)) ||
                    (selectedKanjiForDetail.character && userKanjiSRS.has(selectedKanjiForDetail.character)) ||
                    (selectedKanjiForDetail.id && userKanjiSRS.has(selectedKanjiForDetail.id)) ||
                    (canonicalKanjiMapRef.current.get(selectedKanjiForDetail.literal || selectedKanjiForDetail.character)?.id && 
                     userKanjiSRS.has(canonicalKanjiMapRef.current.get(selectedKanjiForDetail.literal || selectedKanjiForDetail.character).id))
                ) : false}
                isLockedForSave={selectedKanjiForDetail ? getKanjiLockStatus(selectedKanjiForDetail).isLocked : false}
                onRequestUpgrade={() => setShowPremiumKanjiModal(true)}
                onToggleBookmark={handleToggleKanjiBookmark}
            />

            {/* Premium Locked Modal for N4+ Kanji */}
            <PremiumLockedModal
                isOpen={showPremiumKanjiModal}
                onClose={() => setShowPremiumKanjiModal(false)}
                pkgName="Thư viện Kanji (N4 - N1)"
            />

            {/* Grammar Detail Pop up Modal */}
            <HomeGrammarDetailModal
                isOpen={!!selectedGrammarForDetail}
                onClose={() => setSelectedGrammarForDetail(null)}
                point={selectedGrammarForDetail}
                isBookmarked={selectedGrammarForDetail ? userGrammarSRS.has(selectedGrammarForDetail.id) : false}
                onToggleBookmark={handleToggleGrammarBookmark}
            />

            {/* Save Vocab to Study Set Modal */}
            <HomeSaveVocabModal
                isOpen={saveModalOpen}
                onClose={() => {
                    setSaveModalOpen(false);
                    setSelectedVocabForSave(null);
                }}
                targetEntry={selectedVocabForSave}
                isAiAction={isAiSaveAction}
                folders={folders}
                parentFolders={parentFolders}
                allCards={allCards}
                onSaveCard={onSaveCard}
                onGeminiAssist={onGeminiAssist}
                canUserUseAI={canUserUseAI}
                onSuccess={() => {
                    awardXP?.(10);
                }}
            />
        </div>
    );
}
