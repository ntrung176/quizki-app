/**
 * Exam-Grade TOEIC Half-Test (40 Questions • 35 Minutes)
 * Full 7-Part Structure:
 *  - Listening (20 Qs): Part 1 (3), Part 2 (5), Part 3 2-Voice Dialogues (6), Part 4 Talks (6)
 *  - Reading (20 Qs): Part 5 (8), Part 6 Memo Completion (4), Part 7 Single + Double Passages (8)
 */

const P3_DIALOGUE_1 = [
    { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'Hi David, have the brochures for the Singapore trade expo arrived from BrightPrint yet?' },
    { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'Not yet, Elena. They called this morning to say their binding machine broke down, so delivery is pushed to Thursday afternoon.' },
    { speaker: 'Woman (US)', gender: 'female', accent: 'en-US', text: 'Thursday afternoon? Our flight leaves at seven on Friday morning! Can they send at least two hundred copies by courier tomorrow instead?' },
    { speaker: 'Man (UK)', gender: 'male', accent: 'en-GB', text: 'Good idea. I will ring the print manager right now and ask him to prioritize a partial batch—and I will also upload a QR code PDF to our booth tablets just in case.' }
];

const P3_DIALOGUE_2 = [
    { speaker: 'Man (AU)', gender: 'male', accent: 'en-AU', text: 'Welcome to Harborview Conference Hotel. How may I assist you today?' },
    { speaker: 'Woman (CA)', gender: 'female', accent: 'en-CA', text: 'Hello, I am Sarah Chen from Apex Logistics. We booked the Cypress Ballroom for eighty guests on November 14, but our registration count just jumped to one hundred and ten.' },
    { speaker: 'Man (AU)', gender: 'male', accent: 'en-AU', text: 'Let me check our availability. The Cypress Ballroom caps at ninety, but the Grand Marina Hall is open on November 14 and comfortably holds up to one hundred and fifty.' },
    { speaker: 'Woman (CA)', gender: 'female', accent: 'en-CA', text: 'That sounds ideal. Does upgrading change our catering deadline?' },
    { speaker: 'Man (AU)', gender: 'male', accent: 'en-AU', text: 'Only slightly—the chef will need your final vegetarian meal counts by November 9 instead of November 11, and I can waive the room-transfer fee since you are a corporate member.' }
];

const P4_TALK_1 = 'Good morning, everyone. Before we begin testing the Version 4.2 warehouse scanner app, I want to remind all regional supervisors about next week’s inventory audit. Starting Monday at 6:00 A.M., aisles C through G in the northern depot will be temporarily closed to forklifts while auditors verify high-value electronics. Please reroute outgoing pallets through Dock 4 until noon on Tuesday. Also, remember to submit any damaged-barcode logs through the new intranet portal rather than emailing spreadsheets to Accounting.';

const P4_TALK_2 = 'Thank you for joining this afternoon’s guided tour of the Crestwood Botanical Conservatory. Built in 1928, our glass dome currently houses over 1,400 subtropical species collected from four continents. In about ten minutes, our head botanist, Dr. Hannah Okafor, will demonstrate orchid pollination techniques inside the East Pavilion. Photography without flash is welcome throughout the greenhouse, though visitors are kindly asked to leave backpacks larger than a handbag in the complimentary lockers beside the south entrance.';

const P6_MEMO = `MEMORANDUM
To: All Regional Sales Representatives
From: Victor Morales, VP of Commercial Operations
Date: March 18
Subject: Updated Travel Reimbursement Policy

Beginning April 1, all employees traveling for client meetings must book airfare and lodging through the company’s approved TravelDesk portal. Reservations made through external websites will no longer qualify for automatic [1] ______, unless written approval is obtained beforehand.

In addition, the daily meal allowance for domestic trips has been raised from $55 to $70 to reflect current hospitality prices. [2] ______. Receipts exceeding $25 must still be photographed and attached to your monthly expense report.

Please complete the ten-minute TravelDesk tutorial on the HR hub [3] ______ March 28 so your corporate credit card remains active. Anyone experiencing login errors should contact the IT help desk [4] ______.`;

