import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { Plus, Loader2, Image as ImageIcon, Check, X, Folder, AlertTriangle, FileJson, Camera, Wrench, ChevronDown } from 'lucide-react';

import { compressImage } from '../../utils/image';
import { TopTabBar } from '../ui';
import { SectionErrorBoundary } from '../ErrorBoundary';
import { VOCAB_TABS } from '../../config/tabs';
import { showToast } from '../../utils/toast';
import { CardEditorItem } from '../cards/AddCardForm';
import BatchAiModal from '../cards/BatchAiModal';
import JsonImportModal from '../cards/JsonImportModal';
import PremiumLockedModal from '../ui/PremiumLockedModal';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { getLanguageService, isEnglishCard, isKoreanCard } from '../../languages';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';

const isCardModified = (card, originalCard) => {
    if (!originalCard) return true;
    const fields = [
        'front', 'back', 'ipa', 'synonym', 'example', 'exampleMeaning', 
        'nuance', 'pos', 'level', 'sinoVietnamese', 'synonymSinoVietnamese', 
        'reading', 'accent', 'imageBase64', 'audioBase64', 'targetLanguage'
    ];
    for (const f of fields) {
        const val1 = card[f] !== undefined && card[f] !== null ? card[f] : '';
        const val2 = originalCard[f] !== undefined && originalCard[f] !== null ? originalCard[f] : '';
        if (String(val1).trim() !== String(val2).trim()) {
            return true;
        }
    }
    return false;
};

const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
};

