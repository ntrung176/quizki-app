/**
 * Tadaima Kansai 3D — Authentic Daily Asahi Student Schedule (今日のスケジュール)
 * + Live Utility Bills & Osaka Garbage Due Reminders
 * + 3D Purchasable Osaka Apartment Room Upgrades Catalog (家具・インテリア)
 * Strictly zero purple/violet/indigo palette.
 */
import {
    getDayStory,
    getRoutinePhase,
    getDueReminders,
} from './japanLifeEconomyData.js';

export const APARTMENT_DECOR_CATALOG = [
    {
        id: 'sakura_tree',
        icon: '🌸',
        ja: 'ミニ桜の鉢植え',
        name: 'Cây Hoa Anh Đào Mini Phòng Trọ',
        price: 4500,
        fluencyBonus: 10,
        descVi: 'Đặt chậu hoa anh đào Nhật nở hồng ngay góc cửa sổ phòng trọ — hiển thị 3D thật!',
    },
    {
        id: 'tea_set',
        icon: '🍵',
        ja: '京都抹茶セット・座布団',
        name: 'Bộ Trà Đạo Kyoto & Đệm Tatami',
        price: 6800,
        fluencyBonus: 14,
        descVi: 'Nâng cấp bàn trà gỗ với bộ ấm chén gốm Kyoto & đệm ngồi siêu ấm cúng trong 3D!',
    },
    {
        id: 'guitar',
        icon: '🎸',
        ja: 'アコースティックギター',
        name: 'Đàn Guitar Acoustic Thư Giãn',
        price: 12000,
        fluencyBonus: 18,
        descVi: 'Đặt cây đàn guitar gỗ cạnh tủ quần áo phòng trọ để thư giãn sau giờ học tiếng Nhật!',
    },
    {
        id: 'smart_tv',
        icon: '📺',
        ja: '4Kスマートテレビ',
        name: 'Smart TV 4K Xem Thời Sự NHK',
        price: 18000,
        fluencyBonus: 25,
        descVi: 'Gắn chiếc TV 4K hiện đại lên tường phòng trọ giúp luyện nghe thời sự Nhật mỗi tối!',
    },
    {
        id: 'study_pc',
        icon: '💻',
        ja: 'JLPT勉強用デュアルPC',
        name: 'Bộ PC Màn Hình Kép Học JLPT',
        price: 32000,
        fluencyBonus: 40,
        descVi: 'Nâng cấp bàn học phòng trọ thành góc PC 2 màn hình siêu xịn để cày SRS & N2/N1!',
    },
];

/**
 * Generates the authentic, logical chronological daily routine for an Asahi Newspaper Scholarship Student:
 *  - Day 1 (Nhập cảnh): Sân bay Kansai KIX -> Về phòng trọ Tennoji ổn định -> Ngủ sớm chuẩn bị ca sáng 02:15 Ngày 2!
 *  - Day 2+ (Nhịp sống chuẩn Du học sinh Báo):
 *      02:15 Chấm công & chuẩn bị báo -> 03:00 Phát 12 điểm -> 05:30 Về tiệm chấm công tan ca sáng
 *      -> 06:00 Về nhà ngủ bù 2 tiếng (→ 08:00) -> 09:00 Đi học Trường Nhật Ngữ (→ 12:30)
 *      -> 12:30 Về ăn cơm trưa (→ 13:50) -> 14:00 Ca Báo Chiều 夕刊 (→ 16:00)
 *      -> 16:00+ Tự do hoạt động (Starbucks, Konbini, Hóa đơn, Đổ rác, Phố, Đền...) & Ngủ tối qua ngày mới!
 */
