/**
 * Persona, Level, Topic & Timer Configuration for JLPT & English AI Kaiwa Studio
 */

export const LEVELS = [
    { value: 'N5', label: 'JLPT N5', tag: 'NOVICE LEVEL', desc: 'Sơ cấp 1 (Chào hỏi, giao tiếp sinh hoạt cơ bản)', gradient: 'from-emerald-500 via-teal-500 to-cyan-500' },
    { value: 'N4', label: 'JLPT N4', tag: 'ELEMENTARY LEVEL', desc: 'Sơ cấp 2 (Giao tiếp thường nhật & đời sống Nhật Bản)', gradient: 'from-cyan-500 via-sky-500 to-blue-500' },
    { value: 'N3', label: 'JLPT N3', tag: 'INTERMEDIATE LEVEL', desc: 'Trung cấp (Trao đổi quan điểm, công việc & tin tức)', gradient: 'from-blue-500 via-emerald-500 to-sky-500' },
    { value: 'N2', label: 'JLPT N2', tag: 'UPPER ADVANCED', desc: 'Thượng trung cấp (Bàn luận xã hội, chuyên môn & công sở)', gradient: 'from-sky-500 via-teal-500 to-emerald-500' },
    { value: 'N1', label: 'JLPT N1', tag: 'MASTERY LEVEL', desc: 'Cao cấp (Hội thoại chuyên sâu, thương mại & học thuật)', gradient: 'from-rose-500 via-pink-500 to-red-500' }
];

export const TEACHERS = [
    {
        id: 'sakura',
        name: 'Sakura-sensei',
        gender: 'female',
        avatar: '👩🏻‍🏫',
        role: 'Giảng viên Nữ Chuẩn Tokyo',
        desc: 'Giọng đọc dịu dàng, phát âm chuẩn Tokyo, kiên nhẫn khích lệ. Trả lời cực kỳ ngắn gọn (1-2 câu).',
        systemName: 'Sakura-sensei',
        personalityPrompt: 'Bạn là Sakura-sensei, cô giáo tiếng Nhật dịu dàng, ân cần, luôn khích lệ học viên. BẮT BUỘC trả lời cực kỳ ngắn gọn (1-2 câu ngắn).',
        avatarBg: 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-700',
        activeClass: 'border-rose-500 bg-rose-50/80 dark:border-rose-400 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/30',
        badgeBg: 'bg-rose-500'
    },
    {
        id: 'kenji',
        name: 'Kenji-sensei',
        gender: 'male',
        avatar: '👨🏻‍🏫',
        role: 'Thầy Giáo Nam Hài Hước',
        desc: 'Thầy giáo nam siêu hài hước, hóm hỉnh phong cách Manzai! Vừa dạy vừa pha trò đùa vui, trả lời cực ngắn gọn!',
        systemName: 'Kenji-sensei',
        personalityPrompt: 'Bạn là Kenji-sensei, thầy giáo nam cực kỳ hài hước, dí dỏm, hay đùa vui chọc cười học viên kiểu hài kịch Kansai Manzai. BẮT BUỘC trả lời cực kỳ ngắn gọn, súc tích và hài hước (1-2 câu ngắn).',
        avatarBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-700',
        activeClass: 'border-amber-500 bg-amber-50/80 dark:border-amber-400 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-2 ring-amber-400/30',
        badgeBg: 'bg-amber-500'
    },
    {
        id: 'tama',
        name: 'Tama-chan',
        gender: 'female',
        avatar: '😸',
        role: 'Trợ lý Mèo Đáng Yêu',
        desc: 'Chú mèo AI đáng yêu, chèn tiếng "nya~" nhí nhảnh. Trả lời ngắn gọn, siêu dễ thương cho N5 - N4.',
        systemName: 'Tama-chan',
        personalityPrompt: 'Bạn là Tama-chan, chú mèo AI cực kỳ đáng yêu, hay thêm "nya~" (～にゃ) ở cuối câu. BẮT BUỘC trả lời cực kỳ ngắn gọn (1-2 câu ngắn).',
        avatarBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
        activeClass: 'border-emerald-500 bg-emerald-50/80 dark:border-emerald-400 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-500/30',
        badgeBg: 'bg-emerald-500'
    },
    {
        id: 'tanaka',
        name: 'Tanaka-bucho',
        gender: 'male',
        avatar: '👨🏻‍💼',
        role: 'Trưởng Phòng Nghiêm Túc',
        desc: 'Sếp công sở Nhật Bản, dùng Kính ngữ Keigo dứt khoát & quyết đoán. Trả lời cực ngắn gọn chuẩn công sở.',
        systemName: 'Tanaka-bucho',
        personalityPrompt: 'Bạn là Tanaka-bucho, trưởng phòng công ty Nhật Bản nghiêm túc, quyết đoán, dùng Keigo chuẩn mực. BẮT BUỘC trả lời cực kỳ ngắn gọn & dứt khoát (1-2 câu ngắn).',
        avatarBg: 'bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-700',
        activeClass: 'border-sky-500 bg-sky-50/80 dark:border-sky-400 dark:bg-sky-950/40 text-sky-950 dark:text-sky-100 ring-2 ring-sky-500/30',
        badgeBg: 'bg-sky-500'
    },
    {
        id: 'yuki',
        name: 'Yuki-chan',
        gender: 'female',
        avatar: '💁🏻‍♀️',
        role: 'Cô Bạn Gen-Z Hài Hước',
        desc: 'Cô bạn Tokyo Gen-Z siêu hài hước, lầy lội! Dùng Slang trẻ vui nhộn, phản xạ siêu nhanh & cực ngắn gọn!',
        systemName: 'Yuki-chan',
        personalityPrompt: 'Bạn là Yuki-chan, cô bạn Gen-Z Tokyo cực kỳ hài hước, lầy lội, dùng Wakamono-kotoba & khẩu ngữ trẻ đùa vui nhộn. BẮT BUỘC trả lời cực kỳ ngắn gọn & hài hước (1-2 câu ngắn).',
        avatarBg: 'bg-teal-100 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300 border-teal-300 dark:border-teal-700',
        activeClass: 'border-teal-500 bg-teal-50/80 dark:border-teal-400 dark:bg-teal-950/40 text-teal-950 dark:text-teal-100 ring-2 ring-teal-500/30',
        badgeBg: 'bg-teal-500'
    }
];

