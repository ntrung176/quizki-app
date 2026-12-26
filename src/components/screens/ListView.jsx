import React, { useState, useEffect, useRef, useMemo, useCallback, useDeferredValue } from 'react';
import { List, Search, Upload, Download, Volume2, X, Edit, Trash2, Loader2, Check, Image as ImageIcon, Music, FolderPlus, Folder, FolderOpen, ChevronLeft, ChevronDown, ChevronUp, Filter, Plus } from 'lucide-react'
import { POS_TYPES, getLevelColor, JLPT_LEVELS } from '../../config/constants'
import { TopTabBar } from '../ui'
import { SrsStatusCell } from '../ui';
import { playAudio, speakExampleSentence } from '../../utils/audio';
import useMenuTransition from '../../hooks/useMenuTransition';
import { compressImage } from '../../utils/image';
import { showToast } from '../../utils/toast';
import FuriganaText from '../ui/FuriganaText';
import { VOCAB_TABS } from '../../config/tabs';
import EditCardModal from '../cards/EditCardModal';
import { useLanguage } from '../../context/LanguageContext';
import { isVocabCardDue, getLearnAheadLimitMs } from '../../utils/srs';
// ==================== Folder Management Modal ====================
const FolderManagerModal = ({ folders, onClose, onCreateFolder, onRenameFolder, onDeleteFolder }) => {
    const { t } = useLanguage();
    const [newFolderName, setNewFolderName] = useState('');
    const [renamingId, setRenamingId] = useState(null);
    const [renameValue, setRenameValue] = useState('');
    const [newSubFolderParent, setNewSubFolderParent] = useState(null);
    const [newSubFolderName, setNewSubFolderName] = useState('');
    const handleCreate = () => {
        if (!newFolderName.trim()) return;
        onCreateFolder(newFolderName.trim(), null);
        setNewFolderName('');
    };
    const handleCreateSub = (parentId) => {
        if (!newSubFolderName.trim()) return;
        onCreateFolder(newSubFolderName.trim(), parentId);
        setNewSubFolderName('');
        setNewSubFolderParent(null);
    };
    // Build hierarchical folder list for display
    const buildTree = (parentId = null, depth = 0) => {
        return folders
            .filter(f => (f.parentId || null) === parentId)
            .flatMap(f => [{ ...f, depth }, ...buildTree(f.id, depth + 1)]);
    };
    const flatTree = buildTree();
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-5 w-[450px] max-w-[90vw] shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <FolderOpen className="w-5 h-5 text-emerald-500" />
                        Quản lý thư mục
                    </h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg">
                        <X className="w-5 h-5 text-gray-400" />
                    </button>
                </div>
                {/* Create new root folder */}
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                        placeholder={t('listView.newFolderNamePlaceholder', 'Tên thư mục mới...')}
                        className="flex-1 px-3 py-2 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                    <button
                        onClick={handleCreate}
                        disabled={!newFolderName.trim()}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                        <Plus className="w-4 h-4" /> {t('listView.create', 'Tạo')}
                    </button>
                </div>
                {/* Folder list - hierarchical */}
                <div className="max-h-[350px] overflow-y-auto space-y-1">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-slate-700/50">
                        <Folder className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-500 dark:text-gray-400 italic flex-1">{t('listView.unfiledDefault', 'Chưa phân loại (mặc định)')}</span>
                    </div>
                    {flatTree.map(folder => (
                        <React.Fragment key={folder.id}>
                            <div className="flex items-center gap-2 p-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/50 group transition-colors"
                                style={{ paddingLeft: `${12 + folder.depth * 20}px` }}>
                                {folder.depth > 0 && <span className="text-gray-300 dark:text-gray-600 text-xs">└</span>}
                                <Folder className={`w-4 h-4 flex-shrink-0 ${folder.depth > 0 ? 'text-amber-400' : 'text-emerald-500'}`} />
                                {renamingId === folder.id ? (
                                    <div className="flex-1 flex gap-2">
                                        <input type="text" value={renameValue}
                                            onChange={(e) => setRenameValue(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') { onRenameFolder(folder.id, renameValue); setRenamingId(null); }
                                                if (e.key === 'Escape') setRenamingId(null);
                                            }}
                                            autoFocus
                                            className="flex-1 px-2 py-1 bg-white dark:bg-slate-600 border border-emerald-300 rounded text-sm text-gray-900 dark:text-white focus:ring-1 focus:ring-emerald-500"
                                        />
                                        <button onClick={() => { onRenameFolder(folder.id, renameValue); setRenamingId(null); }} className="text-emerald-500"><Check className="w-4 h-4" /></button>
                                    </div>
                                ) : (
                                    <>
                                        <span className="text-sm text-gray-800 dark:text-gray-200 flex-1 truncate">{folder.name}</span>
                                        <span className="text-xs text-gray-400">{folder.count || 0}</span>
                                        <div className="opacity-0 group-hover:opacity-100 flex gap-0.5 transition-opacity">
                                            <button onClick={() => { setNewSubFolderParent(newSubFolderParent === folder.id ? null : folder.id); setNewSubFolderName(''); }}
                                                className="p-1 text-gray-400 hover:text-emerald-500 rounded" title={t('listView.createSubfolderTooltip', 'Tạo thư mục con')}>
                                                <FolderPlus className="w-3.5 h-3.5" />
                                            </button>
                                            <button onClick={() => { setRenamingId(folder.id); setRenameValue(folder.name); }}
                                                className="p-1 text-gray-400 hover:text-emerald-500 rounded" title={t('listView.renameTooltip', 'Đổi tên')}>
                                                <Edit className="w-3.5 h-3.5" />
                                            </button>
                                            <button onClick={async () => {
                                                if (await window.showConfirm(t('listView.deleteFolderConfirm', 'Delete folder "{name}"?').replace('{name}', folder.name), { type: 'danger' })) {
                                                    onDeleteFolder(folder.id);
                                                }
                                            }}
                                                className="p-1 text-gray-400 hover:text-red-500 rounded" title={t('listView.deleteFolderTooltip', 'Xóa thư mục')}>
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                            {/* Inline sub-folder creation */}
                            {newSubFolderParent === folder.id && (
                                <div className="flex gap-2 py-1" style={{ paddingLeft: `${32 + folder.depth * 20}px` }}>
                                    <input type="text" value={newSubFolderName}
                                        onChange={(e) => setNewSubFolderName(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleCreateSub(folder.id)}
                                        autoFocus placeholder={t('listView.newSubfolderPlaceholder', 'Tên thư mục con...')}
                                        className="flex-1 px-2 py-1.5 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-1 focus:ring-emerald-500"
                                    />
                                    <button onClick={() => handleCreateSub(folder.id)} disabled={!newSubFolderName.trim()}
                                        className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-medium disabled:opacity-50">
                                        <Plus className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => setNewSubFolderParent(null)} className="px-2 py-1 text-gray-400 hover:text-gray-600">
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                    {folders.length === 0 && (
                        <p className="text-center text-sm text-gray-400 dark:text-gray-500 py-4">{t('listView.noFoldersYet', 'Chưa có thư mục nào. Tạo thư mục để quản lý từ vựng!')}</p>
                    )}
                </div>
            </div>
        </div>
    );
};
// ==================== Main ListView Component ====================
const ListView = React.memo(({ allCards, onDeleteCard, onPlayAudio, onSaveCardAudio, onExport, onSaveChanges, onGeminiAssist, onNavigateToImport, scrollToCardId, onScrollComplete, savedFilters, onFiltersChange, userId }) => {
    const fadeWholePage = useMenuTransition();
    const [editingCard, setEditingCard] = useState(null);
    const [filterLevel, setFilterLevel] = useState(savedFilters?.filterLevel || 'all');
    const [filterPos, setFilterPos] = useState(savedFilters?.filterPos || 'all');
    const [filterFolder, setFilterFolder] = useState(savedFilters?.filterFolder || 'all');
    const [sortOrder, setSortOrder] = useState(savedFilters?.sortOrder || 'newest');
    const [searchTerm, setSearchTerm] = useState(savedFilters?.searchTerm || '');
    const deferredSearchTerm = useDeferredValue(searchTerm);
    // Folder management — keys are user-specific to avoid cross-user pollution
    const folderStorageKey = userId ? `vocab_folders_${userId}` : 'vocab_folders';
    const cardFolderStorageKey = userId ? `vocab_card_folders_${userId}` : 'vocab_card_folders';
    const [folders, setFolders] = useState(() => {
        const saved = localStorage.getItem(folderStorageKey);
        return saved ? JSON.parse(saved) : [];
    });
    const [showFolderManager, setShowFolderManager] = useState(false);
    const [showMoveModal, setShowMoveModal] = useState(null); // card id to move
    // Card-to-folder mapping
    const [cardFolders, setCardFolders] = useState(() => {
        const saved = localStorage.getItem(cardFolderStorageKey);
        return saved ? JSON.parse(saved) : {};
    });
    // Multi-select state
    const [isSelectMode, setIsSelectMode] = useState(false);
    const [selectedCards, setSelectedCards] = useState(new Set());
    const [showBatchMoveModal, setShowBatchMoveModal] = useState(false);
    // Delete confirmation modal state (replaces window.confirm)
    const [deleteConfirm, setDeleteConfirm] = useState(null); // { type: 'single'|'batch', cardId, cardFront, count }
    const [expandedCardIds, setExpandedCardIds] = useState(new Set());
    const toggleCardExpanded = (cardId) => {
        setExpandedCardIds(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) {
                next.delete(cardId);
            } else {
                next.add(cardId);
            }
            return next;
        });
    };
    // Folder navigation (Windows Explorer style)
    const [currentFolder, setCurrentFolder] = useState(null); // null = root folder view
    // Save folders and mappings to localStorage (user-specific)
    useEffect(() => {
        localStorage.setItem(folderStorageKey, JSON.stringify(folders));
    }, [folders, folderStorageKey]);
    useEffect(() => {
        localStorage.setItem(cardFolderStorageKey, JSON.stringify(cardFolders));
    }, [cardFolders, cardFolderStorageKey]);
    // Cleanup stale card-folder mappings (cards that no longer exist)
    useEffect(() => {
        if (allCards.length === 0) return;
        const cardIds = new Set(allCards.map(c => c.id));
        setCardFolders(prev => {
            const cleaned = {};
            let hasStale = false;
            for (const [cardId, folderId] of Object.entries(prev)) {
                if (cardIds.has(cardId)) {
                    cleaned[cardId] = folderId;
                } else {
                    hasStale = true;
                }
            }
            return hasStale ? cleaned : prev;
        });
    }, [allCards]);
    // Folder CRUD — now with parentId support
    const MAX_FOLDER_DEPTH = 3; // Limit nesting to avoid UI breakage
    const getFolderDepth = useCallback((folderId, allFolders) => {
        let depth = 0;
        let current = folderId;
        while (current) {
            const f = allFolders.find(f => f.id === current);
            if (!f || !f.parentId) break;
            current = f.parentId;
            depth++;
        }
        return depth;
    }, []);
    const createFolder = useCallback((name, parentId = null) => {
        // Validate max depth
        if (parentId) {
            const parentDepth = getFolderDepth(parentId, folders);
            if (parentDepth >= MAX_FOLDER_DEPTH - 1) {
                showToast(`Độ sâu thư mục tối đa là ${MAX_FOLDER_DEPTH} cấp`, 'warning');
                return;
            }
        }
        setFolders(prev => [...prev, { id: `folder_${Date.now()}`, name, parentId }]);
    }, [folders, getFolderDepth]);
    const renameFolder = useCallback((id, newName) => {
        if (!newName.trim()) return;
        setFolders(prev => prev.map(f => f.id === id ? { ...f, name: newName.trim() } : f));
    }, []);
    // Recursively get all descendant folder IDs
    const getDescendantIds = useCallback((parentId, allFolders) => {
        const children = allFolders.filter(f => f.parentId === parentId);
        let ids = children.map(f => f.id);
        children.forEach(c => { ids = [...ids, ...getDescendantIds(c.id, allFolders)]; });
        return ids;
    }, []);
    const deleteFolder = useCallback(async (id) => {
        const idsToDelete = [id, ...getDescendantIds(id, folders)];
        // Find all cards inside those folders
        const cardsToDelete = allCards.filter(c => idsToDelete.includes(cardFolders[c.id]));
        // Delete each card
        for (const card of cardsToDelete) {
            await onDeleteCard(card.id, '');
        }

        setFolders(prev => {
            const idsToDelete = [id, ...getDescendantIds(id, prev)];
            return prev.filter(f => !idsToDelete.includes(f.id));
        });
        setCardFolders(prev => {
            const next = { ...prev };
            const idsToDelete = [id, ...getDescendantIds(id, folders)];
            Object.keys(next).forEach(cardId => {
                if (idsToDelete.includes(next[cardId])) delete next[cardId];
            });
            return next;
        });
        if (filterFolder === id) setFilterFolder('all');
        if (currentFolder === id) setCurrentFolder(null);
    }, [filterFolder, currentFolder, folders, getDescendantIds, allCards, cardFolders, onDeleteCard]);
    const moveCardToFolder = useCallback((cardId, folderId) => {
        setCardFolders(prev => {
            const next = { ...prev };
            if (folderId === 'none') {
                delete next[cardId];
            } else {
                next[cardId] = folderId;
            }
            return next;
        });
        setShowMoveModal(null);
    }, []);
    // Batch move selected cards to folder
    const batchMoveToFolder = useCallback((folderId) => {
        setCardFolders(prev => {
            const next = { ...prev };
            selectedCards.forEach(cardId => {
                if (folderId === 'none') {
                    delete next[cardId];
                } else {
                    next[cardId] = folderId;
                }
            });
            return next;
        });
        setShowBatchMoveModal(false);
        setSelectedCards(new Set());
        setIsSelectMode(false);
    }, [selectedCards]);
    // Batch delete selected cards
    const batchDeleteSelected = useCallback(() => {
        if (selectedCards.size === 0) return;
        setDeleteConfirm({ type: 'batch', count: selectedCards.size });
    }, [selectedCards]);
    // Request single card delete (shows confirmation modal)
    const requestDeleteCard = useCallback((cardId, cardFront) => {
        setDeleteConfirm({ type: 'single', cardId, cardFront });
    }, []);
    // Confirm and execute delete
    const confirmDelete = useCallback(async () => {
        if (!deleteConfirm) return;
        if (deleteConfirm.type === 'single') {
            await onDeleteCard(deleteConfirm.cardId, deleteConfirm.cardFront);
        } else if (deleteConfirm.type === 'batch') {
            for (const cardId of selectedCards) {
                await onDeleteCard(cardId, '');
            }
            setSelectedCards(new Set());
            setIsSelectMode(false);
        }
        setDeleteConfirm(null);
    }, [deleteConfirm, selectedCards, onDeleteCard]);
    // Toggle card selection
    const toggleCardSelection = useCallback((cardId) => {
        setSelectedCards(prev => {
            const next = new Set(prev);
            if (next.has(cardId)) next.delete(cardId);
            else next.add(cardId);
            return next;
        });
    }, []);
    // Get direct children folders of a parent
    const getChildFolders = useCallback((parentId) => {
        return folders.filter(f => (f.parentId || null) === parentId);
    }, [folders]);
    // Get recursive card count for a folder (includes sub-folder cards)
    const getRecursiveCardCount = useCallback((folderId) => {
        let count = Object.values(cardFolders).filter(fId => fId === folderId).length;
        const children = folders.filter(f => f.parentId === folderId);
        children.forEach(c => { count += getRecursiveCardCount(c.id); });
        return count;
    }, [folders, cardFolders]);
    // Direct card count for a folder (not sub-folders)
    const getDirectCardCount = useCallback((folderId) => {
        return Object.values(cardFolders).filter(fId => fId === folderId).length;
    }, [cardFolders]);
    // Folder counts (root folders with recursive counts)
    const foldersWithCounts = useMemo(() => {
        return folders.filter(f => !f.parentId).map(f => ({
            ...f,
            count: getRecursiveCardCount(f.id),
            subFolderCount: folders.filter(sf => sf.parentId === f.id).length
        }));
    }, [folders, cardFolders, getRecursiveCardCount]);
    const unfiledCount = useMemo(() => {
        return allCards.filter(c => !cardFolders[c.id]).length;
    }, [allCards, cardFolders]);
    // Build breadcrumb path from root to a folder
    const getFolderPath = useCallback((folderId) => {
        const path = [];
        let current = folderId;
        while (current) {
            const f = folders.find(f => f.id === current);
            if (!f) break;
            path.unshift({ id: f.id, name: f.name });
            current = f.parentId || null;
        }
        return path;
    }, [folders]);
    // Progressive loading
    const [displayedCount, setDisplayedCount] = useState(50);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const handleSearchChange = useCallback((value) => {
        setSearchTerm(value);
    }, []);
    // Restore filters
    const previousSavedFiltersRef = useRef(null);
    const isRestoringRef = useRef(false);
    useEffect(() => {
        if (savedFilters && JSON.stringify(previousSavedFiltersRef.current) !== JSON.stringify(savedFilters)) {
            isRestoringRef.current = true;
            previousSavedFiltersRef.current = savedFilters;
            setFilterLevel(savedFilters.filterLevel || 'all');
            setFilterPos(savedFilters.filterPos || 'all');
            setFilterFolder(savedFilters.filterFolder || 'all');
            setSortOrder(savedFilters.sortOrder || 'newest');
            setSearchTerm(savedFilters.searchTerm || '');
            setTimeout(() => { isRestoringRef.current = false; }, 50);
        }
    }, [savedFilters]);
    useEffect(() => {
        if (isRestoringRef.current || !onFiltersChange) return;
        onFiltersChange({ filterLevel, filterPos, filterFolder, sortOrder, searchTerm });
    }, [filterLevel, filterPos, filterFolder, sortOrder, searchTerm, onFiltersChange]);
    const resetFilters = useCallback(() => {
        setFilterLevel('all');
        setFilterPos('all');
        setFilterFolder('all');
        setSortOrder('newest');
        setSearchTerm('');
    }, []);
    // Pre-compute
    const preprocessedCards = useMemo(() => {
        return allCards.map(card => {
            if (!card._searchableText) {
                card._searchableText = [
                    card.front?.toLowerCase() || '',
                    card.back?.toLowerCase() || '',
                    card.synonym?.toLowerCase() || '',
                    card.sinoVietnamese?.toLowerCase() || ''
                ].join(' ');
            }
            if (card._timestamp === undefined) {
                card._timestamp = card.createdAt?.getTime() || 0;
            }
            return card;
        });
    }, [allCards]);
    // Filtering
    // Check if we're in folder browse mode (folders exist, no search/filter active, showing root)
    // Folder browse mode: we're at root or inside a folder, no search/filter active
    const isInFolderBrowseMode = useMemo(() => {
        if (folders.length === 0) return false;
        if (filterLevel !== 'all' || filterPos !== 'all' || filterFolder !== 'all' || deferredSearchTerm.trim() !== '') return false;
        // At root level
        if (currentFolder === null) return true;
        // Inside a real folder that has sub-folders — stay in browse mode
        if (currentFolder !== '__all__' && currentFolder !== 'unfiled') {
            const hasSubFolders = folders.some(f => f.parentId === currentFolder);
            if (hasSubFolders) return true;
        }
        return false;
    }, [folders, currentFolder, filterLevel, filterPos, filterFolder, deferredSearchTerm]);
    const filteredCards = useMemo(() => {
        const searchTermLower = deferredSearchTerm.trim().toLowerCase();
        const hasSearch = searchTermLower.length > 0;
        const hasLevelFilter = filterLevel !== 'all';
        const hasPosFilter = filterPos !== 'all';
        const hasFolderFilter = filterFolder !== 'all';
        // When inside a specific folder via folder browse mode, filter by that folder
        const effectiveFolderFilter = currentFolder !== null ? currentFolder : (hasFolderFilter ? filterFolder : null);
        const hasAnyFilter = hasSearch || hasLevelFilter || hasPosFilter || hasFolderFilter;
        let result;
        if (!hasAnyFilter) {
            result = [...preprocessedCards];
        } else {
            result = [];
            for (let i = 0; i < preprocessedCards.length; i++) {
                const card = preprocessedCards[i];
                if (hasSearch && !card._searchableText.includes(searchTermLower)) continue;
                if (hasLevelFilter && card.level !== filterLevel) continue;
                if (hasPosFilter && card.pos !== filterPos) continue;
                if (hasFolderFilter) {
                    if (filterFolder === 'unfiled' && cardFolders[card.id]) continue;
                    if (filterFolder !== 'unfiled' && cardFolders[card.id] !== filterFolder) continue;
                }
                // Apply folder browse filter
                if (effectiveFolderFilter !== null && !hasFolderFilter) {
                    if (effectiveFolderFilter === 'unfiled') {
                        if (cardFolders[card.id]) continue;
                    } else {
                        if (cardFolders[card.id] !== effectiveFolderFilter) continue;
                    }
                }
                result.push(card);
            }
        }
        // If in folder browse mode (root view), don't return any cards — the folder grid handles display
        if (isInFolderBrowseMode) return [];
        if (sortOrder === 'newest') {
            result.sort((a, b) => b._timestamp - a._timestamp);
        } else {
            result.sort((a, b) => a._timestamp - b._timestamp);
        }
        return result;
    }, [preprocessedCards, filterLevel, filterPos, filterFolder, sortOrder, deferredSearchTerm, cardFolders, currentFolder, isInFolderBrowseMode]);
    useEffect(() => { setDisplayedCount(50); }, [filterLevel, filterPos, filterFolder, sortOrder, deferredSearchTerm]);
    const displayedCards = useMemo(() => filteredCards.slice(0, displayedCount), [filteredCards, displayedCount]);
    // Load more on scroll
    const handleScroll = useCallback(() => {
        const scrollY = window.scrollY || window.pageYOffset;
        const windowHeight = window.innerHeight;
        const documentHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
        if (scrollY + windowHeight >= documentHeight - 800 && displayedCount < filteredCards.length && !isLoadingMore) {
            setIsLoadingMore(true);
            requestAnimationFrame(() => {
                setDisplayedCount(prev => Math.min(prev + 50, filteredCards.length));
                setIsLoadingMore(false);
            });
        }
    }, [displayedCount, filteredCards.length, isLoadingMore]);
    useEffect(() => {
        window.addEventListener('scroll', handleScroll, { passive: true });
        document.addEventListener('scroll', handleScroll, { passive: true });
        return () => { window.removeEventListener('scroll', handleScroll); document.removeEventListener('scroll', handleScroll); };
    }, [handleScroll]);
    const loadMore = useCallback(() => {
        setDisplayedCount(prev => Math.min(prev + 100, filteredCards.length));
    }, [filteredCards.length]);
    // Scroll to card
    useEffect(() => {
        if (scrollToCardId) {
            const cardIndex = filteredCards.findIndex(c => c.id === scrollToCardId);
            if (cardIndex >= displayedCount) setDisplayedCount(cardIndex + 10);
            setTimeout(() => {
                const element = document.querySelector(`[data-card-id="${scrollToCardId}"]`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    element.classList.add('ring-2', 'ring-emerald-500');
                    setTimeout(() => { element.classList.remove('ring-2', 'ring-emerald-500'); }, 2000);
                    if (onScrollComplete) onScrollComplete();
                }
            }, 100);
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [scrollToCardId, filteredCards, onScrollComplete, displayedCount]);
    // Stats
    const stats = useMemo(() => {
        const total = allCards.length;
        const now = Date.now();
        const threshold = now + getLearnAheadLimitMs();
        const dueCards = allCards.filter(c => isVocabCardDue(c, threshold)).length;
        const newCards = allCards.filter(c => c.intervalIndex_back === -1 || c.intervalIndex_back === undefined).length;
        return { total, dueCards, newCards };
    }, [allCards]);
    // Get folder name for a card
    const getFolderName = useCallback((cardId) => {
        const folderId = cardFolders[cardId];
        if (!folderId) return null;
        const folder = folders.find(f => f.id === folderId);
        return folder?.name || null;
    }, [cardFolders, folders]);
    const hasActiveFilters = filterLevel !== 'all' || filterPos !== 'all' || filterFolder !== 'all' || searchTerm.trim() !== '' || currentFolder !== null;
    // Get name of current folder for breadcrumb
    const currentFolderName = useMemo(() => {
        if (currentFolder === null) return null;
        if (currentFolder === '__all__') return t('listView.allVocabCard', 'Tất cả từ vựng');
        if (currentFolder === 'unfiled') return t('listView.unfiledCards', 'Chưa phân loại');
        const f = folders.find(f => f.id === currentFolder);
        return f?.name || t('listView.folders', 'Thư mục');
    }, [currentFolder, folders]);
    // Cards directly in current folder (for folder browse mode)
    const currentFolderCards = useMemo(() => {
        if (currentFolder === null) return [];
        let result;
        if (currentFolder === '__all__') {
            result = [...preprocessedCards];
        } else if (currentFolder === 'unfiled') {
            result = preprocessedCards.filter(c => !cardFolders[c.id]);
        } else {
            // Only direct cards (not sub-folder cards)
            result = preprocessedCards.filter(c => cardFolders[c.id] === currentFolder);
        }
        if (sortOrder === 'newest') {
            result.sort((a, b) => b._timestamp - a._timestamp);
        } else {
            result.sort((a, b) => a._timestamp - b._timestamp);
        }
        return result;
    }, [currentFolder, preprocessedCards, cardFolders, sortOrder]);
    // Sub-folders of current folder (for folder browse mode)
    const currentSubFolders = useMemo(() => {
        if (currentFolder === null || currentFolder === '__all__' || currentFolder === 'unfiled') return [];
        return folders
            .filter(f => f.parentId === currentFolder)
            .map(f => ({ ...f, count: getRecursiveCardCount(f.id), subFolderCount: folders.filter(sf => sf.parentId === f.id).length }));
    }, [currentFolder, folders, getRecursiveCardCount]);
    // Override displayedCards when inside a folder browse
    const effectiveDisplayedCards = currentFolder !== null ? currentFolderCards.slice(0, displayedCount) : displayedCards;
    // Select/deselect ALL filtered cards (not just displayed/paginated)
    const toggleSelectAll = useCallback(() => {
        const allTargetCards = currentFolder !== null ? currentFolderCards : filteredCards;
        if (selectedCards.size > 0 && selectedCards.size === allTargetCards.length) {
            setSelectedCards(new Set());
        } else {
            setSelectedCards(new Set(allTargetCards.map(c => c.id)));
        }
    }, [selectedCards.size, currentFolder, currentFolderCards, filteredCards]);
    // State for inline sub-folder creation
    const [newSubFolderInput, setNewSubFolderInput] = useState('');
    const [showNewSubFolderInput, setShowNewSubFolderInput] = useState(false);
    // Open a folder
    const openFolder = useCallback((folderId) => {
        setCurrentFolder(folderId);
        setSelectedCards(new Set());
        setDisplayedCount(50);
        setShowNewSubFolderInput(false);
    }, []);
    // Go back — to parent folder or root
    const goBackToFolders = useCallback(() => {
        if (currentFolder && currentFolder !== '__all__' && currentFolder !== 'unfiled') {
            const current = folders.find(f => f.id === currentFolder);
            if (current?.parentId) {
                setCurrentFolder(current.parentId);
            } else {
                setCurrentFolder(null);
            }
        } else {
            setCurrentFolder(null);
        }
        setSelectedCards(new Set());
        setShowNewSubFolderInput(false);
    }, [currentFolder, folders]);
    return (
        <div className="w-full pb-8">
            <TopTabBar tabs={VOCAB_TABS} />
            <div className="max-w-5xl mx-auto space-y-6 px-4 md:px-8 mt-4 animate-fade-in">
                {/* Modals */}
                {editingCard && (
                    <EditCardModal card={editingCard} onSave={onSaveChanges} onClose={() => setEditingCard(null)} onGeminiAssist={onGeminiAssist} allCards={allCards} />
                )}
                {showFolderManager && (
                    <FolderManagerModal
                        folders={foldersWithCounts}
                        onClose={() => setShowFolderManager(false)}
                        onCreateFolder={createFolder}
                        onRenameFolder={renameFolder}
                        onDeleteFolder={deleteFolder}
                    />
                )}
                {/* Batch move to folder modal */}
                {showBatchMoveModal && (
                    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-xl p-5 w-[350px] max-w-[90vw] shadow-2xl space-y-3">
                            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Folder className="w-5 h-5 text-emerald-500" /> {t('listView.moveCardsModalTitle', 'Chuyển {count} từ vào thư mục').replace('{count}', selectedCards.size)}
                            </h3>
                            <div className="max-h-[250px] overflow-y-auto space-y-1">
                                <button
                                    onClick={() => batchMoveToFolder('none')}
                                    className="w-full text-left flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <Folder className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-500 italic">{t('listView.unfiledCards', 'Chưa phân loại')}</span>
                                </button>
                                {folders.map(f => (
                                    <button
                                        key={f.id}
                                        onClick={() => batchMoveToFolder(f.id)}
                                        className="w-full text-left flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <Folder className="w-4 h-4 text-emerald-400" />
                                        <span className="text-sm text-gray-700 dark:text-gray-300">{f.name}</span>
                                    </button>
                                ))}
                                {folders.length === 0 && (
                                    <p className="text-center text-sm text-gray-400 py-4">{t('listView.noFoldersYet', 'Chưa có thư mục nào. Hãy tạo thư mục trước!')}</p>
                                )}
                            </div>
                            <button onClick={() => setShowBatchMoveModal(false)} className="w-full py-2 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors">{t('common.close', 'Đóng')}</button>
                        </div>
                    </div>
                )}
                {/* Move to folder modal */}
                {showMoveModal && (
                    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-xl p-5 w-[350px] max-w-[90vw] shadow-2xl space-y-3">
                            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Folder className="w-5 h-5 text-emerald-500" /> {t('listView.chooseFolderModalTitle', 'Chọn thư mục')}
                            </h3>
                            <div className="max-h-[250px] overflow-y-auto space-y-1">
                                <button
                                    onClick={() => moveCardToFolder(showMoveModal, 'none')}
                                    className="w-full text-left flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <Folder className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-500 italic">{t('listView.unfiledCards', 'Chưa phân loại')}</span>
                                </button>
                                {folders.map(f => (
                                    <button
                                        key={f.id}
                                        onClick={() => moveCardToFolder(showMoveModal, f.id)}
                                        className={`w-full text-left flex items-center gap-3 p-3 rounded-lg transition-colors ${cardFolders[showMoveModal] === f.id
                                            ? 'bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700'
                                            : 'hover:bg-gray-50 dark:hover:bg-slate-700'
                                            }`}
                                    >
                                        <Folder className={`w-4 h-4 ${cardFolders[showMoveModal] === f.id ? 'text-emerald-500' : 'text-gray-400'}`} />
                                        <span className={`text-sm ${cardFolders[showMoveModal] === f.id ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-gray-700 dark:text-gray-300'}`}>{f.name}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setShowMoveModal(null)} className="w-full py-2 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors">{t('common.close', 'Đóng')}</button>
                        </div>
                    </div>
                )}
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
                            <div className="p-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                                <List className="w-6 h-6" />
                            </div>
                            <span>{t('listView.title', 'Danh sách từ vựng')}</span>
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                            {t('listView.subtitle', 'Quản lý, phân loại và chỉnh sửa {count} thẻ từ vựng').replace('{count}', allCards.length)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <button onClick={() => setShowFolderManager(true)}
                            className="px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-700 dark:text-slate-200 rounded-2xl text-xs sm:text-sm font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer active:scale-95">
                            <FolderPlus className="w-4 h-4 text-emerald-500" /> <span>{t('listView.folders', 'Thư mục')}</span>
                        </button>
                        <button onClick={() => onExport(allCards)}
                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer active:scale-95">
                            <Upload className="w-4 h-4" /> <span>{t('listView.exportFile', 'Xuất file')}</span>
                        </button>
                    </div>
                </div>

                {/* Telemetry Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-md">
                        <div className="text-2xl sm:text-3xl font-black font-mono text-cyan-600 dark:text-cyan-400">{stats.total}</div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{t('listView.totalVocab', 'Tổng từ vựng')}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-md">
                        <div className="text-2xl sm:text-3xl font-black font-mono text-rose-500">{stats.dueCards}</div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{t('listView.dueReview', 'Cần ôn tập')}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-md">
                        <div className="text-2xl sm:text-3xl font-black font-mono text-sky-500">{stats.newCards}</div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{t('listView.notLearned', 'Chưa học')}</div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800/80 shadow-md">
                        <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-500">{stats.total > 0 ? Math.round(((stats.total - stats.newCards) / stats.total) * 100) : 0}%</div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{t('listView.mastered', 'Đã thuộc')}</div>
                    </div>
                </div>

                {/* Glassmorphic Search & Filter Bar */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xl space-y-3.5">
                    {/* Search */}
                    <div className="relative">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t('listView.searchPlaceholder', 'Tìm kiếm từ vựng, Hán Việt, nghĩa...')}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 pl-11 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-sm font-medium transition-all"
                        />
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        {searchTerm && (
                            <button onClick={() => setSearchTerm('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg">
                                <X className="w-4 h-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" />
                            </button>
                        )}
                    </div>
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono font-bold mr-1">
                            <Filter className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{t('listView.filter', 'BỘ LỌC')}</span>
                        </div>
                        {/* POS filter */}
                        <select value={filterPos} onChange={(e) => setFilterPos(e.target.value)}
                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-0 focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                            <option value="all">{t('listView.allPos', 'Từ loại')}</option>
                            {Object.entries(POS_TYPES).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
                        </select>
                        {/* Sort */}
                        <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}
                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-0 focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                            <option value="newest">{t('listView.newest', 'Mới nhất')}</option>
                            <option value="oldest">{t('listView.oldest', 'Cũ nhất')}</option>
                        </select>
                        {/* Folder filter */}
                        {folders.length > 0 && (
                            <>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <select value={filterFolder} onChange={(e) => setFilterFolder(e.target.value)}
                                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-0 focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                                    <option value="all">{t('listView.allFolders', '📁 Tất cả')}</option>
                                    <option value="unfiled">{t('listView.unfiledFolder', '📂 Chưa phân loại')}</option>
                                    {folders.map(f => (<option key={f.id} value={f.id}>📁 {f.name}</option>))}
                                </select>
                            </>
                        )}
                    </div>
                    {/* Active filter info / search results */}
                    {(hasActiveFilters && !isInFolderBrowseMode) || deferredSearchTerm.trim() ? (
                        <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-xs text-slate-500 font-medium">
                                {deferredSearchTerm.trim() ? (
                                    <span>{t('listView.searchResultsFound', 'Tìm thấy {count} kết quả cho "{query}"').replace('{count}', currentFolder !== null ? currentFolderCards.length : filteredCards.length).replace('{query}', deferredSearchTerm.trim())}</span>
                                ) : (
                                    <span>{t('listView.filteredCount', 'Đã lọc: {count} từ vựng').replace('{count}', currentFolder !== null ? currentFolderCards.length : filteredCards.length)}</span>
                                )}
                            </span>
                            <button onClick={() => { resetFilters(); setCurrentFolder(null); }}
                                className="px-3 py-1.5 text-xs font-bold rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors flex items-center gap-1 cursor-pointer">
                                <X className="w-3.5 h-3.5" /> {t('listView.clearFilter', 'Bỏ lọc')}
                            </button>
                        </div>
                    ) : null}
                </div>
                {/* Selection banner (like KanjiSRSListScreen) */}
                {selectedCards.size > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-red-700 dark:text-red-300">
                                {t('listView.selectedCount', 'Đã chọn {count} từ vựng').replace('{count}', selectedCards.size)}
                            </span>
                            <button
                                onClick={() => setSelectedCards(new Set())}
                                className="text-xs text-red-500 hover:text-red-700 underline"
                            >
                                {t('listView.deselectAll', 'Bỏ chọn tất cả')}
                            </button>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => folders.length > 0 ? setShowBatchMoveModal(true) : setShowFolderManager(true)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors"
                            >
                                <Folder className="w-4 h-4" /> {t('listView.moveFolder', 'Chuyển thư mục')}
                            </button>
                            <button
                                onClick={batchDeleteSelected}
                                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
                            >
                                <Trash2 className="w-4 h-4" /> {t('listView.deleteFromList', 'Xóa khỏi danh sách')}
                            </button>
                        </div>
                    </div>
                )}
                {/* ====== FOLDER BROWSE MODE — Windows Explorer style ====== */}
                {isInFolderBrowseMode ? (
                    <div className="space-y-4">
                        {/* Breadcrumb */}
                        {currentFolder !== null && (
                            <div className="flex items-center gap-1.5 text-sm flex-wrap">
                                <button onClick={() => setCurrentFolder(null)}
                                    className="p-2.5 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 shadow-md border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all hover:scale-105">
                                    <ChevronLeft className="w-4 h-4" /> {t('listView.rootFolder', 'Thư mục gốc')}
                                </button>
                                {getFolderPath(currentFolder).map((seg, i, arr) => (
                                    <React.Fragment key={seg.id}>
                                        <span className="text-gray-400">/</span>
                                        {i < arr.length - 1 ? (
                                            <button onClick={() => openFolder(seg.id)} className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">{seg.name}</button>
                                        ) : (
                                            <span className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                                                <Folder className="w-3.5 h-3.5 text-amber-500" /> {seg.name}
                                            </span>
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>
                        )}
                        {/* Info bar */}
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500 dark:text-gray-400 flex-1">
                                {currentFolder === null
                                    ? `📁 ${folders.filter(f => !f.parentId).length} thư mục · ${allCards.length} từ vựng`
                                    : `${currentSubFolders.length} thư mục con · ${currentFolderCards.length} từ vựng`
                                }
                            </span>
                            {/* Create sub-folder button when inside a folder */}
                            {currentFolder !== null && (
                                showNewSubFolderInput ? (
                                    <div className="flex gap-1.5 items-center">
                                        <input type="text" value={newSubFolderInput}
                                            onChange={(e) => setNewSubFolderInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && newSubFolderInput.trim()) {
                                                    createFolder(newSubFolderInput.trim(), currentFolder);
                                                    setNewSubFolderInput(''); setShowNewSubFolderInput(false);
                                                }
                                                if (e.key === 'Escape') setShowNewSubFolderInput(false);
                                            }}
                                            autoFocus placeholder={t('listView.newSubfolderPlaceholder', 'Tên thư mục con...')}
                                            className="px-2 py-1 bg-gray-50 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-1 focus:ring-emerald-500 w-40"
                                        />
                                        <button onClick={() => {
                                            if (newSubFolderInput.trim()) { createFolder(newSubFolderInput.trim(), currentFolder); setNewSubFolderInput(''); setShowNewSubFolderInput(false); }
                                        }} className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-medium"><Plus className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => setShowNewSubFolderInput(false)} className="text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>
                                    </div>
                                ) : (
                                    <button onClick={() => setShowNewSubFolderInput(true)}
                                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors flex items-center gap-1">
                                        <FolderPlus className="w-3.5 h-3.5" /> {t('listView.subfolder', 'Thư mục con')}
                                    </button>
                                )
                            )}
                            {onNavigateToImport && (
                                <button onClick={onNavigateToImport}
                                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors flex items-center gap-1">
                                    <Download className="w-3.5 h-3.5" /> {t('listView.importFile', 'Nhập File')}
                                </button>
                            )}
                        </div>
                        {/* Folder Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                            {/* "All cards" tile - only at root */}
                            {currentFolder === null && (
                                <button
                                    onClick={() => openFolder('__all__')}
                                    className="flex flex-col items-center gap-2 p-5 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/20 border-2 border-emerald-200 dark:border-emerald-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg transition-all cursor-pointer group"
                                >
                                    <div className="w-14 h-14 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <List className="w-7 h-7 text-emerald-500" />
                                    </div>
                                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{t('listView.allVocabCard', 'Tất cả từ vựng')}</span>
                                    <span className="text-xs text-emerald-500 dark:text-emerald-400 font-medium">{t('listView.wordsUnit', '{count} từ').replace('{count}', allCards.length)}</span>
                                </button>
                            )}
                            {/* Folder tiles (root or sub-folders) */}
                            {(currentFolder === null ? foldersWithCounts : currentSubFolders).map(f => (
                                <button
                                    key={f.id}
                                    onClick={() => openFolder(f.id)}
                                    className="flex flex-col items-center gap-2 p-5 rounded-xl bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg transition-all cursor-pointer group"
                                >
                                    <div className="w-14 h-14 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Folder className="w-7 h-7 text-amber-500" />
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-200 truncate max-w-full">{f.name}</span>
                                    <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500 font-medium">
                                        <span>{t('listView.wordsUnit', '{count} từ').replace('{count}', f.count)}</span>
                                        {f.subFolderCount > 0 && <span>{t('listView.foldersUnit', '· {count} thư mục').replace('{count}', f.subFolderCount)}</span>}
                                    </div>
                                </button>
                            ))}
                            {/* Unfiled tile - only at root */}
                            {currentFolder === null && unfiledCount > 0 && (
                                <button
                                    onClick={() => openFolder('unfiled')}
                                    className="flex flex-col items-center gap-2 p-5 rounded-xl bg-white dark:bg-slate-800 border-2 border-dashed border-gray-300 dark:border-slate-600 hover:border-gray-400 dark:hover:border-slate-500 hover:shadow-lg transition-all cursor-pointer group"
                                >
                                    <div className="w-14 h-14 rounded-xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Folder className="w-7 h-7 text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400">{t('listView.unfiledCards', 'Chưa phân loại')}</span>
                                    <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">{t('listView.wordsUnit', '{count} từ').replace('{count}', unfiledCount)}</span>
                                </button>
                            )}
                        </div>
                        {/* Cards directly in this folder (if any) */}
                        {currentFolder !== null && currentFolderCards.length > 0 && (
                            <>
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 h-px bg-gray-200 dark:bg-slate-700"></div>
                                    <span className="text-xs text-gray-400 font-medium">{t('listView.wordsInFolder', 'Từ vựng trong thư mục này ({count})').replace('{count}', currentFolderCards.length)}</span>
                                    <div className="flex-1 h-px bg-gray-200 dark:bg-slate-700"></div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {effectiveDisplayedCards.map(card => {
                                        const isSelected = selectedCards.has(card.id);
                                        return (
                                            <div key={card.id}
                                                onClick={() => toggleCardSelection(card.id)}
                                                className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${isSelected
                                                    ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
                                                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-emerald-300'}`}>
                                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${isSelected ? 'bg-red-500 border-red-500 text-white' : 'border-gray-300 dark:border-slate-600'}`}>
                                                    {isSelected && <span className="text-[10px]">&#10003;</span>}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                        <FuriganaText text={card.frontWithFurigana || card.front} knownReading={card.reading} forceHide={true} />
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{card.back}</div>
                                                </div>
                                                {card.level && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400 flex-shrink-0">{card.level}</span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                        {/* Show message if folder is empty */}
                        {currentFolder !== null && currentSubFolders.length === 0 && currentFolderCards.length === 0 && (
                            <div className="text-center py-12 space-y-3">
                                <Folder className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto" />
                                <p className="text-gray-500 dark:text-gray-400">Thư mục này trống</p>
                                <p className="text-sm text-gray-400">Bạn có thể tạo thư mục con hoặc chuyển từ vựng vào đây</p>
                            </div>
                        )}
                    </div>
                ) : (
                    /* ====== CARD LIST MODE (inside folder, or no folders, or search active) ====== */
                    <div className="space-y-4">
                        {/* Breadcrumb when inside a folder */}
                        {currentFolder !== null && (
                            <div className="flex items-center gap-2 text-sm">
                                <button
                                    onClick={goBackToFolders}
                                    className="p-2.5 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 shadow-md border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all hover:scale-105"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    Thư mục
                                </button>
                                <span className="text-gray-400">/</span>
                                <span className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                                    <Folder className="w-4 h-4 text-amber-500" />
                                    {currentFolderName}
                                </span>
                                <span className="text-xs text-gray-400 ml-2">
                                    {currentFolderCards.length} từ vựng
                                </span>
                            </div>
                        )}
                        {/* Import buttons bar */}
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500 dark:text-gray-400 flex-1">
                                {currentFolder !== null ? currentFolderCards.length : filteredCards.length} từ vựng
                            </span>
                            <button
                                onClick={toggleSelectAll}
                                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                            >
                                {selectedCards.size > 0 && selectedCards.size === (currentFolder !== null ? currentFolderCards : filteredCards).length ? t('listView.deselectAll', 'Bỏ chọn tất cả') : t('listView.selectAll', 'Chọn tất cả ({count})').replace('{count}', currentFolder !== null ? currentFolderCards.length : filteredCards.length)}
                            </button>
                            {onNavigateToImport && (
                                <button onClick={onNavigateToImport}
                                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors flex items-center gap-1">
                                    <Download className="w-3.5 h-3.5" /> {t('listView.importFile', 'Nhập File')}
                                </button>
                            )}
                        </div>
                        {/* Vocabulary Cards Grid */}
                        {(currentFolder !== null ? currentFolderCards.length : filteredCards.length) === 0 ? (
                            <div className="text-center py-16 space-y-4">
                                <List className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto" />
                                <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400">Không tìm thấy từ vựng nào</h3>
                                <p className="text-sm text-gray-400 dark:text-gray-500">{currentFolder !== null ? 'Thư mục này chưa có từ vựng nào' : 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm'}</p>
                                {currentFolder !== null && (
                                    <button onClick={goBackToFolders} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors">
                                        Quay lại thư mục
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {(currentFolder !== null ? effectiveDisplayedCards : displayedCards).map(card => {
                                    const folderName = getFolderName(card.id);
                                    const isSelected = selectedCards.has(card.id);
                                    const isExpanded = expandedCardIds.has(card.id);
                                    return (
                                        <div
                                            key={card.id}
                                            data-card-id={card.id}
                                            onClick={() => toggleCardExpanded(card.id)}
                                            className={`group relative flex flex-col items-stretch p-3 rounded-xl border transition-all cursor-pointer ${isSelected
                                                ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 ring-1 ring-red-300'
                                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500/50 shadow-sm hover:shadow-md'
                                                }`}
                                        >
                                            {/* Main row */}
                                            <div className="flex items-center gap-3 w-full">
                                                {/* Checkbox */}
                                                <div
                                                    onClick={(e) => { e.stopPropagation(); toggleCardSelection(card.id); }}
                                                    className="flex-shrink-0"
                                                >
                                                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${isSelected
                                                        ? 'bg-red-500 border-red-500 text-white'
                                                        : 'border-gray-300 dark:border-slate-600 group-hover:border-emerald-400'
                                                        }`}>
                                                        {isSelected && <span className="text-xs leading-none">✓</span>}
                                                    </div>
                                                </div>
                                                {/* Audio + content */}
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); onPlayAudio(card.audioBase64 || null, card.front, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null); }}
                                                        className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                                                        title={t('common.pronounce', 'Phát âm thanh')}
                                                    >
                                                        <Volume2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="font-bold text-gray-800 dark:text-gray-200 text-sm">
                                                                <FuriganaText text={card.frontWithFurigana || card.front} knownReading={card.reading} forceHide={true} />
                                                            </span>
                                                            {card.sinoVietnamese && (
                                                                <span className="text-[10px] font-medium text-pink-500 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/30 px-1.5 rounded">{card.sinoVietnamese}</span>
                                                            )}
                                                            {card.level && (
                                                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold ${getLevelColor(card.level)}`}>{card.level}</span>
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{card.back}</div>
                                                        {folderName && (
                                                            <div className="flex items-center gap-1 mt-0.5">
                                                                <Folder className="w-3 h-3 text-emerald-400" />
                                                                <span className="text-[10px] text-emerald-500 dark:text-emerald-400 font-medium">{folderName}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {/* SRS badge & details trigger */}
                                                <div className="flex-shrink-0 flex items-center gap-1.5">
                                                    <SrsStatusCell intervalIndex={card.intervalIndex_back} nextReview={card.nextReview_back} currentInterval={card.currentInterval_back} hasData={true} asDiv={true} state={card.srsState} />
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); toggleCardExpanded(card.id); }}
                                                        className="text-gray-400 hover:text-emerald-500 transition-colors p-1"
                                                        title={isExpanded ? t('common.collapse', 'Thu gọn chi tiết') : t('common.viewDetails', 'Xem chi tiết')}
                                                    >
                                                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                                    </button>
                                                </div>
                                            </div>
                                            {/* Expanded details container */}
                                            {isExpanded && (
                                                <div className="mt-2.5 border-t border-gray-150 dark:border-slate-700/60 pt-2.5 space-y-2.5 w-full text-left" onClick={(e) => e.stopPropagation()}>
                                                    {card.synonym && (
                                                        <div className="flex items-start gap-1.5 text-xs text-slate-650 dark:text-slate-350">
                                                            <span className="font-semibold text-emerald-500 shrink-0">{t('listView.synonymLabel', 'Đồng nghĩa:')}</span>
                                                            <span className="font-japanese font-medium"><FuriganaText text={card.synonym} /></span>
                                                        </div>
                                                    )}
                                                    {card.nuance && (
                                                        <div className="flex items-start gap-1.5 text-xs text-slate-655 dark:text-slate-355 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                                                            <span className="text-amber-600 dark:text-amber-400 font-bold shrink-0">{t('listView.nuanceLabel', '💡 Sắc thái/Ngữ cảnh:')}</span>
                                                            <span className="leading-relaxed">{card.nuance}</span>
                                                        </div>
                                                    )}
                                                    {(card.example || card.exampleMeaning) && (
                                                        <div className="space-y-2 mt-1">
                                                            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">{t('listView.exampleLabel', 'Ví dụ minh họa:')}</div>
                                                            <div className="bg-slate-50 dark:bg-slate-900/40 rounded-xl p-3 border border-slate-100 dark:border-slate-800 space-y-2.5">
                                                                {card.example ? (
                                                                    card.example.split('\n').map(e => e.trim()).filter(e => e).map((ex, idx) => {
                                                                        const meaning = (card.exampleMeaning || '').split('\n')[idx]?.trim();
                                                                        return (
                                                                            <div key={idx} className="relative group/ex border-l-2 border-emerald-500/30 pl-2.5 pr-8">
                                                                                <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-japanese leading-relaxed">
                                                                                    <FuriganaText text={ex} />
                                                                                </div>
                                                                                {meaning && (
                                                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">{meaning}</div>
                                                                                )}
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        speakExampleSentence(ex);
                                                                                    }}
                                                                                    className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                                                                    title={t('common.pronounce', 'Nghe câu ví dụ')}
                                                                                >
                                                                                    <Volume2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    })
                                                                ) : (
                                                                    card.exampleMeaning && (
                                                                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">{card.exampleMeaning}</p>
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            {/* Hover action buttons */}
                                            <div
                                                onClick={(e) => e.stopPropagation()}
                                                className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 flex gap-0.5 transition-all bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 shadow-sm"
                                            >
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setShowMoveModal(card.id); }}
                                                    className="p-1 text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded transition-colors"
                                                    title={t('listView.moveFolder', 'Chuyển thư mục')}
                                                >
                                                    <Folder className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setEditingCard(card); }}
                                                    className="p-1 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                                                    title={t('common.edit', 'Chỉnh sửa')}
                                                >
                                                    <Edit className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); requestDeleteCard(card.id, card.front); }}
                                                    className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                                                    title={t('common.delete', 'Xóa')}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                                {/* Load more */}
                                {displayedCount < filteredCards.length && (
                                    <div className="col-span-full py-4 text-center space-y-3">
                                        {isLoadingMore ? (
                                            <div className="flex items-center justify-center gap-2 text-gray-400">
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span className="text-xs">{t('listView.loadingMore', 'Đang tải thêm...')}</span>
                                            </div>
                                        ) : (
                                            <>
                                                <p className="text-xs text-gray-400">
                                                    {t('listView.showingCount', 'Đang hiển thị {displayed} / {total} từ vựng').replace('{displayed}', displayedCount).replace('{total}', filteredCards.length)}
                                                </p>
                                                <button onClick={loadMore}
                                                    className="px-4 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors">
                                                    Tải thêm 100 từ vựng
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
            {/* Delete Confirmation Modal */}
            {
                deleteConfirm && (
                    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4" onClick={e => e.stopPropagation()}
                            style={{ animation: 'deleteModalIn 0.25s ease-out' }}>
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                                    <Trash2 className="w-6 h-6 text-red-500" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">{t('listView.deleteConfirmTitle', 'Xác nhận xóa')}</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {deleteConfirm.type === 'single'
                                            ? <>Bạn có chắc muốn xóa từ vựng <strong className="text-gray-800 dark:text-white">"{deleteConfirm.cardFront}"</strong>?</>
                                            : <>Xóa <strong className="text-red-500 text-xl">{deleteConfirm.count}</strong> từ vựng đã chọn?</>
                                        }
                                    </p>
                                </div>
                            </div>
                            <p className="text-xs text-gray-400 dark:text-gray-500">{t('listView.cannotUndo', 'Thao tác này không thể hoàn tác.')}</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-sm transition-colors"
                                >{t('common.cancel', 'Hủy')}</button>
                                <button
                                    onClick={confirmDelete}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-1.5"
                                >
                                    <Trash2 className="w-4 h-4" />{t('common.delete', 'Xóa')}</button>
                            </div>
                        </div>
                        <style>{`
                        @keyframes deleteModalIn{0%{transform:scale(0.9);opacity:0}100%{transform:scale(1);opacity:1}}
                    `}</style>
                    </div>
                )
            }
        </div>
    );
});
ListView.displayName = 'ListView';
export default ListView;
