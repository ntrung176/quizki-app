/**
 * Tadaima Kansai 3D — Realistic Japan Life Economy (10 Man Start, Daily Wage Payroll, Vending Drinks),
 * Day 1/2/3+ Asahi Newspaper Storylines, Post-Delivery "Cắn Giờ" Dilemmas & Strict Logical Task Prerequisites.
 * Strictly zero purple/violet/indigo palette.
 */

export const INITIAL_JAPAN_YEN = 100000; // 10万円 (10 man Yên mang theo trước khi nhập cảnh!)
export const BASE_HOURLY_WAGE_YEN = 1350; // Lương cơ bản ca báo Osaka ¥1,350/giờ
export const NIGHT_SHIFT_MULTIPLIER = 1.25; // Phụ cấp ca đêm 22:00–05:00 (+25% theo Luật Lao động Nhật!)

/**
 * Authentic Japanese Vending Machine Drinks (自動販売機 — HOT あったか〜い & COLD つめた〜い)
 */
export const VENDING_DRINKS = [
    {
        id: 'boss_hot_coffee',
        temp: 'hot',
        ja: 'ボス 無糖ブラック',
        reading: 'ぼす むとうぶらっく',
        name: 'Cà phê nóng Boss (Không đường)',
        price: 130,
        energyRestore: 3,
        icon: '☕',
        canColor: 'from-amber-700 to-stone-900',
        commentJa: 'アツアツ！午前3時の雨の配達に最高の一本だ！',
        commentVi: 'Nóng hổi! Lon cà phê cứu tỉnh cực đã lúc 3h sáng trời mưa Osaka!',
    },
    {
        id: 'corn_potage',
        temp: 'hot',
        ja: 'じっくりコトコト コーンポタージュ',
        reading: 'こーんぽたーじゅ',
        name: 'Súp bắp nóng (Corn Potage)',
        price: 150,
        energyRestore: 4,
        icon: '🌽',
        canColor: 'from-amber-400 to-amber-600',
        commentJa: 'とろとろで温かい！冬の日本の自販機といえばこれ！',
        commentVi: 'Sánh mịn ấm bụng! Đặc sản huyền thoại của máy bán nước Nhật mùa lạnh!',
    },
    {
        id: 'hot_yuzu_lemon',
        temp: 'hot',
        ja: 'ほっとゆずレモン',
        reading: 'ほっと ゆずれもん',
        name: 'Trà chanh Yuzu mật ong nóng',
        price: 140,
        energyRestore: 3,
        icon: '🍋',
        canColor: 'from-yellow-400 to-orange-500',
        commentJa: '喉に優しい！早朝の配達でも風邪予防にバッチリ！',
        commentVi: 'Êm cổ họng giữ ấm cực tốt, chống cảm lạnh sau ca sáng!',
    },
    {
        id: 'milk_tea_hot',
        temp: 'hot',
        ja: '午後の紅茶 ミルクティー',
        reading: 'ごごのこうちゃ みるくてぃー',
        name: 'Trà sữa Gogo no Kocha nóng',
        price: 150,
        energyRestore: 3,
        icon: '🧋',
        canColor: 'from-orange-300 to-amber-600',
        commentJa: '甘いミルクティーで疲れが吹き飛ぶね！',
        commentVi: 'Vị trà sữa ngọt dịu xua tan ngay cơn buồn ngủ!',
    },
    {
        id: 'oi_ocha_cold',
        temp: 'cold',
        ja: 'お〜いお茶 緑茶',
        reading: 'おーいおちゃ りょくちゃ',
        name: 'Trà xanh Oi Ocha lạnh',
        price: 140,
        energyRestore: 2,
        icon: '🍵',
        canColor: 'from-emerald-500 to-emerald-700',
        commentJa: 'すっきり爽やか！日本の定番お茶だね！',
        commentVi: 'Thanh mát cực sảng khoái — trà quốc dân của người Nhật!',
    },
    {
        id: 'pocari_sweat',
        temp: 'cold',
        ja: 'ポカリスエット',
        reading: 'ぽかりすえっと',
        name: 'Nước điện giải Pocari Sweat',
        price: 160,
        energyRestore: 4,
        icon: '💧',
        canColor: 'from-sky-400 to-sky-700',
        commentJa: '階段マンションの後に水分補給バッチリ！',
        commentVi: 'Bù điện giải cực đã sau khi leo 3 tầng cầu thang bộ Kōpo Sakura!',
    },
    {
        id: 'calpis_water',
        temp: 'cold',
        ja: 'カルピスウォーター',
        reading: 'かるぴすうぉーたー',
        name: 'Sữa chua uống Calpis lạnh',
        price: 140,
        energyRestore: 3,
        icon: '🥛',
        canColor: 'from-cyan-400 to-sky-600',
        commentJa: '甘酸っぱくて美味しい！学生に大人気！',
        commentVi: 'Chua ngọt mát lạnh — thức uống tuổi trẻ Nhật Bản!',
    },
    {
        id: 'dekavita_energy',
        temp: 'cold',
        ja: 'デカビタC ビタミン',
        reading: 'でかびたしー',
        name: 'Nước tăng lực Vitamin Dekavita C',
        price: 170,
        energyRestore: 5,
        icon: '⚡',
        canColor: 'from-amber-500 to-orange-600',
        commentJa: 'ビタミン全開！今日も学校と配達の両立ファイト！',
        commentVi: 'Nạp full Vitamin! Đủ sức vừa phát báo sáng vừa lên lớp tiếng Nhật!',
    },
];

export const VENDING_VOCAB = [
    { front: '自動販売機', hiragana: 'じどうはんばいき', sinoVietnamese: 'TỰ ĐỘNG PHÁN MẠI CƠ', back: 'Máy bán hàng tự động (gọi tắt: 自販機)', pos: 'N', level: 'N4', example: '駅の前に自動販売機がたくさんあります。', exampleMeaning: 'Trước nhà ga có rất nhiều máy bán hàng tự động.' },
    { front: 'お釣り', hiragana: 'おつり', back: 'Tiền thừa / Tiền thối lại', pos: 'N', level: 'N5', example: 'お釣りの取り忘れにご注意ください。', exampleMeaning: 'Vui lòng chú ý đừng quên lấy tiền thừa.' },
    { front: 'あったかい', hiragana: 'あったかい', back: 'Nóng ấm (nhãn màu ĐỎ trên máy bán nước Nhật)', pos: 'A-i', level: 'N5', example: '赤いボタンは「あったか〜い」飲み物です。', exampleMeaning: 'Nút màu đỏ là đồ uống nóng ấm.' },
    { front: 'つめた〜い', hiragana: 'つめたい', back: 'Mát lạnh (nhãn màu XANH DƯƠNG trên máy bán nước)', pos: 'A-i', level: 'N5', example: '夏はつめた〜いお茶を買います。', exampleMeaning: 'Mùa hè tôi mua trà mát lạnh.' },
];

/**
 * Unlimited Multi-Day Osaka Calendar & Rotating Newspaper Delivery Storyline (Ngày 1, 2, 3, ..., N vô hạn!)
 * Rotates Japanese weekdays (月・火・水・木・金・土・日) with unique weather, flyer density & bonuses every day!
 */
