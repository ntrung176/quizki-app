/**
 * Additional Timed Diagnostic Mini-Tests (+4 Complete Exams = 48 Questions):
 * - TOEIC Set 2: Business & Operations (Target 750+)
 * - TOEIC Set 3: Executive & Mastery (Target 850–990)
 * - IELTS Set 2: Academic Band 7.0–7.5 (Technology & Society)
 * - IELTS Set 3: Academic Band 8.0+ (Environment & Economics)
 */

export const EXTRA_ENGLISH_MINI_TESTS = [
    {
        id: 'mini_toeic_business_750',
        examType: 'toeic',
        badge: 'TOEIC 750+ • 10 Phút',
        title: 'Đề Thi Thử TOEIC Công Sở & Tài Chính (Set 2)',
        subtitle: '12 câu chuẩn ETS mức 750+: Nghe đa giọng (4 câu), Part 5 Từ loại & Collocations (4 câu), Part 7 Thông báo Nội bộ (4 câu).',
        durationMinutes: 10,
        questions: [
            {
                id: 'mt2_l1', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 2', accent: 'en-US',
                audioScript: 'When will the revised catalog be sent to the printing vendor?',
                prompt: 'Nghe câu hỏi (giọng Mỹ - US) và chọn phản hồi tự nhiên nhất:',
                options: ['As soon as the cover photo is approved.', 'About five hundred glossy copies.', 'At the downtown convention hall.', 'Yes, she revised the contract yesterday.'],
                correctIndex: 0, explanation: 'Câu hỏi "When..." → đáp án chỉ thời điểm: "As soon as the cover photo is approved."'
            },
            {
                id: 'mt2_l2', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 2', accent: 'en-GB',
                audioScript: 'Would you like me to reserve the conference room for two o’clock or three thirty?',
                prompt: 'Nghe câu hỏi lựa chọn (giọng Anh - UK) và chọn câu trả lời hợp lý:',
                options: ['Yes, I really enjoyed the conference.', 'Three thirty works better since my flight lands at one.', 'On the fourth floor beside reception.', 'Mr. Carter reserved it last Tuesday.'],
                correctIndex: 1, explanation: 'Câu hỏi lựa chọn A or B ("two o’clock or three thirty") → chọn 1 phương án + lý do.'
            },
            {
                id: 'mt2_l3', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 3', accent: 'en-AU',
                audioScript: 'Hi Elena, our supplier called to say the leather upholstery fabric is out of stock until Friday. Should we notify the hotel client about a two-day delivery delay, or switch to the alternative shade?',
                prompt: 'Nghe (giọng Úc - AU): Vấn đề gì đang xảy ra với đơn hàng ghế cho khách sạn?',
                options: ['The client canceled the order.', 'The required leather fabric is temporarily unavailable.', 'The delivery truck broke down.', 'The invoice had an incorrect total.'],
                correctIndex: 1, explanation: 'Audio nói rõ: "the leather upholstery fabric is out of stock until Friday."'
            },
            {
                id: 'mt2_l4', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 4', accent: 'en-CA',
                audioScript: 'Good morning, staff. Starting Monday, all employees must scan their updated security badges at the north garage gate. Anyone who has not picked up a new badge should visit Security Desk B before five P.M. today.',
                prompt: 'Nghe thông báo (giọng Canada - CA): Nhân viên chưa nhận thẻ từ mới cần làm gì?',
                options: ['Park in the south garage all week', 'Go to Security Desk B before 5:00 P.M. today', 'Email Human Resources on Monday morning', 'Use their old badge until the end of the month'],
                correctIndex: 1, explanation: '"should visit Security Desk B before five P.M. today."'
            },
            {
                id: 'mt2_r1', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'The logistics coordinator negotiated a ____ lower shipping rate for bulk pallets.',
                options: ['consider', 'considerable', 'considerably', 'consideration'],
                correctIndex: 2, explanation: 'Trước tính từ so sánh hơn "lower" cần trạng từ nhấn mạnh mức độ → considerably.'
            },
            {
                id: 'mt2_r2', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'Mr. Lim will manage the Singapore branch ____ Ms. Patel returns from sabbatical.',
                options: ['until', 'during', 'among', 'despite'],
                correctIndex: 0, explanation: 'Sau chỗ trống là mệnh đề S+V ("Ms. Patel returns...") mang nghĩa "cho đến khi" → until.'
            },
            {
                id: 'mt2_r3', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'All lab technicians are required to ____ safety goggles whenever handling solvents.',
                options: ['wear', 'wearing', 'worn', 'wore'],
                correctIndex: 0, explanation: 'Cấu trúc "be required to + V-bare" → wear.'
            },
            {
                id: 'mt2_r4', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'To ____ customer inquiries more promptly, the retailer deployed a 24/7 support desk.',
                options: ['address', 'appear', 'arrive', 'apply'],
                correctIndex: 0, explanation: 'Collocation công sở TOEIC: address inquiries / concerns (xử lý, giải quyết thắc mắc).'
            },
            {
                id: 'mt2_p7_1', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'MEMO: Effective September 1, Apex Software will transition to a single cloud payroll platform called PayStream. All employees must log in using their company email and verify their bank routing numbers by August 24. Paper pay stubs will be discontinued after the August 31 pay date, though PDF statements will remain downloadable for seven years. Finance will host two 30-minute Q&A sessions on August 20 at 10:00 A.M. and 3:00 P.M. in Room 402.',
                prompt: 'What is the main purpose of this memo?',
                options: ['To announce an increase in annual salaries', 'To inform staff about switching to a new online payroll system', 'To cancel the August 31 pay date', 'To recruit new accountants for Room 402'],
                correctIndex: 1, explanation: 'Memo thông báo chuyển sang hệ thống bảng lương đám mây PayStream từ 1/9.'
            },
            {
                id: 'mt2_p7_2', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'MEMO: Effective September 1, Apex Software will transition to a single cloud payroll platform called PayStream. All employees must log in using their company email and verify their bank routing numbers by August 24. Paper pay stubs will be discontinued after the August 31 pay date, though PDF statements will remain downloadable for seven years. Finance will host two 30-minute Q&A sessions on August 20 at 10:00 A.M. and 3:00 P.M. in Room 402.',
                prompt: 'What must employees complete by August 24?',
                options: ['Attend both Q&A sessions in Room 402', 'Verify their bank routing numbers on PayStream', 'Download seven years of paper stubs', 'Request a new company email address'],
                correctIndex: 1, explanation: '"verify their bank routing numbers by August 24."'
            },
            {
                id: 'mt2_p7_3', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'MEMO: Effective September 1, Apex Software will transition to a single cloud payroll platform called PayStream. All employees must log in using their company email and verify their bank routing numbers by August 24. Paper pay stubs will be discontinued after the August 31 pay date, though PDF statements will remain downloadable for seven years. Finance will host two 30-minute Q&A sessions on August 20 at 10:00 A.M. and 3:00 P.M. in Room 402.',
                prompt: 'What will end after August 31?',
                options: ['Direct bank deposits', 'Downloadable PDF statements', 'Printed paper pay stubs', 'Access to company email accounts'],
                correctIndex: 2, explanation: '"Paper pay stubs will be discontinued after the August 31 pay date."'
            },
            {
                id: 'mt2_p7_4', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'MEMO: Effective September 1, Apex Software will transition to a single cloud payroll platform called PayStream. All employees must log in using their company email and verify their bank routing numbers by August 24. Paper pay stubs will be discontinued after the August 31 pay date, though PDF statements will remain downloadable for seven years. Finance will host two 30-minute Q&A sessions on August 20 at 10:00 A.M. and 3:00 P.M. in Room 402.',
                prompt: 'How long will each Finance Q&A session last?',
                options: ['15 minutes', '30 minutes', '60 minutes', '90 minutes'],
                correctIndex: 1, explanation: '"two 30-minute Q&A sessions on August 20."'
            }
        ]
    },
    {
        id: 'mini_toeic_mastery_850',
        examType: 'toeic',
        badge: 'TOEIC 850+ • 10 Phút',
        title: 'Đề Thi Thử TOEIC Cao Cấp & Bẫy Tinh Vi (Set 3)',
        subtitle: '12 câu độ khó 850–990: Nghe bẫy gián tiếp (4 câu), Part 5 Đảo ngữ & Thức giả định (4 câu), Part 7 Bài báo Kinh tế (4 câu).',
        durationMinutes: 10,
        questions: [
            {
                id: 'mt3_l1', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 2', accent: 'en-GB',
                audioScript: 'Isn’t the warehouse audit scheduled for next Wednesday?',
                prompt: 'Nghe câu hỏi phủ định (giọng Anh - UK) — chọn phản hồi gián tiếp chuẩn 850+:',
                options: ['Check the updated calendar I emailed this morning.', 'In the newly leased warehouse.', 'Yes, about twelve shipping containers.', 'I audited two courses in college.'],
                correctIndex: 0, explanation: 'Bẫy Part 2 mức 850+: trả lời gián tiếp bằng cách hướng dẫn xem lịch cập nhật.'
            },
            {
                id: 'mt3_l2', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 2', accent: 'en-CA',
                audioScript: 'Why did the board reject the downtown retail lease?',
                prompt: 'Nghe câu hỏi (giọng Canada - CA):',
                options: ['The monthly maintenance fee was unexpectedly high.', 'Next door to the central train station.', 'Only three board members attended.', 'Yes, the lease runs for five years.'],
                correctIndex: 0, explanation: 'Câu hỏi "Why..." → nêu lý do: phí bảo trì hàng tháng quá cao.'
            },
            {
                id: 'mt3_l3', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 3', accent: 'en-US',
                audioScript: 'Before we finalize the software rollout, has IT stress-tested the checkout server under peak holiday traffic? Yes, they simulated fifty thousand concurrent orders yesterday, and latency stayed under half a second.',
                prompt: 'Nghe hội thoại (giọng Mỹ - US): Kết quả bài kiểm tra tải của bộ phận IT thế nào?',
                options: ['The checkout server crashed during testing.', 'The system handled 50,000 simultaneous orders with very low delay.', 'The holiday rollout must be delayed by a week.', 'IT has not started testing the software yet.'],
                correctIndex: 1, explanation: '"simulated fifty thousand concurrent orders... latency stayed under half a second."'
            },
            {
                id: 'mt3_l4', skill: 'Listening', skillTab: 'dictation', section: 'Listening • Part 4', accent: 'en-AU',
                audioScript: 'Welcome aboard the coastal ferry to North Island. Due to choppy winds near the eastern pier, our crossing will take roughly fifty-five minutes instead of the usual forty. Complimentary hot tea is available on the upper deck.',
                prompt: 'Nghe thông báo (giọng Úc - AU): Tại sao chuyến phà kéo dài hơn bình thường?',
                options: ['One engine requires maintenance.', 'Strong winds near the eastern pier slowed the crossing.', 'More passengers boarded than expected.', 'The upper deck is closed for cleaning.'],
                correctIndex: 1, explanation: '"Due to choppy winds near the eastern pier, our crossing will take roughly fifty-five minutes..."'
            },
            {
                id: 'mt3_r1', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: '____ the merger be finalized by December, both headquarters will consolidate IT operations.',
                options: ['Should', 'Were', 'Had', 'Unless'],
                correctIndex: 0, explanation: 'Đảo ngữ câu điều kiện loại 1 trang trọng với "be finalized" (V-bare) → Should.'
            },
            {
                id: 'mt3_r2', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'The revised packaging reduced plastic waste by 40 percent without ____ product durability.',
                options: ['compromise', 'compromising', 'compromised', 'compromises'],
                correctIndex: 1, explanation: 'Sau giới từ "without" + V-ing → compromising (làm ảnh hưởng xấu / giảm độ bền).'
            },
            {
                id: 'mt3_r3', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'Scarcely had the keynote speaker finished ____ dozens of journalists approached the podium.',
                options: ['than', 'when', 'while', 'since'],
                correctIndex: 1, explanation: 'Cấu trúc đảo ngữ C1 cố định: Scarcely / Hardly ... when ... (vừa mới ... thì ...).'
            },
            {
                id: 'mt3_r4', skill: 'Grammar & Part 5', skillTab: 'part5', section: 'Reading • Part 5',
                prompt: 'Because the patent expires next autumn, management is accelerating ____ of a next-generation model.',
                options: ['develop', 'developed', 'development', 'developer'],
                correctIndex: 2, explanation: 'Sau ngoại động từ "accelerating" + "... of" cần danh từ chỉ quá trình → development.'
            },
            {
                id: 'mt3_p7_1', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'BUSINESS BRIEF: Nordic Rail Cargo announced Tuesday that it will electrify its 600-kilometer freight corridor connecting Oslo and Gothenburg by 2028. Backed by a €180 million green infrastructure bond, the upgrade replaces diesel locomotives with regenerative-braking electric engines that recover up to 18 percent of energy on downhill slopes. Analysts note that while construction will temporarily cut daytime freight slots by 15 percent during summer 2026, annual operating fuel expenses are projected to drop by €24 million once complete.',
                prompt: 'How is Nordic Rail Cargo financing the rail electrification project?',
                options: ['By raising passenger ticket fares by 18%', 'Through a €180 million green infrastructure bond', 'By selling its diesel locomotives to Gothenburg', 'Through a €24 million municipal tax rebate'],
                correctIndex: 1, explanation: '"Backed by a €180 million green infrastructure bond."'
            },
            {
                id: 'mt3_p7_2', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'BUSINESS BRIEF: Nordic Rail Cargo announced Tuesday that it will electrify its 600-kilometer freight corridor connecting Oslo and Gothenburg by 2028. Backed by a €180 million green infrastructure bond, the upgrade replaces diesel locomotives with regenerative-braking electric engines that recover up to 18 percent of energy on downhill slopes. Analysts note that while construction will temporarily cut daytime freight slots by 15 percent during summer 2026, annual operating fuel expenses are projected to drop by €24 million once complete.',
                prompt: 'What short-term drawback do analysts expect during summer 2026?',
                options: ['A 15% reduction in daytime freight capacity', 'Complete closure of the Oslo station', 'Higher diesel fuel prices across Europe', 'A two-year delay in bond repayment'],
                correctIndex: 0, explanation: '"construction will temporarily cut daytime freight slots by 15 percent during summer 2026."'
            },
            {
                id: 'mt3_p7_3', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'BUSINESS BRIEF: Nordic Rail Cargo announced Tuesday that it will electrify its 600-kilometer freight corridor connecting Oslo and Gothenburg by 2028. Backed by a €180 million green infrastructure bond, the upgrade replaces diesel locomotives with regenerative-braking electric engines that recover up to 18 percent of energy on downhill slopes. Analysts note that while construction will temporarily cut daytime freight slots by 15 percent during summer 2026, annual operating fuel expenses are projected to drop by €24 million once complete.',
                prompt: 'What is a key feature of the new electric locomotives?',
                options: ['They travel twice as fast as passenger trains.', 'They recapture energy through regenerative braking on descents.', 'They can run on both solar panels and diesel.', 'They require no track maintenance for ten years.'],
                correctIndex: 1, explanation: '"regenerative-braking electric engines that recover up to 18 percent of energy on downhill slopes."'
            },
            {
                id: 'mt3_p7_4', skill: 'Reading Comprehension', skillTab: 'reading', section: 'Reading • Part 7',
                passage: 'BUSINESS BRIEF: Nordic Rail Cargo announced Tuesday that it will electrify its 600-kilometer freight corridor connecting Oslo and Gothenburg by 2028. Backed by a €180 million green infrastructure bond, the upgrade replaces diesel locomotives with regenerative-braking electric engines that recover up to 18 percent of energy on downhill slopes. Analysts note that while construction will temporarily cut daytime freight slots by 15 percent during summer 2026, annual operating fuel expenses are projected to drop by €24 million once complete.',
                prompt: 'How much is Nordic Rail Cargo expected to save annually on fuel after 2028?',
                options: ['€15 million', '€18 million', '€24 million', '€180 million'],
                correctIndex: 2, explanation: '"annual operating fuel expenses are projected to drop by €24 million once complete."'
            }
        ]
    },
    {
        id: 'mini_ielts_tech_70',
        examType: 'ielts',
        badge: 'IELTS Band 7.0 • 12 Phút',
        title: 'Đề Thi Thử IELTS Học Thuật: Công Nghệ & Đô Thị (Set 2)',
        subtitle: '12 câu chuẩn IELTS Academic: Listening S1–S4 (4 câu), Reading TFNG & Paraphrase (4 câu), Academic Grammar & Lexis (4 câu).',
        durationMinutes: 12,
        questions: [
            {
                id: 'mi2_l1', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 1', accent: 'en-GB',
                audioScript: 'We used to charge thirty pounds for a weekend bicycle pass, though off-peak riders in autumn now pay just twenty-two pounds including a helmet.',
                prompt: 'Nghe (giọng Anh - UK): Phí thuê xe đạp cuối tuần mùa thu hiện tại là bao nhiêu?',
                options: ['£30 without a helmet', '£22 including a helmet', '£22 plus £8 for a helmet', '£32 including a helmet'],
                correctIndex: 1, explanation: 'Giá cũ £30, nay chỉ còn £22 đã bao gồm mũ bảo hiểm ("including a helmet").'
            },
            {
                id: 'mi2_l2', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 2', accent: 'en-AU',
                audioScript: 'While the marine exhibition gallery opens at nine, the penguin feeding talk does not begin until quarter past eleven near the rocky cove.',
                prompt: 'Nghe (giọng Úc - AU): Buổi thuyết minh cho chim cánh cụt ăn bắt đầu lúc mấy giờ?',
                options: ['9:00', '10:45', '11:15', '11:45'],
                correctIndex: 2, explanation: '"quarter past eleven" = 11:15.'
            },
            {
                id: 'mi2_l3', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 3', accent: 'en-GB',
                audioScript: 'Ben, your graphs on commuter cycling are visually clear, yet you should shorten the historical background so we have enough time for the policy recommendations.',
                prompt: 'Nghe (giọng Anh - UK): Bạn học khuyên Ben chỉnh sửa gì trong bài thuyết trình?',
                options: ['Redesign his cycling graphs', 'Cut down the historical background section', 'Remove the policy recommendations', 'Speak more slowly during the introduction'],
                correctIndex: 1, explanation: '"shorten the historical background so we have enough time for the policy recommendations."'
            },
            {
                id: 'mi2_l4', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 4', accent: 'en-CA',
                audioScript: 'Permeable asphalt lets rainwater filter straight into underground gravel beds, preventing flash floods while naturally replenishing urban groundwater reserves.',
                prompt: 'Nghe bài giảng (giọng Canada - CA): Nhựa đường thấm nước mang lại hai lợi ích nào?',
                options: ['Reduces tire noise and lowers paving costs', 'Prevents flash floods and refills underground water reserves', 'Melts winter ice and reflects summer sunlight', 'Lasts twice as long as concrete highways'],
                correctIndex: 1, explanation: '"preventing flash floods while naturally replenishing urban groundwater reserves."'
            },
            {
                id: 'mi2_r1', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Autonomous delivery robots have begun navigating sidewalks in dozens of university campuses and suburban districts. Powered by compact lithium batteries and lidar sensors, these six-wheeled couriers travel at brisk walking speed and emit zero tailpipe pollutants. However, municipal regulators have raised concerns that clusters of stalled robots can obstruct wheelchair ramps during snowy weather, prompting several cities to cap fleet sizes until standardized sidewalk rules are enacted.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Autonomous delivery robots release no direct exhaust emissions during operation.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0, explanation: 'TRUE — "emit zero tailpipe pollutants" đồng nghĩa với "release no direct exhaust emissions".'
            },
            {
                id: 'mi2_r2', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Autonomous delivery robots have begun navigating sidewalks in dozens of university campuses and suburban districts. Powered by compact lithium batteries and lidar sensors, these six-wheeled couriers travel at brisk walking speed and emit zero tailpipe pollutants. However, municipal regulators have raised concerns that clusters of stalled robots can obstruct wheelchair ramps during snowy weather, prompting several cities to cap fleet sizes until standardized sidewalk rules are enacted.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Several cities have permanently banned autonomous robots from all public sidewalks.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1, explanation: 'FALSE — Các thành phố chỉ giới hạn quy mô đội xe ("cap fleet sizes until standardized rules are enacted"), không cấm vĩnh viễn.'
            },
            {
                id: 'mi2_r3', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Autonomous delivery robots have begun navigating sidewalks in dozens of university campuses and suburban districts. Powered by compact lithium batteries and lidar sensors, these six-wheeled couriers travel at brisk walking speed and emit zero tailpipe pollutants. However, municipal regulators have raised concerns that clusters of stalled robots can obstruct wheelchair ramps during snowy weather, prompting several cities to cap fleet sizes until standardized sidewalk rules are enacted.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Delivery robots cost less to manufacture than electric delivery bicycles.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2, explanation: 'NOT GIVEN — Bài không đề cập hay so sánh chi phí sản xuất với xe đạp điện giao hàng.'
            },
            {
                id: 'mi2_r4', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • MCQ',
                passage: 'Autonomous delivery robots have begun navigating sidewalks in dozens of university campuses and suburban districts. Powered by compact lithium batteries and lidar sensors, these six-wheeled couriers travel at brisk walking speed and emit zero tailpipe pollutants. However, municipal regulators have raised concerns that clusters of stalled robots can obstruct wheelchair ramps during snowy weather, prompting several cities to cap fleet sizes until standardized sidewalk rules are enacted.',
                prompt: 'What specific concern have city officials voiced about delivery robots?',
                options: ['They travel too fast for pedestrians to react.', 'Stopped robots may block wheelchair access in winter snow.', 'Their lithium batteries overheat on campuses.', 'Students frequently vandalize their lidar sensors.'],
                correctIndex: 1, explanation: '"clusters of stalled robots can obstruct wheelchair ramps during snowy weather."'
            },
            {
                id: 'mi2_g1', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Grammar Range',
                prompt: '____ the rapid proliferation of streaming platforms, independent cinemas continue to attract loyal audiences.',
                options: ['Although', 'Despite', 'Whereas', 'Unless'],
                correctIndex: 1, explanation: 'Theo sau là cụm danh từ "the rapid proliferation..." → Despite.'
            },
            {
                id: 'mi2_g2', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Academic Lexis',
                prompt: 'Chronic traffic congestion can severely ____ air quality and diminish residents’ mental well-being.',
                options: ['deteriorate', 'alleviate', 'cultivate', 'compensate'],
                correctIndex: 0, explanation: 'deteriorate / degrade air quality = làm suy giảm chất lượng không khí (từ vựng Band 7.5+).'
            },
            {
                id: 'mi2_g3', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Reduced Clause',
                prompt: '____ in 1998, the coastal observatory has documented sea-level changes for nearly three decades.',
                options: ['Establishing', 'Established', 'To establish', 'Having establish'],
                correctIndex: 1, explanation: 'Rút gọn mệnh đề trạng ngữ bị động ("Which was established in 1998") → Established.'
            },
            {
                id: 'mi2_g4', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Task 1 Trend',
                prompt: 'Between 2015 and 2020, household solar adoption experienced a ____ upward trajectory.',
                options: ['markedly', 'marked', 'mark', 'marking'],
                correctIndex: 1, explanation: 'Trước cụm danh từ "upward trajectory" cần tính từ → marked (rõ rệt / đáng kể — collocation Band 8.0 Task 1).'
            }
        ]
    },
    {
        id: 'mini_ielts_c1_80',
        examType: 'ielts',
        badge: 'IELTS Band 8.0+ • 12 Phút',
        title: 'Đề Thi Thử IELTS Học Thuật Nâng Cao C1 (Set 3)',
        subtitle: '12 câu độ khó Band 7.5–9.0: Nghe bài giảng C1 (4 câu), Đọc hiểu Khoa học Suy luận (4 câu), Đảo ngữ & Academic Hedging (4 câu).',
        durationMinutes: 12,
        questions: [
            {
                id: 'mi3_l1', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 3', accent: 'en-GB',
                audioScript: 'Although our questionnaire yielded rich qualitative comments, the lack of a control group prevents us from claiming a direct causal link.',
                prompt: 'Nghe (giọng Anh - UK): Hạn chế phương pháp luận chính trong nghiên cứu là gì?',
                options: ['Too few qualitative comments were collected.', 'No control group was included to establish causation.', 'The survey questions were translated poorly.', 'Participants dropped out before week two.'],
                correctIndex: 1, explanation: '"the lack of a control group prevents us from claiming a direct causal link."'
            },
            {
                id: 'mi3_l2', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 4', accent: 'en-AU',
                audioScript: 'Unlike timber, engineered cross-laminated bamboo reaches harvest maturity in five years rather than forty, offering architects a rapidly renewable structural material.',
                prompt: 'Nghe (giọng Úc - AU): Ưu thế nổi bật của tre ép lớp so với gỗ truyền thống là gì?',
                options: ['It is completely fireproof without treatment.', 'It matures for harvest much faster than timber.', 'It grows exclusively in cold alpine climates.', 'It is heavier and denser than reinforced steel.'],
                correctIndex: 1, explanation: '"reaches harvest maturity in five years rather than forty" (trưởng thành thu hoạch nhanh gấp 8 lần gỗ).'
            },
            {
                id: 'mi3_l3', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 4', accent: 'en-CA',
                audioScript: 'Economists warn that a four-day workweek boosts output primarily in knowledge sectors, whereas round-the-clock healthcare and logistics require additional staffing.',
                prompt: 'Nghe (giọng Canada - CA): Các nhà kinh tế lưu ý điều gì về tuần làm việc 4 ngày?',
                options: ['It lowers productivity across every industry.', 'Its gains mainly appear in knowledge industries while 24/7 sectors need more staff.', 'Hospitals have already adopted it nationwide.', 'Logistics workers prefer shorter unpaid lunches.'],
                correctIndex: 1, explanation: 'Hiệu quả chủ yếu ở khối tri thức; còn y tế & logistics 24/7 phải tuyển thêm nhân sự.'
            },
            {
                id: 'mi3_l4', skill: 'Listening', skillTab: 'dictation', section: 'IELTS Listening • Section 4', accent: 'en-US',
                audioScript: 'Paleoclimatologists reconstruct prehistoric rainfall by analyzing trace oxygen isotopes trapped inside stalagmites growing on limestone cave floors.',
                prompt: 'Nghe (giọng Mỹ - US): Nhà cổ khí hậu học tái dựng lượng mưa thời tiền sử bằng cách nào?',
                options: ['Measuring tree rings in tropical rainforests', 'Examining oxygen isotopes preserved inside cave stalagmites', 'Drilling volcanic basalt along ocean ridges', 'Tracking ancient riverbeds via satellite'],
                correctIndex: 1, explanation: '"analyzing trace oxygen isotopes trapped inside stalagmites growing on limestone cave floors."'
            },
            {
                id: 'mi3_r1', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Behavioral economists have long observed the "rebound effect" in energy conservation: when households switch to ultra-efficient LED bulbs or fuel-sipping hybrid cars, lower operating costs subtly nudge consumers to leave lights on longer or drive farther. Empirical audits across twelve OECD countries suggest this behavioral offset erodes roughly 10 to 30 percent of theoretical energy savings—meaning efficiency standards alone rarely suffice unless paired with carbon pricing or public transit investment.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Lower running costs from energy-efficient appliances can unintentionally lead people to consume more.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0, explanation: 'TRUE — "lower operating costs subtly nudge consumers to leave lights on longer or drive farther."'
            },
            {
                id: 'mi3_r2', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Behavioral economists have long observed the "rebound effect" in energy conservation: when households switch to ultra-efficient LED bulbs or fuel-sipping hybrid cars, lower operating costs subtly nudge consumers to leave lights on longer or drive farther. Empirical audits across twelve OECD countries suggest this behavioral offset erodes roughly 10 to 30 percent of theoretical energy savings—meaning efficiency standards alone rarely suffice unless paired with carbon pricing or public transit investment.',
                prompt: 'TRUE / FALSE / NOT GIVEN: The rebound effect completely cancels out 100 percent of energy savings achieved by efficient technology.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1, explanation: 'FALSE — Chỉ làm hao hụt khoảng 10–30% mức tiết kiệm lý thuyết ("erodes roughly 10 to 30 percent"), không triệt tiêu 100%.'
            },
            {
                id: 'mi3_r3', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • TFNG',
                passage: 'Behavioral economists have long observed the "rebound effect" in energy conservation: when households switch to ultra-efficient LED bulbs or fuel-sipping hybrid cars, lower operating costs subtly nudge consumers to leave lights on longer or drive farther. Empirical audits across twelve OECD countries suggest this behavioral offset erodes roughly 10 to 30 percent of theoretical energy savings—meaning efficiency standards alone rarely suffice unless paired with carbon pricing or public transit investment.',
                prompt: 'TRUE / FALSE / NOT GIVEN: Hybrid car owners in Germany experience a smaller rebound effect than drivers in Canada.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2, explanation: 'NOT GIVEN — Bài chỉ nhắc "twelve OECD countries", không so sánh Đức và Canada.'
            },
            {
                id: 'mi3_r4', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'IELTS Reading • MCQ',
                passage: 'Behavioral economists have long observed the "rebound effect" in energy conservation: when households switch to ultra-efficient LED bulbs or fuel-sipping hybrid cars, lower operating costs subtly nudge consumers to leave lights on longer or drive farther. Empirical audits across twelve OECD countries suggest this behavioral offset erodes roughly 10 to 30 percent of theoretical energy savings—meaning efficiency standards alone rarely suffice unless paired with carbon pricing or public transit investment.',
                prompt: 'What policy conclusion does the passage draw?',
                options: ['Efficiency regulations should be abolished.', 'Efficiency standards work best alongside carbon pricing or transit funding.', 'Households should return to incandescent lighting.', 'OECD countries should stop subsidizing hybrid vehicles.'],
                correctIndex: 1, explanation: '"efficiency standards alone rarely suffice unless paired with carbon pricing or public transit investment."'
            },
            {
                id: 'mi3_g1', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS C1 Inversion',
                prompt: 'Seldom ____ such a rapid shift in workforce expectations as seen over the past five years.',
                options: ['employers witnessed', 'have employers witnessed', 'employers have witnessed', 'did employers witnessed'],
                correctIndex: 1, explanation: 'Đảo ngữ Band 8.5 với trạng từ phủ định đầu câu "Seldom + trợ động từ + S + V3" → have employers witnessed.'
            },
            {
                id: 'mi3_g2', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Academic Hedging',
                prompt: 'Excessive smartphone use before bedtime is ____ to disrupt adolescent circadian rhythms.',
                options: ['widely believed', 'proven always', 'totally certain', 'definitely forced'],
                correctIndex: 0, explanation: 'Academic Hedging (ngôn ngữ thận trọng chuẩn học thuật IELTS): is widely believed to + V.'
            },
            {
                id: 'mi3_g3', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS C1 Lexis',
                prompt: 'Unchecked urban sprawl tends to ____ socioeconomic disparities between inner suburbs and outer fringes.',
                options: ['exacerbate', 'reconcile', 'substantiate', 'disseminate'],
                correctIndex: 0, explanation: 'Collocation Band 8.5+: exacerbate disparities (làm trầm trọng thêm sự bất bình đẳng).'
            },
            {
                id: 'mi3_g4', skill: 'Academic Grammar', skillTab: 'grammar', section: 'IELTS Complex Clause',
                prompt: 'Public museums preserve cultural heritage, ____ plays an irreplaceable role in fostering civic identity.',
                options: ['that', 'which', 'what', 'whose'],
                correctIndex: 1, explanation: 'Mệnh đề quan hệ nối tiếp sau dấu phẩy thay cho cả mệnh đề trước → bắt buộc dùng which.'
            }
        ]
    }
];
