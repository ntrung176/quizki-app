/**
 * Curated TOEIC Part 5 Speed Drill, Multi-Accent Dictation Sets (TOEIC & IELTS Listening),
 * and IELTS Task 1/2 + TOEIC Writing Official-Style Prompts.
 */

import {
    EXTRA_TOEIC_PART5_QUESTIONS,
    FULL_ENGLISH_DICTATION_SETS,
    EXTRA_ENGLISH_WRITING_PROMPTS
} from './englishPracticeExtra.js';
import {
    EXTRA2_TOEIC_PART5_QUESTIONS,
    EXTRA2_DICTATION_SETS,
    EXTRA2_WRITING_PROMPTS
} from './englishPracticeExtra2.js';
import { TWO_VOICE_DIALOGUE_DICTATION_SET } from './englishDialogueDictation.js';

const BASE_TOEIC_PART5_QUESTIONS = [
    {
        id: 'p5_01',
        category: 'Word Form',
        level: 'TOEIC 600',
        sentence: 'All laboratory staff must wear protective eyewear to ensure full _______ with safety standards.',
        options: ['comply', 'compliant', 'compliance', 'compliantly'],
        correctIndex: 2,
        explanation: 'Sau tính từ "full" và trước giới từ "with" cần một DANH TỪ → "compliance" (sự tuân thủ). Cụm cố định: full compliance with.'
    },
    {
        id: 'p5_02',
        category: 'Prepositions',
        level: 'TOEIC 650',
        sentence: 'The revised budget report must be submitted to the finance director _______ Friday at 5:00 P.M.',
        options: ['until', 'by', 'during', 'within'],
        correctIndex: 1,
        explanation: 'Diễn tả hạn chót (deadline) của hành động nộp báo cáo → dùng "by" (trước/chậm nhất là). "Until" dùng cho hành động kéo dài liên tục.'
    },
    {
        id: 'p5_03',
        category: 'Conjunctions',
        level: 'TOEIC 700',
        sentence: '_______ the unexpected storm delayed several flights, the regional summit started on schedule.',
        options: ['Despite', 'Because of', 'Although', 'However'],
        correctIndex: 2,
        explanation: 'Phía sau là một mệnh đề đầy đủ (S + V: "the unexpected storm delayed...") mang nghĩa tương phản → dùng liên từ "Although". "Despite / Because of" chỉ đi với cụm danh từ.'
    },
    {
        id: 'p5_04',
        category: 'Word Form',
        level: 'TOEIC 650',
        sentence: 'Customers who sign up for automatic billing will receive a _______ reminder three days before payment.',
        options: ['courtesy', 'courteous', 'courteously', 'courtesies'],
        correctIndex: 1,
        explanation: 'Trước danh từ "reminder" cần một tính từ bổ nghĩa → "courteous" (lịch sự, chu đáo). (Lưu ý: "courtesy reminder" cũng có thể dùng như danh từ ghép, nhưng trong bẫy Word Form TOEIC chuẩn, tính từ "courteous" là đáp án ngữ pháp ưu tiên khi không có mạo từ đặc biệt).'
    },
    {
        id: 'p5_05',
        category: 'Verb Tense',
        level: 'TOEIC 700',
        sentence: 'By the time the new warehouse opens in October, the logistics team _______ the inventory software.',
        options: ['installs', 'installed', 'will have installed', 'has installed'],
        correctIndex: 2,
        explanation: 'Mệnh đề "By the time + Hiện tại đơn (opens)" diễn tả mốc tương lai → mệnh đề chính chia Tương lai hoàn thành: "will have installed".'
    },
    {
        id: 'p5_06',
        category: 'Collocations',
        level: 'TOEIC 750',
        sentence: 'After extensive negotiations, both unions finally _______ a consensus on the revised shift schedule.',
        options: ['arrived', 'reached', 'made', 'held'],
        correctIndex: 1,
        explanation: 'Collocation chuẩn TOEIC: "reach a consensus" (đạt được sự đồng thuận). Không dùng arrive/make/hold với consensus.'
    },
    {
        id: 'p5_07',
        category: 'Relative Clauses',
        level: 'TOEIC 700',
        sentence: 'Employees _______ parking permits have expired should visit the security desk to renew them.',
        options: ['who', 'whom', 'whose', 'which'],
        correctIndex: 2,
        explanation: 'Trước danh từ "parking permits" thể hiện sự sở hữu của "Employees" (thẻ đỗ xe CỦA nhân viên) → đại từ sở hữu "whose".'
    },
    {
        id: 'p5_08',
        category: 'Word Form',
        level: 'TOEIC 700',
        sentence: 'The new cloud platform has _______ reduced the time required to process international invoices.',
        options: ['significance', 'significant', 'significantly', 'signify'],
        correctIndex: 2,
        explanation: 'Đứng giữa trợ động từ "has" và phân từ "reduced" cần một TRẠNG TỪ để bổ nghĩa cho động từ → "significantly" (một cách đáng kể).'
    },
    {
        id: 'p5_09',
        category: 'Conjunctions',
        level: 'TOEIC 750',
        sentence: '_______ you require special dietary accommodations, please notify the event coordinator in advance.',
        options: ['Should', 'Were', 'Had', 'Unless'],
        correctIndex: 0,
        explanation: 'Đảo ngữ câu điều kiện loại 1 lịch sự: "Should + S + V nguyên mẫu (require)" = "If you should require...".'
    },
    {
        id: 'p5_10',
        category: 'Collocations',
        level: 'TOEIC 750',
        sentence: 'The airline offered meal vouchers to _______ passengers for the three-hour departure delay.',
        options: ['compensate', 'reimburse', 'deduct', 'stipulate'],
        correctIndex: 0,
        explanation: 'Cấu trúc "compensate + [someone] + for + [something]" (bồi thường cho ai vì sự cố gì). "Reimburse" thường dùng cho chi phí đã bỏ ra (reimburse someone for expenses).'
    },
    {
        id: 'p5_11',
        category: 'Prepositions',
        level: 'TOEIC 650',
        sentence: 'In accordance _______ company policy, all receipts must be uploaded within fourteen days of travel.',
        options: ['to', 'for', 'with', 'by'],
        correctIndex: 2,
        explanation: 'Cụm giới từ cố định TOEIC Part 5–6: "in accordance with" (tuân theo, phù hợp với).'
    },
    {
        id: 'p5_12',
        category: 'Verb Tense',
        level: 'TOEIC 700',
        sentence: 'The marketing committee recommended that the product launch _______ postponed until next quarter.',
        options: ['is', 'was', 'be', 'being'],
        correctIndex: 2,
        explanation: 'Thức giả định (Subjunctive) sau "recommend / suggest / insist / stipulate + that + S + V nguyên mẫu" → "be postponed".'
    },
    {
        id: 'p5_13',
        category: 'Word Form',
        level: 'TOEIC 750',
        sentence: 'Because the meeting schedule is still _______, please avoid booking non-refundable hotel rooms.',
        options: ['tentatively', 'tentative', 'tentativeness', 'tent'],
        correctIndex: 1,
        explanation: 'Sau động từ liên kết "is" và trạng từ "still" cần một TÍNH TỪ mô tả chủ ngữ "schedule" → "tentative" (tạm thời, dự kiến).'
    },
    {
        id: 'p5_14',
        category: 'Collocations',
        level: 'TOEIC 800',
        sentence: 'The vendor agreed to _______ shipment of the replacement parts at no additional charge.',
        options: ['expedite', 'decline', 'abolish', 'hesitate'],
        correctIndex: 0,
        explanation: 'Collocation chuẩn: "expedite shipment" (đẩy nhanh tiến độ giao hàng).'
    },
    {
        id: 'p5_15',
        category: 'Relative Clauses',
        level: 'TOEIC 750',
        sentence: 'Ms. Tanaka was promoted to regional director, _______ surprised none of her colleagues.',
        options: ['that', 'what', 'which', 'who'],
        correctIndex: 2,
        explanation: 'Sau dấu phẩy, đại từ quan hệ thay thế cho CẢ mệnh đề đứng trước luôn là "which" (không dùng "that" sau dấu phẩy).'
    },
    {
        id: 'p5_16',
        category: 'Word Form',
        level: 'TOEIC 650',
        sentence: 'The quality assurance team conducts _______ inspections of all outgoing machinery.',
        options: ['rigor', 'rigorous', 'rigorously', 'rigorousness'],
        correctIndex: 1,
        explanation: 'Trước danh từ "inspections" cần tính từ bổ nghĩa → rigorous (nghiêm ngặt).'
    },
    {
        id: 'p5_17',
        category: 'Prepositions',
        level: 'TOEIC 650',
        sentence: 'All reimbursement requests must be submitted _______ ten business days of travel.',
        options: ['among', 'within', 'during', 'between'],
        correctIndex: 1,
        explanation: '"within + khoảng thời gian" nghĩa là "trong vòng bao lâu" (within ten business days).'
    },
    {
        id: 'p5_18',
        category: 'Conjunctions',
        level: 'TOEIC 700',
        sentence: '_______ the warehouse fire disrupted production, customer orders were fulfilled on schedule.',
        options: ['Despite', 'Because of', 'Although', 'During'],
        correctIndex: 2,
        explanation: 'Theo sau là mệnh đề đầy đủ (S + V: "the warehouse fire disrupted...") mang nghĩa tương phản → Although.'
    },
    {
        id: 'p5_19',
        category: 'Verb Tenses',
        level: 'TOEIC 750',
        sentence: 'By the end of this fiscal year, Horizon Logistics _______ three automated hubs.',
        options: ['opens', 'opened', 'will have opened', 'was opening'],
        correctIndex: 2,
        explanation: '"By the end of this fiscal year" (tính đến cuối năm tài chính này) là dấu hiệu chuẩn của Tương lai hoàn thành → will have opened.'
    },
    {
        id: 'p5_20',
        category: 'Pronouns',
        level: 'TOEIC 650',
        sentence: 'The chief architect designed the new visitor pavilion _______ without external consultants.',
        options: ['she', 'her', 'hers', 'herself'],
        correctIndex: 3,
        explanation: 'Cần đại từ phản thân để nhấn mạnh "chính cô ấy tự thiết kế" → herself.'
    },
    {
        id: 'p5_21',
        category: 'Collocations',
        level: 'TOEIC 700',
        sentence: 'Employees who complete the safety certification are _______ for an annual bonus.',
        options: ['eligible', 'mandatory', 'tentative', 'prompt'],
        correctIndex: 0,
        explanation: 'Collocation tủ TOEIC: "be eligible for + N" (đủ điều kiện nhận gì).'
    },
    {
        id: 'p5_22',
        category: 'Word Form',
        level: 'TOEIC 700',
        sentence: 'The merger will _______ expand our distribution network across Southeast Asia.',
        options: ['significant', 'significance', 'significantly', 'signify'],
        correctIndex: 2,
        explanation: 'Giữa trợ động từ "will" và động từ chính "expand" cần trạng từ bổ nghĩa → significantly.'
    },
    {
        id: 'p5_23',
        category: 'Grammar',
        level: 'TOEIC 800',
        sentence: '_______ you encounter any difficulty accessing the portal, please contact IT support.',
        options: ['Unless', 'Should', 'Were', 'Had'],
        correctIndex: 1,
        explanation: 'Đảo ngữ câu điều kiện loại 1 chuẩn email thương mại: Should + S + V-bare.'
    },
    {
        id: 'p5_24',
        category: 'Prepositions',
        level: 'TOEIC 700',
        sentence: 'The revised warranty policy applies exclusively _______ appliances purchased after January 1.',
        options: ['for', 'with', 'to', 'at'],
        correctIndex: 2,
        explanation: 'Cụm động từ cố định: "apply to + N" (áp dụng đối với cái gì).'
    },
    {
        id: 'p5_25',
        category: 'Grammar',
        level: 'TOEIC 750',
        sentence: 'Management strongly recommended that each department _______ its travel expenses by 15%.',
        options: ['reduces', 'reduced', 'reduce', 'reducing'],
        correctIndex: 2,
        explanation: 'Thức giả định (Subjunctive): recommend that + S + V-bare (không chia -s) → reduce.'
    },
    {
        id: 'p5_26',
        category: 'Collocations',
        level: 'TOEIC 750',
        sentence: 'The legal department is currently reviewing the contract to resolve a minor _______ in pricing.',
        options: ['discrepancy', 'amenity', 'itinerary', 'vacancy'],
        correctIndex: 0,
        explanation: '"discrepancy in pricing" = sự sai lệch/chênh lệch về giá cả.'
    },
    {
        id: 'p5_27',
        category: 'Relative Clauses',
        level: 'TOEIC 700',
        sentence: 'Any merchandise _______ without an original receipt can only be exchanged for store credit.',
        options: ['returning', 'returned', 'returns', 'return'],
        correctIndex: 1,
        explanation: 'Rút gọn mệnh đề quan hệ bị động ("which is returned") → dùng quá khứ phân từ "returned".'
    },
    {
        id: 'p5_28',
        category: 'Pronouns',
        level: 'TOEIC 750',
        sentence: 'Because the first conference hall was fully booked, the organizers reserved _______ nearby.',
        options: ['other', 'another', 'others', 'the others'],
        correctIndex: 1,
        explanation: 'Thay thế cho một danh từ đếm được số ít không xác định ("another conference hall") → another.'
    },
    {
        id: 'p5_29',
        category: 'Conjunctions',
        level: 'TOEIC 750',
        sentence: 'Please ensure all confidential documents are shredded _______ leaving the office.',
        options: ['prior to', 'because', 'until', 'despite'],
        correctIndex: 0,
        explanation: '"prior to + V-ing / Noun" = trước khi làm gì (tương đương "before", rất hay ra TOEIC).'
    },
    {
        id: 'p5_30',
        category: 'Word Form',
        level: 'TOEIC 800',
        sentence: 'Clients appreciated the technician’s _______ response to the unexpected server outage.',
        options: ['prompt', 'promptly', 'promptness', 'prompted'],
        correctIndex: 0,
        explanation: 'Trước danh từ "response" cần tính từ → prompt (nhanh chóng, kịp thời).'
    }
];