export const JAPAN_WEEKDAYS = [
    { ja: '月', vi: 'Thứ 2', weather: 'Sáng sớm quang mát 02:15', bonusYen: 250, bonusLabel: 'Phụ cấp ca đầu tuần', briefJa: '月曜の朝刊だ！タイムカードを押して、気持ちよく1週間をスタートしよう！', briefVi: 'Báo sáng Thứ 2 đầu tuần! Chấm công 出勤, chuẩn bị đủ 7 đầu báo và bắt đầu tuần mới thật mượt nhé!' },
    { ja: '火', vi: 'Thứ 3', weather: 'Mưa rào Osaka 02:15', bonusYen: 350, bonusLabel: 'Phụ cấp phát báo trời mưa', briefJa: '今日は大阪も雨だよ！折り込みを終わらせてから必ず雨袋に入れよう！', briefVi: 'Thứ 3 trời mưa Osaka! Nhớ lồng tờ rơi xong mới bọc nilong chống mưa cẩn thận nhé!' },
    { ja: '水', vi: 'Thứ 4', weather: 'Sương sớm lạnh 02:15', bonusYen: 400, bonusLabel: 'Phụ cấp tờ rơi siêu thị AEON giữa tuần', briefJa: '水曜はスーパーの特売チラシが山積みだ！順番を守って丁寧に折り込みしてね！', briefVi: 'Thứ 4 tờ rơi giảm giá siêu thị dày gấp đôi! Chú ý các hộ チラシ不要 trong sổ 順路帳 nha!' },
    { ja: '木', vi: 'Thứ 5', weather: 'Trời se lạnh 02:15', bonusYen: 350, bonusLabel: 'Phụ cấp tuyến Mansion cao tầng', briefJa: '木曜はマンションの配達が多い日！オートロックと外階段、静かに頼むよ！', briefVi: 'Thứ 5 tập trung giao chuẩn 2 tòa Mansion (nhập Auto-Lock 2408 & leo cầu thang bộ nhẹ chân)!' },
    { ja: '金', vi: 'Thứ 6', weather: 'Gió đêm Kansai 02:15', bonusYen: 450, bonusLabel: 'Phụ cấp báo thể thao cuối tuần', briefJa: '金曜日は日刊スポーツとスポニチが大人気！誤配ゼロで決めよう！', briefVi: 'Thứ 6 báo thể thao Nikkan Sports & Sponichi tăng mạnh — nhớ nhìn kỹ đầu báo đừng nhầm nhé!' },
    { ja: '土', vi: 'Thứ 7', weather: 'Cuối tuần rộn ràng 02:15', bonusYen: 550, bonusLabel: 'Phụ cấp tăng trang cuối tuần', briefJa: '土曜日はチラシ特大号！ちょっと大変だけど時給＋週末手当がつくぞ！', briefVi: 'Thứ 7 báo dày nhất tuần nhưng có phụ cấp cuối tuần hậu hĩnh! Giao xong nhớ ghé Starbucks nghỉ chân!' },
    { ja: '日', vi: 'Chủ nhật', weather: 'Bình minh Osaka 02:15', bonusYen: 700, bonusLabel: 'Thưởng Chuyên cần Chủ nhật (皆勤手当)', briefJa: '日曜の朝刊完配で皆勤手当が出るぞ！今日も安全運転で行ってらっしゃい！', briefVi: 'Chủ nhật thưởng Chuyên cần 皆勤手当 cực cao! Lái xe an toàn và tránh cắn giờ kẻo mất thưởng nhé!' },
];

export const rollRandomRainyDay = () => Math.random() < 0.45;

export const getDayStory = (dayNumber = 1, isRainy = null) => {
    const d = Math.max(1, Math.floor(Number(dayNumber) || 1));
    const wd = JAPAN_WEEKDAYS[(d - 1) % JAPAN_WEEKDAYS.length];
    const rainy = typeof isRainy === 'boolean' ? isRainy : false;
    const dynamicWeather = rainy
        ? '🌧️ Mưa rào Osaka 02:15 (Cần bọc nilong mưa!)'
        : '☀️ Sáng sớm tạnh ráo Osaka 02:15 (Không cần bọc nilong)';
    if (d === 1) {
        return {
            day: 1,
            isRainy: rainy,
            weekdayJa: wd.ja,
            weekdayVi: wd.vi,
            badge: `📅 NGÀY 1 (${wd.ja})`,
            title: `Ngày 1 (${wd.vi} • 1日目): Ca Phát Báo Đầu Tiên Tại Osaka`,
            weatherLabel: dynamicWeather,
            briefJa: rainy
                ? '初日の朝刊配達だ！しかも今日は雨だから、出勤打刻→部数準備→丁合機で折り込み＆雨袋包装をして出発しよう！'
                : '初日の朝刊配達だ！今日は晴れだから雨袋は不要！出勤打刻→部数準備→丁合機で折り込みをしてスーパーカブへ積もう！',
            briefVi: rainy
                ? 'Ngày đầu tiên làm báo ASAHI (Trời MƯA 🌧️)! Thứ tự: Chấm công 出勤 → Bàn Bộ Số 7 đầu báo → Máy Lồng Tờ Rơi & Bọc Nilong Mưa → Bê báo chất lên Super Cub ra khu phát!'
                : 'Ngày đầu tiên làm báo ASAHI (Trời TẠNH RÁO ☀️)! Thứ tự: Chấm công 出勤 → Bàn Bộ Số 7 đầu báo → Máy Lồng Tờ Rơi (không cần bọc nilong!) → Bê báo chất lên Super Cub ra khu phát!',
            baseBonusYen: rainy ? 450 : 300,
            bonusLabel: rainy ? 'Phụ cấp Ngày đầu + Trời mưa' : 'Phụ cấp Ngày đầu làm quen tuyến',
        };
    }
    return {
        day: d,
        isRainy: rainy,
        weekdayJa: wd.ja,
        weekdayVi: wd.vi,
        badge: `📅 NGÀY ${d} (${wd.ja})`,
        title: `Ngày ${d} (${wd.vi} • ${d}日目): Ca Báo Sáng Osaka`,
        weatherLabel: dynamicWeather,
        briefJa: rainy
            ? `${wd.ja}曜の朝刊は雨だよ！部数確認とチラシ折り込みのあとに必ずビニール袋に入れてね！`
            : `${wd.ja}曜の朝刊は晴れ！雨袋はいらないよ。部数確認→チラシ折り込みをサクッと終わらせて出発しよう！`,
        briefVi: rainy
            ? `${wd.vi} trời MƯA 🌧️! Nhớ chấm công → chia đủ 7 đầu báo → lồng tờ rơi & bọc nilong chống mưa rồi bê ra chất lên xe nhé!`
            : `${wd.vi} trời TẠNH RÁO ☀️! Không cần bọc nilong — chấm công → chia 7 đầu báo → lồng tờ rơi rồi bê báo ra xe xuất phát luôn!`,
        baseBonusYen: wd.bonusYen + (rainy ? 200 : 0),
        bonusLabel: rainy ? `${wd.bonusLabel} + Phụ cấp trời mưa` : wd.bonusLabel,
    };
};

/**
 * Post-Delivery End-of-Shift Interactive Dilemma ("Về liền hay cắn giờ chơi điện thoại?")
 * Directly shapes Clock-out Time, Daily Payroll, Manager Saito Trust, & Energy!
 */
