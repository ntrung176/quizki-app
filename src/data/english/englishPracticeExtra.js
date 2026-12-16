/**
 * Expanded Authentic TOEIC Part 5 (30 more -> 60 total), Multi-Accent Dictation (6 full sets = 60 sentences),
 * and 6 additional IELTS / TOEIC Writing Prompts (-> 12 total).
 */

export const EXTRA_TOEIC_PART5_QUESTIONS = [
    {
        id: 'p5_31', category: 'Word Form', level: 'TOEIC 600',
        sentence: 'The reception desk is located _______ across from the main elevators.',
        options: ['direct', 'directly', 'direction', 'directive'],
        correctIndex: 1,
        explanation: 'Trạng từ "directly" bổ nghĩa cho cụm giới từ chỉ vị trí "across from" (ngay đối diện).'
    },
    {
        id: 'p5_32', category: 'Prepositions', level: 'TOEIC 650',
        sentence: 'Mr. Chen has been appointed as the head of procurement _______ effect from May 1.',
        options: ['with', 'for', 'into', 'under'],
        correctIndex: 0,
        explanation: 'Cụm cố định trong thông báo công ty: "with effect from + ngày" (có hiệu lực từ ngày).'
    },
    {
        id: 'p5_33', category: 'Conjunctions', level: 'TOEIC 700',
        sentence: 'Visitors may tour the assembly floor _______ they wear protective eyewear at all times.',
        options: ['provided that', 'in spite of', 'due to', 'even so'],
        correctIndex: 0,
        explanation: '"provided that + S + V" = miễn là / với điều kiện là (câu điều kiện trang trọng).'
    },
    {
        id: 'p5_34', category: 'Verb Tenses', level: 'TOEIC 650',
        sentence: 'Ever since the online portal launched in March, customer inquiries _______ by 40%.',
        options: ['decline', 'declined', 'have declined', 'will decline'],
        correctIndex: 2,
        explanation: '"Ever since + QKĐ" → mệnh đề chính chia Hiện tại hoàn thành (have declined).'
    },
    {
        id: 'p5_35', category: 'Collocations', level: 'TOEIC 700',
        sentence: 'The logistics director is seeking ways to _______ transportation costs without delaying deliveries.',
        options: ['curb', 'dwell', 'hover', 'comply'],
        correctIndex: 0,
        explanation: '"curb costs" = kiềm chế / cắt giảm chi phí (động từ rất hay ra TOEIC & IELTS).'
    },
    {
        id: 'p5_36', category: 'Word Form', level: 'TOEIC 700',
        sentence: 'Because of its _______ durability, this industrial coating is ideal for coastal bridges.',
        options: ['except', 'exception', 'exceptional', 'exceptionally'],
        correctIndex: 2,
        explanation: 'Trước danh từ "durability" cần tính từ → exceptional (vượt trội, đặc biệt).'
    },
    {
        id: 'p5_37', category: 'Pronouns', level: 'TOEIC 650',
        sentence: 'Both proposals met our budget requirements, so _______ can be approved at tomorrow’s vote.',
        options: ['either', 'every', 'none', 'another'],
        correctIndex: 0,
        explanation: 'Với 2 đối tượng ("Both proposals") chọn 1 trong 2 → either.'
    },
    {
        id: 'p5_38', category: 'Grammar', level: 'TOEIC 750',
        sentence: '_______ thoroughly inspected by engineers, the bridge reopened to commuter traffic.',
        options: ['Having been', 'Being have', 'Has been', 'Have been'],
        correctIndex: 0,
        explanation: 'Rút gọn mệnh đề phân từ hoàn thành bị động ("After it had been thoroughly inspected") → Having been + V3.'
    },
    {
        id: 'p5_39', category: 'Prepositions', level: 'TOEIC 700',
        sentence: 'All employees must adhere strictly _______ the updated data privacy guidelines.',
        options: ['for', 'with', 'to', 'on'],
        correctIndex: 2,
        explanation: 'Cụm động từ tủ TOEIC: "adhere to + N" = comply with + N (tuân thủ).'
    },
    {
        id: 'p5_40', category: 'Collocations', level: 'TOEIC 750',
        sentence: 'Please submit an _______ list of all damaged equipment along with photographs.',
        options: ['itemized', 'vacant', 'adjacent', 'lenient'],
        correctIndex: 0,
        explanation: '"itemized list / receipt" = danh sách / hóa đơn liệt kê chi tiết từng khoản.'
    },
    {
        id: 'p5_41', category: 'Word Form', level: 'TOEIC 650',
        sentence: 'The new billing interface simplifies invoice tracking and reduces human _______.',
        options: ['err', 'error', 'erroneous', 'erroneously'],
        correctIndex: 1,
        explanation: 'Sau tính từ "human" cần danh từ tạo cụm "human error" (sai sót do con người).'
    },
    {
        id: 'p5_42', category: 'Conjunctions', level: 'TOEIC 750',
        sentence: '_______ the vendor offered a steeper discount, our team chose the more reliable supplier.',
        options: ['Whereas', 'Despite', 'Because of', 'Regarding'],
        correctIndex: 0,
        explanation: 'Cần liên từ tương phản đi với mệnh đề (S + V) → Whereas (trong khi).'
    },
    {
        id: 'p5_43', category: 'Verb Tenses', level: 'TOEIC 700',
        sentence: 'The keynote speaker _______ for Singapore shortly after the morning workshop concludes.',
        options: ['departed', 'will depart', 'has departed', 'was departing'],
        correctIndex: 1,
        explanation: 'Mệnh đề thời gian "after + HTĐ (concludes)" chỉ tương lai → mệnh đề chính dùng Tương lai đơn (will depart).'
    },
    {
        id: 'p5_44', category: 'Relative Clauses', level: 'TOEIC 750',
        sentence: 'Clients _______ accounts remain inactive for twelve months will receive a reminder notice.',
        options: ['who', 'whom', 'whose', 'which'],
        correctIndex: 2,
        explanation: 'Mối quan hệ sở hữu giữa "Clients" và danh từ "accounts" → whose.'
    },
    {
        id: 'p5_45', category: 'Grammar', level: 'TOEIC 800',
        sentence: 'Had the supplier shipped the semiconductors earlier, the assembly line _______ halted.',
        options: ['will not be', 'would not have', 'would not have been', 'had not been'],
        correctIndex: 2,
        explanation: 'Đảo ngữ câu điều kiện loại 3 bị động: Had + S + V3, S + would not have been + V3.'
    },
    {
        id: 'p5_46', category: 'Collocations', level: 'TOEIC 700',
        sentence: 'Our customer support agents strive to resolve technical complaints in a _______ manner.',
        options: ['courteous', 'annual', 'excessive', 'vacant'],
        correctIndex: 0,
        explanation: '"in a courteous manner" = với thái độ lịch sự, nhã nhặn.'
    },
    {
        id: 'p5_47', category: 'Prepositions', level: 'TOEIC 650',
        sentence: 'Tickets for the annual charity gala are available exclusively _______ the foundation’s website.',
        options: ['through', 'among', 'between', 'behind'],
        correctIndex: 0,
        explanation: '"available through + website/channel" = có sẵn thông qua kênh nào.'
    },
    {
        id: 'p5_48', category: 'Word Form', level: 'TOEIC 750',
        sentence: 'The board praised Ms. Patel for her _______ leadership during the restructuring phase.',
        options: ['decide', 'decision', 'decisive', 'decisively'],
        correctIndex: 2,
        explanation: 'Trước danh từ "leadership" cần tính từ → decisive (quyết đoán).'
    },
    {
        id: 'p5_49', category: 'Grammar', level: 'TOEIC 750',
        sentence: 'Neither the regional manager nor the branch supervisors _______ notified about the audit.',
        options: ['was', 'were', 'has', 'is'],
        correctIndex: 1,
        explanation: 'Cấu trúc "Neither A nor B" chia động từ theo chủ ngữ gần nhất B ("branch supervisors" - số nhiều) → were.'
    },
    {
        id: 'p5_50', category: 'Collocations', level: 'TOEIC 800',
        sentence: 'The pharmaceutical firm must obtain regulatory _______ before marketing the new treatment.',
        options: ['approval', 'itinerary', 'patronage', 'relocation'],
        correctIndex: 0,
        explanation: 'Collocation chuẩn: "obtain regulatory approval" (xin giấy phép/phê duyệt từ cơ quan quản lý).'
    },
    {
        id: 'p5_51', category: 'Conjunctions', level: 'TOEIC 700',
        sentence: 'Please double-check the customs declaration form _______ the shipment is not delayed at the border.',
        options: ['so that', 'in order to', 'despite', 'because of'],
        correctIndex: 0,
        explanation: 'Theo sau là mệnh đề mục đích (S + V) → so that (để mà); "in order to" chỉ đi với V-bare.'
    },
    {
        id: 'p5_52', category: 'Pronouns', level: 'TOEIC 700',
        sentence: 'Anyone wishing to attend the leadership retreat should register _______ name by Friday.',
        options: ['they', 'them', 'their', 'theirs'],
        correctIndex: 2,
        explanation: 'Trước danh từ "name" cần tính từ sở hữu trung tính cho "Anyone" → their.'
    },
    {
        id: 'p5_53', category: 'Word Form', level: 'TOEIC 700',
        sentence: 'Frequent software updates are essential to maintain optimal system _______.',
        options: ['perform', 'performing', 'performance', 'performer'],
        correctIndex: 2,
        explanation: 'Cụm danh từ chuẩn kỹ thuật: "system performance" (hiệu năng hệ thống).'
    },
    {
        id: 'p5_54', category: 'Verb Tenses', level: 'TOEIC 750',
        sentence: 'The prototype _______ rigorous stress testing when a minor wiring fault was detected.',
        options: ['undergoes', 'was undergoing', 'has undergone', 'will undergo'],
        correctIndex: 1,
        explanation: 'Hành động đang diễn ra trong quá khứ ("was undergoing") thì hành động khác xen vào ("when ... was detected").'
    },
    {
        id: 'p5_55', category: 'Prepositions', level: 'TOEIC 700',
        sentence: 'The downtown hotel is conveniently situated _______ walking distance of the convention center.',
        options: ['within', 'into', 'upon', 'across'],
        correctIndex: 0,
        explanation: 'Cụm cố định TOEIC Part 7 & Part 5: "within walking distance of" (trong khoảng cách đi bộ tới).'
    },
    {
        id: 'p5_56', category: 'Grammar', level: 'TOEIC 800',
        sentence: 'The operations manual is far _______ comprehensive than the version published three years ago.',
        options: ['much', 'more', 'most', 'very'],
        correctIndex: 1,
        explanation: 'Có "than" và tính từ dài "comprehensive" → so sánh hơn "more comprehensive" (có "far" nhấn mạnh phía trước).'
    },
    {
        id: 'p5_57', category: 'Collocations', level: 'TOEIC 750',
        sentence: 'To boost employee _______, the company introduced flexible hours and annual tuition grants.',
        options: ['retention', 'outage', 'deficit', 'tariff'],
        correctIndex: 0,
        explanation: '"employee retention" = tỷ lệ giữ chân nhân viên.'
    },
    {
        id: 'p5_58', category: 'Relative Clauses', level: 'TOEIC 750',
        sentence: 'The conference room _______ the board meeting will be held has just been fitted with new speakers.',
        options: ['which', 'in which', 'that', 'whom'],
        correctIndex: 1,
        explanation: 'Mệnh đề sau đã đủ chủ vị bị động ("the board meeting will be held") → cần trạng từ nơi chốn "in which" (= where).'
    },
    {
        id: 'p5_59', category: 'Grammar', level: 'TOEIC 800',
        sentence: 'It is imperative that all safety inspectors _______ protective helmets inside the construction zone.',
        options: ['wears', 'wore', 'wear', 'wearing'],
        correctIndex: 2,
        explanation: 'Thức giả định: "It is imperative that + S + V-bare" → wear.'
    },
    {
        id: 'p5_60', category: 'Word Form', level: 'TOEIC 800',
        sentence: 'Quarterly dividends will be distributed _______ to all registered shareholders next month.',
        options: ['proportion', 'proportional', 'proportionally', 'proportionate'],
        correctIndex: 2,
        explanation: 'Cần trạng từ bổ nghĩa cho động từ bị động "be distributed" → proportionally (theo tỷ lệ tương ứng).'
    }
];

