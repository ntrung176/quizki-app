import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    Compass, BookMarked, Repeat2, Briefcase, Star,
    LogOut, Settings, Wifi, Calendar, Mic, MicOff, MessageSquare, Swords, X
} from 'lucide-react';
import { ROUTES } from '../../router';
import { preloadKuroshiro } from '../../utils/furiganaHelper';
import { WORLD_ZONES, ALL_3D_VOCAB } from '../../data/japanLife3DData';
import { ASAHI_DELIVERY_STOPS, SHIFT_BUSU_SHEET, getTotalBusuCount } from '../../data/japanLifeAsahiShiftData';
import { computeStoryProgress } from '../../data/japanLifeStoryData';
import {
    getDayStory,
    HOTSPOT_EXPERIENCE_COSTS,
    checkHotspotPrerequisite,
    checkZoneAccessBySchedule,
    getEffectiveDailyClock,
    formatGameClock,
    UTILITY_BILLS_CATALOG,
    isBillPaidForCycle,
    SEQUENCED_NEXT_HOTSPOT,
    getBillingCycle,
    INITIAL_JAPAN_YEN,
} from '../../data/japanLifeEconomyData';
import { buildDailyPacedPlan } from '../../data/japanLifeDailyPlan';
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
import { getLocalMultiplayerId } from '../../services/japanLifeMultiplayerService';
import {
    buildSrsDuelQuestions,
    sendPlayerGiftEvent,
    createSrsDuelChallenge,
    fetchSrsDuelById,
} from '../../services/japanLifeDuelService';
import { useJapanLifeOnline } from '../../hooks/useJapanLifeOnline';
import { getLinePendingBadgeCount } from '../../services/japanLifeLineService';
import {
    japanAmbient,
    stopGameAiVoice,
    playSuicaBeep,
    playScooterStartSfx,
    playChairSitSfx,
    playNewspaperRustleSfx,
} from '../../services/japanLifeAudioEngine';
import {
    loadGraphicsSettings,
    saveGraphicsSettings,
    getGraphicsPreset,
} from '../../services/japanLifeGraphicsConfig';
import JapanLifeStartLobby from '../japanLife/JapanLifeStartLobby';
import Japan3DDialogueOverlay from '../japanLife/Japan3DDialogueOverlay';
import JapanDailyPlanCard from '../japanLife/JapanDailyPlanCard';
import JapanRemotePlayerMenu from '../japanLife/JapanRemotePlayerMenu';
import JapanWorldSettingsMenu from '../japanLife/JapanWorldSettingsMenu';
import JapanLifeSharedModals from '../japanLife/JapanLifeSharedModals';
import { showToast } from '../../utils/toast';
import { sfxGoldClink, sfxBellDing, sfxFailThud } from '../vocabGames/gameAudioEngine';

// Lazy-load 3D WebGL Viewport, Character Creator & heavy interactive modals for instant 4G mobile startup!
const Japan3DViewport = lazy(() => import('../japanLife/Japan3DViewport'));
const JapanCharacterCreator3D = lazy(() => import('../japanLife/JapanCharacterCreator3D'));
const AsahiPrepMiniGameModal = lazy(() => import('../japanLife/AsahiPrepMiniGameModal'));
const AsahiShukinModal = lazy(() => import('../japanLife/AsahiShukinModal'));
const AsahiDeliveryHud = lazy(() => import('../japanLife/AsahiDeliveryHud'));
const AsahiMansionModal = lazy(() => import('../japanLife/AsahiMansionModal'));
const AsahiTimecardModal = lazy(() => import('../japanLife/AsahiTimecardModal'));
const JapanVendingMachineModal = lazy(() => import('../japanLife/JapanVendingMachineModal'));
const JapanSleepModal = lazy(() => import('../japanLife/JapanSleepModal'));
const JapanCookingModal = lazy(() => import('../japanLife/JapanCookingModal'));
const JapanLanguageSchoolModal = lazy(() => import('../japanLife/JapanLanguageSchoolModal'));
const JapanUtilityBillsModal = lazy(() => import('../japanLife/JapanUtilityBillsModal'));
const JapanTrashDropModal = lazy(() => import('../japanLife/JapanTrashDropModal'));
const JapanRoomShopModal = lazy(() => import('../japanLife/JapanRoomShopModal'));
const JapanSrsDuelModal = lazy(() => import('../japanLife/JapanSrsDuelModal'));

const Fullscreen3DFallback = ({ label = 'Đang khởi động thế giới 3D Osaka...' }) => (
    <div className="w-full h-full flex items-center justify-center bg-slate-950 text-white">
        <div className="px-5 py-3 rounded-2xl bg-slate-900 border border-emerald-400/60 text-xs sm:text-sm font-black shadow-2xl flex items-center gap-2.5">
            <span className="w-4 h-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
            <span>{label}</span>
        </div>
    </div>
);

