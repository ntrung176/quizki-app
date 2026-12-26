import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    Compass, BookOpen, Repeat2, Briefcase, Eye, Volume2, VolumeX,
    Music, UserCog, Star, Footprints, X, Sparkles, CheckCircle2,
    Maximize2, Minimize2, LogOut
} from 'lucide-react';
import { ROUTES } from '../../router';
import { WORLD_ZONES, ALL_3D_VOCAB } from '../../data/japanLife3DData';
import {
    MAX_ENERGY,
    loadLocalJapanLifeState,
    saveJapanLifeState,
    fetchCloudJapanLifeState,
    getExistingJaFrontSet,
    buildGameCardPayload,
    buildJapaneseSrsQueues,
    normalizeJaKey,
} from '../../services/japanLifeService';
import {
    japanAmbient,
    stopGameAiVoice,
    playSuicaBeep,
} from '../../services/japanLifeAudioEngine';
import JapanLifeStartLobby from '../japanLife/JapanLifeStartLobby';
import Japan3DViewport from '../japanLife/Japan3DViewport';
import JapanCharacterCreator3D from '../japanLife/JapanCharacterCreator3D';
import Japan3DDialogueOverlay, { JapanDocumentModal } from '../japanLife/Japan3DDialogueOverlay';
import JapanSrsEncounterModal from '../japanLife/JapanSrsEncounterModal';
import JapanPocketVocabDrawer from '../japanLife/JapanPocketVocabDrawer';
import { showToast } from '../../utils/toast';
import { sfxGoldClink, sfxBellDing } from '../vocabGames/gameAudioEngine';

