/**
 * Tadaima Kansai 3D — Gentle Day-by-Day Paced Missions (Chia nhỏ 3 việc nhẹ nhàng/ngày!)
 * + 3D Purchasable Osaka Apartment Room Upgrades Catalog (家具・インテリア)
 * Designed so players enjoy relaxed, stress-free Japanese study & Osaka life without overwhelm.
 * Strictly zero purple/violet/indigo palette.
 */
import { getDayStory, getTodayGarbageRule, isBillPaidForCycle, UTILITY_BILLS_CATALOG } from './japanLifeEconomyData.js';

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
 * Generates a calm, bite-sized 3-task Daily Plan (今日の予定) tailored to the current in-game day!
 * Prevents player burnout by pacing arrival, newspaper work, school SRS, chores, and leisure across separate days.
 */
export const buildDailyPacedPlan = (gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const shift = gameState?.dailyShift || {};
    const completed = gameState?.completedHotspots || {};
    const paidMap = gameState?.utilityBillsPaid || {};
    const srsToday = Number(gameState?.srsShiftStats?.todayReviewed || 0);
    const dayStory = getDayStory(day, Boolean(shift.isRainy));
    const trashRule = getTodayGarbageRule(day);
    const unpaidBill = UTILITY_BILLS_CATALOG.find((b) => !isBillPaidForCycle(paidMap, b.id, day));

    let themeTitle = '';
    let themeTip = '';
    let tasks = [];

    if (day === 1) {
        themeTitle = 'Ngày 1 • Hạ cánh Kansai & Ổn định phòng trọ';
        themeTip = 'Ngày đầu tiên cứ nhẹ nhàng làm thủ tục nhập cảnh & nghỉ ngơi, chưa cần vội đi phát báo!';
        tasks = [
            {
                id: 'd1_airport',
                icon: '✈️',
                label: 'Làm thủ tục Quầy A4 Sân bay Kansai (KIX)',
                done: Boolean(completed.airport_counter_a4),
                zoneId: 'airport',
                hotspotId: 'airport_counter_a4',
            },
            {
                id: 'd1_apt_ac',
                icon: '🏠',
                label: 'Về Phòng trọ Osaka bật điều hòa nghỉ ngơi',
                done: Boolean(completed.apt_remote),
                zoneId: 'apartment',
                hotspotId: 'apt_remote',
            },
            {
                id: 'd1_srs_light',
                icon: '🏫',
                label: 'Ôn nhẹ ít nhất 3 thẻ SRS (tại Phòng hoặc Trường)',
                done: srsToday >= 3 || Boolean(shift.attendedSchool),
                zoneId: 'school',
                hotspotId: 'school_srs_corner',
            },
        ];
    } else if (day === 2) {
        themeTitle = 'Ngày 2 • Làm quen Tiệm Báo ASAHI & Starbucks';
        themeTip = 'Hôm nay thử sức ca phát báo đầu tiên và tự thưởng 1 ly Matcha Starbucks nhé!';
        tasks = [
            {
                id: 'd2_clock_in',
                icon: '🕒',
                label: 'Chấm công & chuẩn bị báo tại Tiệm Báo ASAHI',
                done: Boolean(shift.preppedPapers || shift.clockedInAt),
                zoneId: 'asahi_shop',
                hotspotId: shift.clockedInAt ? (shift.busuPrepared ? 'asahi_orikomi_table' : 'asahi_busu_table') : 'asahi_timecard',
            },
            {
                id: 'd2_deliver_or_saito',
                icon: '🛵',
                label: 'Gặp Sở trưởng Saito hoặc hoàn thành tuyến phát báo',
                done: Boolean(shift.deliveredAll || completed.asahi_manager_saito),
                zoneId: 'asahi_shop',
                hotspotId: 'asahi_manager_saito',
            },
            {
                id: 'd2_starbucks',
                icon: '☕',
                label: 'Ghé Starbucks Namba uống nước & ngồi ghế thư giãn',
                done: Boolean(completed.cafe_haruka_shift),
                zoneId: 'cafe',
                hotspotId: 'cafe_haruka_shift',
            },
        ];
    } else if (day === 3) {
        themeTitle = 'Ngày 3 • Đi học Trường Nhật Ngữ & Việc nhà Osaka';
        themeTip = 'Ngày thứ 3 tập trung lên lớp ôn SRS Kanji/Ngữ pháp/Từ vựng và đổ rác đúng thứ!';
        tasks = [
            {
                id: 'd3_school',
                icon: '🏫',
                label: 'Dự 1 tiết tại Trường Nhật Ngữ (Học bài hoặc Ôn SRS)',
                done: Boolean(shift.attendedSchool),
                zoneId: 'school',
                hotspotId: 'school_srs_corner',
            },
            {
                id: 'd3_trash',
                icon: '♻️',
                label: `Mang ${trashRule.bag.icon} ${trashRule.bag.label.split('(')[0].trim()} ra Khu Tập Kết Rác`,
                done: Boolean(shift.trashDoneToday),
                zoneId: 'trash_yard',
                hotspotId: 'yard_trash_station',
            },
            {
                id: 'd3_cook',
                icon: '🍳',
                label: 'Tự nấu 1 bữa cơm tiết kiệm (自炊) tại Phòng trọ',
                done: Boolean(shift.cookedToday),
                zoneId: 'apartment',
                hotspotId: 'apt_kitchen_cook',
            },
        ];
    } else {
        // Day 4+: Calm rotating 3-task daily rhythm matched to Osaka weekday (月〜日)
        const wdIdx = (day - 1) % 7;
        themeTitle = `Ngày ${day} (${dayStory.weekdayVi}) • Nhịp sống Osaka nhẹ nhàng`;
        themeTip = 'Mỗi ngày chỉ cần hoàn thành 3 việc nhỏ là đủ giữ mạch học tiếng Nhật hiệu quả!';

        // Task 1: Always 1 calm Japanese Study / SRS Period at Language School
        const studyTask = {
            id: `d${day}_study`,
            icon: '🏫',
            label: wdIdx % 2 === 0
                ? 'Dự tiết Ôn tập SRS tại Trường Nhật Ngữ (Kanji/Từ/Ngữ pháp)'
                : `Học 1 tiết bài mới Ngày ${day} tại Trường Nhật Ngữ Hikari`,
            done: Boolean(shift.attendedSchool || srsToday >= 5),
            zoneId: 'school',
            hotspotId: wdIdx % 2 === 0 ? 'school_srs_corner' : 'school_kanji_board',
        };

        // Task 2: Rotate between Asahi Work (Mon/Tue/Thu/Fri) OR Garbage/Utility Chores (Wed/Sat/Sun)
        const workOrChoreTask = (wdIdx === 2 || wdIdx === 5) && unpaidBill
            ? {
                id: `d${day}_bill`,
                icon: '💳',
                label: `Đóng 1 hóa đơn (${unpaidBill.label}) tại Konbini 24h`,
                done: Boolean(isBillPaidForCycle(paidMap, unpaidBill.id, day)),
                zoneId: 'konbini',
                hotspotId: 'kb_utility_bills',
            }
            : (wdIdx === 0 || wdIdx === 3 || wdIdx === 6)
                ? {
                    id: `d${day}_trash`,
                    icon: '♻️',
                    label: `Đổ đúng ${trashRule.bag.icon} rác ${dayStory.weekdayVi} tại Sân Chung Cư`,
                    done: Boolean(shift.trashDoneToday),
                    zoneId: 'trash_yard',
                    hotspotId: 'yard_trash_station',
                }
                : {
                    id: `d${day}_asahi`,
                    icon: '📰',
                    label: 'Chấm công làm ca Báo Sáng (hoặc Ca Chiều 夕刊)',
                    done: Boolean(shift.clockedOutAt || shift.yukanClockedOutAt || shift.preppedPapers),
                    zoneId: 'asahi_shop',
                    hotspotId: 'asahi_timecard',
                };

        // Task 3: Relaxing / Daily Life Enjoyment rotated gently!
        const leisureOptions = [
            { id: `d${day}_cook`, icon: '🍳', label: 'Tự nấu 1 bữa ngon (自炊) hồi thể lực', done: Boolean(shift.cookedToday), zoneId: 'apartment', hotspotId: 'apt_kitchen_cook' },
            { id: `d${day}_cafe`, icon: '☕', label: 'Ghé Starbucks Namba ngồi ghế nghỉ chân', done: Boolean(completed.cafe_kansai_chat || completed.cafe_haruka_shift), zoneId: 'cafe', hotspotId: 'cafe_seat_window' },
            { id: `d${day}_street`, icon: '🏮', label: 'Dạo Phố đêm Dōtonbori ăn Takoyaki / Ramen', done: Boolean(completed.str_takoyaki_dotonbori || completed.str_ramen_stall), zoneId: 'street', hotspotId: 'str_takoyaki_dotonbori' },
            { id: `d${day}_matsuri`, icon: '⛩️', label: 'Ghé Đền Osaka Tenmangu cầu đỗ JLPT', done: Boolean(completed.matsuri_shrine_omikuji), zoneId: 'matsuri', hotspotId: 'matsuri_shrine_omikuji' },
            { id: `d${day}_decor`, icon: '🛋️', label: 'Xem hoặc mua 1 món trang trí Phòng trọ 3D', done: (gameState.ownedDecor || []).length > 0 || Boolean(shift.cookedToday), zoneId: 'apartment', hotspotId: 'apt_room_shop' },
        ];
        const leisureTask = leisureOptions[wdIdx % leisureOptions.length];

        tasks = [studyTask, workOrChoreTask, leisureTask];
    }

    const doneCount = tasks.filter((t) => t.done).length;
    const allDone = doneCount >= tasks.length;
    const claimed = Boolean(gameState?.claimedDailyPlanDays?.[day]);

    return {
        day,
        themeTitle,
        themeTip,
        tasks,
        doneCount,
        totalCount: tasks.length,
        allDone,
        claimed,
        rewardStars: 3,
        rewardXp: 30,
    };
};
