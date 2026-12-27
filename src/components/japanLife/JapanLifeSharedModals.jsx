import React, { lazy, Suspense } from 'react';
import { Compass, X, Sparkles, CheckCircle2 } from 'lucide-react';
import { WORLD_ZONES } from '../../data/japanLife3DData';
import { checkZoneAccessBySchedule } from '../../data/japanLifeEconomyData';
import JapanStoryJournalModal, { JapanStoryCutsceneModal } from './JapanStoryJournalModal';
import { JapanDocumentModal } from './Japan3DDialogueOverlay';

const JapanSrsEncounterModal = lazy(() => import('./JapanSrsEncounterModal'));
const JapanPocketVocabDrawer = lazy(() => import('./JapanPocketVocabDrawer'));
const JapanGraphicsSettingsModal = lazy(() => import('./JapanGraphicsSettingsModal'));
const JapanOnlineSocialModal = lazy(() => import('./JapanOnlineSocialModal'));
const JapanLineAppModal = lazy(() => import('./JapanLineAppModal'));

const ModalLazyFallback = () => (
    <div className="fixed inset-0 z-[105] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="px-4 py-2.5 rounded-2xl bg-slate-900 border border-emerald-400/60 text-white text-xs font-black shadow-2xl flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
            Đang mở...
        </div>
    </div>
);

