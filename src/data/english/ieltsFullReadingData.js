/**
 * Exam-Grade IELTS Full Academic Reading Test (3 Passages • 30 Questions • 45 Minutes)
 * Covers TRUE/FALSE/NOT GIVEN, YES/NO/NOT GIVEN, MCQ, Paraphrase/Lexis, and Inference.
 */

const PASSAGE_1 = `PASSAGE 1 — THE ENGINEERING BEHIND URBAN SPONGE CITIES

For more than a century, metropolitan water engineering relied on "grey infrastructure"—vast subterranean concrete pipes designed to channel rainwater away from streets as rapidly as possible. Yet as urban surfaces became sealed under impermeable asphalt and extreme cloudbursts grew more frequent, conventional storm drains increasingly overflowed, causing costly flash floods while simultaneously starving local aquifers of groundwater recharge.

In response, landscape architect Kongjian Yu championed the "sponge city" paradigm, first piloted across sixteen Chinese municipalities in 2015 and subsequently adapted from Copenhagen to Singapore. Rather than fighting water with rigid concrete barriers, a sponge city absorbs, filters, and stores rainfall where it falls through interconnected "green-blue" features: permeable ceramic pavements, sunken bioswales planted with native reeds, rooftop wetlands, and restored floodplain parks.

Hydrological monitoring in Wuhan and Shenzhen demonstrates that districts retrofitted with sponge features can retain up to 70 percent of annual storm runoff during moderate rainfall events. Crucially, the soil and root systems inside bioswales remove heavy metals and automotive oils before stored water is reused for street cleaning or park irrigation—cutting municipal water-treatment expenses by nearly a fifth.

Critics nonetheless caution that sponge infrastructure is no panacea. During once-in-a-century typhoons that dump over 200 millimeters of rain within three hours, saturated soil rapidly loses its absorptive capacity, meaning deep underground tunnels and pumping stations remain indispensable as a backup layer. Moreover, retrofitting historic city centers is financially complex because underground utility cables leave little room for deep retention basins. Urban planners therefore increasingly advocate hybrid "grey-green" systems that marry ecological wetlands with upgraded subterranean drainage.`;

const PASSAGE_2 = `PASSAGE 2 — CIRCADIAN LIGHTING AND WORKPLACE COGNITIVE PERFORMANCE

Long before electric bulbs illuminated modern offices, human physiology evolved under a predictable solar cycle: intense, short-wavelength blue-enriched light around midday followed by warm, dim amber light at dusk. In 2002, neuroscientists confirmed that specialized retinal cells known as intrinsically photosensitive retinal ganglion cells (ipRGCs) detect this blue-spectrum light independently of conscious vision and relay timing signals directly to the brain’s master clock, the suprachiasmatic nucleus.

When office workers spend nine hours daily beneath static fluorescent fixtures—which emit far less melanopic brightness than outdoor daylight—their circadian rhythms gradually drift out of alignment. A longitudinal study across four Nordic corporate headquarters found that employees seated more than six meters from exterior windows reported 28 percent higher afternoon fatigue and scored significantly lower on sustained-attention tests than colleagues beside natural daylight.

To close this biological gap, lighting engineers have developed "tunable circadian LED" systems that automatically shift color temperature and illuminance throughout the workday. Between 8:30 A.M. and 1:00 P.M., overhead panels emit crisp, cool-white light (around 5,500 Kelvin) to suppress daytime melatonin and sharpen alertness; after 3:00 P.M., the spectrum gradually warms toward 3,000 Kelvin so employees’ evening melatonin onset is not delayed once they return home.

Controlled hospital and office trials in the Netherlands and Canada recorded a 14 percent reduction in clerical errors and an average gain of 22 minutes of deeper nightly sleep among staff working under dynamic lighting. Even so, researchers emphasize that smart ceilings cannot fully compensate for nocturnal screen exposure: checking bright smartphones at midnight delivers enough blue light to reset the circadian clock regardless of how carefully an employer engineered the daytime workspace.`;

