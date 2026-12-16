/**
 * Additional English Practice Data (Batch 2):
 * - +40 Multi-Accent Dictation Sentences (4 sets x 10 -> 100 total sentences / 10 sets)
 * - +40 Categorized ETS-Style TOEIC Part 5 Questions (-> 100 total Part 5 questions)
 * - +8 Authentic IELTS Task 1/2 & TOEIC Writing Prompts (-> 20 total prompts)
 */

export const EXTRA2_DICTATION_SETS = [
    {
        id: 'dict_business_meetings',
        track: 'toeic',
        badge: 'TOEIC 750+ • Họp & Đàm phán',
        title: 'Họp Dự Án & Đàm Phán Công Sở (4 giọng)',
        description: 'Luyện nghe cụm động từ, số liệu ngân sách và quyết định trong các cuộc họp doanh nghiệp.',
        items: [
            { id: 'd_bm_1', accent: 'en-US', text: 'Let us review the quarterly revenue forecast before finalizing next year’s budget.', vi: 'Hãy xem lại dự báo doanh thu quý trước khi chốt ngân sách năm tới.', tip: 'Chú ý cụm "quarterly revenue forecast".' },
            { id: 'd_bm_2', accent: 'en-GB', text: 'The marketing team proposed reallocating twenty percent of the advertising spend online.', vi: 'Đội tiếp thị đề xuất phân bổ lại 20% chi tiêu quảng cáo sang trực tuyến.', tip: 'Nghe kỹ "reallocating" và đuôi "-ing".' },
            { id: 'd_bm_3', accent: 'en-AU', text: 'Could we postpone the product launch until all quality inspections are complete?', vi: 'Chúng ta có thể hoãn ra mắt sản phẩm đến khi mọi khâu kiểm định hoàn tất không?', tip: 'Nối âm "quality inspections are".' },
            { id: 'd_bm_4', accent: 'en-CA', text: 'Both parties agreed to extend the distribution contract for an additional two years.', vi: 'Cả hai bên đồng ý gia hạn hợp đồng phân phối thêm hai năm nữa.', tip: 'Phân biệt "additional" và "edition".' },
            { id: 'd_bm_5', accent: 'en-US', text: 'Please circulate the revised meeting agenda to all department heads by noon.', vi: 'Vui lòng gửi chương trình họp đã chỉnh sửa cho tất cả trưởng bộ phận trước trưa.', tip: 'Động từ công sở hay gặp: "circulate" (phân phát).' },
            { id: 'd_bm_6', accent: 'en-GB', text: 'Our legal advisor recommended revising clause seven to minimize liability risks.', vi: 'Cố vấn pháp lý khuyên sửa điều khoản 7 để giảm thiểu rủi ro trách nhiệm.', tip: 'Cụm TOEIC cao cấp: "minimize liability risks".' },
            { id: 'd_bm_7', accent: 'en-AU', text: 'Sales in the Southeast Asian market exceeded our initial projections by fifteen percent.', vi: 'Doanh số tại thị trường Đông Nam Á vượt dự báo ban đầu 15%.', tip: 'Nghe rõ "exceeded" (-ed) và "fifteen".' },
            { id: 'd_bm_8', accent: 'en-CA', text: 'Who will oversee the onboarding program for the newly hired software engineers?', vi: 'Ai sẽ giám sát chương trình hội nhập cho các kỹ sư phần mềm mới tuyển?', tip: 'Chú ý "oversee" (giám sát) và "onboarding".' },
            { id: 'd_bm_9', accent: 'en-US', text: 'We cannot approve the reimbursement without an official itemized invoice attached.', vi: 'Chúng tôi không thể duyệt hoàn tiền nếu không đính kèm hóa đơn chi tiết chính thức.', tip: 'Từ hay thi TOEIC: "reimbursement" (hoàn trả chi phí).' },
            { id: 'd_bm_10', accent: 'en-GB', text: 'Thank you everyone for your constructive feedback during today’s strategy session.', vi: 'Cảm ơn mọi người vì những góp ý mang tính xây dựng trong buổi họp chiến lược hôm nay.', tip: 'Collocation: "constructive feedback".' }
        ]
    },
    {
        id: 'dict_travel_hospitality',
        track: 'toeic',
        badge: 'TOEIC & IELTS S1 • Du lịch',
        title: 'Sân Bay, Khách Sạn & Dịch Vụ Quốc Tế',
        description: 'Tình huống check-in, đổi chuyến bay, đặt phòng và sự cố thực tế tại sân bay/khách sạn.',
        items: [
            { id: 'd_th_1', accent: 'en-GB', text: 'Flight two hundred and forty to Edinburgh has been delayed due to heavy fog.', vi: 'Chuyến bay 240 đi Edinburgh đã bị hoãn do sương mù dày đặc.', tip: 'Nghe kỹ số hiệu chuyến bay giọng Anh.' },
            { id: 'd_th_2', accent: 'en-US', text: 'May I see your passport and booking confirmation number at the front desk?', vi: 'Tôi có thể xem hộ chiếu và mã xác nhận đặt phòng tại quầy lễ tân không?', tip: 'Cụm quen thuộc: "booking confirmation number".' },
            { id: 'd_th_3', accent: 'en-AU', text: 'Complimentary breakfast is served daily in the lobby lounge from six thirty to ten.', vi: 'Bữa sáng miễn phí được phục vụ hàng ngày tại sảnh từ 6:30 đến 10:00.', tip: '"Complimentary" = miễn phí (bẫy TOEIC hay gặp!).' },
            { id: 'd_th_4', accent: 'en-CA', text: 'Passengers with connecting flights should proceed immediately to Terminal Three.', vi: 'Hành khách có chuyến bay nối chuyến vui lòng di chuyển ngay tới Nhà ga số 3.', tip: 'Chú ý cụm "connecting flights" và "proceed".' },
            { id: 'd_th_5', accent: 'en-US', text: 'Unfortunately, all window seats on the express train have already been reserved.', vi: 'Rất tiếc, tất cả ghế cạnh cửa sổ trên tàu tốc hành đều đã được đặt trước.', tip: 'Nối âm "have already been reserved".' },
            { id: 'd_th_6', accent: 'en-GB', text: 'We can arrange a complimentary airport shuttle if you notify reception in advance.', vi: 'Chúng tôi có thể bố trí xe đưa đón sân bay miễn phí nếu bạn báo lễ tân trước.', tip: 'Cụm "notify reception in advance".' },
            { id: 'd_th_7', accent: 'en-AU', text: 'Please ensure all electronic devices are switched to airplane mode prior to takeoff.', vi: 'Vui lòng đảm bảo mọi thiết bị điện tử đã bật chế độ máy bay trước khi cất cánh.', tip: '"prior to takeoff" = before takeoff.' },
            { id: 'd_th_8', accent: 'en-CA', text: 'Guests wishing to request a late checkout must inform the concierge before eleven.', vi: 'Khách muốn trả phòng muộn phải thông báo cho nhân viên hỗ trợ trước 11 giờ.', tip: 'Chú ý cách phát âm "concierge".' },
            { id: 'd_th_9', accent: 'en-US', text: 'Your checked luggage will be transferred automatically to your final destination.', vi: 'Hành lý ký gửi của bạn sẽ được tự động chuyển đến điểm đến cuối cùng.', tip: '"checked luggage" (hành lý ký gửi).' },
            { id: 'd_th_10', accent: 'en-GB', text: 'A refundable security deposit of fifty pounds is required upon arrival.', vi: 'Yêu cầu khoản tiền cọc hoàn lại 50 bảng Anh khi đến nhận phòng.', tip: 'Collocation IELTS/TOEIC: "refundable security deposit".' }
        ]
    },
    {
        id: 'dict_ielts_paraphrase',
        track: 'ielts',
        badge: 'IELTS Band 7+ • Tự sửa lỗi',
        title: 'Bẫy Tự Sửa Thông Tin & Số Liệu (IELTS S1–S3)',
        description: 'Chuyên trị dạng câu người nói đổi ý giữa chừng, đọc số điện thoại, ngày tháng và tên riêng.',
        items: [
            { id: 'd_ip_1', accent: 'en-GB', text: 'I thought the workshop started on Tuesday, oh wait, it was moved to Wednesday afternoon.', vi: 'Tôi tưởng hội thảo bắt đầu thứ Ba, khoan đã, nó đã dời sang chiều thứ Tư rồi.', tip: 'Bẫy tự sửa kinh điển: bỏ "Tuesday", chốt "Wednesday afternoon".' },
            { id: 'd_ip_2', accent: 'en-AU', text: 'The annual membership used to cost eighty dollars, though students now pay fifty-five.', vi: 'Phí thành viên thường niên từng là 80 đô, nhưng sinh viên nay chỉ trả 55 đô.', tip: 'Bẫy giá cũ "eighty" vs giá thực tế "fifty-five".' },
            { id: 'd_ip_3', accent: 'en-GB', text: 'Our lab originally surveyed ninety volunteers, yet only sixty-four completed the final form.', vi: 'Phòng lab ban đầu khảo sát 90 tình nguyện viên, nhưng chỉ 64 người hoàn tất bản cuối.', tip: 'Phân biệt số lượng ban đầu và số liệu hoàn thành.' },
            { id: 'd_ip_4', accent: 'en-CA', text: 'Instead of printing paper handouts, the professor uploaded the slides to the student portal.', vi: 'Thay vì in tài liệu giấy, giáo sư đã tải slide lên cổng thông tin sinh viên.', tip: '"Instead of..." luôn phủ định vế đầu.' },
            { id: 'd_ip_5', accent: 'en-US', text: 'The library remains open until midnight during exam week rather than closing at nine.', vi: 'Thư viện mở cửa đến nửa đêm trong tuần thi thay vì đóng lúc 9 giờ.', tip: 'Chú ý cụm tương phản "rather than".' },
            { id: 'd_ip_6', accent: 'en-GB', text: 'We planned to interview local shopkeepers first, but our supervisor suggested starting with commuters.', vi: 'Chúng tôi định phỏng vấn chủ tiệm trước, nhưng giảng viên hướng dẫn gợi ý bắt đầu từ người đi làm.', tip: 'Từ khóa đổi hướng: "but our supervisor suggested...".' },
            { id: 'd_ip_7', accent: 'en-AU', text: 'Parking near the stadium is limited, so visitors are strongly encouraged to take the tram.', vi: 'Chỗ đậu xe gần sân vận động rất hạn chế nên khách được khuyến khích đi tàu điện.', tip: 'Nghe rõ "strongly encouraged to".' },
            { id: 'd_ip_8', accent: 'en-GB', text: 'The seminar room was switched from Building B to the newly renovated East Wing.', vi: 'Phòng hội thảo đã đổi từ Tòa B sang Khu Đông mới được cải tạo.', tip: 'Từ học thuật hay gặp: "newly renovated".' },
            { id: 'd_ip_9', accent: 'en-CA', text: 'While most respondents favored flexible hours, nearly a third expressed concern about isolation.', vi: 'Trong khi đa số người trả lời ủng hộ giờ linh hoạt, gần một phần ba lo ngại sự cô lập.', tip: 'Phân số IELTS: "nearly a third" (~33%).' },
            { id: 'd_ip_10', accent: 'en-US', text: 'Make sure you cite peer-reviewed journals rather than relying solely on blog articles.', vi: 'Hãy chắc chắn bạn trích dẫn tạp chí bình duyệt thay vì chỉ dựa vào bài blog.', tip: 'Cụm IELTS S3: "peer-reviewed journals".' }
        ]
    },
    {
        id: 'dict_academic_science',
        track: 'ielts',
        badge: 'IELTS Section 4 • Học thuật',
        title: 'Bài Giảng Khoa Học, Đô Thị & Sinh Thái (C1)',
        description: 'Tốc độ giảng bài đại học với từ vựng NAWL / C1 xuất hiện dày trong IELTS Listening Section 4.',
        items: [
            { id: 'd_as_1', accent: 'en-GB', text: 'Coastal wetlands act as natural sponges that absorb storm surges and prevent flooding.', vi: 'Vùng đất ngập nước ven biển hoạt động như miếng bọt biển tự nhiên hấp thụ sóng bão và chống ngập.', tip: 'Từ khóa sinh thái: "coastal wetlands", "storm surges".' },
            { id: 'd_as_2', accent: 'en-AU', text: 'Archaeologists discovered ceramic fragments suggesting extensive maritime trade across the region.', vi: 'Các nhà khảo cổ tìm thấy mảnh gốm cho thấy hoạt động thương mại hàng hải sâu rộng trong vùng.', tip: 'Chú ý "archaeologists" và "maritime trade".' },
            { id: 'd_as_3', accent: 'en-CA', text: 'Urban planners are planting drought-resistant trees to counteract the heat island effect.', vi: 'Các nhà quy hoạch đô thị đang trồng cây chịu hạn để chống lại hiệu ứng đảo nhiệt.', tip: 'Cụm C1: "drought-resistant", "counteract".' },
            { id: 'd_as_4', accent: 'en-US', text: 'Longitudinal studies indicate that bilingual children often demonstrate stronger cognitive flexibility.', vi: 'Nghiên cứu dài hạn chỉ ra trẻ song ngữ thường thể hiện sự linh hoạt nhận thức tốt hơn.', tip: 'Nghe rõ "longitudinal" và "cognitive flexibility".' },
            { id: 'd_as_5', accent: 'en-GB', text: 'Microplastics have been detected even in remote polar ice cores and deep ocean trenches.', vi: 'Vi nhựa đã được phát hiện ngay cả trong lõi băng vùng cực xa xôi và rãnh đại dương sâu.', tip: 'Chú ý cụm "remote polar ice cores".' },
            { id: 'd_as_6', accent: 'en-AU', text: 'Vertical turbines require less ground space and operate efficiently in turbulent urban winds.', vi: 'Tua-bin trục đứng cần ít diện tích mặt đất hơn và vận hành hiệu quả trong gió đô thị xoáy.', tip: 'Từ khoa học: "turbulent" (hỗn loạn/xoáy).' },
            { id: 'd_as_7', accent: 'en-US', text: 'Early vaccination campaigns dramatically reduced mortality rates from infectious diseases worldwide.', vi: 'Các chiến dịch tiêm chủng sớm đã giảm mạnh tỷ lệ tử vong do bệnh truyền nhiễm toàn cầu.', tip: 'Cụm Band 8.0: "mortality rates", "infectious diseases".' },
            { id: 'd_as_8', accent: 'en-GB', text: 'Biodegradable packaging offers a promising alternative to single-use petroleum plastics.', vi: 'Bao bì phân hủy sinh học mang lại giải pháp thay thế đầy hứa hẹn cho nhựa dầu mỏ dùng một lần.', tip: 'Chú ý "biodegradable" và "promising alternative".' },
            { id: 'd_as_9', accent: 'en-CA', text: 'Artificial light at night disrupts the migratory navigation of nocturnal songbirds.', vi: 'Ánh sáng nhân tạo ban đêm làm gián đoạn khả năng định hướng di cư của chim hót ăn đêm.', tip: 'Từ học thuật: "disrupts", "migratory", "nocturnal".' },
            { id: 'd_as_10', accent: 'en-AU', text: 'To achieve carbon neutrality, industries must combine clean power with energy storage innovation.', vi: 'Để đạt trung hòa carbon, các ngành công nghiệp phải kết hợp điện sạch với đột phá lưu trữ năng lượng.', tip: 'Collocation: "carbon neutrality", "energy storage".' }
        ]
    }
];

