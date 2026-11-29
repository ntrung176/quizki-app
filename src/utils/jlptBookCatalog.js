/**
 * Canonical JLPT Textbook & Practice Book Catalog.
 * Pure ES module (shared between React UI, jlptDataService runtime normalization, and Node data build scripts).
 * - Removes generic "Quizki" branding in favor of authentic, clear textbook titles.
 * - Maps every book accurately to its empirically verified skill category:
 *   'reading' | 'grammar' | 'vocabulary' | 'kanji' | 'full'
 */

export const JLPT_SKILL_CATEGORIES = [
    {
        id: 'reading',
        label: 'Đọc hiểu',
        fullLabel: 'Đọc hiểu (Dokkai)',
        sectionTitle: 'Đọc hiểu (読解)',
        desc: 'Đoản văn, Trung văn, Trường văn & Tìm kiếm thông tin'
    },
    {
        id: 'grammar',
        label: 'Ngữ pháp',
        fullLabel: 'Ngữ pháp (Bunpou)',
        sectionTitle: 'Ngữ pháp (文法)',
        desc: 'Mẫu câu ngữ pháp, trợ từ, sắp xếp câu (★) & ngữ pháp đoạn văn'
    },
    {
        id: 'vocabulary',
        label: 'Từ vựng',
        fullLabel: 'Từ vựng & Moji-Goi',
        sectionTitle: 'Từ vựng & Chữ Hán (文字・語彙)',
        desc: 'Từ vựng theo ngữ cảnh, đồng nghĩa, cách dùng từ & tổng ôn Moji-Goi'
    },
    {
        id: 'kanji',
        label: 'Chữ Hán',
        fullLabel: 'Chữ Hán (Kanji)',
        sectionTitle: 'Chữ Hán (漢字)',
        desc: 'Chuyên luyện cách đọc & nhận diện Chữ Hán chuẩn JLPT'
    },
    {
        id: 'full',
        label: 'Tổng hợp',
        fullLabel: 'Tổng hợp nhiều kỹ năng',
        sectionTitle: 'Tổng hợp (言語知識・読解)',
        desc: 'Lộ trình & bộ đề kết hợp Chữ Hán, Từ vựng, Ngữ pháp và Đọc hiểu'
    }
];

export const SKILL_SECTION_TITLE_MAP = Object.fromEntries(
    JLPT_SKILL_CATEGORIES.map((c) => [c.id, c.sectionTitle])
);

/**
 * Empirically verified catalog of all 88 built-in JLPT textbooks/curricula across N5–N1.
 */
