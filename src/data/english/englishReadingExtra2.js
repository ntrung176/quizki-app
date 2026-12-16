/**
 * Additional Split-Screen Reading Passages (Batch 2):
 * +6 Passages (24 Questions) -> Brings total Reading Library to 16 Passages / 64 Questions
 * Covers: 2 TOEIC Part 6, 2 TOEIC Part 7 (Double Passages), 2 IELTS Academic Passages
 */

export const EXTRA2_ENGLISH_READING_PASSAGES = [
    {
        id: 'read_toeic_p6_hr_hybrid',
        type: 'toeic_p6',
        level: 'TOEIC 700',
        badge: 'TOEIC Part 6 • HR Memo',
        title: 'Updated Hybrid Work & Equipment Stipend Policy',
        estimatedMinutes: 4,
        documents: [
            {
                heading: 'INTERNAL MEMORANDUM — HUMAN RESOURCES',
                meta: 'To: All Full-Time Staff | From: HR Operations | Date: October 12',
                paragraphs: [
                    'Following our annual employee engagement survey, Meridian Tech is pleased to introduce an updated hybrid work framework effective November 1. Full-time team members may work remotely up to three days per week, ____ (1) core collaboration meetings on Tuesdays and Thursdays.',
                    'To ensure every home workspace meets ergonomic standards, eligible employees may claim a one-time $500 stipend for chairs, monitors, or lighting. ____ (2).',
                    'Please submit itemized receipts through the HR portal no later than December 15. Reimbursements will be ____ (3) automatically on the following payroll cycle. Employees who joined the company after October 1 will become ____ (4) for the stipend upon completing their 90-day onboarding period.'
                ]
            }
        ],
        questions: [
            { id: 'p6h_1', type: 'mcq', prompt: 'Blank (1):', options: ['except for', 'in spite of', 'owing to', 'rather than'], correctIndex: 0, paraphrase: 'remote up to 3 days except for Tue/Thu core meetings', explanation: 'Ngoại trừ các buổi họp cốt lõi thứ Ba & thứ Năm → except for.' },
            { id: 'p6h_2', type: 'mcq', prompt: 'Blank (2) — Choose the best sentence:', options: ['All cafeteria menus will also be revised next quarter.', 'Pre-approved vendors are listed on the intranet to simplify purchasing.', 'However, the building lobby is closed for painting on weekends.', 'Please remember to return your parking pass upon resignation.'], correctIndex: 1, paraphrase: 'Pre-approved vendors ... simplify purchasing (tiếp nối câu về $500 stipend mua thiết bị)', explanation: 'Câu trước nói về khoản trợ cấp $500 mua ghế/màn hình → câu tiếp nối tự nhiên nhất là danh sách nhà cung cấp được duyệt sẵn trên intranet.' },
            { id: 'p6h_3', type: 'mcq', prompt: 'Blank (3):', options: ['process', 'processed', 'processing', 'processor'], correctIndex: 1, explanation: 'Bị động tương lai "will be + V3": will be processed (được xử lý).' },
            { id: 'p6h_4', type: 'mcq', prompt: 'Blank (4):', options: ['eligible', 'mandatory', 'tentative', 'equivalent'], correctIndex: 0, explanation: 'Collocation TOEIC kinh điển: become eligible for + N (đủ điều kiện nhận).' }
        ]
    },
    {
        id: 'read_toeic_p6_warranty',
        type: 'toeic_p6',
        level: 'TOEIC 750',
        badge: 'TOEIC Part 6 • Notice',
        title: 'Commercial Espresso Machine Maintenance Notice',
        estimatedMinutes: 4,
        documents: [
            {
                heading: 'PRODUCT CARE NOTICE — BARISTA PRO SERIES',
                meta: 'Bellavista Appliances | Service Bulletin #204',
                paragraphs: [
                    'Thank you for purchasing the Barista Pro X9 commercial espresso machine. To preserve optimal boiler pressure and extend machine longevity, routine descaling must be performed ____ (1) every 60 days.',
                    'Our certified technicians recommend using only Bellavista mineral-safe descaling tablets, as harsh acidic cleaners can ____ (2) internal silicone seals. ____ (3).',
                    'Should your display panel show Error Code E4, shut off the power valve immediately and contact our 24-hour service line. Machines serviced strictly according to this schedule remain fully covered under our ____ (4) five-year commercial warranty.'
                ]
            }
        ],
        questions: [
            { id: 'p6w_1', type: 'mcq', prompt: 'Blank (1):', options: ['at least', 'as much', 'no longer', 'even if'], correctIndex: 0, explanation: 'Tần suất tối thiểu 60 ngày một lần → at least every 60 days.' },
            { id: 'p6w_2', type: 'mcq', prompt: 'Blank (2):', options: ['enhance', 'corrode', 'assemble', 'verify'], correctIndex: 1, explanation: 'Chất tẩy axit mạnh có thể "ăn mòn" gioăng cao su → corrode.' },
            { id: 'p6w_3', type: 'mcq', prompt: 'Blank (3) — Choose the best sentence:', options: ['Coffee beans should be roasted at 210 degrees Celsius.', 'Damage resulting from unapproved chemicals is excluded from warranty coverage.', 'Our flagship store in Milan recently celebrated its tenth anniversary.', 'Delivery trucks depart the central depot at 5:00 A.M. daily.'], correctIndex: 1, paraphrase: 'unapproved chemicals ↔ harsh acidic cleaners', explanation: 'Liên kết trực tiếp với câu trước cảnh báo về chất tẩy rửa axit không đạt chuẩn.' },
            { id: 'p6w_4', type: 'mcq', prompt: 'Blank (4):', options: ['comprehensive', 'comprehend', 'comprehensively', 'comprehension'], correctIndex: 0, explanation: 'Trước cụm danh từ "five-year commercial warranty" cần tính từ → comprehensive (toàn diện).' }
        ]
    },
    {
        id: 'read_toeic_p7_double_invoice',
        type: 'toeic_p7',
        level: 'TOEIC 800',
        badge: 'TOEIC Part 7 • Double Passage',
        title: 'Trade Show Booth Invoice & Adjustment Email',
        estimatedMinutes: 6,
        documents: [
            {
                heading: 'Document 1: EXHIBITOR INVOICE #TS-7719',
                meta: 'Harborview Convention Center | Issued: April 3 | Due: April 20',
                paragraphs: [
                    'Exhibitor: GreenPulse Robotics | Event: Pacific Tech Expo (May 10–12)',
                    '• Corner Booth (6m × 4m, Hall B): $3,200\n• High-Speed Dedicated Fiber Line: $450\n• 65-inch LED Display Rental (3 days): $600\n• Subtotal: $4,250 | Early-Bird Discount (10%): -$425 | Total Due: $3,825',
                    'Note: Equipment modifications requested after April 25 incur a $150 rush handling fee.'
                ]
            },
            {
                heading: 'Document 2: EMAIL FROM EXHIBITOR',
                meta: 'From: Minh Tran (GreenPulse Robotics) | To: billing@harborviewcc.org | Date: April 8',
                paragraphs: [
                    'Hello Billing Team, Thank you for sending Invoice #TS-7719. We noticed two small adjustments needed before we wire payment. First, our marketing team is bringing our own portable 65-inch display, so we will not need the LED display rental.',
                    'Second, we need to add two additional staff exhibitor badges ($75 each) for our demo engineers. Could you send a revised invoice reflecting these changes by April 12? Since we are writing well ahead of April 25, I assume no rush fee will apply.'
                ]
            }
        ],
        questions: [
            { id: 'p7i_1', type: 'mcq', prompt: 'What is the main purpose of Minh Tran’s email?', options: ['To cancel GreenPulse Robotics’ participation in Hall B', 'To request a revised invoice with equipment and badge changes', 'To complain about the speed of the fiber internet line', 'To ask for an extension past the May 10 event date'], correctIndex: 1, paraphrase: 'send a revised invoice reflecting these changes', explanation: 'Minh Tran yêu cầu xuất lại hóa đơn điều chỉnh (bỏ thuê màn hình LED, thêm 2 thẻ nhân viên).' },
            { id: 'p7i_2', type: 'mcq', prompt: 'Which item from Invoice #TS-7719 does GreenPulse Robotics want to remove?', options: ['The Corner Booth in Hall B', 'The High-Speed Dedicated Fiber Line', 'The 65-inch LED Display Rental', 'The Early-Bird Discount'], correctIndex: 2, paraphrase: 'bringing our own portable 65-inch display → will not need the LED display rental', explanation: 'Đoạn 1 email nêu rõ công ty tự mang màn hình nên không cần thuê LED Display Rental ($600).' },
            { id: 'p7i_3', type: 'mcq', prompt: 'How much will the two extra exhibitor badges cost in total before any discount?', options: ['$75', '$150', '$300', '$450'], correctIndex: 1, paraphrase: 'two additional staff exhibitor badges ($75 each) = $150', explanation: '2 thẻ × $75 = $150.' },
            { id: 'p7i_4', type: 'mcq', prompt: 'Why does Minh Tran expect to avoid the $150 rush handling fee?', options: ['Because GreenPulse Robotics is a Gold Sponsor', 'Because the request was made before April 25', 'Because the total invoice exceeds $3,000', 'Because the payment was already wired on April 3'], correctIndex: 1, paraphrase: 'writing well ahead of April 25 (Date: April 8)', explanation: 'Hóa đơn ghi phí xử lý gấp $150 chỉ áp dụng sau ngày 25/4, còn email gửi ngày 8/4.' }
        ]
    },
    {
        id: 'read_toeic_p7_double_recall',
        type: 'toeic_p7',
        level: 'TOEIC 850',
        badge: 'TOEIC Part 7 • Double Passage',
        title: 'Voluntary Battery Recall & Retail Store Memo',
        estimatedMinutes: 6,
        documents: [
            {
                heading: 'Document 1: PRESS RELEASE — VOLUNTARY SAFETY RECALL',
                meta: 'VoltEdge Outdoor Gear | August 14',
                paragraphs: [
                    'VoltEdge Outdoor Gear is issuing a voluntary recall of approximately 4,800 SolarPack 20000 portable chargers sold between January and June of this year (batch codes VP-2401 through VP-2406 printed on the rear casing). A supplier defect in the thermal sensor may cause overheating during fast charging.',
                    'Consumers should stop using affected units immediately and register on voltedge.com/recall to receive either a redesigned replacement unit shipped free of charge or a full refund plus a $25 store voucher.'
                ]
            },
            {
                heading: 'Document 2: STORE MANAGER MEMO',
                meta: 'To: All PeakTrail Retail Branches | From: Regional Inventory | August 15',
                paragraphs: [
                    'Please inspect your accessory shelves and stockrooms before store opening tomorrow. Any SolarPack 20000 boxes bearing batch codes VP-2401 to VP-2406 must be pulled from sale, sealed in red quarantine bins, and returned to our Denver distribution hub by August 22.',
                    'Units with batch code VP-2407 or higher use the updated thermal sensor and may remain on display. Customers returning affected chargers directly in-store should be issued an immediate cash or card refund—please do not hand out store vouchers manually, as VoltEdge emails those directly after online verification.'
                ]
            }
        ],
        questions: [
            { id: 'p7r_1', type: 'mcq', prompt: 'Why is VoltEdge recalling certain SolarPack 20000 chargers?', options: ['Their solar panels fail to charge outdoors.', 'A faulty thermal sensor could lead to overheating.', 'The outer casing cracks in cold weather.', 'The USB-C cables are missing from the box.'], correctIndex: 1, paraphrase: 'supplier defect in the thermal sensor may cause overheating', explanation: 'Thông cáo nêu rõ lỗi cảm biến nhiệt từ nhà cung cấp có thể gây quá nhiệt khi sạc nhanh.' },
            { id: 'p7r_2', type: 'mcq', prompt: 'Which SolarPack 20000 units are safe to keep selling at PeakTrail stores?', options: ['Units sold between January and June', 'Units labeled VP-2404 and VP-2406', 'Units with batch code VP-2407 or higher', 'Units returned by customers in red bins'], correctIndex: 2, paraphrase: 'VP-2407 or higher use the updated thermal sensor and may remain on display', explanation: 'Memo ghi rõ lô VP-2407 trở lên đã dùng cảm biến mới và được phép tiếp tục trưng bày bán.' },
            { id: 'p7r_3', type: 'mcq', prompt: 'What are store staff instructed NOT to do for returning customers?', options: ['Process an immediate card refund', 'Inspect stockroom shelves before opening', 'Issue the $25 store voucher manually at the counter', 'Ship quarantined boxes to the Denver hub'], correctIndex: 2, paraphrase: 'do not hand out store vouchers manually, as VoltEdge emails those directly', explanation: 'Nhân viên không tự phát voucher $25 tại quầy vì hãng VoltEdge sẽ gửi email sau khi xác minh online.' },
            { id: 'p7r_4', type: 'mcq', prompt: 'What is the deadline for PeakTrail branches to return recalled stock to Denver?', options: ['August 14', 'August 15', 'August 22', 'June 30'], correctIndex: 2, paraphrase: 'returned to our Denver distribution hub by August 22', explanation: 'Hạn chót gửi hàng thu hồi về trung tâm phân phối Denver là ngày 22/8.' }
        ]
    },
    {
        id: 'read_ielts_floating_solar',
        type: 'ielts_reading',
        level: 'IELTS 7.5',
        badge: 'IELTS Academic • Energy & Water',
        title: 'Floating Solar Farms: Pairing Clean Power with Water Conservation',
        estimatedMinutes: 8,
        documents: [
            {
                heading: 'PASSAGE — RENEWABLE INFRASTRUCTURE',
                meta: 'IELTS Academic Reading • TFNG & Multiple Choice',
                paragraphs: [
                    'As land scarcity intensifies near densely populated metropolitan areas, energy engineers have begun anchoring photovoltaic arrays directly onto man-made reservoirs, irrigation canals, and quarry lakes. Known as floating photovoltaics—or "floatovoltaics"—these buoyant platforms resolve two environmental bottlenecks simultaneously.',
                    'First, conventional ground-mounted solar panels lose electrical conversion efficiency whenever ambient temperatures exceed 25 degrees Celsius. Resting centimeters above cool reservoir water creates a natural evaporative cooling effect, boosting annual electricity output by between 5 and 12 percent compared with identical land installations.',
                    'Second, shading a water surface dramatically curtails evaporation—a vital advantage in arid agricultural regions. A 2023 hydrological study modeled over 114,000 reservoirs globally and concluded that covering just 30 percent of suitable man-made water bodies could save enough freshwater annually to supply 300 million people, while simultaneously curbing toxic algae blooms that thrive in direct sunlight.',
                    'Nevertheless, critics caution that floatovoltaics carry higher upfront capital expenses—roughly 15 to 20 percent more than ground arrays—due to corrosion-resistant moorings, waterproof cabling, and wave-load engineering. Moreover, marine ecologists urge long-term monitoring on natural lakes, warning that excessive shading could alter dissolved oxygen levels for aquatic life.'
                ]
            }
        ],
        questions: [
            { id: 'irf_1', type: 'tfng', prompt: 'Floating solar panels generally generate slightly more electricity than identical panels installed on land.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0, paraphrase: 'generate slightly more electricity ↔ boosting annual electricity output by between 5 and 12 percent compared with identical land installations', explanation: 'TRUE — Hiệu ứng làm mát bay hơi của mặt nước giúp tăng sản lượng điện 5–12% so với lắp trên đất liền.' },
            { id: 'irf_2', type: 'tfng', prompt: 'Covering reservoir surfaces with solar platforms encourages the rapid spread of toxic algae.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 1, paraphrase: 'encourages rapid spread ≠ curbing toxic algae blooms', explanation: 'FALSE — Đoạn 3 khẳng định việc che nắng giúp "curbing toxic algae blooms" (kiềm chế tảo độc), trái ngược hoàn toàn với đề bài.' },
            { id: 'irf_3', type: 'tfng', prompt: 'Japan currently operates more floating solar power plants than any other Asian nation.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 2, paraphrase: 'No specific country ranking or Japan is mentioned in the passage.', explanation: 'NOT GIVEN — Bài đọc chỉ nói nghiên cứu toàn cầu trên 114.000 hồ chứa, không đề cập Nhật Bản.' },
            { id: 'irf_4', type: 'mcq', prompt: 'According to the final paragraph, why are floatovoltaics initially more expensive to build?', options: ['Because reservoir water must be drained prior to installation', 'Because they require specialized waterproof cables and corrosion-resistant anchoring', 'Because government permits take five years to approve', 'Because photovoltaic glass must be replaced every two years'], correctIndex: 1, paraphrase: 'higher upfront capital expenses ... due to corrosion-resistant moorings, waterproof cabling, and wave-load engineering', explanation: 'Đoạn cuối nêu chi phí ban đầu cao hơn 15–20% do neo chống ăn mòn, cáp chống nước và kỹ thuật chịu sóng.' }
        ]
    },
    {
        id: 'read_ielts_urban_rewilding',
        type: 'ielts_reading',
        level: 'IELTS 8.0',
        badge: 'IELTS Academic • Ecology & Cities',
        title: 'Urban Rewilding: Letting Nature Redesign Concrete Cities',
        estimatedMinutes: 8,
        documents: [
            {
                heading: 'PASSAGE — URBAN ECOLOGY',
                meta: 'IELTS Academic Reading • TFNG & Inference',
                paragraphs: [
                    'For over a century, municipal parks followed a rigid Victorian aesthetic: closely manicured lawns, symmetrical flowerbeds, and imported ornamental trees demanding intensive mowing and chemical fertilizers. Today, cities from Singapore to Frankfurt are embracing "urban rewilding"—deliberately restoring self-sustaining native meadows, wetlands, and wildlife corridors inside dense neighborhoods.',
                    'In Singapore’s Bishan-Ang Mo Kio Park, engineers demolished a 2.7-kilometer concrete drainage canal and replaced it with a winding, naturalized river bordered by native reeds. Beyond welcoming back smooth-coated otters and more than sixty bird species, the re-engineered floodplain absorbs 40 percent more monsoon stormwater than the rigid concrete channel ever could.',
                    'Public reception, however, is not always immediately enthusiastic. Residents accustomed to neat turfgrass frequently mistake unmown wildflower meadows for municipal neglect. Urban researchers in Sheffield found that adding crisp mowed borders, wooden boardwalks, and modest educational signs—dubbed "cues to care"—transformed citizen approval from skepticism to overwhelming support.',
                    'Financially, rewilding delivers measurable municipal savings: cutting mowing frequency from twenty times a year to twice reduces fuel consumption and maintenance budgets by up to 35 percent while increasing urban pollinator diversity threefold.'
                ]
            }
        ],
        questions: [
            { id: 'iru_1', type: 'tfng', prompt: 'Traditional Victorian-style city parks required minimal mowing and rarely depended on fertilizers.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 1, paraphrase: 'minimal mowing ≠ demanding intensive mowing and chemical fertilizers', explanation: 'FALSE — Đoạn 1 ghi rõ công viên kiểu Victoria truyền thống đòi hỏi cắt tỉa dày đặc và phân bón hóa học.' },
            { id: 'iru_2', type: 'tfng', prompt: 'Replacing the concrete drainage canal in Singapore improved the park’s ability to handle heavy monsoon rain.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0, paraphrase: 'improved ability to handle heavy monsoon rain ↔ absorbs 40 percent more monsoon stormwater', explanation: 'TRUE — Dòng sông tự nhiên hóa hấp thụ lượng nước mưa gió mùa nhiều hơn 40% so với kênh bê tông cũ.' },
            { id: 'iru_3', type: 'tfng', prompt: 'Smooth-coated otters in Singapore are legally protected from being photographed by park visitors.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 2, paraphrase: 'Photography regulations are not mentioned.', explanation: 'NOT GIVEN — Bài chỉ nhắc rái cá quay trở lại công viên, không đề cập quy định chụp ảnh.' },
            { id: 'iru_4', type: 'mcq', prompt: 'What was the purpose of adding mowed edges and wooden walkways in the Sheffield study?', options: ['To prevent wildflowers from spreading onto city roads', 'To signal intentional design so residents viewed wild meadows positively', 'To double the park’s annual maintenance budget', 'To restrict bicycles from entering wildlife corridors'], correctIndex: 1, paraphrase: 'cues to care → transformed citizen approval from skepticism to overwhelming support', explanation: 'Đoạn 3 giải thích các viền cỏ cắt gọn, lối đi gỗ và biển thông tin ("cues to care") giúp người dân hiểu đây là thiết kế có chủ đích chứ không phải bị bỏ hoang.' }
        ]
    }
];
