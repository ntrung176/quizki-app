/**
 * Authentic-Style Reading Passages for TOEIC (Part 6 & Part 7) and IELTS Academic Reading
 * Includes paraphrase mapping (Question phrase <-> Passage evidence) for high-retention learning.
 */

import { EXTRA_ENGLISH_READING_PASSAGES } from './englishReadingExtra.js';
import { EXTRA2_ENGLISH_READING_PASSAGES } from './englishReadingExtra2.js';

const BASE_ENGLISH_READING_PASSAGES = [
    {
        id: 'toeic_p6_office_relocation',
        type: 'toeic_p6',
        badge: 'TOEIC Part 6 • Text Completion',
        level: 'TOEIC 700',
        title: 'Internal Memo: Regional Office Relocation',
        recommendedMinutes: 4,
        documents: [
            {
                heading: 'MEMORANDUM — TO: All Regional Staff | FROM: Operations Directorate',
                paragraphs: [
                    'We are pleased to announce that our regional headquarters will relocate to the Harborview Commerce Tower on June 15. The new facility offers expanded conference suites, upgraded fiber-optic connectivity, and direct access to the commuter rail line.',
                    'To ensure a smooth [1], department heads must submit their finalized equipment inventories no later than May 25. Packing crates and color-coded shipping labels will be distributed to each floor the following morning. [2]',
                    'Employees who currently rely on company parking permits should note that the Harborview garage operates under a digital transponder system. Applications for new transponders are [3] on the staff intranet portal starting today.',
                    'Should you require special workstation accommodations, please notify Human Resources [4] the end of next week so arrangements can be completed prior to moving day.'
                ]
            }
        ],
        questions: [
            {
                id: 'tp6_1',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [1]:',
                options: ['transit', 'transition', 'transitional', 'transitionally'],
                correctIndex: 1,
                paraphrase: 'a smooth [transition] = một quá trình chuyển giao suôn sẻ',
                explanation: 'Sau mạo từ "a" và tính từ "smooth" cần một danh từ chỉ quá trình chuyển đổi văn phòng → "transition" (không dùng "transit" nghĩa là quá cảnh vận tải).'
            },
            {
                id: 'tp6_2',
                type: 'mcq',
                prompt: 'Chọn câu chèn phù hợp nhất cho chỗ trống [2]:',
                options: [
                    'However, the building cafeteria will remain closed for renovations until August.',
                    'All personal items should be labeled clearly before movers arrive on Friday evening.',
                    'Last year, the company recorded its highest quarterly revenue in Southeast Asia.',
                    'Several candidates have already been shortlisted for the marketing position.'
                ],
                correctIndex: 1,
                paraphrase: 'Packing crates & labels → personal items should be labeled clearly',
                explanation: 'Câu trước nhắc đến việc phát thùng đóng gói và nhãn dán ("Packing crates and color-coded shipping labels"), nên câu tiếp theo hướng dẫn dán nhãn đồ cá nhân trước khi đội vận chuyển đến là mạch lạc nhất.'
            },
            {
                id: 'tp6_3',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [3]:',
                options: ['available', 'availability', 'availably', 'avail'],
                correctIndex: 0,
                paraphrase: 'are available on the portal = đã có sẵn trên cổng thông tin',
                explanation: 'Sau động từ "are" cần tính từ bổ nghĩa cho chủ ngữ "Applications" → available.'
            },
            {
                id: 'tp6_4',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [4]:',
                options: ['while', 'until', 'by', 'among'],
                correctIndex: 2,
                paraphrase: 'notify HR by the end of next week = báo trước/muộn nhất vào cuối tuần sau',
                explanation: 'Với hành động ngắn diễn ra một lần ("notify") trước hạn chót, dùng giới từ "by" (muộn nhất là).'
            }
        ]
    },
    {
        id: 'toeic_p7_double_conference',
        type: 'toeic_p7',
        badge: 'TOEIC Part 7 • Double Passage',
        level: 'TOEIC 750–850',
        title: 'Annual Tech Summit Registration & Schedule Update',
        recommendedMinutes: 6,
        documents: [
            {
                heading: 'Document 1: E-mail — Pacific Innovation Summit Confirmation',
                paragraphs: [
                    'Dear Ms. Alvarez, Thank you for registering for the Pacific Innovation Summit taking place at the Bayside Convention Center from October 12 to October 14. Your Early-Bird Full Pass ($320) grants admission to all keynote speeches, panel discussions, and the networking banquet on Friday evening.',
                    'Please note that optional hands-on workshops require separate reservation because seating is capped at 40 participants per room. Workshop sign-ups close on October 5. Badges can be collected at the West Lobby desk starting at 8:00 A.M. on October 12.'
                ]
            },
            {
                heading: 'Document 2: Notice — Important Venue & Workshop Update (Posted Oct 6)',
                paragraphs: [
                    'Due to unexpectedly strong attendance, the Cloud Security Workshop originally scheduled for Room 204 on October 13 has been moved to the Grand Ballroom to accommodate 120 attendees. All other workshops will proceed in their assigned rooms on the second floor.',
                    'Additionally, badge pickup on October 12 has been moved from the West Lobby to the Main Atrium because of temporary escalator maintenance. Complimentary shuttle buses will depart from Central Station every 15 minutes beginning at 7:30 A.M.'
                ]
            }
        ],
        questions: [
            {
                id: 'tp7_1',
                type: 'mcq',
                prompt: 'What is included in Ms. Alvarez’s Early-Bird Full Pass?',
                options: [
                    'Guaranteed seating in all hands-on workshops',
                    'Hotel accommodation near Central Station',
                    'Access to keynote speeches and Friday’s banquet',
                    'Private airport limousine service'
                ],
                correctIndex: 2,
                paraphrase: 'Access to keynote speeches and Friday’s banquet ↔ grants admission to all keynote speeches... and the networking banquet on Friday evening',
                explanation: 'Document 1 nêu rõ vé Full Pass bao gồm keynote speeches, panel discussions và networking banquet tối thứ Sáu; còn hands-on workshops phải đăng ký riêng.'
            },
            {
                id: 'tp7_2',
                type: 'mcq',
                prompt: 'Why was the Cloud Security Workshop relocated?',
                options: [
                    'An escalator near Room 204 broke down',
                    'More people registered for it than initially expected',
                    'The keynote speaker requested a larger projector',
                    'The West Lobby was booked for a banquet'
                ],
                correctIndex: 1,
                paraphrase: 'More people registered than expected ↔ Due to unexpectedly strong attendance... accommodate 120 attendees',
                explanation: 'Document 2 giải thích rõ nguyên nhân chuyển sang Grand Ballroom là "Due to unexpectedly strong attendance" (lượng người tham dự vượt dự kiến).'
            },
            {
                id: 'tp7_3',
                type: 'mcq',
                prompt: 'Where should Ms. Alvarez pick up her conference badge on October 12?',
                options: [
                    'In Room 204',
                    'At the West Lobby desk',
                    'In the Main Atrium',
                    'At Central Station'
                ],
                correctIndex: 2,
                paraphrase: 'Cross-document inference: West Lobby (Doc 1) → moved to Main Atrium (Doc 2)',
                explanation: 'Bẫy Double Passage kinh điển: Document 1 ghi West Lobby nhưng Document 2 đăng ngày 6/10 cập nhật đã dời sang Main Atrium do bảo trì thang cuốn.'
            },
            {
                id: 'tp7_4',
                type: 'mcq',
                prompt: 'What is implied about the deadline for workshop sign-ups?',
                options: [
                    'It had already passed when the venue update notice was posted.',
                    'It was extended until October 12.',
                    'Only speakers were allowed to register after October 5.',
                    'Workshops are free only for shuttle bus riders.'
                ],
                correctIndex: 0,
                paraphrase: 'Workshop sign-ups close Oct 5 (Doc 1) vs Notice posted Oct 6 (Doc 2)',
                explanation: 'Hạn đăng ký workshop đóng ngày 5/10, trong khi thông báo đổi phòng đăng ngày 6/10 → hạn đăng ký đã qua vào thời điểm đăng thông báo.'
            }
        ]
    },
    {
        id: 'ielts_sponge_cities',
        type: 'ielts_reading',
        badge: 'IELTS Reading • True / False / Not Given',
        level: 'IELTS 6.5–7.5',
        title: 'Sponge Cities: Rethinking Urban Flood Management',
        recommendedMinutes: 7,
        documents: [
            {
                heading: 'Academic Passage — Urban Engineering & Climate Adaptation',
                paragraphs: [
                    'For more than a century, conventional urban drainage relied on "grey infrastructure"—concrete pipes, subterranean tunnels, and impermeable asphalt designed to channel rainwater out of cities as rapidly as possible. While effective during moderate downpours, this approach increasingly fails under intense cloudbursts triggered by climate change, overwhelming drainage networks and contaminating nearby rivers with untreated runoff.',
                    'Pioneered by Chinese landscape architect Kongjian Yu in the early 2000s, the "sponge city" model reverses this philosophy. Rather than fighting water with rigid concrete barriers, sponge cities absorb, filter, and store rainfall where it falls. Key features include permeable pavements, sunken bioswales, restored wetlands, and green rooftops that slow surface water while replenishing underground aquifers.',
                    'Empirical evaluations from pilot districts in Wuhan and Shenzhen show promising results: neighborhoods retrofitted with permeable parks experienced up to 70 percent less localized flooding during peak monsoon storms compared with adjacent concrete-heavy zones. Moreover, stored rainwater can later be purified for street cleaning and park irrigation during dry spells, cutting municipal water expenses.',
                    'Nevertheless, urban planners caution that sponge infrastructure is not a universal panacea. Retrofitting densely populated historic districts is expensive and politically complex, and during extreme once-in-a-century typhoons, green spaces still need to operate alongside upgraded underground drainage conduits to protect critical transport hubs.'
                ]
            }
        ],
        questions: [
            {
                id: 'ir_1',
                type: 'tfng',
                prompt: 'Traditional grey infrastructure was designed to store rainwater inside urban neighborhoods for later reuse.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                paraphrase: 'store rainwater inside neighborhoods (Question) ≠ channel rainwater OUT of cities as rapidly as possible (Paragraph 1)',
                explanation: 'Đáp án là FALSE vì đoạn 1 nói rõ hạ tầng xám được thiết kế để đẩy nước mưa ra khỏi thành phố càng nhanh càng tốt, trái ngược hoàn toàn với việc lưu trữ lại.'
            },
            {
                id: 'ir_2',
                type: 'tfng',
                prompt: 'Pilot sponge-city districts in Wuhan reduced localized flooding more effectively than neighboring concrete-dominated areas.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0,
                paraphrase: 'reduced localized flooding more effectively ↔ experienced up to 70 percent less localized flooding compared with adjacent concrete-heavy zones',
                explanation: 'Đáp án là TRUE. Đoạn 3 dẫn chứng số liệu thực nghiệm tại Wuhan và Shenzhen giảm tới 70% ngập cục bộ so với các khu vực phủ nhiều bê tông liền kề.'
            },
            {
                id: 'ir_3',
                type: 'tfng',
                prompt: 'European cities have allocated more public funding to sponge-city projects than Asian cities since 2020.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2,
                paraphrase: 'No comparison between European and Asian funding appears anywhere in the passage.',
                explanation: 'Đáp án là NOT GIVEN. Bài đọc chỉ đề cập đến Wuhan và Shenzhen (Trung Quốc), hoàn toàn không so sánh ngân sách giữa châu Âu và châu Á.'
            },
            {
                id: 'ir_4',
                type: 'mcq',
                prompt: 'What conclusion do urban planners draw in the final paragraph?',
                options: [
                    'Historic districts should be demolished to build wetlands.',
                    'Green sponge features completely eliminate the need for underground pipes.',
                    'Sponge cities work best when combined with modernized drainage during extreme storms.',
                    'Park irrigation is more costly than grey infrastructure.'
                ],
                correctIndex: 2,
                paraphrase: 'combined with modernized drainage ↔ green spaces still need to operate alongside upgraded underground drainage conduits',
                explanation: 'Đoạn cuối khẳng định mô hình thành phố bọt biển không phải thuốc chữa bách bệnh ("not a universal panacea") mà cần kết hợp cùng hệ thống thoát nước ngầm nâng cấp khi gặp bão cực đoan.'
            }
        ]
    },
    {
        id: 'ielts_bilingual_brain',
        type: 'ielts_reading',
        badge: 'IELTS Reading • Cognitive Science',
        level: 'IELTS 7.0–8.5',
        title: 'How Bilingualism Shapes Executive Control in the Brain',
        recommendedMinutes: 7,
        documents: [
            {
                heading: 'Academic Passage — Neurolinguistics',
                paragraphs: [
                    'Throughout much of the twentieth century, educators frequently worried that exposing young children to two languages simultaneously would cause linguistic confusion and delay academic progress. That assumption has been decisively overturned by modern neuroimaging studies showing that bilingual infants reach foundational speech milestones on virtually the same timeline as monolingual peers.',
                    'What distinguishes the bilingual brain is constant parallel activation: even when a bilingual speaker is conversing exclusively in one language, lexical representations from the second language remain subtly active. To prevent unintended intrusion, the prefrontal cortex continuously exercises inhibitory control, selecting the target vocabulary while suppressing competing alternatives.',
                    'Longitudinal clinical studies led by Ellen Bialystok indicate that this lifelong mental workout builds cognitive reserve. Although bilingualism does not prevent physical age-related brain pathology, bilingual patients diagnosed with dementia tend to exhibit clinical symptoms four to five years later, on average, than monolingual patients with comparable levels of neural damage.',
                    'Researchers also emphasize that benefits are not restricted to people raised bilingual from birth. Adults who acquire a second language intensively through daily practice and spaced retrieval also strengthen neural connectivity in fronto-parietal networks, proving that neuroplasticity persists well into adulthood.'
                ]
            }
        ],
        questions: [
            {
                id: 'ir2_1',
                type: 'tfng',
                prompt: 'Modern brain imaging confirms that raising children with two languages significantly slows their early speech development.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                paraphrase: 'significantly slows early speech (Question) ≠ reach foundational speech milestones on virtually the same timeline (Paragraph 1)',
                explanation: 'FALSE — Đoạn 1 nêu rõ giả định cũ đã bị bác bỏ hoàn toàn ("decisively overturned"); trẻ song ngữ đạt các mốc phát triển ngôn ngữ tương đương trẻ đơn ngữ.'
            },
            {
                id: 'ir2_2',
                type: 'tfng',
                prompt: 'When a bilingual person speaks one language, their other language is completely switched off in the brain.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                paraphrase: 'completely switched off ≠ constant parallel activation... second language remain subtly active',
                explanation: 'FALSE — Đoạn 2 giải thích hiện tượng "parallel activation": ngôn ngữ thứ hai vẫn luôn hoạt động ngầm nên vỏ não trước trán phải liên tục điều phối.'
            },
            {
                id: 'ir2_3',
                type: 'tfng',
                prompt: 'Learning three languages produces twice as much cognitive reserve as learning two languages.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2,
                paraphrase: 'Trilingual vs bilingual comparison is never mentioned.',
                explanation: 'NOT GIVEN — Bài đọc chỉ so sánh người song ngữ (bilingual) với người đơn ngữ (monolingual), không hề nhắc đến người biết 3 ngôn ngữ.'
            },
            {
                id: 'ir2_4',
                type: 'mcq',
                prompt: 'According to the passage, what is true about bilingualism and dementia?',
                options: [
                    'It completely stops physical brain tissue from aging.',
                    'It can delay the visible onset of symptoms by several years.',
                    'It only helps individuals who learned a second language before age five.',
                    'It works better than all pharmaceutical treatments.'
                ],
                correctIndex: 1,
                paraphrase: 'delay the visible onset of symptoms ↔ exhibit clinical symptoms four to five years later',
                explanation: 'Đoạn 3 nêu rõ song ngữ không ngăn được tổn thương vật lý ("does not prevent physical pathology") nhưng giúp trì hoãn triệu chứng lâm sàng trung bình 4–5 năm.'
            }
        ]
    },
    {
        id: 'toeic_p6_warranty_upgrade',
        type: 'toeic_p6',
        badge: 'TOEIC Part 6 • Customer Email',
        level: 'TOEIC 750',
        title: 'Customer Notice: Extended Cloud Warranty Program',
        recommendedMinutes: 4,
        documents: [
            {
                heading: 'E-MAIL — FROM: Customer Care, Lumina Appliances | SUBJECT: Upgraded Protection Plan',
                paragraphs: [
                    'Dear Valued Customer, Thank you for registering your Lumina Air Purifier Model X9. To reward our loyal patrons, we have automatically extended your standard parts warranty from twelve to twenty-four months at no extra [1].',
                    'Under this upgraded plan, certified technicians will inspect and repair any factory defect within five business days. [2] Simply log in to your account dashboard and upload a clear photo of your original purchase receipt.',
                    'Please keep in mind that routine filter replacements are not [3] under the warranty policy. Genuine HEPA replacement filters may be ordered directly through our online store with complimentary shipping on orders over $60.',
                    'We remain committed to [4] reliable, energy-efficient home appliances for years to come.'
                ]
            }
        ],
        questions: [
            {
                id: 'tp6b_1',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [1]:',
                options: ['charge', 'charging', 'charged', 'chargeable'],
                correctIndex: 0,
                paraphrase: 'at no extra charge = hoàn toàn miễn phí',
                explanation: 'Cụm cố định siêu phổ biến trong TOEIC: "at no extra charge" (không tính thêm phí).'
            },
            {
                id: 'tp6b_2',
                type: 'mcq',
                prompt: 'Chọn câu chèn phù hợp nhất cho chỗ trống [2]:',
                options: [
                    'Submitting a service request online takes less than three minutes.',
                    'Our headquarters recently relocated to a larger warehouse in Seattle.',
                    'Several seasonal discounts were discontinued last December.',
                    'Applicants must possess five years of software engineering experience.'
                ],
                correctIndex: 0,
                paraphrase: 'Submitting a service request online → Simply log in to your account dashboard and upload...',
                explanation: 'Câu ngay sau hướng dẫn đăng nhập bảng điều khiển để tải hóa đơn lên, khớp mạch với câu giới thiệu nộp yêu cầu sửa chữa online mất chưa tới 3 phút.'
            },
            {
                id: 'tp6b_3',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [3]:',
                options: ['cover', 'covering', 'covered', 'coverage'],
                correctIndex: 2,
                paraphrase: 'not covered under the warranty = không nằm trong phạm vi bảo hành',
                explanation: 'Thể bị động sau "are not" → quá khứ phân từ "covered" (được chi trả/bảo hành).'
            },
            {
                id: 'tp6b_4',
                type: 'mcq',
                prompt: 'Chọn đáp án phù hợp cho chỗ trống [4]:',
                options: ['deliver', 'delivering', 'delivered', 'delivery'],
                correctIndex: 1,
                paraphrase: 'be committed to + V-ing = cam kết thực hiện điều gì',
                explanation: 'Bẫy TOEIC kinh điển: trong "be committed to", từ "to" là giới từ nên đi với V-ing (delivering).'
            }
        ]
    },
    {
        id: 'ielts_sleep_consolidation',
        type: 'ielts_reading',
        badge: 'IELTS Reading • Neuroscience',
        level: 'IELTS 7.0–8.5',
        title: 'Why Sleep Is Essential for Long-Term Memory Consolidation',
        recommendedMinutes: 7,
        documents: [
            {
                heading: 'Academic Passage — Sleep & Spaced Learning',
                paragraphs: [
                    'For decades, students facing high-stakes examinations treated sleep as an expendable luxury, pulling all-night study marathons in hopes of cramming more facts before dawn. Neuroscientists now know this strategy is profoundly counterproductive: memory formation does not end when a textbook closes.',
                    'During deep slow-wave sleep, the brain replays electrical firing patterns recorded during waking hours. Newly acquired vocabulary and factual associations temporarily stored in the hippocampus are gradually transferred to the neocortex, where they become stabilized and integrated with prior knowledge.',
                    'In controlled laboratory trials at Harvard Medical School, participants who learned new word pairs in the evening and slept for eight hours recalled nearly 25 percent more items the following day than peers who studied in the morning and remained awake for an identical interval. Equally striking, REM sleep appears crucial for creative problem-solving, enabling learners to detect hidden grammatical regularities.',
                    'Sleep deprivation also impairs memory encoding before study even begins. MRI scans demonstrate that a single sleepless night reduces hippocampal activation by roughly 40 percent, effectively closing the brain’s inbox for absorbing fresh material.'
                ]
            }
        ],
        questions: [
            {
                id: 'ir3_1',
                type: 'tfng',
                prompt: 'Neuroscientists confirm that studying all night without sleep helps students retain more facts for exams.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                paraphrase: 'helps students retain more ≠ profoundly counterproductive',
                explanation: 'FALSE — Đoạn 1 khẳng định chiến lược thức trắng đêm nhồi nhét là "profoundly counterproductive" (phản tác dụng sâu sắc).'
            },
            {
                id: 'ir3_2',
                type: 'tfng',
                prompt: 'During deep slow-wave sleep, newly learned information moves from short-term hippocampal storage to more durable cortical networks.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0,
                paraphrase: 'moves from short-term hippocampal storage to durable cortical networks ↔ temporarily stored in the hippocampus are gradually transferred to the neocortex, where they become stabilized',
                explanation: 'TRUE — Đoạn 2 mô tả chính xác quá trình chuyển thông tin từ vùng hải mã (hippocampus) sang tân vỏ não (neocortex) trong giấc ngủ sâu.'
            },
            {
                id: 'ir3_3',
                type: 'tfng',
                prompt: 'Afternoon naps lasting twenty minutes produce greater memory gains than eight hours of overnight sleep.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2,
                paraphrase: '20-minute naps are never mentioned in the passage.',
                explanation: 'NOT GIVEN — Bài đọc không hề nhắc đến hay so sánh giấc ngủ trưa 20 phút.'
            },
            {
                id: 'ir3_4',
                type: 'mcq',
                prompt: 'What effect does a single night without sleep have according to the final paragraph?',
                options: [
                    'It permanently damages the neocortex.',
                    'It sharply lowers the hippocampus’s capacity to take in new information.',
                    'It doubles REM sleep duration during the afternoon.',
                    'It improves grammatical pattern detection.'
                ],
                correctIndex: 1,
                paraphrase: 'sharply lowers capacity to take in new information ↔ reduces hippocampal activation by roughly 40 percent, effectively closing the brain’s inbox',
                explanation: 'Đoạn cuối nêu rõ một đêm mất ngủ làm giảm khoảng 40% hoạt động vùng hải mã, gần như đóng cửa khả năng tiếp thu kiến thức mới.'
            }
        ]
    }
];

export const ENGLISH_READING_PASSAGES = [
    ...BASE_ENGLISH_READING_PASSAGES,
    ...EXTRA_ENGLISH_READING_PASSAGES,
    ...EXTRA2_ENGLISH_READING_PASSAGES
];
