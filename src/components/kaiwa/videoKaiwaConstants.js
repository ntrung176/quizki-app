// Levels definition
export const KAIWA_LEVELS = [
    { id: 'all', label: 'Tất cả cấp độ' },
    { id: 'N5', label: 'N5 - Nhập môn', color: 'bg-emerald-500 text-white' },
    { id: 'N4', label: 'N4 - Sơ cấp', color: 'bg-cyan-500 text-white' },
    { id: 'N3', label: 'N3 - Trung cấp', color: 'bg-emerald-500 text-white' },
    { id: 'N2', label: 'N2 - Thượng cấp', color: 'bg-teal-500 text-white' },
    { id: 'N1', label: 'N1 - Cao cấp', color: 'bg-rose-500 text-white' },
];

// Categories definition
export const KAIWA_CATEGORIES = [
    { id: 'all', label: 'Tất cả chủ đề', title: 'Tất cả chủ đề', titleGradient: 'from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] dark:from-[#00d2ff] dark:via-[#70bbfd] dark:to-[#bfdbfe]', badgeColor: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30' },
    { id: 'kaigo', label: 'Kaigo (Điều dưỡng & Chăm sóc)', title: 'Kaigo (Điều dưỡng & Chăm sóc)', subtitle: 'Giao tiếp chăm sóc y tế, người cao tuổi & nghiệp vụ hộ lý', titleGradient: 'from-[#e11d48] via-[#f43f5e] to-[#fb7185]', badgeColor: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' },
    { id: 'daily', label: 'Đời sống thường nhật & Giao tiếp', title: 'Đời sống thường nhật & Giao tiếp', subtitle: 'Hội thoại thường ngày, đi siêu thị, mua sắm, kết bạn', titleGradient: 'from-[#059669] via-[#10b981] to-[#34d399]', badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { id: 'business', label: 'Công sở & Thương mại (Keigo)', title: 'Công sở & Thương mại (Keigo)', subtitle: 'Kính ngữ Keigo, email, họp đối tác và tác phong công ty Nhật', titleGradient: 'from-[#059669] via-[#10b981] to-[#818cf8]', badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { id: 'interview', label: 'Phỏng vấn Arubaito & Việc làm', title: 'Phỏng vấn Arubaito & Việc làm', subtitle: 'Kỹ năng trả lời phỏng vấn, giới thiệu bản thân, xin việc', titleGradient: 'from-[#0891b2] via-[#06b6d4] to-[#22d3ee]', badgeColor: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30' },
    { id: 'news', label: 'Tin tức Thời sự & Văn hóa', title: 'Tin tức Thời sự & Văn hóa', subtitle: 'Phóng sự NHK, thời sự xã hội và trải nghiệm văn hóa Nhật', titleGradient: 'from-[#7c3aed] via-[#0d9488] to-[#c084fc]', badgeColor: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30' },
    { id: 'anime', label: 'Anime & Phim ngắn', title: 'Anime & Phim ngắn', subtitle: 'Luyện nghe ngữ điệu tự nhiên, khẩu ngữ đời thực và giải trí', titleGradient: 'from-[#db2777] via-[#ec4899] to-[#f472b6]', badgeColor: 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30' },
];

// Seed Video Data - Empty by default for Japanese (loaded dynamically from Firestore/Admin)
export const SEED_KAIWA_VIDEOS = [];

// English Video Shadowing Levels (CEFR + TOEIC / IELTS)
export const ENGLISH_VIDEO_LEVELS = [
    { id: 'all', label: 'Tất cả cấp độ' },
    { id: 'A2', label: 'A2 - Cơ bản (TOEIC 450)', color: 'bg-emerald-500 text-white' },
    { id: 'B1', label: 'B1 - Trung cấp (TOEIC 600)', color: 'bg-cyan-500 text-white' },
    { id: 'B2', label: 'B2 - Khá (IELTS 6.5 / TOEIC 750)', color: 'bg-sky-500 text-white' },
    { id: 'C1', label: 'C1 - Cao cấp (IELTS 7.5+)', color: 'bg-amber-500 text-white' },
    { id: 'TOEIC', label: 'TOEIC Chuyên sâu', color: 'bg-teal-500 text-white' },
    { id: 'IELTS', label: 'IELTS Chuyên sâu', color: 'bg-rose-500 text-white' },
];

// English Video Shadowing Categories (Strictly Zero Purple)
export const ENGLISH_VIDEO_CATEGORIES = [
    { id: 'all', label: 'Tất cả chủ đề', title: 'Tất cả chủ đề', titleGradient: 'from-[#0284c7] via-[#0ea5e9] to-[#38bdf8]', badgeColor: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30' },
    { id: 'ielts_speaking', label: 'IELTS Speaking Band 7.5–9.0', title: 'IELTS Speaking Band 7.5–9.0', subtitle: 'Phân tích bài mẫu IELTS Speaking, nối âm & từ vựng ăn điểm', titleGradient: 'from-[#e11d48] via-[#f43f5e] to-[#fb7185]', badgeColor: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' },
    { id: 'toeic_business', label: 'TOEIC & Tiếng Anh Công sở', title: 'TOEIC & Tiếng Anh Công sở', subtitle: 'Họp nhóm, thuyết trình, thương lượng và giao tiếp doanh nghiệp', titleGradient: 'from-[#059669] via-[#10b981] to-[#34d399]', badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { id: 'ted_academic', label: 'TED & Học thuật (IELTS Listening)', title: 'TED & Học thuật (IELTS Listening)', subtitle: 'Bài diễn thuyết ngắn giúp luyện nghe học thuật & mở rộng ý tưởng Task 2', titleGradient: 'from-[#0891b2] via-[#06b6d4] to-[#22d3ee]', badgeColor: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30' },
    { id: 'daily_en', label: 'Giao tiếp Đời sống Anh - Mỹ', title: 'Giao tiếp Đời sống Anh - Mỹ', subtitle: 'Khẩu ngữ tự nhiên, phrasal verbs và phản xạ đời thường', titleGradient: 'from-[#d97706] via-[#f59e0b] to-[#fbbf24]', badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
];

// Curated Starter English Videos (Public educational TED / BBC talks with timed English-Vietnamese shadowing lines)
export const SEED_ENGLISH_VIDEOS = [
    {
        id: 'en_seed_ted_learning_20h',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: '5MgBikgcWnY',
        title: 'The first 20 hours — How to learn anything (Josh Kaufman)',
        titleVi: '20 giờ đầu tiên — Bí quyết học nhanh bất kỳ kỹ năng nào (TEDx)',
        channelTitle: 'TEDx Talks',
        level: 'B2',
        category: 'ted_academic',
        description: 'Bài nói TEDx kinh điển giọng Mỹ chuẩn, tốc độ vừa phải — cực tốt để luyện IELTS Listening Section 4 và lấy ý tưởng Writing Task 2 chủ đề Education.',
        thumbnail: 'https://img.youtube.com/vi/5MgBikgcWnY/hqdefault.jpg',
        duration: 1167,
        subtitles: [
            { id: 1, start: 10, end: 16, ja: 'Two years ago, my life changed forever. My wife and I welcomed our first child into the world.', vi: 'Hai năm trước, cuộc đời tôi đã thay đổi mãi mãi. Vợ chồng tôi đón đứa con đầu lòng chào đời.', keywords: [{ word: 'welcome', reading: '/ˈwel.kəm/', meaning: 'chào đón' }] },
            { id: 2, start: 42, end: 49, ja: 'Research says it takes ten thousand hours to reach the top of an ultra-competitive field.', vi: 'Nghiên cứu nói rằng phải mất 10.000 giờ để đạt tới đỉnh cao của một lĩnh vực siêu cạnh tranh.', keywords: [{ word: 'ultra-competitive', reading: '/ˌʌl.trə kəmˈpet.ə.tɪv/', meaning: 'siêu cạnh tranh' }] },
            { id: 3, start: 72, end: 79, ja: 'You do not need ten thousand hours just to become reasonably good at a new skill.', vi: 'Bạn không cần 10.000 giờ chỉ để trở nên khá thành thạo ở một kỹ năng mới.', keywords: [{ word: 'reasonably', reading: '/ˈriː.zən.ə.bli/', meaning: 'khá, hợp lý' }] },
            { id: 4, start: 112, end: 120, ja: 'It takes roughly twenty hours of focused, deliberate practice to go from knowing nothing to performing noticeably well.', vi: 'Chỉ cần khoảng 20 giờ luyện tập tập trung, có chủ đích để đi từ con số 0 đến làm tốt rõ rệt.', keywords: [{ word: 'deliberate', reading: '/dɪˈlɪb.ər.ət/', meaning: 'có chủ đích, thận trọng' }] },
            { id: 5, start: 185, end: 193, ja: 'First, deconstruct the skill into smaller sub-skills so you can focus on the most important parts.', vi: 'Đầu tiên, hãy tách nhỏ kỹ năng thành các tiểu kỹ năng để tập trung vào phần quan trọng nhất.', keywords: [{ word: 'deconstruct', reading: '/ˌdiː.kənˈstrʌkt/', meaning: 'phân tách cấu trúc' }] },
            { id: 6, start: 230, end: 238, ja: 'Second, learn just enough to self-correct while you practice instead of procrastinating.', vi: 'Thứ hai, chỉ cần học vừa đủ để tự sửa lỗi khi thực hành thay vì trì hoãn.', keywords: [{ word: 'procrastinate', reading: '/prəˈkræs.tɪ.neɪt/', meaning: 'trì hoãn' }] },
            { id: 7, start: 270, end: 278, ja: 'Third, remove physical and digital distractions so your attention stays completely locked in.', vi: 'Thứ ba, loại bỏ các yếu tố gây xao nhãng để sự tập trung của bạn được giữ trọn vẹn.', keywords: [{ word: 'distraction', reading: '/dɪˈstræk.ʃən/', meaning: 'sự xao nhãng' }] },
            { id: 8, start: 315, end: 323, ja: 'The major barrier to learning something new is not intellectual; it is emotional.', vi: 'Rào cản lớn nhất khi học điều mới không phải là trí tuệ; mà là cảm xúc.', keywords: [{ word: 'barrier', reading: '/ˈbær.i.ər/', meaning: 'rào cản' }, { word: 'intellectual', reading: '/ˌɪn.təlˈek.tʃu.əl/', meaning: 'thuộc trí tuệ' }] }
        ]
    },
    {
        id: 'en_seed_ted_speak_listen',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'eIho2S0ZahI',
        title: 'How to speak so that people want to listen (Julian Treasure)',
        titleVi: 'Cách nói chuyện để người khác muốn lắng nghe (Giọng Anh - UK)',
        channelTitle: 'TED',
        level: 'IELTS',
        category: 'ielts_speaking',
        description: 'Giọng Anh chuẩn (Received Pronunciation - UK) rất rõ nét, giàu từ vựng C1 giúp luyện shadowing ngữ điệu IELTS Speaking & Listening.',
        thumbnail: 'https://img.youtube.com/vi/eIho2S0ZahI/hqdefault.jpg',
        duration: 598,
        subtitles: [
            { id: 1, start: 12, end: 20, ja: 'The human voice is the instrument we all play. It is the most powerful sound in the world.', vi: 'Giọng nói con người là nhạc cụ tất cả chúng ta đều chơi. Đó là âm thanh mạnh mẽ nhất thế giới.', keywords: [{ word: 'instrument', reading: '/ˈɪn.strə.mənt/', meaning: 'nhạc cụ, công cụ' }] },
            { id: 2, start: 48, end: 57, ja: 'There are seven deadly habits of speaking that make people stop listening to you immediately.', vi: 'Có bảy thói quen nói chuyện tai hại khiến người khác ngừng lắng nghe bạn ngay lập tức.', keywords: [{ word: 'habit', reading: '/ˈhæb.ɪt/', meaning: 'thói quen' }] },
            { id: 3, start: 96, end: 105, ja: 'Gossip, judging, negativity, and making excuses all undermine your credibility as a speaker.', vi: 'Buôn chuyện, phán xét, tiêu cực và viện cớ đều làm suy giảm uy tín của bạn với tư cách người nói.', keywords: [{ word: 'undermine', reading: '/ˌʌn.dəˈmaɪn/', meaning: 'làm suy yếu' }, { word: 'credibility', reading: '/ˌkred.əˈbɪl.ə.ti/', meaning: 'độ tin cậy, uy tín' }] },
            { id: 4, start: 175, end: 184, ja: 'To make your speech powerful, stand on four cornerstones: honesty, authenticity, integrity, and love.', vi: 'Để lời nói có sức nặng, hãy dựa trên bốn trụ cột: trung thực, chân thật, chính trực và thiện chí.', keywords: [{ word: 'authenticity', reading: '/ˌɔː.θenˈtɪs.ə.ti/', meaning: 'tính chân thật' }, { word: 'integrity', reading: '/ɪnˈteɡ.rə.ti/', meaning: 'sự chính trực' }] },
            { id: 5, start: 265, end: 274, ja: 'Notice how pace, pitch, and deliberate silence can emphasize your key arguments.', vi: 'Hãy chú ý cách tốc độ, cao độ và khoảng lặng có chủ đích có thể nhấn mạnh luận điểm chính.', keywords: [{ word: 'emphasize', reading: '/ˈem.fə.saɪz/', meaning: 'nhấn mạnh' }] },
            { id: 6, start: 350, end: 360, ja: 'Before any important presentation or interview, take two minutes to warm up your voice.', vi: 'Trước bất kỳ buổi thuyết trình hay phỏng vấn quan trọng nào, hãy dành hai phút khởi động giọng nói.', keywords: [{ word: 'presentation', reading: '/ˌprez.ənˈteɪ.ʃən/', meaning: 'bài thuyết trình' }] }
        ]
    },
    {
        id: 'en_seed_business_habits',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'PZ7lDrwYdZc',
        title: 'Atomic Habits — Workplace Productivity & Systems Summary',
        titleVi: 'Thói quen nguyên tử — Hiệu suất làm việc & Từ vựng TOEIC Công sở',
        channelTitle: 'Escaping Ordinary',
        level: 'TOEIC',
        category: 'toeic_business',
        description: 'Tóm tắt rõ ràng với mật độ từ vựng công sở & quản trị cao (strategy, consistent, outcome, allocate, benchmark) chuẩn phong cách TOEIC 750+.',
        thumbnail: 'https://img.youtube.com/vi/PZ7lDrwYdZc/hqdefault.jpg',
        duration: 1690,
        subtitles: [
            { id: 1, start: 18, end: 26, ja: 'If you get just one percent better each day for a year, you will end up thirty-seven times better.', vi: 'Nếu bạn chỉ tốt hơn 1% mỗi ngày trong một năm, cuối cùng bạn sẽ tiến bộ gấp 37 lần.', keywords: [{ word: 'end up', reading: '/end ʌp/', meaning: 'rốt cuộc đạt tới' }] },
            { id: 2, start: 65, end: 74, ja: 'Habits are the compound interest of self-improvement in both career and personal growth.', vi: 'Thói quen chính là lãi kép của việc phát triển bản thân trong cả sự nghiệp lẫn đời sống.', keywords: [{ word: 'compound interest', reading: '/ˌkɒm.paʊnd ˈɪn.trəst/', meaning: 'lãi kép' }] },
            { id: 3, start: 120, end: 129, ja: 'Successful organizations do not just set ambitious goals; they design reliable daily systems.', vi: 'Các tổ chức thành công không chỉ đặt mục tiêu tham vọng; họ thiết kế những hệ thống vận hành đáng tin cậy.', keywords: [{ word: 'ambitious', reading: '/æmˈbɪʃ.əs/', meaning: 'tham vọng' }, { word: 'reliable', reading: '/rɪˈlaɪ.ə.bəl/', meaning: 'đáng tin cậy' }] },
            { id: 4, start: 210, end: 219, ja: 'Make the right workflow obvious, attractive, easy to execute, and immediately satisfying.', vi: 'Hãy làm cho quy trình làm việc đúng trở nên rõ ràng, hấp dẫn, dễ thực thi và thỏa mãn ngay lập tức.', keywords: [{ word: 'execute', reading: '/ˈek.sɪ.kjuːt/', meaning: 'thực thi' }] },
            { id: 5, start: 300, end: 309, ja: 'Track your measurable progress consistently so small setbacks never derail your schedule.', vi: 'Theo dõi tiến độ đo lường được một cách nhất quán để những trở ngại nhỏ không làm chệch lịch trình.', keywords: [{ word: 'measurable', reading: '/ˈmeʒ.ər.ə.bəl/', meaning: 'có thể đo lường' }, { word: 'consistent', reading: '/kənˈsɪs.tənt/', meaning: 'nhất quán' }] }
        ]
    },
    {
        id: 'en_seed_ted_procrastinator',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'arj7oStGLkU',
        title: 'Inside the mind of a master procrastinator (Tim Urban)',
        titleVi: 'Bên trong tâm trí người trì hoãn (TED — Hài hước & Tự nhiên)',
        channelTitle: 'TED',
        level: 'B2',
        category: 'daily_en',
        description: 'Một trong những bài nói TED nổi tiếng nhất thế giới — giọng Mỹ rõ, nhiều cụm từ giao tiếp đời thường và thành ngữ IELTS Speaking.',
        thumbnail: 'https://img.youtube.com/vi/arj7oStGLkU/hqdefault.jpg',
        duration: 844,
        subtitles: [
            { id: 1, start: 15, end: 23, ja: 'In college, I was a government major, which meant I had to write a lot of papers.', vi: 'Ở đại học, tôi học chuyên ngành chính trị học, nghĩa là phải viết rất nhiều bài luận.', keywords: [{ word: 'major', reading: '/ˈmeɪ.dʒər/', meaning: 'chuyên ngành đại học' }] },
            { id: 2, start: 68, end: 76, ja: 'My plan was always to start slowly and steadily build momentum toward the deadline.', vi: 'Kế hoạch của tôi luôn là bắt đầu từ từ và đều đặn tạo đà hướng tới hạn chót.', keywords: [{ word: 'momentum', reading: '/məʊˈmen.təm/', meaning: 'đà tiến triển' }] },
            { id: 3, start: 145, end: 154, ja: 'Inside the procrastinator’s brain, the Instant Gratification Monkey constantly grabs the wheel.', vi: 'Trong não người trì hoãn, Chú khỉ Thỏa mãn Tức thì liên tục giành lấy tay lái.', keywords: [{ word: 'gratification', reading: '/ˌɡræt.ɪ.fɪˈkeɪ.ʃən/', meaning: 'sự thỏa mãn' }] },
            { id: 4, start: 260, end: 269, ja: 'The Panic Monster is dormant most of the time, but wakes up suddenly when a deadline gets too close.', vi: 'Quái vật Hoảng loạn ngủ yên phần lớn thời gian nhưng tỉnh dậy đột ngột khi hạn chót sát nút.', keywords: [{ word: 'dormant', reading: '/ˈdɔː.mənt/', meaning: 'ngủ yên, tạm ngừng hoạt động' }] },
            { id: 5, start: 420, end: 429, ja: 'Long-term procrastination happens in areas of life where there is no external deadline at all.', vi: 'Sự trì hoãn dài hạn xảy ra ở những lĩnh vực cuộc sống vốn không có hạn chót bên ngoài nào cả.', keywords: [{ word: 'external', reading: '/ɪkˈstɜː.nəl/', meaning: 'bên ngoài' }] }
        ]
    },
    {
        id: 'en_seed_ted_grit',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'H14bBuluwB8',
        title: 'Grit: The power of passion and perseverance (Angela Lee Duckworth)',
        titleVi: 'Bền bỉ: Sức mạnh của đam mê và nghị lực (TED — IELTS Education)',
        channelTitle: 'TED',
        level: 'IELTS',
        category: 'ted_academic',
        description: 'Bài diễn thuyết 6 phút cô đọng, giàu từ vựng học thuật giáo dục & tâm lý (perseverance, stamina, predictor, longitudinal) — cực chuẩn cho IELTS Band 7.5+.',
        thumbnail: 'https://img.youtube.com/vi/H14bBuluwB8/hqdefault.jpg',
        duration: 373,
        subtitles: [
            { id: 1, start: 14, end: 23, ja: 'When I was twenty-seven years old, I left a very demanding job in management consulting.', vi: 'Khi 27 tuổi, tôi rời bỏ một công việc rất áp lực trong lĩnh vực tư vấn quản trị.', keywords: [{ word: 'demanding', reading: '/dɪˈmɑːn.dɪŋ/', meaning: 'đòi hỏi cao, áp lực' }] },
            { id: 2, start: 62, end: 71, ja: 'What struck me was that IQ was not the only difference between my best and worst students.', vi: 'Điều khiến tôi bất ngờ là IQ không phải khác biệt duy nhất giữa học sinh giỏi nhất và yếu nhất.', keywords: [{ word: 'strike', reading: '/straɪk/', meaning: 'gây ấn tượng mạnh' }] },
            { id: 3, start: 138, end: 147, ja: 'In every single setting, one characteristic emerged as a significant predictor of success: grit.', vi: 'Trong mọi môi trường, một phẩm chất nổi lên như yếu tố dự báo thành công quan trọng: sự bền bỉ.', keywords: [{ word: 'predictor', reading: '/prɪˈdɪk.tər/', meaning: 'yếu tố dự báo' }] },
            { id: 4, start: 192, end: 201, ja: 'Grit is passion and perseverance for very long-term goals; living life like a marathon, not a sprint.', vi: 'Grit là đam mê và kiên trì cho các mục tiêu rất dài hạn; sống như chạy marathon chứ không phải chạy nước rút.', keywords: [{ word: 'perseverance', reading: '/ˌpɜː.sɪˈvɪə.rəns/', meaning: 'sự kiên trì bền bỉ' }] },
            { id: 5, start: 285, end: 294, ja: 'The ability to learn is not fixed; it can change with your effort and willingness to fail.', vi: 'Khả năng học hỏi không cố định; nó thay đổi theo nỗ lực và sự sẵn sàng đối mặt thất bại.', keywords: [{ word: 'willingness', reading: '/ˈwɪl.ɪŋ.nəs/', meaning: 'sự sẵn lòng' }] }
        ]
    },
    {
        id: 'en_seed_ted_sleep',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: '5MuIMqhT8DM',
        title: 'Sleep is your superpower (Matt Walker)',
        titleVi: 'Giấc ngủ là siêu năng lực của bạn (Giọng Anh UK — IELTS Health)',
        channelTitle: 'TED',
        level: 'C1',
        category: 'ted_academic',
        description: 'Giáo sư khoa học thần kinh người Anh nói rõ ràng, giàu thuật ngữ y sinh & sức khỏe (immune system, consolidate, deficit) — rất sát IELTS Reading & Listening S4.',
        thumbnail: 'https://img.youtube.com/vi/5MuIMqhT8DM/hqdefault.jpg',
        duration: 1158,
        subtitles: [
            { id: 1, start: 22, end: 31, ja: 'You need sleep after learning to essentially hit the save button on those new memories.', vi: 'Bạn cần giấc ngủ sau khi học để nhấn nút lưu lại những ký ức mới đó.', keywords: [{ word: 'essentially', reading: '/ɪˈsen.ʃəl.i/', meaning: 'về cơ bản' }] },
            { id: 2, start: 85, end: 94, ja: 'Participants who were sleep-deprived showed a forty percent deficit in their ability to make new memories.', vi: 'Những người tham gia thiếu ngủ cho thấy mức suy giảm 40% khả năng tạo ký ức mới.', keywords: [{ word: 'sleep-deprived', reading: '/sliːp dɪˈpraɪvd/', meaning: 'thiếu ngủ' }, { word: 'deficit', reading: '/ˈdef.ɪ.sɪt/', meaning: 'sự thiếu hụt' }] },
            { id: 3, start: 190, end: 199, ja: 'Regularity is king: go to bed at the same time and wake up at the same time every day.', vi: 'Sự đều đặn là vua: hãy đi ngủ và thức dậy vào cùng một khung giờ mỗi ngày.', keywords: [{ word: 'regularity', reading: '/ˌreɡ.jəˈlær.ə.ti/', meaning: 'tính đều đặn' }] },
            { id: 4, start: 340, end: 349, ja: 'Sleep is not an optional lifestyle luxury; it is a non-negotiable biological necessity.', vi: 'Giấc ngủ không phải món xa xỉ tùy chọn; đó là nhu cầu sinh học không thể thương lượng.', keywords: [{ word: 'non-negotiable', reading: '/ˌnɒn.nɪˈɡəʊ.ʃə.bəl/', meaning: 'không thể thương lượng' }] }
        ]
    },
    {
        id: 'en_seed_ted_great_leaders',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'qp0HIF3SfI4',
        title: 'How great leaders inspire action (Simon Sinek)',
        titleVi: 'Cách các nhà lãnh đạo truyền cảm hứng (TOEIC Business & Management)',
        channelTitle: 'TED',
        level: 'TOEIC',
        category: 'toeic_business',
        description: 'Bài nói kinh điển về chiến lược kinh doanh & tiếp thị ("Start with Why"), luyện nghe giọng Anh-Mỹ chuẩn thuyết trình doanh nghiệp.',
        thumbnail: 'https://img.youtube.com/vi/qp0HIF3SfI4/hqdefault.jpg',
        duration: 1084,
        subtitles: [
            { id: 1, start: 30, end: 39, ja: 'Every single organization on the planet knows what they do, one hundred percent.', vi: 'Mọi tổ chức trên hành tinh đều biết rõ họ đang làm sản phẩm gì, 100%.', keywords: [{ word: 'organization', reading: '/ˌɔː.ɡən.aɪˈzeɪ.ʃən/', meaning: 'tổ chức, doanh nghiệp' }] },
            { id: 2, start: 110, end: 119, ja: 'Very few people or companies can clearly articulate why they do what they do.', vi: 'Rất ít cá nhân hay công ty có thể diễn đạt rõ ràng lý do họ làm công việc đó.', keywords: [{ word: 'articulate', reading: '/ɑːˈtɪk.jə.leɪt/', meaning: 'diễn đạt mạch lạc' }] },
            { id: 3, start: 215, end: 224, ja: 'People do not buy what you do; they buy why you do it.', vi: 'Khách hàng không mua thứ bạn làm; họ mua lý do đằng sau việc bạn làm.', keywords: [{ word: 'inspire', reading: '/ɪnˈspaɪər/', meaning: 'truyền cảm hứng' }] },
            { id: 4, start: 340, end: 349, ja: 'The goal is not to do business with everybody who needs what you have, but with those who share your values.', vi: 'Mục tiêu không phải kinh doanh với mọi người cần hàng của bạn, mà với những người cùng giá trị.', keywords: [{ word: 'value', reading: '/ˈvæl.juː/', meaning: 'giá trị cốt lõi' }] }
        ]
    },
    {
        id: 'en_seed_ted_body_language',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'Ks-_Mh1QhMc',
        title: 'Your body language may shape who you are (Amy Cuddy)',
        titleVi: 'Ngôn ngữ cơ thể & Sự tự tin khi Phỏng vấn (IELTS Speaking & Career)',
        channelTitle: 'TED',
        level: 'B2',
        category: 'ielts_speaking',
        description: 'Phân tích cách giao tiếp phi ngôn ngữ giúp tự tin trong phỏng vấn việc làm và phòng thi IELTS Speaking trực tiếp.',
        thumbnail: 'https://img.youtube.com/vi/Ks-_Mh1QhMc/hqdefault.jpg',
        duration: 1262,
        subtitles: [
            { id: 1, start: 40, end: 49, ja: 'We make sweeping judgments and inferences from body language in just a few seconds.', vi: 'Chúng ta đưa ra những phán đoán và suy luận nhanh chóng từ ngôn ngữ cơ thể chỉ trong vài giây.', keywords: [{ word: 'inference', reading: '/ˈɪn.fər.əns/', meaning: 'sự suy luận' }] },
            { id: 2, start: 155, end: 164, ja: 'Those impressions can predict really meaningful life outcomes, like who we hire or promote.', vi: 'Những ấn tượng đó có thể dự báo kết quả quan trọng như ai được tuyển dụng hoặc thăng chức.', keywords: [{ word: 'outcome', reading: '/ˈaʊt.kʌm/', meaning: 'kết quả' }] },
            { id: 3, start: 295, end: 304, ja: 'Before you walk into the next stressful evaluative situation, spend two minutes adjusting your posture.', vi: 'Trước khi bước vào tình huống đánh giá căng thẳng tiếp theo, hãy dành hai phút chỉnh lại tư thế.', keywords: [{ word: 'posture', reading: '/ˈpɒs.tʃər/', meaning: 'tư thế cơ thể' }] },
            { id: 4, start: 460, end: 469, ja: 'Tiny tweaks in how you carry yourself can lead to big changes in confidence and presence.', vi: 'Những điều chỉnh nhỏ trong phong thái có thể tạo thay đổi lớn về sự tự tin và thần thái.', keywords: [{ word: 'tweak', reading: '/twiːk/', meaning: 'điều chỉnh nhỏ' }] }
        ]
    },
    {
        id: 'en_seed_ted_10_conversations',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'R1vskiVDwl4',
        title: '10 ways to have a better conversation (Celeste Headlee)',
        titleVi: '10 cách giao tiếp cuốn hút hơn (Luyện Speaking & Phản xạ hàng ngày)',
        channelTitle: 'TED',
        level: 'B1',
        category: 'daily_en',
        description: 'Phát âm Mỹ rõ ràng, câu ngắn súc tích, dễ shadowing theo từng câu — tuyệt vời cho trình độ B1–B2 luyện phản xạ nói tự nhiên.',
        thumbnail: 'https://img.youtube.com/vi/R1vskiVDwl4/hqdefault.jpg',
        duration: 704,
        subtitles: [
            { id: 1, start: 25, end: 33, ja: 'Do not multitask when someone is talking to you; stay genuinely present in that moment.', vi: 'Đừng làm nhiều việc cùng lúc khi ai đó đang nói chuyện với bạn; hãy thực sự hiện diện lúc đó.', keywords: [{ word: 'multitask', reading: '/ˌmʌl.tiˈtɑːsk/', meaning: 'làm đa nhiệm' }] },
            { id: 2, start: 120, end: 129, ja: 'Use open-ended questions starting with who, what, when, where, why, or how.', vi: 'Hãy dùng câu hỏi mở bắt đầu bằng ai, cái gì, khi nào, ở đâu, tại sao hoặc như thế nào.', keywords: [{ word: 'open-ended', reading: '/ˌəʊ.pənˈen.dɪd/', meaning: 'mở, không gò bó đáp án' }] },
            { id: 3, start: 230, end: 239, ja: 'If you do not know something, simply say that you do not know and stay curious.', vi: 'Nếu bạn không biết điều gì, cứ nói thẳng là không biết và giữ sự tò mò học hỏi.', keywords: [{ word: 'curious', reading: '/ˈkjʊə.ri.əs/', meaning: 'tò mò, ham hiểu biết' }] },
            { id: 4, start: 380, end: 389, ja: 'Listen with the sincere intention to understand, not merely to wait for your turn to reply.', vi: 'Hãy lắng nghe với ý định chân thành để thấu hiểu, không chỉ chờ đến lượt mình đáp lại.', keywords: [{ word: 'sincere', reading: '/sɪnˈsɪər/', meaning: 'chân thành' }] }
        ]
    },
    {
        id: 'en_seed_ted_climate_cities',
        targetLanguage: 'en',
        videoType: 'youtube',
        sourceType: 'youtube',
        youtubeId: 'B2b9H_5kM54',
        title: 'How to make cities greener, cleaner and more livable (TED-Ed)',
        titleVi: 'Kiến tạo đô thị xanh & bền vững (TED-Ed — Chuẩn IELTS Writing & Speaking)',
        channelTitle: 'TED-Ed',
        level: 'A2',
        category: 'ielts_speaking',
        description: 'Video hoạt họa TED-Ed tốc độ vừa phải, câu cú mạch lạc giúp người học A2–B2 nắm trọn từ vựng tủ về Urbanization & Green Infrastructure.',
        thumbnail: 'https://img.youtube.com/vi/B2b9H_5kM54/hqdefault.jpg',
        duration: 315,
        subtitles: [
            { id: 1, start: 10, end: 18, ja: 'More than half of the global population now lives in rapidly growing urban areas.', vi: 'Hơn một nửa dân số toàn cầu hiện sinh sống tại các khu đô thị đang phát triển nhanh.', keywords: [{ word: 'urban', reading: '/ˈɜː.bən/', meaning: 'thuộc đô thị' }] },
            { id: 2, start: 55, end: 64, ja: 'Expanding reliable public transit cuts traffic congestion and improves air quality for everyone.', vi: 'Mở rộng giao thông công cộng đáng tin cậy giúp giảm tắc đường và cải thiện chất lượng không khí.', keywords: [{ word: 'congestion', reading: '/kənˈdʒes.tʃən/', meaning: 'sự tắc nghẽn' }] },
            { id: 3, start: 120, end: 129, ja: 'Planting street trees and rooftop gardens cools down neighborhoods during extreme summer heatwaves.', vi: 'Trồng cây đường phố và vườn trên mái giúp làm mát khu dân cư trong các đợt nắng nóng cực đoan.', keywords: [{ word: 'heatwave', reading: '/ˈhiːt.weɪv/', meaning: 'đợt nắng nóng' }] },
            { id: 4, start: 210, end: 219, ja: 'Sustainable urban planning turns crowded cities into healthy, vibrant communities for future generations.', vi: 'Quy hoạch đô thị bền vững biến các thành phố đông đúc thành cộng đồng khỏe mạnh, sống động cho tương lai.', keywords: [{ word: 'sustainable', reading: '/səˈsteɪ.nə.bəl/', meaning: 'bền vững' }, { word: 'vibrant', reading: '/ˈvaɪ.brənt/', meaning: 'sống động' }] }
        ]
    }
];