const PASSAGE_3 = `PASSAGE 3 — ALGORITHMIC CURATION, EPISTEMIC BUBBLES, AND COLLECTIVE MEMORY

Every era of media technology reshapes not only how societies distribute news, but also what communities remember together. In the mid-twentieth century, a handful of evening television broadcasts and broadsheet newspapers established a shared informational baseline: even citizens who disagreed fiercely over policy generally debated the same verified set of events. Today, recommendation algorithms trained to maximize watch time assemble individualized newsfeeds whose contents vary dramatically from one household to the next.

Media theorists distinguish sharply between two phenomena often conflated in popular debate: "epistemic bubbles" and "echo chambers." An epistemic bubble arises passively when algorithmic personalization omits dissenting perspectives simply because a user rarely clicks on them; exposing the individual to credible outside evidence can often puncture the bubble. An echo chamber, by contrast, is an active social structure that systematically discredits outside voices in advance, causing contradictory facts to reinforce rather than weaken group loyalty.

Empirical audits of major video and social platforms suggest a more nuanced picture than early alarmist commentary assumed. Rather than locking users into impenetrable ideological silos overnight, recommendation engines often nudge curious viewers incrementally toward increasingly sensationalized content—a pattern sociologists call "outrage drift"—because emotionally charged headlines sustain longer sessions than measured analysis.

The deeper cultural casualty, some historians argue, may be the erosion of collective memory itself. When archival visibility depends on fleeting engagement metrics rather than editorial curation, complex public milestones vanish from public consciousness within days while trivial viral controversies linger indefinitely. Preserving democratic discourse may therefore require designing public-interest recommendation layers that deliberately reward accuracy, contextual depth, and cross-community bridging over sheer click velocity.`;