export const EXTRA2_TOEIC_PART5_QUESTIONS = [
    { id: 'p5_61', category: 'Word Form', level: 'TOEIC 600', sentence: 'The hotel received numerous ____ remarks from guests about its newly renovated spa.', options: ['compliment', 'complimentary', 'complimented', 'complimenting'], correctIndex: 1, explanation: 'Trước danh từ "remarks" cần tính từ → complimentary (khen ngợi / tích cực).' },
    { id: 'p5_62', category: 'Word Form', level: 'TOEIC 650', sentence: 'Clear ____ between the design and manufacturing divisions prevented costly delays.', options: ['communicate', 'communicative', 'communication', 'communicated'], correctIndex: 2, explanation: 'Sau tính từ "Clear" làm chủ ngữ cần danh từ → communication.' },
    { id: 'p5_63', category: 'Word Form', level: 'TOEIC 700', sentence: 'The new accounting software operates far more ____ than the legacy database.', options: ['efficient', 'efficiency', 'efficiently', 'efficiencies'], correctIndex: 2, explanation: 'Bổ nghĩa cho động từ thường "operates" ở dạng so sánh hơn → trạng từ efficiently.' },
    { id: 'p5_64', category: 'Word Form', level: 'TOEIC 750', sentence: 'Ms. Sato’s ____ to client satisfaction earned her the Employee of the Year award.', options: ['dedicate', 'dedicated', 'dedication', 'dedicating'], correctIndex: 2, explanation: 'Sau sở hữu cách "Ms. Sato’s" cần danh từ → dedication (sự tận tâm).' },
    { id: 'p5_65', category: 'Word Form', level: 'TOEIC 800', sentence: 'All warehouse staff must inspect safety harnesses ____ before operating the lift.', options: ['thorough', 'thoroughly', 'thoroughness', 'more thorough'], correctIndex: 1, explanation: 'Bổ nghĩa cho động từ "inspect" cần trạng từ → thoroughly (kỹ lưỡng).' },
    { id: 'p5_66', category: 'Word Form', level: 'TOEIC 700', sentence: 'Because of its ____ location near the subway, the bookstore attracts heavy foot traffic.', options: ['strategy', 'strategic', 'strategically', 'strategize'], correctIndex: 1, explanation: 'Trước danh từ "location" cần tính từ → strategic (chiến lược).' },
    { id: 'p5_67', category: 'Word Form', level: 'TOEIC 750', sentence: 'The committee reached a ____ decision to expand operations into northern Europe.', options: ['unanimity', 'unanimous', 'unanimously', 'unite'], correctIndex: 1, explanation: 'Trước danh từ "decision" cần tính từ → unanimous (nhất trí hoàn toàn).' },
    { id: 'p5_68', category: 'Word Form', level: 'TOEIC 850', sentence: 'Our engineers are evaluating the ____ of installing geothermal heating next winter.', options: ['feasible', 'feasibly', 'feasibility', 'infeasible'], correctIndex: 2, explanation: 'Cấu trúc "the + N + of" → danh từ feasibility (tính khả thi).' },

    { id: 'p5_69', category: 'Verb Tense', level: 'TOEIC 600', sentence: 'By the time the regional director arrives, the interns ____ setting up the display booth.', options: ['will finish', 'will have finished', 'finished', 'are finishing'], correctIndex: 1, explanation: '"By the time + Hiện tại đơn" → mệnh đề chính chia Tương lai hoàn thành: will have finished.' },
    { id: 'p5_70', category: 'Verb Tense', level: 'TOEIC 650', sentence: 'Since joining the logistics firm in 2021, Carlos ____ three major supply chain awards.', options: ['wins', 'won', 'has won', 'will win'], correctIndex: 2, explanation: '"Since + mốc quá khứ (2021)" → dùng Hiện tại hoàn thành: has won.' },
    { id: 'p5_71', category: 'Verb Tense', level: 'TOEIC 700', sentence: 'Every invoice over five thousand dollars ____ dual approval from Finance.', options: ['require', 'requires', 'requiring', 'are requiring'], correctIndex: 1, explanation: 'Chủ ngữ "Every invoice" là số ít → động từ chia số ít: requires.' },
    { id: 'p5_72', category: 'Verb Tense', level: 'TOEIC 750', sentence: 'The conference proceedings ____ in both print and digital formats next month.', options: ['will publish', 'will be published', 'have published', 'publishing'], correctIndex: 1, explanation: 'Kỷ yếu hội thảo "được xuất bản" (bị động) + "next month" → will be published.' },
    { id: 'p5_73', category: 'Verb Tense', level: 'TOEIC 800', sentence: 'Had the supplier shipped the semiconductors on time, production ____ on schedule.', options: ['would resume', 'would have resumed', 'will resume', 'resumed'], correctIndex: 1, explanation: 'Đảo ngữ câu điều kiện loại 3 ("Had + S + V3") → mệnh đề chính: would have resumed.' },
    { id: 'p5_74', category: 'Verb Tense', level: 'TOEIC 850', sentence: 'The contract stipulates that all confidential files ____ returned upon termination.', options: ['are', 'be', 'were', 'being'], correctIndex: 1, explanation: 'Thức giả định (Subjunctive) sau "stipulates that + S + (should) + V-bare" → be.' },
    { id: 'p5_75', category: 'Verb Tense', level: 'TOEIC 700', sentence: 'While the technician ____ the server rack, the backup generator activated automatically.', options: ['repaired', 'was repairing', 'has repaired', 'repairs'], correctIndex: 1, explanation: 'Hành động đang diễn ra trong quá khứ ("While...") thì hành động khác xen vào → was repairing.' },

    { id: 'p5_76', category: 'Prepositions', level: 'TOEIC 600', sentence: 'Please submit your travel expense forms ____ five business days of returning.', options: ['within', 'among', 'between', 'against'], correctIndex: 0, explanation: '"within + khoảng thời gian" = trong vòng 5 ngày làm việc.' },
    { id: 'p5_77', category: 'Prepositions', level: 'TOEIC 650', sentence: 'All cafeteria tables must be sanitized ____ accordance with municipal health codes.', options: ['on', 'at', 'in', 'by'], correctIndex: 2, explanation: 'Cụm giới từ cố định TOEIC: in accordance with (tuân theo, phù hợp với).' },
    { id: 'p5_78', category: 'Prepositions', level: 'TOEIC 700', sentence: 'The museum will remain closed ____ further notice while roof repairs continue.', options: ['until', 'during', 'despite', 'through'], correctIndex: 0, explanation: 'Cụm thông báo kinh điển: until further notice (cho đến khi có thông báo mới).' },
    { id: 'p5_79', category: 'Prepositions', level: 'TOEIC 750', sentence: 'Dr. Patel was praised for her contribution ____ pediatric vaccine research.', options: ['for', 'to', 'with', 'about'], correctIndex: 1, explanation: 'Cấu trúc cố định: contribution to + N (đóng góp vào lĩnh vực gì).' },
    { id: 'p5_80', category: 'Prepositions', level: 'TOEIC 800', sentence: '____ behalf of the executive board, I welcome all delegates to our annual summit.', options: ['In', 'At', 'On', 'For'], correctIndex: 2, explanation: 'Cụm cố định: On behalf of (thay mặt cho).' },
    { id: 'p5_81', category: 'Prepositions', level: 'TOEIC 750', sentence: 'Customers who are dissatisfied ____ their purchase may request an exchange.', options: ['about', 'with', 'to', 'over'], correctIndex: 1, explanation: 'Tính từ đi với giới từ chuẩn: satisfied / dissatisfied with.' },
    { id: 'p5_82', category: 'Prepositions', level: 'TOEIC 800', sentence: 'The newly hired analyst is proficient ____ both Python and SQL database modeling.', options: ['in', 'on', 'for', 'by'], correctIndex: 0, explanation: 'Cụm cố định trong CV & TOEIC: proficient in + kỹ năng/ngôn ngữ.' },

    { id: 'p5_83', category: 'Conjunctions', level: 'TOEIC 650', sentence: '____ you need technical assistance during the webinar, click the live-chat icon.', options: ['Should', 'Unless', 'Despite', 'During'], correctIndex: 0, explanation: 'Đảo ngữ điều kiện loại 1 trang trọng: Should + S + V-bare (= If you need...).' },
    { id: 'p5_84', category: 'Conjunctions', level: 'TOEIC 700', sentence: 'The courier will leave the package at the lobby ____ someone signs for it in person.', options: ['unless', 'provided', 'whether', 'although'], correctIndex: 0, explanation: 'Nghĩa: giao tại sảnh TRỪ KHI có người ký nhận trực tiếp → unless.' },
    { id: 'p5_85', category: 'Conjunctions', level: 'TOEIC 750', sentence: 'Both the desktop application ____ the mobile app will receive the security patch tonight.', options: ['or', 'and', 'nor', 'but'], correctIndex: 1, explanation: 'Liên từ tương quan cố định: Both A and B.' },
    { id: 'p5_86', category: 'Conjunctions', level: 'TOEIC 800', sentence: 'The prototype performed admirably in lab tests; ____, field trials revealed battery drain.', options: ['moreover', 'therefore', 'nonetheless', 'likewise'], correctIndex: 2, explanation: 'Hai mệnh đề mang nghĩa tương phản (phòng lab tốt >< thực tế hao pin) → nonetheless (tuy nhiên).' },
    { id: 'p5_87', category: 'Conjunctions', level: 'TOEIC 750', sentence: 'Employees may attend the workshop ____ they have obtained prior supervisor approval.', options: ['provided that', 'even though', 'in spite of', 'as well as'], correctIndex: 0, explanation: 'provided that = miễn là / với điều kiện là (đi với mệnh đề).' },
    { id: 'p5_88', category: 'Conjunctions', level: 'TOEIC 850', sentence: '____ the heavy snowfall, regional freight trains operated with minimal disruption.', options: ['Although', 'Notwithstanding', 'Whereas', 'Because'], correctIndex: 1, explanation: 'Sau chỗ trống là cụm danh từ "the heavy snowfall" mang nghĩa nhượng bộ → Notwithstanding (= Despite).' },

    { id: 'p5_89', category: 'Relative Clauses', level: 'TOEIC 650', sentence: 'The architect ____ designed the civic auditorium will deliver Friday’s keynote.', options: ['which', 'who', 'whose', 'whom'], correctIndex: 1, explanation: 'Thay cho danh từ chỉ người "The architect" làm chủ ngữ của "designed" → who.' },
    { id: 'p5_90', category: 'Relative Clauses', level: 'TOEIC 700', sentence: 'Applicants ____ portfolios demonstrate strong UX skills will be invited to interview.', options: ['who', 'whom', 'whose', 'which'], correctIndex: 2, explanation: 'Chỉ sự sở hữu "hồ sơ của các ứng viên" (whose + N) → whose.' },
    { id: 'p5_91', category: 'Relative Clauses', level: 'TOEIC 750', sentence: 'Please visit our Lisbon showroom, ____ our full furniture catalog is on display.', options: ['which', 'where', 'that', 'when'], correctIndex: 1, explanation: 'Mệnh đề quan hệ không xác định chỉ nơi chốn (mệnh đề sau đã đủ S+V) → where.' },
    { id: 'p5_92', category: 'Relative Clauses', level: 'TOEIC 800', sentence: 'The policy revision, ____ took effect on May 1, streamlines parental leave requests.', options: ['that', 'which', 'what', 'who'], correctIndex: 1, explanation: 'Sau dấu phẩy (mệnh đề không xác định) chỉ vật → bắt buộc dùng which (không dùng that).' },
    { id: 'p5_93', category: 'Relative Clauses', level: 'TOEIC 850', sentence: 'The vendor from ____ we source organic coffee beans is certified fair-trade.', options: ['who', 'whom', 'whose', 'which'], correctIndex: 1, explanation: 'Sau giới từ "from" chỉ người/đối tác → dùng đại từ tân ngữ whom.' },

    { id: 'p5_94', category: 'Collocations', level: 'TOEIC 650', sentence: 'Management plans to ____ a comprehensive survey to gauge employee morale.', options: ['conduct', 'make', 'do', 'create'], correctIndex: 0, explanation: 'Collocation chuẩn TOEIC: conduct a survey (tiến hành khảo sát).' },
    { id: 'p5_95', category: 'Collocations', level: 'TOEIC 700', sentence: 'Failure to comply with export regulations may ____ substantial financial penalties.', options: ['incur', 'earn', 'collect', 'obtain'], correctIndex: 0, explanation: 'Collocation pháp lý/tài chính: incur penalties / fees (phải chịu phạt/phí).' },
    { id: 'p5_96', category: 'Collocations', level: 'TOEIC 750', sentence: 'The newly installed solar microgrid will significantly ____ our reliance on fossil fuels.', options: ['curb', 'raise', 'expand', 'enforce'], correctIndex: 0, explanation: 'Collocation IELTS/TOEIC: curb reliance on (kiềm chế/giảm sự phụ thuộc vào).' },
    { id: 'p5_97', category: 'Collocations', level: 'TOEIC 800', sentence: 'All press inquiries should be ____ directly to the Corporate Communications office.', options: ['directed', 'pointed', 'guided', 'aimed'], correctIndex: 0, explanation: 'Cụm thông báo công sở: direct inquiries to (chuyển câu hỏi/liên hệ tới).' },
    { id: 'p5_98', category: 'Collocations', level: 'TOEIC 800', sentence: 'The pharmaceutical firm must ____ strict clinical standards before releasing the drug.', options: ['adhere to', 'agree with', 'belong to', 'rely on'], correctIndex: 0, explanation: 'Collocation chuẩn: adhere to standards / regulations (tuân thủ nghiêm ngặt tiêu chuẩn).' },
    { id: 'p5_99', category: 'Collocations', level: 'TOEIC 850', sentence: 'To ____ a competitive edge, retailers are investing heavily in same-day delivery.', options: ['maintain', 'hold on', 'stay', 'keep up'], correctIndex: 0, explanation: 'Collocation kinh doanh: maintain a competitive edge (duy trì lợi thế cạnh tranh).' },
    { id: 'p5_100', category: 'Collocations', level: 'TOEIC 850', sentence: 'The revised warranty ____ both replacement parts and on-site labor for three years.', options: ['encompasses', 'consists', 'contains', 'inserts'], correctIndex: 0, explanation: 'encompass = bao gồm toàn diện cả linh kiện lẫn nhân công (dùng chuẩn trong hợp đồng/bảo hành).' }
];