export const FULL_ENGLISH_DICTATION_SETS = [
    {
        id: 'dict_toeic_part1',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 1 Photos',
        title: 'Part 1: Mô tả Hình ảnh & Hành động (10 câu)',
        description: 'Nghe mô tả ngắn về con người, văn phòng và vật thể (bẫy bị động đang diễn ra "is being + V3").',
        items: [
            { id: 'dp1_1', accent: 'en-US', text: 'A woman is arranging folders on a wooden shelf.', vi: 'Một người phụ nữ đang sắp xếp hồ sơ lên kệ gỗ.', tip: 'Chú ý động từ "arranging" và cụm "wooden shelf".' },
            { id: 'dp1_2', accent: 'en-GB', text: 'Several laptops have been placed on the conference table.', vi: 'Một vài chiếc máy tính xách tay đã được đặt trên bàn họp.', tip: 'Bẫy bị động hiện tại hoàn thành "have been placed".' },
            { id: 'dp1_3', accent: 'en-AU', text: 'Passengers are boarding a ferry at the harbor dock.', vi: 'Hành khách đang lên phà tại bến cảng.', tip: 'Từ hay ra Part 1: "boarding" (lên tàu/phà/máy bay).' },
            { id: 'dp1_4', accent: 'en-CA', text: 'A technician is inspecting a printer near the doorway.', vi: 'Một kỹ thuật viên đang kiểm tra máy in gần lối ra vào.', tip: 'Nghe rõ "inspecting" và "doorway".' },
            { id: 'dp1_5', accent: 'en-US', text: 'Merchandise is being unloaded from a delivery truck.', vi: 'Hàng hóa đang được dỡ xuống từ xe tải giao hàng.', tip: 'Cấu trúc tủ Part 1: "is being unloaded" (đang được dỡ xuống).' },
            { id: 'dp1_6', accent: 'en-GB', text: 'Some potted plants are lined up along the walkway.', vi: 'Một số chậu cây được xếp thành hàng dọc theo lối đi.', tip: 'Cụm từ hay gặp: "potted plants" và "lined up along".' },
            { id: 'dp1_7', accent: 'en-AU', text: 'Two colleagues are reviewing blueprints beside a window.', vi: 'Hai đồng nghiệp đang xem bản thiết kế bên cạnh cửa sổ.', tip: 'Từ vựng Part 1: "blueprints" (bản vẽ thiết kế).' },
            { id: 'dp1_8', accent: 'en-CA', text: 'A waiter is wiping down a counter in the cafe.', vi: 'Một nhân viên phục vụ đang lau sạch quầy trong quán cà phê.', tip: 'Cụm động từ: "wiping down a counter".' },
            { id: 'dp1_9', accent: 'en-US', text: 'Bicycles are parked in a row outside the station.', vi: 'Xe đạp được đỗ thành một hàng bên ngoài nhà ga.', tip: 'Cụm chỉ trạng thái: "parked in a row".' },
            { id: 'dp1_10', accent: 'en-GB', text: 'A presenter is pointing at a chart on the screen.', vi: 'Một người thuyết trình đang chỉ vào biểu đồ trên màn hình.', tip: 'Động từ phổ biến: "pointing at a chart".' }
        ]
    },
    {
        id: 'dict_toeic_part2',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 2 Q&A',
        title: 'Part 2: Phản xạ Hỏi–Đáp Công sở (10 câu)',
        description: 'Luyện bắt từ để hỏi (Wh-questions, câu hỏi đuôi, câu đề nghị) ở tốc độ thi thật 4 giọng.',
        items: [
            { id: 'dp2_1', accent: 'en-US', text: 'Where should I place the invoices for this month?', vi: 'Tôi nên đặt các hoá đơn của tháng này ở đâu?', tip: 'Chú ý nối âm "should I" và đuôi số nhiều "invoices".' },
            { id: 'dp2_2', accent: 'en-GB', text: 'Has the conference schedule been finalized yet?', vi: 'Lịch trình hội nghị đã được chốt chưa?', tip: 'Giọng Anh (UK) đọc "schedule" là /ˈʃedjuːl/.' },
            { id: 'dp2_3', accent: 'en-AU', text: 'We need to expedite the delivery before Friday afternoon.', vi: 'Chúng ta cần đẩy nhanh việc giao hàng trước chiều thứ Sáu.', tip: 'Giọng Úc kéo nhẹ nguyên âm trong "Friday".' },
            { id: 'dp2_4', accent: 'en-CA', text: 'Could you review the tentative itinerary by noon?', vi: 'Bạn có thể xem qua lịch trình dự kiến trước buổi trưa không?', tip: 'Từ khóa TOEIC: "tentative itinerary".' },
            { id: 'dp2_5', accent: 'en-GB', text: 'Who is responsible for orienting the new interns?', vi: 'Ai chịu trách nhiệm định hướng cho các thực tập sinh mới?', tip: 'Cụm câu hỏi tủ: "Who is responsible for...".' },
            { id: 'dp2_6', accent: 'en-US', text: 'All receipts must comply with the updated travel policy.', vi: 'Tất cả biên lai phải tuân thủ chính sách công tác mới cập nhật.', tip: 'Âm câm "p" trong "receipts" (/rɪˈsiːts/).' },
            { id: 'dp2_7', accent: 'en-AU', text: 'Why was the product launch postponed until November?', vi: 'Tại sao buổi ra mắt sản phẩm lại bị hoãn sang tháng 11?', tip: 'Chú ý động từ "postponed" (hoãn lại).' },
            { id: 'dp2_8', accent: 'en-CA', text: 'Would you prefer a window seat or an aisle seat?', vi: 'Bạn thích ghế cạnh cửa sổ hay ghế sát lối đi?', tip: 'Âm câm "s" trong "aisle" (/aɪl/).' },
            { id: 'dp2_9', accent: 'en-US', text: 'How long will the software maintenance take tonight?', vi: 'Việc bảo trì phần mềm tối nay sẽ mất bao lâu?', tip: 'Chú ý trọng âm "MAIN-te-nance".' },
            { id: 'dp2_10', accent: 'en-GB', text: 'Didn’t Mr. Patel already sign the lease agreement?', vi: 'Chẳng phải ông Patel đã ký hợp đồng thuê rồi sao?', tip: 'Câu hỏi phủ định mở đầu "Didn’t..." rất hay ra Part 2.' }
        ]
    },
    {
        id: 'dict_toeic_part3',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 3 Conversations',
        title: 'Part 3: Hội thoại Văn phòng & Khách hàng (10 câu)',
        description: 'Câu hội thoại công sở về đặt hàng, sửa chữa, lịch họp và phản hồi khách hàng.',
        items: [
            { id: 'dp3_1', accent: 'en-US', text: 'The procurement team reached a consensus after the briefing.', vi: 'Đội ngũ thu mua đã đạt được sự đồng thuận sau buổi họp ngắn.', tip: 'Collocation tủ: "reached a consensus".' },
            { id: 'dp3_2', accent: 'en-GB', text: 'Could we reserve the larger boardroom for twenty attendees?', vi: 'Chúng ta có thể đặt phòng họp lớn hơn cho 20 người tham dự không?', tip: 'Phân biệt "boardroom" và "attendees".' },
            { id: 'dp3_3', accent: 'en-AU', text: 'I am calling to follow up on my warranty replacement claim.', vi: 'Tôi gọi để theo dõi yêu cầu đổi sản phẩm bảo hành của mình.', tip: 'Cụm động từ tủ Part 3: "follow up on".' },
            { id: 'dp3_4', accent: 'en-CA', text: 'Our warehouse ran out of toner cartridges yesterday afternoon.', vi: 'Kho của chúng tôi đã hết hộp mực in vào chiều hôm qua.', tip: 'Cụm động từ: "ran out of" (hết sạch).' },
            { id: 'dp3_5', accent: 'en-US', text: 'Let me transfer your call to our billing department right away.', vi: 'Để tôi chuyển máy cho bạn sang phòng thanh toán ngay lập tức.', tip: 'Cụm CSKH quen thuộc: "transfer your call".' },
            { id: 'dp3_6', accent: 'en-GB', text: 'We can reimburse your hotel charges once you submit the receipt.', vi: 'Chúng tôi có thể hoàn phí khách sạn khi bạn nộp biên lai.', tip: 'Động từ tủ: "reimburse" (hoàn trả chi phí).' },
            { id: 'dp3_7', accent: 'en-AU', text: 'The renovation contractor promised to finish painting by Wednesday.', vi: 'Nhà thầu cải tạo hứa sẽ sơn xong trước thứ Tư.', tip: 'Từ vựng xây dựng/văn phòng: "renovation contractor".' },
            { id: 'dp3_8', accent: 'en-CA', text: 'Do you offer a corporate discount for bulk stationery orders?', vi: 'Bên bạn có giảm giá doanh nghiệp cho đơn văn phòng phẩm số lượng lớn không?', tip: 'Cụm từ: "bulk stationery orders".' },
            { id: 'dp3_9', accent: 'en-US', text: 'I will email you the revised blueprint before the client arrives.', vi: 'Tôi sẽ gửi email bản vẽ đã sửa cho bạn trước khi khách hàng tới.', tip: 'Tính từ quá khứ phân từ: "revised".' },
            { id: 'dp3_10', accent: 'en-GB', text: 'Unfortunately, the projector in Room 4 is malfunctioning again.', vi: 'Thật không may, máy chiếu ở Phòng 4 lại đang trục trặc.', tip: 'Động từ kỹ thuật: "malfunctioning".' }
        ]
    },
    {
        id: 'dict_toeic_part4',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 4 Talks',
        title: 'Part 4: Thông báo Sân bay, Hội nghị & CSKH (10 câu)',
        description: 'Các câu thông báo dài giúp luyện trí nhớ ngắn hạn và bắt từ khóa thời gian, cổng ra, số tiền.',
        items: [
            { id: 'dp4_1', accent: 'en-US', text: 'The quarterly budget review has been postponed until Thursday morning at ten.', vi: 'Buổi rà soát ngân sách hàng quý đã bị hoãn sang 10 giờ sáng thứ Năm.', tip: 'Bắt mốc thời gian mới sau "postponed until".' },
            { id: 'dp4_2', accent: 'en-GB', text: 'Passengers holding priority tickets may now board at Gate fourteen.', vi: 'Hành khách có vé ưu tiên hiện có thể lên máy bay tại Cổng số 14.', tip: 'Phân biệt rõ "fourteen" (14) và "forty" (40).' },
            { id: 'dp4_3', accent: 'en-AU', text: 'Please attach your itemized receipt before submitting the expense claim.', vi: 'Vui lòng đính kèm hóa đơn chi tiết trước khi nộp yêu cầu thanh toán chi phí.', tip: 'Từ khóa: "itemized receipt" và "expense claim".' },
            { id: 'dp4_4', accent: 'en-CA', text: 'Our warranty covers any manufacturing defects for twenty-four months.', vi: 'Chính sách bảo hành của chúng tôi chi trả mọi lỗi sản xuất trong 24 tháng.', tip: 'Cụm danh từ: "manufacturing defects".' },
            { id: 'dp4_5', accent: 'en-GB', text: 'Complimentary refreshments will be served in the main atrium after the keynote.', vi: 'Đồ ăn nhẹ miễn phí sẽ được phục vụ tại sảnh chính sau bài phát biểu chính.', tip: 'Từ khóa sự kiện: "Complimentary refreshments".' },
            { id: 'dp4_6', accent: 'en-US', text: 'All visitors must display a temporary security badge while on the premises.', vi: 'Tất cả khách tham quan phải đeo thẻ an ninh tạm thời khi ở trong khuôn viên.', tip: 'Cụm từ cố định: "on the premises".' },
            { id: 'dp4_7', accent: 'en-AU', text: 'Shuttle buses depart from the north entrance every fifteen minutes.', vi: 'Xe buýt trung chuyển khởi hành từ cổng phía Bắc mỗi 15 phút.', tip: 'Nghe rõ "north entrance" và tần suất "every fifteen minutes".' },
            { id: 'dp4_8', accent: 'en-CA', text: 'The museum gallery will close early on Sunday for a private banquet.', vi: 'Phòng trưng bày bảo tàng sẽ đóng cửa sớm vào Chủ nhật cho một bữa tiệc riêng.', tip: 'Từ khóa: "private banquet".' },
            { id: 'dp4_9', accent: 'en-US', text: 'To speak directly with a representative, please press zero at any time.', vi: 'Để nói chuyện trực tiếp với nhân viên hỗ trợ, vui lòng nhấn phím 0 bất cứ lúc nào.', tip: 'Mẫu tin nhắn thoại kinh điển TOEIC Part 4.' },
            { id: 'dp4_10', accent: 'en-GB', text: 'Due to track maintenance, express trains will operate on a reduced schedule.', vi: 'Do bảo trì đường ray, tàu tốc hành sẽ chạy theo lịch trình rút gọn.', tip: 'Cụm: "operate on a reduced schedule".' }
        ]
    },
    {
        id: 'dict_ielts_s12',
        track: 'ielts',
        badge: 'IELTS Listening • Section 1 & 2',
        title: 'IELTS Section 1–2: Đăng ký, Ngày giờ & Đời sống (10 câu)',
        description: 'Rèn độ chính xác tuyệt đối với ngày tháng, giờ giấc, giá tiền và đánh vần hay gài bẫy Section 1–2.',
        items: [
            { id: 'di1_1', accent: 'en-AU', text: 'The library workshop begins at quarter past ten on Tuesday.', vi: 'Buổi hội thảo thư viện bắt đầu lúc 10 giờ 15 vào thứ Ba.', tip: 'Bẫy giờ IELTS Section 1: "quarter past ten" = 10:15.' },
            { id: 'di1_2', accent: 'en-CA', text: 'Students must register for the seminar before the fifteenth of March.', vi: 'Sinh viên phải đăng ký hội thảo trước ngày 15 tháng Ba.', tip: 'Phân biệt "fifteenth" (15th) và "fiftieth" (50th).' },
            { id: 'di1_3', accent: 'en-GB', text: 'Annual gym membership costs two hundred and forty pounds for full-time students.', vi: 'Thẻ hội viên phòng gym cả năm có giá 240 bảng cho sinh viên toàn thời gian.', tip: 'Nghe số ghép "two hundred and forty pounds".' },
            { id: 'di1_4', accent: 'en-AU', text: 'A refundable deposit of thirty dollars is required for the locker key.', vi: 'Cần đặt cọc 30 đô la (được hoàn lại) cho chìa khóa tủ đồ.', tip: 'Từ khóa hay gặp Section 1: "refundable deposit".' },
            { id: 'di1_5', accent: 'en-GB', text: 'The guided botanical tour departs from the east conservatory at half past two.', vi: 'Chuyến tham quan vườn thực vật khởi hành từ nhà kính phía Đông lúc 2 giờ 30.', tip: 'Giọng Anh: "half past two" = 2:30.' },
            { id: 'di1_6', accent: 'en-US', text: 'Vegetarian meals can be requested forty-eight hours prior to departure.', vi: 'Suất ăn chay có thể được yêu cầu trước giờ khởi hành 48 tiếng.', tip: 'Cụm trang trọng: "prior to departure".' },
            { id: 'di1_7', accent: 'en-AU', text: 'Free bicycle parking is located directly behind the sports pavilion.', vi: 'Bãi đỗ xe đạp miễn phí nằm ngay phía sau nhà thi đấu thể thao.', tip: 'Từ chỉ vị trí bản đồ (Map Labeling): "directly behind".' },
            { id: 'di1_8', accent: 'en-GB', text: 'The coastal footpath remains closed temporarily because of severe cliff erosion.', vi: 'Con đường đi bộ ven biển tạm đóng do xói mòn vách đá nghiêm trọng.', tip: 'Từ khóa địa lý: "cliff erosion".' },
            { id: 'di1_9', accent: 'en-CA', text: 'Participants should bring waterproof boots and a reusable water bottle.', vi: 'Người tham gia nên mang ủng chống nước và bình nước tái sử dụng.', tip: 'Cặp tính từ hay xuất hiện: "waterproof" & "reusable".' },
            { id: 'di1_10', accent: 'en-US', text: 'Applications submitted online receive an automatic confirmation number.', vi: 'Hồ sơ nộp trực tuyến sẽ nhận được mã xác nhận tự động.', tip: 'Nghe rõ "confirmation number".' }
        ]
    },
    {
        id: 'dict_ielts_s34',
        track: 'ielts',
        badge: 'IELTS Listening • Section 3 & 4',
        title: 'IELTS Section 3–4: Nghiên cứu & Bài giảng Học thuật (10 câu)',
        description: 'Từ vựng học thuật NAWL dài, trọng âm khó và cấu trúc câu phức trong bài giảng Đại học.',
        items: [
            { id: 'di2_1', accent: 'en-GB', text: 'Public transit can significantly mitigate urban air pollution.', vi: 'Giao thông công cộng có thể giảm thiểu đáng kể ô nhiễm không khí đô thị.', tip: 'Trọng âm "sig-NIF-i-cant-ly" và "MIT-i-gate".' },
            { id: 'di2_2', accent: 'en-GB', text: 'Further empirical research is needed to substantiate this claim.', vi: 'Cần thêm nghiên cứu thực nghiệm để chứng minh lập luận này.', tip: 'Từ học thuật Band 8.0: "empirical" & "substantiate".' },
            { id: 'di2_3', accent: 'en-US', text: 'Deforestation poses a severe threat to global biodiversity.', vi: 'Nạn phá rừng đặt ra mối đe doạ nghiêm trọng đối với đa dạng sinh học toàn cầu.', tip: 'Collocation ăn điểm: "poses a severe threat to".' },
            { id: 'di2_4', accent: 'en-AU', text: 'Renewable energy has expanded at an unprecedented pace worldwide.', vi: 'Năng lượng tái tạo đã mở rộng với tốc độ chưa từng có trên toàn cầu.', tip: 'Cụm Band 8.0: "at an unprecedented pace".' },
            { id: 'di2_5', accent: 'en-CA', text: 'Coastal wetlands act as natural buffers against rising storm surges.', vi: 'Đất ngập nước ven biển đóng vai trò như vùng đệm tự nhiên chống lại triều cường bão.', tip: 'Từ khóa Section 4 môi trường: "natural buffers".' },
            { id: 'di2_6', accent: 'en-GB', text: 'Archaeologists discovered ceramic fragments dating back three thousand years.', vi: 'Các nhà khảo cổ phát hiện mảnh gốm có niên đại từ 3.000 năm trước.', tip: 'Chú ý chính tả "Archaeologists" và "ceramic fragments".' },
            { id: 'di2_7', accent: 'en-US', text: 'Our survey sample size was too small to draw definitive conclusions.', vi: 'Cỡ mẫu khảo sát của chúng tôi quá nhỏ để rút ra kết luận chắc chắn.', tip: 'Collocation nghiên cứu Section 3: "draw definitive conclusions".' },
            { id: 'di2_8', accent: 'en-AU', text: 'Microplastics have been detected in both marine sediment and drinking water.', vi: 'Hạt vi nhựa đã được phát hiện trong cả trầm tích biển lẫn nước uống.', tip: 'Từ vựng khoa học: "microplastics" và "marine sediment".' },
            { id: 'di2_9', accent: 'en-GB', text: 'Sleep deprivation markedly impairs working memory and emotional regulation.', vi: 'Thiếu ngủ làm suy giảm rõ rệt trí nhớ làm việc và khả năng điều tiết cảm xúc.', tip: 'Từ học thuật: "deprivation", "markedly impairs".' },
            { id: 'di2_10', accent: 'en-CA', text: 'Vertical farming drastically reduces agricultural water consumption in cities.', vi: 'Nông nghiệp thẳng đứng giúp giảm mạnh lượng nước tiêu thụ nông nghiệp tại đô thị.', tip: 'Trạng từ mạnh: "drastically reduces".' }
        ]
    }
];

