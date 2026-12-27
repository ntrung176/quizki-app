import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    Compass, BookMarked, Repeat2, Briefcase, Star, Footprints, X, Sparkles,
    CheckCircle2, LogOut, Settings, Wifi, Calendar
} from 'lucide-react';
import { ROUTES } from '../../router';
import { WORLD_ZONES, ALL_3D_VOCAB } from '../../data/japanLife3DData';
import { ASAHI_DELIVERY_STOPS, SHIFT_BUSU_SHEET, getTotalBusuCount } from '../../data/japanLifeAsahiShiftData';
import { computeStoryProgress } from '../../data/japanLifeStoryData';
import {
    getDayStory,
    HOTSPOT_EXPERIENCE_COSTS,
    checkHotspotPrerequisite,
    INITIAL_JAPAN_YEN,
} from '../../data/japanLifeEconomyData';
import {
    MAX_ENERGY,
    createFreshDailyShift,
    loadLocalJapanLifeState,
    saveJapanLifeState,
    fetchCloudJapanLifeState,
    getExistingJaFrontSet,
    buildGameCardPayload,
    buildJapaneseSrsQueues,
    normalizeJaKey,
} from '../../services/japanLifeService';
import { createJapanLifeOnlineRoom } from '../../services/japanLifeMultiplayerService';
import {
    japanAmbient,
    stopGameAiVoice,
    playSuicaBeep,
    playScooterStartSfx,
} from '../../services/japanLifeAudioEngine';
import {
    loadGraphicsSettings,
    saveGraphicsSettings,
    getGraphicsPreset,
} from '../../services/japanLifeGraphicsConfig';
import JapanLifeStartLobby from '../japanLife/JapanLifeStartLobby';
import Japan3DViewport from '../japanLife/Japan3DViewport';
import JapanCharacterCreator3D from '../japanLife/JapanCharacterCreator3D';
import Japan3DDialogueOverlay, { JapanDocumentModal } from '../japanLife/Japan3DDialogueOverlay';
import AsahiPrepMiniGameModal from '../japanLife/AsahiPrepMiniGameModal';
import AsahiDeliveryHud from '../japanLife/AsahiDeliveryHud';
import AsahiMansionModal from '../japanLife/AsahiMansionModal';
import AsahiTimecardModal from '../japanLife/AsahiTimecardModal';
import JapanVendingMachineModal from '../japanLife/JapanVendingMachineModal';
import JapanSleepModal from '../japanLife/JapanSleepModal';
import JapanCookingModal from '../japanLife/JapanCookingModal';
import JapanLanguageSchoolModal from '../japanLife/JapanLanguageSchoolModal';
import JapanOnlineSocialModal from '../japanLife/JapanOnlineSocialModal';
import JapanWorldSettingsMenu from '../japanLife/JapanWorldSettingsMenu';
import JapanGraphicsSettingsModal from '../japanLife/JapanGraphicsSettingsModal';
import JapanSrsEncounterModal from '../japanLife/JapanSrsEncounterModal';
import JapanPocketVocabDrawer from '../japanLife/JapanPocketVocabDrawer';
import JapanStoryJournalModal, { JapanStoryCutsceneModal } from '../japanLife/JapanStoryJournalModal';
import { showToast } from '../../utils/toast';
import { sfxGoldClink, sfxBellDing, sfxFailThud } from '../vocabGames/gameAudioEngine';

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
    const [timeOfDay, setTimeOfDay] = useState('auto'); // 'auto' | 'sunset' | 'night' | 'morning'
    const [graphicsSettings, setGraphicsSettings] = useState(() => loadGraphicsSettings());
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [bgmEnabled, setBgmEnabled] = useState(true);
    const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

    const [activeHotspot, setActiveHotspot] = useState(null);
    const [activeAsahiPrep, setActiveAsahiPrep] = useState(null);
    const [activeVending, setActiveVending] = useState(null);
    const [activeTimecard, setActiveTimecard] = useState(false);
    const [activeSleepModal, setActiveSleepModal] = useState(false);
    const [activeCookModal, setActiveCookModal] = useState(false);
    const [activeSchoolClass, setActiveSchoolClass] = useState(null); // { subject, hotspotId }
    const [showSettingsMenu, setShowSettingsMenu] = useState(false);
    const [autoWalkRequest, setAutoWalkRequest] = useState(null);
    // Live Drivable Honda Super Cub & 12-Stop 3-District Neighborhood + Mansion Delivery State (asahi_route)
    const [isRidingCub, setIsRidingCub] = useState(false);
    const [riderTelemetry, setRiderTelemetry] = useState({ x: 0, z: 14, yaw: Math.PI, speed: 0, isRiding: false });
    const [activeDeliveryStop, setActiveDeliveryStop] = useState(null);
    const [activeMansionStop, setActiveMansionStop] = useState(null);
    const [showJunroBook, setShowJunroBook] = useState(false);
    const [nearDeliveryStop, setNearDeliveryStop] = useState(null);
    const [deliveredStopsMap, setDeliveredStopsMap] = useState({});
    const [paperStock, setPaperStock] = useState(() => ({ ...SHIFT_BUSU_SHEET }));
    const [newspaperThrowEvent, setNewspaperThrowEvent] = useState(null);
    // Live Online Multiplayer Room State (all 11 Osaka zones!)
    const onlineRoomRef = useRef(null);
    const [onlineStatus, setOnlineStatus] = useState('live');
    const [remotePlayers, setRemotePlayers] = useState([]);
    const [onlineMessages, setOnlineMessages] = useState([]);
    const [localEmote, setLocalEmote] = useState(null);

    const [openPanel, setOpenPanel] = useState(null); // null | 'travel' | 'srs' | 'vocab' | 'bag' | 'story' | 'graphics' | 'online'
    const [documentModal, setDocumentModal] = useState(null);
    const [storyCutscene, setStoryCutscene] = useState(null); // { chapter, mode: 'intro' | 'complete' }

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
        setActiveAsahiPrep(null);
        setActiveVending(null);
        setActiveTimecard(false);
        setActiveSleepModal(false);
        setActiveCookModal(false);
        setActiveSchoolClass(null);
        setShowSettingsMenu(false);
        setActiveDeliveryStop(null);
        setActiveMansionStop(null);
        setShowJunroBook(false);
        setNearDeliveryStop(null);
        setIsRidingCub(false);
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

    const storyProgress = useMemo(() => computeStoryProgress(gameState), [gameState]);
    const dayStory = useMemo(() => getDayStory(gameState.day || 1), [gameState.day]);

    // Real-Time Online Multiplayer Room Subscription for Active 3D Zone
    useEffect(() => {
        if (screenMode !== 'world') {
            onlineRoomRef.current?.destroy();
            onlineRoomRef.current = null;
            setRemotePlayers([]);
            setOnlineMessages([]);
            return;
        }
        const room = createJapanLifeOnlineRoom({
            zoneId: activeZone.id,
            userId,
            character: gameState.character,
            day: gameState.day || 1,
            onPlayersChange: setRemotePlayers,
            onMessagesChange: setOnlineMessages,
            onStatusChange: setOnlineStatus,
        });
        onlineRoomRef.current = room;
        return () => {
            room.destroy();
            if (onlineRoomRef.current === room) onlineRoomRef.current = null;
        };
    }, [screenMode, activeZone.id, userId, gameState.character, gameState.day]);

    const handlePlayerTelemetry = useCallback((tele) => {
        setRiderTelemetry(tele);
        onlineRoomRef.current?.updateTransform(tele);
    }, []);

    const handleSendOnlineEmote = useCallback((emoteObj) => {
        if (!emoteObj) return;
        setLocalEmote({ text: `${emoteObj.emoji} ${emoteObj.text}`, at: Date.now() });
        onlineRoomRef.current?.sendEmote(emoteObj);
    }, []);

    const handleSendOnlineChat = useCallback((text, targetName = null) => {
        const clean = String(text || '').trim();
        if (!clean) return;
        setLocalEmote({ text: (targetName ? `@${targetName} ` : '') + clean.slice(0, 32), at: Date.now() });
        onlineRoomRef.current?.sendChat(clean, targetName);
    }, []);

    const handleGreetRemotePlayer = useCallback((rp) => {
        if (!rp?.name) return;
        handleSendOnlineChat('おはよう！一緒に頑張ろうね！👋', rp.name);
        showToast(`👋 Đã gửi lời chào tới ${rp.name} (Ngày ${rp.day || 1})!`, 'success');
    }, [handleSendOnlineChat]);

    const handleAdvanceNextDay = useCallback(() => {
        const nextDay = (gameState.day || 1) + 1;
        const nextStory = getDayStory(nextDay);
        setDeliveredStopsMap({});
        setPaperStock({ ...SHIFT_BUSU_SHEET });
        setActiveDeliveryStop(null);
        setActiveMansionStop(null);
        setActiveTimecard(false);
        setShowJunroBook(false);
        commitGameState((prev) => ({
            ...prev,
            day: nextDay,
            energy: MAX_ENERGY,
            dailyShift: createFreshDailyShift(nextDay),
        }));
        if (soundEnabled) sfxBellDing();
        showToast(`🌅 Chào buổi sáng ${nextStory.badge}! Đã hồi đầy thể lực & mở ca báo mới 02:15!`, 'success');
    }, [gameState.day, commitGameState, soundEnabled]);

    const handlePunchInShift = useCallback(() => {
        commitGameState((prev) => ({
            ...prev,
            completedHotspots: { ...(prev.completedHotspots || {}), asahi_timecard: true },
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                day: prev.day || 1,
                clockedInAt: '02:15',
            },
        }));
        showToast('🕒 Đã chấm công vào ca 02:15 (出勤)! Giờ hãy sang Máy Lồng Báo chuẩn bị 7 đầu báo!', 'success');
    }, [commitGameState]);

    const handlePunchOutWithPayroll = useCallback((payroll, choice, wasCaught) => {
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) + (payroll.netSalaryYen || 0)),
            saitoTrust: Math.max(0, Math.min(100, (prev.saitoTrust ?? 50) + (payroll.trustDelta || 0))),
            fluency: (prev.fluency || 0) + (payroll.fluencyDelta || 0),
            energy: Math.max(1, Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + (payroll.energyDelta || 0))),
            asahiShiftCompleted: true,
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                clockedOutAt: payroll.clockOut,
                postShiftChoice: choice?.id || 'return_immediately',
                wasCaughtMilking: Boolean(wasCaught),
                lastPayroll: payroll,
            },
            payrollHistory: [...(prev.payrollHistory || []), payroll].slice(-30),
        }));
        if (awardXP) awardXP(wasCaught ? 12 : 35, 'kaiwa');
        showToast(
            wasCaught
                ? `⚠️ Bị phát hiện cắn giờ! Nhận lương Ngày ${payroll.day}: +¥${payroll.netSalaryYen.toLocaleString()} (đã trừ phạt).`
                : `💴 Đã nhận lương Ngày ${payroll.day}: +¥${payroll.netSalaryYen.toLocaleString()} vào ví!`,
            wasCaught ? 'warning' : 'success'
        );
    }, [commitGameState, awardXP]);

    const handleConfirmSleep = useCallback((bedtimeChoice) => {
        const nextDay = (gameState.day || 1) + 1;
        const nextStory = getDayStory(nextDay);
        setDeliveredStopsMap({});
        setPaperStock({ ...SHIFT_BUSU_SHEET });
        setActiveDeliveryStop(null);
        setActiveMansionStop(null);
        setActiveTimecard(false);
        setActiveSleepModal(false);
        setShowJunroBook(false);
        commitGameState((prev) => ({
            ...prev,
            day: nextDay,
            energy: bedtimeChoice?.energyResult ?? MAX_ENERGY,
            fluency: (prev.fluency || 0) + (bedtimeChoice?.fluencyBonus || 5),
            dailyShift: createFreshDailyShift(nextDay),
        }));
        if (awardXP && bedtimeChoice?.xpBonus) awardXP(bedtimeChoice.xpBonus, 'kaiwa');
        showToast(`🌅 Chào buổi sáng ${nextStory.badge}! Thể lực ${bedtimeChoice?.energyResult ?? MAX_ENERGY}/${MAX_ENERGY} — Ca sáng & Lớp học mới sẵn sàng!`, 'success');
    }, [gameState.day, commitGameState, awardXP]);

    const handleFinishCook = useCallback((recipe) => {
        if (!recipe) return;
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) - recipe.costYen),
            energy: Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + (recipe.energyRestore || 5)),
            stars: (prev.stars || 0) + 1,
            completedHotspots: { ...(prev.completedHotspots || {}), apt_kitchen_cook: true },
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                cookedToday: true,
            },
        }));
        if (awardXP) awardXP(12, 'kaiwa');
        showToast(`🍳 Đã tự nấu ${recipe.name} (-¥${recipe.costYen}) & hồi +${recipe.energyRestore} Thể lực!`, 'success');
    }, [commitGameState, awardXP]);

    const handlePunchInYukan = useCallback(() => {
        commitGameState((prev) => ({
            ...prev,
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                yukanClockedInAt: '14:30',
            },
        }));
        showToast('🌇 Đã chấm công Ca Báo Chiều (夕刊 14:30)! Giao nhanh 5 hộ nhận lương chiều nào!', 'info');
    }, [commitGameState]);

    const handleCompleteYukanWithPayroll = useCallback((payroll) => {
        if (!payroll) return;
        commitGameState((prev) => ({
            ...prev,
            yen: (prev.yen || 0) + (payroll.netSalaryYen || 0),
            stars: (prev.stars || 0) + 2,
            fluency: (prev.fluency || 0) + 12,
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                yukanClockedOutAt: payroll.clockOut,
                yukanPayroll: payroll,
            },
            payrollHistory: [...(prev.payrollHistory || []), payroll].slice(-30),
        }));
        if (awardXP) awardXP(25, 'kaiwa');
        showToast(`🌇 Nhận lương Ca Báo Chiều (夕刊): +¥${payroll.netSalaryYen.toLocaleString()} vào ví!`, 'success');
    }, [commitGameState, awardXP]);

    const handleCompleteSchoolClass = useCallback(({ subject, level, studyDay, score, total }) => {
        const hsId = subject === 'kanji'
            ? 'school_kanji_board'
            : subject === 'vocab'
                ? 'school_books_desk'
                : 'school_grammar_shelf';
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            return {
                ...prev,
                stars: (prev.stars || 0) + 3,
                fluency: (prev.fluency || 0) + 20,
                completedHotspots: { ...(prev.completedHotspots || {}), [hsId]: true },
                dailyShift: {
                    ...curShift,
                    attendedSchool: true,
                    schoolLessonsToday: (curShift.schoolLessonsToday || 0) + 1,
                },
            };
        });
        if (awardXP) awardXP(28, 'kaiwa');
        showToast(`🏫 Hoàn thành tiết ${subject.toUpperCase()} (${level} • Ngày ${studyDay}: ${score}/${total}) • +★3 & +28 XP!`, 'success');
    }, [commitGameState, awardXP]);

    const handleBuyVendingDrink = useCallback((drink, payMethod) => {
        if (!drink) return;
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) - drink.price),
            energy: Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + (drink.energyRestore || 2)),
            inventory: { ...(prev.inventory || {}), [drink.id]: (prev.inventory?.[drink.id] || 0) + 1 },
            completedHotspots: {
                ...(prev.completedHotspots || {}),
                ...(activeVending?.id ? { [activeVending.id]: true } : {}),
            },
        }));
        showToast(`🥤 Đã mua ${drink.name} (-¥${drink.price} bằng ${payMethod === 'icoca' ? 'ICOCA' : 'tiền mặt'})!`, 'success');
    }, [commitGameState, activeVending]);

    // Auto-mount Honda Super Cub when entering Khu Phố Phát Báo Asahi so player can immediately ride!
    useEffect(() => {
        if (activeZone.id === 'asahi_route') {
            setIsRidingCub(true);
            setActiveDeliveryStop(null);
            setActiveMansionStop(null);
            setShowJunroBook(false);
            setNearDeliveryStop(null);
        } else {
            setIsRidingCub(false);
            setActiveDeliveryStop(null);
            setActiveMansionStop(null);
            setShowJunroBook(false);
            setNearDeliveryStop(null);
        }
    }, [activeZone.id]);

    // Auto-show dramatic Chapter Completion Cutscene when player finishes all objectives of a chapter!
    useEffect(() => {
        if (screenMode === 'world' && !activeHotspot && !activeAsahiPrep && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !documentModal && storyProgress.claimableChapter && !storyCutscene) {
            setStoryCutscene({ chapter: storyProgress.claimableChapter, mode: 'complete' });
        }
    }, [screenMode, activeHotspot, activeAsahiPrep, activeDeliveryStop, activeMansionStop, activeVending, activeTimecard, documentModal, storyProgress.claimableChapter, storyCutscene]);

    const handleClaimStoryChapter = (chapter) => {
        if (!chapter) return;
        commitGameState((prev) => ({
            ...prev,
            // Realistic economy: Chapter milestones grant Stars, XP & Fluency — real Yen comes from daily work!
            stars: (prev.stars || 0) + (chapter.rewardStars || 5),
            fluency: (prev.fluency || 0) + 35,
            claimedChapters: { ...(prev.claimedChapters || {}), [chapter.id]: true },
        }));
        if (awardXP && chapter.rewardXp) awardXP(chapter.rewardXp, 'kaiwa');
        setStoryCutscene(null);
        showToast(`🎉 Hoàn thành Chương ${chapter.number}: +★${chapter.rewardStars} & +${chapter.rewardXp} XP!`, 'success');
        // Gently guide into next chapter's primary zone if available
        const nextCh = storyProgress.chaptersWithState.find((c) => c.number === chapter.number + 1);
        if (nextCh?.zoneId && nextCh.zoneId !== activeZone.id) {
            handleSwitchZone(nextCh.zoneId);
        }
    };

    const handleJumpToStoryObjective = (obj) => {
        if (!obj) return;
        setOpenPanel(null);
        if (obj.isSrsGoal) {
            setOpenPanel('srs');
            return;
        }
        if (obj.isDeliveryShiftGoal) {
            const shift = gameState.dailyShift || {};
            if (!shift.clockedInAt) {
                showToast('🔒 Thứ tự ca sáng: Chấm công vào ca (出勤) ở Tiệm Báo ASAHI trước nhé!', 'info');
                if (activeZone.id !== 'asahi_shop') handleSwitchZone('asahi_shop');
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_timecard', seq: Date.now() }), 320);
                return;
            }
            if (!shift.preppedPapers) {
                showToast('🔒 Thứ tự ca sáng: Chuẩn bị đủ 7 đầu báo tại Máy Lồng Báo trước khi ra khu phát nhé!', 'info');
                if (activeZone.id !== 'asahi_shop') handleSwitchZone('asahi_shop');
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_orikomi_table', seq: Date.now() }), 320);
                return;
            }
            const nextStop = ASAHI_DELIVERY_STOPS.find((s) => !deliveredStopsMap[s.id]) || ASAHI_DELIVERY_STOPS[0];
            if (activeZone.id !== 'asahi_route') {
                handleSwitchZone('asahi_route');
                setTimeout(() => setAutoWalkRequest({ stopId: nextStop.id, seq: Date.now() }), 360);
            } else {
                setAutoWalkRequest({ stopId: nextStop.id, seq: Date.now() });
            }
            return;
        }
        if (obj.zoneId && obj.zoneId !== activeZone.id) {
            handleSwitchZone(obj.zoneId);
            setTimeout(() => setAutoWalkRequest({ hotspotId: obj.id, seq: Date.now() }), 320);
        } else {
            setAutoWalkRequest({ hotspotId: obj.id, seq: Date.now() });
        }
    };

    const handleChangeGraphics = useCallback((nextSettings) => {
        setGraphicsSettings(nextSettings);
        saveGraphicsSettings(nextSettings);
        const preset = getGraphicsPreset(nextSettings.presetId);
        showToast(`${preset.badge} Đã chuyển đồ hoạ sang mức ${preset.label}!`, 'success');
    }, []);

    const handleToggleRideCub = useCallback(() => {
        const next = !isRidingCub;
        setIsRidingCub(next);
        if (soundEnabled && next) playScooterStartSfx();
        showToast(next ? '🛵 Đã lên xe Honda Super Cub! Dùng W/A/S/D hoặc chạm đường để chạy!' : '🚶 Đã đỗ xe Super Cub ven đường!', 'info');
    }, [isRidingCub, soundEnabled]);

    const handleOpenDeliveryStop = useCallback((st) => {
        if (!st) return;
        setShowJunroBook(false);
        if (st.stopKind === 'mansion_elevator' || st.stopKind === 'mansion_stairs') {
            setActiveDeliveryStop(null);
            setActiveMansionStop(st);
        } else {
            setActiveMansionStop(null);
            setActiveDeliveryStop(st);
        }
    }, []);

    const handleDeliverMailboxStop = useCallback(({
        stop, action, perfect, usedPaperId, usedPapers, wrappedRain, withFlyers, paperCount,
    }) => {
        if (!stop) return;
        if (action === 'deliver') {
            setNewspaperThrowEvent({
                seq: Date.now(),
                toPos: stop.mailboxPos,
                wrappedRain,
                withFlyers,
                count: paperCount || 1,
            });
            if (usedPaperId) {
                setPaperStock((prev) => ({
                    ...prev,
                    [usedPaperId]: Math.max(0, (prev[usedPaperId] || 0) - (usedPapers || 1)),
                }));
            }
        }
        setDeliveredStopsMap((prev) => {
            const nextMap = { ...prev, [stop.id]: { perfect } };
            const doneCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(nextMap[s.id])).length;
            const justCompletedAll = doneCount >= ASAHI_DELIVERY_STOPS.length && !prev[stop.id];

            commitGameState((gs) => ({
                ...gs,
                stars: (gs.stars || 0) + (justCompletedAll ? 6 : 1),
                fluency: (gs.fluency || 0) + (justCompletedAll ? 30 : 8),
                asahiShiftCompleted: gs.asahiShiftCompleted || justCompletedAll,
                dailyShift: {
                    ...(gs.dailyShift || createFreshDailyShift(gs.day || 1)),
                    deliveredAll: (gs.dailyShift?.deliveredAll || false) || justCompletedAll,
                },
            }));
            if (awardXP) awardXP(justCompletedAll ? 30 : 8, 'kaiwa');
            if (justCompletedAll) {
                showToast('🎉 完配 12/12! Hãy chọn về tiệm chấm công tan ca ngay hoặc cắn giờ để tính lương ngày!', 'success');
                setTimeout(() => setActiveTimecard(true), 700);
            }
            return nextMap;
        });
    }, [commitGameState, awardXP]);

    const handleCompleteMansion = useCallback(({ stop, usedByBrand = {} }) => {
        if (!stop) return;
        setActiveMansionStop(null);
        setNewspaperThrowEvent({
            seq: Date.now(),
            toPos: stop.mailboxPos,
            wrappedRain: stop.stopKind === 'mansion_stairs',
            withFlyers: true,
            count: 2,
        });
        setPaperStock((prev) => {
            const next = { ...prev };
            Object.entries(usedByBrand).forEach(([brandId, qty]) => {
                next[brandId] = Math.max(0, (next[brandId] || 0) - (qty || 0));
            });
            return next;
        });
        setDeliveredStopsMap((prev) => {
            const nextMap = { ...prev, [stop.id]: { perfect: true } };
            const doneCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(nextMap[s.id])).length;
            const justCompletedAll = doneCount >= ASAHI_DELIVERY_STOPS.length && !prev[stop.id];

            commitGameState((gs) => ({
                ...gs,
                stars: (gs.stars || 0) + (justCompletedAll ? 6 : 2),
                fluency: (gs.fluency || 0) + (justCompletedAll ? 30 : 16),
                asahiShiftCompleted: gs.asahiShiftCompleted || justCompletedAll,
                dailyShift: {
                    ...(gs.dailyShift || createFreshDailyShift(gs.day || 1)),
                    deliveredAll: (gs.dailyShift?.deliveredAll || false) || justCompletedAll,
                },
            }));
            if (awardXP) awardXP(justCompletedAll ? 30 : 16, 'kaiwa');
            if (justCompletedAll) {
                showToast('🎉 完配 12/12! Bấm chọn kết thúc ca để chấm công tan ca & nhận lương ngày!', 'success');
                setTimeout(() => setActiveTimecard(true), 700);
            } else {
                showToast(`🏢 Đã giao xong toàn bộ tòa ${stop.houseName}! (+★2)`, 'success');
            }
            return nextMap;
        });
    }, [commitGameState, awardXP]);

    const cycleTimeOfDay = () => {
        const order = ['auto', 'sunset', 'night', 'morning'];
        setTimeOfDay((curr) => order[(order.indexOf(curr) + 1) % order.length]);
    };

    const toggleQuickHikariOutfit = () => {
        const curr = gameState.character?.outfitStyle || 'hikari_polo';
        const nextStyle = curr === 'hikari_polo' ? 'hikari_jacket' : 'hikari_polo';
        commitGameState((prev) => ({
            ...prev,
            character: { ...(prev.character || {}), outfitStyle: nextStyle },
        }));
        showToast(nextStyle === 'hikari_jacket' ? '🧥 Đã mặc Áo khoác gió Hikari Academy!' : '👕 Đã mặc Áo thun Polo Hikari Academy!', 'info');
    };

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
            yen: Math.max(prev.yen || 0, INITIAL_JAPAN_YEN), // Start with 10 man (¥100,000) brought from Vietnam!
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
        // Strict logical progression: must Punch-In & Prep 7 newspapers at Tiệm Báo ASAHI before entering the Delivery Route!
        if (zoneId === 'asahi_route') {
            const shift = gameState.dailyShift || {};
            if (!shift.clockedInAt) {
                if (soundEnabled) sfxFailThud();
                showToast(`🔒 Ngày ${gameState.day || 1}: Hãy vào Tiệm Báo ASAHI bấm Chấm công vào ca (出勤) trước khi ra khu phát báo!`, 'warning');
                if (activeZone.id !== 'asahi_shop') {
                    commitGameState((prev) => ({ ...prev, activeZoneId: 'asahi_shop' }));
                }
                setOpenPanel(null);
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_timecard', seq: Date.now() }), 280);
                return;
            }
            if (!shift.preppedPapers) {
                if (soundEnabled) sfxFailThud();
                showToast(`🔒 Giỏ xe chưa có báo! Hãy chuẩn bị 7 đầu báo tại Máy Lồng Báo (丁合機) trước khi ra khu phát!`, 'warning');
                if (activeZone.id !== 'asahi_shop') {
                    commitGameState((prev) => ({ ...prev, activeZoneId: 'asahi_shop' }));
                }
                setOpenPanel(null);
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_orikomi_table', seq: Date.now() }), 280);
                return;
            }
        }
        stopGameAiVoice();
        setActiveHotspot(null);
        setActiveAsahiPrep(null);
        setActiveVending(null);
        setActiveTimecard(false);
        setActiveSleepModal(false);
        setActiveCookModal(false);
        setActiveSchoolClass(null);
        setShowSettingsMenu(false);
        setActiveDeliveryStop(null);
        setActiveMansionStop(null);
        setShowJunroBook(false);
        setNearDeliveryStop(null);
        setAutoWalkRequest(null);
        setOpenPanel(null);
        commitGameState((prev) => ({ ...prev, activeZoneId: zoneId }));
        const target = WORLD_ZONES.find((z) => z.id === zoneId);
        if (target) showToast(`Đã tới ${target.badge} ${target.name} (${target.jaName})`, 'info');
    };

    const handleReachHotspot = useCallback((hs) => {
        if (!hs) return;
        // Strict logical task ordering check (e.g. Timecard Clock-In -> Prep Papers -> Super Cub Delivery!)
        const prereq = checkHotspotPrerequisite(hs, gameState);
        if (!prereq.allowed) {
            if (soundEnabled) sfxFailThud();
            showToast(prereq.reason, 'warning');
            if (prereq.guideHotspotId) {
                setAutoWalkRequest({ hotspotId: prereq.guideHotspotId, seq: Date.now() });
            }
            return;
        }
        if (hs.type === 'vending') {
            setActiveVending(hs);
            return;
        }
        if (hs.type === 'timecard') {
            setActiveTimecard(true);
            return;
        }
        if (hs.type === 'sleep') {
            setActiveSleepModal(true);
            return;
        }
        if (hs.type === 'cook') {
            setActiveCookModal(true);
            return;
        }
        if (hs.type === 'school_class') {
            setActiveSchoolClass({ subject: hs.subject || 'kanji', hotspotId: hs.id });
            return;
        }
        if (hs.type === 'travel' && hs.targetZone) {
            if (soundEnabled && hs.id === 'st_gate') playSuicaBeep();
            if (soundEnabled && hs.id === 'asahi_cub_bike') playScooterStartSfx();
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
        if (hs.type === 'asahi_prep') {
            setActiveAsahiPrep(hs);
            return;
        }
        setActiveHotspot(hs);
    }, [gameState, commitGameState, soundEnabled, handleAdvanceNextDay]);

    const handleCompleteHotspot = ({ hotspot, earnedXp, stars, preparedStock }) => {
        const granted = hotspot.grantsItem || null;
        const spendInfo = HOTSPOT_EXPERIENCE_COSTS[hotspot.id] || null;
        const canSpend = spendInfo && (gameState.yen || 0) >= spendInfo.costYen;
        if (preparedStock) {
            setPaperStock({ ...preparedStock });
        }
        commitGameState((prev) => ({
            ...prev,
            yen: canSpend ? Math.max(0, (prev.yen || 0) - spendInfo.costYen) : (prev.yen || 0),
            stars: (prev.stars || 0) + stars,
            fluency: (prev.fluency || 0) + 18,
            completedHotspots: { ...prev.completedHotspots, [hotspot.id]: true },
            documents: granted ? Array.from(new Set([...(prev.documents || []), granted])) : (prev.documents || []),
            dailyShift: preparedStock
                ? { ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)), preppedPapers: true }
                : prev.dailyShift,
        }));
        if (awardXP) awardXP(earnedXp, 'kaiwa');
        setActiveHotspot(null);
        setActiveAsahiPrep(null);
        if (granted) {
            setDocumentModal(granted);
        } else if (preparedStock) {
            showToast(`📰 Đã chuẩn bị đủ ${getTotalBusuCount(preparedStock)} tờ (7 đầu báo)! Giờ bạn có thể lên xe Honda Super Cub xuất phát!`, 'success');
        } else if (canSpend) {
            showToast(`Hoàn thành "${hotspot.title}" (-¥${spendInfo.costYen.toLocaleString()} ${spendInfo.label}) • +★${stars}`, 'success');
        } else {
            showToast(`Hoàn thành "${hotspot.title}"! +★${stars} & +${earnedXp} XP`, 'success');
        }
    };

    const handleCompleteSrsShift = ({ reviewedCount, correctCount, bestCombo }) => {
        commitGameState((prev) => ({
            ...prev,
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
        showToast(`Xong ca ôn thẻ SRS! Đã cập nhật ${reviewedCount} thẻ SRS QuizKi & cộng điểm Giao tiếp!`, 'success');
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
                                    <Compass className="w-5 h-5 text-orange-500" /> Đi đâu ở Kansai – Osaka? ({WORLD_ZONES.length} khu 3D)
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
                                const doneSpots = z.hotspots.filter((h) => (h.type === 'dialogue' || h.type === 'asahi_prep') && gameState.completedHotspots?.[h.id]).length;
                                const totalSpots = z.hotspots.filter((h) => h.type === 'dialogue' || h.type === 'asahi_prep').length;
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
                                            🔒 Thẻ cư trú 在留カード (Hoàn thành Quầy A4 Sân bay Kansai KIX)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('suica_card') ? (
                                        <button type="button" onClick={() => setDocumentModal('suica_card')} className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-black cursor-pointer">
                                            🦆 Xem Thẻ tàu ICOCA Kansai
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ ICOCA Kansai (Nạp thẻ tại Ga JR Osaka 3D)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('asahi_staff_card') ? (
                                        <button type="button" onClick={() => setDocumentModal('asahi_staff_card')} className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-black cursor-pointer">
                                            📰 Xem Thẻ Báo ASAHI Osaka (ASA)
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ Báo ASAHI (Điểm danh Sở trưởng Saito tại Tiệm Báo ASAHI Osaka)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('arubaito_badge') ? (
                                        <button type="button" onClick={() => setDocumentModal('arubaito_badge')} className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-black cursor-pointer">
                                            ☕ Xem Thẻ Starbucks Namba
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ Starbucks Namba (Gọi Matcha cùng Barista Haruka)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('health_insurance') ? (
                                        <button type="button" onClick={() => setDocumentModal('health_insurance')} className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-xs font-black cursor-pointer">
                                            🏥 Xem Thẻ Bảo hiểm Y tế Osaka (保険証)
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Thẻ Bảo hiểm Y tế (Đăng ký địa chỉ tại Ủy ban Quận Tennoji)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('meishi_card') ? (
                                        <button type="button" onClick={() => setDocumentModal('meishi_card')} className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-black cursor-pointer">
                                            💼 Xem Danh thiếp Kansai Shoji (名刺)
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Danh thiếp 名刺 (Trao danh thiếp tại Văn phòng Umeda Osaka)
                                        </span>
                                    )}
                                    {gameState.documents?.includes('matsuri_omamori') ? (
                                        <button type="button" onClick={() => setDocumentModal('matsuri_omamori')} className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-black cursor-pointer">
                                            🧧 Xem Bùa Đỗ JLPT Đền Osaka Tenmangu
                                        </button>
                                    ) : (
                                        <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                            🔒 Bùa Đỗ JLPT Osaka Tenmangu (Rút quẻ Omikuji tại Lễ hội Tenjin)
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

            {openPanel === 'story' && (
                <JapanStoryJournalModal
                    storyProgress={storyProgress}
                    onJumpToObjective={(obj) => {
                        if (screenMode === 'lobby') setScreenMode(gameState.character ? 'world' : 'creator');
                        handleJumpToStoryObjective(obj);
                    }}
                    onClaimChapter={(ch) => {
                        setOpenPanel(null);
                        setStoryCutscene({ chapter: ch, mode: 'complete' });
                    }}
                    onClose={() => setOpenPanel(null)}
                />
            )}

            {openPanel === 'graphics' && (
                <JapanGraphicsSettingsModal
                    graphicsSettings={graphicsSettings}
                    onChangeGraphics={handleChangeGraphics}
                    onClose={() => setOpenPanel(null)}
                />
            )}

            {openPanel === 'online' && (
                <JapanOnlineSocialModal
                    zoneName={activeZone.name}
                    onlineStatus={onlineStatus}
                    remotePlayers={remotePlayers}
                    messages={onlineMessages}
                    localName={gameState.character?.name || profile?.displayName || 'Bạn'}
                    soundEnabled={soundEnabled}
                    onSendEmote={handleSendOnlineEmote}
                    onSendChat={handleSendOnlineChat}
                    onGreetPlayer={handleGreetRemotePlayer}
                    onClose={() => setOpenPanel(null)}
                />
            )}

            <JapanStoryCutsceneModal
                chapter={storyCutscene?.chapter}
                mode={storyCutscene?.mode}
                soundEnabled={soundEnabled}
                onClaimAndContinue={handleClaimStoryChapter}
                onClose={() => setStoryCutscene(null)}
            />

            <JapanDocumentModal itemType={documentModal} character={gameState.character} documents={gameState.documents || []} onClose={() => setDocumentModal(null)} />
        </>
    );

    // 1. OUTSIDE START LOBBY (Normal QuizKi layout)
    if (screenMode === 'lobby') {
        return (
            <>
                <JapanLifeStartLobby
                    gameState={gameState}
                    storyProgress={storyProgress}
                    graphicsPreset={getGraphicsPreset(graphicsSettings.presetId)}
                    srsDueCount={srsQueues.dueCount}
                    srsTotalJaCount={srsQueues.totalJaCount}
                    saved3DVocabCount={saved3DVocabCount}
                    onStartFullscreen={() => setScreenMode(gameState.character ? 'world' : 'creator')}
                    onOpenCharacterCreator={() => setScreenMode('creator')}
                    onOpenGraphicsSettings={() => setOpenPanel('graphics')}
                    onStartZone={(zoneId) => {
                        commitGameState((prev) => ({ ...prev, activeZoneId: zoneId }));
                        setScreenMode(gameState.character ? 'world' : 'creator');
                    }}
                    onOpenStoryJournal={() => setOpenPanel('story')}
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
            <div className="fixed inset-0 z-[90] bg-slate-950 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
                <div className="w-full max-w-6xl space-y-3 my-auto">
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

    // 3. TRUE FULLSCREEN 3D INTERACTIVE WORLD (Exact viewport bounds via Portal — zero clipping)
    return createPortal(
        <div className="fixed inset-0 z-[90] bg-slate-950 overflow-hidden">
            <Japan3DViewport
                zone={activeZone}
                character={gameState.character}
                cameraMode={cameraMode}
                timeOfDay={timeOfDay}
                graphicsPresetId={graphicsSettings.presetId}
                showFps={graphicsSettings.showFps}
                soundEnabled={soundEnabled}
                activeHotspot={activeHotspot || activeAsahiPrep || activeVending || (activeTimecard ? { id: 'timecard' } : null) || (activeSleepModal ? { id: 'sleep' } : null) || (activeCookModal ? { id: 'cook' } : null) || (activeSchoolClass ? { id: 'school_class' } : null) || (() => {
                    const targetStop = activeDeliveryStop || activeMansionStop;
                    if (!targetStop) return null;
                    const [mx, , mz] = targetStop.mailboxPos;
                    const [ax, , az] = targetStop.approachPos;
                    const d = Math.hypot(ax - mx, az - mz) || 1;
                    const nx = (ax - mx) / d;
                    const nz = (az - mz) / d;
                    const isMansion = targetStop.stopKind !== 'house';
                    return {
                        id: targetStop.id,
                        camPos: [ax + nx * (isMansion ? 4.2 : 1.75) - nz * 1.4, isMansion ? 4.2 : 2.05, az + nz * (isMansion ? 4.2 : 1.75) + nx * 1.4],
                        lookAt: [mx, isMansion ? 3.2 : 1.12, mz],
                    };
                })()}
                completedHotspots={gameState.completedHotspots}
                autoWalkRequest={autoWalkRequest}
                onReachHotspot={handleReachHotspot}
                deliveryStops={activeZone.id === 'asahi_route' ? ASAHI_DELIVERY_STOPS : []}
                deliveredMap={deliveredStopsMap}
                isRiding={isRidingCub}
                onToggleRide={handleToggleRideCub}
                onToggleJunro={() => setShowJunroBook((v) => !v)}
                onReachDeliveryStop={handleOpenDeliveryStop}
                onNearDeliveryStopChange={setNearDeliveryStop}
                onPlayerTelemetry={handlePlayerTelemetry}
                newspaperThrowEvent={newspaperThrowEvent}
                remotePlayers={remotePlayers}
                localEmote={localEmote}
                onClickRemotePlayer={handleGreetRemotePlayer}
            />

            {/* TOP-LEFT COMPACT STATUS BAR (Day Calendar + Zone + Wallet + Stars + Slim Mission Bar) */}
            <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 flex flex-col gap-1.5 max-w-[calc(100%-220px)] sm:max-w-sm pointer-events-none">
                <div className="flex items-center gap-1.5 flex-wrap pointer-events-auto">
                    <span
                        className="px-2.5 py-1 rounded-xl bg-sky-600/95 border border-sky-300/60 text-[11px] font-black text-white shadow-sm inline-flex items-center gap-1"
                        title={dayStory.title}
                    >
                        <Calendar className="w-3 h-3 text-amber-300" />
                        <span>Ngày {gameState.day || 1} ({dayStory.weekdayJa})</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-amber-50/95 dark:bg-slate-900/95 border border-amber-300 dark:border-amber-700 text-[11px] font-mono font-black text-amber-700 dark:text-amber-300 shadow-sm">
                        ¥{(gameState.yen || 0).toLocaleString()}
                    </span>
                    <span className="hidden sm:inline-flex px-2 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-emerald-700 dark:text-emerald-400 shadow-sm items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {gameState.stars || 0}
                    </span>
                </div>

                {!activeHotspot && !activeAsahiPrep && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !activeSleepModal && !activeCookModal && !activeSchoolClass && (storyProgress.nextObjective || nextZoneMission) && (
                    <div className="px-2.5 py-1.5 rounded-2xl bg-emerald-950/88 border border-emerald-500/50 text-white shadow-lg backdrop-blur-xs flex items-center justify-between gap-2 pointer-events-auto">
                        <p className="text-[11px] font-bold text-white leading-snug line-clamp-1 min-w-0">
                            <span className="text-amber-300 mr-1">Ch.{storyProgress.currentChapter.number}:</span>
                            {storyProgress.nextObjective ? storyProgress.nextObjective.label : nextZoneMission.missionHint}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                if (storyProgress.nextObjective) {
                                    handleJumpToStoryObjective(storyProgress.nextObjective);
                                } else if (nextZoneMission) {
                                    setAutoWalkRequest({ hotspotId: nextZoneMission.id, seq: Date.now() });
                                }
                            }}
                            className="px-2.5 py-1 rounded-xl bg-orange-500 hover:bg-orange-400 border-b-2 border-orange-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                            <Footprints className="w-3 h-3" /> Đi
                        </button>
                    </div>
                )}
            </div>

            {/* SIMPLIFIED TOP-RIGHT TOOLBAR (ONLY 4 CLEAN BUTTONS: Online, Bản đồ, Cài đặt, Thoát!) */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => { setShowSettingsMenu(false); setOpenPanel('online'); }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600/95 hover:bg-emerald-500 border border-emerald-300/70 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
                    title="Gặp gỡ & Chat trực tuyến với người chơi QuizKi trong khu này"
                >
                    <Wifi className="w-3.5 h-3.5 text-amber-300" />
                    <span>{remotePlayers.length + 1}</span>
                </button>
                <button
                    type="button"
                    onClick={() => { setShowSettingsMenu(false); setOpenPanel('travel'); }}
                    className="px-2.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 border-b-3 border-orange-700 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
                    title="Chuyển khu vực (11 khu Kansai – Osaka)"
                >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Đi đâu</span>
                </button>
                <button
                    type="button"
                    onClick={() => setShowSettingsMenu((s) => !s)}
                    className={`p-2 rounded-xl border shadow-sm cursor-pointer transition-colors ${
                        showSettingsMenu
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
                    }`}
                    title="Cài đặt (Áo, Đồ hoạ, Camera, Âm thanh, Đổi ngày)"
                >
                    <Settings className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={exitToLobby}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-3 border-rose-700 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                    title="Thoát về màn hình bắt đầu"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Thoát</span>
                </button>
            </div>

            {showSettingsMenu && (
                <JapanWorldSettingsMenu
                    day={gameState.day || 1}
                    outfitStyle={gameState.character?.outfitStyle || 'hikari_polo'}
                    graphicsLabel={getGraphicsPreset(graphicsSettings.presetId).shortLabel}
                    timeOfDay={timeOfDay}
                    cameraMode={cameraMode}
                    soundEnabled={soundEnabled}
                    bgmEnabled={bgmEnabled}
                    isNativeFullscreen={isNativeFullscreen}
                    onToggleOutfit={toggleQuickHikariOutfit}
                    onOpenGraphics={() => setOpenPanel('graphics')}
                    onCycleTimeOfDay={cycleTimeOfDay}
                    onToggleCamera={() => setCameraMode((m) => (m === 'third' ? 'first' : 'third'))}
                    onToggleSound={() => setSoundEnabled((s) => { if (s) stopGameAiVoice(); return !s; })}
                    onToggleBgm={() => setBgmEnabled((b) => !b)}
                    onToggleFullscreen={toggleBrowserFullscreen}
                    onOpenCreator={() => setScreenMode('creator')}
                    onAdvanceNextDay={() => setActiveSleepModal(true)}
                    onClose={() => setShowSettingsMenu(false)}
                />
            )}

            {/* SIMPLIFIED BOTTOM-RIGHT DOCK (ONLY 3 CLEAN BUTTONS: Truyện, SRS, Túi & Từ!) */}
            {!activeHotspot && !activeAsahiPrep && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !activeSleepModal && !activeCookModal && !activeSchoolClass && (
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex flex-col gap-1.5">
                    <button type="button" onClick={() => setOpenPanel('story')} className="relative w-12 sm:w-13 py-1.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-b-4 border-emerald-700 text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <BookMarked className="w-4 h-4" />
                        <span className="text-[9px] font-black leading-none">Truyện</span>
                    </button>
                    <button type="button" onClick={() => setOpenPanel('srs')} className="relative w-12 sm:w-13 py-1.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-b-4 border-sky-700 text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <Repeat2 className="w-4 h-4" />
                        <span className="text-[9px] font-black leading-none">SRS</span>
                        {srsQueues.dueCount > 0 && (
                            <span className="absolute -top-1.5 -left-1.5 min-w-[18px] px-1 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-mono font-black border-2 border-white dark:border-slate-900">
                                {srsQueues.dueCount > 99 ? '99+' : srsQueues.dueCount}
                            </span>
                        )}
                    </button>
                    <button type="button" onClick={() => setOpenPanel('bag')} className="relative w-12 sm:w-13 py-1.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5">
                        <Briefcase className="w-4 h-4 text-amber-500" />
                        <span className="text-[9px] font-black leading-none">Túi·Từ</span>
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

            {/* LIVE ASAHI SUPER CUB DRIVING HUD, PROGRESSIVE 順路帳 & 7-BRAND MAILBOX DRAWER (asahi_route) */}
            {activeZone.id === 'asahi_route' && !activeHotspot && !activeAsahiPrep && !activeMansionStop && !activeVending && !activeTimecard && (
                <AsahiDeliveryHud
                    isRiding={isRidingCub}
                    riderSpeed={riderTelemetry.speed}
                    playerPos={riderTelemetry}
                    deliveredMap={deliveredStopsMap}
                    paperStock={paperStock}
                    activeStop={activeDeliveryStop}
                    nearStop={nearDeliveryStop}
                    showJunroBook={showJunroBook}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onToggleRide={handleToggleRideCub}
                    onToggleJunroBook={() => setShowJunroBook((v) => !v)}
                    onSelectStop={handleOpenDeliveryStop}
                    onCloseStop={() => setActiveDeliveryStop(null)}
                    onDeliverStop={handleDeliverMailboxStop}
                    onGuideNextStop={(st) => {
                        setActiveDeliveryStop(null);
                        setShowJunroBook(false);
                        setAutoWalkRequest({ stopId: st.id, seq: Date.now() });
                    }}
                    onRefillPapers={() => {
                        setPaperStock({ ...SHIFT_BUSU_SHEET });
                        if (soundEnabled) sfxGoldClink();
                        showToast(`🚚 Đã nạp đầy ${getTotalBusuCount(SHIFT_BUSU_SHEET)} tờ (7 đầu báo Nhật) vào giỏ xe Super Cub!`, 'success');
                    }}
                    onResetShift={handleAdvanceNextDay}
                    onOpenClockOut={() => setActiveTimecard(true)}
                    onSaveSingleVocab={handleSaveSingleVocab}
                />
            )}

            {/* INTERACTIVE JAPANESE VENDING MACHINE MODAL (自動販売機) */}
            {activeVending && (
                <JapanVendingMachineModal
                    yen={gameState.yen || 0}
                    energy={gameState.energy ?? MAX_ENERGY}
                    maxEnergy={MAX_ENERGY}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onBuyDrink={handleBuyVendingDrink}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveVending(null);
                    }}
                />
            )}

            {/* INTERACTIVE TIMECARD PUNCH MACHINE & DAILY PAYROLL + POST-SHIFT "CẮN GIỜ" DILEMMA */}
            {activeTimecard && (
                <AsahiTimecardModal
                    day={gameState.day || 1}
                    saitoTrust={gameState.saitoTrust ?? 50}
                    dailyShift={gameState.dailyShift || {}}
                    payrollHistory={gameState.payrollHistory || []}
                    deliveredCount={ASAHI_DELIVERY_STOPS.filter((s) => Boolean(deliveredStopsMap[s.id])).length}
                    totalStops={ASAHI_DELIVERY_STOPS.length}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onPunchIn={handlePunchInShift}
                    onPunchOutWithPayroll={handlePunchOutWithPayroll}
                    onPunchInYukan={handlePunchInYukan}
                    onCompleteYukanWithPayroll={handleCompleteYukanWithPayroll}
                    onAdvanceNextDay={() => {
                        setActiveTimecard(false);
                        setActiveSleepModal(true);
                    }}
                    onGoPrepPapers={() => {
                        setActiveTimecard(false);
                        if (activeZone.id !== 'asahi_shop') handleSwitchZone('asahi_shop');
                        setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_orikomi_table', seq: Date.now() }), 180);
                    }}
                    onGoDeliverRoute={() => {
                        setActiveTimecard(false);
                        handleSwitchZone('asahi_route');
                    }}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveTimecard(false);
                    }}
                />
            )}

            {/* INTERACTIVE MANSION DELIVERY MODAL (ELEVATOR + WALK-UP STAIRS!) */}
            {activeMansionStop && (
                <AsahiMansionModal
                    stop={activeMansionStop}
                    paperStock={paperStock}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveMansionStop(null);
                    }}
                    onCompleteMansion={handleCompleteMansion}
                />
            )}

            {/* INTERACTIVE SLEEP & END-OF-DAY RECAP MODAL (ベッドで寝る → Ngày X+1) */}
            {activeSleepModal && (
                <JapanSleepModal
                    day={gameState.day || 1}
                    yen={gameState.yen || 0}
                    dailyShift={gameState.dailyShift || {}}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onConfirmSleep={handleConfirmSleep}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveSleepModal(false);
                    }}
                />
            )}

            {/* INTERACTIVE HOME COOKING MINI-GAME (自炊キッチン) */}
            {activeCookModal && (
                <JapanCookingModal
                    yen={gameState.yen || 0}
                    energy={gameState.energy ?? MAX_ENERGY}
                    maxEnergy={MAX_ENERGY}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onFinishCook={handleFinishCook}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveCookModal(false);
                    }}
                />
            )}

            {/* INTERACTIVE LANGUAGE SCHOOL CLASSROOM (REAL QUIZKI KANJI / BOOKS / GRAMMAR N5-N1 BY DAY!) */}
            {activeSchoolClass && (
                <JapanLanguageSchoolModal
                    initialSubject={activeSchoolClass.subject || 'kanji'}
                    initialLevel={gameState.character?.level === 'N3+' ? 'N3' : (gameState.character?.level || 'N5')}
                    currentGameDay={gameState.day || 1}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onCompleteClass={handleCompleteSchoolClass}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveSchoolClass(null);
                    }}
                />
            )}

            {/* INTERACTIVE ASAHI NEWSPAPER PREP MINI-GAME (部数表 -> 折り込み機 -> ビニール包装) */}
            {activeAsahiPrep && (
                <AsahiPrepMiniGameModal
                    hotspot={activeAsahiPrep}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveAsahiPrep(null);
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