export const POST_DELIVERY_CHOICES = [
    {
        id: 'return_immediately',
        icon: '🛵',
        title: 'Chạy thẳng về Tiệm Báo chấm công ra ca ngay (04:40)',
        jaTitle: 'すぐ販売所に戻って退勤打刻する',
        descVi: 'Trung thực, đúng giờ, giữ sức khỏe lên lớp tiếng Nhật buổi sáng & tăng mạnh uy tín với Sở trưởng Saito!',
        clockOutStr: '04:40',
        workedMinutes: 145, // 02:15 -> 04:40 (2h25m)
        extraCostYen: 0,
        bonusYen: 350,
        trustDelta: +15,
        fluencyDelta: +10,
        energyDelta: -1,
        riskCatchProb: 0,
        resultJa: 'おお、時間ピッタリで完配か！真面目で助かるよ！今日もありがとうな！',
        resultVi: 'Ồ, giao xong về đúng giờ luôn! Chăm chỉ và trung thực quá, cảm ơn cháu nhé! (+¥350 thưởng chuyên cần & +15 Uy tín)',
    },
    {
        id: 'help_cleanup',
        icon: '🧹',
        title: 'Về sớm phụ dọn dây buộc báo & xếp khay máy (04:55)',
        jaTitle: '戻って販売所の片付けを手伝う (+15分)',
        descVi: 'Ở lại tiệm phụ dọn dẹp 15 phút công khai — nhận thêm lương giờ chính đáng & được Sở trưởng cực kỳ quý!',
        clockOutStr: '04:55',
        workedMinutes: 160, // 02:15 -> 04:55 (2h40m)
        extraCostYen: 0,
        bonusYen: 450,
        trustDelta: +25,
        fluencyDelta: +12,
        energyDelta: -2,
        riskCatchProb: 0,
        resultJa: '片付けまで手伝ってくれたのか！さすがヒカリの奨学生だ！来月のシフトも頼むぞ！',
        resultVi: 'Cháu còn phụ dọn dẹp gọn gàng nữa à! Đúng chuẩn sinh viên Hikari! Cộng đủ lương làm thêm + thưởng +25 Uy tín!',
    },
    {
        id: 'coffee_chat_neighbor',
        icon: '☕',
        title: 'Ghé máy bán nước mua cà phê nóng trò chuyện cùng bác hàng xóm (04:55)',
        jaTitle: '自販機で缶コーヒーを買って近所の人と15分話す',
        descVi: 'Chi ¥130 mua lon cà phê ấm, luyện nói tiếng Kansai cực tự nhiên với người dân & hồi thể lực!',
        clockOutStr: '04:55',
        workedMinutes: 155,
        extraCostYen: 130,
        bonusYen: 150,
        trustDelta: +8,
        fluencyDelta: +22,
        energyDelta: +2,
        riskCatchProb: 0,
        resultJa: '近所のおじいちゃんから「丁寧な学生さんだね」って電話があったよ！いい仕事したな！',
        resultVi: 'Bác hàng xóm vừa gọi khen cháu lễ phép lắm đấy! Trừ ¥130 tiền cà phê, hồi +2 Thể lực & +22 điểm Giao tiếp!',
    },
    {
        id: 'milk_hours_phone',
        icon: '📱',
        title: 'Tấp vào công viên ngồi bấm điện thoại "cắn giờ" 25 phút rồi mới về (05:05)',
        jaTitle: '公園でスマホを見て25分サボってから帰る',
        descVi: 'Kéo dài giờ ra ca để câu thêm tiền lương theo giờ (+25 phút) — NHƯNG coi chừng bị Sở trưởng Saito phát hiện GPS xe!',
        clockOutStr: '05:05',
        workedMinutes: 170, // 02:15 -> 05:05 (2h50m)
        extraCostYen: 0,
        bonusYen: 0,
        trustDelta: -6, // even if uncaught, slight conscience/trust slip
        caughtTrustDelta: -22,
        caughtPenaltyYen: 900,
        fluencyDelta: +4,
        energyDelta: -1,
        riskCatchProb: 0.48,
        resultSafeJa: 'ふぅ…危なかった。所長にはバレずに5時5分で退勤できたけど、ちょっと気まずいな…',
        resultSafeVi: 'Phù... Trót lọt rồi! Bạn chấm công 05:05 và ăn thêm được tiền giờ nhưng lòng hơi áy náy vì làm không đúng tác phong Nhật...',
        resultCaughtJa: 'おい！4時30分には配達が終わってたのに、なぜ公園で25分もスマホを触っていたんだ！？日本では「サボり」は信用を失うぞ！',
        resultCaughtVi: '⚠️ BỊ SỞ TRƯỞNG SAITO PHÁT HIỆN! "4h30 giao xong rồi sao ngồi công viên bấm điện thoại 25 phút!? Ở Nhật cắn giờ (サボり) là mất uy tín lắm đấy!" — Bị cắt ¥900 phụ cấp & -22 Uy tín!',
    },
];

/**
 * Compute authentic Japanese daily wage receipt (日給明細) from clock-in/clock-out & post-shift choice
 */
export const calculateDailyPayroll = ({ choice, wasCaught, dayNumber = 1 }) => {
    const dayStory = getDayStory(dayNumber);
    const mins = choice?.workedMinutes || 145;
    const effectiveRate = Math.round(BASE_HOURLY_WAGE_YEN * NIGHT_SHIFT_MULTIPLIER); // ¥1,688/giờ ca đêm!
    const baseWageYen = Math.round((mins / 60) * effectiveRate / 10) * 10;
    const dayBonusYen = wasCaught ? 0 : (dayStory.baseBonusYen || 0);
    const choiceBonusYen = wasCaught ? 0 : (choice?.bonusYen || 0);
    const penaltyYen = wasCaught ? (choice?.caughtPenaltyYen || 900) : 0;
    const spendYen = choice?.extraCostYen || 0;
    const netSalaryYen = Math.max(1800, baseWageYen + dayBonusYen + choiceBonusYen - penaltyYen - spendYen);

    return {
        day: dayNumber,
        clockIn: '02:15',
        clockOut: choice?.clockOutStr || '04:40',
        workedMinutes: mins,
        hourlyRate: BASE_HOURLY_WAGE_YEN,
        nightHourlyRate: effectiveRate,
        baseWageYen,
        dayBonusYen,
        choiceBonusYen,
        penaltyYen,
        spendYen,
        netSalaryYen,
        wasCaught: Boolean(wasCaught),
        choiceId: choice?.id || 'return_immediately',
        choiceTitle: choice?.title || '',
        trustDelta: wasCaught ? (choice?.caughtTrustDelta ?? -22) : (choice?.trustDelta ?? 10),
        fluencyDelta: choice?.fluencyDelta ?? 10,
        energyDelta: choice?.energyDelta ?? 0,
    };
};

/**
 * Real-Life Experience Costs (Dùng tiền 10 man & lương đi làm để trải nghiệm Nhật Bản — KHÔNG thưởng tiền cho nhiệm vụ!)
 */