export const EXTRA_ENGLISH_WRITING_PROMPTS = [
    {
        id: 'ielts_t1_energy_graph',
        examType: 'ielts_task1',
        badge: 'IELTS Writing Task 1 • Line Graph',
        targetWords: 150,
        timeMinutes: 20,
        title: 'Electricity Generation by Source (2000–2024)',
        prompt: 'The line graph compares electricity generation (in terawatt-hours) from coal, natural gas, solar, and wind in a European nation between 2000 and 2024. Coal dropped sharply from 180 TWh to 35 TWh, natural gas fluctuated around 95 TWh, while wind rose from 10 to 130 TWh and solar climbed rapidly from 2 to 85 TWh after 2012. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.'
    },
    {
        id: 'ielts_t1_process',
        examType: 'ielts_task1',
        badge: 'IELTS Writing Task 1 • Process Diagram',
        targetWords: 150,
        timeMinutes: 20,
        title: 'Plastic Bottle Recycling Process',
        prompt: 'The diagram illustrates the stages involved in recycling used plastic bottles into new consumer products: (1) household sorting & collection, (2) transport to recycling plant, (3) washing & optical color sorting, (4) shredding into plastic flakes, (5) melting & pelletizing into resin pellets, and (6) molding into new bottles or polyester fibers. Summarize the main stages clearly using appropriate passive structures.'
    },
    {
        id: 'ielts_t2_ai_jobs',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Problem & Solution',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Automation, AI & Future Employment',
        prompt: 'Rapid advancements in artificial intelligence and automation are replacing many routine jobs across industries. What problems might this create for workers and society, and what practical measures can governments and educators take to address these challenges?'
    },
    {
        id: 'ielts_t2_health_tax',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Agree / Disagree',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Sugar Tax & Public Health',
        prompt: 'Some public health experts argue that imposing heavy taxes on sugary beverages and ultra-processed foods is the most effective way to combat rising obesity rates. To what extent do you agree or disagree with this view?'
    },
    {
        id: 'toeic_email_chairs',
        examType: 'toeic_email',
        badge: 'TOEIC Writing • Q6–7 Email Reply',
        targetWords: 100,
        timeMinutes: 10,
        title: 'Apologizing for a Delayed Shipment & Offering Compensation',
        prompt: 'You received an email from a corporate client, Mr. Grant, complaining that his order of 40 ergonomic office chairs (#ORD-8821) arrived four days late and two chairs had scratched armrests. Write a polite business reply apologizing for the delay, explaining that two replacement chairs will ship free via express courier tomorrow, and offering a 10% credit on his next invoice.'
    },
    {
        id: 'toeic_essay_remote_office',
        examType: 'toeic_essay',
        badge: 'TOEIC Writing • Q8 Opinion Essay',
        targetWords: 300,
        timeMinutes: 30,
        title: 'Flexible Hybrid Schedules vs. Fixed Office Hours',
        prompt: 'Some corporate managers argue that fixed office hours create stronger teamwork and faster decision-making, while others believe flexible hybrid schedules lead to higher productivity and lower staff turnover. Which workplace policy do you prefer? Support your opinion with specific reasons and practical examples.'
    }
];
