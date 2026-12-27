/**
 * Tadaima Kansai 3D — Authentic Japanese LINE App Service
 * 1) Dynamic official Japanese LINE notifications (Tencho Saito, Hikari School, Rakuten Mobile,
 *    Kansai Electric/Water/Gas Utilities, Landlord Tanaka's Osaka Garbage Schedule)
 * 2) Real-time 1-on-1 LINE Friend DM via Firestore + BroadcastChannel + localStorage fallback
 */
import {
    collection,
    doc,
    addDoc,
    onSnapshot,
    query,
    orderBy,
    limit,
} from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import {
    getDayStory,
    UTILITY_BILLS_CATALOG,
    getTodayGarbageRule,
    isBillPaidForCycle,
} from '../data/japanLifeEconomyData';

const LINE_DM_CHANNEL = 'quizki_japan_life_line_dm_v1';

export const buildLinePairId = (uidA, uidB) =>
    [String(uidA || 'guestA'), String(uidB || 'guestB')].sort().join('__');

const getLocalDmKey = (pairId) => `quizki_jl_line_dm_${pairId}`;

const loadLocalDmMessages = (pairId) => {
    try {
        const raw = localStorage.getItem(getLocalDmKey(pairId));
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch {
        return [];
    }
};

const saveLocalDmMessages = (pairId, msgs) => {
    try {
        localStorage.setItem(getLocalDmKey(pairId), JSON.stringify((msgs || []).slice(-60)));
    } catch { /* ignore quota */ }
};

export const LINE_QUICK_STICKERS = [
    { id: 'otsukare', emoji: '🙌', text: 'お疲れ様です！', vi: 'Bạn vất vả rồi!' },
    { id: 'ohayo', emoji: '🌅', text: 'おはようございます！', vi: 'Chào buổi sáng!' },
    { id: 'starbucks', emoji: '☕', text: 'スタバ難波にいるよ！一緒に勉強しよう！', vi: 'Mình đang ở Starbucks Namba nè! Học chung nha!' },
    { id: 'asahi', emoji: '🛵', text: '朝刊配達終わったよ！', vi: 'Mình phát xong báo sáng rồi nè!' },
    { id: 'school', emoji: '🏫', text: 'これから日本語学校へ行くね！', vi: 'Bây giờ mình tới Trường Nhật Ngữ đây!' },
    { id: 'arigato', emoji: '😊', text: 'ありがとう！おおきに！', vi: 'Cảm ơn nhiều nhé! (Kansai)' },
];

/**
 * Generates dynamic, live Japanese official/NPC LINE threads based on player's current day & progress
 */
export const buildNpcLineThreads = (gameState = {}) => {
    const day = gameState.day || 1;
    const isRainy = Boolean(gameState.dailyShift?.isRainy);
    const dayStory = getDayStory(day, isRainy);
    const shift = gameState.dailyShift || {};
    const paidMap = gameState.utilityBillsPaid || {};
    const trashRule = getTodayGarbageRule(day);
    const playerName = gameState.character?.name || 'Bạn';

    const unpaidCoreUtilities = UTILITY_BILLS_CATALOG.filter((b) => b.id !== 'mobile' && !isBillPaidForCycle(paidMap, b.id, day));
    const mobilePaid = isBillPaidForCycle(paidMap, 'mobile', day);

    const tenchoMsgs = [
        {
            id: `tc_1_${day}`,
            sender: 'npc',
            time: '01:55',
            ja: `${playerName}さん、おはよう！今日は${day}日目（${dayStory.weekdayJa}曜日）の朝刊配達だよ！`,
            reading: `おはよう！きょうは ${day}にちめ（${dayStory.weekdayJa}ようび）の ちょうかん はいたつ だよ！`,
            vi: `${playerName} ơi chào buổi sáng! Hôm nay là Ngày ${day} (${dayStory.weekdayVi}) ca phát báo sáng nhé!`,
        },
        {
            id: `tc_2_${day}`,
            sender: 'npc',
            time: '02:00',
            ja: shift.yukanClockedOutAt
                ? '朝夕刊お疲れ様！16:00以降の自由時間、大阪を楽しんで勉強も頑張ってな！'
                : shift.clockedOutAt
                    ? (!shift.nappedMorning
                        ? `朝刊お疲れ様！${shift.clockedOutAt}退勤確認したよ。部屋で2時間仮眠して、9時の学校と14:00の夕刊に備えてね！`
                        : '14:00〜16:00の夕刊シフト待ってるぞ！終わったら16時以降は自由時間だ！')
                    : shift.deliveredAll
                        ? '12軒完配お疲れ様！すぐ販売所に戻ってタイムカードで「退勤」を押してくれよ！'
                        : shift.preppedPapers
                            ? '7紙の部数準備＆折り込みバッチリだね！スーパーカブに積んで12軒の配達頼むぞ！'
                            : shift.busuPrepared
                                ? (isRainy
                                    ? '部数準備OK！今日は雨だから丁合機でチラシ折り込みのあとに必ずビニール包装してね！'
                                    : '部数準備OK！今日は晴れだから雨袋は不要！丁合機でチラシ折り込みだけ済ませよう！')
                                : shift.clockedInAt
                                    ? '出勤打刻確認したよ！まず作業台で部数表どおりに7紙の新聞を準備してくれ！'
                                    : '販売所に着いたら、まずタイムカードで「出勤」を押してから準備を始めてくれよ！',
            vi: shift.yukanClockedOutAt
                ? 'Tuyệt vời, xong cả ca sáng & ca chiều rồi! Từ 16:00 thoải mái tham gia hoạt động ở Osaka & ôn SRS nhé!'
                : shift.clockedOutAt
                    ? (!shift.nappedMorning
                        ? `Vất vả ca sáng rồi! Chú đã duyệt tan ca ${shift.clockedOutAt}. Về phòng ngủ bù 2 tiếng rồi đi học 09:00 & ca chiều 14:00 nhé!`
                        : 'Chú chờ ca báo chiều (夕刊 14:00–16:00) nhé! Xong 16:00 là mở giờ tự do rồi!')
                    : shift.deliveredAll
                        ? 'Giao xong 12/12 rồi! Quay về Tiệm Báo bấm thẻ Chấm công tan ca (退勤) nhận lương sáng ngay nhé!'
                        : shift.preppedPapers
                            ? 'Chuẩn bị xong báo rồi! Bê báo ra chất lên Honda Super Cub đi giao 12 hộ nha!'
                            : shift.busuPrepared
                                ? (isRainy
                                    ? 'Đủ 7 đầu báo rồi! Hôm nay trời MƯA 🌧️ nên lồng tờ rơi xong nhớ bọc nilong mưa nhé!'
                                    : 'Đủ 7 đầu báo rồi! Hôm nay trời TẠNH RÁO ☀️ nên chỉ cần chạy máy lồng tờ rơi, không cần bọc nilong!')
                                : shift.clockedInAt
                                    ? 'Đã nhận chấm công vào ca! Hãy qua Bàn Bộ Số chia đủ 7 đầu báo trước nhé!'
                                    : 'Tới tiệm báo nhớ bấm thẻ Chấm Công (出勤) trước rồi mới chuẩn bị báo nhé!',
        },
    ];

    const schoolMsgs = [
        {
            id: `sc_1_${day}`,
            sender: 'npc',
            time: '08:15',
            ja: `【ヒカリ日本語学校】本日は${day}日目の授業（9:00開始）です。漢字・教科書語彙・文法を毎日コツコツ学びましょう！`,
            vi: `[Trường Nhật Ngữ Hikari] Hôm nay là buổi học Ngày ${day} (bắt đầu 09:00). Hãy luyện đều Kanji, Từ vựng Sách & Ngữ pháp nhé!`,
        },
        {
            id: `sc_2_${day}`,
            sender: 'npc',
            time: '08:20',
            ja: shift.attendedSchool
                ? `本日の出席を確認しました！復習としてSRSカードも進めるとN3・N2合格に近づきますよ！`
                : `朝刊配達のあとに少し休んだら、遅刻しないように登校してくださいね！（出席率90%以上が目標です）`,
            vi: shift.attendedSchool
                ? 'Trường đã ghi nhận điểm danh hôm nay! Tranh thủ ôn thêm thẻ SRS sẽ nhanh đỗ JLPT N3/N2 lắm đấy!'
                : 'Phát báo sáng xong nghỉ chút rồi tới lớp đúng giờ nhé! (Mục tiêu tỷ lệ chuyên cần >= 90%)',
        },
    ];

    const carrierMsgs = [
        {
            id: `cm_1_${day}`,
            sender: 'npc',
            time: '09:30',
            ja: mobilePaid
                ? '【楽天モバイル】今月の携帯料金（2,980円）のお支払いを確認いたしました。データ無制限で快適にご利用いただけます！'
                : '【楽天モバイル】今月のSIM 5Gご利用料金（2,980円）の払込票を発行しました。コンビニ難波24Hにてお支払いください。',
            vi: mobilePaid
                ? '[Rakuten Mobile] Đã xác nhận thanh toán cước SIM 5G tháng này (¥2,980). Chúc bạn dùng mạng không giới hạn mượt mà!'
                : '[Rakuten Mobile] Hóa đơn cước SIM 5G tháng này là ¥2,980. Vui lòng mang mã vạch ra Konbini 24h Namba thanh toán nhé.',
        },
    ];

    const utilityMsgs = [
        {
            id: `ut_1_${day}`,
            sender: 'npc',
            time: '10:00',
            ja: unpaidCoreUtilities.length === 0
                ? '【公共料金お知らせ】今月の電気代・水道代・ガス代はすべてお支払い済みです。ありがとうございます！'
                : `【公共料金・払込票】未払いの料金が${unpaidCoreUtilities.length}件あります（${unpaidCoreUtilities.map((b) => `${b.label} ¥${b.amountYen.toLocaleString()}`).join(' / ')}）。お早めにコンビニレジでお支払いください。`,
            vi: unpaidCoreUtilities.length === 0
                ? '[Điện • Nước • Gas Osaka] Bạn đã thanh toán đầy đủ toàn bộ tiền Điện, Nước, Gas tháng này! Rất đúng hạn!'
                : `[Hóa đơn Điện・Nước・Gas] Còn ${unpaidCoreUtilities.length} hóa đơn chưa đóng (${unpaidCoreUtilities.map((b) => `${b.label} ¥${b.amountYen.toLocaleString()}`).join(', ')}). Hãy ra Konbini 24h Namba thanh toán kẻo bị cắt điện nước nhé!`,
        },
    ];

    const landlordMsgs = [
        {
            id: `ll_1_${day}`,
            sender: 'npc',
            time: '06:30',
            ja: `おはようございます！大家の田中です。今日（${dayStory.weekdayJa}曜日）は「${trashRule.bag.ja}」のゴミ出しの日ですよ！`,
            vi: `Chào buổi sáng! Cô chủ nhà Tanaka đây. Hôm nay (${dayStory.weekdayVi}) là ngày đổ "${trashRule.bag.label}" ở Osaka nhé!`,
        },
        {
            id: `ll_2_${day}`,
            sender: 'npc',
            time: '06:32',
            ja: shift.trashDoneToday
                ? 'ゴミ集積所にきちんと防鳥ネットを掛けて出してくれてありがとう！助かるわ〜！'
                : '朝8時30分までに、外の「ゴミ集積所」の緑のネットの下に出しておいてね！',
            vi: shift.trashDoneToday
                ? 'Cảm ơn cháu đã mang rác ra Khu tập kết & phủ lưới xanh chống quạ thật gọn gàng nhé!'
                : 'Nhớ mang túi rác ra Khu tập kết (ゴミ集積所) phủ lưới xanh trước 08:30 sáng kẻo chim quạ bới tung nhé!',
        },
    ];

    return [
        {
            id: 'npc_tencho',
            isNpc: true,
            avatar: '📰',
            badgeColor: 'bg-sky-600',
            name: '店長・斎藤 (Tiệm Báo ASAHI)',
            roleLabel: 'Sở trưởng ASA Osaka',
            unread: !shift.clockedOutAt ? 1 : 0,
            lastTime: '02:00',
            messages: tenchoMsgs,
            action: { label: '📰 Tới Tiệm Báo ASAHI', targetZone: 'asahi_shop', hotspotId: 'asahi_timecard' },
        },
        {
            id: 'npc_utility',
            isNpc: true,
            avatar: '⚡',
            badgeColor: 'bg-amber-500',
            name: '関西電力・水道・ガス (Hóa đơn)',
            roleLabel: 'Điện • Nước • Gas Osaka',
            unread: unpaidCoreUtilities.length,
            lastTime: '10:00',
            messages: utilityMsgs,
            action: { label: '💳 Ra Konbini đóng Điện/Nước/Gas', targetZone: 'konbini', hotspotId: 'kb_utility_bills' },
        },
        {
            id: 'npc_landlord',
            isNpc: true,
            avatar: '🏠',
            badgeColor: 'bg-emerald-600',
            name: '大家・田中さん (Cô chủ nhà)',
            roleLabel: `Lịch đổ rác Osaka (${dayStory.weekdayJa})`,
            unread: shift.trashDoneToday ? 0 : 1,
            lastTime: '06:32',
            messages: landlordMsgs,
            action: { label: '♻️ Ra Sân Chung Cư & Khu Tập Kết Đổ Rác', targetZone: 'trash_yard', hotspotId: 'yard_trash_station' },
        },
        {
            id: 'npc_school',
            isNpc: true,
            avatar: '🏫',
            badgeColor: 'bg-teal-600',
            name: 'ヒカリ日本語学校 (Trường Nhật ngữ)',
            roleLabel: 'Thông báo lớp học N5–N1',
            unread: shift.attendedSchool ? 0 : 1,
            lastTime: '08:20',
            messages: schoolMsgs,
            action: { label: '🏫 Tới Trường Nhật Ngữ Hikari', targetZone: 'school', hotspotId: 'school_kanji_board' },
        },
        {
            id: 'npc_carrier',
            isNpc: true,
            avatar: '📱',
            badgeColor: 'bg-rose-500',
            name: '楽天モバイル (Nhà mạng 5G)',
            roleLabel: 'Cước SIM & Data Nhật',
            unread: mobilePaid ? 0 : 1,
            lastTime: '09:30',
            messages: carrierMsgs,
            action: { label: '💳 Đóng cước SIM tại Konbini', targetZone: 'konbini', hotspotId: 'kb_utility_bills' },
        },
    ];
};

export const getLinePendingBadgeCount = (gameState = {}) => {
    const threads = buildNpcLineThreads(gameState);
    return threads.reduce((acc, t) => acc + (t.unread || 0), 0);
};

/**
 * Subscribe to real-time 1-on-1 LINE DM with another QuizKi player
 */
export const subscribeLineDm = ({ localUid, peerUid, onMessages }) => {
    if (!localUid || !peerUid) {
        onMessages?.([]);
        return () => {};
    }
    const pairId = buildLinePairId(localUid, peerUid);
    const msgMap = new Map();

    // Seed from localStorage cache immediately
    loadLocalDmMessages(pairId).forEach((m) => {
        if (m?.id) msgMap.set(m.id, m);
    });

    const emit = () => {
        const list = Array.from(msgMap.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        saveLocalDmMessages(pairId, list);
        onMessages?.(list);
    };
    emit();

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
        try {
            channel = new BroadcastChannel(LINE_DM_CHANNEL);
            channel.onmessage = (ev) => {
                const msg = ev?.data;
                if (msg?.pairId === pairId && msg?.id) {
                    msgMap.set(msg.id, msg);
                    emit();
                }
            };
        } catch { channel = null; }
    }

    let unsubFs = null;
    if (db && appId && !String(localUid).startsWith('guest_') && !String(peerUid).startsWith('guest_')) {
        try {
            const colRef = collection(db, `artifacts/${appId}/japanLifeLineDms/${pairId}/messages`);
            const q = query(colRef, orderBy('createdAt', 'desc'), limit(40));
            unsubFs = onSnapshot(q, (snap) => {
                snap.forEach((d) => {
                    const data = d.data();
                    msgMap.set(d.id, { id: d.id, ...data });
                });
                emit();
            }, () => { /* fallback to BroadcastChannel + localStorage */ });
        } catch { /* ignore */ }
    }

    return () => {
        if (unsubFs) try { unsubFs(); } catch { /* ignore */ }
        if (channel) try { channel.close(); } catch { /* ignore */ }
    };
};

/**
 * Send a 1-on-1 LINE DM to a friend
 */
export const sendLineDm = async ({ localUid, localName, peerUid, text }) => {
    const clean = String(text || '').trim().slice(0, 220);
    if (!clean || !localUid || !peerUid) return null;
    const pairId = buildLinePairId(localUid, peerUid);
    const payload = {
        id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        pairId,
        fromUid: localUid,
        fromName: localName || 'Bạn',
        toUid: peerUid,
        text: clean,
        createdAt: Date.now(),
    };

    const cached = loadLocalDmMessages(pairId);
    saveLocalDmMessages(pairId, [...cached, payload]);

    if (typeof BroadcastChannel !== 'undefined') {
        try {
            const ch = new BroadcastChannel(LINE_DM_CHANNEL);
            ch.postMessage(payload);
            ch.close();
        } catch { /* ignore */ }
    }

    if (db && appId && !String(localUid).startsWith('guest_') && !String(peerUid).startsWith('guest_')) {
        try {
            const colRef = collection(db, `artifacts/${appId}/japanLifeLineDms/${pairId}/messages`);
            await addDoc(colRef, {
                fromUid: payload.fromUid,
                fromName: payload.fromName,
                toUid: payload.toUid,
                text: payload.text,
                createdAt: payload.createdAt,
            });
        } catch { /* local/broadcast still delivered */ }
    }

    return payload;
};