const DOCUMENT_CARDS = [
    { id: 'zairyu_card', emoji: '🪪', label: 'Xem Thẻ cư trú (在留カード)', lock: 'Thẻ cư trú 在留カード (Hoàn thành Quầy A4 Sân bay Kansai KIX)', cls: 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200' },
    { id: 'suica_card', emoji: '🦆', label: 'Xem Thẻ tàu ICOCA Kansai', lock: 'Thẻ ICOCA Kansai (Nạp thẻ tại Ga JR Osaka 3D)', cls: 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' },
    { id: 'asahi_staff_card', emoji: '📰', label: 'Xem Thẻ Báo ASAHI Osaka (ASA)', lock: 'Thẻ Báo ASAHI (Điểm danh Sở trưởng Saito tại Tiệm Báo ASAHI Osaka)', cls: 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200' },
    { id: 'arubaito_badge', emoji: '☕', label: 'Xem Thẻ Starbucks Namba', lock: 'Thẻ Starbucks Namba (Gọi Matcha cùng Barista Haruka)', cls: 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' },
    { id: 'health_insurance', emoji: '🏥', label: 'Xem Thẻ Bảo hiểm Y tế Osaka (保険証)', lock: 'Thẻ Bảo hiểm Y tế (Đăng ký địa chỉ tại Ủy ban Quận Tennoji)', cls: 'bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-200' },
    { id: 'meishi_card', emoji: '💼', label: 'Xem Danh thiếp Kansai Shoji (名刺)', lock: 'Danh thiếp 名刺 (Trao danh thiếp tại Văn phòng Umeda Osaka)', cls: 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200' },
    { id: 'matsuri_omamori', emoji: '🧧', label: 'Xem Bùa Đỗ JLPT Đền Osaka Tenmangu', lock: 'Bùa Đỗ JLPT Osaka Tenmangu (Rút quẻ Omikuji tại Lễ hội Tenjin)', cls: 'bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200' },
];

/**
 * Shared Modals for Tadaima Kansai 3D (lazy-loaded on demand for super-fast mobile 4G startup!).
 * Strictly zero purple/violet/indigo palette.
 */
const JapanLifeSharedModals = ({
    userId,
    awardXP,
    openPanel,
    setOpenPanel,
    activeZone,
    gameState,
    screenMode,
    setScreenMode,
    profile,
    soundEnabled,
    storyProgress,
    graphicsSettings,
    srsShiftCards,
    srsQueues,
    existingFrontSet,
    onlineStatus,
    allOnlinePlayers,
    sameZonePlayers,
    onlineMessages,
    micEnabled,
    isMicSpeaking,
    voicePeersCount,
    localMpUid,
    lineInitialThread,
    setLineInitialThread,
    storyCutscene,
    setStoryCutscene,
    documentModal,
    onOpenDocumentModal,
    onCloseDocumentModal,
    onSwitchZone,
    onRateCardSrs,
    onRevertCardSrs,
    onRefreshCards,
    onSaveCardAudio,
    onSaveCardMnemonic,
    onCompleteSrsShift,
    onSaveSingleVocab,
    onSaveChapterToSrs,
    onBuyShopItem,
    onJumpToStoryObjective,
    onClaimStoryChapter,
    onChangeGraphics,
    onToggleMic,
    onSendOnlineEmote,
    onSendOnlineChat,
    onGreetRemotePlayer,
    onChallengeDuel,
    onAddLineFriend,
    onOpenLineWithThread,
    onAutoWalkHotspot,
}) => (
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
                            const access = checkZoneAccessBySchedule(z.id, gameState);
                            const isLockedBySchedule = !access.allowed;
                            const isTaskSpot = (h) => h.type === 'dialogue' || h.type === 'asahi_prep' || h.type === 'shukin';
                            const doneSpots = z.hotspots.filter((h) => isTaskSpot(h) && gameState.completedHotspots?.[h.id]).length;
                            const totalSpots = z.hotspots.filter(isTaskSpot).length;
                            return (
                                <button
                                    key={z.id}
                                    type="button"
                                    onClick={() => onSwitchZone(z.id)}
                                    className={`w-full text-left p-3.5 rounded-2xl border-2 border-b-4 transition-all cursor-pointer flex items-center justify-between gap-3 active:translate-y-0.5 ${
                                        isHere
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                                            : isLockedBySchedule
                                                ? 'bg-slate-100/80 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 opacity-75'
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
                                        ) : isLockedBySchedule ? (
                                            <span className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-black">
                                                🔒 Mở 16:00
                                            </span>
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

        <Suspense fallback={<ModalLazyFallback />}>
            {openPanel === 'srs' && (
                <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="w-full max-w-3xl my-auto">
                        <JapanSrsEncounterModal
                            userId={userId}
                            awardXP={awardXP}
                            queueCards={srsShiftCards}
                            allJaCards={srsQueues.allJaCards}
                            isDueQueue={srsQueues.dueCards.length > 0}
                            remainingDueCount={srsQueues.dueCount}
                            soundEnabled={soundEnabled}
                            onRateCardSrs={onRateCardSrs}
                            onRevertCardSrs={onRevertCardSrs}
                            onSaveCardAudio={onSaveCardAudio}
                            onSaveCardMnemonic={onSaveCardMnemonic}
                            onBack={() => {
                                window.dispatchEvent(new Event('srs-updated'));
                                onRefreshCards?.();
                                setOpenPanel(null);
                            }}
                            onCompleteShift={onCompleteSrsShift}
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
                                {openPanel === 'bag' ? 'Túi giấy tờ & Tiệm Konbini' : 'Sổ tay Từ vựng Kansai – Osaka & Đồng bộ SRS'}
                            </h3>
                            <button type="button" onClick={() => setOpenPanel(null)} className="p-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        {openPanel === 'bag' && (
                            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 space-y-2.5">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">🎴 Giấy tờ sống tại Nhật đã nhận</h4>
                                <div className="flex flex-wrap gap-2">
                                    {DOCUMENT_CARDS.map((docItem) => (
                                        gameState.documents?.includes(docItem.id) ? (
                                            <button
                                                key={docItem.id}
                                                type="button"
                                                onClick={() => onOpenDocumentModal(docItem.id)}
                                                className={`px-3.5 py-2 rounded-xl border text-xs font-black cursor-pointer ${docItem.cls}`}
                                            >
                                                {docItem.emoji} {docItem.label}
                                            </button>
                                        ) : (
                                            <span key={docItem.id} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                                                🔒 {docItem.lock}
                                            </span>
                                        )
                                    ))}
                                </div>
                            </div>
                        )}
                        <JapanPocketVocabDrawer
                            key={openPanel}
                            activeSubTab={openPanel === 'bag' ? 'shop' : 'vocab'}
                            gameState={gameState}
                            existingFrontSet={existingFrontSet}
                            onSaveSingleVocab={onSaveSingleVocab}
                            onSaveChapterToSrs={onSaveChapterToSrs}
                            onBuyShopItem={onBuyShopItem}
                        />
                    </div>
                </div>
            )}

            {openPanel === 'graphics' && (
                <JapanGraphicsSettingsModal
                    graphicsSettings={graphicsSettings}
                    onChangeGraphics={onChangeGraphics}
                    onClose={() => setOpenPanel(null)}
                />
            )}

            {openPanel === 'online' && (
                <JapanOnlineSocialModal
                    activeZoneId={activeZone.id}
                    zoneName={activeZone.name}
                    onlineStatus={onlineStatus}
                    allOnlinePlayers={allOnlinePlayers}
                    sameZonePlayers={sameZonePlayers}
                    messages={onlineMessages}
                    localName={gameState.character?.name || profile?.displayName || 'Bạn'}
                    soundEnabled={soundEnabled}
                    micEnabled={micEnabled}
                    isMicSpeaking={isMicSpeaking}
                    voicePeersCount={voicePeersCount}
                    lineFriends={gameState.lineFriends || []}
                    onToggleMic={onToggleMic}
                    onSendEmote={onSendOnlineEmote}
                    onSendChat={onSendOnlineChat}
                    onGreetPlayer={onGreetRemotePlayer}
                    onChallengeDuel={onChallengeDuel}
                    onTeleportToZone={(zId) => onSwitchZone(zId)}
                    onAddLineFriend={onAddLineFriend}
                    onOpenLineChat={(uid) => onOpenLineWithThread(uid)}
                    onClose={() => setOpenPanel(null)}
                />
            )}

            {openPanel === 'line' && (
                <JapanLineAppModal
                    gameState={gameState}
                    localUid={localMpUid}
                    localName={gameState.character?.name || profile?.displayName || 'Bạn'}
                    allOnlinePlayers={allOnlinePlayers}
                    initialThreadId={lineInitialThread}
                    soundEnabled={soundEnabled}
                    onAddFriend={onAddLineFriend}
                    onChallengeDuel={onChallengeDuel}
                    onJumpToAction={(action) => {
                        if (!action?.targetZone) return;
                        if (action.targetZone !== activeZone.id) {
                            onSwitchZone(action.targetZone);
                            if (action.hotspotId) {
                                setTimeout(() => onAutoWalkHotspot(action.hotspotId), 340);
                            }
                        } else if (action.hotspotId) {
                            onAutoWalkHotspot(action.hotspotId);
                        }
                    }}
                    onTeleportToPlayer={(p) => {
                        if (p?.zoneId) onSwitchZone(p.zoneId);
                    }}
                    onClose={() => { setLineInitialThread(null); setOpenPanel(null); }}
                />
            )}
        </Suspense>

        {openPanel === 'story' && (
            <JapanStoryJournalModal
                storyProgress={storyProgress}
                gameState={gameState}
                onJumpToObjective={(obj) => {
                    if (screenMode === 'lobby') setScreenMode(gameState.character ? 'world' : 'creator');
                    onJumpToStoryObjective(obj);
                }}
                onClaimChapter={(ch) => {
                    setOpenPanel(null);
                    setStoryCutscene({ chapter: ch, mode: 'complete' });
                }}
                onClose={() => setOpenPanel(null)}
            />
        )}

        <JapanStoryCutsceneModal
            chapter={storyCutscene?.chapter}
            mode={storyCutscene?.mode}
            soundEnabled={soundEnabled}
            onClaimAndContinue={onClaimStoryChapter}
            onClose={() => setStoryCutscene(null)}
        />

        <JapanDocumentModal
            itemType={documentModal}
            character={gameState.character}
            documents={gameState.documents || []}
            onClose={onCloseDocumentModal}
        />
    </>
);

export default JapanLifeSharedModals;