export const TOEIC_PART5_QUESTIONS = [
    ...BASE_TOEIC_PART5_QUESTIONS,
    ...EXTRA_TOEIC_PART5_QUESTIONS,
    ...EXTRA2_TOEIC_PART5_QUESTIONS
];

export const ENGLISH_DICTATION_SETS = [
    TWO_VOICE_DIALOGUE_DICTATION_SET,
    ...FULL_ENGLISH_DICTATION_SETS,
    ...EXTRA2_DICTATION_SETS
];

const _LEGACY_DICTATION_UNUSED = [
    {
        id: 'dict_toeic_part2',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 2 Q&A',
        title: 'Phản xạ Hỏi–Đáp Công sở (Đa giọng US/UK/AU/CA)',
        description: 'Nghe từng câu ngắn chuẩn tốc độ thi TOEIC Part 2, gõ lại chính xác từng từ và luyện nối âm.',
        items: [
            {
                id: 'd_t1',
                accent: 'en-US',
                text: 'Where should I place the invoices for this month?',
                vi: 'Tôi nên đặt các hoá đơn của tháng này ở đâu?',
                tip: 'Chú ý nối âm "should I" và đuôi số nhiều "invoices".'
            },
            {
                id: 'd_t2',
                accent: 'en-GB',
                text: 'Has the conference schedule been finalized yet?',
                vi: 'Lịch trình hội nghị đã được chốt chưa?',
                tip: 'Giọng Anh (UK) đọc âm /ɑː/ trong "schedule" (/ˈʃedjuːl/).'
            },
            {
                id: 'd_t3',
                accent: 'en-AU',
                text: 'We need to expedite the delivery before Friday afternoon.',
                vi: 'Chúng ta cần đẩy nhanh việc giao hàng trước chiều thứ Sáu.',
                tip: 'Giọng Úc (AU) kéo nguyên âm nhẹ ở "Friday" và "expedite".'
            },
            {
                id: 'd_t4',
                accent: 'en-CA',
                text: 'Could you review the tentative itinerary by noon?',
                vi: 'Bạn có thể xem qua lịch trình dự kiến trước buổi trưa không?',
                tip: 'Từ khóa TOEIC: "tentative itinerary" (lịch trình dự kiến).'
            },
            {
                id: 'd_t5',
                accent: 'en-GB',
                text: 'The procurement team reached a consensus after the briefing.',
                vi: 'Đội ngũ thu mua đã đạt được sự đồng thuận sau buổi họp ngắn.',
                tip: 'Collocation tủ: "reached a consensus".'
            },
            {
                id: 'd_t6',
                accent: 'en-US',
                text: 'All receipts must comply with the updated travel policy.',
                vi: 'Tất cả biên lai phải tuân thủ chính sách công tác mới cập nhật.',
                tip: 'Lưu ý âm câm "p" trong "receipts" (/rɪˈsiːts/).'
            }
        ]
    },
    {
        id: 'dict_ielts_campus',
        track: 'ielts',
        badge: 'IELTS Listening • Section 1–4',
        title: 'Học thuật & Đời sống Đại học (UK/AU/US)',
        description: 'Luyện nghe chính xác từ học thuật, số liệu, ngày giờ và cấu trúc câu IELTS Listening.',
        items: [
            {
                id: 'd_i1',
                accent: 'en-GB',
                text: 'Public transit can significantly mitigate urban air pollution.',
                vi: 'Giao thông công cộng có thể giảm thiểu đáng kể ô nhiễm không khí đô thị.',
                tip: 'Chú ý trọng âm "sig-NIF-i-cant-ly" và "MIT-i-gate".'
            },
            {
                id: 'd_i2',
                accent: 'en-AU',
                text: 'The library workshop begins at quarter past ten on Tuesday.',
                vi: 'Buổi hội thảo thư viện bắt đầu lúc 10 giờ 15 vào thứ Ba.',
                tip: 'Bẫy thời gian IELTS Section 1: "quarter past ten" = 10:15.'
            },
            {
                id: 'd_i3',
                accent: 'en-GB',
                text: 'Further empirical research is needed to substantiate this claim.',
                vi: 'Cần thêm nghiên cứu thực nghiệm để chứng minh lập luận này.',
                tip: 'Từ học thuật Band 8.0: "empirical" & "substantiate".'
            },
            {
                id: 'd_i4',
                accent: 'en-US',
                text: 'Deforestation poses a severe threat to global biodiversity.',
                vi: 'Nạn phá rừng đặt ra mối đe doạ nghiêm trọng đối với đa dạng sinh học toàn cầu.',
                tip: 'Chú ý cụm "poses a severe threat to".'
            },
            {
                id: 'd_i5',
                accent: 'en-CA',
                text: 'Students must register for the seminar before the fifteenth of March.',
                vi: 'Sinh viên phải đăng ký hội thảo trước ngày 15 tháng Ba.',
                tip: 'Phân biệt rõ "fifteenth" (15th) và "fiftieth" (50th).'
            },
            {
                id: 'd_i6',
                accent: 'en-AU',
                text: 'Renewable energy has expanded at an unprecedented pace worldwide.',
                vi: 'Năng lượng tái tạo đã mở rộng với tốc độ chưa từng có trên toàn cầu.',
                tip: 'Cụm ăn điểm: "at an unprecedented pace".'
            }
        ]
    },
    {
        id: 'dict_toeic_part4',
        track: 'toeic',
        badge: 'TOEIC Listening • Part 3 & 4',
        title: 'Thông báo Công sở, Sân bay & CSKH (4 giọng)',
        description: 'Câu thông báo dài hơn luyện kỹ năng giữ trí nhớ ngắn hạn và bắt từ khóa số liệu, thời gian.',
        items: [
            {
                id: 'd_p4_1',
                accent: 'en-US',
                text: 'The quarterly budget review has been postponed until Thursday morning at ten.',
                vi: 'Buổi rà soát ngân sách hàng quý đã bị hoãn sang 10 giờ sáng thứ Năm.',
                tip: 'Nghe rõ "postponed until" và mốc "Thursday morning at ten".'
            },
            {
                id: 'd_p4_2',
                accent: 'en-GB',
                text: 'Passengers holding priority tickets may now board at Gate fourteen.',
                vi: 'Hành khách có vé ưu tiên hiện có thể lên máy bay tại Cổng số 14.',
                tip: 'Phân biệt rõ "fourteen" (14) và "forty" (40) giọng Anh.'
            },
            {
                id: 'd_p4_3',
                accent: 'en-AU',
                text: 'Please attach your itemized receipt before submitting the expense claim.',
                vi: 'Vui lòng đính kèm hóa đơn chi tiết trước khi nộp yêu cầu thanh toán chi phí.',
                tip: 'Từ tủ TOEIC: "itemized receipt" (hóa đơn liệt kê chi tiết).'
            },
            {
                id: 'd_p4_4',
                accent: 'en-CA',
                text: 'Our warranty covers any manufacturing defects for twenty-four months.',
                vi: 'Chính sách bảo hành của chúng tôi chi trả mọi lỗi sản xuất trong vòng 24 tháng.',
                tip: 'Cụm danh từ hay ra: "manufacturing defects" (lỗi sản xuất).'
            },
            {
                id: 'd_p4_5',
                accent: 'en-GB',
                text: 'Complimentary refreshments will be served in the main atrium after the keynote.',
                vi: 'Đồ ăn nhẹ miễn phí sẽ được phục vụ tại sảnh chính sau bài phát biểu chính.',
                tip: 'Cụm từ lịch sự: "Complimentary refreshments" (đồ ăn uống miễn phí).'
            },
            {
                id: 'd_p4_6',
                accent: 'en-US',
                text: 'All visitors must display a temporary security badge while on the premises.',
                vi: 'Tất cả khách tham quan phải đeo thẻ an ninh tạm thời khi ở trong khuôn viên.',
                tip: 'Từ khóa TOEIC: "on the premises" (trong khuôn viên cơ sở).'
            }
        ]
    }
];