export const EXTRA2_WRITING_PROMPTS = [
    {
        id: 'ielts_t2_cashless',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Advantages / Disadvantages',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Cashless Society & Digital Payments',
        prompt: 'More and more countries are moving toward a cashless society where almost all transactions are conducted digitally. Do the advantages of this development outweigh the disadvantages?'
    },
    {
        id: 'ielts_t2_housing_cities',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Problem & Solution',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Affordable Housing in Megacities',
        prompt: 'In many major cities around the world, housing prices have risen far faster than average incomes, making it difficult for young people to buy or rent homes. What are the main causes of this problem, and what solutions should governments adopt?'
    },
    {
        id: 'ielts_t2_public_health',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Opinion',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Taxing Unhealthy Food vs. Health Education',
        prompt: 'Some people argue that the best way to improve public health is to impose heavy taxes on sugary drinks and fast food, while others believe investing in public sports facilities and nutrition education is more effective. To what extent do you agree or disagree?'
    },
    {
        id: 'ielts_t1_commute_bar',
        examType: 'ielts_task1',
        badge: 'IELTS Writing Task 1 • Bar Chart Comparison',
        targetWords: 150,
        timeMinutes: 20,
        title: 'Urban Commuting Modes (2005 vs. 2025)',
        prompt: 'The chart below compares the percentage of daily commuters using four transport modes in a European city in 2005 and 2025.\n\n• Private Car: 2005 (52%) → 2025 (31%)\n• Metro & Bus: 2005 (28%) → 2025 (39%)\n• Cycling & E-bike: 2005 (9%) → 2025 (21%)\n• Walking: 2005 (11%) → 2025 (9%)\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.'
    },
    {
        id: 'ielts_t1_water_process',
        examType: 'ielts_task1',
        badge: 'IELTS Writing Task 1 • Process Diagram',
        targetWords: 150,
        timeMinutes: 20,
        title: 'Seawater Desalination Plant Process',
        prompt: 'The diagram illustrates how seawater is converted into clean drinking water in a modern reverse-osmosis desalination plant.\n\nStages:\n1. Intake pipe draws seawater through coarse screens to remove debris.\n2. Pre-treatment sand filtration removes fine particles and algae.\n3. High-pressure pumps force water through semi-permeable reverse-osmosis membranes (separating freshwater from concentrated brine).\n4. Brine is diluted and discharged safely back to sea.\n5. Freshwater undergoes UV disinfection & remineralization, then flows to municipal storage tanks.\n\nSummarize the main stages of the process clearly.'
    },
    {
        id: 'toeic_email_venue',
        examType: 'toeic_email',
        badge: 'TOEIC Writing • Respond to Email',
        targetWords: 100,
        timeMinutes: 10,
        title: 'Corporate Conference Venue Change',
        prompt: 'From: Hannah Brooks (Event Coordinator)\nSubject: Annual Sales Summit — Catering & AV Setup\n\nDear Operations Team,\nDue to higher registration numbers (240 guests instead of 180), we have moved our summit to the Grand Ballroom. Could you confirm whether our current projector setup will fit the larger hall and how we should update the lunch catering order?\n\nDirections: Respond as an Operations Manager. Confirm ONE AV equipment adjustment, give ONE deadline to update catering, and ask ONE question about speaker rehearsals.'
    },
    {
        id: 'toeic_email_refund',
        examType: 'toeic_email',
        badge: 'TOEIC Writing • Customer Complaint',
        targetWords: 100,
        timeMinutes: 10,
        title: 'Billing Error on Software Subscription',
        prompt: 'From: Kenji Watanabe (Finance Lead)\nSubject: Duplicate Charge on Invoice #9042\n\nHello Billing Support,\nOur company credit card was charged twice this morning for our annual CloudDocs Pro license ($1,200 each). Please verify this error and let us know when the refund will appear on our statement.\n\nDirections: Respond as a Billing Specialist. Apologize for the duplicate charge, state TWO steps being taken to refund the amount, and provide ONE contact detail for urgent follow-up.'
    },
    {
        id: 'toeic_essay_fourday',
        examType: 'toeic_essay',
        badge: 'TOEIC Writing • Opinion Essay',
        targetWords: 300,
        timeMinutes: 30,
        title: 'Four-Day Workweek in Modern Companies',
        prompt: 'Many organizations are experimenting with a four-day workweek with longer daily hours instead of the traditional five-day schedule. Do you think a four-day workweek is better for both employers and employees? Give specific reasons and workplace examples to support your opinion.'
    }
];
