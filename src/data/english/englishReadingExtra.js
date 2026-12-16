/**
 * 4 Additional Authentic Reading Passages (TOEIC Part 6, TOEIC Part 7 Single & Double, IELTS Academic)
 * Combined with englishReadingData.js -> 10 full passages (40 exam questions).
 */

export const EXTRA_ENGLISH_READING_PASSAGES = [
    {
        id: 'toeic_p6_conference_feedback',
        type: 'toeic_p6',
        badge: 'TOEIC Part 6 • Post-Event Email',
        level: 'TOEIC 700',
        title: 'Thank-You Note & Feedback Survey for Summit Delegates',
        recommendedMinutes: 4,
        documents: [
            {
                heading: 'E-MAIL — FROM: Global FinTech Forum | SUBJECT: Thank You for Attending!',
                paragraphs: [
                    'Dear Delegate, Thank you for participating in the Global FinTech Forum in Singapore last week. With more than 1,400 executives in attendance, this year’s summit was our most [1] gathering to date.',
                    'Video recordings and slide decks from all keynote panels are now posted on the attendee portal. [2] Simply use the registration code printed on your badge to unlock full download access.',
                    'To help us improve next year’s program, please take five minutes to complete our brief online evaluation survey [3] May 18. Every respondent will automatically receive a 15% early-bird voucher for next year’s summit.',
                    'We look forward to [4] you again in Tokyo next spring.'
                ]
            }
        ],
        questions: [
            {
                id: 'tp6c_1', type: 'mcq', prompt: 'Chọn đáp án phù hợp cho chỗ trống [1]:',
                options: ['succeed', 'success', 'successful', 'successfully'],
                correctIndex: 2,
                paraphrase: 'our most successful gathering = sự kiện thành công nhất của chúng tôi',
                explanation: 'Cấu trúc so sánh nhất bổ nghĩa cho danh từ "gathering" → tính từ "successful".'
            },
            {
                id: 'tp6c_2', type: 'mcq', prompt: 'Chọn câu chèn phù hợp nhất cho chỗ trống [2]:',
                options: [
                    'These materials will remain downloadable for the next sixty days.',
                    'Airport taxis were briefly delayed due to heavy afternoon rain.',
                    'Our accounting department is currently hiring two junior analysts.',
                    'Dinner vouchers can only be redeemed before 7:00 P.M.'
                ],
                correctIndex: 0,
                paraphrase: 'Video recordings and slide decks → These materials will remain downloadable...',
                explanation: 'Câu trước nói tài liệu đã đăng lên cổng thông tin, câu tiếp theo hướng dẫn dùng mã để tải → "These materials will remain downloadable..." nối mạch hoàn hảo.'
            },
            {
                id: 'tp6c_3', type: 'mcq', prompt: 'Chọn đáp án phù hợp cho chỗ trống [3]:',
                options: ['by', 'during', 'among', 'since'],
                correctIndex: 0,
                paraphrase: 'complete our survey by May 18 = hoàn thành muộn nhất vào 18/5',
                explanation: 'Hạn chót cho một hành động hoàn thành ("complete") → giới từ "by".'
            },
            {
                id: 'tp6c_4', type: 'mcq', prompt: 'Chọn đáp án phù hợp cho chỗ trống [4]:',
                options: ['welcome', 'welcoming', 'welcomed', 'welcomes'],
                correctIndex: 1,
                paraphrase: 'look forward to + V-ing = mong chờ làm gì',
                explanation: 'Cấu trúc tủ TOEIC: "look forward to + V-ing" → welcoming.'
            }
        ]
    },
    {
        id: 'toeic_p7_job_posting',
        type: 'toeic_p7',
        badge: 'TOEIC Part 7 • Job Advertisement',
        level: 'TOEIC 650–750',
        title: 'Hiring Notice: Senior Supply Chain Analyst (GreenLeaf Foods)',
        recommendedMinutes: 5,
        documents: [
            {
                heading: 'CAREER OPPORTUNITY — GreenLeaf Organic Foods (Melbourne Office)',
                paragraphs: [
                    'GreenLeaf Organic Foods is seeking a detail-oriented Senior Supply Chain Analyst to oversee cold-storage logistics across Australia and New Zealand. The ideal candidate holds a bachelor’s degree in logistics, economics, or a related discipline and brings at least four years of inventory forecasting experience in the food or pharmaceutical sector.',
                    'Key responsibilities include negotiating freight contracts with regional carriers, auditing warehouse compliance, and implementing automated demand-planning software. Fluency in SQL and Excel modeling is required; familiarity with SAP ERP is strongly preferred.',
                    'We offer a competitive salary commensurate with experience, hybrid remote flexibility (two days from home per week), and an annual professional development allowance of AUD $2,500. Interested applicants should upload a résumé and cover letter via careers.greenleaffoods.au no later than August 20. Phone inquiries will not be accepted.'
                ]
            }
        ],
        questions: [
            {
                id: 'tp7b_1', type: 'mcq', prompt: 'What is a mandatory qualification for this position?',
                options: [
                    'A master’s degree in food chemistry',
                    'Proficiency in SQL and Excel modeling',
                    'Five years of experience using SAP ERP',
                    'Willingness to relocate to New Zealand permanently'
                ],
                correctIndex: 1,
                paraphrase: 'mandatory qualification ↔ Fluency in SQL and Excel modeling is required',
                explanation: 'Đoạn 2 nêu rõ: SQL và Excel là "required" (bắt buộc), còn SAP ERP chỉ là "strongly preferred" (ưu tiên).'
            },
            {
                id: 'tp7b_2', type: 'mcq', prompt: 'Which workplace benefit is mentioned in the advertisement?',
                options: [
                    'Free daily catered lunches',
                    'Company-provided electric car',
                    'Working from home two days a week',
                    'Six weeks of paid overseas vacation'
                ],
                correctIndex: 2,
                paraphrase: 'Working from home two days a week ↔ hybrid remote flexibility (two days from home per week)',
                explanation: 'Đoạn 3 liệt kê rõ quyền lợi làm việc kết hợp 2 ngày/tuần tại nhà.'
            },
            {
                id: 'tp7b_3', type: 'mcq', prompt: 'How should candidates apply for the role?',
                options: [
                    'By calling the Melbourne HR office directly',
                    'By visiting the cold-storage warehouse in person',
                    'By submitting documents on the company’s career portal',
                    'By mailing printed references after August 20'
                ],
                correctIndex: 2,
                paraphrase: 'company’s career portal ↔ upload a résumé and cover letter via careers.greenleaffoods.au',
                explanation: 'Ứng viên phải nộp CV và thư xin việc qua cổng web careers.greenleaffoods.au trước 20/8; không nhận gọi điện.'
            },
            {
                id: 'tp7b_4', type: 'mcq', prompt: 'The word "commensurate" in paragraph 3 is closest in meaning to:',
                options: ['proportional', 'temporary', 'insufficient', 'mandatory'],
                correctIndex: 0,
                paraphrase: 'commensurate with experience = tương xứng / tỷ lệ thuận với kinh nghiệm',
                explanation: '"salary commensurate with experience" là cụm TOEIC kinh điển nghĩa là mức lương tương xứng (proportional) với kinh nghiệm.'
            }
        ]
    },
    {
        id: 'toeic_p7_invoice_email',
        type: 'toeic_p7',
        badge: 'TOEIC Part 7 • Double Passage',
        level: 'TOEIC 800+',
        title: 'Equipment Invoice & Billing Discrepancy E-mail',
        recommendedMinutes: 6,
        documents: [
            {
                heading: 'Document 1: Invoice #INV-5590 — Apex Office Solutions (Date: April 3)',
                paragraphs: [
                    'Bill To: Riverfront Design Studio. Items Purchased: (1) 6× ErgoPro Desk Chairs @ $240 each = $1,440; (2) 2× Dual-Monitor Arms @ $110 each = $220; (3) Express White-Glove Assembly Fee = $95. Subtotal: $1,755. Corporate Loyalty Discount (10%): -$175.50. Total Due: $1,579.50. Payment due within 15 days of invoice date.'
                ]
            },
            {
                heading: 'Document 2: E-mail — FROM: Hannah Cho, Riverfront Design Studio (Date: April 5)',
                paragraphs: [
                    'Dear Apex Billing Team, We received our furniture delivery yesterday along with Invoice #INV-5590. Overall, our designers love the ErgoPro chairs. However, we noticed two billing issues: first, we only ordered and received five chairs rather than six; second, our technicians assembled all items ourselves, so the $95 White-Glove Assembly Fee was included in error.',
                    'Could you please issue a corrected invoice so our finance department can process payment well ahead of the April 18 deadline?'
                ]
            }
        ],
        questions: [
            {
                id: 'tp7c_1', type: 'mcq', prompt: 'Why did Ms. Cho write to Apex Office Solutions?',
                options: [
                    'To complain that two chairs were damaged during shipping',
                    'To request a revised invoice correcting overcharges',
                    'To ask for an extension past the April 18 payment deadline',
                    'To order an additional dual-monitor arm'
                ],
                correctIndex: 1,
                paraphrase: 'correcting overcharges ↔ two billing issues... issue a corrected invoice',
                explanation: 'Document 2 nêu rõ cô Cho báo 2 lỗi tính thừa tiền (ghi 6 ghế thay vì 5 ghế, và tính nhầm phí lắp đặt $95) để xin xuất lại hóa đơn đúng.'
            },
            {
                id: 'tp7c_2', type: 'mcq', prompt: 'How many ErgoPro Desk Chairs were actually delivered to Riverfront Design Studio?',
                options: ['Two', 'Five', 'Six', 'Fifteen'],
                correctIndex: 1,
                paraphrase: 'we only ordered and received five chairs rather than six',
                explanation: 'Document 1 ghi nhầm 6 ghế, nhưng Document 2 xác nhận thực tế chỉ đặt và nhận 5 ghế.'
            },
            {
                id: 'tp7c_3', type: 'mcq', prompt: 'Why should the $95 fee be removed from the invoice?',
                options: [
                    'Riverfront’s own staff assembled the furniture.',
                    'The furniture arrived two days late.',
                    'Orders above $1,000 qualify for free assembly.',
                    'The monitor arms were out of stock.'
                ],
                correctIndex: 0,
                paraphrase: 'own staff assembled ↔ our technicians assembled all items ourselves',
                explanation: 'Đội kỹ thuật nội bộ của Riverfront đã tự lắp đặt toàn bộ nên không dùng dịch vụ White-Glove Assembly.'
            },
            {
                id: 'tp7c_4', type: 'mcq', prompt: 'Before applying the 10% loyalty discount, how much was Riverfront overcharged in subtotal?',
                options: ['$95', '$110', '$240', '$335'],
                correctIndex: 3,
                paraphrase: 'Cross-document calculation: 1 extra chair ($240) + erroneous assembly fee ($95) = $335',
                explanation: 'Tính toán chéo chuẩn TOEIC 850+: 1 ghế bị tính thừa ($240) + phí lắp đặt tính nhầm ($95) = $335.'
            }
        ]
    },
    {
        id: 'ielts_vertical_oceans',
        type: 'ielts_reading',
        badge: 'IELTS Reading • Marine Ecology',
        level: 'IELTS 7.5–8.5',
        title: 'Kelp Forests: Underwater Carbon Sinks Under Threat',
        recommendedMinutes: 7,
        documents: [
            {
                heading: 'Academic Passage — Oceanography & Climate',
                paragraphs: [
                    'Stretching along roughly a quarter of the world’s temperate coastlines, giant kelp forests rank among the most productive ecosystems on Earth. Growing up to half a meter per day under optimal nutrient conditions, kelp fronds create dense three-dimensional canopies that shelter juvenile fish, sea otters, and commercially vital shellfish from ocean currents and predators.',
                    'In recent years, marine ecologists have focused closely on kelp’s role in carbon sequestration. As kelp blades shed naturally, a substantial fraction of detached biomass drifts into deep ocean trenches, locking organic carbon away from the atmosphere for centuries. Unlike terrestrial forests, kelp requires zero freshwater, arable land, or chemical fertilizer.',
                    'Yet warming ocean temperatures have triggered dramatic collapses from Northern California to Tasmania. Warmer waters carry fewer dissolved nutrients and allow purple sea urchins—voracious kelp grazers—to proliferate unchecked whenever key predators such as sea stars or otters decline. Vast stretches of lush reef have rapidly transformed into desolate "urchin barrens."',
                    'Restoration teams are testing targeted interventions ranging from selective urchin harvesting to breeding heat-tolerant kelp strains in coastal hatcheries. Scientists stress, however, that local restoration cannot succeed in isolation unless global greenhouse gas emissions are curbed to stabilize sea-surface temperatures.'
                ]
            }
        ],
        questions: [
            {
                id: 'ir4_1', type: 'tfng',
                prompt: 'Giant kelp can grow by as much as 50 centimeters in a single day when nutrient conditions are favorable.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 0,
                paraphrase: '50 centimeters in a single day ↔ half a meter per day under optimal nutrient conditions',
                explanation: 'TRUE — Đoạn 1 ghi rõ "Growing up to half a meter per day under optimal nutrient conditions" (half a meter = 50 cm).'
            },
            {
                id: 'ir4_2', type: 'tfng',
                prompt: 'Cultivating kelp requires larger amounts of chemical fertilizer than planting coastal trees.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 1,
                paraphrase: 'requires larger amounts of fertilizer ≠ requires zero freshwater, arable land, or chemical fertilizer',
                explanation: 'FALSE — Đoạn 2 khẳng định tảo bẹ không cần nước ngọt, đất canh tác hay phân bón hóa học ("zero... chemical fertilizer").'
            },
            {
                id: 'ir4_3', type: 'tfng',
                prompt: 'Commercial shellfish fisheries in Tasmania have tripled their annual profits since urchin harvesting began.',
                options: ['TRUE', 'FALSE', 'NOT GIVEN'],
                correctIndex: 2,
                paraphrase: 'No fishery profit figures for Tasmania appear in the passage.',
                explanation: 'NOT GIVEN — Bài đọc nhắc đến Tasmania và việc thu hoạch cầu gai nhưng hoàn toàn không đề cập số liệu lợi nhuận nghề cá.'
            },
            {
                id: 'ir4_4', type: 'mcq',
                prompt: 'What caveat do scientists emphasize in the final paragraph?',
                options: [
                    'Heat-tolerant kelp strains cannot survive in hatcheries.',
                    'Local reef restoration alone is insufficient without reducing global emissions.',
                    'Sea otters should be removed from temperate coastlines.',
                    'Deep ocean trenches release carbon faster than terrestrial forests.'
                ],
                correctIndex: 1,
                paraphrase: 'insufficient without reducing global emissions ↔ cannot succeed in isolation unless global greenhouse gas emissions are curbed',
                explanation: 'Câu cuối nhấn mạnh nỗ lực phục hồi cục bộ không thể tự thành công nếu không cắt giảm phát thải khí nhà kính toàn cầu.'
            }
        ]
    }
];