const BASE_ENGLISH_WRITING_PROMPTS = [
    {
        id: 'ielts_t2_remote',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Opinion',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Remote Work vs. Office Collaboration',
        prompt: 'An increasing number of companies now allow employees to work remotely from home instead of commuting to an office. Do the advantages of this trend outweigh the disadvantages? Give reasons for your answer and include relevant examples from your own knowledge or experience.'
    },
    {
        id: 'ielts_t2_env',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Discussion',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Responsibility for Climate Change',
        prompt: 'Some people believe that governments should take primary responsibility for mitigating climate change, while others argue that individual lifestyle changes are more effective. Discuss both views and give your own opinion.'
    },
    {
        id: 'ielts_t2_ai_edu',
        examType: 'ielts_task2',
        badge: 'IELTS Writing Task 2 • Problem & Solution',
        targetWords: 250,
        timeMinutes: 40,
        title: 'Artificial Intelligence in Education',
        prompt: 'Artificial intelligence tools are becoming ubiquitous in schools and universities, raising concerns about students relying too heavily on technology. What problems does this cause, and what measures can educators take to address them?'
    },
    {
        id: 'ielts_t1_energy',
        examType: 'ielts_task1',
        badge: 'IELTS Writing Task 1 • Data Table',
        targetWords: 150,
        timeMinutes: 20,
        title: 'Renewable Energy Share (2010–2025)',
        prompt: 'The table below shows the percentage of electricity generated from renewable sources in four countries between 2010 and 2025.\n\n• Country A: 2010 (18%) → 2015 (26%) → 2020 (39%) → 2025 (54%)\n• Country B: 2010 (42%) → 2015 (45%) → 2020 (51%) → 2025 (62%)\n• Country C: 2010 (8%) → 2015 (12%) → 2020 (19%) → 2025 (31%)\n• Country D: 2010 (25%) → 2015 (24%) → 2020 (28%) → 2025 (35%)\n\nSummarize the information by selecting and reporting the main features, and make comparisons where relevant.'
    },
    {
        id: 'toeic_email_delay',
        examType: 'toeic_email',
        badge: 'TOEIC Writing • Respond to Email',
        targetWords: 100,
        timeMinutes: 10,
        title: 'Shipment Delay & Expedited Delivery',
        prompt: 'From: David Park (Procurement Manager)\nSubject: Urgent – Replacement Parts Order #4821\n\nDear Supplier,\nOur factory scheduled maintenance for this Friday, but order #4821 has not arrived yet. Could you confirm the current status of the shipment and let us know whether expedited delivery is possible?\n\nDirections: Respond to the email as a Customer Support Specialist. Apologize for the delay, provide TWO updates on the order status, and offer ONE solution or discount.'
    },
    {
        id: 'toeic_opinion_training',
        examType: 'toeic_essay',
        badge: 'TOEIC Writing • Opinion Essay',
        targetWords: 300,
        timeMinutes: 30,
        title: 'Paid Employee Skill Training',
        prompt: 'Some companies prefer to hire experienced professionals from outside, whereas others invest in training and promoting their existing employees. Which approach do you think is more beneficial for a business? Support your opinion with specific reasons and workplace examples.'
    }
];

export const ENGLISH_WRITING_PROMPTS = [
    ...BASE_ENGLISH_WRITING_PROMPTS,
    ...EXTRA_ENGLISH_WRITING_PROMPTS,
    ...EXTRA2_WRITING_PROMPTS
];
