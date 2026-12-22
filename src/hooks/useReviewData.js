import { useState, useEffect, useRef, useCallback } from 'react';
import { getAuth } from 'firebase/auth';
import { MessageSquare, FileText, Headphones, Repeat2 } from 'lucide-react';
import { speakJapanese, preloadAudio } from '../utils/audio';
import {
    shuffleArray,
    getWordForMasking,
    getReadingForMasking,
    maskWordInExample,
    isMobileDevice
} from '../utils/textProcessing';
import { flashCorrect, launchFanfare, celebrateCorrectAnswer } from '../utils/celebrations';
import { playCorrectSound, playIncorrectSound, playFlipSound } from '../utils/soundEffects';
import { saveStudyProgress, resetStudyProgress } from '../utils/studyProgressService';
import { useTargetLanguage } from '../context/TargetLanguageContext';
import { normalize, toHiragana as toHira, extractReadings, normalizeVietnamese, decodeTelex } from '../utils/ankiDiff';
import { DEFAULT_CARD_SETTINGS, formatMultipleMeanings, splitIgnoringParentheses } from '../components/review/reviewHelpers';
import { safeSetLocalStorage } from '../utils/storageCleanup';
import { loadVocabCardSettings, VOCAB_CARD_SETTINGS_KEY } from '../utils/vocabCardSettings';