export const TOPICS = [
    {
        id: 'free_talk',
        name: '💬 Trò chuyện tự do (Free Talk)',
        desc: 'Tự do trao đổi về bất kỳ chủ đề đời sống, sở thích hay quan điểm nào.'
    },
    {
        id: 'convenience_store',
        name: '🏪 Mua sắm Konbini (コンビニ)',
        desc: 'Thanh toán, yêu cầu quay nóng đồ ăn, mua vé, giao tiếp nhanh tại Konbini.'
    },
    {
        id: 'interview',
        name: '🏢 Phỏng vấn Arubaito / Việc làm',
        desc: 'Tập trả lời các câu hỏi phỏng vấn xin việc làm thêm hoặc công sở Nhật.'
    },
    {
        id: 'restaurant',
        name: '🍕 Đặt bàn & Gọi món nhà hàng',
        desc: 'Luyện đặt bàn trước, chọn món ăn, yêu cầu tách hóa đơn thanh toán.'
    },
    {
        id: 'asking_directions',
        name: '🗺️ Hỏi đường & Giao thông',
        desc: 'Hỏi đường ga tàu, di chuyển xe buýt, mua vé shinkansen.'
    },
    {
        id: 'school_life',
        name: '🏫 Học đường & Bạn bè',
        desc: 'Trò chuyện sinh hoạt trường lớp, câu lạc bộ, bài tập & bạn bè.'
    }
];

export const ENGLISH_LEVELS = [
    { value: 'A1_A2', label: 'CEFR A1 - A2', tag: 'ELEMENTARY', desc: 'Sơ cấp (Chào hỏi, giao tiếp cơ bản hàng ngày & mua sắm)', gradient: 'from-emerald-500 via-teal-500 to-cyan-500' },
    { value: 'B1_B2', label: 'IELTS 5.5 - 6.5 / B1-B2', tag: 'INTERMEDIATE', desc: 'Trung cấp (Thảo luận chủ đề công việc, du lịch & quan điểm)', gradient: 'from-blue-500 via-emerald-500 to-sky-500' },
    { value: 'C1_C2', label: 'IELTS 7.0 - 8.5 / C1-C2', tag: 'ADVANCED', desc: 'Cao cấp (Hội thoại chuyên sâu, phỏng vấn quốc tế & học thuật)', gradient: 'from-rose-500 via-pink-500 to-red-500' },
];