export const IELTS_FULL_READING_TEST = {
    id: 'full_ielts_reading_30',
    examType: 'ielts',
    isFullLength: true,
    badge: 'IELTS Full Reading • 3 Passages',
    title: 'Đề Thi Thử IELTS Academic Reading Chuẩn (3 Bài Đọc • 30 Câu)',
    subtitle: '3 bài đọc học thuật đầy đủ độ khó tăng dần (Band 6.0 → 8.5): TFNG, YNNG, MCQ, Paraphrase & Suy luận. Ước lượng Band 4.0–9.0.',
    durationMinutes: 45,
    questions: [
        // === PASSAGE 1 (10 Qs) ===
        {
            id: 'ir_p1_01', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • TFNG (1/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'TRUE / FALSE / NOT GIVEN: Traditional concrete storm-drain systems help refill underground water reserves efficiently.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 1,
            explanation: 'FALSE — Đoạn 1 nêu rõ ống thoát nước cũ "simultaneously starving local aquifers of groundwater recharge" (làm cạn nguồn bổ sung nước ngầm).'
        },
        {
            id: 'ir_p1_02', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • TFNG (2/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'TRUE / FALSE / NOT GIVEN: The sponge city model was initially tested in sixteen Chinese cities in 2015.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0,
            explanation: 'TRUE — Đoạn 2: "first piloted across sixteen Chinese municipalities in 2015".'
        },
        {
            id: 'ir_p1_03', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • TFNG (3/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'TRUE / FALSE / NOT GIVEN: Singapore invested more public funding in sponge infrastructure than Copenhagen.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 2,
            explanation: 'NOT GIVEN — Bài chỉ nhắc Copenhagen và Singapore đều áp dụng mô hình này, không hề so sánh ngân sách đầu tư.'
        },
        {
            id: 'ir_p1_04', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • TFNG (4/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'TRUE / FALSE / NOT GIVEN: Natural vegetation inside bioswales helps purify storm runoff before reuse.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0,
            explanation: 'TRUE — Đoạn 3: "the soil and root systems inside bioswales remove heavy metals and automotive oils before stored water is reused".'
        },
        {
            id: 'ir_p1_05', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • MCQ (5/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'According to monitoring in Wuhan and Shenzhen, how much moderate storm runoff can retrofitted districts retain?',
            options: ['Up to 20 percent', 'Up to 50 percent', 'Up to 70 percent', 'Nearly 95 percent'], correctIndex: 2,
            explanation: 'Đoạn 3 nêu rõ: "can retain up to 70 percent of annual storm runoff during moderate rainfall events."'
        },
        {
            id: 'ir_p1_06', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • MCQ (6/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'What financial benefit is linked to reusing filtered stormwater for irrigation and street cleaning?',
            options: [
                'Municipal water-treatment costs drop by roughly 20%.',
                'Property taxes for downtown homeowners are eliminated.',
                'Construction firms receive 70% federal subsidies.',
                'Underground pumping stations become obsolete.'
            ], correctIndex: 0,
            explanation: '"cutting municipal water-treatment expenses by nearly a fifth" (a fifth = 1/5 = 20%).'
        },
        {
            id: 'ir_p1_07', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • MCQ (7/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'Why do critics argue that deep drainage tunnels are still necessary?',
            options: [
                'Native reeds die during dry winter months.',
                'Soil becomes saturated quickly during extreme typhoon downpours.',
                'Ceramic pavements are too slippery for commuter traffic.',
                'Rooftop wetlands increase building cooling costs.'
            ], correctIndex: 1,
            explanation: 'Đoạn 4: trong bão lớn (>200mm/3 giờ), "saturated soil rapidly loses its absorptive capacity", nên vẫn cần hầm thoát nước dự phòng.'
        },
        {
            id: 'ir_p1_08', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • MCQ (8/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'What makes retrofitting historic downtown cores particularly difficult?',
            options: [
                'Lack of public interest in green spaces',
                'Dense networks of buried utility cables restricting excavation',
                'Legal bans on planting non-native trees',
                'Shortages of ceramic pavement suppliers'
            ], correctIndex: 1,
            explanation: '"because underground utility cables leave little room for deep retention basins."'
        },
        {
            id: 'ir_p1_09', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • Vocabulary (9/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'In Paragraph 4, the word "panacea" is closest in meaning to:',
            options: ['a temporary experiment', 'a universal cure-all solution', 'an architectural blueprint', 'a regulatory penalty'], correctIndex: 1,
            explanation: '"no panacea" = không phải liều thuốc vạn năng / giải pháp giải quyết mọi vấn đề → universal cure-all solution.'
        },
        {
            id: 'ir_p1_10', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 1 • Summary (10/10)',
            passageTitle: 'Passage 1: The Engineering Behind Urban Sponge Cities', passage: PASSAGE_1,
            prompt: 'Which overall strategy do urban planners now endorse at the end of the passage?',
            options: [
                'Replacing all concrete pipes solely with rooftop parks',
                'Combining ecological sponge features with upgraded underground drainage',
                'Relocating coastal cities away from river floodplains',
                'Banning asphalt road construction nationwide'
            ], correctIndex: 1,
            explanation: 'Câu cuối: "hybrid grey-green systems that marry ecological wetlands with upgraded subterranean drainage."'
        },

        // === PASSAGE 2 (10 Qs) ===
        {
            id: 'ir_p2_01', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • TFNG (1/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'TRUE / FALSE / NOT GIVEN: The retinal cells known as ipRGCs rely on conscious sight to signal the brain’s master clock.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 1,
            explanation: 'FALSE — Đoạn 1 nêu rõ ipRGCs phát hiện ánh sáng xanh "independently of conscious vision" (độc lập với thị giác có ý thức).'
        },
        {
            id: 'ir_p2_02', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • TFNG (2/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'TRUE / FALSE / NOT GIVEN: Standard office fluorescent lights provide less melanopic brightness than natural outdoor daylight.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0,
            explanation: 'TRUE — Đoạn 2: "static fluorescent fixtures—which emit far less melanopic brightness than outdoor daylight".'
        },
        {
            id: 'ir_p2_03', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • TFNG (3/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'TRUE / FALSE / NOT GIVEN: Tunable LED installations are currently mandatory in all Dutch hospitals.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 2,
            explanation: 'NOT GIVEN — Đoạn 4 chỉ nhắc các thử nghiệm có đối chứng tại Hà Lan và Canada, không hề nói chúng bắt buộc theo luật.'
        },
        {
            id: 'ir_p2_04', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • TFNG (4/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'TRUE / FALSE / NOT GIVEN: Using bright smartphones late at night can undermine the benefits of circadian office lighting.',
            options: ['TRUE', 'FALSE', 'NOT GIVEN'], correctIndex: 0,
            explanation: 'TRUE — Câu cuối: "checking bright smartphones at midnight delivers enough blue light to reset the circadian clock regardless of how carefully an employer engineered the daytime workspace."'
        },
        {
            id: 'ir_p2_05', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • MCQ (5/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'In the Nordic headquarters study, what characterized employees seated over six meters from exterior windows?',
            options: [
                'They requested warmer office temperatures.',
                'They experienced 28% more afternoon tiredness and weaker sustained attention.',
                'They worked longer overtime hours each week.',
                'They slept 22 minutes longer than window-side peers.'
            ], correctIndex: 1,
            explanation: 'Đoạn 2: "reported 28 percent higher afternoon fatigue and scored significantly lower on sustained-attention tests".'
        },
        {
            id: 'ir_p2_06', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • MCQ (6/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'Why do tunable LED systems emit cool-white light (5,500 Kelvin) between 8:30 A.M. and 1:00 P.M.?',
            options: [
                'To cut electricity bills during peak morning hours',
                'To suppress daytime melatonin and boost mental alertness',
                'To mimic sunset hues inside windowless rooms',
                'To stimulate rapid melatonin production before lunch'
            ], correctIndex: 1,
            explanation: 'Đoạn 3: "emit crisp, cool-white light (around 5,500 Kelvin) to suppress daytime melatonin and sharpen alertness".'
        },
        {
            id: 'ir_p2_07', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • MCQ (7/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'What adjustment occurs in dynamic lighting systems after 3:00 P.M.?',
            options: [
                'Overhead panels switch off completely.',
                'The light shifts warmer toward 3,000 Kelvin to protect evening sleep onset.',
                'Blue-spectrum intensity doubles to combat afternoon fatigue.',
                'Color temperature locks permanently at 5,500 Kelvin.'
            ], correctIndex: 1,
            explanation: '"after 3:00 P.M., the spectrum gradually warms toward 3,000 Kelvin so employees’ evening melatonin onset is not delayed".'
        },
        {
            id: 'ir_p2_08', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • MCQ (8/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'Which dual outcomes were observed in the Dutch and Canadian trials?',
            options: [
                '14% fewer clerical mistakes and 22 extra minutes of deep nightly sleep',
                '28% lower energy bills and 14% faster typing speed',
                '22% lower absenteeism and zero afternoon fatigue',
                '50% reduction in midnight smartphone usage'
            ], correctIndex: 0,
            explanation: 'Đoạn 4 ghi rõ: "14 percent reduction in clerical errors and an average gain of 22 minutes of deeper nightly sleep".'
        },
        {
            id: 'ir_p2_09', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • Paraphrase (9/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'In Paragraph 2, "drift out of alignment" refers to:',
            options: [
                'ceiling panels physically loosening over time',
                'internal biological clocks losing synchronization with natural day-night cycles',
                'employees moving desks farther from colleagues',
                'office windows leaking cold Nordic air'
            ], correctIndex: 1,
            explanation: 'Ngữ cảnh nói về "circadian rhythms gradually drift out of alignment" → nhịp sinh học bị lệch pha so với chu kỳ ngày-đêm.'
        },
        {
            id: 'ir_p2_10', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 2 • Inference (10/10)',
            passageTitle: 'Passage 2: Circadian Lighting and Workplace Cognitive Performance', passage: PASSAGE_2,
            prompt: 'What practical conclusion can be inferred from the final paragraph?',
            options: [
                'Employers should stop investing in dynamic workplace lighting.',
                'Healthy circadian alignment requires both smart daytime lighting and personal nighttime screen habits.',
                'Hospital workers are unaffected by midnight smartphone exposure.',
                'Warm 3,000 Kelvin light eliminates the need for nightly sleep.'
            ], correctIndex: 1,
            explanation: 'Đoạn cuối cho thấy chiếu sáng ban ngày có ích rõ rệt nhưng không thể bù đắp nếu cá nhân vẫn nhìn màn hình sáng lúc nửa đêm → cần kết hợp cả hai.'
        },

        // === PASSAGE 3 (10 Qs) ===
        {
            id: 'ir_p3_01', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • YNNG (1/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'YES / NO / NOT GIVEN: In the mid-twentieth century, political opponents largely agreed on all public policy proposals.',
            options: ['YES', 'NO', 'NOT GIVEN'], correctIndex: 1,
            explanation: 'NO — Đoạn 1 nói người dân "disagreed fiercely over policy" (tranh cãi gay gắt về chính sách), họ chỉ cùng tranh luận dựa trên một nền tảng sự kiện chung.'
        },
        {
            id: 'ir_p3_02', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • YNNG (2/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'YES / NO / NOT GIVEN: Media scholars treat "epistemic bubbles" and "echo chambers" as functionally identical concepts.',
            options: ['YES', 'NO', 'NOT GIVEN'], correctIndex: 1,
            explanation: 'NO — Đoạn 2 khẳng định: "Media theorists distinguish sharply between two phenomena often conflated in popular debate".'
        },
        {
            id: 'ir_p3_03', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • YNNG (3/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'YES / NO / NOT GIVEN: Introducing trustworthy external evidence is generally more effective against an epistemic bubble than against an echo chamber.',
            options: ['YES', 'NO', 'NOT GIVEN'], correctIndex: 0,
            explanation: 'YES — Đoạn 2: bằng chứng ngoài có thể phá vỡ epistemic bubble, còn trong echo chamber bằng chứng trái chiều lại càng củng cố sự trung thành nhóm.'
        },
        {
            id: 'ir_p3_04', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • YNNG (4/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'YES / NO / NOT GIVEN: European lawmakers have already fined major video platforms for causing outrage drift.',
            options: ['YES', 'NO', 'NOT GIVEN'], correctIndex: 2,
            explanation: 'NOT GIVEN — Bài viết hoàn toàn không đề cập tới án phạt hay nhà lập pháp châu Âu.'
        },
        {
            id: 'ir_p3_05', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • MCQ (5/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'What primarily distinguishes an echo chamber from an epistemic bubble?',
            options: [
                'An echo chamber forms purely by accident through click history.',
                'An echo chamber proactively teaches members to distrust outside sources.',
                'An epistemic bubble only exists on print newspapers.',
                'An echo chamber disappears immediately upon seeing contradictory facts.'
            ], correctIndex: 1,
            explanation: 'Đoạn 2: "an active social structure that systematically discredits outside voices in advance".'
        },
        {
            id: 'ir_p3_06', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • MCQ (6/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'What do empirical platform audits reveal about how recommendation engines operate?',
            options: [
                'They trap users in permanent ideological silos within a single session.',
                'They gradually steer viewers toward more emotionally provocative material to prolong watch time.',
                'They promote calm, long-form analysis more aggressively than headlines.',
                'They have zero measurable impact on viewing habits.'
            ], correctIndex: 1,
            explanation: 'Đoạn 3: "nudge curious viewers incrementally toward increasingly sensationalized content... because emotionally charged headlines sustain longer sessions".'
        },
        {
            id: 'ir_p3_07', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • MCQ (7/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'According to historians cited in Paragraph 4, how do engagement-driven feeds distort collective memory?',
            options: [
                'They permanently delete twentieth-century television recordings.',
                'Significant civic milestones fade rapidly while minor viral disputes persist.',
                'Users memorize complex economic reports more accurately.',
                'Editorial committees censor viral entertainment clips.'
            ], correctIndex: 1,
            explanation: '"complex public milestones vanish from public consciousness within days while trivial viral controversies linger indefinitely."'
        },
        {
            id: 'ir_p3_08', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • Vocabulary (8/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'In Paragraph 2, the word "conflated" is closest in meaning to:',
            options: ['mistakenly combined into one idea', 'scientifically disproven', 'financially rewarded', 'publicly banned'], correctIndex: 0,
            explanation: '"often conflated in popular debate" = thường bị đánh đồng / gộp nhầm làm một khái niệm.'
        },
        {
            id: 'ir_p3_09', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • Author Tone (9/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'How does the writer view early alarmist claims about algorithmic silos?',
            options: [
                'As completely accurate in every detail',
                'As overly simplified compared with empirical evidence',
                'As deliberately fabricated by television networks',
                'As irrelevant to modern social platforms'
            ], correctIndex: 1,
            explanation: 'Đoạn 3: "suggest a more nuanced picture than early alarmist commentary assumed" → nhận định ban đầu quá đơn giản hóa so với bằng chứng thực nghiệm.'
        },
        {
            id: 'ir_p3_10', skill: 'Reading & Paraphrase', skillTab: 'reading', section: 'Passage 3 • Conclusion (10/10)',
            passageTitle: 'Passage 3: Algorithmic Curation, Epistemic Bubbles, and Collective Memory', passage: PASSAGE_3,
            prompt: 'What reform does the final sentence propose to protect democratic discourse?',
            options: [
                'Abolishing all recommendation algorithms online',
                'Designing public-interest ranking systems that prioritize accuracy, context, and bridging divides',
                'Requiring every household to watch a single state news broadcast',
                'Restricting online archives to articles shorter than 300 words'
            ], correctIndex: 1,
            explanation: 'Câu cuối: "designing public-interest recommendation layers that deliberately reward accuracy, contextual depth, and cross-community bridging over sheer click velocity."'
        }
    ]
};
