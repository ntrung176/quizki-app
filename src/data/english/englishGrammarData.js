/**
 * Core TOEIC & IELTS English Grammar Bank (12 High-Yield Pillars + 36 Practice Questions)
 */

export const ENGLISH_GRAMMAR_TOPICS = [
    {
        id: 'tenses',
        badge: 'TOEIC Part 5/6 • IELTS Writing',
        level: 'A2–B2',
        title: '1. Hệ thống 12 Thì & Phối hợp Thì',
        summary: 'Nắm 6 thì xuất hiện 90% trong đề TOEIC/IELTS và quy tắc phối hợp thì với before, after, since, by the time.',
        formulas: [
            { name: 'Present Perfect (Hiện tại hoàn thành)', pattern: 'S + have/has + V3/ed', signal: 'since, for, recently, over the past 5 years, yet' },
            { name: 'Past Perfect (Quá khứ hoàn thành)', pattern: 'S + had + V3/ed', signal: 'by the time + QKĐ, before + QKĐ' },
            { name: 'Future Perfect (Tương lai hoàn thành)', pattern: 'S + will have + V3/ed', signal: 'by + mốc thời gian tương lai (by next Friday, by 2030)' }
        ],
        traps: [
            'Gặp "by + mốc tương lai" (by next month / by 2030) → ưu tiên Tương lai hoàn thành (will have V3).',
            'Trong IELTS Task 1 có số liệu quá khứ (1990–2010), tuyệt đối giữ nhất quán Quá khứ đơn, không nhảy sang Hiện tại đơn.'
        ],
        examples: [
            { en: 'By the end of this quarter, the company will have launched three new products.', vi: 'Tính đến cuối quý này, công ty sẽ đã ra mắt ba sản phẩm mới.' },
            { en: 'Sales have risen sharply since the revised pricing strategy was introduced.', vi: 'Doanh số đã tăng mạnh kể từ khi chiến lược giá sửa đổi được áp dụng.' }
        ],
        quiz: [
            {
                q: 'By the time the inspector arrived, the technicians ____ the faulty wiring.',
                options: ['replace', 'have replaced', 'had replaced', 'will replace'],
                answer: 2,
                explain: '"By the time + QKĐ (arrived)" diễn tả hành động xảy ra trước một mốc trong quá khứ → dùng Quá khứ hoàn thành (had replaced).'
            },
            {
                q: 'Over the past decade, remote working ____ increasingly common worldwide.',
                options: ['became', 'has become', 'had become', 'becomes'],
                answer: 1,
                explain: '"Over the past decade" kéo dài từ quá khứ đến hiện tại → dùng Hiện tại hoàn thành (has become).'
            },
            {
                q: 'By next December, our logistics division ____ over two million parcels.',
                options: ['delivers', 'delivered', 'will have delivered', 'has delivered'],
                answer: 2,
                explain: '"By + mốc thời gian tương lai (next December)" → dấu hiệu kinh điển của Tương lai hoàn thành (will have delivered).'
            }
        ]
    },
    {
        id: 'word_form',
        badge: 'TOEIC Trọng tâm #1 (10–12 câu/đề)',
        level: 'TOEIC 600+',
        title: '2. Từ loại & Word Form (N / V / Adj / Adv)',
        summary: 'Chiếm tỷ trọng lớn nhất TOEIC Part 5: nhìn đuôi từ và vị trí trước/sau chỗ trống để chọn trong 5 giây.',
        formulas: [
            { name: 'Vị trí Danh từ (Noun)', pattern: 'a/an/the/my/this + (Adj) + NOUN + prep', signal: '-tion, -ment, -ance, -ity, -ship, -er/-or' },
            { name: 'Vị trí Tính từ (Adj)', pattern: 'be/become/remain/seem + ADJ | ADJ + Noun', signal: '-ive, -al, -ous, -able, -ful, -ic' },
            { name: 'Vị trí Trạng từ (Adv)', pattern: 'ADV + Adj | V + (O) + ADV | be + ADV + V3', signal: '-ly (ngoại trừ tính từ: timely, friendly, costly, quarterly)' }
        ],
        traps: [
            'Cẩn thận các TÍNH TỪ đuôi -ly hay bẫy TOEIC: timely (kịp thời), costly (đắt đỏ), quarterly (hàng quý), likely (có khả năng).',
            'Sau động từ nối (remain, become, prove, seem, keep + O) dùng TÍNH TỪ, không dùng trạng từ.'
        ],
        examples: [
            { en: 'The newly hired analyst submitted a remarkably accurate forecast.', vi: 'Chuyên viên phân tích mới tuyển đã nộp bản dự báo chính xác đáng kinh ngạc.' },
            { en: 'Customer satisfaction remains central to our expansion plan.', vi: 'Sự hài lòng của khách hàng vẫn là trọng tâm trong kế hoạch mở rộng.' }
        ],
        quiz: [
            {
                q: 'All safety protocols must be ____ followed by warehouse personnel.',
                options: ['strict', 'strictly', 'strictness', 'strictest'],
                answer: 1,
                explain: 'Giữa trợ động từ "be" và phân từ "followed" cần một Trạng từ bổ nghĩa → strictly.'
            },
            {
                q: 'Management praised the team for its ____ completion of the merger.',
                options: ['timely', 'time', 'timing', 'timed'],
                answer: 0,
                explain: 'Trước danh từ "completion" cần tính từ; "timely" là tính từ (kịp thời) dù kết thúc bằng -ly.'
            },
            {
                q: 'The new software will improve operational ____ across all branches.',
                options: ['efficient', 'efficiently', 'efficiency', 'efficiencies'],
                answer: 2,
                explain: 'Sau tính từ "operational" cần Danh từ không đếm được → efficiency (hiệu suất).'
            }
        ]
    },
    {
        id: 'relative_clauses',
        badge: 'TOEIC Part 5/6 • IELTS Band 7.0+',
        level: 'B1–C1',
        title: '3. Mệnh đề Quan hệ & Rút gọn Mệnh đề',
        summary: 'Cách dùng who, whom, which, whose, where và kỹ thuật rút gọn V-ing / V3 giúp câu IELTS Writing gọn và học thuật.',
        formulas: [
            { name: 'Đại từ sở hữu', pattern: 'N + whose + Noun + V', signal: 'Trước & sau đều là danh từ có quan hệ sở hữu' },
            { name: 'Rút gọn Chủ động', pattern: 'Noun + V-ing (thay cho who/which + V chủ động)', signal: 'Applicants submitting forms late...' },
            { name: 'Rút gọn Bị động', pattern: 'Noun + V3/ed (thay cho who/which + be V3)', signal: 'The report published yesterday...' }
        ],
        traps: [
            'KHÔNG dùng "that" sau dấu phẩy (mệnh đề không xác định) hoặc ngay sau giới từ (in which ✔, in that ✘).',
            'Phân biệt "which" (thay cho cả mệnh đề trước dấu phẩy: ..., which leads to...) — cực ăn điểm IELTS Task 2!'
        ],
        examples: [
            { en: 'Urban congestion increases commute times, which directly reduces productivity.', vi: 'Ùn tắc đô thị làm tăng thời gian đi lại, điều này trực tiếp làm giảm năng suất.' },
            { en: 'Any merchandise purchased during the clearance sale cannot be refunded.', vi: 'Bất kỳ hàng hóa nào được mua trong đợt xả kho đều không thể hoàn tiền.' }
        ],
        quiz: [
            {
                q: 'The architect ____ designs won the international award will lecture tomorrow.',
                options: ['who', 'whom', 'whose', 'which'],
                answer: 2,
                explain: 'Cần đại từ sở hữu nối "the architect" với danh từ "designs" → whose.'
            },
            {
                q: 'Documents ____ after the Friday deadline will not be processed.',
                options: ['submitting', 'submitted', 'submit', 'to submit'],
                answer: 1,
                explain: 'Tài liệu "được nộp" (bị động) → rút gọn mệnh đề quan hệ bị động bằng V3/ed (submitted).'
            },
            {
                q: 'The laboratory ____ the vaccine was tested meets global standards.',
                options: ['which', 'where', 'that', 'whom'],
                answer: 1,
                explain: 'Mệnh đề sau đã đầy đủ chủ vị ("the vaccine was tested") nên cần trạng từ quan hệ chỉ nơi chốn → where (= in which).'
            }
        ]
    },
    {
        id: 'conjunctions_prepositions',
        badge: 'Bẫy Kinh Điển TOEIC & IELTS',
        level: 'B1–B2',
        title: '4. Liên từ vs Giới từ (Because / Despite / While)',
        summary: 'Phân biệt nhanh nhóm đi với Mệnh đề (S + V) và nhóm đi với Cụm danh từ / V-ing.',
        formulas: [
            { name: 'Nhóm + Mệnh đề (S + V)', pattern: 'Although / Even though / Because / Since / While / Whereas + S + V', signal: 'Có động từ chia thì phía sau' },
            { name: 'Nhóm + Cụm danh từ / V-ing', pattern: 'Despite / In spite of / Because of / Due to / During + Noun/V-ing', signal: 'KHÔNG có động từ chia thì' },
            { name: 'Trạng từ liên kết (sau dấu chấm/chấm phẩy)', pattern: '; however, / . Therefore, / . Moreover, + S + V', signal: 'Tạo mạch Coherence IELTS Writing' }
        ],
        traps: [
            'KHÔNG bao giờ viết "Despite of" — chỉ có "Despite + N" hoặc "In spite of + N".',
            'Trong TOEIC, "During + Noun" (during the meeting) khác "While + S + V / V-ing" (while attending).'
        ],
        examples: [
            { en: 'Despite the supply chain disruptions, the factory met its annual target.', vi: 'Mặc cho gián đoạn chuỗi cung ứng, nhà máy vẫn đạt mục tiêu năm.' },
            { en: 'Although renewable energy requires high upfront investment, it lowers long-term costs.', vi: 'Mặc dù năng lượng tái tạo đòi hỏi vốn đầu tư ban đầu cao, nó giúp giảm chi phí dài hạn.' }
        ],
        quiz: [
            {
                q: '____ heavy rainfall, the outdoor charity concert attracted over 5,000 attendees.',
                options: ['Although', 'Despite', 'Even though', 'Because'],
                answer: 1,
                explain: '"heavy rainfall" là cụm danh từ (không có động từ) và mang nghĩa nhượng bộ → Despite.'
            },
            {
                q: 'Please silence all mobile devices ____ the keynote presentation.',
                options: ['while', 'during', 'when', 'whereas'],
                answer: 1,
                explain: '"the keynote presentation" là cụm danh từ chỉ khoảng thời gian → dùng giới từ During.'
            },
            {
                q: 'Flight 402 was delayed ____ a minor technical inspection.',
                options: ['because', 'since', 'due to', 'although'],
                answer: 2,
                explain: 'Sau chỗ trống là cụm danh từ "a minor technical inspection" chỉ nguyên nhân → due to.'
            }
        ]
    },
    {
        id: 'conditionals_inversion',
        badge: 'IELTS Band 7.5+ • TOEIC Part 5',
        level: 'B2–C1',
        title: '5. Câu Điều kiện & Đảo ngữ Điều kiện',
        summary: 'Từ điều kiện cơ bản loại 1–3 đến đảo ngữ Should / Were / Had xuất hiện dày đặc trong email thương mại TOEIC.',
        formulas: [
            { name: 'Đảo ngữ Loại 1 (Email TOEIC)', pattern: 'Should + S + V-bare, S + will/can/please + V', signal: 'Should you have any questions, please contact us.' },
            { name: 'Đảo ngữ Loại 2', pattern: 'Were + S + (to V / Adj / N), S + would + V', signal: 'Were governments to subsidize transit...' },
            { name: 'Đảo ngữ Loại 3', pattern: 'Had + S + V3, S + would have + V3', signal: 'Had they inspected the cargo earlier...' }
        ],
        traps: [
            'Gặp câu mở đầu bằng "____ you require further assistance, please call..." → đáp án 99% là "Should"!',
            'Loại 3 đảo ngữ phủ định: "Had it not been for..." (KHÔNG viết "Hadn\'t it been for").'
        ],
        examples: [
            { en: 'Should you need to reschedule your appointment, kindly notify us 24 hours in advance.', vi: 'Nếu bạn cần dời lịch hẹn, vui lòng báo trước 24 giờ.' },
            { en: 'Had policymakers acted sooner, the housing crisis would have been less severe.', vi: 'Nếu các nhà hoạch định chính sách hành động sớm hơn, khủng hoảng nhà ở đã ít nghiêm trọng hơn.' }
        ],
        quiz: [
            {
                q: '____ you experience any billing issues, please email our support desk immediately.',
                options: ['Unless', 'Should', 'Were', 'Had'],
                answer: 1,
                explain: 'Đảo ngữ điều kiện loại 1 trang trọng trong email TOEIC: Should + S + V-bare (= If you should experience...).'
            },
            {
                q: '____ the vendor delivered the parts on time, production would not have halted.',
                options: ['Should', 'Were', 'Had', 'Unless'],
                answer: 2,
                explain: 'Vế chính là "would not have halted" (Điều kiện loại 3) → đảo ngữ dùng "Had" + S + V3 (delivered).'
            },
            {
                q: 'Were the municipality ____ bike lanes, fewer residents would drive to work.',
                options: ['expand', 'expanding', 'to expand', 'expanded'],
                answer: 2,
                explain: 'Cấu trúc đảo ngữ điều kiện loại 2 với động từ thường: Were + S + to V.'
            }
        ]
    },
    {
        id: 'passive_voice',
        badge: 'IELTS Task 1 Process • TOEIC',
        level: 'B1–B2',
        title: '6. Câu Bị động & Bị động Quy trình (IELTS Process)',
        summary: 'Cấu trúc bị động chuẩn cho bài mô tả quy trình IELTS Writing Task 1 và các thông báo trang trọng TOEIC.',
        formulas: [
            { name: 'Bị động cơ bản', pattern: 'S + be + V3/ed (+ by Agent)', signal: 'Các hạt cà phê được rang ở 200°C: Beans are roasted...' },
            { name: 'Bị động Khuyết thiếu', pattern: 'S + must/should/can + be + V3/ed', signal: 'Badges must be worn at all times.' },
            { name: 'Bị động Khách quan (IELTS)', pattern: 'It is widely believed that... / S is estimated to V', signal: 'Tăng tính khách quan học thuật Task 2' }
        ],
        traps: [
            'Các nội động từ KHÔNG BAO GIỜ chia bị động: happen, occur, appear, consist of, remain, rise, fall.',
            'TOEIC hay bẫy thiếu tân ngữ sau chỗ trống: nếu là ngoại động từ (submit, inspect, approve) mà phía sau KHÔNG có danh từ làm tân ngữ → chọn Bị động!'
        ],
        examples: [
            { en: 'Once harvested, the tea leaves are sorted and dried in temperature-controlled rooms.', vi: 'Sau khi thu hoạch, lá trà được phân loại và sấy trong phòng kiểm soát nhiệt độ.' },
            { en: 'All reimbursement claims must be accompanied by original receipts.', vi: 'Tất cả yêu cầu hoàn phí phải được đính kèm hóa đơn gốc.' }
        ],
        quiz: [
            {
                q: 'After the plastic bottles are collected, they ____ into small flakes.',
                options: ['shred', 'are shredded', 'have shredded', 'shredding'],
                answer: 1,
                explain: 'Chai nhựa "được nghiền nhỏ" (bị động hiện tại đơn trong IELTS Process) → are shredded.'
            },
            {
                q: 'A sudden decline in rainfall ____ across the region last winter.',
                options: ['was occurred', 'occurred', 'is occurred', 'has been occurred'],
                answer: 1,
                explain: '"occur" là nội động từ nên KHÔNG chia bị động; có "last winter" → Quá khứ đơn chủ động (occurred).'
            },
            {
                q: 'Confidential records should ____ in locked cabinets at the end of each shift.',
                options: ['store', 'storing', 'be stored', 'been stored'],
                answer: 2,
                explain: 'Hồ sơ mật "nên được cất giữ" → bị động với động từ khuyết thiếu: should + be + V3 (be stored).'
            }
        ]
    },
    {
        id: 'subject_verb_agreement',
        badge: 'Lỗi hay mất điểm IELTS Grammar',
        level: 'B1–B2',
        title: '7. Sự hòa hợp Chủ ngữ – Động từ',
        summary: 'Xác định đúng chủ ngữ chính khi có cụm giới từ chen giữa, A number of vs The number of, và danh từ tập hợp.',
        formulas: [
            { name: 'A number of vs The number of', pattern: 'A number of + N(s) + V(số nhiều) | The number of + N(s) + V(số ít)', signal: 'The number of applicants IS rising.' },
            { name: 'Chủ ngữ cách bởi giới từ', pattern: 'N1 + of/with/along with + N2 → chia theo N1', signal: 'The manager, along with two interns, IS attending.' },
            { name: 'Mỗi / Bất kỳ', pattern: 'Each / Every / Either / Neither (+ of) + V(số ít)', signal: 'Each of the participants RECEIVES a certificate.' }
        ],
        traps: [
            'Danh từ luôn số ít (V số ít): information, equipment, luggage, research, furniture, news, economics.',
            'Cụm V-ing làm chủ ngữ (e.g. "Investing in public libraries...") luôn đi với động từ SỐ ÍT.'
        ],
        examples: [
            { en: 'The number of electric vehicles registered in Europe has doubled since 2021.', vi: 'Số lượng xe điện đăng ký tại châu Âu đã tăng gấp đôi từ năm 2021.' },
            { en: 'Investing in early childhood education yields substantial long-term benefits.', vi: 'Đầu tư vào giáo dục mầm non mang lại những lợi ích dài hạn to lớn.' }
        ],
        quiz: [
            {
                q: 'The number of postgraduate students enrolling in data science ____ steadily every year.',
                options: ['grow', 'grows', 'are growing', 'have grown'],
                answer: 1,
                explain: '"The number of + N số nhiều" luôn đi với động từ SỐ ÍT → grows.'
            },
            {
                q: 'Each of the regional directors ____ responsible for submitting a monthly audit.',
                options: ['are', 'were', 'is', 'have been'],
                answer: 2,
                explain: '"Each of + N số nhiều" luôn chia động từ SỐ ÍT → is.'
            },
            {
                q: 'The research conducted by three independent institutes ____ compelling evidence.',
                options: ['provide', 'provides', 'are providing', 'were providing'],
                answer: 1,
                explain: 'Chủ ngữ chính là danh từ không đếm được "The research" → động từ số ít provides.'
            }
        ]
    },
    {
        id: 'gerund_infinitive',
        badge: 'TOEIC Part 5 • Collocation Động từ',
        level: 'B1–B2',
        title: '8. Danh động từ (V-ing) & Nguyên mẫu (to V)',
        summary: 'Các nhóm động từ bắt buộc theo sau bởi V-ing, to V, hoặc giới từ "to + V-ing" rất hay ra thi.',
        formulas: [
            { name: 'Động từ + V-ing', pattern: 'avoid, consider, delay, recommend, suggest, finish, postpone + V-ing', signal: 'We recommend booking early.' },
            { name: 'Động từ + to V', pattern: 'afford, agree, decide, expect, manage, offer, fail, strive + to V', signal: 'The firm aims to reduce waste.' },
            { name: 'Cụm "to" là Giới từ + V-ing', pattern: 'look forward to, be committed to, be dedicated to, object to + V-ing', signal: 'Bẫy TOEIC kinh điển!' }
        ],
        traps: [
            'Gặp "look forward to / be committed to / contribute to / lead to" → PHẢI dùng V-ing hoặc Danh từ, không dùng V-bare!',
            'Cấu trúc khuyến nghị: recommend + V-ing (không có tân ngữ) NHƯNG recommend + O + to V.'
        ],
        examples: [
            { en: 'We look forward to collaborating with your engineering team next quarter.', vi: 'Chúng tôi mong chờ được hợp tác với đội kỹ thuật của bạn vào quý tới.' },
            { en: 'The board decided to postpone expanding into overseas markets.', vi: 'Hội đồng quản trị quyết định hoãn việc mở rộng ra thị trường nước ngoài.' }
        ],
        quiz: [
            {
                q: 'Our organization is deeply committed to ____ carbon emissions by 2035.',
                options: ['reduce', 'reducing', 'reduced', 'reduction of to'],
                answer: 1,
                explain: '"be committed to" có "to" là giới từ → theo sau là V-ing (reducing).'
            },
            {
                q: 'The committee considered ____ the conference to a larger venue.',
                options: ['relocate', 'to relocate', 'relocating', 'relocated'],
                answer: 2,
                explain: 'Động từ "consider" luôn đi trực tiếp với V-ing → relocating.'
            },
            {
                q: 'Despite budget cuts, the startup managed ____ its core workforce.',
                options: ['retain', 'retaining', 'to retain', 'retained'],
                answer: 2,
                explain: 'Cấu trúc "manage + to V" (xoay xở thành công làm gì) → to retain.'
            }
        ]
    },
    {
        id: 'comparisons',
        badge: 'IELTS Writing Task 1 Trọng tâm',
        level: 'B1–C1',
        title: '9. So sánh & Mô tả Xu hướng (IELTS Task 1)',
        summary: 'Cấu trúc so sánh gấp bội, so sánh kép (The more... the more...) và trạng từ nhấn mạnh (far, significantly, slightly).',
        formulas: [
            { name: 'Nhấn mạnh So sánh hơn', pattern: 'far / significantly / slightly / marginally + Adj-er / more Adj', signal: 'KHÔNG dùng "very" trước so sánh hơn!' },
            { name: 'So sánh gấp bội', pattern: 'twice / three times + as + Adj/many/much + as', signal: 'Country A consumed twice as much oil as Country B.' },
            { name: 'So sánh kép (Band 7.5+)', pattern: 'The + Adj-er/more..., the + Adj-er/more...', signal: 'The higher the density, the greater the demand.' }
        ],
        traps: [
            'Tuyệt đối KHÔNG viết "very higher" hay "more faster" — dùng "much higher" hoặc "significantly faster".',
            'So sánh số liệu 2 đối tượng phải đồng nhất chủ thể: "The population of Tokyo is larger than THAT of Osaka" (không bỏ "that of").'
        ],
        examples: [
            { en: 'Solar output in 2024 was nearly three times as high as that recorded in 2015.', vi: 'Sản lượng điện mặt trời năm 2024 cao gần gấp ba lần so với mức ghi nhận năm 2015.' },
            { en: 'The more accessible public transit becomes, the fewer private cars enter city centers.', vi: 'Giao thông công cộng càng dễ tiếp cận, càng ít ô tô cá nhân đi vào trung tâm.' }
        ],
        quiz: [
            {
                q: 'Average broadband speeds in Seoul are significantly faster than ____ in rural areas.',
                options: ['that', 'those', 'it', 'them'],
                answer: 1,
                explain: 'Thay thế cho danh từ số nhiều "broadband speeds" trong phép so sánh → dùng "those".'
            },
            {
                q: 'The revised prototype is ____ more durable than the previous model.',
                options: ['very', 'considerably', 'too', 'many'],
                answer: 1,
                explain: 'Bổ nghĩa nhấn mạnh trước so sánh hơn ("more durable") → dùng trạng từ mức độ considerably / much / far.'
            },
            {
                q: 'The company exported twice ____ units in Q4 as it did in Q1.',
                options: ['more', 'as many', 'so many', 'much'],
                answer: 1,
                explain: 'Cấu trúc so sánh gấp bội với danh từ đếm được số nhiều "units": twice as many + N + as.'
            }
        ]
    },
    {
        id: 'inversion_band8',
        badge: 'IELTS Band 8.0+ Grammatical Range',
        level: 'C1',
        title: '10. Đảo ngữ Nhấn mạnh (Not only / Rarely / Little)',
        summary: 'Vũ khí nâng điểm Grammatical Range & Accuracy từ Band 6.5 lên 8.0 trong IELTS Writing Task 2.',
        formulas: [
            { name: 'Not only... but also', pattern: 'Not only + Trợ ĐT + S + V, but S + also + V', signal: 'Not only does green energy cut emissions, but it also creates jobs.' },
            { name: 'Phủ định đầu câu', pattern: 'Rarely / Seldom / Never / Little + Trợ ĐT + S + V', signal: 'Rarely have cities faced such rapid urbanization.' },
            { name: 'Only after / Only by', pattern: 'Only by + V-ing + Trợ ĐT + S + V', signal: 'Only by reforming curricula can schools prepare students.' }
        ],
        traps: [
            'Với "Only after / Only when + mệnh đề", phần ĐẢO NGỮ nằm ở MỆNH ĐỀ CHÍNH phía sau, không đảo ở mệnh đề phụ!',
            'Mỗi bài IELTS Task 2 chỉ nên dùng 1–2 câu đảo ngữ tự nhiên, không lạm dụng gây gượng ép.'
        ],
        examples: [
            { en: 'Not only does urban greenery cool neighborhoods, but it also improves mental health.', vi: 'Cây xanh đô thị không chỉ làm mát khu dân cư mà còn cải thiện sức khỏe tinh thần.' },
            { en: 'Only by enforcing strict regulations can authorities curb industrial pollution.', vi: 'Chỉ bằng cách thực thi quy định nghiêm ngặt, nhà chức trách mới có thể kiềm chế ô nhiễm công nghiệp.' }
        ],
        quiz: [
            {
                q: 'Not only ____ operating costs, but the automation also improved accuracy.',
                options: ['the system reduced', 'did the system reduce', 'reduced the system', 'was the system reduce'],
                answer: 1,
                explain: '"Not only" đứng đầu câu → bắt buộc đảo trợ động từ lên trước chủ ngữ: did the system reduce.'
            },
            {
                q: 'Only by investing in preventive healthcare ____ long-term hospital expenditure.',
                options: ['governments can cut', 'can governments cut', 'governments cut', 'do governments cutting'],
                answer: 1,
                explain: '"Only by + V-ing" đầu câu → đảo ngữ ở mệnh đề chính: can governments cut.'
            },
            {
                q: 'Seldom ____ such unanimous support for a tax reform proposal.',
                options: ['lawmakers have shown', 'have lawmakers shown', 'did lawmakers showed', 'shown lawmakers'],
                answer: 1,
                explain: 'Trạng từ phủ định "Seldom" đầu câu → đảo trợ động từ: have lawmakers shown.'
            }
        ]
    },
    {
        id: 'subjunctive_modals',
        badge: 'TOEIC 750+ • IELTS Formal Writing',
        level: 'B2–C1',
        title: '11. Thức Giả định (Subjunctive) & Modals Hoàn thành',
        summary: 'Cấu trúc đề nghị/bắt buộc trang trọng (recommend/essential that S + V-bare) và suy đoán quá khứ (must have V3).',
        formulas: [
            { name: 'Thức Giả định (Subjunctive)', pattern: 'suggest / insist / recommend / essential / imperative + that + S + (not) + V-bare', signal: 'KHÔNG chia -s hay quá khứ sau "that"!' },
            { name: 'Suy đoán chắc chắn quá khứ', pattern: 'S + must have + V3', signal: 'Chắc hẳn đã xảy ra trong quá khứ' },
            { name: 'Tiếc nuối / Trách móc quá khứ', pattern: 'S + should (not) have + V3', signal: 'Lẽ ra (không) nên làm nhưng đã làm ngược lại' }
        ],
        traps: [
            'Bẫy TOEIC siêu hay gặp: "The auditor recommended that the clerk SUBMIT (không phải submits/submitted) the ledger."',
            'Bị động của thức giả định là "be + V3": "It is essential that every invoice BE verified."'
        ],
        examples: [
            { en: 'The safety board recommended that every technician attend the refresher course.', vi: 'Hội đồng an toàn khuyến nghị mọi kỹ thuật viên tham dự khóa bồi dưỡng.' },
            { en: 'It is imperative that personal data be encrypted before transmission.', vi: 'Điều bắt buộc là dữ liệu cá nhân phải được mã hóa trước khi truyền tải.' }
        ],
        quiz: [
            {
                q: 'The legal counsel insisted that the contract ____ reviewed prior to signing.',
                options: ['is', 'was', 'be', 'being'],
                answer: 2,
                explain: 'Thức giả định sau "insisted that" ở thể bị động luôn dùng động từ nguyên mẫu không to: be + V3.'
            },
            {
                q: 'It is vital that the branch manager ____ headquarters about any inventory discrepancy.',
                options: ['notifies', 'notified', 'notify', 'notifying'],
                answer: 2,
                explain: '"It is vital that + S + V-bare" → giữ nguyên mẫu "notify" dù chủ ngữ số ít.'
            },
            {
                q: 'The warehouse doors were unlocked; someone ____ forgotten to secure them last night.',
                options: ['must have', 'should have', 'would have', 'could not have'],
                answer: 0,
                explain: 'Suy đoán logic gần như chắc chắn về một việc đã xảy ra đêm qua → must have + V3.'
            }
        ]
    },
    {
        id: 'participle_parallelism',
        badge: 'TOEIC Part 5/6 • IELTS Band 7.5+',
        level: 'B2–C1',
        title: '12. Mệnh đề Phân từ & Cấu trúc Song song',
        summary: 'Nối 2 mệnh đề cùng chủ ngữ bằng V-ing / V3 đầu câu và đảm bảo cấu trúc song song với both...and, neither...nor.',
        formulas: [
            { name: 'Phân từ Chủ động đầu câu', pattern: 'V-ing..., S + V (S là người thực hiện V-ing)', signal: 'Having analyzed the survey, the team revised the design.' },
            { name: 'Phân từ Bị động đầu câu', pattern: 'V3/ed..., S + V (S là đối tượng chịu tác động)', signal: 'Located near the port, the warehouse enjoys low shipping fees.' },
            { name: 'Cấu trúc Song song (Parallelism)', pattern: 'not only A but also B | both A and B | A, B, and C (cùng từ loại)', signal: 'fast, reliable, and cost-effective (3 Adj)' }
        ],
        traps: [
            'Lỗi phân từ treo (Dangling participle): chủ ngữ sau dấu phẩy PHẢI khớp với hành động V-ing/V3 đầu câu!',
            'Trong TOEIC, gặp cặp "both... and / either... or / neither... nor / not only... but also" → kiểm tra ngay 2 vế đã cùng từ loại chưa.'
        ],
        examples: [
            { en: 'Designed for high-volume offices, this printer handles 60 pages per minute.', vi: 'Được thiết kế cho văn phòng công suất lớn, máy in này xử lý 60 trang mỗi phút.' },
            { en: 'The internship equips graduates with analytical, technical, and interpersonal skills.', vi: 'Kỳ thực tập trang bị cho sinh viên tốt nghiệp kỹ năng phân tích, kỹ thuật và giao tiếp.' }
        ],
        quiz: [
            {
                q: '____ in 1985, the pharmaceutical company now operates in forty countries.',
                options: ['Founding', 'Founded', 'Found', 'To founding'],
                answer: 1,
                explain: 'Công ty "được thành lập" năm 1985 (bị động) → dùng quá khứ phân từ Founded đầu câu.'
            },
            {
                q: 'The new policy aims to reduce overhead, streamline workflows, and ____ staff retention.',
                options: ['boosting', 'boost', 'boosted', 'boosts'],
                answer: 1,
                explain: 'Cấu trúc song song sau "to": reduce (V-bare), streamline (V-bare), and boost (V-bare).'
            },
            {
                q: '____ the budget report thoroughly, the CFO approved the capital expenditure.',
                options: ['Reviewed', 'Having reviewed', 'Review', 'Be reviewing'],
                answer: 1,
                explain: 'Giám đốc tài chính chủ động "đã xem xét xong" trước khi phê duyệt → Having reviewed.'
            }
        ]
    }
];