export const JLPT_BOOK_CATALOG = {
    // ── N5 ───────────────────────────────────────────────────────────────────
    'quizki-jlpt-roadmap-n5': {
        title: 'Luyện Đọc Hiểu Theo Giáo Trình N5',
        skillType: 'reading',
        subtitle: '25 bài đọc hiểu bám sát lộ trình Minna no Nihongo I (Bài 1–25)'
    },
    'quizki-jlpt-worksheet-n5': {
        title: 'Bài Tập Tổng Hợp Theo Giáo Trình N5',
        skillType: 'full',
        subtitle: 'Bài tập Chữ Hán, Từ vựng & Ngữ pháp theo lộ trình N5 (Bài 1–25)'
    },

    // ── N4 ───────────────────────────────────────────────────────────────────
    'quizki-jlpt-roadmap-n4': {
        title: 'Luyện Đọc Hiểu Theo Giáo Trình N4',
        skillType: 'reading',
        subtitle: '25 bài đọc hiểu bám sát lộ trình Minna no Nihongo II (Bài 26–50)'
    },
    'quizki-jlpt-worksheet-n4': {
        title: 'Bài Tập Tổng Hợp Theo Giáo Trình N4',
        skillType: 'full',
        subtitle: 'Bài tập Chữ Hán, Từ vựng & Ngữ pháp theo lộ trình N4 (Bài 26–50)'
    },
    'luyenthi_dochieu_n4': {
        title: 'Tuyển Tập 300+ Bài Đọc Hiểu JLPT N4',
        skillType: 'reading',
        subtitle: 'Kho bài đọc hiểu Đoản văn, Trung văn & Tìm thông tin thực chiến N4'
    },
    'speeddoc_n4': {
        title: 'Speed Master Đọc Hiểu N4 (スピードマスター読解)',
        skillType: 'reading',
        subtitle: 'Luyện đọc hiểu tăng tốc theo dạng bài chuẩn đề thi JLPT N4'
    },
    '55cong_n4': {
        title: '55+ Đọc Hiểu JLPT N4 (読解55+)',
        skillType: 'reading',
        subtitle: '50 bài đọc hiểu tuyển chọn từ giáo trình Dokkai 55+ N4'
    },
    '2026_bunpou_n4': {
        title: 'Luyện Thi Ngữ Pháp Thực Chiến N4',
        skillType: 'grammar',
        subtitle: 'Trắc nghiệm trợ từ, chia thể & mẫu câu ngữ pháp cốt lõi N4'
    },
    'pointvp_n4': {
        title: 'Point & Practice Ngữ Pháp N4 (ポイント&プラクティス文法)',
        skillType: 'grammar',
        subtitle: 'Luyện chọn ngữ pháp & sắp xếp câu (★) trọng tâm N4'
    },
    'speedvp_n4': {
        title: 'Speed Master Ngữ Pháp N4 (スピードマスター文法)',
        skillType: 'grammar',
        subtitle: 'Hệ thống mẫu ngữ pháp & trắc nghiệm phản xạ nhanh N4'
    },
    '2026_mojigoi_n4': {
        title: 'Tổng Ôn Từ Vựng & Chữ Hán N4 (文字・語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện Cách đọc Kanji, Chọn chữ Hán & Điền từ vựng theo ngữ cảnh N4'
    },
    'pointmoji_n4': {
        title: 'Point & Practice Từ Vựng & Chữ Hán N4 (ポイント&プラクティス)',
        skillType: 'vocabulary',
        subtitle: 'Luyện chữ Hán, điền từ & cách dùng từ trọng tâm N4'
    },
    'speedgoi_n4': {
        title: 'Speed Master Từ Vựng N4 (スピードマスター語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện từ vựng, chữ Hán & cách dùng từ theo chủ đề N4'
    },
    'chokuzen_n4': {
        title: 'Chokuzen Taisaku N4 — Ôn Thi Cấp Tốc (直前対策)',
        skillType: 'full',
        subtitle: 'Tổng ôn cấp tốc Chữ Hán, Từ vựng & Ngữ pháp trước kỳ thi N4'
    },
    'goukaku2_n4': {
        title: 'Goukaku Dekiru N4 — Luyện Đề Thi Đỗ (合格できる)',
        skillType: 'full',
        subtitle: 'Luyện tổng hợp Chữ Hán, Từ vựng, Ngữ pháp & Đọc hiểu N4'
    },
    'goukakumoshi1_n4': {
        title: 'Goukaku Moshi N4 — Bộ Đề Mô Phỏng 1 (合格模試)',
        skillType: 'full',
        subtitle: 'Đề thi thử mô phỏng số 1: Chữ Hán · Từ vựng · Ngữ pháp · Đọc hiểu N4'
    },
    'goukakumoshi2_n4': {
        title: 'Goukaku Moshi N4 — Bộ Đề Mô Phỏng 2 (合格模試)',
        skillType: 'full',
        subtitle: 'Đề thi thử mô phỏng số 2: Chữ Hán · Từ vựng · Ngữ pháp · Đọc hiểu N4'
    },
    'goukakumoshi3_n4': {
        title: 'Goukaku Moshi N4 — Bộ Đề Mô Phỏng 3 (合格模試)',
        skillType: 'full',
        subtitle: 'Đề thi thử mô phỏng số 3: Chữ Hán · Từ vựng · Ngữ pháp · Đọc hiểu N4'
    },
    'tanki2_n4': {
        title: 'Tanki Master JLPT N4 (短期マスター)',
        skillType: 'full',
        subtitle: 'Luyện đề ngắn hạn kết hợp Ngữ pháp, Sắp xếp câu (★) & Đọc hiểu N4'
    },

    // ── N3 ───────────────────────────────────────────────────────────────────
    'quizki-jlpt-roadmap-n3': {
        title: 'Luyện Đọc Hiểu Theo Giáo Trình N3',
        skillType: 'reading',
        subtitle: '38 bài đọc hiểu phân tích sâu cấu trúc câu theo lộ trình N3'
    },
    'quizki-jlpt-worksheet-n3': {
        title: 'Bài Tập Tổng Hợp Theo Giáo Trình N3',
        skillType: 'full',
        subtitle: 'Bài tập Chữ Hán, Từ vựng & Ngữ pháp theo lộ trình N3'
    },
    '6nd_dokkai_n3': {
        title: 'Đọc Hiểu N3 — Bộ 6 (Đoản · Trung · Trường Văn)',
        skillType: 'reading',
        subtitle: '95 bài đọc hiểu phân loại từ Đoản văn đến Tìm kiếm thông tin N3'
    },
    'speed_dokkai_n3': {
        title: 'Speed Master Đọc Hiểu N3 (スピードマスター読解)',
        skillType: 'reading',
        subtitle: 'Luyện đọc hiểu tốc độ theo từng dạng câu hỏi chuẩn JLPT N3'
    },
    '115dokkai_choubun_n3': {
        title: '115 Bài Đọc Hiểu N3 — Trung & Trường Văn',
        skillType: 'reading',
        subtitle: 'Chuyên luyện Trung văn, Trường văn & Tìm kiếm thông tin N3'
    },
    '115dokkai_tanbun_n3': {
        title: '115 Bài Đọc Hiểu N3 — Đoản Văn',
        skillType: 'reading',
        subtitle: '50 bài đọc hiểu Đoản văn súc tích chuẩn đề thi JLPT N3'
    },
    '55new_n3': {
        title: '55+ Đọc Hiểu N3 — Bản Mới (新・読解55+)',
        skillType: 'reading',
        subtitle: 'Đọc hiểu Đoản văn, Trung văn, Trường văn & Tìm thông tin N3'
    },
    '8nd_dokkai_n3': {
        title: 'Đọc Hiểu N3 — Bộ 8 (Luyện Đọc & Mini Test)',
        skillType: 'reading',
        subtitle: '48 bài đọc hiểu theo từng mức độ kèm bài kiểm tra cuối bộ N3'
    },
    'tw6kai_dokkai_n3': {
        title: 'Tuyển Tập Đọc Hiểu 6-Kai N3',
        skillType: 'reading',
        subtitle: '48 bài đọc hiểu Đoản văn, Trung văn & Thông tin thực chiến N3'
    },
    '2nd_dokkai_n3': {
        title: 'Đọc Hiểu N3 — Bộ 2 (5 Vòng Luyện Đề)',
        skillType: 'reading',
        subtitle: '40 bài đọc hiểu chia theo 5 vòng luyện đề (1回–5回) N3'
    },
    '4nd_dokkai_n3': {
        title: 'Đọc Hiểu N3 — Bộ 4 (Part 1–2 & Thi Thử)',
        skillType: 'reading',
        subtitle: '39 bài đọc hiểu chia theo Part kèm 2 đề thi thử đọc hiểu N3'
    },
    'drilldrill_dokkai_n3': {
        title: 'Drill & Drill Đọc Hiểu N3 (ドリル&ドリル読解)',
        skillType: 'reading',
        subtitle: '22 bài luyện đọc hiểu sát đề từ bộ giáo trình Drill & Drill N3'
    },
    '181_np_n3': {
        title: '181 Mẫu Ngữ Pháp N3 Thực Chiến',
        skillType: 'grammar',
        subtitle: 'Luyện ghi nhớ ý nghĩa & bài tập ứng dụng các mẫu ngữ pháp N3'
    },
    '900_bunpou_n3': {
        title: '900 Câu Ngữ Pháp N3 (Trợ Từ · Ngữ Pháp · Sắp Xếp ★)',
        skillType: 'grammar',
        subtitle: 'Luyện chuyên sâu Trợ từ, Chọn ngữ pháp & Sắp xếp câu (★) N3'
    },
    'point_vp_n3': {
        title: 'Point & Practice Ngữ Pháp N3 (ポイント&プラクティス文法)',
        skillType: 'grammar',
        subtitle: 'Lộ trình theo ngày luyện chọn ngữ pháp & sắp xếp câu N3'
    },
    'power_bunpou_n3': {
        title: 'Power Drill Ngữ Pháp N3 (パワードリル文法)',
        skillType: 'grammar',
        subtitle: 'Lộ trình 30 ngày luyện trọn 3 dạng Mondai Ngữ pháp N3'
    },
    'speed_kanji_n3': {
        title: 'Speed Master Chữ Hán N3 (スピードマスター漢字)',
        skillType: 'kanji',
        subtitle: 'Luyện phản xạ cách đọc & nhận diện Chữ Hán chuẩn N3'
    },
    '700_moji_n3': {
        title: '700 Câu Chữ Hán N3 (20 Ngày Luyện Kanji)',
        skillType: 'kanji',
        subtitle: 'Lộ trình 20 ngày × 35 câu luyện cách đọc & chọn Chữ Hán N3'
    },
    'power_mojigoi_n3': {
        title: 'Power Drill Từ Vựng & Chữ Hán N3 (パワードリル文字・語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện đủ Mondai 1–5 Moji-Goi & lộ trình 30 ngày tổng ôn N3'
    },
    '1200_moji_n3': {
        title: '1200 Câu Từ Vựng & Chữ Hán N3 (文字・語彙)',
        skillType: 'vocabulary',
        subtitle: 'Chia rõ Cách đọc Kanji, Chọn Kanji, Điền từ, Cận nghĩa & Cách dùng từ'
    },
    'point_goi_n3': {
        title: 'Point & Practice Từ Vựng N3 (ポイント&プラクティス語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện phân biệt từ vựng gần nghĩa & chữ Hán trọng tâm N3'
    },
    'toriaezu_goi_n3': {
        title: 'Toriaezu Từ Vựng & Chữ Hán N3 (10 Đề Cấp Tốc)',
        skillType: 'vocabulary',
        subtitle: '10 đề × 35 câu luyện phản xạ nhanh Chữ Hán & Từ vựng N3'
    },
    'chokuzen_n3': {
        title: 'Chokuzen Taisaku N3 — Ôn Thi Cấp Tốc (直前対策)',
        skillType: 'full',
        subtitle: 'Lộ trình tổng ôn cấp tốc Kanji, Từ vựng, Ngữ pháp & Đề kiểm tra N3'
    },
    '15day_n3': {
        title: '15 Ngày Chinh Phục JLPT N3 (15日で合格)',
        skillType: 'full',
        subtitle: 'Lộ trình 15 ngày: Kanji · Từ vựng · Ngữ pháp · Đề tổng hợp N3'
    },
    '20day_n3': {
        title: '20 Ngày Về Đích JLPT N3 (20日で合格)',
        skillType: 'full',
        subtitle: 'Luyện tổng hợp Chữ Hán, Từ vựng, Ngữ pháp & Sắp xếp câu (★) N3'
    },

    // ── N2 ───────────────────────────────────────────────────────────────────
    'quizki-jlpt-roadmap-n2': {
        title: 'Luyện Đọc Hiểu Theo Giáo Trình N2',
        skillType: 'reading',
        subtitle: '36 bài đọc hiểu phân tích sâu ngữ pháp theo lộ trình N2'
    },
    'quizki-jlpt-worksheet-n2': {
        title: 'Bài Tập Tổng Hợp Theo Giáo Trình N2',
        skillType: 'full',
        subtitle: 'Bài tập Chữ Hán, Từ vựng & Ngữ pháp theo lộ trình N2'
    },
    '6nd_dokkai_n2': {
        title: 'Đọc Hiểu N2 — Bộ 6 (Đoản · Trung · Tìm Thông Tin)',
        skillType: 'reading',
        subtitle: '58 bài đọc hiểu phân dạng đầy đủ theo chuẩn đề thi JLPT N2'
    },
    '1kaidokkai_n2': {
        title: '1-Kai Đọc Hiểu N2 (1回・読解)',
        skillType: 'reading',
        subtitle: '57 bài luyện đọc hiểu chuyên sâu N2'
    },
    '55cong_n2': {
        title: '55+ Đọc Hiểu JLPT N2 (読解55+)',
        skillType: 'reading',
        subtitle: '56 bài đọc hiểu Đoản văn, Trung văn, Chủ trương & Tìm thông tin N2'
    },
    '2nd_dokkai_n2': {
        title: 'Đọc Hiểu N2 — Bộ 2 (5 Vòng Luyện Đề)',
        skillType: 'reading',
        subtitle: '55 bài đọc hiểu chia theo 5 vòng luyện đề (1回–5回) N2'
    },
    '4nd_dokkai_n2': {
        title: 'Đọc Hiểu N2 — Bộ 4 (Part 1–2 & Thi Thử)',
        skillType: 'reading',
        subtitle: '46 bài đọc hiểu theo Part kèm 2 đề thi thử đọc hiểu N2'
    },
    'speed_dokkai_n2': {
        title: 'Speed Master Đọc Hiểu N2 (スピードマスター読解)',
        skillType: 'reading',
        subtitle: 'Luyện đọc hiểu tốc độ Đoản văn, Trung văn & Đề kiểm tra N2'
    },
    'drilldrill_dokkai_n2': {
        title: 'Drill & Drill Đọc Hiểu N2 (ドリル&ドリル読解)',
        skillType: 'reading',
        subtitle: '33 bài đọc hiểu Đoản văn, Trung văn & Tìm kiếm thông tin N2'
    },
    '55congnew_n2': {
        title: '55+ Đọc Hiểu N2 — Bản Mới (新・読解55+)',
        skillType: 'reading',
        subtitle: '26 bài đọc hiểu Đoản văn & Trường văn phiên bản cập nhật mới N2'
    },
    '1kaibunpou_n2': {
        title: '1-Kai Ngữ Pháp N2 (1回・文法)',
        skillType: 'grammar',
        subtitle: '121 bài luyện trọn Chọn ngữ pháp & Sắp xếp câu (★) N2'
    },
    '1000_bunpou_n2': {
        title: '1000 Câu Ngữ Pháp N2 (文法問題1000)',
        skillType: 'grammar',
        subtitle: 'Luyện nhận diện ý nghĩa mẫu câu, điền ngữ pháp & sắp xếp câu N2'
    },
    'power_bunpou_n2': {
        title: 'Power Drill Ngữ Pháp N2 (パワードリル文法)',
        skillType: 'grammar',
        subtitle: 'Luyện trọn Chọn ngữ pháp, Sắp xếp câu (★) & Ngữ pháp đoạn văn N2'
    },
    'day20bp_n2': {
        title: '20 Ngày Chinh Phục Ngữ Pháp N2 (20日で合格・文法)',
        skillType: 'grammar',
        subtitle: '50 bài (980 câu) luyện chuyên sâu Chọn ngữ pháp & Sắp xếp câu N2'
    },
    '181_np_n2': {
        title: '181 Mẫu Ngữ Pháp N2 Thực Chiến',
        skillType: 'grammar',
        subtitle: 'Luyện ghi nhớ ý nghĩa & bài tập ứng dụng ngữ pháp N2'
    },
    'korea15730_n2': {
        title: 'Tuyển Tập Ngữ Pháp Thực Chiến N2 (15730)',
        skillType: 'grammar',
        subtitle: '41 bài luyện ngữ pháp điền trống & sắp xếp câu (★) N2'
    },
    'speed_bunpou_n2': {
        title: 'Speed Master Ngữ Pháp N2 (スピードマスター文法)',
        skillType: 'grammar',
        subtitle: 'Hệ thống mẫu câu & bài tập trắc nghiệm ngữ pháp cấp tốc N2'
    },
    'speed_kanji_n2': {
        title: 'Speed Master Chữ Hán N2 (スピードマスター漢字)',
        skillType: 'kanji',
        subtitle: '63 bài luyện cách đọc & nhận diện Chữ Hán chuẩn N2'
    },
    '1kaikanji_n2': {
        title: '1-Kai Chữ Hán N2 (1回・漢字)',
        skillType: 'kanji',
        subtitle: '44 bài (784 câu) chuyên luyện đọc & viết Chữ Hán N2'
    },
    '1740_moji_n2': {
        title: '1740 Câu Từ Vựng & Chữ Hán N2 (文字・語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện đủ Cách đọc Kanji, Viết Kanji, Điền từ & Từ đồng nghĩa N2'
    },
    'power_moji_n2': {
        title: 'Power Drill Từ Vựng & Chữ Hán N2 (パワードリル文字・語彙)',
        skillType: 'vocabulary',
        subtitle: 'Luyện Chữ Hán, Điền từ & Cách dùng từ chuẩn đề thi N2'
    },
    'mimikara_n2': {
        title: 'Mimikara Oboeru Từ Vựng N2 (耳から覚える語彙)',
        skillType: 'vocabulary',
        subtitle: '58 bài (2.368 câu) luyện thuộc nghĩa & ứng dụng từ vựng N2'
    },
    'speed_goi_n2': {
        title: 'Speed Master Từ Vựng N2 (スピードマスター語彙)',
        skillType: 'vocabulary',
        subtitle: '58 bài luyện phản xạ chọn từ vựng theo ngữ cảnh N2'
    },
    '1kaigoi_n2': {
        title: '1-Kai Từ Vựng N2 (1回・語彙)',
        skillType: 'vocabulary',
        subtitle: '55 bài luyện điền từ, cận nghĩa & cách dùng từ N2'
    },
    '15day_n2': {
        title: '15 Ngày Chinh Phục JLPT N2 (15日で合格)',
        skillType: 'full',
        subtitle: 'Lộ trình 15 ngày: Kanji · Từ vựng · Ngữ pháp · Đề thi thử N2'
    },
    'chokuzen_n2': {
        title: 'Chokuzen Taisaku N2 — Ôn Thi Cấp Tốc (直前対策)',
        skillType: 'full',
        subtitle: 'Tổng ôn cấp tốc Chữ Hán, Từ vựng, Ngữ pháp & Đề tổng hợp N2'
    },

    // ── N1 ───────────────────────────────────────────────────────────────────
    'quizki-jlpt-roadmap-n1': {
        title: 'Luyện Đọc Hiểu Theo Giáo Trình N1',
        skillType: 'reading',
        subtitle: '24 bài đọc hiểu phân tích sắc thái ngữ pháp chuyên sâu N1'
    },
    'quizki-jlpt-worksheet-n1': {
        title: 'Bài Tập Tổng Hợp Theo Giáo Trình N1',
        skillType: 'full',
        subtitle: 'Bài tập Chữ Hán, Từ vựng & Ngữ pháp nâng cao theo lộ trình N1'
    },
    '1321bp_n1': {
        title: '1321 Câu Ngữ Pháp N1 Thực Chiến',
        skillType: 'grammar',
        subtitle: '62 bài (2.642 câu) luyện chọn mẫu câu ngữ pháp N1 chuyên sâu'
    },
    'speed_bunpou_n1': {
        title: 'Speed Master Ngữ Pháp N1 (スピードマスター文法)',
        skillType: 'grammar',
        subtitle: '61 bài luyện ngữ pháp & sắp xếp câu (★) cấp tốc N1'
    },
    'power_bunpou_n1': {
        title: 'Power Drill Ngữ Pháp N1 (パワードリル文法)',
        skillType: 'grammar',
        subtitle: '30 bài luyện chọn ngữ pháp & sắp xếp câu (★) chuẩn đề N1'
    },
    'reberu_bunpou_n1': {
        title: 'Level-betsu Ngữ Pháp N1 (レベル別文法)',
        skillType: 'grammar',
        subtitle: '12 bài luyện ngữ pháp & sắp xếp câu theo từng cấp độ khó N1'
    },
    'toribunpou_n1': {
        title: 'Toriaezu Ngữ Pháp N1 (とりあえず文法)',
        skillType: 'grammar',
        subtitle: '10 đề luyện nhanh mẫu ngữ pháp & sắp xếp câu trọng tâm N1'
    },
    'speed_kanji_n1': {
        title: 'Speed Master Chữ Hán N1 (スピードマスター漢字)',
        skillType: 'kanji',
        subtitle: '63 bài luyện cách đọc & nhận diện Chữ Hán chuẩn N1'
    },
    'tettei_moji_n1': {
        title: 'Tettei Drill Từ Vựng & Chữ Hán N1 (徹底ドリル文字・語彙)',
        skillType: 'vocabulary',
        subtitle: '103 bài luyện triệt để Cách đọc Kanji, Điền từ & Cận nghĩa N1'
    },
    '1696_moji_n1': {
        title: '1696 Câu Từ Vựng & Chữ Hán N1 (文字・語彙)',
        skillType: 'vocabulary',
        subtitle: '82 bài luyện đủ Kanji, Điền từ, Đồng nghĩa & Cách dùng từ N1'
    },
    'speed_goi_n1': {
        title: 'Speed Master Từ Vựng N1 (スピードマスター語彙)',
        skillType: 'vocabulary',
        subtitle: '81 bài luyện từ vựng & sắc thái biểu đạt cao cấp N1'
    },
    'patan_goi_n1': {
        title: 'Pattern-betsu Từ Vựng & Chữ Hán N1 (パターン別徹底ドリル)',
        skillType: 'vocabulary',
        subtitle: '57 bài luyện Chữ Hán, Từ đồng âm dị nghĩa & Cách dùng từ N1'
    },
    'power_moji_n1': {
        title: 'Power Drill Từ Vựng & Chữ Hán N1 (パワードリル文字・語彙)',
        skillType: 'vocabulary',
        subtitle: '51 bài luyện Chữ Hán, Điền từ & Cách dùng từ N1'
    },
    '486moji_n1': {
        title: '486 Câu Từ Vựng N1 (語彙486)',
        skillType: 'vocabulary',
        subtitle: '19 bài chuyên luyện chọn từ vựng theo ngữ cảnh N1'
    },
    'torimoji_n1': {
        title: 'Toriaezu Từ Vựng & Chữ Hán N1 (とりあえず文字・語彙)',
        skillType: 'vocabulary',
        subtitle: '10 đề luyện nhanh Chữ Hán & Từ vựng trọng tâm N1'
    },
    '20day_n1': {
        title: '20 Ngày Về Đích JLPT N1 (20日で合格)',
        skillType: 'full',
        subtitle: '45 bài tổng ôn Chữ Hán, Từ vựng, Ngữ pháp & Sắp xếp câu N1'
    },
    'chokuzen_n1': {
        title: 'Chokuzen Taisaku N1 — Ôn Thi Cấp Tốc (直前対策)',
        skillType: 'full',
        subtitle: '40 bài tổng ôn cấp tốc Chữ Hán, Từ vựng & Ngữ pháp N1'
    },
    '15day_n1': {
        title: '15 Ngày Chinh Phục JLPT N1 (15日で合格)',
        skillType: 'full',
        subtitle: 'Lộ trình 15 ngày: Chữ Hán · Từ vựng · Ngữ pháp N1'
    }
};