const P7_SINGLE = `NOTICE TO TENANTS — OAKRIDGE BUSINESS TOWER
Scheduled HVAC Upgrade & Weekend Access

To improve air circulation and lower energy usage across floors 5 through 12, building engineers will replace two main cooling units this Saturday, June 14, from 7:00 A.M. to 4:00 P.M. During this window, central air conditioning will be turned off on the affected floors, and the service elevator near the west loading bay will be reserved exclusively for contractors.

Tenants who need to work in their offices on Saturday may still enter through the north lobby using their standard keycards, and portable cooling fans will be available for checkout at the ground-floor security desk. Normal cooling and full elevator service will resume by 5:00 P.M. Saturday. Questions regarding sensitive server rooms should be directed to Facilities Manager Kenji Sato at ext. 412 before Thursday at noon.`;

const P7_DOUBLE = `[Document 1 — Email]
From: orders@veloxpackaging.com
To: m.alvarez@purebeanroasters.com
Date: October 3
Subject: Order #VP-88412 Shipping Confirmation

Dear Ms. Alvarez,
Your order of 5,000 compostable 12-oz coffee bags (Matte Olive, Custom Logo Print) has passed quality inspection and will depart our Portland facility on October 4 via Northwest Freight. Estimated arrival at your Seattle roastery is October 6 by 3:00 P.M.
Please note that because you selected our Eco-Bulk Tier, your order includes a 12% volume discount and complimentary pallet wrapping. The remaining balance of $1,840 is due within 30 days of delivery.

[Document 2 — Customer Reply]
From: m.alvarez@purebeanroasters.com
To: orders@veloxpackaging.com
Date: October 7
Subject: Re: Order #VP-88412 Shipping Confirmation

Hello Velox Team,
The shipment arrived right on time yesterday afternoon, and the print quality looks sharp. However, when our warehouse lead counted the cartons this morning, we received only 4,200 bags instead of 5,000—two cartons of 400 units appear to be missing from the pallet.
Since our autumn seasonal launch begins on October 12, could you expedite the missing 800 bags by air courier at no extra charge, or adjust our invoice accordingly if they cannot arrive by October 10?`;