export const useReviewData = ({
    cards: initialCards,
    reviewMode,
    allCards,
    setId,
    isCustomSubset = false,
    onUpdateCard,
    onCompleteReview,
    onSaveCardAudio,
    onBack,
    awardXP
}) => {
    const { isEnglishMode } = useTargetLanguage();

    // Load saved progress from localStorage
    const getSavedProgress = () => {
        if (isCustomSubset || !setId || !reviewMode) return null;
        try {
            const key = `study_progress_${setId}_${reviewMode}`;
            const saved = localStorage.getItem(key);
            if (saved) {
                const data = JSON.parse(saved);
                if (data && (data.cardIdsList || data.cardIds || data.cards)) {
                    // Safety check: Does savedProgress match initialCards?
                    const savedIds = data.cardIdsList
                        ? data.cardIdsList.map(item => typeof item === 'string' ? item : item?.id).filter(Boolean)
                        : (data.cardIds || (data.cards ? data.cards.map(c => c.id) : []));
                    if (initialCards && initialCards.length > 0 && savedIds.length > 0) {
                        // If card count differs, it's a different session or subset
                        if (savedIds.length !== initialCards.length) {
                            return null;
                        }
                    }
                    return data;
                }
            }
        } catch (e) { /* ignore */ }
        return null;
    };

    const savedProgress = getSavedProgress();

    const [cards, setCards] = useState(() => {
        if (savedProgress) {
            if (savedProgress.cardIdsList) {
                const pool = allCards || initialCards;
                const cardMap = new Map(pool.map(c => [c.id, c]));
                const restored = savedProgress.cardIdsList.map(item => {
                    const id = typeof item === 'string' ? item : (item && item.id ? item.id : null);
                    const card = cardMap.get(id);
                    if (card) {
                        return typeof item === 'string' ? card : { ...card, ...item };
                    }
                    return null;
                }).filter(Boolean);

                const existingIds = new Set(restored.map(c => c.id));
                const newCards = (initialCards || []).filter(c => !existingIds.has(c.id));
                return [...restored, ...newCards];
            }
            if (savedProgress.cards) {
                const existingIds = new Set(savedProgress.cards.map(c => c.id));
                const newCards = (initialCards || []).filter(c => !existingIds.has(c.id));
                return [...savedProgress.cards, ...newCards];
            }
        }
        return initialCards;
    });
    const [currentIndex, setCurrentIndex] = useState(savedProgress?.currentIndex || 0);
    const [inputValue, setInputValue] = useState('');
    const [isRevealed, setIsRevealed] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [message, setMessage] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isFlipped, setIsFlipped] = useState(false);
    const [isAnimatingFlip, setIsAnimatingFlip] = useState(true);
    const [slideDirection, setSlideDirection] = useState('');

    // Card Settings State (v3 defaults)
    const [cardSettings, setCardSettings] = useState(() => loadVocabCardSettings(DEFAULT_CARD_SETTINGS));

    const [showSettingsMenu, setShowSettingsMenu] = useState(false);
    const [showNuancePopup, setShowNuancePopup] = useState(false);

    useEffect(() => {
        safeSetLocalStorage(VOCAB_CARD_SETTINGS_KEY, JSON.stringify(cardSettings));
    }, [cardSettings]);

    useEffect(() => {
        setShowNuancePopup(false);
    }, [currentIndex, reviewMode]);

    // Preload adjacent cards' base64 images
    useEffect(() => {
        if (!cards || cards.length === 0) return;
        const indicesToPreload = [currentIndex - 1, currentIndex + 1, currentIndex + 2];
        indicesToPreload.forEach(idx => {
            if (idx >= 0 && idx < cards.length) {
                const card = cards[idx];
                if (card && card.imageBase64) {
                    const img = new Image();
                    img.src = card.imageBase64;
                    if (typeof img.decode === 'function') {
                        img.decode().catch(() => { });
                    }
                }
            }
        });
    }, [currentIndex, cards]);

    const [touchStart, setTouchStart] = useState(null);
    const [touchEnd, setTouchEnd] = useState(null);
    const [swipeOffset, setSwipeOffset] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [multipleChoiceOptions, setMultipleChoiceOptions] = useState([]);
    const [failedCards, setFailedCards] = useState(() => {
        if (savedProgress?.failedCardsList) {
            return new Set(savedProgress.failedCardsList);
        }
        return new Set();
    });
    const [showComplete, setShowComplete] = useState(false);
    const [needsRetype, setNeedsRetype] = useState(false);
    const [lastWrongInput, setLastWrongInput] = useState('');
    const [wrongAttemptCount, setWrongAttemptCount] = useState(0);
    const [hintCount, setHintCount] = useState(0);
    const [blurVietnamese, setBlurVietnamese] = useState(false);
    const [revealedMeanings, setRevealedMeanings] = useState(new Set());
    const [inputMode, setInputMode] = useState(() => {
        if (reviewMode === 'meaning_input') {
            const savedLang = localStorage.getItem('meaning_input_lang') || 'vi';
            return savedLang === 'vi' ? 'meaning' : 'reading';
        }
        return 'reading';
    });

    const inputRef = useRef(null);
    const isCompletingRef = useRef(false);
    const isProcessingRef = useRef(false);
    const handleNextRef = useRef(null);
    const failedCardsRef = useRef(failedCards);
    const sessionWrongCardIdsRef = useRef(new Set());
    const optionsRef = useRef({});
    const cardShownTimeRef = useRef(Date.now());
    const isMountedRef = useRef(true);
    const audioAbortRef = useRef(false);

    const [showSettings, setShowSettings] = useState(false);
    const [reviewAudioEnabled, setReviewAudioEnabled] = useState(() => {
        return localStorage.getItem('review_audio_enabled') !== 'false';
    });
    const [exampleTestFormat, setExampleTestFormat] = useState(() => {
        return localStorage.getItem('example_test_format') || 'multipleChoice';
    });
    const [exampleFuriganaEnabled, setExampleFuriganaEnabled] = useState(() => {
        return localStorage.getItem('example_furigana_enabled') !== 'false';
    });
    const [exampleVietnameseEnabled, setExampleVietnameseEnabled] = useState(() => {
        return localStorage.getItem('example_vietnamese_enabled') !== 'false';
    });
    const [meaningFuriganaEnabled, setMeaningFuriganaEnabled] = useState(() => {
        return localStorage.getItem('meaning_furigana_enabled') !== 'false';
    });
    const [meaningHanvietEnabled, setMeaningHanvietEnabled] = useState(() => {
        return localStorage.getItem('meaning_hanviet_enabled') !== 'false';
    });
    const [synonymFuriganaEnabled, setSynonymFuriganaEnabled] = useState(() => {
        return localStorage.getItem('synonym_furigana_enabled') !== 'false';
    });
    const [synonymVietnameseEnabled, setSynonymVietnameseEnabled] = useState(() => {
        return localStorage.getItem('synonym_vietnamese_enabled') !== 'false';
    });
    const [reviewTestFormat, setReviewTestFormat] = useState(() => {
        if (reviewMode === 'meaning_input' || reviewMode === 'dictation') {
            return 'written';
        }
        return localStorage.getItem('review_test_format') || 'multipleChoice';
    });

    useEffect(() => {
        return () => {
            isMountedRef.current = false;
            audioAbortRef.current = true;
        };
    }, []);

    useEffect(() => {
        if (reviewMode === 'meaning_input') {
            const savedLang = localStorage.getItem('meaning_input_lang') || 'vi';
            setInputMode(savedLang === 'vi' ? 'meaning' : 'reading');
            setReviewTestFormat('written');
        } else if (reviewMode === 'dictation') {
            setReviewTestFormat('written');
        }
    }, [reviewMode]);

    useEffect(() => {
        const saved = getSavedProgress();
        if (saved && !isCustomSubset) return;
        setCards(initialCards);
        setCurrentIndex(0);
        setFailedCards(new Set());
        failedCardsRef.current = new Set();
        isCompletingRef.current = false;
    }, [initialCards, isCustomSubset]);

    useEffect(() => {
        if (isCustomSubset || !setId || !reviewMode || showComplete) return;
        const progressData = {
            cardIds: initialCards.map(c => c.id),
            cardIdsList: (cards || []).map(c => ({ id: c.id, reviewType: c.reviewType })),
            currentIndex,
            failedCardsList: Array.from(failedCards),
            timestamp: Date.now(),
        };
        const key = `study_progress_${setId}_${reviewMode}`;
        safeSetLocalStorage(key, JSON.stringify(progressData));
        if (setId && reviewMode) {
            const userId = getAuth().currentUser?.uid;
            saveStudyProgress(userId, setId, reviewMode, progressData);
        }
    }, [currentIndex, cards, failedCards, setId, reviewMode, initialCards, showComplete, isCustomSubset]);

    useEffect(() => {
        failedCardsRef.current = failedCards;
    }, [failedCards]);

    const currentCard = cards.length > 0 && currentIndex < cards.length ? cards[currentIndex] : null;
    const _rawReviewType = currentCard ? (currentCard.reviewType || reviewMode) : null;
    const KNOWN_REVIEW_TYPES = ['back', 'synonym', 'example', 'dictation', 'flashcard'];
    const cardReviewType = _rawReviewType && KNOWN_REVIEW_TYPES.includes(_rawReviewType) ? _rawReviewType : (_rawReviewType ? 'back' : null);
    const isMultipleChoice = (cardReviewType === 'synonym' || (cardReviewType === 'example' && exampleTestFormat === 'multipleChoice') || (cardReviewType === 'back' && reviewTestFormat === 'multipleChoice')) && cardReviewType !== 'dictation';
    const currentCardId = currentCard?.id;

    useEffect(() => {
        if ((cardReviewType === 'back' || cardReviewType === 'dictation' || cardReviewType === 'example') && reviewMode !== 'flashcard' && !isMultipleChoice && inputRef.current && !isMobileDevice()) {
            const timer = setTimeout(() => {
                inputRef.current?.focus();
            }, reviewMode === 'flashcard' ? 450 : 100);
            return () => clearTimeout(timer);
        }
    }, [currentIndex, isRevealed, cardReviewType, reviewMode, isMultipleChoice]);

    useEffect(() => {
        if (cards.length > 0 && currentIndex >= cards.length) {
            setCurrentIndex(cards.length - 1);
        }
    }, [cards.length]);

    useEffect(() => {
        setIsFlipped(false);
        setSlideDirection('');
        setSelectedAnswer(null);
        setMultipleChoiceOptions([]);
        setSwipeOffset(0);
        setHintCount(0);
        setRevealedMeanings(new Set());
        cardShownTimeRef.current = Date.now();

        const currentKeys = Object.keys(optionsRef.current);
        if (currentKeys.length > 10) {
            optionsRef.current = {};
        }

        let timeoutId;
        const card = cards[currentIndex];
        if (card && (card.reviewType === 'dictation' || reviewMode === 'dictation')) {
            if (reviewAudioEnabled) {
                timeoutId = setTimeout(() => {
                    speakJapanese(card, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null);
                }, 300);
            }
        }

        return () => {
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [currentIndex, reviewAudioEnabled]);

    // Preload audio for current and upcoming cards in the background for 0ms flip playback
    useEffect(() => {
        if (cards && cards.length > 0 && currentIndex < cards.length) {
            const card = cards[currentIndex];
            const nextCard1 = cards[currentIndex + 1];
            const nextCard2 = cards[currentIndex + 2];
            if (card) preloadAudio(card);
            if (nextCard1) preloadAudio(nextCard1);
            if (nextCard2) preloadAudio(nextCard2);
        }
    }, [currentIndex, cards]);

    const getResponseTime = () => Date.now() - cardShownTimeRef.current;

    const normalizeAnswer = useCallback((text) => {
        return normalize(text);
    }, []);

    const toHiragana = useCallback((str) => {
        return toHira(str);
    }, []);

    const moveToPreviousCard = useCallback(() => {
        if (currentIndex > 0 && !isProcessing) {
            if (reviewMode === 'flashcard') {
                setSlideDirection('right');
                setTimeout(() => {
                    setIsFlipped(false);
                    setIsAnimatingFlip(false);
                    setCurrentIndex(currentIndex - 1);
                    setInputValue('');
                    setIsRevealed(false);
                    setIsLocked(false);
                    setFeedback(null);
                    setMessage('');
                    setNeedsRetype(false);
                    setSlideDirection('left');
                    setTimeout(() => {
                        setSlideDirection('');
                        setTimeout(() => {
                            setIsAnimatingFlip(true);
                        }, 110);
                    }, 20);
                }, 70);
            } else {
                setCurrentIndex(currentIndex - 1);
                setInputValue('');
                setIsRevealed(false);
                setIsLocked(false);
                setFeedback(null);
                setMessage('');
                setNeedsRetype(false);
            }
        }
    }, [currentIndex, isProcessing, reviewMode]);

    const handleCompleteReview = useCallback(() => {
        if (isCompletingRef.current) return;
        isCompletingRef.current = true;

        const currentFailedCards = failedCardsRef.current;

        if (currentFailedCards.size > 0) {
            const failedCardsList = [];
            currentFailedCards.forEach(cardKey => {
                const [cardId, reviewType] = cardKey.split('-');
                const card = allCards.find(c => c.id === cardId);
                if (card) {
                    failedCardsList.push({ ...card, reviewType });
                }
            });

            if (failedCardsList.length > 0) {
                const shuffledFailedCards = shuffleArray(failedCardsList);
                setCards(shuffledFailedCards);
                setCurrentIndex(0);
                setInputValue('');
                setIsRevealed(false);
                setIsLocked(false);
                setFeedback(null);
                setMessage('');
                setNeedsRetype(false);
                setIsProcessing(false);
                isProcessingRef.current = false;
                isCompletingRef.current = false;
                return;
            }
        }
        setShowComplete(true);
    }, [allCards]);

    // Keyboard handlers for flashcards
    useEffect(() => {
        if (reviewMode !== 'flashcard') return;

        const handleKeyDown = (e) => {
            if (e.repeat) return;
            const activeTag = e.target ? e.target.tagName : '';
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || e.target?.isContentEditable) {
                return;
            }
            if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
            }

            if (e.key === ' ' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                playFlipSound();
                setIsFlipped(prev => {
                    const newFlippedState = !prev;
                    if (newFlippedState && currentCard && cardSettings.autoPlayAudio) {
                        speakJapanese(currentCard, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(currentCard.id, b64, vid) : null);
                    }
                    return newFlippedState;
                });
            }
            else if (e.key === 'ArrowLeft' && currentIndex > 0 && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                moveToPreviousCard();
            }
            else if (e.key === 'ArrowRight' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                if (currentIndex < cards.length - 1) {
                    setSlideDirection('left');
                    setTimeout(() => {
                        setIsFlipped(false);
                        setIsAnimatingFlip(false);
                        setCurrentIndex(currentIndex + 1);
                        setSlideDirection('right');
                        setTimeout(() => {
                            setSlideDirection('');
                            setTimeout(() => {
                                setIsAnimatingFlip(true);
                            }, 110);
                        }, 20);
                    }, 70);
                } else {
                    handleCompleteReview();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIndex, cards, reviewMode, handleCompleteReview, moveToPreviousCard, currentCard, cardSettings]);

    // MC shortcuts (1-4)
    useEffect(() => {
        if (!isMultipleChoice || isRevealed || isProcessing || feedback || multipleChoiceOptions.length === 0) return;

        const handleMCKeyDown = (e) => {
            if (e.repeat) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            const keyNum = parseInt(e.key);
            if (keyNum >= 1 && keyNum <= multipleChoiceOptions.length) {
                e.preventDefault();
                const buttons = document.querySelectorAll('[data-mc-option]');
                if (buttons[keyNum - 1]) buttons[keyNum - 1].click();
            }
        };

        window.addEventListener('keydown', handleMCKeyDown);
        return () => window.removeEventListener('keydown', handleMCKeyDown);
    }, [isMultipleChoice, isRevealed, isProcessing, feedback, multipleChoiceOptions]);

    const handleFlip = useCallback(() => {
        const newFlippedState = !isFlipped;
        setIsFlipped(newFlippedState);
        if (currentCard && cardSettings.autoPlayAudio && cardSettings.audioEnabled !== false) {
            if (newFlippedState) {
                speakJapanese(currentCard, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(currentCard.id, b64, vid) : null);
            }
        }
    }, [isFlipped, currentCard, cardSettings.autoPlayAudio, cardSettings.audioEnabled, onSaveCardAudio]);

    // Swipe handlers
    const minSwipeDistance = 50;

    const onTouchStart = (e) => {
        if (reviewMode !== 'flashcard') return;
        setTouchEnd(null);
        setTouchStart(e.targetTouches[0].clientX);
    };

    const onTouchMove = (e) => {
        if (reviewMode !== 'flashcard' || !touchStart) return;
        const currentTouch = e.targetTouches[0].clientX;
        setTouchEnd(currentTouch);
        const diff = currentTouch - touchStart;
        const maxOffset = 200;
        setSwipeOffset(Math.max(-maxOffset, Math.min(maxOffset, diff)));
    };

    const onTouchEnd = () => {
        if (reviewMode !== 'flashcard' || !touchStart) {
            setTouchStart(null);
            setTouchEnd(null);
            setSwipeOffset(0);
            return;
        }

        if (!touchEnd) {
            setTouchStart(null);
            setTouchEnd(null);
            setSwipeOffset(0);
            return;
        }

        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;

        if (isLeftSwipe && currentIndex < cards.length - 1) {
            setSlideDirection('left');
            setTimeout(() => {
                setIsFlipped(false);
                setIsAnimatingFlip(false);
                setCurrentIndex(currentIndex + 1);
                setSlideDirection('right');
                setTimeout(() => {
                    setSlideDirection('');
                    setTimeout(() => {
                        setIsAnimatingFlip(true);
                    }, 110);
                }, 20);
            }, 70);
        } else if (isRightSwipe && currentIndex > 0) {
            setSlideDirection('right');
            setTimeout(() => {
                setIsFlipped(false);
                setIsAnimatingFlip(false);
                setCurrentIndex(currentIndex - 1);
                setInputValue('');
                setIsRevealed(false);
                setIsLocked(false);
                setFeedback(null);
                setMessage('');
                setSlideDirection('left');
                setTimeout(() => {
                    setSlideDirection('');
                    setTimeout(() => {
                        setIsAnimatingFlip(true);
                    }, 110);
                }, 20);
            }, 70);
        } else if (currentIndex >= cards.length - 1 && isLeftSwipe) {
            handleCompleteReview();
        }

        setTouchStart(null);
        setTouchEnd(null);
        setSwipeOffset(0);
    };

    // Generate MC Options
    useEffect(() => {
        if (!currentCard || !isMultipleChoice) {
            setMultipleChoiceOptions([]);
            return;
        }

        if (!optionsRef.current[currentCardId]) {
            const formatCardOption = (c) => {
                if (!c) return '';
                const raw = c.frontWithFurigana || c.front || '';
                if (c.reading && c.reading.trim()) {
                    const base = raw.split('（')[0].trim();
                    if (base !== c.reading.trim()) {
                        return `${base}（${c.reading.trim()}）`;
                    }
                }
                return raw;
            };

            const correctAnswer = formatCardOption(currentCard);
            const currentPos = currentCard.pos;
            const targetLang = currentCard.targetLanguage || 'ja';
            const normalizedCorrect = normalizeAnswer(correctAnswer);
            const normalizedCorrectFront = normalizeAnswer(currentCard.front || '');
            const normalizedCorrectBack = normalizeAnswer(currentCard.back || '');

            const isValidCandidate = (card) => {
                if (!card || card.id === currentCard.id) return false;
                if ((card.targetLanguage || 'ja') !== targetLang) return false;
                const formatted = formatCardOption(card);
                if (!formatted || !formatted.trim()) return false;
                if (normalizeAnswer(card.front) === normalizedCorrectFront) return false;
                if (normalizeAnswer(formatted) === normalizedCorrect) return false;
                if (card.back && normalizedCorrectBack && normalizeAnswer(card.back) === normalizedCorrectBack) return false;
                return true;
            };

            const wrongOptions = [];
            const seenOptions = new Set([normalizedCorrect]);

            const tryAddCandidate = (card) => {
                const formatted = formatCardOption(card);
                const norm = normalizeAnswer(formatted);
                if (!norm || seenOptions.has(norm)) return false;
                seenOptions.add(norm);
                wrongOptions.push(formatted);
                return true;
            };

            // 1. ƯU TIÊN 1: Lấy từ các thẻ trong sổ tay hiện tại (cards / initialCards)
            const currentDeckCards = (cards || initialCards || []).filter(isValidCandidate);
            const samePosInDeck = currentPos
                ? currentDeckCards.filter(card => card.pos === currentPos)
                : [];
            const correctLength = correctAnswer.length;
            const similarLengthInDeck = currentDeckCards.filter(card =>
                Math.abs((card.front || '').length - correctLength) <= 2
            );

            let deckCandidates = [];
            if (samePosInDeck.length > 0) {
                deckCandidates.push(...shuffleArray(samePosInDeck));
            }
            if (deckCandidates.length < 3) {
                const remaining = similarLengthInDeck.filter(card => !deckCandidates.some(c => c.id === card.id));
                deckCandidates.push(...shuffleArray(remaining));
            }
            if (deckCandidates.length < 3) {
                const remaining = currentDeckCards.filter(card => !deckCandidates.some(c => c.id === card.id));
                deckCandidates.push(...shuffleArray(remaining));
            }

            for (const c of deckCandidates) {
                tryAddCandidate(c);
                if (wrongOptions.length >= 3) break;
            }

            // 2. ƯU TIÊN 2: Nếu sổ tay hiện tại không đủ 3 lựa chọn sai, gom thêm từ allCards (sổ tay khác)
            if (wrongOptions.length < 3 && allCards && allCards.length > 0) {
                const deckIds = new Set((cards || initialCards || []).map(c => c.id));
                const globalValid = allCards.filter(c => isValidCandidate(c) && !deckIds.has(c.id));

                const samePosGlobal = currentPos
                    ? globalValid.filter(card => card.pos === currentPos)
                    : [];
                const similarLengthGlobal = globalValid.filter(card =>
                    Math.abs((card.front || '').length - correctLength) <= 2
                );

                let globalCandidates = [];
                if (samePosGlobal.length > 0) {
                    globalCandidates.push(...shuffleArray(samePosGlobal));
                }
                if (globalCandidates.length < 3) {
                    const remaining = similarLengthGlobal.filter(card => !globalCandidates.some(c => c.id === card.id));
                    globalCandidates.push(...shuffleArray(remaining));
                }
                if (globalCandidates.length < 3) {
                    const remaining = globalValid.filter(card => !globalCandidates.some(c => c.id === card.id));
                    globalCandidates.push(...shuffleArray(remaining));
                }

                for (const c of globalCandidates) {
                    tryAddCandidate(c);
                    if (wrongOptions.length >= 3) break;
                }
            }

            while (wrongOptions.length < 3) {
                wrongOptions.push(`(Lựa chọn ${wrongOptions.length + 1})`);
            }

            const options = [correctAnswer, ...wrongOptions];
            const shuffledOptions = shuffleArray(options);
            optionsRef.current[currentCardId] = shuffledOptions;
        }

        setMultipleChoiceOptions(optionsRef.current[currentCardId] || []);
    }, [currentCardId, isMultipleChoice, currentCard, allCards, cards, initialCards, normalizeAnswer, reviewTestFormat]);

    useEffect(() => {
        if (cards.length > 0 && currentIndex >= cards.length && !isCompletingRef.current && !showComplete) {
            const timer = setTimeout(() => {
                handleCompleteReview();
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [cards.length, currentIndex, handleCompleteReview, failedCards.size, showComplete]);

    const handleRestart = () => {
        setCards(initialCards);
        setCurrentIndex(0);
        setFailedCards(new Set());
        failedCardsRef.current = new Set();
        sessionWrongCardIdsRef.current = new Set();
        setInputValue('');
        setIsRevealed(false);
        setIsLocked(false);
        setFeedback(null);
        setMessage('');
        setShowComplete(false);
        isCompletingRef.current = false;
        if (setId && reviewMode && !isCustomSubset) {
            const userId = getAuth().currentUser?.uid;
            resetStudyProgress(userId, setId, reviewMode);
        }
    };

    useEffect(() => {
        if (showComplete) {
            launchFanfare();
        }
    }, [showComplete]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.repeat) return;
            if (e.key === 'Enter' && isRevealed && !isProcessing) {
                if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    handleNextRef.current?.();
                    return;
                }
            }
            if (!isMultipleChoice || isRevealed || isProcessing || feedback) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            const key = parseInt(e.key);
            if (key >= 1 && key <= 4 && multipleChoiceOptions[key - 1]) {
                e.preventDefault();
                const btn = document.querySelector(`[data-mc-option="${key - 1}"]`);
                if (btn) btn.click();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isMultipleChoice, isRevealed, isProcessing, feedback, multipleChoiceOptions]);

    useEffect(() => {
        const handleCompleteKeyDown = (e) => {
            if (showComplete && e.key === 'Enter') {
                e.preventDefault();
                if (onCompleteReview) {
                    onCompleteReview(null);
                } else if (onBack) {
                    onBack();
                }
            }
        };
        window.addEventListener('keydown', handleCompleteKeyDown);
        return () => window.removeEventListener('keydown', handleCompleteKeyDown);
    }, [showComplete, onCompleteReview, onBack]);

    const displayFront = currentCard?.front || '';

    const getPrompt = () => {
        if (!currentCard) return { label: '', text: '', image: null, icon: Repeat2, color: 'text-emerald-600' };
        switch (cardReviewType) {
            case 'synonym':
                return { label: 'Từ đồng nghĩa', text: currentCard.synonym, image: currentCard.imageBase64, icon: MessageSquare, color: 'text-blue-600' };
            case 'example': {
                const wordToMask = getWordForMasking(currentCard.front);
                const readingForMask = currentCard.reading || getReadingForMasking(currentCard.front);
                const exampleLines = (currentCard.example || '').split('\n').filter(e => e.trim());
                const exampleMeaningLines = (currentCard.exampleMeaning || '').split('\n').filter(e => e.trim());
                const firstExample = exampleLines[0] || currentCard.example;
                const firstExampleMeaning = exampleMeaningLines[0] || currentCard.exampleMeaning || null;
                const maskedExample = maskWordInExample(wordToMask, firstExample, currentCard.pos, readingForMask);
                return { label: 'Điền từ còn thiếu', text: maskedExample, meaning: firstExampleMeaning, image: currentCard.imageBase64, icon: FileText, color: 'text-sky-600' };
            }
            case 'dictation':
                return { label: 'Nghe chép', text: null, image: null, icon: Headphones, color: 'text-emerald-600' };
            default:
                return { label: 'Ý nghĩa (Mặt sau)', text: formatMultipleMeanings(currentCard.back), image: currentCard.imageBase64, icon: Repeat2, color: 'text-emerald-600' };
        }
    };

    const promptInfo = getPrompt();

    const checkAnswer = async () => {
        if (isProcessingRef.current) return;
        isProcessingRef.current = true;

        const userAnswer = normalizeAnswer(inputValue);
        let isCorrect = false;

        const rawFront = currentCard.front || '';
        const kanjiPart = rawFront.split('（')[0].split('(')[0].trim();
        const kanaPartMatch = rawFront.match(/（([^）]+)）/) || rawFront.match(/\(([^)]+)\)/);
        const kanaPart = kanaPartMatch ? kanaPartMatch[1].trim() : '';
        const readings = extractReadings(currentCard);
        const normalizedReadings = readings.map(r => toHiragana(normalizeAnswer(r))).filter(Boolean);

        const normalizedKanji = toHiragana(normalizeAnswer(kanjiPart));
        const normalizedKana = toHiragana(normalizeAnswer(kanaPart));
        const normalizedFull = toHiragana(normalizeAnswer(rawFront));
        const normalizedUser = toHiragana(userAnswer);

        if (inputMode === 'reading' || cardReviewType === 'dictation' || cardReviewType === 'example') {
            isCorrect = normalizedUser === normalizedKanji ||
                (kanaPart && normalizedUser === normalizedKana) ||
                normalizedUser === normalizedFull ||
                normalizedReadings.includes(normalizedUser);

            if (!isCorrect && currentCard.pos === 'adj_na') {
                const buildAdjNa = (val) => {
                    if (!val) return [];
                    if (val.endsWith('な')) {
                        return [val, val.slice(0, -1)];
                    } else {
                        return [val, val + 'な'];
                    }
                };
                const accepted = new Set([
                    ...buildAdjNa(normalizedKanji),
                    ...(kanaPart ? buildAdjNa(normalizedKana) : []),
                    ...buildAdjNa(normalizedFull),
                    ...normalizedReadings.flatMap(r => buildAdjNa(r))
                ]);
                isCorrect = accepted.has(normalizedUser);
            }
        } else {
            const userAnswerNormalized = normalizeVietnamese(inputValue);
            const userTelexNormalized = normalizeVietnamese(decodeTelex(inputValue));

            const rawMeanings = (currentCard.back || '').split(/[,;，；\n/|~～〜\u301C\uFF5E]+/);
            const meanings = rawMeanings.map(m => normalizeVietnamese(m.replace(/^\d+\.\s*/, '').trim())).filter(m => m.length > 0);

            isCorrect = meanings.some(meaning => {
                if (!meaning) return false;
                if (userAnswerNormalized === meaning || userTelexNormalized === meaning) return true;
                if (userAnswerNormalized.includes(meaning) || userTelexNormalized.includes(meaning)) return true;
                if (userAnswerNormalized.length >= 3 && meaning.includes(userAnswerNormalized)) return true;
                if (userTelexNormalized.length >= 3 && meaning.includes(userTelexNormalized)) return true;
                return false;
            });

            if (!isCorrect) {
                isCorrect = normalizedUser === normalizedKanji ||
                    (kanaPart && normalizedUser === normalizedKana) ||
                    normalizedUser === normalizedFull ||
                    normalizedReadings.includes(normalizedUser);
            }
        }

        const cardKey = `${currentCard.id}-${cardReviewType}`;
        const hasFailedBefore = failedCards.has(cardKey);

        try {
            if (isCorrect) {
                if (awardXP) awardXP(15);
                if (hasFailedBefore) {
                    failedCardsRef.current.delete(cardKey);
                    setFailedCards(new Set(failedCardsRef.current));
                }
                setIsProcessing(true);
                setFeedback('correct');
                setLastWrongInput('');
                setWrongAttemptCount(0);
                setMessage(hasFailedBefore ? `Chính xác! ${displayFront} - Đã hoàn thành!` : `Chính xác! ${displayFront}`);
                setIsRevealed(true);
                setIsLocked(false);
                flashCorrect();
                playCorrectSound();
                celebrateCorrectAnswer();

                if (reviewAudioEnabled) {
                    speakJapanese(currentCard, null,
                        onSaveCardAudio && isMountedRef.current ? (b64, vid) => {
                            if (isMountedRef.current && !audioAbortRef.current && onSaveCardAudio) {
                                onSaveCardAudio(currentCard.id, b64, vid).catch(e => {
                                    console.warn('⚠️ Failed to persist audio:', e.message);
                                });
                            }
                        } : null
                    ).catch(e => console.warn('⚠️ Audio playback error (continuing):', e.message));
                }

                await new Promise(resolve => setTimeout(resolve, 700));
                await moveToNextCard(true);
            } else {
                sessionWrongCardIdsRef.current.add(currentCard.id);
                failedCardsRef.current.add(cardKey);
                setFailedCards(new Set(failedCardsRef.current));
                setFeedback('incorrect');
                const correctAns = (inputMode === 'reading' || cardReviewType === 'dictation' || cardReviewType === 'example') ? displayFront : currentCard.back;
                const nuanceText = currentCard.nuance ? ` (${currentCard.nuance})` : '';
                setMessage(`Đáp án đúng: ${correctAns}${nuanceText}`);
                setIsRevealed(true);
                setIsLocked(true);
                if ((cardReviewType === 'back' || cardReviewType === 'dictation' || cardReviewType === 'example') && !isMultipleChoice) {
                    setLastWrongInput(inputValue.trim());
                    setWrongAttemptCount(1);
                    setInputValue('');
                    setNeedsRetype(true);
                }
                playIncorrectSound();

                if (reviewAudioEnabled) {
                    setTimeout(() => {
                        if (isMountedRef.current && !audioAbortRef.current) {
                            speakJapanese(currentCard, null,
                                onSaveCardAudio && isMountedRef.current ? (b64, vid) => {
                                    if (isMountedRef.current && !audioAbortRef.current && onSaveCardAudio) {
                                        onSaveCardAudio(currentCard.id, b64, vid).catch(e => {
                                            console.warn('⚠️ Failed to persist audio:', e.message);
                                        });
                                    }
                                } : null
                            ).catch(e => {
                                console.warn('⚠️ Audio playback error:', e.message);
                            });
                        }
                    }, 500);
                }

                setCards(prevCards => {
                    return prevCards.map(card => {
                        if (card.id === currentCard.id) {
                            const updatedCard = { ...card };
                            if (cardReviewType === 'back') {
                                updatedCard.correctStreak_back = 0;
                            } else if (cardReviewType === 'synonym') {
                                updatedCard.correctStreak_synonym = 0;
                            } else if (cardReviewType === 'example') {
                                updatedCard.correctStreak_example = 0;
                            } else if (cardReviewType === 'dictation') {
                                updatedCard.correctStreak_dictation = 0;
                            }
                            return updatedCard;
                        }
                        return card;
                    });
                });

                try {
                    const action = reviewMode === 'synonym' ? 'synonym_practice' : 'review';
                    await onUpdateCard(currentCard.id, false, cardReviewType, action, getResponseTime());
                } catch (error) {
                    console.error('Error updating card:', error);
                }
                isProcessingRef.current = false;
            }
        } catch (error) {
            console.error('Error in checkAnswer:', error);
            isProcessingRef.current = false;
            setIsProcessing(false);
            setFeedback(null);
            setIsRevealed(false);
            setIsLocked(false);
        }
    };

    const moveToNextCard = async (shouldUpdateStreak) => {
        if (shouldUpdateStreak && !sessionWrongCardIdsRef.current.has(currentCard.id)) {
            const action = reviewMode === 'synonym' ? 'synonym_practice' : 'review';
            onUpdateCard(currentCard.id, true, cardReviewType, action, getResponseTime()).catch(error => {
                console.error('Error updating card:', error);
            });

            setCards(prevCards => {
                return prevCards.map(card => {
                    if (card.id === currentCard.id) {
                        const updatedCard = { ...card };
                        if (cardReviewType === 'back') {
                            updatedCard.correctStreak_back = (card.correctStreak_back || 0) + 1;
                        } else if (cardReviewType === 'synonym') {
                            updatedCard.correctStreak_synonym = (card.correctStreak_synonym || 0) + 1;
                        } else if (cardReviewType === 'example') {
                            updatedCard.correctStreak_example = (card.correctStreak_example || 0) + 1;
                        } else if (cardReviewType === 'dictation') {
                            updatedCard.correctStreak_dictation = (card.correctStreak_dictation || 0) + 1;
                        }
                        return updatedCard;
                    }
                    return card;
                });
            });
        }

        const nextIndex = currentIndex + 1;
        if (nextIndex < cards.length) {
            if (reviewMode === 'flashcard') {
                setSlideDirection('left');
                setTimeout(() => {
                    setCurrentIndex(nextIndex);
                    setInputValue('');
                    setLastWrongInput('');
                    setWrongAttemptCount(0);
                    setIsRevealed(false);
                    setIsLocked(false);
                    setFeedback(null);
                    setMessage('');
                    setNeedsRetype(false);
                    setIsProcessing(false);
                    isProcessingRef.current = false;
                    setSlideDirection('right');
                    setTimeout(() => {
                        setSlideDirection('');
                        if (cardReviewType === 'back' && !isMultipleChoice && inputRef.current && !isMobileDevice()) {
                            setTimeout(() => inputRef.current?.focus(), 100);
                        }
                    }, 110);
                }, 70);
            } else {
                setCurrentIndex(nextIndex);
                setInputValue('');
                setLastWrongInput('');
                setWrongAttemptCount(0);
                setIsRevealed(false);
                setIsLocked(false);
                setFeedback(null);
                setMessage('');
                setNeedsRetype(false);
                setIsProcessing(false);
                isProcessingRef.current = false;
                if ((cardReviewType === 'back' || cardReviewType === 'dictation' || cardReviewType === 'example') && !isMultipleChoice && inputRef.current && !isMobileDevice()) {
                    setTimeout(() => inputRef.current?.focus(), 100);
                }
            }
        } else {
            await new Promise(resolve => setTimeout(resolve, 100));
            handleCompleteReview();
        }
    };

    const handleNext = () => {
        if (isProcessing) return;
        setIsProcessing(true);
        if (feedback === 'correct') {
            moveToNextCard(true);
        } else if (feedback === 'incorrect' && !needsRetype) {
            moveToNextCard(false);
        } else {
            setIsProcessing(false);
        }
    };
    useEffect(() => {
        handleNextRef.current = handleNext;
    });

    const handleRetypeSubmit = async () => {
        if (!needsRetype || isProcessingRef.current) return;
        const trimmedInput = inputValue.trim();
        if (!trimmedInput) return;
        isProcessingRef.current = true;
        const retypeAns = normalizeAnswer(trimmedInput);
        let isRetypeCorrect = false;

        const rawFront = currentCard.front || '';
        const kanjiPart = rawFront.split('（')[0].split('(')[0].trim();
        const kanaPartMatch = rawFront.match(/（([^）]+)）/) || rawFront.match(/\(([^)]+)\)/);
        const kanaPart = kanaPartMatch ? kanaPartMatch[1].trim() : '';
        const readings = extractReadings(currentCard);
        const normalizedReadings = readings.map(r => toHiragana(normalizeAnswer(r))).filter(Boolean);

        const normalizedKanji = toHiragana(normalizeAnswer(kanjiPart));
        const normalizedKana = toHiragana(normalizeAnswer(kanaPart));
        const normalizedFull = toHiragana(normalizeAnswer(rawFront));
        const normalizedRetype = toHiragana(retypeAns);

        if (inputMode === 'reading' || cardReviewType === 'dictation' || cardReviewType === 'example') {
            isRetypeCorrect = normalizedRetype === normalizedKanji ||
                (kanaPart && normalizedRetype === normalizedKana) ||
                normalizedRetype === normalizedFull ||
                normalizedReadings.includes(normalizedRetype);

            if (!isRetypeCorrect && currentCard.pos === 'adj_na') {
                const buildAdjNa = (val) => {
                    if (!val) return [];
                    if (val.endsWith('な')) {
                        return [val, val.slice(0, -1)];
                    } else {
                        return [val, val + 'な'];
                    }
                };
                const accepted = new Set([
                    ...buildAdjNa(normalizedKanji),
                    ...(kanaPart ? buildAdjNa(normalizedKana) : []),
                    ...buildAdjNa(normalizedFull),
                    ...normalizedReadings.flatMap(r => buildAdjNa(r))
                ]);
                isRetypeCorrect = accepted.has(normalizedRetype);
            }
        } else {
            const userAnswerNorm = normalizeVietnamese(trimmedInput);
            const userTelexNorm = normalizeVietnamese(decodeTelex(trimmedInput));
            const rawMeanings = (currentCard.back || '').split(/[,;，；\n/|~～〜\u301C\uFF5E]+/);
            const meanings = rawMeanings.map(m => normalizeVietnamese(m.replace(/^\d+\.\s*/, '').trim())).filter(m => m.length > 0);
            isRetypeCorrect = meanings.some(meaning => {
                if (!meaning) return false;
                if (userAnswerNorm === meaning || userTelexNorm === meaning) return true;
                if (userAnswerNorm.includes(meaning) || userTelexNorm.includes(meaning)) return true;
                if (userAnswerNorm.length >= 3 && meaning.includes(userAnswerNorm)) return true;
                if (userTelexNorm.length >= 3 && meaning.includes(userTelexNorm)) return true;
                return false;
            });
            if (!isRetypeCorrect) {
                isRetypeCorrect = normalizedRetype === normalizedKanji ||
                    (kanaPart && normalizedRetype === normalizedKana) ||
                    normalizedRetype === normalizedFull ||
                    normalizedReadings.includes(normalizedRetype);
            }
        }

        if (isRetypeCorrect) {
            setNeedsRetype(false);
            setLastWrongInput('');
            setWrongAttemptCount(0);
            setFeedback('correct');
            setMessage('Đúng rồi! Tiếp tục nào...');
            flashCorrect();
            playCorrectSound();
            setIsProcessing(true);
            await new Promise(resolve => setTimeout(resolve, 700));
            await moveToNextCard(false);
        } else {
            setFeedback('incorrect');
            setLastWrongInput(trimmedInput);
            setWrongAttemptCount(prev => prev + 1);
            setMessage(`Chưa đúng! Hãy nhập: ${(inputMode === 'reading' || cardReviewType === 'dictation' || cardReviewType === 'example') ? displayFront : currentCard.back}`);
            setInputValue('');
            playIncorrectSound();
            isProcessingRef.current = false;
            setTimeout(() => {
                inputRef.current?.focus();
            }, 80);
        }
    };

    const handleSkipRetype = () => {
        if (!needsRetype || isProcessingRef.current) return;
        setNeedsRetype(false);
        setLastWrongInput('');
        setWrongAttemptCount(0);
        setIsProcessing(true);
        moveToNextCard(false);
    };

    const handleMultipleChoiceClick = async (option) => {
        if (isRevealed || isProcessing || feedback) return;
        setSelectedAnswer(option);

        const correctFormatted = currentCard.reading && currentCard.reading.trim()
            ? `${(currentCard.frontWithFurigana || currentCard.front || '').split('（')[0].trim()}（${currentCard.reading.trim()}）`
            : (currentCard.frontWithFurigana || currentCard.front);

        const isCorrect = option === correctFormatted || option === (currentCard.frontWithFurigana || currentCard.front);
        const cardKey = `${currentCard.id}-${cardReviewType}`;
        const hasFailedBefore = failedCards.has(cardKey);

        setIsProcessing(true);

        try {
            if (isCorrect) {
                if (hasFailedBefore) {
                    failedCardsRef.current.delete(cardKey);
                    setFailedCards(new Set(failedCardsRef.current));
                    setFeedback('correct');
                    setMessage(`Chính xác! ${displayFront} - Đã hoàn thành!`);
                } else {
                    setFeedback('correct');
                    setMessage(`Chính xác! ${displayFront}`);
                }
                flashCorrect();
                playCorrectSound();
                celebrateCorrectAnswer();
            } else {
                sessionWrongCardIdsRef.current.add(currentCard.id);
                failedCardsRef.current.add(cardKey);
                setFailedCards(new Set(failedCardsRef.current));
                setFeedback('incorrect');
                setMessage(`Đáp án đúng: ${displayFront}`);
                playIncorrectSound();

                setCards(prevCards => {
                    return prevCards.map(card => {
                        if (card.id === currentCard.id) {
                            const updatedCard = { ...card };
                            if (cardReviewType === 'back') {
                                updatedCard.correctStreak_back = 0;
                            } else if (cardReviewType === 'synonym') {
                                updatedCard.correctStreak_synonym = 0;
                            } else if (cardReviewType === 'example') {
                                updatedCard.correctStreak_example = 0;
                            }
                            return updatedCard;
                        }
                        return card;
                    });
                });

                try {
                    const action = reviewMode === 'synonym' ? 'synonym_practice' : 'review';
                    await onUpdateCard(currentCard.id, false, cardReviewType, action, getResponseTime());
                } catch (error) {
                    console.error('Error updating card:', error);
                }
            }

            setIsRevealed(true);
            if (isCorrect) {
                if (reviewAudioEnabled) {
                    speakJapanese(currentCard, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(currentCard.id, b64, vid) : null)
                        .catch(e => console.warn('⚠️ Audio error:', e.message));
                }
                await new Promise(resolve => setTimeout(resolve, 700));
                await moveToNextCard(true);
            } else {
                if (reviewAudioEnabled) {
                    setTimeout(() => {
                        speakJapanese(currentCard, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(currentCard.id, b64, vid) : null)
                            .catch(e => console.warn('⚠️ Audio error:', e.message));
                    }, 500);
                }
                isProcessingRef.current = false;
                setIsProcessing(false);
            }
        } catch (error) {
            console.error('Error in MC handler:', error);
            setIsProcessing(false);
            setIsRevealed(false);
            setFeedback(null);
            setSelectedAnswer(null);
        }
    };

    const progress = Math.round(((currentIndex) / (cards.length || 1)) * 100);

    return {
        cards, setCards, currentIndex, setCurrentIndex, currentCard, cardReviewType,
        isMultipleChoice, displayFront, promptInfo, progress, inputValue, setInputValue,
        isRevealed, setIsRevealed, isLocked, setIsLocked, message, setMessage,
        feedback, setFeedback, isProcessing, setIsProcessing, isFlipped, setIsFlipped,
        isAnimatingFlip, setIsAnimatingFlip, slideDirection, setSlideDirection,
        cardSettings, setCardSettings, showSettingsMenu, setShowSettingsMenu,
        showNuancePopup, setShowNuancePopup, touchStart, touchEnd, swipeOffset,
        selectedAnswer, setSelectedAnswer, multipleChoiceOptions, setMultipleChoiceOptions,
        failedCards, setFailedCards, showComplete, setShowComplete, needsRetype, setNeedsRetype,
        lastWrongInput, wrongAttemptCount, handleSkipRetype,
        hintCount, setHintCount, blurVietnamese, setBlurVietnamese, revealedMeanings, setRevealedMeanings,
        inputMode, setInputMode, inputRef, showSettings, setShowSettings, reviewAudioEnabled,
        setReviewAudioEnabled, exampleTestFormat, setExampleTestFormat, exampleFuriganaEnabled,
        setExampleFuriganaEnabled, exampleVietnameseEnabled, setExampleVietnameseEnabled,
        meaningFuriganaEnabled, setMeaningFuriganaEnabled, meaningHanvietEnabled,
        setMeaningHanvietEnabled, synonymFuriganaEnabled, setSynonymFuriganaEnabled,
        synonymVietnameseEnabled, setSynonymVietnameseEnabled, reviewTestFormat,
        setReviewTestFormat, isEnglishMode, handleFlip, onTouchStart, onTouchMove, onTouchEnd,
        moveToPreviousCard, handleCompleteReview, handleRestart, checkAnswer, moveToNextCard,
        handleNext, handleRetypeSubmit, handleMultipleChoiceClick
    };
};