/**
 * Strips any legacy "Quizki" branding prefix from book or lesson titles.
 */
export const stripQuizkiPrefix = (text = '') => {
    return String(text || '')
        .replace(/^\s*Quizki\s*[·\-:–—]?\s*/i, '')
        .replace(/\bQuizki\s+/gi, '')
        .trim();
};

/**
 * Resolves the canonical book slug for a JLPT test object.
 */
export const extractCanonicalBookSlug = (test) => {
    if (!test) return '';
    if (test.bookSlug) return String(test.bookSlug).trim().toLowerCase();
    const id = String(test.id || '').trim().toLowerCase();
    return id
        .replace(/-b\d+$/i, '')
        .replace(/-t\d+$/i, '')
        .replace(/-\d+$/, '');
};

/**
 * Resolves clean textbook metadata (title, skillType, subtitle) from the canonical catalog
 * with safe fallback for custom admin-authored books.
 */
export const resolveCatalogBookInfo = (test) => {
    const lvl = String(test?.level || 'N3').toUpperCase().trim();
    const slug = extractCanonicalBookSlug(test);
    const catalogHit = JLPT_BOOK_CATALOG[slug];

    if (catalogHit) {
        return {
            key: `${lvl}-${slug}`,
            slug,
            level: lvl,
            title: catalogHit.title,
            skillType: catalogHit.skillType,
            subtitle: catalogHit.subtitle,
            sectionTitle: SKILL_SECTION_TITLE_MAP[catalogHit.skillType] || SKILL_SECTION_TITLE_MAP.full,
            isKnownBook: true
        };
    }

    const rawTitle = stripQuizkiPrefix(test?.bookTitle || '');
    const rawKey = slug || String(test?.id || 'custom').toLowerCase();

    let skillType = test?.skillType || '';
    if (!['reading', 'grammar', 'vocabulary', 'kanji', 'full'].includes(skillType)) {
        if (/dokkai|doc|reading|yomimono|55cong|55new/i.test(rawKey + ' ' + rawTitle)) skillType = 'reading';
        else if (/bunpou|grammar|np|vp|bp|ngữ pháp/i.test(rawKey + ' ' + rawTitle)) skillType = 'grammar';
        else if (/kanji|chữ hán/i.test(rawKey + ' ' + rawTitle)) skillType = 'kanji';
        else if (/moji|goi|vocab|từ vựng/i.test(rawKey + ' ' + rawTitle)) skillType = 'vocabulary';
        else skillType = 'full';
    }

    let title = rawTitle;
    if (!title) {
        if (skillType === 'reading') title = `Luyện Đọc Hiểu ${lvl}`;
        else if (skillType === 'grammar') title = `Luyện Ngữ Pháp ${lvl}`;
        else if (skillType === 'kanji') title = `Luyện Chữ Hán ${lvl}`;
        else if (skillType === 'vocabulary') title = `Luyện Từ Vựng ${lvl}`;
        else title = `Đề Luyện Tổng Hợp ${lvl}`;
    }

    return {
        key: `${lvl}-${rawKey}`,
        slug: rawKey,
        level: lvl,
        title,
        skillType,
        subtitle: test?.bookSubtitle || '',
        sectionTitle: SKILL_SECTION_TITLE_MAP[skillType] || SKILL_SECTION_TITLE_MAP.full,
        isKnownBook: false
    };
};