const EditSetScreen = ({
    folderId,
    folders,
    cardFolders,
    allCards,
    onRenameFolder,
    onAddFolder,
    onUpdateCard,
    onDeleteCard,
    onDeleteCards,
    onSaveNewCard,
    onBack,
    onGeminiAssist,
    onGenerateMoreExample,
    onExtractVocabFromImage,
    aiCreditsRemaining,
    parentFolders = [],
    canUserUseAI
}) => {
    const { t } = useLanguage();
    const { isEnglishMode, isKoreanMode } = useTargetLanguage();
    const folder = folderId === 'unfiled' ? { name: t('editSet.unfiledCards', 'Từ vựng lẻ'), description: t('editSet.unfiledDesc', 'Các từ vựng không thuộc sổ tay nào'), coverImage: null } : (folders.find(f => f.id === folderId) || { name: t('editSet.defaultSetName', 'Sổ tay'), description: '', coverImage: null });
    const [title, setTitle] = useState(folder.name || '');
    const [description, setDescription] = useState(folder.description || '');
    const [coverImage, setCoverImage] = useState(folder.coverImage || null);

    // Original cards in this set
    const originalSetCards = folderId === 'unfiled' 
        ? allCards.filter(c => !c.folderId || c.folderId === 'unfiled' || !cardFolders[c.id] || cardFolders[c.id] === 'unfiled')
        : allCards.filter(c => c.folderId === folderId || cardFolders[c.id] === folderId);

    const [cards, setCards] = useState(() => {
        if (originalSetCards.length > 0) {
            return originalSetCards.map(c => ({ ...c, isNew: false }));
        }
        return [
            { id: `new_${Date.now()}`, isNew: true, front: '', back: '', synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null }
        ];
    });

    const [activeCardId, setActiveCardId] = useState(cards[0]?.id);
    const [isSaving, setIsSaving] = useState(false);
    const [isAiLoadingMap, setIsAiLoadingMap] = useState({});
    const [showFolderSelector, setShowFolderSelector] = useState(false);
    const [duplicateCheckResult, setDuplicateCheckResult] = useState(null);
    const [showPremiumModal, setShowPremiumModal] = useState(false);

    // Bulk AI & JSON Modal State
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
    const [batchModalInitialTab, setBatchModalInitialTab] = useState('text');
    const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
    const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);

    const handleImportJsonCards = (newCards) => {
        if (!newCards || newCards.length === 0) return;
        const cardsWithIsNew = newCards.map(c => ({ ...c, isNew: true }));
        setCards(prev => {
            if (prev.length === 1 && !prev[0].front && !prev[0].back) {
                return cardsWithIsNew;
            }
            return [...prev, ...cardsWithIsNew];
        });
        showToast(`Đã nhập thành công ${newCards.length} từ vựng vào bài!`, 'success');
    };

    const [searchParams] = useSearchParams();
    const isScrollToBottomRequested = searchParams?.get('scrollToBottom') === 'true' || searchParams?.get('action') === 'add';
    const isActionAddRequested = searchParams?.get('action') === 'add';
    const didAutoScrollRef = useRef(false);

    useEffect(() => {
        if (!didAutoScrollRef.current) {
            didAutoScrollRef.current = true;
            if (isActionAddRequested) {
                const newCard = { id: `new_${Date.now()}`, isNew: true, front: '', back: '', ipa: '', synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null };
                setCards(prev => [...prev, newCard]);
                setActiveCardId(newCard.id);
            }
            if (isScrollToBottomRequested) {
                setTimeout(() => {
                    window.scrollTo({ top: document.body.scrollHeight + 1000, behavior: 'smooth' });
                }, 300);
            }
        }
    }, [isActionAddRequested, isScrollToBottomRequested]);

    const activeFrontInputRef = useRef(null);

    useEffect(() => {
        if (activeCardId && activeFrontInputRef.current) {
            activeFrontInputRef.current.focus();
        }
    }, [activeCardId]);

    const handleUpdateCard = (id, field, value) => {
        setCards(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
    };

    const handleDeleteCardFromUI = async (e, id) => {
        e.stopPropagation();
        if (cards.length === 1) return;

        const card = cards.find(c => c.id === id);
        if (!card.isNew && onDeleteCard) {
            await onDeleteCard(id, '');
        }

        const newCards = cards.filter(c => c.id !== id);
        setCards(newCards);
        if (activeCardId === id) {
            setActiveCardId(newCards[newCards.length - 1].id);
        }
    };

    const handleActivateCard = (cardId) => {
        setActiveCardId(cardId);
        setTimeout(() => {
            const el = document.getElementById(`card-editor-${cardId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }, 80);
    };

    const handleAddCardRow = () => {
        const newCard = { id: `new_${Date.now()}`, isNew: true, front: '', back: '', ipa: '', synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null };
        setCards(prev => [...prev, newCard]);
        setActiveCardId(newCard.id);
        setTimeout(() => {
            window.scrollTo({ top: document.body.scrollHeight + 1000, behavior: 'smooth' });
        }, 120);
    };

    const handleCoverImageChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedBase64 = await compressImage(file);
                setCoverImage(compressedBase64);
            } catch (error) {
                console.error("Lỗi nén ảnh bìa:", error);
                showToast("Không thể xử lý ảnh bìa này.", 'error');
            }
        }
    };

    const handleAiAssist = async (id) => {
        const card = cards.find(c => c.id === id);
        if (!card || !card.front.trim()) {
            if (activeCardId === id && activeFrontInputRef.current && !isMobileDevice()) {
                activeFrontInputRef.current.focus();
            }
            return;
        }

        if (!canUserUseAI) {
            setShowPremiumModal(true);
            return;
        }

        // Check duplicate in current study set
        const currentFrontNormalized = card.front.split('（')[0].split('(')[0].trim().toLowerCase();
        const isDuplicate = cards.some(c => {
            if (c.id === id) return false;
            const otherFrontNormalized = c.front.split('（')[0].split('(')[0].trim().toLowerCase();
            return otherFrontNormalized === currentFrontNormalized;
        });

        if (isDuplicate) {
            showToast('Từ vựng đã có trong sổ tay rồi.', 'warning');
            return;
        }

        setIsAiLoadingMap(prev => ({ ...prev, [id]: true }));
        const aiData = await onGeminiAssist(card.front, card.pos, card.level, card.back, false);

        if (aiData) {
            const langService = getLanguageService(card.front || card, isEnglishMode, isKoreanMode);
            const cardIsEng = langService.code === 'en';
            const cardIsKo = langService.code === 'ko';

            setCards(prev => prev.map(c => {
                if (c.id === id) {
                    return {
                        ...c,
                        front: aiData.front || c.front,
                        back: aiData.meaning || c.back,
                        ipa: cardIsEng ? (aiData.ipa || c.ipa || '') : '',
                        sinoVietnamese: cardIsEng ? '' : (aiData.sinoVietnamese || c.sinoVietnamese),
                        synonym: aiData.synonym || c.synonym,
                        synonymSinoVietnamese: (cardIsEng || cardIsKo) ? '' : (aiData.synonymSinoVietnamese || c.synonymSinoVietnamese),
                        example: aiData.example || c.example,
                        exampleMeaning: aiData.exampleMeaning || c.exampleMeaning,
                        nuance: aiData.nuance || c.nuance,
                        pos: aiData.pos || c.pos,
                        level: aiData.level || c.level,
                        reading: cardIsEng ? '' : (aiData.reading || c.reading || ''),
                        accent: (cardIsEng || cardIsKo) ? '' : (aiData.accent !== undefined ? String(aiData.accent) : (c.accent || '')),
                        targetLanguage: cardIsKo ? 'ko' : (cardIsEng ? 'en' : 'ja')
                    };
                }
                return c;
            }));
        }
        setIsAiLoadingMap(prev => ({ ...prev, [id]: false }));
    };

    const handleBatchAiComplete = (generatedCards) => {
        setCards(prev => {
            const cleanPrev = prev.filter(c => c.front.trim() !== '' || c.back.trim() !== '');
            const combined = [...cleanPrev, ...generatedCards];

            if (generatedCards.length > 0) {
                setActiveCardId(generatedCards[0].id);
            }
            return combined;
        });
    };

    const handleSaveSet = () => {
        const validCards = cards.filter(c => c.front.trim() && c.back.trim());
        if (validCards.length === 0) {
            showToast('Sổ tay phải có ít nhất 1 thẻ hợp lệ (có Thuật ngữ và Định nghĩa)', 'error');
            return;
        }

        if (!title.trim()) {
            showToast('Tiêu đề sổ tay không được để trống', 'error');
            return;
        }

        if (folderId !== 'unfiled') {
            handleConfirmSaveSet(folder?.parentId || null);
        } else {
            setShowFolderSelector(true);
        }
    };

    const handleConfirmSaveSet = async (parentFolderId) => {
        setShowFolderSelector(false);
        const validCards = cards.filter(c => c.front && c.front.trim() && c.back && c.back.trim());

        const getFrontTextOnly = (front) => {
            if (!front) return '';
            return front.split('（')[0].split('(')[0].trim().toLowerCase();
        };

        // 1. Phân loại 1: Trùng lặp nội bộ trong chính sổ tay hiện tại (trên màn hình / từ file JSON vừa nhập)
        const internalGroupMap = new Map(); // norm -> [card1, card2, ...]
        for (const card of validCards) {
            const norm = getFrontTextOnly(card.front);
            if (!norm) continue;

            if (!internalGroupMap.has(norm)) {
                internalGroupMap.set(norm, []);
            }
            internalGroupMap.get(norm).push(card);
        }

        const internalDuplicates = [];
        const internalDuplicateCardIds = [];

        internalGroupMap.forEach((cardGroup) => {
            if (cardGroup.length > 1) {
                // Giữ lại 1 thẻ đầu tiên, đánh dấu các thẻ xuất hiện sau là trùng lặp cần loại bỏ
                const duplicateCards = cardGroup.slice(1);
                duplicateCards.forEach(d => internalDuplicateCardIds.push(String(d.id)));
                internalDuplicates.push({
                    front: cardGroup[0].front.trim(),
                    count: cardGroup.length,
                    removeCount: duplicateCards.length,
                    duplicateCardIds: duplicateCards.map(d => String(d.id))
                });
            }
        });

        // 2. Phân loại 2: Trùng lặp với sổ tay khác của người dùng
        const externalDuplicates = [];
        // Chỉ kiểm tra các thẻ đầu tiên (không bị đánh dấu là trùng lặp nội bộ)
        const firstOccurrenceCards = validCards.filter(c => !internalDuplicateCardIds.includes(String(c.id)));

        for (const card of firstOccurrenceCards) {
            const norm = getFrontTextOnly(card.front);
            if (!norm) continue;

            const existingDuplicate = allCards?.find(c => {
                if (String(c.id) === String(card.id)) return false;

                const otherNorm = getFrontTextOnly(c.front);
                if (otherNorm !== norm) return false;

                const otherFolderId = c.folderId || cardFolders[c.id];
                if (!otherFolderId || otherFolderId === 'unfiled' || otherFolderId === folderId) return false;

                return true;
            });

            if (existingDuplicate) {
                const otherFolderId = existingDuplicate.folderId || cardFolders[existingDuplicate.id];
                const otherFolder = folders?.find(f => f.id === otherFolderId);
                externalDuplicates.push({
                    cardId: String(card.id),
                    front: card.front.trim(),
                    otherSetName: otherFolder ? otherFolder.name : t('editSet.otherSetName', 'Other Set')
                });
            }
        }

        // Nếu có bất kỳ loại trùng lặp nào -> Hiện Pop-up cảnh báo chi tiết
        if (internalDuplicates.length > 0 || externalDuplicates.length > 0) {
            const allExcludeIds = Array.from(new Set([
                ...internalDuplicateCardIds,
                ...externalDuplicates.map(d => String(d.cardId))
            ]));

            setDuplicateCheckResult({
                parentFolderId,
                internalDuplicates,
                externalDuplicates,
                allExcludeIds,
                totalExcludedCount: allExcludeIds.length
            });
            return;
        }

        await proceedSaveWithChoices(parentFolderId, []);
    };

    const proceedSaveWithChoices = async (parentFolderId, cardIdsToExclude = []) => {
        setDuplicateCheckResult(null);
        setIsSaving(true);

        const excludeSet = new Set((cardIdsToExclude || []).map(id => String(id)));

        // 1. Xóa các từ vựng đã tồn tại trong Firestore bị loại bỏ do trùng lặp
        if (excludeSet.size > 0) {
            try {
                const idsToDelete = Array.from(excludeSet);
                if (onDeleteCards) {
                    await onDeleteCards(idsToDelete);
                } else if (onDeleteCard) {
                    await Promise.all(idsToDelete.map(id => onDeleteCard(id)));
                }
            } catch (e) {
                console.error("Lỗi khi loại bỏ từ trùng:", e);
            }
        }

        // 2. Lọc danh sách thẻ hợp lệ cần lưu / cập nhật (loại bỏ hoàn toàn các thẻ trong excludeSet)
        const validCards = cards.filter(c => 
            c.front && c.front.trim() && 
            c.back && c.back.trim() && 
            !excludeSet.has(String(c.id))
        );

        setCards(validCards);

        if (validCards.length === 0) {
            showToast('Không còn từ vựng nào để lưu sau khi loại bỏ từ trùng.', 'warning');
            setIsSaving(false);
            return;
        }

        let activeFolderId = folderId;
        // Create new folder if 'unfiled' was renamed/edited
        if (folderId === 'unfiled') {
            const hasTitleChanged = title.trim() !== 'Từ vựng lẻ' && title.trim() !== t('editSet.unfiledCards', 'Unfiled Vocabulary');
            const hasDescChanged = description.trim() !== 'Các từ vựng không thuộc sổ tay nào' && description.trim() !== t('editSet.unfiledDesc', 'Vocabulary not belonging to any set');
            const hasCoverChanged = coverImage !== null;

            if (hasTitleChanged || hasDescChanged || hasCoverChanged) {
                if (onAddFolder) {
                    const newId = await onAddFolder(title.trim(), description.trim(), coverImage, parentFolderId);
                    if (!newId) {
                        setIsSaving(false);
                        return; // limits or errors handled inside onAddFolder
                    }
                    activeFolderId = newId;
                }
            }
        } else {
            // Rename folder if title, description, or coverImage changed
            if (folder && onRenameFolder) {
                const hasTitleChanged = title.trim() !== folder.name;
                const hasDescChanged = description.trim() !== (folder.description || '');
                const hasCoverChanged = coverImage !== (folder.coverImage || null);
                const hasParentChanged = parentFolderId !== (folder.parentId || null);

                if (hasTitleChanged || hasDescChanged || hasCoverChanged || hasParentChanged) {
                    try {
                        await onRenameFolder(folderId, { 
                            name: title.trim(), 
                            description: description.trim(),
                            coverImage: coverImage,
                            parentId: parentFolderId || null
                        });
                    } catch (e) {
                        console.error("Lỗi đổi tên sổ tay:", e);
                    }
                }
            }
        }

        try {
            // Save/update cards in controlled chunks of 4 to prevent mobile network/UI thread choking
            const CHUNK_SIZE = 4;
            for (let i = 0; i < validCards.length; i += CHUNK_SIZE) {
                const chunk = validCards.slice(i, i + CHUNK_SIZE);
                await Promise.all(chunk.map(async (card) => {
                    const isTrulyNew = Boolean(card.isNew) && !allCards.some(ac => String(ac.id) === String(card.id));
                    if (isTrulyNew) {
                        const success = await onSaveNewCard({
                            ...card,
                            id: undefined, // remove temp ID
                            isNew: undefined,
                            action: 'continue',
                            folderId: activeFolderId
                        });
                        if (!success) {
                            throw new Error(t('editSet.saveError', 'Could not save card: {word}').replace('{word}', card.front));
                        }
                        return success;
                    } else {
                        const orig = originalSetCards.find(c => String(c.id) === String(card.id));
                        const isModified = isCardModified(card, orig);
                        const needsFolderUpdate = activeFolderId !== folderId;

                        if (isModified || needsFolderUpdate) {
                            const cardIsEng = isEnglishCard(card, isEnglishMode);
                            const cardIsKo = isKoreanCard(card, isKoreanMode);

                            const updates = {
                                front: card.front, back: card.back, 
                                ipa: cardIsEng ? (card.ipa || '') : (card.ipa || ''), 
                                synonym: card.synonym, 
                                example: card.example, exampleMeaning: card.exampleMeaning, 
                                nuance: card.nuance, pos: card.pos, level: card.level, 
                                sinoVietnamese: cardIsEng ? '' : card.sinoVietnamese, 
                                synonymSinoVietnamese: (cardIsEng || cardIsKo) ? '' : card.synonymSinoVietnamese, 
                                reading: cardIsEng ? '' : (card.reading || ''), 
                                accent: (cardIsEng || cardIsKo) ? '' : (card.accent || ''),
                                targetLanguage: cardIsKo ? 'ko' : (cardIsEng ? 'en' : (card.targetLanguage || 'ja')),
                                imageBase64: card.imageBase64, audioBase64: card.audioBase64
                            };
                            if (needsFolderUpdate) {
                                updates.folderId = activeFolderId;
                            }
                            return onUpdateCard(card.id, 'all', updates);
                        }
                        return true;
                    }
                }));
            }

            setIsSaving(false);
            showToast(`Đã lưu thành công sổ tay!`, 'success');
            onBack();
        } catch (error) {
            console.error("Lỗi khi lưu sổ tay:", error);
            showToast("Có lỗi xảy ra khi lưu sổ tay.", 'error');
            setIsSaving(false);
        }
    };

    return (
        <div className="w-full pb-28 sm:pb-32 bg-transparent min-h-screen">
            <TopTabBar tabs={VOCAB_TABS} />

            <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-8 mt-2.5 sm:mt-5 space-y-3.5 sm:space-y-4.5 animate-fade-in">

                {/* Header Section (Hide duplicate action buttons on mobile since bottom bar holds them) */}
                <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                        <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                            {t('editSet.title', 'Chỉnh sửa sổ tay')}
                        </h2>
                        <p className="hidden md:block text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
                            {t('editSet.subtitle', 'Update details and manage vocabulary cards in this set.')}
                        </p>
                    </div>
                    <div className="hidden md:flex items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            onClick={onBack}
                            className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer min-h-[42px] select-none"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveSet}
                            disabled={isSaving}
                            className="px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer min-h-[42px] select-none"
                        >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                            {isSaving ? t('editSet.savingSet', 'Saving...') : t('editSet.saveSet', 'Save Set')}
                        </button>
                    </div>
                    <span className="md:hidden text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                        {cards.length} thẻ
                    </span>
                </div>

                {/* Metadata Card */}
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 shadow-xs border sm:border-2 border-slate-200/90 dark:border-slate-800">
                    <div className="space-y-3.5 sm:space-y-5">
                        <div>
                            <label className="block text-[10.5px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{t('editSet.setTitle', 'SET TITLE')}</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={t('editSet.setTitlePlaceholder', 'e.g., JLPT N3 Vocab Chapter 1...')}
                                className="w-full px-0 py-1.5 sm:py-2.5 bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white outline-none placeholder-slate-400 transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-[10.5px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{t('editSet.setDescription', 'DESCRIPTION')}</label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t('editSet.setDescriptionPlaceholder', 'Describe the goals or topics of this study set...')}
                                className="w-full px-0 py-1.5 sm:py-2 bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 text-sm sm:text-base text-slate-600 dark:text-slate-200 outline-none placeholder-slate-400 transition-colors"
                            />
                        </div>
                    </div>
                </div>

                {/* Single-Row Native Tools Bar */}
                <div className="flex items-center justify-between gap-1.5 sm:gap-2 relative z-20">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={handleAddCardRow}
                            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[40px] text-[11.5px] sm:text-xs font-black rounded-xl sm:rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shadow-xs select-none whitespace-nowrap shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />
                            <span>{t('editSet.addNewCard', 'Thêm thẻ')}</span>
                        </button>
                        {onGeminiAssist && (
                            <div className="shrink-0">
                                <AiCreditPill featureId="vocab_gen" remaining={aiCreditsRemaining} compact />
                            </div>
                        )}
                    </div>

                    <div className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
                            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] text-[11.5px] sm:text-xs font-extrabold rounded-xl sm:rounded-2xl text-slate-700 dark:text-slate-200 bg-white/95 hover:bg-slate-100 dark:bg-slate-800/95 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none whitespace-nowrap"
                        >
                            <div className="w-5 h-5 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0">
                                <Wrench className="w-3 h-3" />
                            </div>
                            <span>{t('editSet.tools', 'Tools')}</span>
                            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isToolsMenuOpen && (
                            <>
                                <div 
                                    className="fixed inset-0 z-40" 
                                    onClick={() => setIsToolsMenuOpen(false)} 
                                />
                                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-scale-up divide-y divide-slate-100 dark:divide-slate-700/60">
                                    <div className="p-1 space-y-0.5">
                                        {onGeminiAssist && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsToolsMenuOpen(false);
                                                        if (!canUserUseAI) {
                                                            setShowPremiumModal(true);
                                                            return;
                                                        }
                                                        setBatchModalInitialTab('text');
                                                        setIsBatchModalOpen(true);
                                                    }}
                                                    className="w-full px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                                                >
                                                    <span className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] font-black shrink-0">
                                                        AI
                                                    </span>
                                                    <span className="flex-1">{t('editSet.batchAi', 'Batch AI Generation')}</span>
                                                    <AiCostTag featureId="vocab_gen" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsToolsMenuOpen(false);
                                                        if (!canUserUseAI) {
                                                            setShowPremiumModal(true);
                                                            return;
                                                        }
                                                        setBatchModalInitialTab('image');
                                                        setIsBatchModalOpen(true);
                                                    }}
                                                    className="w-full px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                                                >
                                                    <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                        <Camera className="w-3.5 h-3.5" />
                                                    </div>
                                                    <span className="flex-1">{t('editSet.ocrImage', 'Extract from Image (OCR)')}</span>
                                                    <AiCostTag featureId="ocr_image" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                    <div className="p-1">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsToolsMenuOpen(false);
                                                setIsJsonModalOpen(true);
                                            }}
                                            className="w-full px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                                        >
                                            <div className="w-6 h-6 rounded-lg bg-sky-100 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                                                <FileJson className="w-3.5 h-3.5" />
                                            </div>
                                            <span>{t('editSet.importJson', 'Import JSON manually')}</span>
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Cards List */}
                <div className="space-y-3 sm:space-y-3.5">
                    {cards.map((card, index) => (
                        <div key={card.id} id={`card-editor-${card.id}`}>
                            <SectionErrorBoundary name={t('editSet.cardItem', 'Card #{number}').replace('{number}', index + 1)} minimal>
                                <CardEditorItem
                                    card={card}
                                    index={index}
                                    isActive={activeCardId === card.id}
                                    onActivate={handleActivateCard}
                                    onUpdate={handleUpdateCard}
                                    onDelete={handleDeleteCardFromUI}
                                    onAiAssist={handleAiAssist}
                                    onGenerateMoreExample={onGenerateMoreExample}
                                    aiCreditsRemaining={aiCreditsRemaining}
                                    isAiLoading={isAiLoadingMap[card.id]}
                                    frontInputRef={activeCardId === card.id ? activeFrontInputRef : null}
                                />
                            </SectionErrorBoundary>
                        </div>
                    ))}
                </div>

                {/* Add Card Button */}
                <div className="pt-1 flex justify-center">
                    <button
                        type="button"
                        onClick={handleAddCardRow}
                        className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-500 hover:border-sky-400 dark:hover:text-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/20 font-bold text-xs sm:text-sm w-full transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                        {t('editSet.addNewCard', 'ADD NEW CARD')}
                    </button>
                </div>

                {/* Bottom Actions for Desktop */}
                <div className="hidden md:flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSaveSet}
                        disabled={isSaving}
                        className="px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-sm transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer select-none"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        {isSaving ? t('editSet.savingSet', 'Saving...') : t('editSet.saveSet', 'Save Set')}
                    </button>
                </div>
            </div>

            {/* Bottom floating native thumb save bar on mobile */}
            <div className="fixed bottom-0 left-0 right-0 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] bg-white/95 dark:bg-[#0b1322]/96 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] md:hidden z-50 flex gap-2.5">
                <button
                    type="button"
                    onClick={onBack}
                    className="flex-[0.75] px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all flex items-center justify-center cursor-pointer select-none"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={handleSaveSet}
                    disabled={isSaving}
                    className="flex-[1.25] px-4 py-2.5 min-h-[44px] text-xs font-black uppercase tracking-wider rounded-xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer select-none"
                >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[2.8]" />}
                    <span>{isSaving ? t('editSet.savingSet', 'Saving...') : t('editSet.saveSet', 'Save Set')}</span>
                </button>
            </div>

            {/* Bulk AI Creation Modal */}
            <SectionErrorBoundary name={t('editSet.batchAi', 'Batch AI Generation')} onDismiss={() => setIsBatchModalOpen(false)}>
                <BatchAiModal
                    isOpen={isBatchModalOpen}
                    initialTab={batchModalInitialTab}
                    onClose={() => setIsBatchModalOpen(false)}
                    onGeminiAssist={onGeminiAssist}
                    onExtractVocabFromImage={onExtractVocabFromImage}
                    aiCreditsRemaining={aiCreditsRemaining}
                    onGenerateComplete={handleBatchAiComplete}
                    existingCards={cards}
                />
            </SectionErrorBoundary>

            {/* Manual JSON Import Modal */}
            <SectionErrorBoundary name={t('editSet.importJson', 'Import JSON manually')} onDismiss={() => setIsJsonModalOpen(false)}>
                <JsonImportModal
                    isOpen={isJsonModalOpen}
                    onClose={() => setIsJsonModalOpen(false)}
                    onImport={handleImportJsonCards}
                    existingCards={cards}
                />
            </SectionErrorBoundary>

            {/* Folder Selector Dialog */}
            {showFolderSelector && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md max-h-[80vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden my-auto">
                        
                        {/* Dialog Header */}
                        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-750">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                                    {t('editSet.chooseFolder', 'Choose Folder for Set')}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('editSet.chooseFolderSub', 'Select a folder to organize this study set.')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFolderSelector(false)}
                                className="p-1.5 hover:bg-slate-105 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-605 dark:hover:text-slate-200 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Folder List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[50vh] custom-scrollbar">
                            {/* Option: Không phân loại (Root level) */}
                            <button
                                type="button"
                                onClick={() => handleConfirmSaveSet(null)}
                                className={`w-full flex items-center gap-4 p-3.5 text-left rounded-2xl border transition-all group ${(!folder || !folder.parentId) ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-900/10' : 'border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900/50 bg-slate-50/30 dark:bg-slate-850/30 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/10'}`}
                            >
                                <div className="w-10 h-10 rounded-xl bg-slate-105 dark:bg-slate-700 shrink-0 flex items-center justify-center">
                                    <Folder className="w-5 h-5 text-slate-450 dark:text-slate-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                            {t('editSet.rootLevel', 'Root Level (Uncategorized)')}
                                        </h4>
                                        {(!folder || !folder.parentId) && (
                                            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase bg-emerald-105 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">{t('editSet.current', 'Current')}</span>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-slate-450 dark:text-slate-400 font-semibold mt-0.5">
                                        {t('editSet.rootLevelDesc', 'Save at the root level of your library')}
                                    </p>
                                </div>
                                <div className={`w-8 h-8 rounded-lg transition-all flex items-center justify-center shrink-0 ${(!folder || !folder.parentId) ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-850 group-hover:bg-emerald-600 group-hover:text-white text-slate-400'}`}>
                                    <Check className="w-4 h-4" />
                                </div>
                            </button>

                            {/* Parent Folders */}
                            {parentFolders.length > 0 && (
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-750/50">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t('editSet.yourFolders', 'YOUR FOLDERS')}</p>
                                    <div className="space-y-2">
                                        {parentFolders.map((pf) => {
                                            const isSelected = folder && folder.parentId === pf.id;
                                            return (
                                                <button
                                                    key={pf.id}
                                                    type="button"
                                                    onClick={() => handleConfirmSaveSet(pf.id)}
                                                    className={`w-full flex items-center gap-4 p-3.5 text-left rounded-2xl border transition-all group ${isSelected ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-900/10' : 'border-slate-100 dark:border-slate-80 border-slate-200 dark:border-slate-700 hover:border-emerald-200 dark:hover:border-emerald-900/50 bg-slate-50/30 dark:bg-slate-850/30 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/10'}`}
                                                >
                                                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-705 shrink-0 flex items-center justify-center">
                                                        <Folder className="w-5 h-5 text-amber-500 dark:text-amber-405" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <h4 className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                                                {pf.name}
                                                            </h4>
                                                            {isSelected && (
                                                                <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">{t('editSet.current', 'Current')}</span>
                                                            )}
                                                        </div>
                                                        <p className="text-[10px] text-slate-450 dark:text-slate-400 font-semibold mt-0.5">
                                                            {t('editSet.storageFolder', 'Storage Folder')}
                                                        </p>
                                                    </div>
                                                    <div className={`w-8 h-8 rounded-lg transition-all flex items-center justify-center shrink-0 ${isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-850 group-hover:bg-emerald-600 group-hover:text-white text-slate-400'}`}>
                                                        <Check className="w-4 h-4" />
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Dialog Footer */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-750/50 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowFolderSelector(false)}
                                className="px-5 py-2 text-sm font-semibold rounded-xl text-slate-600 bg-white hover:bg-slate-100 border border-slate-250 dark:text-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700/60 dark:border-gray-700 transition-colors shadow-sm"
                            >{t('common.cancel', 'Cancel')}</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
            {/* Duplicates Alert Dialog */}
            {duplicateCheckResult && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden my-auto">
                        
                        {/* Dialog Header */}
                        <div className="flex items-center gap-3 p-5 border-b border-slate-100 dark:border-slate-700 bg-amber-50/60 dark:bg-amber-950/20">
                            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-700/50">
                                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                    <span>{t('editSet.duplicatesDetected', 'Duplicate Vocabulary Detected')}</span>
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('editSet.duplicatesSummary', 'Found {count} duplicate words that need review.').replace('{count}', duplicateCheckResult.totalExcludedCount)}
                                </p>
                            </div>
                        </div>

                        {/* List of Duplicates Categorized */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[48vh] custom-scrollbar">
                            {/* Category 1: Trùng lặp nội bộ trong sổ tay */}
                            {duplicateCheckResult.internalDuplicates && duplicateCheckResult.internalDuplicates.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-xs font-bold">
                                            <span>{t('editSet.internalDuplicates', '🔁 Internal Duplicates ({count} words)').replace('{count}', duplicateCheckResult.internalDuplicates.length)}</span>
                                        </span>
                                        <span className="text-[11px] text-slate-400 font-medium">{t('editSet.keepOneRecord', 'Keep 1 record')}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {t('editSet.internalDuplicatesDesc', 'The following words appear multiple times in this set. The system will keep the first record and discard duplicates:')}
                                    </p>
                                    <div className="space-y-1.5">
                                        {duplicateCheckResult.internalDuplicates.map((dup, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
                                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate max-w-[240px]">
                                                    {dup.front}
                                                </span>
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 shrink-0">
                                                    {t('editSet.repeatsCount', 'Repeated {count} times (Discard {removeCount})').replace('{count}', dup.count).replace('{removeCount}', dup.removeCount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Category 2: Trùng lặp với sổ tay khác */}
                            {duplicateCheckResult.externalDuplicates && duplicateCheckResult.externalDuplicates.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                                            <span>{t('editSet.externalDuplicates', '📂 Duplicates with other sets ({count} words)').replace('{count}', duplicateCheckResult.externalDuplicates.length)}</span>
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {t('editSet.externalDuplicatesDesc', 'The following words already exist in other study sets in your account:')}
                                    </p>
                                    <div className="space-y-1.5">
                                        {duplicateCheckResult.externalDuplicates.map((dup, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
                                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                                                    {dup.front}
                                                </span>
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                                                    <Folder className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                    <span className="truncate max-w-[140px] font-semibold">{dup.otherSetName}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => proceedSaveWithChoices(
                                    duplicateCheckResult.parentFolderId, 
                                    duplicateCheckResult.allExcludeIds
                                )}
                                className="w-full py-2.5 px-4 text-sm font-bold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
                            >
                                <Check className="w-4 h-4" />
                                <span>{t('editSet.saveExcludingDuplicates', 'Save & Exclude {count} Duplicates').replace('{count}', duplicateCheckResult.totalExcludedCount)}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => proceedSaveWithChoices(duplicateCheckResult.parentFolderId, [])}
                                className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                            >
                                {t('editSet.saveAllAnyway', 'Save All Anyway (Include Duplicates)')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDuplicateCheckResult(null);
                                    setIsSaving(false);
                                }}
                                className="w-full py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer text-center"
                            >
                                {t('editSet.cancelToEdit', 'Cancel & Edit Manually')}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
            <PremiumLockedModal isOpen={showPremiumModal} onClose={() => setShowPremiumModal(false)} />
        </div>
    );
};

export default EditSetScreen;