export const HOTSPOT_EXPERIENCE_COSTS = {
    airport_sim_wifi: { costYen: 3200, label: 'Phí hòa mạng SIM 5G tháng đầu' },
    airport_icoca_haruka: { costYen: 2200, label: 'Vé tàu tốc hành JR Haruka + cọc ICOCA' },
    cafe_haruka_shift: { costYen: 650, label: 'Ly Matcha Frappuccino cỡ Tall (Starbucks Namba)' },
    cafe_mobile_order: { costYen: 580, label: 'Đặt Mobile Order Starbucks' },
    kb_bento_shelf: { costYen: 490, label: 'Cơm hộp Bento giảm giá 30% Konbini' },
    kb_coffee_atm: { costYen: 120, label: 'Cà phê máy 7-Eleven' },
    kb_hot_snack: { costYen: 240, label: 'Gà rán Famichiki nóng hổi' },
    st_ticket_machine: { costYen: 2000, label: 'Nạp tiền thẻ tàu ICOCA' },
    st_coin_locker: { costYen: 400, label: 'Thuê tủ khóa Coin Locker Ga Osaka' },
    str_izakaya: { costYen: 1800, label: 'Bữa xiên nướng Yakitori quán Izakaya Dōtonbori' },
    str_ramen_stall: { costYen: 980, label: 'Tô Ramen Tonkotsu đêm khuya' },
    str_takoyaki_dotonbori: { costYen: 600, label: 'Hộp Takoyaki nóng hổi 8 viên' },
    clinic_doctor_aoi: { costYen: 1450, label: 'Phí khám bác sĩ (đã giảm 70% BHYT)' },
    clinic_pharmacy: { costYen: 780, label: 'Tiền thuốc kê đơn nhà thuốc Osaka' },
    matsuri_shrine_omikuji: { costYen: 200, label: 'Tiền rút quẻ Omikuji & công đức Đền Osaka Tenmangu' },
    matsuri_yukata_stall: { costYen: 300, label: 'Chơi vớt cá vàng 金魚すくい' },
};

/**
 * Strict Logical Prerequisite Gatekeeper for Sequenced Missions!
 * Returns { allowed: true } or { allowed: false, reason: string, guideHotspotId?: string }
 */
export const checkHotspotPrerequisite = (hotspot, gameState) => {
    if (!hotspot) return { allowed: true };
    const completed = gameState?.completedHotspots || {};
    const shift = gameState?.dailyShift || {};

    // 1. Airport logical sequence: Must clear Immigration Counter A4 before Customs!
    if (hotspot.id === 'airport_customs' && !completed.airport_counter_a4) {
        return {
            allowed: false,
            reason: '🔒 Thứ tự nhập cảnh: Hãy làm thủ tục Quầy nhập cảnh A4 (nhận 在留カード) trước khi qua Hải quan nhé!',
            guideHotspotId: 'airport_counter_a4',
        };
    }

    // 2. Asahi Shop logical physical sequence:
    //    Step 1: Punch-In (出勤) at Timecard
    //    Step 2: Bàn Bộ Số (部数表) — gather 7 newspaper brands
    //    Step 3: Máy Lồng Báo (丁合機) — fold flyers (+ rain wrap ONLY if rainy day!)
    //    Step 4: Xe Honda Super Cub — load papers onto bike & depart!
    if (hotspot.id === 'asahi_busu_table' && !shift.clockedInAt) {
        return {
            allowed: false,
            reason: '🔒 Bước 1: Hãy qua máy Chấm Công (タイムカード) bấm thẻ 出勤 (02:15) trước khi kiểm tờ Bộ Số nhé!',
            guideHotspotId: 'asahi_timecard',
        };
    }

    if (hotspot.id === 'asahi_orikomi_table') {
        if (!shift.clockedInAt) {
            return {
                allowed: false,
                reason: '🔒 Bước 1: Chưa chấm công vào ca! Hãy bấm thẻ 出勤 ở máy タイムカード trước nhé!',
                guideHotspotId: 'asahi_timecard',
            };
        }
        if (!shift.busuPrepared) {
            return {
                allowed: false,
                reason: '🔒 Bước 2: Hãy tới Bàn Chuẩn Bị Báo (部数表) đếm đủ 7 đầu báo rồi mới bê sang Máy Lồng Báo nhé!',
                guideHotspotId: 'asahi_busu_table',
            };
        }
    }

    if (hotspot.id === 'asahi_cub_bike') {
        if (!shift.clockedInAt) {
            return {
                allowed: false,
                reason: '🔒 Bước 1: Hãy bấm thẻ 出勤 ở máy タイムカード trước nhé!',
                guideHotspotId: 'asahi_timecard',
            };
        }
        if (!shift.busuPrepared) {
            return {
                allowed: false,
                reason: '🔒 Bước 2: Hãy tới Bàn Bộ Số (部数表) chuẩn bị đủ 7 đầu báo trước!',
                guideHotspotId: 'asahi_busu_table',
            };
        }
        if (!shift.preppedPapers) {
            return {
                allowed: false,
                reason: '🔒 Bước 3: Hãy bê báo sang Máy Lồng Báo (丁合機) lồng tờ quảng cáo trước khi chất lên xe!',
                guideHotspotId: 'asahi_orikomi_table',
            };
        }
    }

    return { allowed: true };
};

/**
 * Automatic Next-Step Chain for Sequenced Missions!
 * After finishing hotspot A, character smoothly auto-walks to hotspot B in the same zone.
 */
export const SEQUENCED_NEXT_HOTSPOT = {
    // Airport Kansai KIX Arrival Flow
    airport_counter_a4: 'airport_customs',
    airport_customs: 'airport_sim_wifi',
    airport_sim_wifi: 'airport_icoca_haruka',
    airport_icoca_haruka: 'airport_exit_bus',
    // Asahi News Shop Physical Workflow (Timecard -> Busu Prep -> Folding Machine -> Load onto Super Cub!)
    asahi_timecard: 'asahi_busu_table',
    asahi_busu_table: 'asahi_orikomi_table',
    asahi_orikomi_table: 'asahi_cub_bike',
    // Konbini & Language School Natural Sequences
    kb_bento_shelf: 'kb_register',
    kb_register: 'kb_utility_bills',
    school_kanji_board: 'school_books_desk',
    school_books_desk: 'school_grammar_shelf',
};

/**
 * Afternoon Newspaper Shift (夕刊配達 14:00 - 16:00) — Faster afternoon express shift!
 * After finishing at 16:00, evening Free Time unlocks for all Osaka activities!
 */
export const YUKAN_AFTERNOON_STOPS = [
    { id: 'yk_1', name: 'Văn phòng bác Mori (2丁目)', edition: 'nikkei_yukan', hint: 'Chiều nay bác Mori đọc Báo Kinh tế buổi chiều (日経夕刊) để xem chốt phiên chứng khoán!' },
    { id: 'yk_2', name: 'Quán cà phê anh Ito (2丁目)', edition: 'asahi_yukan', hint: 'Quán cà phê chiều đặt 1 tờ Báo chiều Asahi (朝日夕刊) cho khách uống trà đọc!' },
    { id: 'yk_3', name: 'Nhà cụ Yamada (1丁目)', edition: 'asahi_yukan', hint: 'Cụ Yamada đặt trọn gói Sáng + Chiều (朝夕刊セット) — giao 1 tờ 朝日夕刊!' },
    { id: 'yk_4', name: 'Sakura Haitsu P.201', edition: 'tome', hint: '⛔ Phòng 201 đang báo 「止め」(đi du lịch) — KHÔNG giao báo chiều!' },
    { id: 'yk_5', name: 'Phòng khám Tennoji', edition: 'nikkei_yukan', hint: 'Phòng khám đặt Báo Kinh tế buổi chiều (日経夕刊) để ở sảnh chờ bệnh nhân!' },
];