/**
 * Extracts a numeric lesson/test index for deterministic ascending sorting inside a book.
 */
export const extractLessonNumber = (test, fallbackIndex = 0) => {
    if (typeof test?.baiNumber === 'number' && Number.isFinite(test.baiNumber) && test.baiNumber > 0) {
        return test.baiNumber;
    }
    const id = String(test?.id || '');
    const idMatch = id.match(/(?:-b|-t|#)(\d+)$/i);
    if (idMatch) return parseInt(idMatch[1], 10);

    const title = String(test?.title || '');
    const titleMatch = title.match(/(?:Bài|Đề\s*số|Day|Ngày|#)\s*0*(\d+)/i);
    if (titleMatch) return parseInt(titleMatch[1], 10);

    return fallbackIndex + 1;
};

/**
 * Produces a clean, non-redundant headline for a lesson card inside a book
 * (strips book title prefix, "Quizki", and avoids duplicating bare "Bài N" already shown in the pill).
 */
export const formatLessonDisplayTitle = (test, lessonNumber = 1) => {
    if (test?.lessonTopic && String(test.lessonTopic).trim()) {
        return stripQuizkiPrefix(test.lessonTopic);
    }

    let raw = stripQuizkiPrefix(test?.title || '');
    // Strip "Book Title · " prefix if present
    if (raw.includes('·')) {
        const parts = raw.split('·').map((s) => s.trim()).filter(Boolean);
        if (parts.length >= 2) {
            raw = parts.slice(1).join(' · ');
        }
    }

    // Strip leading "Bài N - " / "Bài N: " / "Bài N — " / "Đề số N (" so the pill "Bài N" isn't duplicated
    const stripped = raw
        .replace(/^(?:Bài|Đề\s*số)\s*0*\d+\s*(?:[-–—:]\s*|\(\s*)/i, '')
        .replace(/\)\s*$/, '')
        .trim();

    if (stripped && !/^(?:Bài|Đề\s*số)\s*0*\d+$/i.test(stripped)) {
        return stripped;
    }

    return `Bài luyện tập số ${lessonNumber}`;
};

/**
 * Returns true if a test belongs to "Kho Sách Luyện Thi" (excludes official yearly exams,
 * dedicated mock exams, and Mondai listening splits so each Dashboard tab stays strictly separated).
 */
export const isTextbookCollectionItem = (test, parseYearlyExamMetaFn) => {
    if (!test || !test.id) return false;
    if (test.category === 'mock' || test.isMockExam || String(test.bookSlug || '').startsWith('mock_')) return false;
    if (test.category === 'mondai_listening' || (test.isSkillTest && Number(test.mondaiNumber) > 0)) return false;
    if (test.category === 'yearly') return false;
    if (typeof parseYearlyExamMetaFn === 'function' && parseYearlyExamMetaFn(test)?.isYearly) return false;
    return true;
};

/**
 * Normalizes a textbook test object at runtime (e.g. from Firestore overlay or legacy cache)
 * so "Quizki" prefixes and outdated skillTypes never leak onto the UI.
 * Never mutates official yearly exams, mock exams, or Mondai packs.
 */
export const normalizeTextbookMetadata = (test, parseYearlyExamMetaFn) => {
    if (!test || !test.id) return test;
    if (!isTextbookCollectionItem(test, parseYearlyExamMetaFn)) return test;

    const slug = extractCanonicalBookSlug(test);
    const catalogHit = JLPT_BOOK_CATALOG[slug];
    if (!catalogHit) {
        // Still strip stray "Quizki " from non-catalog textbook titles if any
        if (/Quizki/i.test(`${test.bookTitle || ''} ${test.title || ''}`)) {
            return {
                ...test,
                bookTitle: stripQuizkiPrefix(test.bookTitle || ''),
                title: stripQuizkiPrefix(test.title || '')
            };
        }
        return test;
    }

    const lessonNum = extractLessonNumber(test, 0);
    const cleanTopic = formatLessonDisplayTitle(test, lessonNum);
    const expectedPrefix = `${catalogHit.title} · Bài ${lessonNum}`;
    const hasCustomTopic = cleanTopic && cleanTopic !== `Bài luyện tập số ${lessonNum}`;
    const normalizedTitle = hasCustomTopic ? `${expectedPrefix} — ${cleanTopic}` : expectedPrefix;

    return {
        ...test,
        bookSlug: slug,
        bookTitle: catalogHit.title,
        bookSubtitle: catalogHit.subtitle,
        skillType: catalogHit.skillType,
        lessonTopic: test.lessonTopic || (hasCustomTopic ? cleanTopic : ''),
        title: /Quizki/i.test(test.title || '') || !test.bookTitle ? normalizedTitle : test.title
    };
};