export const TOEIC_HALF_TEST = {
    id: 'full_toeic_half_40',
    examType: 'toeic',
    isFullLength: true,
    badge: 'TOEIC Half-Test • Đủ 7 Parts',
    title: 'Đề Thi Thử TOEIC Chuẩn ETS (40 Câu • Đủ Part 1–7)',
    subtitle: '20 câu Listening (Part 1–4 gồm hội thoại 2 giọng Nam–Nữ US/UK/AU/CA) + 20 câu Reading (Part 5–6–7 đơn & kép). Quy đổi điểm 990.',
    durationMinutes: 35,
    questions: [
        // === PART 1 (3 Qs) ===
        {
            id: 'th_l01', skill: 'Listening', skillTab: 'dictation', section: 'Part 1 • Photo Statement', accent: 'en-US',
            sceneId: 'expo_booth',
            audioScript: 'Statement A: The technicians are dismantling a wooden fence. Statement B: A woman is arranging product brochures on a display table. Statement C: Several commuters are boarding a city bus. Statement D: The conference table is completely empty.',
            prompt: 'Quan sát hình ảnh phía trên, nghe 4 câu mô tả (A–D) giọng Mỹ (US) và chọn câu mô tả đúng nhất:',
            options: ['Statement (A)', 'Statement (B)', 'Statement (C)', 'Statement (D)'],
            correctIndex: 1,
            explanation: 'Statement (B): "A woman is arranging product brochures on a display table" khớp chính xác hình ảnh nhân viên nữ đang sắp xếp tờ rơi trên bàn trưng bày.'
        },
        {
            id: 'th_l02', skill: 'Listening', skillTab: 'dictation', section: 'Part 1 • Photo Statement', accent: 'en-GB',
            sceneId: 'warehouse_boxes',
            audioScript: 'Statement A: Boxes have been stacked neatly against a warehouse wall. Statement B: A driver is washing the windshield of a delivery truck. Statement C: Workers are painting lines on an outdoor parking lot. Statement D: Two passengers are carrying suitcases down an escalator.',
            prompt: 'Quan sát hình ảnh phía trên, nghe 4 câu mô tả (A–D) giọng Anh (UK) và chọn câu mô tả đúng nhất:',
            options: ['Statement (A)', 'Statement (B)', 'Statement (C)', 'Statement (D)'],
            correctIndex: 0,
            explanation: 'Statement (A) dùng cấu trúc bị động trạng thái chuẩn Part 1: "Boxes have been stacked neatly against a warehouse wall."'
        },
        {
            id: 'th_l03', skill: 'Listening', skillTab: 'dictation', section: 'Part 1 • Photo Statement', accent: 'en-AU',
            sceneId: 'patio_umbrellas',
            audioScript: 'Statement A: Dining chairs are being stacked on top of the tables. Statement B: A chef is slicing vegetables beside a sink. Statement C: Outdoor umbrellas have been opened over the patio seating area. Statement D: Customers are waiting in line to pay at the counter.',
            prompt: 'Quan sát hình ảnh phía trên, nghe 4 câu mô tả (A–D) giọng Úc (AU) và chọn câu mô tả đúng nhất:',
            options: ['Statement (A)', 'Statement (B)', 'Statement (C)', 'Statement (D)'],
            correctIndex: 2,
            explanation: 'Statement (C): "Outdoor umbrellas have been opened over the patio seating area" mô tả đúng trạng thái những chiếc ô đã mở phía trên bàn ghế sân hiên.'
        },

        // === PART 2 (5 Qs) ===
        {
            id: 'th_l04', skill: 'Listening', skillTab: 'dictation', section: 'Part 2 • Q&A (US)', accent: 'en-US',
            audioScript: 'When will the renovated fitness center reopen to employees?',
            prompt: 'Nghe câu hỏi (US) và chọn câu trả lời phù hợp nhất:',
            options: [
                'Right beside the cafeteria.',
                'First thing Monday morning, according to Facilities.',
                'Yes, I renewed my gym pass yesterday.',
                'About twenty-five treadmills.'
            ],
            correctIndex: 1,
            explanation: 'Câu hỏi "When" (Khi nào) → đáp án chỉ thời điểm: "First thing Monday morning".'
        },
        {
            id: 'th_l05', skill: 'Listening', skillTab: 'dictation', section: 'Part 2 • Q&A (UK)', accent: 'en-GB',
            audioScript: 'Would you prefer to review the supplier contract before lunch or later this afternoon?',
            prompt: 'Nghe câu hỏi lựa chọn (UK) và chọn phản hồi tự nhiên nhất:',
            options: [
                'Either time works for me—my schedule is clear today.',
                'No, the supplier is based in Manchester.',
                'I reviewed three pages last Friday.',
                'Yes, I already ordered sandwiches.'
            ],
            correctIndex: 0,
            explanation: 'Câu hỏi lựa chọn "A or B?" chuẩn TOEIC Part 2 thường trả lời gián tiếp bằng "Either time works for me".'
        },
        {
            id: 'th_l06', skill: 'Listening', skillTab: 'dictation', section: 'Part 2 • Q&A (AU)', accent: 'en-AU',
            audioScript: 'Why was the quarterly marketing presentation postponed until next Thursday?',
            prompt: 'Nghe câu hỏi (AU) và chọn phản hồi chính xác:',
            options: [
                'In Conference Room B on the fourth floor.',
                'The regional sales figures were still being audited.',
                'Yes, she presented very clearly.',
                'No later than five o’clock.'
            ],
            correctIndex: 1,
            explanation: 'Câu hỏi "Why" không nhất thiết trả lời bằng "Because..." → nêu nguyên nhân trực tiếp: số liệu doanh thu vẫn đang được kiểm toán.'
        },
        {
            id: 'th_l07', skill: 'Listening', skillTab: 'dictation', section: 'Part 2 • Q&A (CA)', accent: 'en-CA',
            audioScript: 'Could you double-check whether the projector cable is packed in the travel case?',
            prompt: 'Nghe câu yêu cầu (CA) và chọn phản hồi phù hợp:',
            options: [
                'Sure, I will look inside right now.',
                'The project was approved in April.',
                'At the downtown electronics fair.',
                'Usually once every six months.'
            ],
            correctIndex: 0,
            explanation: 'Câu yêu cầu lịch sự "Could you double-check..." → "Sure, I will look inside right now." (Bẫy phát âm giống: projector vs project).'
        },
        {
            id: 'th_l08', skill: 'Listening', skillTab: 'dictation', section: 'Part 2 • Q&A (US)', accent: 'en-US',
            audioScript: 'Didn’t Mr. Patel already sign off on the revised architectural blueprints?',
            prompt: 'Nghe câu hỏi phủ định (US) và chọn phản hồi tự nhiên nhất:',
            options: [
                'Yes, the building has twelve floors.',
                'Actually, he requested one minor change to the lobby lighting first.',
                'With a blue ballpoint pen.',
                'Near the main train station.'
            ],
            correctIndex: 1,
            explanation: 'Câu hỏi phủ định xác nhận → phản hồi "Actually, he requested one minor change..." giải thích lý do chưa ký duyệt.'
        },

        // === PART 3 — 2-VOICE DIALOGUE 1 (3 Qs) ===
        {
            id: 'th_l09', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (1/3)', accent: 'en-US / en-GB',
            dialogueTurns: P3_DIALOGUE_1, prompt: 'Why has the brochure delivery been delayed?',
            options: [
                'The design file contained spelling errors.',
                'A piece of printing equipment malfunctioned.',
                'The courier lost the shipment at the airport.',
                'The order was submitted after the deadline.'
            ],
            correctIndex: 1,
            explanation: 'Người đàn ông nói: "their binding machine broke down" → thiết bị đóng sách bị hỏng (malfunctioned).'
        },
        {
            id: 'th_l10', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (2/3)', accent: 'en-US / en-GB',
            dialogueTurns: P3_DIALOGUE_1, prompt: 'Why is the woman concerned about receiving the brochures on Thursday afternoon?',
            options: [
                'The trade expo begins on Wednesday night.',
                'Her team has an early Friday morning flight.',
                'The office warehouse closes on Thursdays.',
                'The client asked to cancel the booth.'
            ],
            correctIndex: 1,
            explanation: 'Người phụ nữ nói: "Our flight leaves at seven on Friday morning!" nên chiều thứ Năm là quá gấp.'
        },
        {
            id: 'th_l11', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (3/3)', accent: 'en-US / en-GB',
            dialogueTurns: P3_DIALOGUE_1, prompt: 'What backup plan does the man suggest?',
            options: [
                'Hiring a local printer in Singapore',
                'Postponing their flight until Friday evening',
                'Putting a digital QR code version on their booth tablets',
                'Printing black-and-white flyers in the office'
            ],
            correctIndex: 2,
            explanation: 'Người đàn ông đề xuất: "upload a QR code PDF to our booth tablets just in case."'
        },

        // === PART 3 — 2-VOICE DIALOGUE 2 (3 Qs) ===
        {
            id: 'th_l12', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (1/3)', accent: 'en-AU / en-CA',
            dialogueTurns: P3_DIALOGUE_2, prompt: 'Why is Sarah Chen contacting the hotel?',
            options: [
                'To cancel her company’s annual conference',
                'To request a larger event room for additional attendees',
                'To complain about faulty audio equipment',
                'To reserve overnight suites for keynote speakers'
            ],
            correctIndex: 1,
            explanation: 'Số người đăng ký tăng từ 80 lên 110 người, vượt sức chứa 90 của Cypress Ballroom → cần đổi sang phòng lớn hơn.'
        },
        {
            id: 'th_l13', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (2/3)', accent: 'en-AU / en-CA',
            dialogueTurns: P3_DIALOGUE_2, prompt: 'What is the maximum capacity of the Grand Marina Hall?',
            options: ['80 guests', '90 guests', '110 guests', '150 guests'],
            correctIndex: 3,
            explanation: 'Nhân viên khách sạn nói: "the Grand Marina Hall... comfortably holds up to one hundred and fifty."'
        },
        {
            id: 'th_l14', skill: 'Listening', skillTab: 'dictation', section: 'Part 3 • Hội thoại 2 giọng (3/3)', accent: 'en-AU / en-CA',
            dialogueTurns: P3_DIALOGUE_2, prompt: 'What benefit does the hotel offer Apex Logistics because of its corporate membership?',
            options: [
                'Free vegetarian meals for all guests',
                'No charge for transferring to the bigger hall',
                'Complimentary airport shuttle vans',
                'An extension of the catering deadline to November 13'
            ],
            correctIndex: 1,
            explanation: '"I can waive the room-transfer fee since you are a corporate member" (waive fee = miễn phí đổi phòng).'
        },

        // === PART 4 — SHORT TALKS (6 Qs) ===
        {
            id: 'th_l15', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Short Talk (US)', accent: 'en-US',
            audioScript: P4_TALK_1, prompt: 'Who is the intended audience for this announcement?',
            options: ['Software customers', 'Regional warehouse supervisors', 'External financial auditors', 'Delivery truck drivers'],
            correctIndex: 1,
            explanation: 'Câu mở đầu nêu rõ: "I want to remind all regional supervisors about next week’s inventory audit."'
        },
        {
            id: 'th_l16', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Short Talk (US)', accent: 'en-US',
            audioScript: P4_TALK_1, prompt: 'What are listeners asked to do while aisles C through G are closed?',
            options: [
                'Pause all shipments until Wednesday',
                'Redirect outgoing pallets via Dock 4',
                'Move electronics to the southern depot',
                'Turn off the Version 4.2 scanner app'
            ],
            correctIndex: 1,
            explanation: 'Audio nói: "Please reroute outgoing pallets through Dock 4 until noon on Tuesday."'
        },
        {
            id: 'th_l17', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Short Talk (US)', accent: 'en-US',
            audioScript: P4_TALK_1, prompt: 'How should damaged-barcode logs now be reported?',
            options: [
                'By emailing spreadsheets to Accounting',
                'By submitting them on the intranet portal',
                'By calling the northern depot manager',
                'By attaching paper slips to each pallet'
            ],
            correctIndex: 1,
            explanation: '"submit any damaged-barcode logs through the new intranet portal rather than emailing spreadsheets".'
        },
        {
            id: 'th_l18', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Tour Guide (UK)', accent: 'en-GB',
            audioScript: P4_TALK_2, prompt: 'Where is this announcement taking place?',
            options: ['A natural history museum', 'A botanical conservatory', 'An agricultural university', 'A city art gallery'],
            correctIndex: 1,
            explanation: '"guided tour of the Crestwood Botanical Conservatory" (vườn bách thảo nhà kính).'
        },
        {
            id: 'th_l19', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Tour Guide (UK)', accent: 'en-GB',
            audioScript: P4_TALK_2, prompt: 'What will happen in about ten minutes?',
            options: [
                'The glass dome roof will open.',
                'Dr. Okafor will demonstrate orchid pollination.',
                'The south entrance lockers will close.',
                'Souvenir plants will go on sale.'
            ],
            correctIndex: 1,
            explanation: '"In about ten minutes, our head botanist, Dr. Hannah Okafor, will demonstrate orchid pollination techniques inside the East Pavilion."'
        },
        {
            id: 'th_l20', skill: 'Listening', skillTab: 'dictation', section: 'Part 4 • Tour Guide (UK)', accent: 'en-GB',
            audioScript: P4_TALK_2, prompt: 'What rule applies to visitors inside the greenhouse?',
            options: [
                'Photography is completely prohibited.',
                'Large backpacks must be stored in lockers.',
                'Lockers require a five-pound deposit.',
                'Visitors must remain outside the East Pavilion.'
            ],
            correctIndex: 1,
            explanation: '"visitors are kindly asked to leave backpacks larger than a handbag in the complimentary lockers".'
        },

        // === PART 5 — GRAMMAR & LEXIS (8 Qs) ===
        {
            id: 'th_r01', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'The board praised Ms. Lin for her ______ approach to resolving the cross-border supply shortage.',
            options: ['innovate', 'innovation', 'innovative', 'innovatively'], correctIndex: 2,
            explanation: 'Trước danh từ "approach" cần tính từ → innovative (đổi mới, sáng tạo).'
        },
        {
            id: 'th_r02', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: '______ the heavy snowfall along the coastal highway, every regional parcel arrived before noon.',
            options: ['Although', 'Despite', 'Unless', 'Whereas'], correctIndex: 1,
            explanation: 'Theo sau là cụm danh từ ("the heavy snowfall...") → giới từ chỉ sự nhượng bộ Despite.'
        },
        {
            id: 'th_r03', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'Once the quality-assurance team ______ the final firmware test, production will resume immediately.',
            options: ['completes', 'completed', 'will complete', 'completing'], correctIndex: 0,
            explanation: 'Trong mệnh đề trạng ngữ chỉ thời gian ("Once..."), dùng Hiện tại đơn (completes) để diễn tả sự việc tương lai.'
        },
        {
            id: 'th_r04', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'Subscribers who renew their annual plan early are ______ for a twenty-percent loyalty credit.',
            options: ['eligible', 'applicable', 'attainable', 'compatible'], correctIndex: 0,
            explanation: 'Cụm cố định TOEIC kinh điển: be eligible for something (đủ điều kiện hưởng quyền lợi gì).'
        },
        {
            id: 'th_r05', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'The legal advisor recommended that the joint venture agreement ______ before Friday’s board vote.',
            options: ['is revised', 'be revised', 'was revised', 'revising'], correctIndex: 1,
            explanation: 'Thức giả định (Subjunctive): recommend that + S + (should) + V nguyên mẫu bị động → be revised.'
        },
        {
            id: 'th_r06', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'Neither the branch manager nor the regional auditors ______ found any discrepancy in the Q3 ledger.',
            options: ['has', 'have', 'was', 'is'], correctIndex: 1,
            explanation: 'Cấu trúc "Neither A nor B" chia động từ theo chủ ngữ gần nhất (B = "the regional auditors" số nhiều) → have.'
        },
        {
            id: 'th_r07', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'Customers may return unopened kitchen appliances ______ thirty days of purchase for a full refund.',
            options: ['among', 'between', 'within', 'beside'], correctIndex: 2,
            explanation: '"within thirty days of purchase" = trong vòng 30 ngày kể từ lúc mua.'
        },
        {
            id: 'th_r08', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
            prompt: 'Operating expenses rose sharply this quarter, ______ due to rising maritime fuel surcharges.',
            options: ['primarily', 'primary', 'primacy', 'prime'], correctIndex: 0,
            explanation: 'Cần trạng từ bổ nghĩa cho cụm giới từ "due to..." → primarily due to (chủ yếu là do).'
        },

        // === PART 6 — MEMO COMPLETION (4 Qs) ===
        {
            id: 'th_r09', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 6 [1]',
            passageTitle: 'Part 6 • Corporate Travel Memo', passage: P6_MEMO,
            prompt: 'Chọn từ đúng điền vào chỗ trống [1]: "...will no longer qualify for automatic [1] ______, unless written approval is obtained beforehand."',
            options: ['reimburse', 'reimbursement', 'reimbursed', 'reimbursing'],
            correctIndex: 1,
            explanation: 'Sau tính từ "automatic" cần danh từ → reimbursement (khoản hoàn trả công tác phí).'
        },
        {
            id: 'th_r10', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 6 [2]',
            passageTitle: 'Part 6 • Corporate Travel Memo', passage: P6_MEMO,
            prompt: 'Chọn câu phù hợp nhất điền vào chỗ trống [2] để nối mạch đoạn văn:',
            options: [
                'International flights will instead be booked through local travel agencies.',
                'This adjustment applies automatically to all trips beginning on or after April 1.',
                'The cafeteria on the second floor will also introduce a summer menu.',
                'Employees should therefore purchase their own airline insurance policies.'
            ],
            correctIndex: 1,
            explanation: 'Câu trước nói về việc tăng hạn mức ăn từ $55 lên $70 → câu nối tự nhiên nhất là "This adjustment applies automatically to all trips beginning on or after April 1."'
        },
        {
            id: 'th_r11', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 6 [3]',
            passageTitle: 'Part 6 • Corporate Travel Memo', passage: P6_MEMO,
            prompt: 'Chọn giới từ đúng điền vào chỗ trống [3]: "Please complete the ten-minute TravelDesk tutorial on the HR hub [3] ______ March 28..."',
            options: ['by', 'during', 'since', 'throughout'],
            correctIndex: 0,
            explanation: 'Chỉ hạn chót hoàn thành khóa hướng dẫn trước/chậm nhất ngày 28/3 → giới từ "by".'
        },
        {
            id: 'th_r12', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 6 [4]',
            passageTitle: 'Part 6 • Corporate Travel Memo', passage: P6_MEMO,
            prompt: 'Chọn trạng từ đúng điền vào chỗ trống [4]: "...should contact the IT help desk [4] ______."',
            options: ['prompt', 'promptness', 'promptly', 'prompted'],
            correctIndex: 2,
            explanation: 'Bổ nghĩa cho động từ "contact" → trạng từ promptly (ngay lập tức, kịp thời).'
        },

        // === PART 7 — SINGLE PASSAGE (4 Qs) ===
        {
            id: 'th_r13', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Single (1/4)',
            passageTitle: 'Part 7 • Tenant Notice (Oakridge Business Tower)', passage: P7_SINGLE,
            prompt: 'What is the main purpose of this notice?',
            options: [
                'To announce a permanent increase in weekend security patrols',
                'To inform office tenants about scheduled weekend air-conditioning maintenance',
                'To request bids from HVAC contractors for floors 1 through 4',
                'To relocate server rooms to the ground floor'
            ],
            correctIndex: 1,
            explanation: 'Thông báo nhằm báo trước cho khách thuê về việc nâng cấp hệ thống điều hòa (HVAC) vào Thứ Bảy 14/6.'
        },
        {
            id: 'th_r14', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Single (2/4)',
            passageTitle: 'Part 7 • Tenant Notice (Oakridge Business Tower)', passage: P7_SINGLE,
            prompt: 'Which area of the building will NOT be available to regular tenants from 7:00 A.M. to 4:00 P.M. on Saturday?',
            options: [
                'The north lobby entrance',
                'The ground-floor security desk',
                'The service elevator near the west loading bay',
                'Offices located on floors 5 through 12'
            ],
            correctIndex: 2,
            explanation: '"the service elevator near the west loading bay will be reserved exclusively for contractors" (chỉ dành riêng cho nhà thầu).'
        },
        {
            id: 'th_r15', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Single (3/4)',
            passageTitle: 'Part 7 • Tenant Notice (Oakridge Business Tower)', passage: P7_SINGLE,
            prompt: 'What accommodation is being offered to tenants who work on Saturday?',
            options: [
                'Complimentary access to temporary cooling fans',
                'Reduced monthly rent for June',
                'Free parking in the west loading bay',
                'Alternative desks on floors 1 through 4'
            ],
            correctIndex: 0,
            explanation: '"portable cooling fans will be available for checkout at the ground-floor security desk."'
        },
        {
            id: 'th_r16', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Single (4/4)',
            passageTitle: 'Part 7 • Tenant Notice (Oakridge Business Tower)', passage: P7_SINGLE,
            prompt: 'When is the deadline to contact Kenji Sato about server room concerns?',
            options: ['Thursday at 12:00 P.M.', 'Friday at 5:00 P.M.', 'Saturday at 7:00 A.M.', 'Saturday at 4:00 P.M.'],
            correctIndex: 0,
            explanation: 'Câu cuối ghi rõ: "before Thursday at noon" (trước 12 giờ trưa thứ Năm).'
        },

        // === PART 7 — DOUBLE PASSAGE (4 Qs) ===
        {
            id: 'th_r17', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Double (1/4)',
            passageTitle: 'Part 7 • Double Passage (Order Confirmation + Customer Reply)', passage: P7_DOUBLE,
            prompt: 'When did the coffee bag shipment actually reach PureBean Roasters?',
            options: ['October 3', 'October 4', 'October 6', 'October 7'],
            correctIndex: 2,
            explanation: 'Email 2 gửi ngày October 7 viết "arrived right on time yesterday afternoon" → hôm qua là ngày October 6 (khớp dự kiến ở Email 1).'
        },
        {
            id: 'th_r18', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Double (2/4)',
            passageTitle: 'Part 7 • Double Passage (Order Confirmation + Customer Reply)', passage: P7_DOUBLE,
            prompt: 'What perk did Ms. Alvarez receive for selecting the Eco-Bulk Tier?',
            options: [
                'Free express air courier shipping',
                'A 12% discount and free pallet wrapping',
                'Extended 60-day payment terms',
                'Two bonus cartons of coffee bags'
            ],
            correctIndex: 1,
            explanation: 'Email 1 nêu: "includes a 12% volume discount and complimentary pallet wrapping."'
        },
        {
            id: 'th_r19', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Double (3/4)',
            passageTitle: 'Part 7 • Double Passage (Order Confirmation + Customer Reply)', passage: P7_DOUBLE,
            prompt: 'What problem did the warehouse lead discover on October 7?',
            options: [
                'The matte olive logo color was misprinted.',
                'Eight hundred bags were missing from the delivery.',
                'The pallet wrapping tore during transit.',
                'The invoice overcharged for pallet wrapping.'
            ],
            correctIndex: 1,
            explanation: 'Đặt 5,000 túi nhưng chỉ nhận được 4,200 túi → thiếu 2 thùng × 400 = 800 túi.'
        },
        {
            id: 'th_r20', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Reading • Part 7 Double (4/4)',
            passageTitle: 'Part 7 • Double Passage (Order Confirmation + Customer Reply)', passage: P7_DOUBLE,
            prompt: 'What does Ms. Alvarez request if Velox cannot deliver the remaining bags by October 10?',
            options: [
                'Canceling the entire $1,840 order',
                'Postponing the autumn launch until November',
                'Reducing the remaining invoice amount accordingly',
                'Switching to a different freight carrier for future orders'
            ],
            correctIndex: 2,
            explanation: 'Câu cuối Email 2: "or adjust our invoice accordingly if they cannot arrive by October 10."'
        }
    ]
};