const JapanLifeScreen = ({
    userId,
    profile,
    allCards = [],
    folders = [],
    cardFolders = {},
    onAddFolder,
    handleSaveNewCard,
    handleUpdateCard,
    handleSaveCardAudio,
    onUpdateVocabSrsRating,
    onRevertVocabSrsRating,
    onRefreshCards,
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
    const [activeBillsModal, setActiveBillsModal] = useState(false);
    const [activeTrashModal, setActiveTrashModal] = useState(false);
    const [activeRoomShop, setActiveRoomShop] = useState(false);
    const [activeShukin, setActiveShukin] = useState(false);
    const [activeDuel, setActiveDuel] = useState(null);
    const [incomingDuelInvite, setIncomingDuelInvite] = useState(null);
    const [selectedRemotePlayer, setSelectedRemotePlayer] = useState(null);
    const [seatedSpot, setSeatedSpot] = useState(null);
    const [lineInitialThread, setLineInitialThread] = useState(null);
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
    const deliveredStopsRef = useRef({});
    const pendingAutoWalkRef = useRef(null);
    const [paperStock, setPaperStock] = useState(() => ({ ...SHIFT_BUSU_SHEET }));
    const [newspaperThrowEvent, setNewspaperThrowEvent] = useState(null);

    const [openPanel, setOpenPanel] = useState(null); // null | 'travel' | 'srs' | 'vocab' | 'bag' | 'story' | 'graphics' | 'online' | 'line'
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

    // Manage Japanese Ambient Soundscape & Gentle BGM per 3D Zone (rain hiss ONLY on rainy days!)
    useEffect(() => {
        if (screenMode === 'world' && bgmEnabled) {
            japanAmbient.startZone(activeZone.id, true, Boolean(gameState.dailyShift?.isRainy));
        } else {
            japanAmbient.stop();
        }
    }, [screenMode, activeZone.id, bgmEnabled, gameState.dailyShift?.isRainy]);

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

    // Preload Kuroshiro once on mount so Furigana renders instantly on NPC replies & LINE chats
    useEffect(() => {
        preloadKuroshiro();
    }, []);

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

    const commitGameState = useCallback((updater) => {
        setGameState((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            return saveJapanLifeState(userId, next);
        });
    }, [userId]);

    const handleIncomingCoffeeGift = useCallback((ev) => {
        const gain = ev?.energyGain || 3;
        commitGameState((prev) => ({
            ...prev,
            energy: Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + gain),
        }));
        if (soundEnabled) sfxBellDing();
        showToast(`☕ ${ev?.fromName || 'Bạn chơi'} vừa tặng bạn ${ev?.itemName || 'lon cà phê nóng Boss'} (+${gain} Thể lực)!`, 'success');
    }, [commitGameState, soundEnabled]);

    const handleIncomingDuelInvite = useCallback((ev) => {
        if (!ev?.duelId) return;
        setIncomingDuelInvite(ev);
        if (soundEnabled) sfxBellDing();
        showToast(`⚔️ ${ev.fromName || 'Học viên'} gửi lời thách đấu SRS 5 câu (1v1)!`, 'info');
    }, [soundEnabled]);

    // Real QuizKi Japanese Vocab & SRS bridge
    const existingFrontSet = useMemo(() => getExistingJaFrontSet(allCards), [allCards]);
    const srsQueues = useMemo(
        () => buildJapaneseSrsQueues({ allCards, folders, cardFolders }),
        [allCards, folders, cardFolders]
    );

    const storyProgress = useMemo(() => computeStoryProgress(gameState), [gameState]);
    const dailyPlan = useMemo(() => buildDailyPacedPlan(gameState), [gameState]);
    const isRainyDay = Boolean(gameState.dailyShift?.isRainy);
    const dayStory = useMemo(() => getDayStory(gameState.day || 1, isRainyDay), [gameState.day, isRainyDay]);
    const effectiveClockMins = useMemo(() => getEffectiveDailyClock(gameState), [gameState]);
    const gameClockStr = formatGameClock(effectiveClockMins);
    const effectiveSkyTimeOfDay = useMemo(() => {
        if (timeOfDay !== 'auto') return timeOfDay;
        if (effectiveClockMins < 360) return 'night';
        if (effectiveClockMins < 840) return 'morning';
        if (effectiveClockMins < 1080) return 'sunset';
        return 'night';
    }, [timeOfDay, effectiveClockMins]);
    const unpaidBillsCount = useMemo(
        () => UTILITY_BILLS_CATALOG.filter((b) => !isBillPaidForCycle(gameState.utilityBillsPaid || {}, b.id, gameState.day || 1)).length,
        [gameState.utilityBillsPaid, gameState.day]
    );
    const lineUnreadCount = useMemo(() => getLinePendingBadgeCount(gameState), [gameState]);
    const localMpUid = useMemo(() => getLocalMultiplayerId(userId), [userId]);
    const isCarryingPapersInShop = activeZone.id === 'asahi_shop' && Boolean(
        (gameState.dailyShift?.busuPrepared && !gameState.dailyShift?.preppedPapers)
        || (gameState.dailyShift?.preppedPapers && !gameState.dailyShift?.loadedOntoCub)
    );

    const {
        onlineStatus,
        allOnlinePlayers,
        sameZonePlayers,
        onlineMessages,
        localEmote,
        micEnabled,
        isMicSpeaking,
        voicePeersCount,
        teardownVoice,
        updateOnlineTransform,
        handleToggleMic,
        handleSendOnlineEmote,
        handleSendOnlineChat,
        handleGreetRemotePlayer,
    } = useJapanLifeOnline({
        screenMode,
        activeZone,
        userId,
        localMpUid,
        character: gameState.character,
        day: gameState.day || 1,
        onGiftReceived: handleIncomingCoffeeGift,
        onDuelInvite: handleIncomingDuelInvite,
    });

    const exitToLobby = () => {
        stopGameAiVoice();
        japanAmbient.stop();
        teardownVoice();
        setSeatedSpot(null);
        setActiveHotspot(null);
        setActiveAsahiPrep(null);
        setActiveVending(null);
        setActiveTimecard(false);
        setActiveSleepModal(false);
        setActiveCookModal(false);
        setActiveSchoolClass(null);
        setActiveBillsModal(false);
        setActiveTrashModal(false);
        setActiveRoomShop(false);
        setActiveShukin(false);
        setActiveDuel(null);
        setIncomingDuelInvite(null);
        setSelectedRemotePlayer(null);
        setLineInitialThread(null);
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

    useEffect(() => {
        deliveredStopsRef.current = deliveredStopsMap;
    }, [deliveredStopsMap]);

    // Auto-walk character to Timecard when entering Tiệm Báo ASAHI for Punch-In (02:15), Punch-Out (05:30), or Yukan (14:00)!
    useEffect(() => {
        if (screenMode !== 'world') return;
        const sh = gameState.dailyShift || {};
        const needsTimecard = activeZone.id === 'asahi_shop' && (
            !sh.clockedInAt
            || (sh.deliveredAll && !sh.clockedOutAt)
            || (sh.clockedOutAt && sh.nappedMorning && sh.attendedSchool && (sh.ateLunchToday || sh.cookedToday) && !sh.yukanClockedOutAt)
        );
        if (needsTimecard && !activeTimecard && !activeAsahiPrep && !activeHotspot) {
            const t = setTimeout(() => {
                setAutoWalkRequest({ hotspotId: 'asahi_timecard', seq: Date.now() });
            }, 420);
            return () => clearTimeout(t);
        }
        return undefined;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screenMode, activeZone.id, gameState.dailyShift?.deliveredAll, gameState.dailyShift?.clockedOutAt]);

    const handleAddLineFriend = useCallback((player) => {
        if (!player?.uid) return;
        commitGameState((prev) => {
            const cur = prev.lineFriends || [];
            if (cur.some((f) => f.uid === player.uid)) return prev;
            return {
                ...prev,
                lineFriends: [...cur, { uid: player.uid, name: player.name || 'Học viên', day: player.day || 1, addedAt: Date.now() }],
            };
        });
        if (soundEnabled) sfxBellDing();
        showToast(`💚 Đã thêm ${player.name} vào danh bạ LINE!`, 'success');
    }, [commitGameState, soundEnabled]);

    const handleOpenLineWithThread = useCallback((threadId = null) => {
        setLineInitialThread(threadId);
        setShowSettingsMenu(false);
        setOpenPanel('line');
    }, []);

    const handlePayUtilityBill = useCallback((bill) => {
        if (!bill) return;
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) - bill.amountYen),
            stars: (prev.stars || 0) + 2,
            fluency: (prev.fluency || 0) + 12,
            utilityBillsPaid: { ...(prev.utilityBillsPaid || {}), [bill.id]: getBillingCycle(prev.day || 1) },
            completedHotspots: { ...(prev.completedHotspots || {}), kb_utility_bills: true },
        }));
        if (awardXP) awardXP(15, 'kaiwa');
        showToast(`💳 Đã thanh toán ${bill.label} (-¥${bill.amountYen.toLocaleString()}) • +★2 & +15 XP!`, 'success');
    }, [commitGameState, awardXP]);

    const handleBuyDecor = useCallback((item) => {
        if (!item) return;
        commitGameState((prev) => {
            const cur = prev.ownedDecor || [];
            if (cur.includes(item.id)) return prev;
            return {
                ...prev,
                yen: Math.max(0, (prev.yen || 0) - item.price),
                stars: (prev.stars || 0) + 2,
                fluency: (prev.fluency || 0) + (item.fluencyBonus || 12),
                ownedDecor: [...cur, item.id],
                completedHotspots: { ...(prev.completedHotspots || {}), apt_room_shop: true },
            };
        });
        if (awardXP) awardXP(15, 'kaiwa');
        showToast(`🛋️ Đã mua ${item.icon} ${item.name} (-¥${item.price.toLocaleString()}) — đã xuất hiện trong Phòng trọ 3D!`, 'success');
    }, [commitGameState, awardXP]);

    const handleClaimDailyPlanReward = useCallback((plan) => {
        if (!plan || plan.claimed || !plan.allDone) return;
        commitGameState((prev) => ({
            ...prev,
            stars: (prev.stars || 0) + (plan.rewardStars || 3),
            fluency: (prev.fluency || 0) + 15,
            claimedDailyPlanDays: { ...(prev.claimedDailyPlanDays || {}), [plan.day]: true },
        }));
        if (awardXP) awardXP(plan.rewardXp || 30, 'kaiwa');
        if (soundEnabled) sfxBellDing();
        showToast(`🎁 Tuyệt vời! Hoàn thành 3/3 việc nhẹ nhàng Ngày ${plan.day} (+★${plan.rewardStars} & +${plan.rewardXp} XP)!`, 'success');
    }, [commitGameState, awardXP, soundEnabled]);

    const handleCompleteTrashDrop = useCallback((bag) => {
        commitGameState((prev) => ({
            ...prev,
            stars: (prev.stars || 0) + 2,
            fluency: (prev.fluency || 0) + 14,
            completedHotspots: {
                ...(prev.completedHotspots || {}),
                route_trash_station: true,
                yard_trash_station: true,
            },
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                trashDoneToday: true,
            },
        }));
        if (awardXP) awardXP(18, 'kaiwa');
        showToast(`♻️ Đã đổ đúng ${bag?.label || 'rác hôm nay'} dưới lưới xanh chống quạ! +★2 & +18 XP!`, 'success');
    }, [commitGameState, awardXP]);

    const handlePlayerTelemetry = useCallback((tele) => {
        setRiderTelemetry(tele);
        updateOnlineTransform(tele);
    }, [updateOnlineTransform]);

    const handleGiftCoffeeToPlayer = useCallback((rp) => {
        if (!rp?.name) return;
        if ((gameState.yen || 0) < 130) {
            showToast('Chưa đủ ¥130 để tặng lon cà phê nóng!', 'warning');
            return;
        }
        commitGameState((prev) => ({
            ...prev,
            yen: Math.max(0, (prev.yen || 0) - 130),
            stars: (prev.stars || 0) + 1,
            fluency: (prev.fluency || 0) + 10,
        }));
        sendPlayerGiftEvent({
            fromUid: localMpUid,
            fromName: gameState.character?.name || profile?.displayName || 'Bạn',
            toUid: rp.uid,
            itemName: 'Lon cà phê nóng Boss',
            energyGain: 3,
        });
        handleSendOnlineChat('☕ Tặng bạn lon cà phê nóng Boss (+3 Thể lực)! お疲れ様！', rp.name);
        if (soundEnabled) sfxGoldClink();
        showToast(`☕ Đã gửi tặng lon cà phê nóng (+3 Thể lực) tới ${rp.name} (-¥130 • +★1)!`, 'success');
    }, [gameState.yen, gameState.character?.name, profile?.displayName, localMpUid, commitGameState, handleSendOnlineChat, soundEnabled]);

    const handleChallengeDuel = useCallback(async (rp) => {
        if (!rp?.uid) return;
        const qs = buildSrsDuelQuestions(srsQueues.allJaCards);
        const duel = await createSrsDuelChallenge({
            challengerUid: localMpUid,
            challengerName: gameState.character?.name || profile?.displayName || 'Bạn',
            opponentUid: rp.uid,
            opponentName: rp.name || 'Đối thủ',
            questions: qs,
        });
        setActiveDuel(duel);
        handleSendOnlineChat('⚔️ Thách đấu SRS 5 câu (1v1)! Ai nhanh hơn nào!', rp.name);
    }, [srsQueues.allJaCards, localMpUid, gameState.character?.name, profile?.displayName, handleSendOnlineChat]);

    const handleAcceptIncomingDuel = useCallback(async () => {
        if (!incomingDuelInvite) return;
        const inv = incomingDuelInvite;
        setIncomingDuelInvite(null);
        let duelData = inv.duel || null;
        if (!duelData && inv.duelId) {
            duelData = await fetchSrsDuelById(inv.duelId);
        }
        if (!duelData) {
            duelData = {
                id: inv.duelId || `duel_${Date.now()}`,
                status: 'active',
                questions: buildSrsDuelQuestions(srsQueues.allJaCards),
                players: {
                    [localMpUid]: { uid: localMpUid, name: gameState.character?.name || profile?.displayName || 'Bạn', score: 0, answered: 0 },
                    [inv.fromUid]: { uid: inv.fromUid, name: inv.fromName || 'Đối thủ', score: 0, answered: 0 },
                },
            };
        }
        setActiveDuel(duelData);
    }, [incomingDuelInvite, srsQueues.allJaCards, localMpUid, gameState.character?.name, profile?.displayName]);

    const handleFinishDuel = useCallback(({ won, myScore, oppScore, total, opponentName }) => {
        const starsGain = won ? 4 : 2;
        const xpGain = won ? 35 : 15;
        commitGameState((prev) => ({
            ...prev,
            stars: (prev.stars || 0) + starsGain,
            fluency: (prev.fluency || 0) + 15,
            duelWins: (prev.duelWins || 0) + (won ? 1 : 0),
        }));
        if (awardXP) awardXP(xpGain, 'kaiwa');
        showToast(
            won
                ? `🏆 Chiến thắng 1v1 SRS (${myScore}/${total} vs ${opponentName} ${oppScore}/${total}) • +★${starsGain} & +${xpGain} XP!`
                : `⚔️ Xong trận SRS (${myScore}/${total} vs ${opponentName} ${oppScore}/${total}) • +★${starsGain} & +${xpGain} XP!`,
            won ? 'success' : 'info'
        );
    }, [commitGameState, awardXP]);

    const handleCompleteShukin = useCallback(({ commissionYen = 1600, households = 4 } = {}) => {
        setActiveShukin(false);
        commitGameState((prev) => ({
            ...prev,
            yen: (prev.yen || 0) + commissionYen,
            stars: (prev.stars || 0) + 3,
            fluency: (prev.fluency || 0) + 22,
            saitoTrust: Math.min(100, (prev.saitoTrust ?? 50) + 10),
            completedHotspots: { ...(prev.completedHotspots || {}), asahi_shukin_brief: true },
        }));
        if (awardXP) awardXP(30, 'kaiwa');
        showToast(`🧾 Thu tiền báo xong ${households}/${households} hộ! Hoa hồng +¥${commissionYen.toLocaleString()}, +★3 & +10 Tín nhiệm Saito!`, 'success');
    }, [commitGameState, awardXP]);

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
                clockMinutes: 135,
            },
        }));
        showToast('🕒 Đã chấm công 02:15 (出勤)! Nhân vật đang tự đi tới Bàn Bộ Số chuẩn bị 7 đầu báo...', 'success');
        setTimeout(() => {
            setActiveTimecard(false);
            setAutoWalkRequest({ hotspotId: 'asahi_busu_table', seq: Date.now() });
        }, 620);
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
                clockMinutes: 330, // 05:30 AM -> ready to go home & nap 2 hours (06:00 -> 08:00)!
                postShiftChoice: choice?.id || 'return_immediately',
                wasCaughtMilking: Boolean(wasCaught),
                lastPayroll: payroll,
            },
            payrollHistory: [...(prev.payrollHistory || []), payroll].slice(-30),
        }));
        if (awardXP) awardXP(wasCaught ? 12 : 35, 'kaiwa');
        showToast(
            wasCaught
                ? `⚠️ Bị phát hiện cắn giờ! Nhận +¥${payroll.netSalaryYen.toLocaleString()}. Giờ về Phòng trọ ngủ bù 2 tiếng (06:00 → 08:00) nhé!`
                : `💴 05:30 Nhận lương ca sáng +¥${payroll.netSalaryYen.toLocaleString()}! Bước tiếp theo: Về Phòng trọ ngủ bù 2 tiếng (→ 08:00)!`,
            wasCaught ? 'warning' : 'success'
        );
    }, [commitGameState, awardXP]);

    const handleConfirmMorningNap = useCallback(() => {
        setActiveSleepModal(false);
        const needTrash = !gameState.dailyShift?.trashDoneToday;
        commitGameState((prev) => ({
            ...prev,
            energy: Math.min(MAX_ENERGY, (prev.energy ?? 6) + 4),
            dailyShift: {
                ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                nappedMorning: true,
                clockMinutes: 480, // 08:00 AM -> Garbage cutoff 08:30 & School 09:00!
            },
        }));
        showToast(
            needTrash
                ? '⏰ 08:00 Dậy rồi (+4 Thể lực)! Nhớ mang rác ra sân trước 08:30 rồi 09:00 đến Trường Nhật Ngữ Hikari nhé!'
                : '⏰ 08:00 Dậy rồi (+4 Thể lực)! Đến giờ đi học Trường Nhật Ngữ Hikari (09:00 → 12:30) rồi!',
            'success'
        );
    }, [gameState.dailyShift?.trashDoneToday, commitGameState]);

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
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            return {
                ...prev,
                yen: Math.max(0, (prev.yen || 0) - recipe.costYen),
                energy: Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + (recipe.energyRestore || 5)),
                stars: (prev.stars || 0) + 1,
                completedHotspots: { ...(prev.completedHotspots || {}), apt_kitchen_cook: true },
                dailyShift: {
                    ...curShift,
                    cookedToday: true,
                    ateLunchToday: true,
                    clockMinutes: Math.max(curShift.clockMinutes || 750, 830), // 13:50 -> ready for 14:00 Yukan!
                },
            };
        });
        if (awardXP) awardXP(12, 'kaiwa');
        showToast(`🍳 13:50 Đã tự nấu ${recipe.name} (-¥${recipe.costYen}, +${recipe.energyRestore} Thể lực)! Tới giờ Ca Báo Chiều (14:00 → 16:00) tại Tiệm Báo ASAHI!`, 'success');
    }, [commitGameState, awardXP]);

    const handlePunchInYukan = useCallback(() => {
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            return {
                ...prev,
                dailyShift: {
                    ...curShift,
                    yukanClockedInAt: '14:00',
                    clockMinutes: Math.max(curShift.clockMinutes || 840, 840), // 14:00
                },
            };
        });
        showToast('🌇 Đã chấm công Ca Báo Chiều (夕刊 14:00 → 16:00)! Giao nhanh 5 hộ nhận lương chiều & mở giờ tự do nhé!', 'info');
    }, [commitGameState]);

    const handleCompleteYukanWithPayroll = useCallback((payroll) => {
        if (!payroll) return;
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            return {
                ...prev,
                yen: (prev.yen || 0) + (payroll.netSalaryYen || 0),
                stars: (prev.stars || 0) + 2,
                fluency: (prev.fluency || 0) + 12,
                dailyShift: {
                    ...curShift,
                    yukanClockedOutAt: payroll.clockOut || '16:00',
                    clockMinutes: Math.max(curShift.clockMinutes || 960, 960), // 16:00 -> FREE TIME UNLOCKED!
                    yukanPayroll: payroll,
                },
                payrollHistory: [...(prev.payrollHistory || []), payroll].slice(-30),
            };
        });
        if (awardXP) awardXP(25, 'kaiwa');
        showToast(`🌆 16:00 Tan ca chiều (+¥${payroll.netSalaryYen.toLocaleString()})! Giờ tự do rồi — đi Starbucks, đóng hóa đơn Konbini, dạo Dōtonbori hay ôn SRS thoải mái!`, 'success');
    }, [commitGameState, awardXP]);

    const handleCompleteSchoolClass = useCallback(({ subject, level, studyDay, score, total }) => {
        const hsId = subject === 'srs'
            ? 'school_srs_corner'
            : subject === 'kanji'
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
                    clockMinutes: Math.max(curShift.clockMinutes || 540, 750), // 12:30 -> Lunch time!
                },
            };
        });
        if (awardXP) awardXP(28, 'kaiwa');
        showToast(
            subject === 'srs'
                ? `🏫 12:30 Xong Tiết Ôn Tập SRS (${score} thẻ)! Về Phòng trọ ăn cơm trưa trước ca chiều 14:00 nhé!`
                : `🏫 12:30 Tan lớp ${subject.toUpperCase()} (${level} • ${score}/${total})! Về Phòng trọ ăn cơm trưa nạp năng lượng trước ca chiều 14:00 nhé!`,
            'success'
        );
        const nextSchoolHs = SEQUENCED_NEXT_HOTSPOT[hsId];
        if (nextSchoolHs) {
            pendingAutoWalkRef.current = nextSchoolHs;
        }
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
        if (screenMode === 'world' && !activeHotspot && !activeAsahiPrep && !activeShukin && !activeDuel && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !documentModal && storyProgress.claimableChapter && !storyCutscene) {
            setStoryCutscene({ chapter: storyProgress.claimableChapter, mode: 'complete' });
        }
    }, [screenMode, activeHotspot, activeAsahiPrep, activeShukin, activeDuel, activeDeliveryStop, activeMansionStop, activeVending, activeTimecard, documentModal, storyProgress.claimableChapter, storyCutscene]);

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
            if (!shift.busuPrepared) {
                showToast('🔒 Thứ tự ca sáng: Kiểm Tờ Bộ Số 7 đầu báo ở Bàn Chuẩn Bị trước nhé!', 'info');
                if (activeZone.id !== 'asahi_shop') handleSwitchZone('asahi_shop');
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_busu_table', seq: Date.now() }), 320);
                return;
            }
            if (!shift.preppedPapers) {
                showToast('🔒 Thứ tự ca sáng: Chạy Máy Lồng Báo trước khi ra khu phát nhé!', 'info');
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
        const prevMap = deliveredStopsRef.current || {};
        const nextMap = { ...prevMap, [stop.id]: { perfect } };
        deliveredStopsRef.current = nextMap;
        setDeliveredStopsMap(nextMap);

        const doneCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(nextMap[s.id])).length;
        const justCompletedAll = doneCount >= ASAHI_DELIVERY_STOPS.length && !prevMap[stop.id];

        commitGameState((gs) => {
            const curShift = gs.dailyShift || createFreshDailyShift(gs.day || 1);
            return {
                ...gs,
                stars: (gs.stars || 0) + (justCompletedAll ? 6 : 1),
                fluency: (gs.fluency || 0) + (justCompletedAll ? 30 : 8),
                asahiShiftCompleted: gs.asahiShiftCompleted || justCompletedAll,
                dailyShift: {
                    ...curShift,
                    deliveredAll: (curShift.deliveredAll || false) || justCompletedAll,
                    clockMinutes: justCompletedAll ? Math.max(curShift.clockMinutes || 180, 285) : Math.max(curShift.clockMinutes || 180, 185 + doneCount * 8),
                },
            };
        });
        if (awardXP) awardXP(justCompletedAll ? 30 : 8, 'kaiwa');
        if (justCompletedAll) {
            showToast('🎉 完配 12/12! Bấm "Về tiệm chấm công tan ca" để quay về Tiệm Báo ASAHI chấm 退勤 & nhận lương sáng!', 'success');
        }
    }, [commitGameState, awardXP]);

    const handleCompleteMansion = useCallback(({ stop, usedByBrand = {} }) => {
        if (!stop) return;
        setActiveMansionStop(null);
        setNewspaperThrowEvent({
            seq: Date.now(),
            toPos: stop.mailboxPos,
            wrappedRain: Boolean(isRainyDay),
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
        const prevMap = deliveredStopsRef.current || {};
        const nextMap = { ...prevMap, [stop.id]: { perfect: true } };
        deliveredStopsRef.current = nextMap;
        setDeliveredStopsMap(nextMap);

        const doneCount = ASAHI_DELIVERY_STOPS.filter((s) => Boolean(nextMap[s.id])).length;
        const justCompletedAll = doneCount >= ASAHI_DELIVERY_STOPS.length && !prevMap[stop.id];

        commitGameState((gs) => {
            const curShift = gs.dailyShift || createFreshDailyShift(gs.day || 1);
            return {
                ...gs,
                stars: (gs.stars || 0) + (justCompletedAll ? 6 : 2),
                fluency: (gs.fluency || 0) + (justCompletedAll ? 30 : 16),
                asahiShiftCompleted: gs.asahiShiftCompleted || justCompletedAll,
                dailyShift: {
                    ...curShift,
                    deliveredAll: (curShift.deliveredAll || false) || justCompletedAll,
                    clockMinutes: justCompletedAll ? Math.max(curShift.clockMinutes || 180, 285) : Math.max(curShift.clockMinutes || 180, 185 + doneCount * 8),
                },
            };
        });
        if (awardXP) awardXP(justCompletedAll ? 30 : 16, 'kaiwa');
        if (justCompletedAll) {
            showToast('🎉 完配 12/12! Bấm "Về tiệm chấm công tan ca" để quay về Tiệm Báo ASAHI bấm 退勤 nhận lương sáng!', 'success');
        } else {
            showToast(`🏢 Đã giao xong toàn bộ tòa ${stop.houseName}! (+★2)`, 'success');
        }
    }, [commitGameState, awardXP, isRainyDay]);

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
        const folderName = locationTitle ? `Tadaima Kansai — ${locationTitle}` : 'Tadaima Kansai • Sống tại Nhật';
        let folderId = folders.find((f) => f?.name === folderName)?.id || null;
        if (!folderId && onAddFolder) {
            try {
                folderId = await onAddFolder(folderName, 'Từ vựng sống tại Nhật từ thế giới 3D Tadaima Kansai');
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
        const folderName = `Tadaima Kansai — ${location.title || location.name}`;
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

    // Real QuizKi SRS Card Rating (forwards full Anki payload identical to external SRSVocabScreen!)
    const handleRateCardSrs = useCallback(async (cardId, ratingOrData) => {
        if (!onUpdateVocabSrsRating || !cardId) return;
        const xpReward = await onUpdateVocabSrsRating(cardId, ratingOrData);
        if (awardXP && xpReward > 0) awardXP(xpReward, 'srs_vocab');
        window.dispatchEvent(new Event('srs-updated'));
    }, [onUpdateVocabSrsRating, awardXP]);

    // Real QuizKi SRS Undo (reverts exact card fields & dailyActivity identical to external SRSVocabScreen!)
    const handleRevertCardSrs = useCallback(async (cardId, prevSrsFields) => {
        if (!onRevertVocabSrsRating || !cardId || !prevSrsFields) return;
        await onRevertVocabSrsRating(cardId, prevSrsFields);
        window.dispatchEvent(new Event('srs-updated'));
    }, [onRevertVocabSrsRating]);

    const handleSaveCardMnemonic = useCallback(async (card, newText) => {
        const cardId = typeof card === 'object' ? (card?.id || card?.cardId) : card;
        if (!cardId || !handleUpdateCard) return;
        await handleUpdateCard(cardId, { userMnemonic: newText, mnemonic: newText, customMnemonic: newText });
    }, [handleUpdateCard]);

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
            if (!shift.busuPrepared) {
                if (soundEnabled) sfxFailThud();
                showToast('🔒 Hãy tới Bàn Bộ Số (部数表) đếm đủ 7 đầu báo trước khi ra khu phát!', 'warning');
                if (activeZone.id !== 'asahi_shop') {
                    commitGameState((prev) => ({ ...prev, activeZoneId: 'asahi_shop' }));
                }
                setOpenPanel(null);
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_busu_table', seq: Date.now() }), 280);
                return;
            }
            if (!shift.preppedPapers) {
                if (soundEnabled) sfxFailThud();
                showToast('🔒 Giỏ xe chưa có báo! Hãy bê báo sang Máy Lồng Báo (丁合機) trước khi ra khu phát!', 'warning');
                if (activeZone.id !== 'asahi_shop') {
                    commitGameState((prev) => ({ ...prev, activeZoneId: 'asahi_shop' }));
                }
                setOpenPanel(null);
                setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_orikomi_table', seq: Date.now() }), 280);
                return;
            }
        }
        // Logical Daily Schedule Gate: Leisure zones unlock freely after 16:00 (post-Yukan shift!)
        const scheduleCheck = checkZoneAccessBySchedule(zoneId, gameState);
        if (!scheduleCheck.allowed) {
            if (soundEnabled) sfxFailThud();
            showToast(scheduleCheck.reason, 'warning');
            return;
        }
        stopGameAiVoice();
        setSeatedSpot(null);
        setActiveHotspot(null);
        setActiveAsahiPrep(null);
        setActiveVending(null);
        setActiveTimecard(false);
        setActiveSleepModal(false);
        setActiveCookModal(false);
        setActiveSchoolClass(null);
        setActiveBillsModal(false);
        setActiveTrashModal(false);
        setActiveRoomShop(false);
        setActiveShukin(false);
        setSelectedRemotePlayer(null);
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
        if (hs.type === 'seat' && hs.seat) {
            setSeatedSpot(hs.seat);
            if (soundEnabled) playChairSitSfx();
            showToast(`🪑 Đã ngồi vào ${hs.seat.label}! Bấm WASD hoặc nút Đứng dậy để rời ghế.`, 'info');
            return;
        }
        setSeatedSpot(null);
        if (hs.type === 'bills') {
            setActiveBillsModal(true);
            return;
        }
        if (hs.type === 'trash_drop') {
            setActiveTrashModal(true);
            return;
        }
        if (hs.type === 'room_shop') {
            setActiveRoomShop(true);
            return;
        }
        if (hs.type === 'shukin') {
            setActiveShukin(true);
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
            // Authentic Asahi loading interaction: visibly load carried newspaper stack onto the Honda Super Cub before riding out!
            if (hs.id === 'asahi_cub_bike' && !gameState.dailyShift?.loadedOntoCub) {
                if (soundEnabled) {
                    playNewspaperRustleSfx();
                    setTimeout(() => playScooterStartSfx(), 260);
                }
                setNewspaperThrowEvent({
                    seq: Date.now(),
                    toPos: [4.6, 0.25, -1.2],
                    wrappedRain: isRainyDay,
                    withFlyers: true,
                    count: 2,
                });
                commitGameState((prev) => ({
                    ...prev,
                    completedHotspots: { ...prev.completedHotspots, [hs.id]: true },
                    dailyShift: {
                        ...(prev.dailyShift || createFreshDailyShift(prev.day || 1)),
                        loadedOntoCub: true,
                        clockMinutes: Math.max(prev.dailyShift?.clockMinutes || 165, 180), // 03:00 departure!
                    },
                }));
                showToast('🛵 Đã chất đủ báo lên giỏ Honda Super Cub! Khởi hành ra Khu Phố Phát Báo Osaka...', 'success');
                setTimeout(() => handleSwitchZone(hs.targetZone), 780);
                return;
            }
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
        if (hs.type === 'asahi_busu' || hs.type === 'asahi_prep') {
            setActiveAsahiPrep(hs);
            return;
        }
        setActiveHotspot(hs);
    }, [gameState, commitGameState, soundEnabled, handleAdvanceNextDay, isRainyDay]);

    const handleCompleteHotspot = ({ hotspot, stageCompleted, earnedXp, stars, preparedStock }) => {
        const granted = hotspot.grantsItem || null;
        const spendInfo = HOTSPOT_EXPERIENCE_COSTS[hotspot.id] || null;
        const canSpend = spendInfo && (gameState.yen || 0) >= spendInfo.costYen;
        if (preparedStock) {
            setPaperStock({ ...preparedStock });
        }
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            const nextShift = stageCompleted === 'busu'
                ? { ...curShift, busuPrepared: true, clockMinutes: Math.max(curShift.clockMinutes || 135, 150) }
                : (stageCompleted === 'orikomi' || preparedStock)
                    ? { ...curShift, busuPrepared: true, preppedPapers: true, clockMinutes: Math.max(curShift.clockMinutes || 150, 165) }
                    : (hotspot.id === 'kb_bento_shelf' && curShift.attendedSchool)
                        ? { ...curShift, ateLunchToday: true, clockMinutes: Math.max(curShift.clockMinutes || 750, 830) }
                        : curShift;
            return {
                ...prev,
                yen: canSpend ? Math.max(0, (prev.yen || 0) - spendInfo.costYen) : (prev.yen || 0),
                stars: (prev.stars || 0) + stars,
                fluency: (prev.fluency || 0) + 18,
                completedHotspots: { ...prev.completedHotspots, [hotspot.id]: true },
                documents: granted ? Array.from(new Set([...(prev.documents || []), granted])) : (prev.documents || []),
                dailyShift: nextShift,
            };
        });
        if (awardXP) awardXP(earnedXp, 'kaiwa');
        setActiveHotspot(null);
        setActiveAsahiPrep(null);

        // Determine if this hotspot is part of a sequenced chain (e.g. Airport Arrival or Asahi Prep -> Folding -> Super Cub!)
        const nextSeqId = SEQUENCED_NEXT_HOTSPOT[hotspot.id] || null;
        const nextSeqHs = nextSeqId ? activeZone.hotspots.find((h) => h.id === nextSeqId) : null;
        const shouldAutoWalkNext = Boolean(
            nextSeqHs && (
                nextSeqHs.type === 'travel'
                || nextSeqHs.type === 'asahi_prep'
                || nextSeqHs.type === 'asahi_busu'
                || !gameState.completedHotspots?.[nextSeqId]
            )
        );

        if (granted) {
            if (shouldAutoWalkNext) pendingAutoWalkRef.current = nextSeqId;
            setDocumentModal(granted);
        } else if (stageCompleted === 'busu') {
            showToast(`📋 Đã chia đủ ${getTotalBusuCount(preparedStock || SHIFT_BUSU_SHEET)} tờ (7 đầu báo)! Nhân vật đang bê báo sang Máy Lồng Báo (丁合機)...`, 'success');
            setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_orikomi_table', seq: Date.now() }), 340);
        } else if (stageCompleted === 'orikomi' || preparedStock) {
            showToast(
                isRainyDay
                    ? '🌧️ Đã lồng tờ rơi & bọc nilong mưa xong! Nhân vật đang bê báo ra chất lên xe Super Cub...'
                    : '☀️ Trời tạnh ráo — đã lồng tờ rơi xong! Nhân vật đang bê báo ra chất lên xe Super Cub...',
                'success'
            );
            setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_cub_bike', seq: Date.now() }), 360);
        } else if (canSpend) {
            showToast(`Hoàn thành "${hotspot.title}" (-¥${spendInfo.costYen.toLocaleString()} ${spendInfo.label}) • +★${stars}`, 'success');
            if (shouldAutoWalkNext) {
                setTimeout(() => setAutoWalkRequest({ hotspotId: nextSeqId, seq: Date.now() }), 460);
            }
        } else {
            showToast(`Hoàn thành "${hotspot.title}"! +★${stars} & +${earnedXp} XP`, 'success');
            if (shouldAutoWalkNext) {
                setTimeout(() => setAutoWalkRequest({ hotspotId: nextSeqId, seq: Date.now() }), 460);
            }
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
            showToast('Chưa đủ tiền Yên! Hãy hoàn thành ca làm báo để kiếm thêm lương nhé.', 'warning');
            return;
        }
        if (soundEnabled) sfxGoldClink();
        const isMealItem = item.type === 'energy' || item.type === 'energy_fluency' || item.type === 'full_energy';
        commitGameState((prev) => {
            const curShift = prev.dailyShift || createFreshDailyShift(prev.day || 1);
            const countsAsLunch = isMealItem && curShift.attendedSchool && !curShift.ateLunchToday;
            return {
                ...prev,
                yen: Math.max(0, (prev.yen || 0) - item.price),
                energy: item.type === 'full_energy'
                    ? MAX_ENERGY
                    : Math.min(MAX_ENERGY, (prev.energy ?? MAX_ENERGY) + (item.energyGain || 0)),
                fluency: (prev.fluency || 0) + (item.fluencyGain || 0),
                inventory: { ...prev.inventory, [item.id]: (prev.inventory?.[item.id] || 0) + 1 },
                dailyShift: countsAsLunch
                    ? { ...curShift, ateLunchToday: true, clockMinutes: Math.max(curShift.clockMinutes || 750, 830) }
                    : curShift,
            };
        });
        showToast(`Đã mua ${item.icon} ${item.name}!`, 'success');
    };

    const srsShiftCards = useMemo(() => (
        srsQueues.dueCards.length > 0
            ? srsQueues.dueCards
            : [...srsQueues.allJaCards].sort(() => Math.random() - 0.5)
    ), [srsQueues.dueCards, srsQueues.allJaCards]);

    // Shared Modals extracted cleanly into JapanLifeSharedModals
    const renderSharedModals = () => (
        <JapanLifeSharedModals
            userId={userId}
            awardXP={awardXP}
            openPanel={openPanel}
            setOpenPanel={setOpenPanel}
            activeZone={activeZone}
            gameState={gameState}
            screenMode={screenMode}
            setScreenMode={setScreenMode}
            profile={profile}
            soundEnabled={soundEnabled}
            storyProgress={storyProgress}
            graphicsSettings={graphicsSettings}
            srsShiftCards={srsShiftCards}
            srsQueues={srsQueues}
            existingFrontSet={existingFrontSet}
            onlineStatus={onlineStatus}
            allOnlinePlayers={allOnlinePlayers}
            sameZonePlayers={sameZonePlayers}
            onlineMessages={onlineMessages}
            micEnabled={micEnabled}
            isMicSpeaking={isMicSpeaking}
            voicePeersCount={voicePeersCount}
            localMpUid={localMpUid}
            lineInitialThread={lineInitialThread}
            setLineInitialThread={setLineInitialThread}
            storyCutscene={storyCutscene}
            setStoryCutscene={setStoryCutscene}
            documentModal={documentModal}
            onOpenDocumentModal={(id) => setDocumentModal(id)}
            onCloseDocumentModal={() => {
                setDocumentModal(null);
                if (pendingAutoWalkRef.current) {
                    const targetId = pendingAutoWalkRef.current;
                    pendingAutoWalkRef.current = null;
                    setTimeout(() => setAutoWalkRequest({ hotspotId: targetId, seq: Date.now() }), 320);
                }
            }}
            onSwitchZone={handleSwitchZone}
            onRateCardSrs={handleRateCardSrs}
            onRevertCardSrs={handleRevertCardSrs}
            onRefreshCards={onRefreshCards}
            onSaveCardAudio={handleSaveCardAudio}
            onSaveCardMnemonic={handleSaveCardMnemonic}
            onCompleteSrsShift={handleCompleteSrsShift}
            onSaveSingleVocab={handleSaveSingleVocab}
            onSaveChapterToSrs={handleSaveChapterToSrs}
            onBuyShopItem={handleBuyShopItem}
            onJumpToStoryObjective={handleJumpToStoryObjective}
            onClaimStoryChapter={handleClaimStoryChapter}
            onChangeGraphics={handleChangeGraphics}
            onToggleMic={handleToggleMic}
            onSendOnlineEmote={handleSendOnlineEmote}
            onSendOnlineChat={handleSendOnlineChat}
            onGreetRemotePlayer={handleGreetRemotePlayer}
            onChallengeDuel={handleChallengeDuel}
            onAddLineFriend={handleAddLineFriend}
            onOpenLineWithThread={handleOpenLineWithThread}
            onAutoWalkHotspot={(hsId) => setAutoWalkRequest({ hotspotId: hsId, seq: Date.now() })}
        />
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
                    <Suspense fallback={<Fullscreen3DFallback label="Đang tải phòng tạo nhân vật 3D..." />}>
                        <JapanCharacterCreator3D
                            initialCharacter={gameState.character}
                            defaultName={profile?.displayName || 'Học viên'}
                            onFinishSetup={handleFinishSetup}
                        />
                    </Suspense>
                </div>
            </div>,
            document.body
        );
    }

    // 3. TRUE FULLSCREEN 3D INTERACTIVE WORLD (Exact viewport bounds via Portal — zero clipping)
    return createPortal(
        <div className="fixed inset-0 z-[90] bg-slate-950 overflow-hidden">
            <Suspense fallback={<Fullscreen3DFallback label={`Đang dựng thế giới 3D ${activeZone.name}...`} />}>
            <Japan3DViewport
                zone={activeZone}
                character={gameState.character}
                cameraMode={cameraMode}
                timeOfDay={effectiveSkyTimeOfDay}
                graphicsPresetId={graphicsSettings.presetId}
                showFps={graphicsSettings.showFps}
                soundEnabled={soundEnabled}
                activeHotspot={activeHotspot || activeAsahiPrep || activeVending || (activeTimecard ? { id: 'timecard' } : null) || (activeSleepModal ? { id: 'sleep' } : null) || (activeCookModal ? { id: 'cook' } : null) || (activeSchoolClass ? { id: 'school_class' } : null) || (activeBillsModal ? { id: 'bills' } : null) || (activeTrashModal ? { id: 'trash_drop' } : null) || (activeRoomShop ? { id: 'room_shop' } : null) || (activeShukin ? { id: 'shukin' } : null) || (activeDuel ? { id: 'duel' } : null) || (() => {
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
                isRainyDay={isRainyDay}
                carryingPapers={isCarryingPapersInShop}
                ownedDecor={gameState.ownedDecor || []}
                remotePlayers={sameZonePlayers}
                localEmote={localEmote}
                seatedSpot={seatedSpot}
                onStandUp={() => setSeatedSpot(null)}
                isMicSpeaking={micEnabled && isMicSpeaking}
                onClickRemotePlayer={(rp) => setSelectedRemotePlayer(rp)}
            />
            </Suspense>

            {/* RESPONSIVE SINGLE-ROW TOP HUD (Zero overlap on narrow Mobile 360px & crisp on Desktop!) */}
            <div className="absolute top-2 left-2 right-2 sm:top-3.5 sm:left-4 sm:right-4 z-20 flex items-start justify-between gap-1.5 pointer-events-none">
                {/* Left Cluster: Compact Day + Weather + Wallet + Slim Mission Bar */}
                <div className="flex flex-col gap-1 min-w-0 flex-1 max-w-[60vw] sm:max-w-sm">
                    <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap pointer-events-auto">
                        <span
                            className="px-2 py-1 rounded-xl bg-sky-600/95 border border-sky-300/60 text-[10px] sm:text-[11px] font-black text-white shadow-sm inline-flex items-center gap-1 whitespace-nowrap"
                            title={`${dayStory.title} • ${gameClockStr} • ${dayStory.weatherLabel}`}
                        >
                            <Calendar className="w-3 h-3 text-amber-300 shrink-0" />
                            <span>N{gameState.day || 1} ({dayStory.weekdayJa})</span>
                            <span className="font-mono text-amber-200">{gameClockStr}</span>
                            <span>{isRainyDay ? '🌧️' : '☀️'}</span>
                        </span>
                        <span className="px-2 py-1 rounded-xl bg-amber-50/95 dark:bg-slate-900/95 border border-amber-300 dark:border-amber-700 text-[10px] sm:text-[11px] font-mono font-black text-amber-700 dark:text-amber-300 shadow-sm whitespace-nowrap">
                            ¥{(gameState.yen || 0).toLocaleString()}
                        </span>
                        <span className="hidden md:inline-flex px-2 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-emerald-700 dark:text-emerald-400 shadow-sm items-center gap-1">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {gameState.stars || 0}
                        </span>
                    </div>

                    {!activeHotspot && !activeAsahiPrep && !activeShukin && !activeDuel && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !activeSleepModal && !activeCookModal && !activeSchoolClass && !activeBillsModal && !activeTrashModal && !activeRoomShop && (
                        <JapanDailyPlanCard
                            dailyPlan={dailyPlan}
                            onJumpToTask={(task) => {
                                if (!task) return;
                                if (task.zoneId && task.zoneId !== activeZone.id) {
                                    handleSwitchZone(task.zoneId);
                                    if (task.hotspotId) {
                                        setTimeout(() => setAutoWalkRequest({ hotspotId: task.hotspotId, seq: Date.now() }), 340);
                                    }
                                } else if (task.hotspotId) {
                                    setAutoWalkRequest({ hotspotId: task.hotspotId, seq: Date.now() });
                                }
                            }}
                            onClaimDailyReward={handleClaimDailyPlanReward}
                        />
                    )}
                </div>

                {/* Right Cluster: Compact Mic, Global Online, Travel, Settings, Exit */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 pointer-events-auto">
                    <button
                        type="button"
                        onClick={handleToggleMic}
                        className={`p-1.5 sm:p-2 rounded-xl border shadow-sm cursor-pointer transition-all ${
                            micEnabled
                                ? (isMicSpeaking
                                    ? 'bg-emerald-500 border-emerald-200 text-white animate-pulse'
                                    : 'bg-rose-500 hover:bg-rose-400 border-rose-300 text-white')
                                : 'bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                        title={micEnabled ? `Micro đang BẬT (${voicePeersCount} người kết nối) — Bấm để tắt` : 'Bật Micro nói chuyện trực tiếp với người chơi cùng khu'}
                    >
                        {micEnabled ? <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <MicOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setShowSettingsMenu(false); setOpenPanel('online'); }}
                        className="px-2 py-1.5 sm:px-2.5 rounded-xl bg-emerald-600/95 hover:bg-emerald-500 border border-emerald-300/70 text-white text-[10px] sm:text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
                        title={`Tổng ${allOnlinePlayers.length + 1} người đang online toàn game (${sameZonePlayers.length + 1} người cùng khu này)`}
                    >
                        <Wifi className="w-3.5 h-3.5 text-amber-300" />
                        <span>{allOnlinePlayers.length + 1}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => { setShowSettingsMenu(false); setOpenPanel('travel'); }}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 border-b-2 sm:border-b-3 border-orange-700 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer"
                        title={`Chuyển khu vực (${WORLD_ZONES.length} khu Kansai – Osaka)`}
                    >
                        <Compass className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Đi đâu</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowSettingsMenu((s) => !s)}
                        className={`p-1.5 sm:p-2 rounded-xl border shadow-sm cursor-pointer transition-colors ${
                            showSettingsMenu
                                ? 'bg-sky-600 border-sky-300 text-white'
                                : 'bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
                        }`}
                        title="Cài đặt (Áo, Đồ hoạ, Camera, Âm thanh, Đổi ngày)"
                    >
                        <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={exitToLobby}
                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 border-b-2 sm:border-b-3 border-rose-700 text-white text-[11px] font-black shadow-sm inline-flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                        title="Thoát về màn hình bắt đầu"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Thoát</span>
                    </button>
                </div>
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

            {/* INCOMING REAL-TIME 1v1 SRS DUEL INVITE BANNER */}
            {incomingDuelInvite && !activeDuel && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-md rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 border-2 border-amber-200 p-3 text-white shadow-2xl flex items-center justify-between gap-2.5 animate-fade-in">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Swords className="w-5 h-5 text-amber-200 shrink-0 animate-bounce" />
                        <div className="min-w-0">
                            <p className="text-xs font-black truncate">
                                {incomingDuelInvite.fromName || 'Học viên'} thách đấu SRS 5 câu!
                            </p>
                            <p className="text-[10px] text-amber-100">Trả lời nhanh 1v1 — Thắng nhận +★4 & +35 XP</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={handleAcceptIncomingDuel}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-2 border-emerald-800 text-white text-[11px] font-black cursor-pointer"
                        >
                            Chiến!
                        </button>
                        <button
                            type="button"
                            onClick={() => setIncomingDuelInvite(null)}
                            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                            title="Bỏ qua"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {/* SIMPLIFIED BOTTOM-RIGHT DOCK (LINE, Truyện, SRS, Túi & Từ!) */}
            {!activeHotspot && !activeAsahiPrep && !activeShukin && !activeDuel && !activeDeliveryStop && !activeMansionStop && !activeVending && !activeTimecard && !activeSleepModal && !activeCookModal && !activeSchoolClass && !activeBillsModal && !activeTrashModal && (
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex flex-col gap-1.5">
                    <button
                        type="button"
                        onClick={() => handleOpenLineWithThread(null)}
                        className="relative w-12 sm:w-13 py-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 border-2 border-b-4 border-emerald-800 text-white shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5"
                        title="Mở ứng dụng LINE (Tin nhắn bạn bè, Sở trưởng, Trường, Hóa đơn & Lịch đổ rác)"
                    >
                        <MessageSquare className="w-4 h-4" />
                        <span className="text-[9px] font-black leading-none">LINE</span>
                        {lineUnreadCount > 0 && (
                            <span className="absolute -top-1.5 -left-1.5 min-w-[18px] px-1 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-mono font-black border-2 border-white dark:border-slate-900">
                                {lineUnreadCount}
                            </span>
                        )}
                    </button>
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
                    playerGender={gameState.character?.gender || 'male'}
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

            <Suspense fallback={null}>
            {/* INTERACTIVE KONBINI UTILITY BILL PAYMENT MODAL (電気・水道・ガス・SIM 5G・家賃) */}
            {activeBillsModal && (
                <JapanUtilityBillsModal
                    day={gameState.day || 1}
                    yen={gameState.yen || 0}
                    paidMap={gameState.utilityBillsPaid || {}}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onPayBill={handlePayUtilityBill}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveBillsModal(false);
                    }}
                />
            )}

            {/* INTERACTIVE 3D APARTMENT DECOR SHOP MODAL */}
            {activeRoomShop && (
                <JapanRoomShopModal
                    yen={gameState.yen || 0}
                    ownedDecor={gameState.ownedDecor || []}
                    soundEnabled={soundEnabled}
                    onBuyDecor={handleBuyDecor}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveRoomShop(false);
                    }}
                />
            )}

            {/* INTERACTIVE ONLINE REMOTE PLAYER ACTION MENU */}
            {selectedRemotePlayer && (
                <JapanRemotePlayerMenu
                    player={selectedRemotePlayer}
                    yen={gameState.yen || 0}
                    isFriend={(gameState.lineFriends || []).some((f) => f.uid === selectedRemotePlayer.uid)}
                    onGreet={handleGreetRemotePlayer}
                    onGiftCoffee={handleGiftCoffeeToPlayer}
                    onChallengeDuel={handleChallengeDuel}
                    onAddLineFriend={handleAddLineFriend}
                    onOpenLineDm={(uid) => handleOpenLineWithThread(uid)}
                    onClose={() => setSelectedRemotePlayer(null)}
                />
            )}

            {/* LIVE 1v1 SRS SPEED DUEL MODAL */}
            {activeDuel && (
                <JapanSrsDuelModal
                    initialDuel={activeDuel}
                    localUid={localMpUid}
                    localName={gameState.character?.name || profile?.displayName || 'Bạn'}
                    soundEnabled={soundEnabled}
                    onFinishDuel={handleFinishDuel}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveDuel(null);
                    }}
                />
            )}

            {/* INTERACTIVE MONTHLY NEWSPAPER COLLECTION MINI-GAME (集金・お釣り計算) */}
            {activeShukin && (
                <AsahiShukinModal
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onCompleteShukin={handleCompleteShukin}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveShukin(false);
                    }}
                />
            )}

            {/* INTERACTIVE OSAKA GARBAGE COLLECTION STATION MODAL (ゴミ集積所) */}
            {activeTrashModal && (
                <JapanTrashDropModal
                    day={gameState.day || 1}
                    trashDoneToday={Boolean(gameState.dailyShift?.trashDoneToday)}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onCompleteTrashDrop={handleCompleteTrashDrop}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveTrashModal(false);
                    }}
                />
            )}

            {/* LIVE ASAHI SUPER CUB DRIVING HUD, PROGRESSIVE 順路帳 & 7-BRAND MAILBOX DRAWER (asahi_route) */}
            {activeZone.id === 'asahi_route' && !activeHotspot && !activeAsahiPrep && !activeShukin && !activeDuel && !activeMansionStop && !activeVending && !activeTimecard && !activeTrashModal && !activeBillsModal && (
                <AsahiDeliveryHud
                    isRiding={isRidingCub}
                    isRainyDay={isRainyDay}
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
                    onOpenClockOut={() => {
                        showToast('🛵 Đang chạy xe quay về Tiệm Báo ASAHI để chấm công tan ca (退勤)!', 'info');
                        handleSwitchZone('asahi_shop');
                        setTimeout(() => setAutoWalkRequest({ hotspotId: 'asahi_timecard', seq: Date.now() }), 360);
                    }}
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
                        const targetHs = gameState.dailyShift?.busuPrepared ? 'asahi_orikomi_table' : 'asahi_busu_table';
                        setTimeout(() => setAutoWalkRequest({ hotspotId: targetHs, seq: Date.now() }), 180);
                    }}
                    onGoDeliverRoute={() => {
                        setActiveTimecard(false);
                        handleSwitchZone('asahi_route');
                    }}
                    onGoHomeNap={() => {
                        setActiveTimecard(false);
                        handleSwitchZone('apartment');
                        setTimeout(() => setAutoWalkRequest({ hotspotId: 'apt_bed_sleep', seq: Date.now() }), 360);
                    }}
                    onGoSchool={() => {
                        setActiveTimecard(false);
                        handleSwitchZone('school');
                        setTimeout(() => setAutoWalkRequest({ hotspotId: 'school_srs_corner', seq: Date.now() }), 360);
                    }}
                    onGoLunch={() => {
                        setActiveTimecard(false);
                        handleSwitchZone('apartment');
                        setTimeout(() => setAutoWalkRequest({ hotspotId: 'apt_kitchen_cook', seq: Date.now() }), 360);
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
                    isRainyDay={isRainyDay}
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

            {/* INTERACTIVE SLEEP MODAL (2-Hour Morning Power Nap 06:00->08:00 OR Night Sleep -> Ngày X+1) */}
            {activeSleepModal && (
                <JapanSleepModal
                    day={gameState.day || 1}
                    yen={gameState.yen || 0}
                    dailyShift={gameState.dailyShift || {}}
                    unpaidBillsCount={unpaidBillsCount}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onConfirmMorningNap={handleConfirmMorningNap}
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

            {/* INTERACTIVE LANGUAGE SCHOOL CLASSROOM (REAL QUIZKI KANJI / BOOKS / GRAMMAR + REAL UNIFIED SRS PERIOD!) */}
            {activeSchoolClass && (
                <JapanLanguageSchoolModal
                    initialSubject={activeSchoolClass.subject || 'kanji'}
                    initialLevel={gameState.character?.level === 'N3+' ? 'N3' : (gameState.character?.level || 'N5')}
                    currentGameDay={gameState.day || 1}
                    userId={userId}
                    vocabDueCards={srsQueues.dueCards}
                    vocabAllCards={srsQueues.allJaCards}
                    onRateVocabSrs={handleRateCardSrs}
                    awardXP={awardXP}
                    soundEnabled={soundEnabled}
                    existingFrontSet={existingFrontSet}
                    onSaveSingleVocab={handleSaveSingleVocab}
                    onCompleteClass={handleCompleteSchoolClass}
                    onClose={() => {
                        stopGameAiVoice();
                        setActiveSchoolClass(null);
                        if (pendingAutoWalkRef.current) {
                            const nextId = pendingAutoWalkRef.current;
                            pendingAutoWalkRef.current = null;
                            setTimeout(() => setAutoWalkRequest({ hotspotId: nextId, seq: Date.now() }), 300);
                        }
                    }}
                />
            )}

            {/* INTERACTIVE ASAHI NEWSPAPER PREP MINI-GAME (Split: Bàn Bộ Số 部数表 -> Máy Lồng Báo 丁合機 + Conditional Rain Wrap!) */}
            {activeAsahiPrep && (
                <AsahiPrepMiniGameModal
                    key={`${activeAsahiPrep.id}_${isRainyDay ? 'rain' : 'dry'}`}
                    hotspot={activeAsahiPrep}
                    mode={activeAsahiPrep.type === 'asahi_busu' ? 'busu' : 'orikomi'}
                    isRainyDay={isRainyDay}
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
            </Suspense>

            {renderSharedModals()}
        </div>,
        document.body
    );
};

export default JapanLifeScreen;
