import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { collection, query, onSnapshot, doc, setDoc, deleteDoc, writeBatch, increment } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { getSafeLocalDateString, calculateAccurateStreak } from '../utils/streakHelper';

const getLocalDateString = (d = new Date()) => getSafeLocalDateString(d);
import { showToast } from '../utils/toast';
import { cleanFirestoreData } from '../utils/firestoreHelpers';
import { isVocabCardDue, calculateAnkiSRS, getLearnAheadLimitMs } from '../utils/srs';
import { isEnglishCard } from '../utils/englishVocab';
import { getCachedVocabSrsMap, updateCachedVocabSrs, mergeCachedVocabSrs, recordPendingVocabSync, removePendingVocabSync, getPendingVocabSyncMap } from '../utils/vocabSrsCache';
import { aiAssistVocab, extractVocabFromImage } from '../utils/aiProvider';
import { POINTS } from '../utils/scoring';

export const useAppVocab = ({ authReady, userId, dailyActivityLogs, savedStreak = 0, savedLastStudyDate = null }) => {
    const [allCards, setAllCards] = useState(() => {
        try {
            const cached = localStorage.getItem('quizki_cached_vocab_list');
            if (cached) {
                // Free up megabytes of localStorage space immediately
                localStorage.removeItem('quizki_cached_vocab_list');
            }
            const initial = cached ? JSON.parse(cached) : [];
            if (userId && initial.length > 0) {
                return mergeCachedVocabSrs(userId, initial).mergedCards;
            }
            return initial;
        } catch (_) {
            return [];
        }
    });
    const [isLoading, setIsLoading] = useState(() => allCards.length === 0);
    const [loadedUserId, setLoadedUserId] = useState(null);

    const allCardsRef = useRef(allCards);
    useEffect(() => {
        allCardsRef.current = allCards;
    }, [allCards]);

    // Serialize Firestore writes per cardId so Undo never races with an earlier Rating write
    const cardWriteSeqRef = useRef({});
    const cardWriteChainRef = useRef({});

    const vocabCollectionPath = useMemo(() => {
        if (!userId) return null;
        return `artifacts/${appId}/users/${userId}/vocabulary`;
    }, [userId]);

    // Firestore listener for User Vocabulary (allCards)
    useEffect(() => {
        if (!authReady) return;
        if (!vocabCollectionPath) {
            setAllCards([]);
            setLoadedUserId(null);
            setIsLoading(false);
            return;
        }

        if (allCardsRef.current.length === 0) {
            setIsLoading(true);
        }

        let settled = false;
        const safetyTimer = setTimeout(() => {
            if (!settled) {
                settled = true;
                setLoadedUserId(userId);
                setIsLoading(false);
            }
        }, 12000);

        const q = query(collection(db, vocabCollectionPath));
        const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
            // After clearing storage, IndexedDB cache emits an empty cached snapshot in ~10ms
            // before server data arrives. Keep loading indicator active until server responds!
            const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
            if (snapshot.metadata?.fromCache && snapshot.empty && isOnline && !settled) {
                return;
            }
            const fetchedCards = [];
            snapshot.forEach((docSnap) => {
                fetchedCards.push({ ...docSnap.data(), id: docSnap.id });
            });
            const { mergedCards } = mergeCachedVocabSrs(userId, fetchedCards);
            setAllCards(mergedCards);
            settled = true;
            clearTimeout(safetyTimer);
            setLoadedUserId(userId);
            setIsLoading(false);
        }, (error) => {
            console.error("Lỗi tải danh sách từ vựng:", error);
            settled = true;
            clearTimeout(safetyTimer);
            setLoadedUserId(userId);
            setIsLoading(false);
        });

        // Optimistic instant merge when completing a Roadmap lesson
        const handleRoadmapVocabAdded = (e) => {
            const added = e?.detail?.cards;
            if (!Array.isArray(added) || added.length === 0) return;
            setAllCards(prev => {
                const map = new Map();
                prev.forEach(c => { if (c?.id) map.set(String(c.id), c); });
                added.forEach(c => { if (c?.id) map.set(String(c.id), { ...(map.get(String(c.id)) || {}), ...c }); });
                return Array.from(map.values());
            });
        };
        window.addEventListener('quizki-roadmap-vocab-added', handleRoadmapVocabAdded);

        return () => {
            clearTimeout(safetyTimer);
            unsubscribe();
            window.removeEventListener('quizki-roadmap-vocab-added', handleRoadmapVocabAdded);
        };
    }, [authReady, vocabCollectionPath, userId]);

    // One-time flush of any leftover pending review items from previous session
    const hasFlushedPendingRef = useRef(false);
    useEffect(() => {
        if (!authReady || !userId || !vocabCollectionPath || hasFlushedPendingRef.current) return;
        hasFlushedPendingRef.current = true;

        const pendingMap = getPendingVocabSyncMap(userId);
        const pendingIds = Object.keys(pendingMap);
        if (pendingIds.length > 0) {
            pendingIds.forEach(async (id) => {
                try {
                    const patch = pendingMap[id];
                    if (patch) {
                        const cleanPatch = { ...patch };
                        delete cleanPatch._pendingTime;
                        const cardRef = doc(collection(db, vocabCollectionPath), id);
                        await setDoc(cardRef, cleanFirestoreData({ ...cleanPatch, updatedAt: Date.now() }), { merge: true });
                        removePendingVocabSync(userId, id);
                    }
                } catch (_) {}
            });
        }
    }, [authReady, userId, vocabCollectionPath]);

    // Mobile lifecycle safety: when app is minimized or hidden, immediately flush any pending updates
    useEffect(() => {
        if (!userId || !vocabCollectionPath) return;

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                const pendingMap = getPendingVocabSyncMap(userId);
                const pendingIds = Object.keys(pendingMap);
                if (pendingIds.length > 0) {
                    pendingIds.forEach(id => {
                        try {
                            const patch = pendingMap[id];
                            if (patch) {
                                const cleanPatch = { ...patch };
                                delete cleanPatch._pendingTime;
                                const cardRef = doc(collection(db, vocabCollectionPath), id);
                                setDoc(cardRef, cleanFirestoreData({ ...cleanPatch, updatedAt: Date.now() }), { merge: true })
                                    .then(() => removePendingVocabSync(userId, id))
                                    .catch(() => {});
                            }
                        } catch (_) {}
                    });
                }
            }
        };

        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handleVisibilityChange);
        return () => {
            window.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pagehide', handleVisibilityChange);
        };
    }, [userId, vocabCollectionPath]);

    const dueCounts = useMemo(() => {
        const now = Date.now();
        const threshold = now + getLearnAheadLimitMs();
        let back = 0, synonym = 0, example = 0, dictation = 0;
        allCards.forEach(c => {
            if (isVocabCardDue(c, 'back', threshold)) back++;
            if (isVocabCardDue(c, 'synonym', threshold)) synonym++;
            if (isVocabCardDue(c, 'example', threshold)) example++;
            if (isVocabCardDue(c, 'dictation', threshold)) dictation++;
        });
        return { back, synonym, example, dictation, total: back + synonym + example + dictation };
    }, [allCards]);

    const memoryStats = useMemo(() => {
        let total = allCards.length;
        let mastered = 0;
        let learning = 0;
        allCards.forEach(c => {
            const isBackMastered = (c.correctStreak_back || 0) >= 5;
            if (isBackMastered) mastered++;
            else if (c.intervalIndex_back >= 0 || c.lastReviewed_back) learning++;
        });
        const newCount = Math.max(0, total - mastered - learning);
        return { total, mastered, learning, newCount };
    }, [allCards]);

    const calculatedStreak = useMemo(() => {
        if (!userId) return 0;
        return calculateAccurateStreak({
            dailyActivityLogs,
            allCards,
            savedStreak,
            savedLastStudyDate,
            userId
        });
    }, [dailyActivityLogs, allCards, savedStreak, savedLastStudyDate, userId]);

    const handleUpdateCard = useCallback(async (cardId, isCorrectOrData, mode, action, responseTime) => {
        if (!cardId) return;

        let updatedFields = {};
        let newMasteryState = null;

        if (typeof isCorrectOrData === 'object' && isCorrectOrData !== null) {
            updatedFields = isCorrectOrData;
            if (isCorrectOrData.masteryState) {
                newMasteryState = isCorrectOrData.masteryState;
            }
        } else if (typeof mode === 'object' && mode !== null) {
            // Trường hợp gọi onUpdateCard(cardId, 'all', updates)
            updatedFields = mode;
            if (mode.masteryState) {
                newMasteryState = mode.masteryState;
            }
        } else if (typeof isCorrectOrData === 'string' && typeof mode !== 'undefined') {
            // Trường hợp gọi onUpdateCard(cardId, 'front', 'newValue')
            updatedFields = { [isCorrectOrData]: mode };
        } else {
            const isCorrect = Boolean(isCorrectOrData);
            const currentCard = (allCardsRef.current || allCards).find(c => String(c.id) === String(cardId));
            const currentMastery = currentCard?.masteryState || 'not_learned';

            // 1. Chế độ Học tập (StudyScreen) giữ logic 2 giai đoạn riêng biệt (Trắc nghiệm + Tự luận):
            // - Đúng cả trắc nghiệm & tự luận không sai -> Nhảy 2 bậc từ chưa học lên đã nhớ (memorized)
            // - Có 1 trong 2 bị sai (hoặc làm sai trong quá trình học) -> Ở mức đang học (learning)
            if (action === 'study_written_promote') {
                newMasteryState = 'memorized';
            } else if (action === 'study_mc') {
                if (!isCorrect) {
                    newMasteryState = 'learning';
                } else {
                    newMasteryState = (currentMastery === 'memorized') ? 'memorized' : 'learning';
                }
            } else if (action === 'study_written') {
                newMasteryState = 'learning';
            } else if (action === 'memorized') {
                newMasteryState = 'memorized';
            } else if (action === 'learning') {
                newMasteryState = 'learning';
            } else if (action === 'not_learned') {
                newMasteryState = 'not_learned';
            } else {
                // 2. Tất cả các chế độ khác (Thẻ ghi nhớ, Nghe chép, Nhập ý nghĩa, Câu ví dụ, Đồng nghĩa, Ôn tập):
                // Tăng 1 mức khi làm đúng, Giảm 1 mức khi làm sai
                if (isCorrect) {
                    if (currentMastery === 'not_learned') {
                        newMasteryState = 'learning';
                    } else if (currentMastery === 'learning') {
                        newMasteryState = 'memorized';
                    } else {
                        newMasteryState = 'memorized';
                    }
                } else {
                    if (currentMastery === 'memorized') {
                        newMasteryState = 'learning';
                    } else if (currentMastery === 'learning') {
                        newMasteryState = 'not_learned';
                    } else {
                        newMasteryState = 'not_learned';
                    }
                }
            }
            updatedFields = {
                masteryState: newMasteryState,
                lastStudied: Date.now()
            };
        }

        const patchToSave = {
            ...updatedFields,
            ...(newMasteryState ? { masteryState: newMasteryState } : {})
        };

        const safeCardId = String(cardId);
        const nextSeq = (cardWriteSeqRef.current[safeCardId] || 0) + 1;
        cardWriteSeqRef.current[safeCardId] = nextSeq;
        const isRevert = Boolean(updatedFields?._isSrsRevert);
        if (patchToSave._isSrsRevert !== undefined) {
            delete patchToSave._isSrsRevert;
        }

        if (userId) {
            updateCachedVocabSrs(userId, safeCardId, patchToSave);
            recordPendingVocabSync(userId, safeCardId, patchToSave, isRevert);
        }

        setAllCards(prevCards => {
            return prevCards.map(card => {
                if (String(card.id) === safeCardId) {
                    return {
                        ...card,
                        ...patchToSave
                    };
                }
                return card;
            });
        });

        if (userId && vocabCollectionPath) {
            const prevChain = cardWriteChainRef.current[safeCardId] || Promise.resolve();
            const writePromise = prevChain.catch(() => {}).then(async () => {
                if (!isRevert && cardWriteSeqRef.current[safeCardId] !== nextSeq) {
                    return;
                }
                try {
                    const cardRef = doc(collection(db, vocabCollectionPath), safeCardId);
                    const firestoreData = cleanFirestoreData({
                        ...patchToSave,
                        updatedAt: Date.now()
                    });
                    await setDoc(cardRef, firestoreData, { merge: true });
                    if (userId && cardWriteSeqRef.current[safeCardId] === nextSeq) {
                        removePendingVocabSync(userId, safeCardId);
                    }
                } catch (err) {
                    console.warn('⚠️ Failed to persist card mastery state to Firestore:', err);
                }
            });
            cardWriteChainRef.current[safeCardId] = writePromise;
            await writePromise;
        }

        // Tự động ghi nhận hoạt động học tập hàng ngày (dailyActivity) khi học thẻ flashcard / trắc nghiệm / tự luận
        if (userId && db && appId && updatedFields.lastStudied) {
            try {
                const todayStr = getSafeLocalDateString();
                const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
                const studiedCard = (allCardsRef.current || allCards).find(c => String(c.id) === safeCardId);
                const activeLangEn = studiedCard
                    ? isEnglishCard(studiedCard, false)
                    : (typeof localStorage !== 'undefined' && localStorage.getItem('quizki_target_language') === 'en');
                setDoc(activityRef, {
                    cardsReviewed: increment(1),
                    reviewsDone: increment(1),
                    ...(activeLangEn ? { enReviewsDone: increment(1) } : { jaReviewsDone: increment(1) }),
                    lastUpdated: Date.now()
                }, { merge: true }).catch(() => {});
            } catch (_) {}
        }
    }, [userId, vocabCollectionPath, setAllCards, allCards]);

    const handleAddCard = useCallback(async (newCard) => {
        if (!newCard) return false;
        const cardId = newCard.id ? String(newCard.id) : `card_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const cardData = {
            ...newCard,
            id: cardId,
            srsEnabled: newCard.srsEnabled !== undefined ? newCard.srsEnabled : true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            masteryState: newCard.masteryState || 'not_learned'
        };
        delete cardData.isNew;
        setAllCards(prevCards => [cardData, ...prevCards]);
        if (userId && vocabCollectionPath) {
            try {
                const cardRef = doc(db, vocabCollectionPath, String(cardId));
                await setDoc(cardRef, cleanFirestoreData(cardData));

                const todayStr = getLocalDateString();
                const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
                const addedIsEn = isEnglishCard(cardData, false);
                setDoc(activityRef, {
                    newWordsAdded: increment(1),
                    ...(addedIsEn ? { enWordsAdded: increment(1) } : { jaWordsAdded: increment(1) }),
                    lastUpdated: Date.now()
                }, { merge: true }).catch(() => {});
            } catch (err) {
                console.warn('⚠️ Failed to persist new card to Firestore:', err);
            }
        }
        return true;
    }, [userId, vocabCollectionPath, setAllCards]);

    const handleDeleteCard = useCallback(async (cardId) => {
        if (!cardId) return;
        const safeCardId = String(cardId);
        setAllCards(prevCards => prevCards.filter(c => String(c.id) !== safeCardId));
        if (userId && vocabCollectionPath) {
            try {
                const cardRef = doc(db, vocabCollectionPath, safeCardId);
                await deleteDoc(cardRef);
            } catch (err) {
                console.warn('⚠️ Failed to delete card from Firestore:', err);
            }
        }
    }, [userId, vocabCollectionPath, setAllCards]);

    const handleDeleteCards = useCallback(async (cardIds) => {
        if (!cardIds || !cardIds.length) return;
        const idStrings = cardIds.map(id => String(id));
        const idSet = new Set(idStrings);
        setAllCards(prevCards => prevCards.filter(c => !idSet.has(String(c.id))));
        if (userId && vocabCollectionPath) {
            try {
                const BATCH_SIZE = 450;
                for (let i = 0; i < idStrings.length; i += BATCH_SIZE) {
                    const chunk = idStrings.slice(i, i + BATCH_SIZE);
                    const batch = writeBatch(db);
                    chunk.forEach(id => {
                        const cardRef = doc(db, vocabCollectionPath, id);
                        batch.delete(cardRef);
                    });
                    await batch.commit();
                }
            } catch (err) {
                console.warn('⚠️ Failed to batch delete cards from Firestore:', err);
            }
        }
    }, [userId, vocabCollectionPath, setAllCards]);

    const handleSaveChanges = useCallback(async (cardIdOrData, updatedData) => {
        let realCardId = null;
        let patchData = {};

        if (typeof cardIdOrData === 'object' && cardIdOrData !== null) {
            realCardId = cardIdOrData.id || cardIdOrData.cardId;
            const { id, cardId, ...rest } = cardIdOrData;
            patchData = updatedData ? { ...rest, ...updatedData } : rest;
        } else {
            realCardId = cardIdOrData;
            patchData = updatedData || {};
        }

        if (!realCardId) return;

        const safeCardId = String(realCardId);

        if (userId) {
            updateCachedVocabSrs(userId, safeCardId, patchData);
            recordPendingVocabSync(userId, safeCardId, patchData);
        }

        setAllCards(prevCards => {
            return prevCards.map(c => {
                if (String(c.id) === safeCardId) {
                    return { ...c, ...patchData, updatedAt: Date.now() };
                }
                return c;
            });
        });

        if (userId && vocabCollectionPath) {
            try {
                const cardRef = doc(collection(db, vocabCollectionPath), safeCardId);
                await setDoc(cardRef, cleanFirestoreData({ ...patchData, updatedAt: Date.now() }), { merge: true });
                if (userId) {
                    removePendingVocabSync(userId, safeCardId);
                }
            } catch (err) {
                console.warn('⚠️ Failed to persist card changes to Firestore:', err);
            }
        }
    }, [userId, vocabCollectionPath, setAllCards]);

    const handleGeminiAssist = useCallback(async (frontText, contextPos = '', contextLevel = '', contextMeaning = '', targetLanguage = 'ja') => {
        try {
            return await aiAssistVocab(frontText, contextPos, contextLevel, contextMeaning, targetLanguage);
        } catch (err) {
            console.error('❌ AI Assist Vocab error:', err);
            showToast('Lỗi AI', err.message || 'Không thể tạo từ vựng bằng AI.');
            throw err;
        }
    }, []);

    const handleToggleSrs = useCallback(async (cardIdOrObj, targetState) => {
        let targetCardId = null;
        let nextSrsState = null;

        if (typeof cardIdOrObj === 'object' && cardIdOrObj !== null) {
            targetCardId = cardIdOrObj.id;
            nextSrsState = targetState !== undefined ? targetState : !(cardIdOrObj.srsEnabled !== false);
        } else {
            targetCardId = cardIdOrObj;
            if (targetState !== undefined) {
                nextSrsState = targetState;
            } else {
                const existing = allCards.find(c => String(c.id) === String(targetCardId));
                nextSrsState = existing ? !(existing.srsEnabled !== false) : true;
            }
        }

        if (!targetCardId) return;

        const safeId = String(targetCardId);
        setAllCards(prevCards => {
            return prevCards.map(c => {
                if (String(c.id) === safeId) {
                    return { ...c, srsEnabled: nextSrsState, updatedAt: Date.now() };
                }
                return c;
            });
        });

        if (userId && vocabCollectionPath) {
            try {
                const cardRef = doc(collection(db, vocabCollectionPath), safeId);
                await setDoc(cardRef, { srsEnabled: nextSrsState, updatedAt: Date.now() }, { merge: true });
                if (nextSrsState) {
                    showToast('Đã bật Ôn tập ngắt quãng cho từ vựng này', 'success');
                } else {
                    showToast('Đã tắt Ôn tập ngắt quãng (Từ vựng sẽ tạm ẩn khỏi màn hình SRS)', 'info');
                }
            } catch (err) {
                console.warn('⚠️ Failed to persist SRS toggle state to Firestore:', err);
            }
        }
    }, [userId, vocabCollectionPath, setAllCards, allCards]);

    const handleUpdateVocabSrsRating = useCallback(async (cardId, ratingOrData, callback) => {
        if (!cardId) return 0;
        
        const safeId = String(cardId);
        const targetCard = allCards.find(c => String(c.id) === safeId);
        let newSrsFields = {};

        if (typeof ratingOrData === 'object' && ratingOrData !== null) {
            newSrsFields = { ...ratingOrData };
            if (!newSrsFields.masteryState && newSrsFields.state) {
                newSrsFields.masteryState = newSrsFields.state === 'REVIEW' ? 'memorized' : 'learning';
            }
            if (newSrsFields.seenCount === undefined && targetCard) {
                newSrsFields.seenCount = (targetCard.seenCount || 0) + 1;
            }
        } else if (targetCard) {
            const rating = ratingOrData;
            const result = calculateAnkiSRS(targetCard, rating);
            const nowTime = Date.now();
            const nextReviewOffset = result.nextReviewOffsetMs !== undefined ? result.nextReviewOffsetMs : (result.interval * 60000);
            newSrsFields = {
                srsInterval: result.interval,
                srsEase: result.ease,
                srsLearningStep: result.learningStep,
                srsIsLapsed: result.isLapsed,
                srsReps: result.reps,
                srsLapseCount: result.lapseCount,
                srsPrelapseInterval: result.prelapseInterval,
                srsState: result.state,
                nextReview_back: nowTime + nextReviewOffset,
                lastReviewed_back: nowTime,
                lastReviewed: nowTime,
                state: result.state,
                interval: result.interval,
                ease: result.ease,
                learningStep: result.learningStep,
                isLapsed: result.isLapsed,
                reps: result.reps,
                lapseCount: result.lapseCount,
                prelapseInterval: result.prelapseInterval,
                nextReview: nowTime + nextReviewOffset,
                seenCount: (targetCard.seenCount || 0) + 1,
                rating,
                masteryState: result.state === 'REVIEW' ? 'memorized' : 'learning'
            };
        } else {
            newSrsFields = { lastReviewed: Date.now() };
        }

        await handleUpdateCard(safeId, newSrsFields);

        // Record individual vocab card review in dailyActivity (identical across external & in-game SRS!)
        if (userId && db && appId) {
            try {
                const todayStr = getSafeLocalDateString();
                const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
                const reviewedIsEn = targetCard ? isEnglishCard(targetCard, false) : false;
                setDoc(activityRef, {
                    reviewsDone: increment(1),
                    cardsReviewed: increment(1),
                    ...(reviewedIsEn ? { enReviewsDone: increment(1) } : { jaReviewsDone: increment(1) }),
                    lastUpdated: Date.now()
                }, { merge: true }).catch(() => {});
            } catch (_) {}
        }

        if (typeof callback === 'function') {
            try {
                callback(true);
            } catch (cbErr) {
                console.warn('SRS callback warning:', cbErr);
            }
        }

        const rawRating = typeof ratingOrData === 'string' ? ratingOrData : (ratingOrData?.rating || 'good');
        const ratingStr = String(rawRating).toLowerCase();
        const xpReward = POINTS?.SRS_VOCAB?.[ratingStr] || POINTS?.SRS_VOCAB?.good || 4;
        return xpReward;
    }, [allCards, handleUpdateCard, userId]);

    const handleRevertVocabSrsRating = useCallback(async (cardId, prevData) => {
        if (!cardId) return;
        if (prevData) {
            await handleUpdateCard(String(cardId), { ...prevData, _isSrsRevert: true });
            if (userId && db && appId) {
                try {
                    const todayStr = getLocalDateString();
                    const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
                    setDoc(activityRef, {
                        reviewsDone: increment(-1),
                        cardsReviewed: increment(-1),
                        lastUpdated: Date.now()
                    }, { merge: true }).catch(() => {});
                } catch (_) {}
            }
        }
    }, [handleUpdateCard, userId]);

    const handleSaveCardAudio = useCallback(async (cardId, b64Audio, voiceId) => {
        if (!cardId || !b64Audio) return;
        const patch = {
            audio: b64Audio,
            audioVoice: voiceId || 'ja-JP-Standard-A',
            updatedAt: Date.now()
        };
        await handleUpdateCard(String(cardId), patch);
    }, [handleUpdateCard]);

    const handleExtractVocabFromImage = useCallback(async (base64Image, targetLanguage = 'ja') => {
        if (!base64Image) return [];
        try {
            return await extractVocabFromImage(base64Image, targetLanguage);
        } catch (err) {
            console.error('Lỗi trích xuất từ vựng từ ảnh:', err);
            showToast('Lỗi AI OCR', err.message || 'Không thể trích xuất từ vựng từ ảnh.');
            throw err;
        }
    }, []);

    const handleRestoreFromLocalBackup = useCallback(async () => {
        try {
            const raw = localStorage.getItem('quizki_vocab_last_backup') || localStorage.getItem('quizki_cached_vocab_list');
            if (!raw) {
                showToast('Không tìm thấy bản sao lưu nào trên trình duyệt', 'warning');
                return 0;
            }
            let cardsToRestore = [];
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                cardsToRestore = parsed;
            } else if (parsed && Array.isArray(parsed.cards)) {
                cardsToRestore = parsed.cards;
            }

            if (cardsToRestore.length === 0) {
                showToast('Bản sao lưu trống', 'warning');
                return 0;
            }

            if (!userId || !vocabCollectionPath) return 0;
            const batchSize = 400;
            for (let i = 0; i < cardsToRestore.length; i += batchSize) {
                const chunk = cardsToRestore.slice(i, i + batchSize);
                const batch = writeBatch(db);
                chunk.forEach(c => {
                    const docId = String(c.id);
                    const cleanCard = { ...c };
                    delete cleanCard.id;
                    batch.set(doc(db, vocabCollectionPath, docId), cleanFirestoreData(cleanCard), { merge: true });
                });
                await batch.commit();
            }

            setAllCards(cardsToRestore);
            showToast(`🎉 Đã khôi phục thành công ${cardsToRestore.length} từ vựng từ bản sao lưu!`, 'success');
            return cardsToRestore.length;
        } catch (e) {
            console.error('Lỗi khôi phục backup:', e);
            showToast('Lỗi khi khôi phục bản sao lưu', 'error');
            return 0;
        }
    }, [userId, vocabCollectionPath, setAllCards]);

    // Zero-frame-flash loading guard whenever userId switches from null -> logged-in uid
    const effectiveIsLoading = isLoading || (Boolean(userId) && loadedUserId !== userId);

    return {
        allCards,
        setAllCards,
        isLoading: effectiveIsLoading,
        setIsLoading,
        vocabCollectionPath,
        dueCounts,
        memoryStats,
        calculatedStreak,
        handleUpdateCard,
        handleAddCard,
        handleDeleteCard,
        handleDeleteCards,
        handleSaveChanges,
        handleGeminiAssist,
        handleToggleSrs,
        handleUpdateVocabSrsRating,
        handleRevertVocabSrsRating,
        handleSaveCardAudio,
        handleExtractVocabFromImage,
        handleRestoreFromLocalBackup
    };
};