export const buildDailyPacedPlan = (gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const shift = gameState?.dailyShift || {};
    const completed = gameState?.completedHotspots || {};
    const dayStory = getDayStory(day, Boolean(shift.isRainy));
    const phase = getRoutinePhase(gameState);
    const reminders = getDueReminders(gameState);

    let themeTitle = '';
    let themeTip = '';
    let tasks = [];

    if (day === 1 && !shift.clockedInAt) {
        themeTitle = 'Ngày 1 • Nhập cảnh Kansai (KIX) & Nhận phòng trọ';
        themeTip = 'Ngày đầu tiên làm thủ tục nhập cảnh, về phòng trọ nghỉ ngơi rồi đi ngủ để 02:15 Ngày 2 bắt đầu ca báo sáng chuẩn lịch!';
        tasks = [
            {
                id: 'd1_airport',
                time: '09:00',
                icon: '✈️',
                label: 'Làm thủ tục nhập cảnh Quầy A4 Sân bay Kansai (KIX)',
                done: Boolean(completed.airport_counter_a4),
                zoneId: 'airport',
                hotspotId: 'airport_counter_a4',
            },
            {
                id: 'd1_apt_ac',
                time: '12:00',
                icon: '🏠',
                label: 'Về Phòng trọ 1K Tennoji bật điều hòa & ổn định chỗ ở',
                done: Boolean(completed.apt_remote),
                zoneId: 'apartment',
                hotspotId: 'apt_remote',
            },
            {
                id: 'd1_sleep_ready',
                time: '21:30',
                icon: '🌙',
                label: 'Đi ngủ sớm (Giường phòng trọ) → Sang Ngày 2 vào ca 02:15',
                done: false,
                zoneId: 'apartment',
                hotspotId: 'apt_bed_sleep',
            },
        ];
    } else {
        themeTitle = `Ngày ${day} (${dayStory.weekdayVi}) • Lịch Du Học Sinh Báo ASAHI`;
        themeTip = 'Trình tự chuẩn: 02:15 Ca sáng → 05:30 Về tiệm chấm công → 06:00 Ngủ 2h → 09:00 Đi học → 12:30 Ăn cơm → 14:00–16:00 Ca chiều → Sau 16:00 Tự do!';

        const morningPrepDone = Boolean(shift.clockedInAt && shift.busuPrepared && shift.preppedPapers && shift.loadedOntoCub);
        const morningPrepHotspot = !shift.clockedInAt
            ? 'asahi_timecard'
            : !shift.busuPrepared
                ? 'asahi_busu_table'
                : !shift.preppedPapers
                    ? 'asahi_orikomi_table'
                    : 'asahi_cub_bike';

        tasks = [
            {
                id: `d${day}_morning_prep`,
                time: '02:15',
                icon: '📰',
                label: shift.isRainy
                    ? 'Chấm công 02:15, chuẩn bị 7 đầu báo, lồng báo + bọc mưa & lên xe'
                    : 'Chấm công 02:15, chuẩn bị 7 đầu báo, lồng tờ rơi & chất lên xe',
                done: morningPrepDone,
                zoneId: 'asahi_shop',
                hotspotId: morningPrepHotspot,
            },
            {
                id: `d${day}_morning_deliver_clockout`,
                time: '03:00',
                icon: '🛵',
                label: shift.deliveredAll
                    ? 'Quay về Tiệm Báo ASAHI chấm công tan ca sáng (退勤 05:30)'
                    : 'Phát xong 12 điểm 順路帳 → Về tiệm chấm công tan ca sáng',
                done: Boolean(shift.clockedOutAt),
                zoneId: shift.deliveredAll ? 'asahi_shop' : 'asahi_route',
                hotspotId: shift.deliveredAll ? 'asahi_timecard' : null,
            },
            {
                id: `d${day}_nap_2h`,
                time: '06:00',
                icon: '😴',
                label: 'Về Phòng trọ ngủ bù 2 tiếng (06:00 → 08:00)',
                done: Boolean(shift.nappedMorning),
                zoneId: 'apartment',
                hotspotId: 'apt_bed_sleep',
            },
            {
                id: `d${day}_school`,
                time: '09:00',
                icon: '🏫',
                label: 'Đến Trường Nhật Ngữ Hikari học buổi sáng (09:00 → 12:30)',
                done: Boolean(shift.attendedSchool),
                zoneId: 'school',
                hotspotId: 'school_srs_corner',
            },
            {
                id: `d${day}_lunch`,
                time: '12:30',
                icon: '🍳',
                label: 'Về Phòng trọ nấu ăn / ăn cơm trưa nạp sức (12:30 → 13:50)',
                done: Boolean(shift.ateLunchToday || shift.cookedToday),
                zoneId: 'apartment',
                hotspotId: 'apt_kitchen_cook',
            },
            {
                id: `d${day}_yukan`,
                time: '14:00',
                icon: '🌇',
                label: 'Làm Báo Ca Chiều 夕刊 & chấm tan ca (14:00 → 16:00)',
                done: Boolean(shift.yukanClockedOutAt),
                zoneId: 'asahi_shop',
                hotspotId: 'asahi_timecard',
            },
        ];
    }

    const doneCount = tasks.filter((t) => t.done).length;
    const allDone = doneCount >= tasks.length;
    const claimed = Boolean(gameState?.claimedDailyPlanDays?.[day]);

    return {
        day,
        phase,
        clockStr: phase.clockStr,
        freeTimeUnlocked: phase.freeTimeUnlocked,
        themeTitle,
        themeTip,
        tasks,
        reminders,
        doneCount,
        totalCount: tasks.length,
        allDone,
        claimed,
        rewardStars: 4,
        rewardXp: 40,
    };
};