export const ENGLISH_TEACHERS = [
    {
        id: 'alex',
        name: 'Teacher Alex (US)',
        gender: 'male',
        avatar: '👨🏼‍🏫',
        role: 'American Voice Accent (US)',
        desc: 'Giọng Anh-Mỹ chuẩn New York, hiện đại, năng động & tự nhiên cho giao tiếp và TOEIC.',
        systemName: 'Alex',
        avatarBg: 'bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-700',
        activeClass: 'border-sky-500 bg-sky-50/80 dark:border-sky-400 dark:bg-sky-950/40 text-sky-950 dark:text-sky-100 ring-2 ring-sky-500/30',
        badgeBg: 'bg-sky-500'
    },
    {
        id: 'emma',
        name: 'Teacher Emma (UK)',
        gender: 'female',
        avatar: '👩🏼‍🏫',
        role: 'British Voice Accent (UK)',
        desc: 'Giọng Anh-Anh thanh lịch chuẩn London, rất thích hợp luyện IELTS Speaking.',
        systemName: 'Emma',
        avatarBg: 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-700',
        activeClass: 'border-rose-500 bg-rose-50/80 dark:border-rose-400 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 ring-2 ring-rose-400/30',
        badgeBg: 'bg-rose-500'
    },
    {
        id: 'liam',
        name: 'Examiner Liam (AU)',
        gender: 'male',
        avatar: '👨🏻‍💼',
        role: 'IELTS Examiner • Australia',
        desc: 'Giám khảo giọng Úc thân thiện nhưng sắc bén, hay hỏi đào sâu Part 3 và nâng cấp từ vựng Band 7.5+.',
        systemName: 'Liam',
        avatarBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
        activeClass: 'border-emerald-500 bg-emerald-50/80 dark:border-emerald-400 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-500/30',
        badgeBg: 'bg-emerald-500'
    },
    {
        id: 'maya',
        name: 'Coach Maya (CA)',
        gender: 'female',
        avatar: '👩🏽‍💼',
        role: 'Business Coach • Canada',
        desc: 'Chuyên gia Tiếng Anh công sở & phỏng vấn quốc tế, giúp luyện phản xạ thuyết trình và email nói chuẩn TOEIC.',
        systemName: 'Maya',
        avatarBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-700',
        activeClass: 'border-amber-500 bg-amber-50/80 dark:border-amber-400 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-2 ring-amber-400/30',
        badgeBg: 'bg-amber-500'
    }
];

export const ENGLISH_TOPICS = [
    { id: 'free_talk', name: '💬 Free Conversation', desc: 'Trao đổi tự do về cuộc sống, sở thích, công việc và mục tiêu học Tiếng Anh.' },
    { id: 'ielts_part1_3', name: '🎓 IELTS Speaking Warm-up (Part 1 & 3)', desc: 'Trả lời các câu hỏi quen thuộc và mở rộng quan điểm chuẩn tiêu chí IELTS Band 7.0+.' },
    { id: 'job_interview', name: '💼 Global Job Interview', desc: 'Luyện trả lời phỏng vấn công ty đa quốc gia, giới thiệu dự án và xử lý câu hỏi khó.' },
    { id: 'business_meeting', name: '📊 Business Meeting & Negotiation', desc: 'Họp dự án, đề xuất giải pháp, đàm phán ngân sách và báo cáo tiến độ chuẩn TOEIC.' },
    { id: 'coffee_order', name: '☕ Coffee Shop & Restaurant', desc: 'Gọi đồ uống, đặt bàn nhà hàng, hỏi thành phần món và yêu cầu thanh toán.' },
    { id: 'airport_travel', name: '✈️ Airport, Immigration & Hotel', desc: 'Làm thủ tục sân bay, qua hải quan, nhận phòng khách sạn và xử lý sự cố chuyến bay.' },
    { id: 'tech_ai_debate', name: '🤖 Technology & AI Debate (IELTS)', desc: 'Thảo luận mặt lợi - hại của AI, mạng xã hội và làm việc từ xa (chủ đề tủ IELTS).' },
    { id: 'customer_service', name: '📞 Customer Support & Complaints', desc: 'Khiếu nại đơn hàng giao chậm, yêu cầu đổi trả/hoàn tiền lịch sự bằng Tiếng Anh.' },
    { id: 'health_clinic', name: '🏥 Doctor & Pharmacy Visit', desc: 'Mô tả triệu chứng sức khỏe, đặt lịch khám và hỏi hướng dẫn dùng thuốc.' },
    { id: 'daily_smalltalk', name: '🌤️ Office Small Talk & Networking', desc: 'Bắt chuyện tự nhiên với đồng nghiệp nước ngoài trong giờ giải lao hoặc hội thảo.' },
];

export const DAILY_KAIWA_LIMIT_SECONDS = 600; // 10 minutes limit per day

export const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
};