export const calculateYukanPayroll = ({ perfectCount = 5, total = 5, dayNumber = 1 }) => {
    const baseWageYen = Math.round(BASE_HOURLY_WAGE_YEN * 2); // 14:00 - 16:00 (2h × ¥1,350 = ¥2,700)
    const bonusYen = perfectCount >= total ? 300 : 0;
    return {
        day: dayNumber,
        shiftType: 'yukan',
        clockIn: '14:00',
        clockOut: '16:00',
        workedMinutes: 120,
        hourlyRate: BASE_HOURLY_WAGE_YEN,
        baseWageYen,
        bonusYen,
        netSalaryYen: baseWageYen + bonusYen,
        perfectCount,
        total,
    };
};

/**
 * Authentic 24h Asahi Newspaper Student Daily Clock & Schedule Engine
 * Day 1: Arrival & Settling in (09:00 -> Airport -> Apartment -> Sleep to Day 2 02:15)
 * Day 2+: 02:15 Morning Shift -> 05:30 Return to Shop Clock-Out -> 06:00 Nap 2h -> 09:00 School -> 12:30 Lunch -> 14:00 Yukan -> 16:00+ Free Time!
 */
export const formatGameClock = (minutes = 135) => {
    const clamped = ((Math.round(Number(minutes) || 0) % 1440) + 1440) % 1440;
    const h = String(Math.floor(clamped / 60)).padStart(2, '0');
    const m = String(clamped % 60).padStart(2, '0');
    return `${h}:${m}`;
};

export const getEffectiveDailyClock = (gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const shift = gameState?.dailyShift || {};
    if (typeof shift.clockMinutes === 'number' && Number.isFinite(shift.clockMinutes)) {
        return shift.clockMinutes;
    }
    if (shift.yukanClockedOutAt) return 960; // 16:00
    if (shift.yukanClockedInAt) return 840;  // 14:00
    if (shift.ateLunchToday || shift.cookedToday) return 830; // 13:50
    if (shift.attendedSchool) return 750;    // 12:30
    if (shift.nappedMorning) return 480;     // 08:00
    if (shift.clockedOutAt) return 330;      // 05:30
    if (shift.deliveredAll) return 285;      // 04:45
    if (shift.loadedOntoCub) return 180;     // 03:00
    if (shift.clockedInAt) return 145;       // 02:25
    return day === 1 ? 540 : 135;            // Day 1: 09:00, Day 2+: 02:15
};

