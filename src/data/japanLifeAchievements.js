/**
 * Tadaima Kansai 3D — Kansai Student Achievements & Long-Term Progression Badges
 * Computes live badge progress directly from the player's real gameState & SRS stats!
 */
import { UTILITY_BILLS_CATALOG } from './japanLifeEconomyData.js';

export const KANSAI_ACHIEVEMENTS = [
    {
        id: 'ach_first_shift',
        icon: '🛵',
        title: 'Chiến binh Báo Sáng ASAHI',
        jaTitle: '朝刊配達の星',
        desc: 'Hoàn thành trọn vẹn 1 ca giao báo 12 điểm tại khu phố Osaka & nhận lương ngày.',
        tier: 'emerald',
        evaluate: (gs) => {
            const shifts = (gs?.payrollHistory || []).length;
            const done = shifts >= 1 || Boolean(gs?.asahiShiftCompleted);
            return { done, current: Math.min(1, done ? 1 : 0), target: 1 };
        },
    },
    {
        id: 'ach_shukin_pro',
        icon: '🧾',
        title: 'Cao thủ Thu Tiền Báo (集金)',
        jaTitle: '集金プロフェッショナル',
        desc: 'Tính chuẩn tiền thối お釣り & trao biên lai 領収書 cho đủ 4 hộ dân Osaka.',
        tier: 'teal',
        evaluate: (gs) => {
            const done = Boolean(gs?.completedHotspots?.asahi_shukin_brief);
            return { done, current: done ? 1 : 0, target: 1 };
        },
    },
    {
        id: 'ach_srs_scholar',
        icon: '🔁',
        title: 'Học giả SRS Không Ngừng Nghỉ',
        jaTitle: 'SRSマスターへの道',
        desc: 'Ôn tập ít nhất 30 lượt thẻ SRS thật ngay trong thế giới Tadaima Kansai.',
        tier: 'sky',
        evaluate: (gs) => {
            const cur = Number(gs?.srsShiftStats?.totalReviewed || 0);
            return { done: cur >= 30, current: Math.min(30, cur), target: 30 };
        },
    },
    {
        id: 'ach_duel_champ',
        icon: '⚔️',
        title: 'Vua Thách Đấu SRS 1v1',
        jaTitle: '一騎打ちチャンピオン',
        desc: 'Giành chiến thắng ít nhất 3 trận Thách đấu SRS 5 câu (1v1) với người chơi online.',
        tier: 'amber',
        evaluate: (gs) => {
            const cur = Number(gs?.duelWins || 0);
            return { done: cur >= 3, current: Math.min(3, cur), target: 3 };
        },
    },
    {
        id: 'ach_week_survivor',
        icon: '📅',
        title: 'Tuần Lễ Sinh Tồn Osaka',
        jaTitle: '大阪生活一週間',
        desc: 'Sống, đi học, đi làm & ngủ qua mốc Ngày 7 tại Osaka – Kansai.',
        tier: 'sky',
        evaluate: (gs) => {
            const cur = Number(gs?.day || 1);
            return { done: cur >= 7, current: Math.min(7, cur), target: 7 };
        },
    },
    {
        id: 'ach_clean_bills',
        icon: '💳',
        title: 'Công dân Chuẩn Mực Tennoji',
        jaTitle: '光熱費バッチリ',
        desc: 'Thanh toán đủ toàn bộ 5 loại hóa đơn Điện · Nước · Gas · SIM 5G · Tiền nhà tại Konbini.',
        tier: 'emerald',
        evaluate: (gs) => {
            const paid = Object.keys(gs?.utilityBillsPaid || {}).length;
            const total = UTILITY_BILLS_CATALOG.length;
            return { done: paid >= total, current: Math.min(total, paid), target: total };
        },
    },
    {
        id: 'ach_cozy_room',
        icon: '🛋️',
        title: 'Kiến trúc sư Phòng Trọ 1K',
        jaTitle: 'マイルーム名人',
        desc: 'Sưu tầm ít nhất 3 món nội thất 3D (Bàn Kotatsu, Laptop, Tủ lạnh, Cây xanh...) trong phòng.',
        tier: 'amber',
        evaluate: (gs) => {
            const owned = (gs?.ownedDecor || []).length;
            return { done: owned >= 3, current: Math.min(3, owned), target: 3 };
        },
    },
    {
        id: 'ach_hikari_honor',
        icon: '🎓',
        title: 'Học sinh Xuất Sắc Hikari',
        jaTitle: 'ヒカリ日本語学校・優等生',
        desc: 'Hoàn thành cả 4 tiết học (Kanji, Sách Từ Vựng, Ngữ Pháp, Tiết Ôn SRS) tại Trường Nhật Ngữ.',
        tier: 'teal',
        evaluate: (gs) => {
            const hs = gs?.completedHotspots || {};
            const ids = ['school_kanji_board', 'school_books_desk', 'school_grammar_shelf', 'school_srs_corner'];
            const doneCount = ids.filter((id) => Boolean(hs[id])).length;
            return { done: doneCount >= ids.length, current: doneCount, target: ids.length };
        },
    },
    {
        id: 'ach_kansai_legend',
        icon: '⛩️',
        title: 'Huyền Thoại Tadaima Kansai',
        jaTitle: 'ただいま関西の伝説',
        desc: 'Hoàn thành & nhận thưởng trọn bộ 6 Chương Cốt Truyện Du học sinh Báo Osaka.',
        tier: 'rose',
        evaluate: (gs) => {
            const claimed = Object.values(gs?.claimedChapters || {}).filter(Boolean).length;
            return { done: claimed >= 6, current: Math.min(6, claimed), target: 6 };
        },
    },
];

export const computeKansaiAchievements = (gameState) => {
    const list = KANSAI_ACHIEVEMENTS.map((ach) => {
        const prog = ach.evaluate(gameState);
        return {
            ...ach,
            ...prog,
            pct: Math.round((prog.current / Math.max(1, prog.target)) * 100),
        };
    });
    const unlockedCount = list.filter((a) => a.done).length;
    return { list, unlockedCount, totalCount: list.length };
};