const JapanLifeScreen = ({
    userId,
    profile,
    allCards = [],
    folders = [],
    cardFolders = {},
    onAddFolder,
    handleSaveNewCard,
    onUpdateVocabSrsRating,
    awardXP,
}) => {
    const navigate = useNavigate();

    const [gameState, setGameState] = useState(() => loadLocalJapanLifeState(userId));
    // Starts cleanly at the Outside Start Lobby! Entering game switches to TRUE Fullscreen!
    const [screenMode, setScreenMode] = useState('lobby'); // 'lobby' | 'creator' | 'world'
    const [cameraMode, setCameraMode] = useState('third'); // 'third' | 'first'
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [bgmEnabled, setBgmEnabled] = useState(true);
    const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

    const [activeHotspot, setActiveHotspot] = useState(null);
    const [autoWalkRequest, setAutoWalkRequest] = useState(null);
    const [openPanel, setOpenPanel] = useState(null); // null | 'travel' | 'srs' | 'vocab' | 'bag'
    const [documentModal, setDocumentModal] = useState(null);

    // Sync localStorage & Firestore progress
    useEffect(() => {
        let mounted = true;
        const local = loadLocalJapanLifeState(userId);
        setGameState(local);

        if (userId) {
            fetchCloudJapanLifeState(userId).then((cloud) => {
                if (!mounted || !cloud) return;
                if ((cloud.updatedAt || 0) > (local.updatedAt || 0)) {
                    setGameState(cloud);
                }
            });
        }
        return () => { mounted = false; };
    }, [userId]);

    const activeZone = useMemo(
        () => WORLD_ZONES.find((z) => z.id === gameState.activeZoneId) || WORLD_ZONES[0],
        [gameState.activeZoneId]
    );

    // Manage Japanese Ambient Soundscape & Gentle BGM per 3D Zone
    useEffect(() => {
        if (screenMode === 'world' && bgmEnabled) {
            japanAmbient.startZone(activeZone.id, true);
        } else {
            japanAmbient.stop();
        }
    }, [screenMode, activeZone.id, bgmEnabled]);

    // Stop all game audio cleanly on unmount & lock body scroll in fullscreen game mode
    useEffect(() => {
        if (screenMode === 'world' || screenMode === 'creator') {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [screenMode]);

    useEffect(() => {
        const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFsChange);
        return () => {
            document.removeEventListener('fullscreenchange', onFsChange);
            japanAmbient.stop();
            stopGameAiVoice();
            document.body.style.overflow = '';
        };
    }, []);

    const toggleBrowserFullscreen = () => {
        try {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen?.().catch(() => {});
            } else {
                document.exitFullscreen?.().catch(() => {});
            }
        } catch { /* ignore */ }
    };

    const exitToLobby = () => {
        stopGameAiVoice();
        japanAmbient.stop();
        setActiveHotspot(null);
        setOpenPanel(null);
        setScreenMode('lobby');
        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        }
    };

    const commitGameState = useCallback((updater) => {
        setGameState((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            return saveJapanLifeState(userId, next);
        });
    }, [userId]);

    // Real QuizKi Japanese Vocab & SRS bridge
    const existingFrontSet = useMemo(() => getExistingJaFrontSet(allCards), [allCards]);
    const srsQueues = useMemo(
        () => buildJapaneseSrsQueues({ allCards, folders, cardFolders }),
        [allCards, folders, cardFolders]
    );

    const nextZoneMission = useMemo(() => {
        const incomplete = activeZone.hotspots.find(
            (h) => h.type !== 'srs' && !gameState.completedHotspots?.[h.id]
        );
        return incomplete || activeZone.hotspots[0];
    }, [activeZone, gameState.completedHotspots]);

    const saved3DVocabCount = useMemo(
        () => ALL_3D_VOCAB.filter((v) => existingFrontSet.has(normalizeJaKey(v.front))).length,
        [existingFrontSet]
    );

    // Save single word into QuizKi SRS
    const handleSaveSingleVocab = useCallback(async (vocabItem, locationTitle = '') => {
        if (!handleSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu thẻ vào Sổ tay SRS!', 'warning');
            return false;
        }
        if (existingFrontSet.has(normalizeJaKey(vocabItem.front))) {
            showToast(`"${vocabItem.front}" đã có sẵn trong Sổ tay SRS!`, 'info');
            return false;
        }
        const folderName = locationTitle ? `Tadaima Tokyo — ${locationTitle}` : 'Tadaima Tokyo • Sống tại Nhật';
        let folderId = folders.find((f) => f?.name === folderName)?.id || null;
        if (!folderId && onAddFolder) {
            try {
                folderId = await onAddFolder(folderName, 'Từ vựng sống tại Nhật từ thế giới 3D Tadaima Tokyo');
            } catch { /* fallback unfiled */ }
        }
        const ok = await handleSaveNewCard(buildGameCardPayload(vocabItem, folderId));
        if (ok !== false) {
            if (soundEnabled) sfxGoldClink();
            showToast(`Đã lưu "${vocabItem.front}" vào Sổ tay SRS QuizKi!`, 'success');
            window.dispatchEvent(new Event('srs-updated'));
            window.dispatchEvent(new Event('study_sets_updated'));
            return true;
        }
        return false;
    }, [handleSaveNewCard, existingFrontSet, folders, onAddFolder, soundEnabled]);

    // Bulk save chapter vocab into QuizKi SRS folder
    const handleSaveChapterToSrs = useCallback(async (location, vocabList = []) => {
        if (!handleSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu bộ từ vào Sổ tay SRS!', 'warning');
            return;
        }
        const newItems = vocabList.filter((v) => !existingFrontSet.has(normalizeJaKey(v.front)));
        if (newItems.length === 0) {
            showToast('Toàn bộ từ vựng này đã có sẵn trong Sổ tay SRS!', 'info');
            return;
        }
        const folderName = `Tadaima Tokyo — ${location.title || location.name}`;
        let folderId = folders.find((f) => f?.name === folderName)?.id || null;
        if (!folderId && onAddFolder) {
            try {
                folderId = await onAddFolder(folderName, `${location.jaTitle || location.jaName || ''} — Từ vựng sống tại Nhật`);
            } catch { /* fallback */ }
        }
        let saved = 0;
        for (const item of newItems) {
            const ok = await handleSaveNewCard(buildGameCardPayload(item, folderId));
            if (ok !== false) saved++;
        }
        if (saved > 0) {
            if (soundEnabled) sfxGoldClink();
            showToast(`Đã thêm ${saved} từ mới vào sổ tay "${folderName}" & bật SRS!`, 'success');
            window.dispatchEvent(new Event('srs-updated'));
            window.dispatchEvent(new Event('study_sets_updated'));
        }
    }, [handleSaveNewCard, existingFrontSet, folders, onAddFolder, soundEnabled]);

    // Real QuizKi SRS Card Rating
    const handleRateCardSrs = useCallback(async (cardId, rating) => {
        if (!onUpdateVocabSrsRating || !cardId) return;
        const xpReward = await onUpdateVocabSrsRating(cardId, rating);
        if (awardXP && xpReward > 0) awardXP(xpReward, 'srs_vocab');
        window.dispatchEvent(new Event('srs-updated'));
    }, [onUpdateVocabSrsRating, awardXP]);

    // Finish 3D Character Creator & enter Fullscreen World
    const handleFinishSetup = ({ character, mode }) => {
        const isExperienced = mode === 'experienced';
        commitGameState((prev) => ({
            ...prev,
            character,
            activeZoneId: isExperienced ? 'apartment' : 'airport',
            yen: isExperienced ? Math.max(prev.yen || 0, 20000) : Math.max(prev.yen || 0, 5000),
            documents: isExperienced
                ? Array.from(new Set([...(prev.documents || []), 'zairyu_card', 'suica_card']))
                : (prev.documents || []),
            energy: MAX_ENERGY,
        }));
        setActiveHotspot(null);
        setScreenMode('world');
        if (soundEnabled) sfxBellDing();
    };

    const handleSwitchZone = (zoneId) => {
        stopGameAiVoice();
        setActiveHotspot(null);
        setAutoWalkRequest(null);
        setOpenPanel(null);
        commitGameState((prev) => ({ ...prev, activeZoneId: zoneId }));
        const target = WORLD_ZONES.find((z) => z.id === zoneId);
        if (target) showToast(`Đã tới ${target.badge} ${target.name} (${target.jaName})`, 'info');
    };

    const handleReachHotspot = useCallback((hs) => {
        if (!hs) return;
        if (hs.type === 'travel' && hs.targetZone) {
            if (soundEnabled && hs.id === 'st_gate') playSuicaBeep();
            commitGameState((prev) => ({
                ...prev,
                completedHotspots: { ...prev.completedHotspots, [hs.id]: true },
            }));
            handleSwitchZone(hs.targetZone);
            return;
        }
        if (hs.type === 'srs') {
            setOpenPanel('srs');
            return;
        }
        setActiveHotspot(hs);
    }, [commitGameState, soundEnabled]);

    const handleCompleteHotspot = ({ hotspot, earnedYen, earnedXp, stars }) => {
        const granted = hotspot.grantsItem || null;
        commitGameState((prev) => ({
            ...prev,
            yen: (prev.yen || 0) + earnedYen,
            stars: (prev.stars || 0) + stars,
            fluency: (prev.fluency || 0) + 18,
            completedHotspots: { ...prev.completedHotspots, [hotspot.id]: true },
            documents: granted ? Array.from(new Set([...(prev.documents || []), granted])) : (prev.documents || []),
        }));
        if (awardXP) awardXP(earnedXp, 'kaiwa');
        setActiveHotspot(null);
        if (granted) setDocumentModal(granted);
        else showToast(`Hoàn thành "${hotspot.title}"! +¥${earnedYen} & +★${stars}`, 'success');
    };

    const handleCompleteSrsShift = ({ reviewedCount, correctCount, bestCombo, earnedYen }) => {
        commitGameState((prev) => ({
            ...prev,
            yen: (prev.yen || 0) + earnedYen,
            stars: (prev.stars || 0) + Math.max(1, Math.floor(correctCount / 2)),
            fluency: (prev.fluency || 0) + correctCount * 5,
            srsShiftStats: {
                ...prev.srsShiftStats,
                totalReviewed: (prev.srsShiftStats?.totalReviewed || 0) + reviewedCount,
                totalCorrect: (prev.srsShiftStats?.totalCorrect || 0) + correctCount,
                bestCombo: Math.max(prev.srsShiftStats?.bestCombo || 0, bestCombo),
                todayReviewed: (prev.srsShiftStats?.todayReviewed || 0) + reviewedCount,
            },
        }));
        showToast(`Xong ca SRS thực tế! Đã cập nhật ${reviewedCount} thẻ SRS & thưởng +¥${earnedYen}!`, 'success');
    };

    const handleBuyShopItem = (item) => {
        if ((gameState.yen || 0) < item.price) {
            showToast('Chưa đủ tiền Yên! Hãy hoàn thành nhiệm vụ 3D hoặc Ôn SRS để kiếm thêm nhé.', 'warning');
            return;
        }
        if (soundEnabled) sfxGoldClink();
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) - item.price),
            fluency: (prev.fluency || 0) + (item.fluencyGain || 0),
            inventory: { ...prev.inventory, [item.id]: (prev.inventory?.[item.id] || 0) + 1 },
        }));
        showToast(`Đã mua ${item.icon} ${item.name}!`, 'success');
    };

    const srsShiftCards = srsQueues.dueCards.length > 0
        ? srsQueues.dueCards
        : [...srsQueues.allJaCards].sort(() => Math.random() - 0.5);

    // Shared Modals (Travel, SRS, Vocab/Bag, Zairyu Document) rendered above both Lobby & Fullscreen World
    const renderSharedModals = () => (
        <>
            {openPanel === 'travel' && (
                <div className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                    <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 shadow-2xl space-y-4 max-h-[85dvh] overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                                    <Compass className="w-5 h-5 text-orange-500" /> Đi đâu ở Tokyo? (5 khu 3D)
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Chọn khu vực để dịch chuyển nhân vật 3D tới ngay</p>
                            </div>
                            <button type="button" onClick={() => setOpenPanel(null)} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="space-y-2.5">
                            {WORLD_ZONES.map((z) => {
                                const isHere = z.id === activeZone.id;
                                const doneSpots = z.hotspots.filter((h) => h.type === 'dialogue' && gameState.completedHotspots?.[h.id]).length;
                                const totalSpots = z.hotspots.filter((h) => h.type === 'dialogue').length;
                                return (
                                    <button
                                        key={z.id}
                                        type="button"
                                        onClick={() => handleSwitchZone(z.id)}
                                        className={`w-full text-left p-3.5 rounded-2xl border-2 border-b-4 transition-all cursor-pointer flex items-center justify-between gap-3 active:translate-y-0.5 ${
                                            isHere
                                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                                                : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-sky-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0">{z.badge}</span>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="font-black text-sm">{z.name}</span>
                                                    <span className="text-[10px] font-japanese font-bold text-slate-500 dark:text-slate-400">{z.jaName}</span>
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-black">{z.level}</span>
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{z.subtitle}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            {isHere ? (
                                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[10px] font-black">Đang ở đây</span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 dark:text-emerald-400">
                                                    {doneSpots}/{totalSpots} <CheckCircle2 className="w-3.5 h-3.5" />
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {openPanel === 'srs' && (
                <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="w-full max-w-3xl my-auto">
                        <JapanSrsEncounterModal
                            queueCards={srsShiftCards}
                            allJaCards={srsQueues.allJaCards}
                            isDueQueue={srsQueues.dueCards.length > 0}
                            soundEnabled={soundEnabled}
                            onRateCardSrs={handleRateCardSrs}
                            onBack={() => setOpenPanel(null)}
                            onCompleteShift={handleCompleteSrsShift}
                        />
                    </div>
                </div>
            )}

            {(openPanel === 'vocab' || openPanel === 'bag') && (
                <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                    <div className="w-full max-w-4xl max-h-[88dvh] overflow-y-auto rounded-3xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-emerald-500" />
                                {openPanel === 'bag' ? 'Túi giấy tờ & Tiệm Konbini' : 'Sổ tay Từ vựng Tokyo & Đồng bộ SRS'}
                            </h3>
                            <button type="button" onClick={() => setOpenPanel(null)} className="p-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        {openPanel === 'bag' && (
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 space-y-2.5">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">🎴 Giấy tờ sống tại Nhật đã nhận</h4>
                                <div className="flex flex-wrap gap-2">
                                    {gameState.documents?.includes('zairyu_card') ? (
                                        <button type="button" onClick={() => setDocumentModal('zairyu_card')} className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-black cursor-pointer">
                                            🪪 Xem Thẻ cư trú (在留カード)
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ cư trú 在留カード (Hoàn thành Quầy A4 Sân bay Narita)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('suica_card') ? (
                                        <button type="button" onClick={() => setDocumentModal('suica_card')} className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-black cursor-pointer">
                                            🐧 Xem Thẻ tàu Suica IC
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ Suica IC (Nạp thẻ tại Ga Shinjuku 3D)
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                        <JapanPocketVocabDrawer
                            key={openPanel}
                            activeSubTab={openPanel === 'bag' ? 'shop' : 'vocab'}
                            gameState={gameState}
                            existingFrontSet={existingFrontSet}
                            onSaveSingleVocab={handleSaveSingleVocab}
                            onSaveChapterToSrs={handleSaveChapterToSrs}
                            onBuyShopItem={handleBuyShopItem}
                        />
                    </div>
                </div>
            )}

            <JapanDocumentModal itemType={documentModal} character={gameState.character} onClose={() => setDocumentModal(null)} />
        </>
    );

    // 1. OUTSIDE START LOBBY (Normal QuizKi layout)
    if (screenMode === 'lobby') {
        return (
            <>
                <JapanLifeStartLobby
                    gameState={gameState}
                    srsDueCount={srsQueues.dueCount}
                    srsTotalJaCount={srsQueues.totalJaCount}
                    saved3DVocabCount={saved3DVocabCount}
                    onStartFullscreen={() => setScreenMode(gameState.character ? 'world' : 'creator')}
                    onOpenCharacterCreator={() => setScreenMode('creator')}
                    onStartZone={(zoneId) => {
                        commitGameState((prev) => ({ ...prev, activeZoneId: zoneId }));
                        setScreenMode(gameState.character ? 'world' : 'creator');
                    }}
                    onOpenSrsPanel={() => setOpenPanel('srs')}
                    onOpenVocabPanel={() => setOpenPanel('vocab')}
                    onOpenQuizKiSrs={() => navigate(ROUTES.VOCAB_REVIEW)}
                />
                {renderSharedModals()}
            </>
        );
    }

    // 2. FULLSCREEN 3D CHARACTER CREATOR (Edge-to-edge overlay)
    if (screenMode === 'creator') {
        return createPortal(
            <div className="fixed inset-0 z-[90] w-screen h-[100dvh] bg-slate-950 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
                <div className="w-full max-w-6xl space-y-3">
                    <div className="flex items-center justify-end">
                        <button
                            type="button"
                            onClick={exitToLobby}
                            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <LogOut className="w-3.5 h-3.5" /> Quay lại sảnh ngoài
                        </button>
                    </div>
                    <JapanCharacterCreator3D
                        initialCharacter={gameState.character}
                        defaultName={profile?.displayName || 'Học viên'}
                        onFinishSetup={handleFinishSetup}
                    />
                </div>
            </div>,
            document.body
        );
    }

    // 3. TRUE FULLSCREEN 3D INTERACTIVE WORLD (100vw x 100dvh via Portal)
    return createPortal(
        <div className="fixed inset-0 z-[90] w-screen h-[100dvh] bg-slate-950 overflow-hidden">
            <Japan3DViewport
                zone={activeZone}
                character={gameState.character}
                cameraMode={cameraMode}
                soundEnabled={soundEnabled}
                activeHotspot={activeHotspot}
                completedHotspots={gameState.completedHotspots}
                autoWalkRequest={autoWalkRequest}
                onReachHotspot={handleReachHotspot}
            />

            {/* TOP-LEFT HUD & ACTIVE MISSION BANNER */}
            <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100%-220px)] sm:max-w-md pointer-events-none">
                <div className="flex items-center gap-1.5 flex-wrap pointer-events-auto">
                    <span className="px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-slate-800 dark:text-white shadow-sm">
                        {activeZone.badge} {activeZone.jaName}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-amber-50/95 dark:bg-slate-900/95 border border-amber-300 dark:border-amber-700 text-[11px] font-black text-amber-700 dark:text-amber-300 shadow-sm">
                        ¥{(gameState.yen || 0).toLocaleString()}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-emerald-700 dark:text-emerald-400 shadow-sm inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {gameState.stars || 0}
                    </span>
                </div>

                {!activeHotspot && nextZoneMission && (
                    <div className="px-3 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-500/50 text-white shadow-lg backdrop-blur-xs flex items-center justify-between gap-2.5 pointer-events-auto">
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                                Nhiệm vụ • {activeZone.name}
                            </p>
                            <p className="text-xs font-bold text-white leading-snug line-clamp-2">
                                {nextZoneMission.missionHint}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAutoWalkRequest({ hotspotId: nextZoneMission.id, seq: Date.now() })}
                            className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 border-b-3 border-orange-700 active:translate-y-0.5 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-sm"
                        >
                            <Footprints className="w-3.5 h-3.5" /> Đi
                        </button>
                    </div>
                )}
            </div>

            {/* TOP-RIGHT FULLSCREEN TOOLBAR */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 flex-wrap justify-end">
                <button
                    type="button"
                    onClick={() => setCameraMode((m) => (m === 'third' ? 'first' : 'third'))}
                    className="px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
                    title="Đổi góc nhìn camera"
                >
                    <Eye className="w-3.5 h-3.5 text-sky-500" />
                    <span className="hidden sm:inline">{cameraMode === 'third' ? 'Sau lưng' : 'Góc nhìn 1'}</span>
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setSoundEnabled((s) => {
                            if (s) stopGameAiVoice();
                            return !s;
                        });
                    }}
                    className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm cursor-pointer"
                    title={soundEnabled ? 'Tắt giọng AI & hiệu ứng' : 'Bật giọng AI & hiệu ứng'}
                >
                    {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-rose-500" />}
                </button>
                <button
                    type="button"
                    onClick={() => setBgmEnabled((b) => !b)}
                    className={`p-2 rounded-xl border shadow-sm cursor-pointer ${
                        bgmEnabled
                            ? 'bg-emerald-50/95 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400'
                            : 'bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                    }`}
                    title={bgmEnabled ? 'Tắt nhạc nền & âm môi trường Nhật' : 'Bật nhạc nền & âm môi trường Nhật'}
                >
                    <Music className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={toggleBrowserFullscreen}
                    className="hidden sm:inline-flex p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm cursor-pointer"
                    title={isNativeFullscreen ? 'Thu nhỏ màn hình trình duyệt' : 'Phóng toàn màn hình trình duyệt'}
                >
                    {isNativeFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                    type="button"
                    onClick={() => setScreenMode('creator')}
                    className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-amber-500 shadow-sm cursor-pointer"
                    title="Tùy chỉnh nhân vật 3D"
                >
                    <UserCog className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={exitToLobby}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-3 border-rose-700 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                    title="Thoát về màn hình bắt đầu"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Thoát</span>
                </button>
            </div>

            {/* RIGHT FLOATING ACTION DOCK */}
            {!activeHotspot && (
                <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2">
                    <button type="button" onClick={() => setOpenPanel('travel')} className="w-14 py-2 rounded-2xl bg-orange-500 hover:bg-orange-400 border-2 border-b-4 border-orange-700 text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <Compass className="w-4 h-4" />
                        <span className="text-[10px] font-black leading-none">Đi đâu</span>
                    </button>
                    <button type="button" onClick={() => setOpenPanel('srs')} className="relative w-14 py-2 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-b-4 border-sky-700 text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <Repeat2 className="w-4 h-4" />
                        <span className="text-[10px] font-black leading-none">SRS</span>
                        {srsQueues.dueCount > 0 && (
                            <span className="absolute -top-1.5 -left-1.5 min-w-[20px] px-1 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-mono font-black border-2 border-white dark:border-slate-900">
                                {srsQueues.dueCount > 99 ? '99+' : srsQueues.dueCount}
                            </span>
                        )}
                    </button>
                    <button type="button" onClick={() => setOpenPanel('vocab')} className="relative w-14 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <BookOpen className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black leading-none">Từ</span>
                        <span className="text-[9px] font-mono font-black text-emerald-600 dark:text-emerald-400 leading-none">{saved3DVocabCount}</span>
                    </button>
                    <button type="button" onClick={() => setOpenPanel('bag')} className="relative w-14 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <Briefcase className="w-4 h-4 text-amber-500" />
                        <span className="text-[10px] font-black leading-none">Túi</span>
                        {(gameState.documents?.length || 0) > 0 && (
                            <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white dark:border-slate-900">
                                {gameState.documents.length}
                            </span>
                        )}
                    </button>
                </div>
            )}

            {/* BOTTOM 3D INTERACTIVE DIALOGUE OVERLAY */}
            {activeHotspot && (
                <Japan3DDialogueOverlay
                    hotspot={activeHotspot}
                    zoneName={activeZone.name}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveHotspot(null);
                    }}
                    onComplete={handleCompleteHotspot}
                />
            )}

            {renderSharedModals()}
        </div>,
        document.body
    );
};

export default JapanLifeScreen;