export const getRoutinePhase = (gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const shift = gameState?.dailyShift || {};
    const completed = gameState?.completedHotspots || {};
    const clockMins = getEffectiveDailyClock(gameState);

    // Day 1 is Arrival & Orientation Day (unless player explicitly punched in for Asahi early!)
    if (day === 1 && !shift.clockedInAt) {
        if (!completed.airport_counter_a4) {
            return { id: 'day1_arrival', label: 'Nhập cảnh Kansai (KIX)', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'airport', guideHotspotId: 'airport_counter_a4' };
        }
        if (!completed.apt_remote) {
            return { id: 'day1_home', label: 'Nhận phòng trọ Tennoji', clockMins: Math.max(clockMins, 720), clockStr: formatGameClock(Math.max(clockMins, 720)), freeTimeUnlocked: true, guideZoneId: 'apartment', guideHotspotId: 'apt_remote' };
        }
        return { id: 'day1_rest', label: 'Nghỉ ngơi chuẩn bị Ca sáng Ngày 2', clockMins: Math.max(clockMins, 1080), clockStr: formatGameClock(Math.max(clockMins, 1080)), freeTimeUnlocked: true, guideZoneId: 'apartment', guideHotspotId: 'apt_bed_sleep' };
    }

    if (!shift.clockedInAt) {
        return { id: 'morning_clockin', label: 'Ca sáng: Chấm công 02:15', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_timecard' };
    }
    if (!shift.busuPrepared) {
        return { id: 'morning_busu', label: 'Ca sáng: Kiểm Tờ Bộ Số', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_busu_table' };
    }
    if (!shift.preppedPapers) {
        return { id: 'morning_prep', label: 'Ca sáng: Chạy Máy Lồng Báo', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_orikomi_table' };
    }
    if (!shift.loadedOntoCub) {
        return { id: 'morning_load', label: 'Ca sáng: Chất báo lên Super Cub', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_cub_bike' };
    }
    if (!shift.deliveredAll) {
        return { id: 'morning_deliver', label: 'Ca sáng: Giao 12 điểm 順路帳', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_route', guideHotspotId: null };
    }
    if (!shift.clockedOutAt) {
        return { id: 'morning_clockout', label: 'Về tiệm chấm công tan ca sáng', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_timecard' };
    }
    if (!shift.nappedMorning) {
        return { id: 'morning_nap', label: 'Về nhà ngủ bù 2 tiếng (→ 08:00)', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'apartment', guideHotspotId: 'apt_bed_sleep' };
    }
    if (!shift.attendedSchool) {
        return { id: 'school_morning', label: 'Học Trường Nhật Ngữ (09:00–12:30)', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'school', guideHotspotId: 'school_kanji_board' };
    }
    if (!shift.ateLunchToday && !shift.cookedToday) {
        return { id: 'lunch_break', label: 'Về phòng ăn cơm trưa (12:30)', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'apartment', guideHotspotId: 'apt_kitchen_cook' };
    }
    if (!shift.yukanClockedOutAt) {
        return { id: 'afternoon_yukan', label: 'Ca Báo Chiều 夕刊 (14:00–16:00)', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: false, guideZoneId: 'asahi_shop', guideHotspotId: 'asahi_timecard' };
    }
    return { id: 'free_evening', label: 'Giờ tự do sau 16:00 • Khám phá Osaka', clockMins, clockStr: formatGameClock(clockMins), freeTimeUnlocked: true, guideZoneId: 'cafe', guideHotspotId: null };
};

const LEISURE_AFTER_16H_ZONES = new Set(['cafe', 'street', 'clinic', 'office', 'matsuri', 'station']);

/**
 * Enforce realistic daily schedule: Leisure zones unlock freely from 16:00 onwards (after Afternoon Shift),
 * while Essential routine zones (Asahi Shop, Route, Apartment, School, Trash Yard, Konbini) remain accessible!
 */
export const checkZoneAccessBySchedule = (zoneId, gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const phase = getRoutinePhase(gameState);

    // Day 1 allows station/konbini/apartment/airport/school/asahi_shop cleanly for Arrival storyline
    if (day === 1) {
        if (zoneId === 'airport' || zoneId === 'apartment' || zoneId === 'station' || zoneId === 'konbini' || zoneId === 'school' || zoneId === 'asahi_shop' || zoneId === 'trash_yard') {
            return { allowed: true };
        }
    }

    if (LEISURE_AFTER_16H_ZONES.has(zoneId) && !phase.freeTimeUnlocked) {
        return {
            allowed: false,
            reason: `⏰ Hiện là ${phase.clockStr} (${phase.label}) — Các hoạt động tự do sẽ mở từ 16:00 sau khi hết Ca Báo Chiều (14:00–16:00) nhé!`,
            guideZoneId: phase.guideZoneId,
            guideHotspotId: phase.guideHotspotId,
        };
    }
    return { allowed: true };
};

/**
 * Compute Smart Due Reminders for Utility Bills (every 7-day cycle) & Daily Osaka Garbage!
 */
export const getDueReminders = (gameState = {}) => {
    const day = Math.max(1, Number(gameState?.day) || 1);
    const shift = gameState?.dailyShift || {};
    const paidMap = gameState?.utilityBillsPaid || {};
    const clockMins = getEffectiveDailyClock(gameState);
    const trashRule = getTodayGarbageRule(day);
    const unpaidBills = UTILITY_BILLS_CATALOG.filter((b) => !isBillPaidForCycle(paidMap, b.id, day));
    const reminders = [];

    // 1. Garbage Reminder (especially urgent right after waking up from 2h nap at 08:00 before 08:30 cutoff!)
    if (!shift.trashDoneToday && (day >= 2 || clockMins >= 480)) {
        const isTrashWindow = clockMins >= 460 && clockMins <= 540;
        reminders.push({
            id: 'reminder_trash',
            urgent: isTrashWindow,
            icon: '♻️',
            title: isTrashWindow
                ? `Nhắc đổ rác trước 08:30! (${trashRule.bag.icon} ${trashRule.bag.label.split('(')[0].trim()})`
                : `Lịch đổ rác ${trashRule.weekdayVi}: ${trashRule.bag.icon} ${trashRule.bag.label.split('(')[0].trim()}`,
            zoneId: 'trash_yard',
            hotspotId: 'yard_trash_station',
        });
    }

    // 2. Utility Bills Reminder (due every 7-day cycle; surfaces from Day 2+ and goes URGENT on cycle days 5-7!)
    if (unpaidBills.length > 0 && day >= 2) {
        const cycleDay = ((day - 1) % 7) + 1; // 1..7
        const isUrgentBill = cycleDay >= 5;
        const totalDue = unpaidBills.reduce((s, b) => s + b.amountYen, 0);
        reminders.push({
            id: 'reminder_bills',
            urgent: isUrgentBill,
            icon: '💳',
            title: isUrgentBill
                ? `Sắp hạn đóng hóa đơn! Còn ${unpaidBills.length} phiếu (¥${totalDue.toLocaleString()}) tại Konbini`
                : `Hóa đơn chu kỳ này: ${unpaidBills.length} phiếu (${unpaidBills.map((b) => b.label.split(' ')[0]).slice(0, 3).join('·')}...)`,
            zoneId: 'konbini',
            hotspotId: 'kb_utility_bills',
        });
    }

    return reminders;
};

/**
 * Home Cooking (自炊 — Nấu ăn tự túc tiết kiệm tại Phòng trọ Osaka!)
 */
export const COOKING_RECIPES = [
    {
        id: 'tamagoyaki',
        icon: '🍳',
        ja: '卵焼きとご飯',
        reading: 'たまごやきと ごはん',
        name: 'Trứng cuộn Nhật & Cơm nóng',
        costYen: 180,
        energyRestore: 5,
        steps: ['Đập 2 quả trứng + pha 1 thìa xì dầu & Mirin', 'Bật bếp lửa vừa (中火) phết dầu lên chảo vuông', 'Cuộn từng lớp trứng vàng ươm ăn cùng cơm nóng!'],
        resultJa: 'ふわふわの卵焼きができた！安くて美味しい自炊生活！',
        resultVi: 'Món trứng cuộn mềm xốp thơm phức! Tự nấu siêu rẻ chỉ ¥180!',
    },
    {
        id: 'yakisoba',
        icon: '🍜',
        ja: 'ソース焼きそば',
        reading: 'そーす やきそば',
        name: 'Mì xào Yakisoba kiểu Osaka',
        costYen: 260,
        energyRestore: 6,
        steps: ['Thái bắp cải, cà rốt & thịt ba chỉ mỏng', 'Xào rau thịt với mì tươi trên chảo nóng', 'Rưới sốt Yakisoba & rắc rong biển Aonori thơm lừng!'],
        resultJa: '大阪名物の焼きそば完成！ボリューム満点！',
        resultVi: 'Mì xào Yakisoba chuẩn vị Osaka nóng hổi no căng bụng!',
    },
    {
        id: 'japanese_curry',
        icon: '🍛',
        ja: 'おうちカレーライス',
        reading: 'おうち かれーらいす',
        name: 'Cơm Cà Ri Nhật (Ăn được 2 bữa!)',
        costYen: 320,
        energyRestore: 8,
        steps: ['Gọt khoai tây, cà rốt, hành tây cắt miếng vừa ăn', 'Hầm rau củ mềm trong nồi nước sôi 15 phút', 'Tắt bếp thả viên sốt Cà Ri Nhật khuấy sánh mịn!'],
        resultJa: 'とろとろの日本カレー！留学生の最強メニューだね！',
        resultVi: 'Nồi Cà Ri Nhật sánh thơm — chân ái tiết kiệm của mọi du học sinh Nhật!',
    },
    {
        id: 'gyudon',
        icon: '🥩',
        ja: '手作り牛丼',
        reading: 'てづくり ぎゅうどん',
        name: 'Cơm Thịt Bò Gyūdon hành tây',
        costYen: 390,
        energyRestore: 9,
        steps: ['Thái lát hành tây & đun nước dùng Dashi ngọt thanh', 'Thả thịt bò thái mỏng + xì dầu + rượu Mirin nấu lửa nhỏ', 'Chan đầy lên bát cơm nóng & thêm chút gừng đỏ Beni-shōga!'],
        resultJa: 'お店より美味しい手作り牛丼！エネルギー全回復！',
        resultVi: 'Tô Gyūdon tự nấu ngon hơn ngoài tiệm! Nạp năng lượng cực đã!',
    },
    {
        id: 'miso_saba',
        icon: '🍲',
        ja: '味噌汁とサバ塩焼き',
        reading: 'みそしると さばしおやき',
        name: 'Canh Miso & Cá thu Saba nướng muối',
        costYen: 350,
        energyRestore: 8,
        steps: ['Đun nước dùng Dashi, thả đậu phụ & rong biển Wakame', 'Tắt bếp hòa tan tương Miso (không đun sôi lại kẻo mất mùi!)', 'Nướng cá Saba vàng giòn — bữa cơm chuẩn vị Nhật Bản!'],
        resultJa: 'バランスの良い和食定食！健康第一だね！',
        resultVi: 'Bữa cơm chuẩn vị Nhật đủ chất, cực tốt cho sức khỏe đi phát báo!',
    },
];

export const COOKING_VOCAB = [
    { front: '自炊', hiragana: 'じすい', sinoVietnamese: 'TỰ XUY', back: 'Tự nấu ăn ở nhà (tiết kiệm chi phí sinh hoạt tại Nhật)', pos: 'N/Vs', level: 'N3', example: '節約のために毎日自炊しています。', exampleMeaning: 'Để tiết kiệm tiền nên ngày nào tôi cũng tự nấu ăn.' },
    { front: '調味料', hiragana: 'ちょうみりょう', sinoVietnamese: 'ĐIỀU VỊ LIỆU', back: 'Gia vị nấu ăn (醤油, みりん, 砂糖, 塩)', pos: 'N', level: 'N3', example: 'スーパーで日本の調味料を揃えました。', exampleMeaning: 'Tôi đã mua đủ gia vị Nhật ở siêu thị.' },
    { front: '中火', hiragana: 'ちゅうび', sinoVietnamese: 'TRUNG HỎA', back: 'Lửa vừa (khi nấu bếp gas/từ)', pos: 'N', level: 'N3', example: '中火で5分ほど炒めます。', exampleMeaning: 'Xào trên lửa vừa khoảng 5 phút.' },
    { front: '節約', hiragana: 'せつやく', sinoVietnamese: 'TIẾT ƯỚC', back: 'Tiết kiệm (tiền bạc, điện nước)', pos: 'N/Vs', level: 'N3', example: '自炊すると食費をかなり節約できます。', exampleMeaning: 'Tự nấu ăn có thể tiết kiệm được khá nhiều tiền ăn.' },
];

/**
 * Weekly Recurring Billing Cycle (Every 7 in-game days = 1 Osaka billing period!)
 * Keeps economy genuinely meaningful over multi-week play without nagging every single day.
 */
export const getBillingCycle = (dayNumber = 1) => Math.floor((Math.max(1, Number(dayNumber) || 1) - 1) / 7) + 1;

export const isBillPaidForCycle = (paidMap = {}, billId, dayNumber = 1) => {
    const val = Number(paidMap?.[billId] || 0);
    if (!val) return false;
    const cycle = getBillingCycle(dayNumber);
    // Support legacy saved day numbers cleanly while recurring on new cycles!
    return val >= cycle;
};

/**
 * Recurring Japanese Utility Bills & Apartment Rent (公共料金・家賃 — Pay at Konbini 24h Namba with real Yen!)
 */
export const UTILITY_BILLS_CATALOG = [
    {
        id: 'electricity',
        icon: '⚡',
        ja: '電気代（関西電力）',
        reading: 'でんきだい（かんさいでんりょく）',
        provider: 'Kansai Electric Power (関西電力)',
        label: 'Tiền Điện',
        amountYen: 3850,
        barcode: '910421-8801-003850',
        dueText: 'Chu kỳ 7 ngày',
        descVi: 'Phiếu mã vạch thanh toán tiền điện phòng trọ Osaka (điều hòa + đèn học bài).',
    },
    {
        id: 'water',
        icon: '💧',
        ja: '水道代（大阪市水道局）',
        reading: 'すいどうだい（おおさかし すいどうきょく）',
        provider: 'Osaka City Waterworks (大阪市水道局)',
        label: 'Tiền Nước',
        amountYen: 2100,
        barcode: '910421-8802-002100',
        dueText: 'Chu kỳ 7 ngày',
        descVi: 'Tiền nước sinh hoạt tại Quận Tennoji, Osaka.',
    },
    {
        id: 'gas',
        icon: '🔥',
        ja: 'ガス代（大阪ガス）',
        reading: 'がすだい（おおさかガス）',
        provider: 'Osaka Gas (大阪ガス)',
        label: 'Tiền Gas',
        amountYen: 2650,
        barcode: '910421-8803-002650',
        dueText: 'Chu kỳ 7 ngày',
        descVi: 'Tiền gas nấu ăn tự túc (自炊) & nước nóng tắm vòi sen.',
    },
    {
        id: 'mobile',
        icon: '📱',
        ja: '携帯・SIM料金（楽天モバイル）',
        reading: 'けいたい・シム りょうきん（らくてんモバイル）',
        provider: 'Rakuten Mobile 5G (楽天モバイル)',
        label: 'Tiền Mạng / SIM 5G',
        amountYen: 2980,
        barcode: '910421-8804-002980',
        dueText: 'Chu kỳ 7 ngày',
        descVi: 'Cước gói SIM 5G không giới hạn để xem bản đồ phát báo & nhắn LINE.',
    },
    {
        id: 'rent',
        icon: '🏠',
        ja: '家賃（メゾン天王寺 1K）',
        reading: 'やちん（めぞん てんのうじ）',
        provider: 'Cô chủ nhà Tanaka (大家・田中)',
        label: 'Tiền Phòng Trọ (家賃)',
        amountYen: 25000,
        barcode: '910421-8805-025000',
        dueText: 'Chu kỳ 7 ngày (đã trừ hỗ trợ học bổng ASAHI)',
        descVi: 'Phần tiền trọ du học sinh Báo ASAHI đóng thêm mỗi kỳ tại Tennoji, Osaka.',
    },
];

export const UTILITY_VOCAB = [
    { front: '公共料金', hiragana: 'こうきょうりょうきん', sinoVietnamese: 'CÔNG CỘNG LIỆU KIM', back: 'Phí sinh hoạt công cộng (điện, nước, gas)', pos: 'N', level: 'N3', example: 'コンビニで公共料金を現金で支払いました。', exampleMeaning: 'Tôi đã thanh toán tiền điện nước bằng tiền mặt tại cửa hàng tiện lợi.' },
    { front: '電気代', hiragana: 'でんきだい', sinoVietnamese: 'ĐIỆN KHÍ ĐẠI', back: 'Tiền điện hàng tháng', pos: 'N', level: 'N4', example: '今月の電気代は3,850円でした。', exampleMeaning: 'Tiền điện tháng này là 3,850 Yên.' },
    { front: '水道代', hiragana: 'すいどうだい', sinoVietnamese: 'THỦY ĐẠO ĐẠI', back: 'Tiền nước sinh hoạt', pos: 'N', level: 'N4', example: '水道代は2ヶ月に一度届きます。', exampleMeaning: 'Hóa đơn tiền nước gửi về 2 tháng một lần.' },
    { front: '払込票', hiragana: 'はらいこみひょう', sinoVietnamese: 'PHẤT NHẬP PHIẾU', back: 'Giấy báo đóng tiền có mã vạch (đem ra Konbini quét)', pos: 'N', level: 'N2', example: 'ポストにガス代の払込票が入っていました。', exampleMeaning: 'Trong hòm thư có phiếu đóng tiền gas.' },
];

/**
 * Authentic Osaka City Garbage Collection Schedule (大阪市のゴミ出しルール)
 * Mon (月) & Thu (木) -> 燃えるゴミ (Burnable)
 * Wed (水) -> 資源ゴミ (PET bottles, cans, glass)
 * Tue (火) & Fri/Sat/Sun (金・土・日) -> プラスチック・容器包装 (Plastics & Packaging)
 */
export const GARBAGE_BAG_TYPES = [
    {
        id: 'burnable',
        icon: '🔥',
        ja: '普通ゴミ（燃えるゴミ）',
        reading: 'ふつうゴミ（もえるゴミ）',
        label: 'Rác cháy được (Rác sinh hoạt, thức ăn, giấy)',
        bagColor: 'from-rose-500 to-orange-500',
        daysLabel: 'Thứ 2 (月) & Thứ 5 (木)',
        exampleVi: 'Vỏ rau củ nấu ăn, giấy ăn, rác bếp hàng ngày.',
    },
    {
        id: 'recyclable',
        icon: '♻️',
        ja: '資源ゴミ（ペットボトル・缶・びん）',
        reading: 'しげんゴミ（ペットボトル・かん・びん）',
        label: 'Rác tái chế (Chai nhựa PET, lon nước, chai thủy tinh)',
        bagColor: 'from-emerald-500 to-teal-600',
        daysLabel: 'Thứ 4 (水)',
        exampleVi: 'Lon cà phê Boss, chai Oi Ocha đã súc sạch tháo nhãn & nắp.',
    },
    {
        id: 'plastic',
        icon: '🧴',
        ja: '容器包装プラスチック',
        reading: 'ようきほうそう プラスチック',
        label: 'Nhựa bao bì & Khay hộp (Khay Bento, túi nilong báo)',
        bagColor: 'from-sky-500 to-cyan-600',
        daysLabel: 'Thứ 3 (火) • Thứ 6 (金) • Cuối tuần',
        exampleVi: 'Hộp cơm Bento đã rửa sạch, túi nilong bọc báo mưa, vỏ mì gói.',
    },
];

export const getTodayGarbageRule = (dayNumber = 1) => {
    const d = Math.max(1, Math.floor(Number(dayNumber) || 1));
    const wdIndex = (d - 1) % 7; // 0=Mon(月), 1=Tue(火), 2=Wed(水), 3=Thu(木), 4=Fri(金), 5=Sat(土), 6=Sun(日)
    const wd = JAPAN_WEEKDAYS[wdIndex];
    let bagId = 'plastic';
    if (wdIndex === 0 || wdIndex === 3) bagId = 'burnable';
    else if (wdIndex === 2) bagId = 'recyclable';
    const bag = GARBAGE_BAG_TYPES.find((b) => b.id === bagId) || GARBAGE_BAG_TYPES[0];
    return {
        day: d,
        weekdayJa: wd.ja,
        weekdayVi: wd.vi,
        requiredBagId: bag.id,
        bag,
        deadlineJa: '朝8時30分までにネットの下へ！',
        deadlineVi: 'Bỏ túi rác gọn dưới lưới xanh trước 08:30 sáng kẻo quạ mổ tung tóe nhé!',
    };
};

export const TRASH_STATION_VOCAB = [
    { front: 'ゴミ集積所', hiragana: 'ごみしゅうせきじょ', sinoVietnamese: 'TẬP TÍCH SỞ', back: 'Khu tập kết đổ rác khu dân cư (có lưới xanh chống quạ)', pos: 'N', level: 'N2', example: '朝8時までにゴミ集積所へゴミを出します。', exampleMeaning: 'Tôi mang rác ra khu tập kết trước 8 giờ sáng.' },
    { front: 'ゴミ出し', hiragana: 'ごみだし', back: 'Việc mang rác ra điểm tập kết đổ đúng thứ quy định', pos: 'N', level: 'N4', example: '月曜日と木曜日は燃えるゴミのゴミ出しの日です。', exampleMeaning: 'Thứ 2 và thứ 5 là ngày đổ rác cháy được.' },
    { front: '防鳥ネット', hiragana: 'ぼうちょうねっと', sinoVietnamese: 'PHÒNG ĐIỂU', back: 'Lưới xanh phủ rác chống chim quạ bới rác', pos: 'N', level: 'N2', example: 'カラスに荒らされないように防鳥ネットを掛けます。', exampleMeaning: 'Tôi phủ lưới chống chim để không bị quạ bới tung rác.' },
    { front: '資源ゴミ', hiragana: 'しげんごみ', sinoVietnamese: 'TƯ NGUYÊN', back: 'Rác tài nguyên tái chế (chai PET, lon nhôm, giấy báo cũ)', pos: 'N', level: 'N4', example: 'ペットボトルは洗ってから資源ゴミに出します。', exampleMeaning: 'Chai nhựa PET rửa sạch rồi mới bỏ vào rác tái chế.' },
];

export const KONBINI_SHOP_ITEMS = [
    {
        id: 'onigiri_salmon',
        name: 'Cơm nắm Onigiri Cá Hồi',
        jaName: '鮭おにぎり',
        icon: '🍙',
        price: 180,
        effectText: '+3 Thể lực ngay lập tức',
        type: 'energy',
        energyGain: 3,
        vocab: {
            front: 'おにぎり',
            hiragana: 'おにぎり',
            back: 'Cơm nắm tam giác Nhật Bản',
            pos: 'N',
            level: 'N5',
            example: 'コンビニで鮭のおにぎりを買いました。',
            exampleMeaning: 'Tôi đã mua cơm nắm cá hồi ở cửa hàng tiện lợi.',
        },
    },
    {
        id: 'matcha_latte',
        name: 'Matcha Latte Uji Kyoto',
        jaName: '宇治抹茶ラテ',
        icon: '🍵',
        price: 350,
        effectText: '+5 Thể lực & +10 Điểm giao tiếp',
        type: 'energy_fluency',
        energyGain: 5,
        fluencyGain: 10,
        vocab: {
            front: '抹茶',
            hiragana: 'まっちゃ',
            sinoVietnamese: 'MẠT TRÀ',
            back: 'Trà xanh Matcha',
            pos: 'N',
            level: 'N4',
            example: '京都の抹茶ラテはとても香りがいいです。',
            exampleMeaning: 'Matcha Latte Kyoto có mùi thơm rất dễ chịu.',
        },
    },
    {
        id: 'icoca_charm',
        name: 'Móc khóa ICOCA Thú Mỏ Vịt',
        jaName: 'イコちゃん・キーホルダー',
        icon: '🦆',
        price: 900,
        effectText: 'Quà lưu niệm Kansai • +25 Điểm giao tiếp',
        type: 'souvenir',
        fluencyGain: 25,
    },
    {
        id: 'omamori_pass',
        name: 'Bùa Omamori Đỗ JLPT Tenmangu',
        jaName: '大阪天満宮・合格お守り',
        icon: '🧧',
        price: 1200,
        effectText: 'Kỷ vật Đền Osaka Tenmangu • +35 Điểm giao tiếp',
        type: 'souvenir',
        fluencyGain: 35,
    },
    {
        id: 'maneki_neko',
        name: 'Mèo Thần Tài Maneki-neko',
        jaName: '招き猫',
        icon: '🐱',
        price: 1800,
        effectText: 'Trang trí phòng Tennoji • +50 Điểm giao tiếp',
        type: 'souvenir',
        fluencyGain: 50,
    },
    {
        id: 'ramen_bowl',
        name: 'Tô Ramen Tonkotsu Đêm Khuya',
        jaName: '豚骨ラーメン',
        icon: '🍜',
        price: 780,
        effectText: 'Hồi đầy 10/10 Thể lực + 15 Điểm giao tiếp',
        type: 'full_energy',
        fluencyGain: 15,
    },
    {
        id: 'takoyaki_pack',
        name: 'Hộp Takoyaki Dotonbori (8 viên)',
        jaName: '道頓堀たこ焼き',
        icon: '🐙',
        price: 550,
        effectText: '+4 Thể lực & +15 Điểm giao tiếp',
        type: 'energy_fluency',
        energyGain: 4,
        fluencyGain: 15,
    },
    {
        id: 'melonpan',
        name: 'Bánh Melonpan Giòn Rụm',
        jaName: 'メロンパン',
        icon: '🍈',
        price: 220,
        effectText: '+3 Thể lực & +8 Điểm giao tiếp',
        type: 'energy_fluency',
        energyGain: 3,
        fluencyGain: 8,
    },
    {
        id: 'taiyaki_anko',
        name: 'Bánh Cá Taiyaki Đậu Đỏ',
        jaName: 'たい焼き',
        icon: '🐟',
        price: 280,
        effectText: '+3 Thể lực & +10 Điểm giao tiếp',
        type: 'energy_fluency',
        energyGain: 3,
        fluencyGain: 10,
    },
    {
        id: 'kanji_notebook',
        name: 'Sổ tay Kanji Bỏ Túi Kansai',
        jaName: '漢字メモ帳',
        icon: '📓',
        price: 1500,
        effectText: 'Kỷ vật học tập • +45 Điểm giao tiếp',
        type: 'souvenir',
        fluencyGain: 45,
    },
];

