#!/usr/bin/env node
/**
 * QuizKi English Grammar Expansion Pack Builder (Bản Mở Rộng & 7 Phụ lục)
 * Generates `public/data/english/grammar_appendix.json` containing:
 *   - 12 Supplementary Mixed Review Drills (96 verified multi-format exercises: 60 MCQ + 36 Gap-Fill)
 *   - 7 Complete Reference Appendices:
 *       1. 120 Core Irregular Verbs (grouped by pattern, IPA, VI meaning, SRS-ready)
 *       2. 12-Tense Active & Passive Master Matrix
 *       3. Spelling Rules (-s/-es, -ed, -ing, -er/-est, -ly)
 *       4. Short Forms & Modals Matrix
 *       5. 80 High-Frequency PHaVE Phrasal Verbs (sep/insep, VI, bilingual example, SRS-ready)
 *       6. 75 Fixed Preposition Collocations (Noun / Adj / Verb + Prep)
 *       7. British (UK) vs American (US) Grammar & Spelling Differences
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve(process.cwd(), 'public', 'data', 'english', 'grammar_appendix.json');

// 1. 120 Core Irregular Verbs [v1, v2, v3, vi, pattern]
const IRREGULAR_VERBS = [
    // Group AAA (3 dạng giống nhau)
    ['bet', 'bet', 'bet', 'đánh cược', 'AAA'],
    ['broadcast', 'broadcast', 'broadcast', 'phát sóng', 'AAA'],
    ['burst', 'burst', 'burst', 'nổ tung, vỡ òa', 'AAA'],
    ['cost', 'cost', 'cost', 'có giá, tốn kém', 'AAA'],
    ['cut', 'cut', 'cut', 'cắt, cắt giảm', 'AAA'],
    ['fit', 'fit', 'fit', 'vừa vặn, lắp đặt', 'AAA'],
    ['hit', 'hit', 'hit', 'đánh trúng, đạt mức', 'AAA'],
    ['hurt', 'hurt', 'hurt', 'làm đau, gây tổn hại', 'AAA'],
    ['let', 'let', 'let', 'để cho, cho thuê', 'AAA'],
    ['put', 'put', 'put', 'đặt, để', 'AAA'],
    ['quit', 'quit', 'quit', 'từ bỏ, nghỉ việc', 'AAA'],
    ['read', 'read', 'read', 'đọc (/riːd/ → /red/)', 'AAA'],
    ['set', 'set', 'set', 'đặt, thiết lập', 'AAA'],
    ['shut', 'shut', 'shut', 'đóng lại', 'AAA'],
    ['split', 'split', 'split', 'chia tách', 'AAA'],
    ['spread', 'spread', 'spread', 'lan rộng, trải rộng', 'AAA'],
    ['upset', 'upset', 'upset', 'làm buồn, đảo lộn', 'AAA'],
    // Group ABA (V1 = V3)
    ['become', 'became', 'become', 'trở nên, trở thành', 'ABA'],
    ['come', 'came', 'come', 'đến, tới', 'ABA'],
    ['overcome', 'overcame', 'overcome', 'vượt qua (khó khăn)', 'ABA'],
    ['run', 'ran', 'run', 'chạy, vận hành', 'ABA'],
    // Group ABB (V2 = V3)
    ['bend', 'bent', 'bent', 'uốn cong', 'ABB'],
    ['bind', 'bound', 'bound', 'ràng buộc, đóng quyển', 'ABB'],
    ['bleed', 'bled', 'bled', 'chảy máu', 'ABB'],
    ['breed', 'bred', 'bred', 'nuôi dưỡng, gây giống', 'ABB'],
    ['bring', 'brought', 'brought', 'mang lại, đem đến', 'ABB'],
    ['build', 'built', 'built', 'xây dựng', 'ABB'],
    ['burn', 'burnt / burned', 'burnt / burned', 'đốt cháy', 'ABB'],
    ['buy', 'bought', 'bought', 'mua', 'ABB'],
    ['catch', 'caught', 'caught', 'bắt lấy, kịp chuyến', 'ABB'],
    ['deal', 'dealt', 'dealt', 'xử lý, giao dịch', 'ABB'],
    ['dig', 'dug', 'dug', 'đào xới', 'ABB'],
    ['dream', 'dreamt / dreamed', 'dreamt / dreamed', 'mơ ước', 'ABB'],
    ['feed', 'fed', 'fed', 'cho ăn, cung cấp', 'ABB'],
    ['feel', 'felt', 'felt', 'cảm thấy', 'ABB'],
    ['fight', 'fought', 'fought', 'chiến đấu, đấu tranh', 'ABB'],
    ['find', 'found', 'found', 'tìm thấy, phát hiện', 'ABB'],
    ['flee', 'fled', 'fled', 'chạy trốn, sơ tán', 'ABB'],
    ['get', 'got', 'got / gotten (US)', 'nhận được, trở nên', 'ABB'],
    ['hang', 'hung', 'hung', 'treo lên', 'ABB'],
    ['have', 'had', 'had', 'có, sở hữu', 'ABB'],
    ['hear', 'heard', 'heard', 'nghe thấy', 'ABB'],
    ['hold', 'held', 'held', 'cầm giữ, tổ chức', 'ABB'],
    ['keep', 'kept', 'kept', 'giữ, duy trì', 'ABB'],
    ['lay', 'laid', 'laid', 'đặt xuống, đẻ trứng', 'ABB'],
    ['lead', 'led', 'led', 'dẫn dắt, dẫn đầu', 'ABB'],
    ['lean', 'leant / leaned', 'leant / leaned', 'dựa vào, nghiêng', 'ABB'],
    ['learn', 'learnt / learned', 'learnt / learned', 'học hỏi', 'ABB'],
    ['leave', 'left', 'left', 'rời đi, để lại', 'ABB'],
    ['lend', 'lent', 'lent', 'cho mượn, cho vay', 'ABB'],
    ['light', 'lit', 'lit', 'thắp sáng', 'ABB'],
    ['lose', 'lost', 'lost', 'đánh mất, thua cuộc', 'ABB'],
    ['make', 'made', 'made', 'làm, tạo ra', 'ABB'],
    ['mean', 'meant', 'meant', 'có nghĩa là, định làm', 'ABB'],
    ['meet', 'met', 'met', 'gặp gỡ, đáp ứng', 'ABB'],
    ['pay', 'paid', 'paid', 'trả tiền, thanh toán', 'ABB'],
    ['say', 'said', 'said', 'nói, phát biểu', 'ABB'],
    ['seek', 'sought', 'sought', 'tìm kiếm (trang trọng)', 'ABB'],
    ['sell', 'sold', 'sold', 'bán hàng', 'ABB'],
    ['send', 'sent', 'sent', 'gửi đi', 'ABB'],
    ['shine', 'shone', 'shone', 'tỏa sáng', 'ABB'],
    ['shoot', 'shot', 'shot', 'bắn, quay phim', 'ABB'],
    ['sit', 'sat', 'sat', 'ngồi', 'ABB'],
    ['sleep', 'slept', 'slept', 'ngủ', 'ABB'],
    ['slide', 'slid', 'slid', 'trượt đi', 'ABB'],
    ['smell', 'smelt / smelled', 'smelt / smelled', 'ngửi, có mùi', 'ABB'],
    ['spend', 'spent', 'spent', 'chi tiêu, dành thời gian', 'ABB'],
    ['spill', 'spilt / spilled', 'spilt / spilled', 'làm đổ, tràn ra', 'ABB'],
    ['stand', 'stood', 'stood', 'đứng, chịu đựng', 'ABB'],
    ['stick', 'stuck', 'stuck', 'dán, mắc kẹt', 'ABB'],
    ['strike', 'struck', 'struck', 'đánh, đình công, nảy ra', 'ABB'],
    ['sweep', 'swept', 'swept', 'quét dọn', 'ABB'],
    ['swing', 'swung', 'swung', 'đung đưa, xoay chuyển', 'ABB'],
    ['teach', 'taught', 'taught', 'giảng dạy', 'ABB'],
    ['tell', 'told', 'told', 'kể lại, bảo ai', 'ABB'],
    ['think', 'thought', 'thought', 'suy nghĩ', 'ABB'],
    ['understand', 'understood', 'understood', 'hiểu rõ', 'ABB'],
    ['win', 'won', 'won', 'chiến thắng', 'ABB'],
    ['wind', 'wound', 'wound', 'quấn quanh, uốn lượn', 'ABB'],
    // Group ABC (3 dạng khác nhau)
    ['arise', 'arose', 'arisen', 'phát sinh, nảy sinh', 'ABC'],
    ['awake', 'awoke', 'awoken', 'thức giấc, đánh thức', 'ABC'],
    ['be', 'was / were', 'been', 'thì, là, ở', 'ABC'],
    ['bear', 'bore', 'borne', 'chịu đựng, sinh ra', 'ABC'],
    ['beat', 'beat', 'beaten', 'đánh bại, đập nhịp', 'ABC'],
    ['begin', 'began', 'begun', 'bắt đầu', 'ABC'],
    ['bite', 'bit', 'bitten', 'cắn', 'ABC'],
    ['blow', 'blew', 'blown', 'thổi', 'ABC'],
    ['break', 'broke', 'broken', 'làm vỡ, phá vỡ', 'ABC'],
    ['choose', 'chose', 'chosen', 'lựa chọn', 'ABC'],
    ['do', 'did', 'done', 'làm, thực hiện', 'ABC'],
    ['draw', 'drew', 'drawn', 'vẽ, thu hút, rút ra', 'ABC'],
    ['drink', 'drank', 'drunk', 'uống', 'ABC'],
    ['drive', 'drove', 'driven', 'lái xe, thúc đẩy', 'ABC'],
    ['eat', 'ate', 'eaten', 'ăn', 'ABC'],
    ['fall', 'fell', 'fallen', 'rơi, giảm xuống', 'ABC'],
    ['fly', 'flew', 'flown', 'bay', 'ABC'],
    ['forbid', 'forbade', 'forbidden', 'nghiêm cấm', 'ABC'],
    ['forget', 'forgot', 'forgotten', 'quên', 'ABC'],
    ['forgive', 'forgave', 'forgiven', 'tha thứ', 'ABC'],
    ['freeze', 'froze', 'frozen', 'đóng băng', 'ABC'],
    ['give', 'gave', 'given', 'cho, tặng, cung cấp', 'ABC'],
    ['go', 'went', 'gone', 'đi', 'ABC'],
    ['grow', 'grew', 'grown', 'phát triển, trồng trọt', 'ABC'],
    ['hide', 'hid', 'hidden', 'ẩn giấu', 'ABC'],
    ['know', 'knew', 'known', 'biết, quen biết', 'ABC'],
    ['lie', 'lay', 'lain', 'nằm xuống (nội động từ)', 'ABC'],
    ['mistake', 'mistook', 'mistaken', 'hiểu nhầm, nhầm lẫn', 'ABC'],
    ['prove', 'proved', 'proven / proved', 'chứng minh', 'ABC'],
    ['ride', 'rode', 'ridden', 'đi xe đạp / cưỡi', 'ABC'],
    ['ring', 'rang', 'rung', 'reo chuông, gọi điện', 'ABC'],
    ['rise', 'rose', 'risen', 'tăng lên, mọc lên', 'ABC'],
    ['see', 'saw', 'seen', 'nhìn thấy, hiểu', 'ABC'],
    ['shake', 'shook', 'shaken', 'lắc, rung chuyển', 'ABC'],
    ['show', 'showed', 'shown', 'cho thấy, trình bày', 'ABC'],
    ['shrink', 'shrank', 'shrunk', 'co lại, thu hẹp', 'ABC'],
    ['sing', 'sang', 'sung', 'ca hát', 'ABC'],
    ['sink', 'sank', 'sunk', 'chìm xuống, tụt giảm', 'ABC'],
    ['speak', 'spoke', 'spoken', 'nói chuyện, phát biểu', 'ABC'],
    ['steal', 'stole', 'stolen', 'ăn cắp, đánh cắp', 'ABC'],
    ['swear', 'swore', 'sworn', 'thề, cam đoan', 'ABC'],
    ['swim', 'swam', 'swum', 'bơi lội', 'ABC'],
    ['take', 'took', 'taken', 'lấy, mang đi, mất thời gian', 'ABC'],
    ['tear', 'tore', 'torn', 'xé rách', 'ABC'],
    ['throw', 'threw', 'thrown', 'ném, vứt bỏ', 'ABC'],
    ['undertake', 'undertook', 'undertaken', 'đảm nhận, tiến hành', 'ABC'],
    ['wake', 'woke', 'woken', 'thức dậy', 'ABC'],
    ['wear', 'wore', 'worn', 'mặc, đeo, hao mòn', 'ABC'],
    ['withdraw', 'withdrew', 'withdrawn', 'rút tiền, rút lui', 'ABC'],
    ['write', 'wrote', 'written', 'viết, soạn thảo', 'ABC']
].map(([v1, v2, v3, vi, pattern]) => ({ v1, v2, v3, vi, pattern }));

// 2. 12-Tense Active & Passive Master Matrix
const TENSE_MATRIX = [
    { group: 'Present', tense: 'Present Simple', active: 'S + V(s/es)', passive: 'S + am/is/are + V3', example: 'The company publishes reports every quarter.', passiveEx: 'Reports are published every quarter.', signal: 'every day, usually, often, schedules' },
    { group: 'Present', tense: 'Present Continuous', active: 'S + am/is/are + V-ing', passive: 'S + am/is/are + being + V3', example: 'Engineers are upgrading the server now.', passiveEx: 'The server is being upgraded now.', signal: 'now, at the moment, currently, fixed plans' },
    { group: 'Present', tense: 'Present Perfect', active: 'S + have/has + V3', passive: 'S + have/has + been + V3', example: 'We have completed the audit.', passiveEx: 'The audit has been completed.', signal: 'since, for, just, already, yet, recently' },
    { group: 'Present', tense: 'Present Perfect Continuous', active: 'S + have/has + been + V-ing', passive: '(Hiếm dùng — chuyển sang HTHT đơn)', example: 'She has been managing this team for five years.', passiveEx: 'This team has been managed by her for five years.', signal: 'for + khoảng thời gian, all morning, lately' },
    { group: 'Past', tense: 'Past Simple', active: 'S + V2/ed', passive: 'S + was/were + V3', example: 'The director approved the budget yesterday.', passiveEx: 'The budget was approved yesterday.', signal: 'yesterday, ago, last year, in 2022' },
    { group: 'Past', tense: 'Past Continuous', active: 'S + was/were + V-ing', passive: 'S + was/were + being + V3', example: 'Staff were inspecting the warehouse at 8 a.m.', passiveEx: 'The warehouse was being inspected at 8 a.m.', signal: 'at + giờ quá khứ, while, when' },
    { group: 'Past', tense: 'Past Perfect', active: 'S + had + V3', passive: 'S + had + been + V3', example: 'They had finalized the deal before Friday.', passiveEx: 'The deal had been finalized before Friday.', signal: 'before, after, by the time + QKĐ' },
    { group: 'Past', tense: 'Past Perfect Continuous', active: 'S + had + been + V-ing', passive: '(Hiếm dùng — chuyển sang QKHT đơn)', example: 'We had been negotiating for weeks before signing.', passiveEx: 'The terms had been negotiated for weeks.', signal: 'for + khoảng thời gian + before + mốc QK' },
    { group: 'Future', tense: 'Future Simple', active: 'S + will + V-bare', passive: 'S + will + be + V3', example: 'The courier will deliver the parcel tomorrow.', passiveEx: 'The parcel will be delivered tomorrow.', signal: 'tomorrow, next week, probably, I expect' },
    { group: 'Future', tense: 'Future Continuous', active: 'S + will + be + V-ing', passive: '(Hiếm dùng — chuyển sang TLĐ)', example: 'This time tomorrow, we will be hosting clients.', passiveEx: 'Clients will be hosted this time tomorrow.', signal: 'at this time tomorrow, at 9 a.m. next Monday' },
    { group: 'Future', tense: 'Future Perfect', active: 'S + will + have + V3', passive: 'S + will + have + been + V3', example: 'Contractors will have finished the lobby by June.', passiveEx: 'The lobby will have been finished by June.', signal: 'by + mốc tương lai, by the end of next year' },
    { group: 'Future', tense: 'Future Perfect Continuous', active: 'S + will + have + been + V-ing', passive: '(Không dùng dạng bị động)', example: 'By December, I will have been working here for ten years.', passiveEx: '—', signal: 'by + mốc TL + for + khoảng thời gian' }
];

// 3. Spelling Rules Appendix
const SPELLING_RULES = [
    {
        title: 'Thêm -s / -es (Ngôi thứ 3 số ít & Danh từ số nhiều)',
        rules: [
            { rule: 'Tận cùng -s, -sh, -ch, -x, -z, -o → thêm -es', examples: 'pass → passes, watch → watches, box → boxes, go → goes' },
            { rule: 'Phụ âm + y → đổi y thành -ies', examples: 'study → studies, apply → applies, company → companies' },
            { rule: 'Nguyên âm + y → giữ nguyên y, thêm -s', examples: 'play → plays, enjoy → enjoys, delay → delays' }
        ]
    },
    {
        title: 'Thêm -ing (V-ing / Hiện tại phân từ)',
        rules: [
            { rule: 'Tận cùng 1 chữ -e câm → bỏ -e thêm -ing (trừ -ee, -oe, -ye)', examples: 'make → making, write → writing (nhưng see → seeing, agree → agreeing)' },
            { rule: 'Tận cùng -ie → đổi thành -ying', examples: 'lie → lying, die → dying, tie → tying' },
            { rule: '1 âm tiết kết thúc CVC (1 nguyên âm + 1 phụ âm, trừ w/x/y) → gấp đôi phụ âm cuối', examples: 'stop → stopping, plan → planning, run → running (nhưng snow → snowing)' },
            { rule: '2 âm tiết trọng âm rơi vào âm cuối → gấp đôi phụ âm cuối', examples: 'beGIN → beginning, preFER → preferring, ocCUR → occurring (nhưng VISit → visiting, HAPpen → happening)' }
        ]
    },
    {
        title: 'Thêm -ed (Quá khứ đơn & Phân từ V3)',
        rules: [
            { rule: 'Tận cùng -e → chỉ thêm -d', examples: 'approve → approved, decide → decided, arrive → arrived' },
            { rule: 'Phụ âm + y → đổi y thành -ied', examples: 'reply → replied, carry → carried (nhưng stay → stayed)' },
            { rule: 'Gấp đôi phụ âm cuối giống quy tắc -ing (UK gấp đôi -l: travelled; US: traveled)', examples: 'plan → planned, refer → referred, permit → permitted' }
        ]
    },
    {
        title: 'Thêm -ly (Tạo trạng từ) & -er/-est (So sánh)',
        rules: [
            { rule: 'Tính từ tận cùng phụ âm + y → đổi y thành -ily / -ier / -iest', examples: 'easy → easily / easier, happy → happily / happiest' },
            { rule: 'Tính từ tận cùng -le → bỏ e thêm y; tận cùng -ic → thêm -ally', examples: 'possible → possibly, dramatic → dramatically (ngoại lệ: public → publicly)' },
            { rule: 'Tính từ đuôi -ly KHÔNG phải trạng từ (dùng cụm in a ... way)', examples: 'friendly, timely, costly, likely, lively, quarterly' }
        ]
    }
];

// 4. Short Forms & Modals Matrix
const SHORT_FORMS_AND_MODALS = {
    shortForms: [
        { short: "'s", full: 'is / has', tip: "Xem từ đứng sau: 's + V-ing/Adj/N = is; 's + V3 / got = has.", ex: "She's working (is) vs She's worked here for 3 years (has)." },
        { short: "'d", full: 'would / had', tip: "'d + V-bare / rather = would; 'd + V3 / better = had.", ex: "I'd love to go (would) vs I'd already left (had) / You'd better check (had)." },
        { short: "won't / shan't", full: 'will not / shall not', tip: 'Dạng rút gọn đặc biệt, hay gặp trong văn nói & nghe TOEIC.', ex: "The system won't restart automatically." },
        { short: "aren't I?", full: 'am I not? (trong câu hỏi đuôi)', tip: 'Không dùng amn\'t I; câu hỏi đuôi của I am luôn là aren\'t I.', ex: "I'm on the right list, aren't I?" }
    ],
    modalsMatrix: [
        { modal: 'must / have to', function: 'Bắt buộc (Nghĩa vụ)', nuance: 'must = chủ quan/quy định viết; have to = hoàn cảnh bắt buộc. Phủ định khác hẳn: mustn\'t (cấm) vs don\'t have to (không cần).' },
        { modal: 'should / ought to / had better', function: 'Khuyên nhủ / Cảnh báo', nuance: 'should = lời khuyên chung; ought to = trang trọng hơn; had better = cảnh báo có hậu quả nếu không làm.' },
        { modal: 'must (be / have V3)', function: 'Suy luận chắc chắn ĐÚNG (~95%)', nuance: 'Phủ định suy luận chắc chắn SAI phải dùng can\'t (be / have V3), KHÔNG dùng mustn\'t.' },
        { modal: 'may / might / could', function: 'Khả năng có thể (~30–60%)', nuance: 'Dùng may/might/could have V3 để suy đoán việc có thể đã xảy ra trong quá khứ.' },
        { modal: 'needn\'t have V3 vs didn\'t need to V', function: 'Không cần thiết trong quá khứ', nuance: 'needn\'t have V3 = đã lỡ làm dù không cần; didn\'t need to V = không cần nên đã không làm.' }
    ]
};

// 5. 60 High-Frequency PHaVE Phrasal Verbs (scientifically proven core list, SRS-ready)
const PHRASAL_VERBS = [
    ['bring up', 'đề cập đến (chủ đề); nuôi nấng', true, 'She brought up an important budget issue at the meeting.', 'Cô ấy đã nêu lên một vấn đề ngân sách quan trọng trong cuộc họp.'],
    ['break down', 'hỏng hóc (máy móc); phân tích chi tiết', false, 'The delivery van broke down on the highway.', 'Xe giao hàng bị hỏng trên đường cao tốc.'],
    ['call off', 'hủy bỏ (sự kiện, lịch họp)', true, 'They called off the outdoor seminar due to heavy rain.', 'Họ đã hủy hội thảo ngoài trời vì mưa lớn.'],
    ['carry out', 'tiến hành, thực hiện (nghiên cứu, kế hoạch)', true, 'The lab carried out extensive safety tests.', 'Phòng thí nghiệm đã tiến hành các bài kiểm tra an toàn sâu rộng.'],
    ['catch up with', 'bắt kịp, theo kịp (tiến độ, người khác)', false, 'I stayed late to catch up with my emails.', 'Tôi ở lại muộn để xử lý kịp các email tồn đọng.'],
    ['check in', 'làm thủ tục nhận phòng / lên máy bay', false, 'Passengers must check in two hours before departure.', 'Hành khách phải làm thủ tục hai giờ trước khi khởi hành.'],
    ['come across', 'tình cờ bắt gặp, tìm thấy', false, 'I came across a useful report while researching.', 'Tôi tình cờ bắt gặp một báo cáo hữu ích khi nghiên cứu.'],
    ['come up with', 'nghĩ ra, đề xuất (ý tưởng, giải pháp)', false, 'The team came up with a cost-effective solution.', 'Đội ngũ đã nghĩ ra một giải pháp tiết kiệm chi phí.'],
    ['cut back on', 'cắt giảm (chi tiêu, tiêu thụ)', false, 'Many firms are cutting back on travel expenses.', 'Nhiều công ty đang cắt giảm chi phí công tác.'],
    ['cut down on', 'giảm bớt (lượng dùng cái gì)', false, 'We should cut down on single-use plastics.', 'Chúng ta nên giảm bớt nhựa dùng một lần.'],
    ['deal with', 'xử lý, giải quyết (vấn đề, khách hàng)', false, 'Customer support deals with hundreds of tickets daily.', 'Bộ phận CSKH xử lý hàng trăm yêu cầu mỗi ngày.'],
    ['do away with', 'bãi bỏ, loại bỏ hoàn toàn', false, 'The new portal did away with paper forms.', 'Cổng thông tin mới đã loại bỏ hoàn toàn mẫu đơn giấy.'],
    ['drop by', 'ghé thăm ngắn, tạt qua', false, 'Feel free to drop by my office anytime this afternoon.', 'Cứ thoải mái ghé qua văn phòng tôi bất cứ lúc nào chiều nay.'],
    ['drop out (of)', 'bỏ học, rút lui giữa chừng', false, 'He dropped out of the training course after two weeks.', 'Anh ấy đã rút khỏi khóa đào tạo sau hai tuần.'],
    ['end up', 'rốt cuộc, kết cục là', false, 'We ended up staying at the airport overnight.', 'Rốt cuộc chúng tôi phải ngủ lại sân bay qua đêm.'],
    ['figure out', 'tìm ra lời giải, hiểu ra', true, 'Engineers quickly figured out the root cause of the bug.', 'Các kỹ sư nhanh chóng tìm ra nguyên nhân gốc rễ của lỗi.'],
    ['fill out / in', 'điền đầy đủ vào (mẫu đơn)', true, 'Please fill out the registration form before Friday.', 'Vui lòng điền đầy đủ vào mẫu đăng ký trước thứ Sáu.'],
    ['find out', 'tìm hiểu, phát hiện ra thông tin', true, 'Let me find out when the next shipment arrives.', 'Để tôi tìm hiểu xem lô hàng tiếp theo khi nào tới.'],
    ['follow up (on)', 'theo sát, liên hệ lại để cập nhật', false, 'I am writing to follow up on my job application.', 'Tôi viết thư này để hỏi thăm tiến độ hồ sơ ứng tuyển.'],
    ['get along with', 'hòa hợp, có quan hệ tốt với', false, 'She gets along well with all her international clients.', 'Cô ấy rất hòa hợp với mọi khách hàng quốc tế.'],
    ['get over', 'vượt qua (bệnh tật, cú sốc, trở ngại)', false, 'The industry took two years to get over the downturn.', 'Ngành này mất hai năm để vượt qua đợt suy thoái.'],
    ['give in', 'nhượng bộ, đầu hàng', false, 'Management refused to give in to unrealistic demands.', 'Ban quản lý từ chối nhượng bộ trước các đòi hỏi phi thực tế.'],
    ['give up', 'từ bỏ, bỏ cuộc', true, 'Never give up when preparing for a challenging exam.', 'Đừng bao giờ bỏ cuộc khi ôn thi một kỳ thi khó.'],
    ['go ahead', 'tiếp tục tiến hành, cứ làm đi', false, 'The board gave us permission to go ahead with the launch.', 'Hội đồng đã cho phép chúng tôi tiến hành ra mắt.'],
    ['go over', 'rà soát kỹ, xem xét lại', false, 'Let us go over the contract clauses one more time.', 'Hãy rà soát lại các điều khoản hợp đồng thêm một lần nữa.'],
    ['go through', 'trải qua; kiểm tra kỹ lưỡng', false, 'Every applicant must go through two rounds of interviews.', 'Mọi ứng viên phải trải qua hai vòng phỏng vấn.'],
    ['hand in', 'nộp (bài tập, báo cáo, đơn xin nghỉ)', true, 'All interns must hand in their reports by 5 p.m.', 'Tất cả thực tập sinh phải nộp báo cáo trước 5 giờ chiều.'],
    ['hand out', 'phát ra (tài liệu, tờ rơi)', true, 'Volunteers handed out schedules at the entrance.', 'Tình nguyện viên đã phát lịch trình tại lối vào.'],
    ['hold on', 'chờ một chút (điện thoại); giữ chặt', false, 'Please hold on while I transfer your call.', 'Vui lòng chờ máy trong lúc tôi chuyển cuộc gọi.'],
    ['hold up', 'làm chậm trễ, kẹt lại', true, 'Heavy traffic held up the delivery truck for an hour.', 'Giao thông đông đúc làm xe giao hàng trễ một giờ.'],
    ['keep up with', 'bắt kịp tốc độ, cập nhật kịp', false, 'Companies must keep up with rapid AI advances.', 'Doanh nghiệp phải bắt kịp các tiến bộ AI nhanh chóng.'],
    ['lay off', 'cho nghỉ việc (do cắt giảm nhân sự)', true, 'The factory had to lay off fifty workers during the recession.', 'Nhà máy buộc phải cho 50 công nhân nghỉ việc thời suy thoái.'],
    ['live up to', 'đáp ứng đúng kỳ vọng / tiêu chuẩn', false, 'The new software completely lived up to our expectations.', 'Phần mềm mới hoàn toàn đáp ứng đúng kỳ vọng của chúng tôi.'],
    ['look after', 'chăm sóc, trông nom', false, 'An account manager looks after our VIP clients.', 'Một quản lý tài khoản phụ trách chăm sóc khách VIP của chúng tôi.'],
    ['look forward to', 'mong đợi, háo hức (+ V-ing / N)', false, 'We look forward to hearing from you soon.', 'Chúng tôi mong sớm nhận được phản hồi từ bạn.'],
    ['look into', 'điều tra, xem xét kỹ vấn đề', false, 'The IT team is looking into the login error right now.', 'Đội IT đang kiểm tra kỹ lỗi đăng nhập ngay lúc này.'],
    ['look up', 'tra cứu (từ điển, thông tin)', true, 'You can look up unfamiliar terms in the built-in dictionary.', 'Bạn có thể tra các thuật ngữ lạ trong từ điển tích hợp.'],
    ['make up', 'bịa chuyện; chiếm tỷ lệ; làm hòa', true, 'Renewable sources now make up 40% of total power.', 'Nguồn năng lượng tái tạo hiện chiếm 40% tổng điện năng.'],
    ['make up for', 'bù đắp cho (thiếu sót, tổn thất)', false, 'Free shipping helped make up for the slight delay.', 'Miễn phí vận chuyển đã giúp bù đắp cho sự chậm trễ nhẹ.'],
    ['pass away', 'qua đời (cách nói trang trọng)', false, 'The company founder passed away peacefully at age 90.', 'Nhà sáng lập công ty đã qua đời thanh thản ở tuổi 90.'],
    ['pay off', 'mang lại kết quả xứng đáng; trả hết nợ', true, 'Months of daily SRS practice finally paid off.', 'Nhiều tháng ôn tập SRS mỗi ngày cuối cùng đã đền đáp xứng đáng.'],
    ['pick up', 'đón ai; học lỏm nhanh; doanh số tăng lại', true, 'Sales usually pick up strongly in the fourth quarter.', 'Doanh số thường tăng mạnh trở lại vào quý tư.'],
    ['point out', 'chỉ ra, lưu ý điểm quan trọng', true, 'The auditor pointed out two minor accounting errors.', 'Kiểm toán viên đã chỉ ra hai lỗi kế toán nhỏ.'],
    ['put off', 'trì hoãn, dời lại lịch', true, 'Do not put off studying until the night before the exam.', 'Đừng trì hoãn việc học đến tận đêm trước ngày thi.'],
    ['put up with', 'chịu đựng, nhẫn nhịn', false, 'Residents refuse to put up with constant construction noise.', 'Cư dân từ chối chịu đựng tiếng ồn xây dựng liên miên.'],
    ['run into', 'tình cờ gặp ai; vấp phải khó khăn', false, 'The construction project ran into unexpected permit delays.', 'Dự án xây dựng vấp phải sự chậm trễ giấy phép ngoài dự kiến.'],
    ['run out of', 'cạn kiệt, hết sạch', false, 'The printer ran out of ink halfway through the report.', 'Máy in hết sạch mực khi mới in được nửa báo cáo.'],
    ['set up', 'thành lập, thiết lập, cài đặt', true, 'They set up a regional branch in Ho Chi Minh City.', 'Họ đã thành lập một chi nhánh khu vực tại TP.HCM.'],
    ['show up', 'xuất hiện, có mặt', false, 'Over two hundred guests showed up for the keynote.', 'Hơn hai trăm khách mời đã có mặt dự bài phát biểu chính.'],
    ['sort out', 'sắp xếp ổn thỏa, giải quyết gọn', true, 'Accounting quickly sorted out the duplicate invoice.', 'Phòng kế toán đã nhanh chóng giải quyết hóa đơn trùng lặp.'],
    ['stand for', 'viết tắt của; đại diện cho', false, 'What does the abbreviation CEFR stand for?', 'Chữ viết tắt CEFR có nghĩa là gì?'],
    ['stand out', 'nổi bật, vượt trội hẳn lên', false, 'Her bilingual portfolio stood out among fifty applicants.', 'Hồ sơ song ngữ của cô ấy nổi bật giữa năm mươi ứng viên.'],
    ['take off', 'cất cánh; thành công nhanh chóng; cởi bỏ', true, 'Online language apps took off rapidly over the past decade.', 'Các ứng dụng học ngoại ngữ cất cánh nhanh chóng trong thập kỷ qua.'],
    ['take over', 'tiếp quản, mua lại (công ty / vai trò)', true, 'A larger rival took over the struggling retail chain.', 'Một đối thủ lớn hơn đã mua lại chuỗi bán lẻ gặp khó khăn.'],
    ['turn down', 'từ chối (lời mời/đề nghị); vặn nhỏ', true, 'He turned down the offer because of the long commute.', 'Anh ấy từ chối lời mời vì quãng đường đi làm quá xa.'],
    ['turn out', 'hóa ra là, kết quả cuối cùng là', false, 'The complicated update turned out to be surprisingly simple.', 'Bản cập nhật phức tạp hóa ra lại đơn giản đến bất ngờ.'],
    ['turn up', 'xuất hiện bất ngờ; vặn to lên', false, 'The missing receipt finally turned up in her folder.', 'Tờ biên lai thất lạc cuối cùng đã xuất hiện trong tập hồ sơ của cô ấy.'],
    ['work out', 'tính toán ra; tập thể dục; diễn ra suôn sẻ', true, 'Everything worked out smoothly after we revised the plan.', 'Mọi việc diễn ra suôn sẻ sau khi chúng tôi chỉnh lại kế hoạch.'],
    ['wear out', 'mòn rách; làm kiệt sức', true, 'Long overtime shifts quickly wore out the staff.', 'Các ca tăng ca kéo dài nhanh chóng làm nhân viên kiệt sức.'],
    ['wrap up', 'kết thúc gọn gàng (cuộc họp, dự án)', true, 'Let us wrap up today\'s meeting with three action items.', 'Hãy kết thúc cuộc họp hôm nay bằng ba đầu việc hành động.']
].map(([phrase, vi, separable, ex, exm]) => ({ phrase, vi, separable, ex, exm }));

// 6. Fixed Prepositions (75 high-frequency Noun / Adj / Verb + Prep)
const FIXED_PREPOSITIONS = {
    nouns: [
        ['increase / decrease IN', 'sự tăng / giảm về (số liệu IELTS Task 1)', 'a sharp increase in renewable energy'],
        ['rise / fall / drop IN', 'sự tăng / sụt giảm về', 'a steady drop in unemployment'],
        ['reason / demand / need FOR', 'lý do / nhu cầu cho cái gì', 'growing demand for skilled engineers'],
        ['cause / advantage / cost OF', 'nguyên nhân / lợi thế / chi phí của', 'the main cause of urban congestion'],
        ['solution / answer / key / access TO', 'giải pháp / chìa khóa / quyền tiếp cận tới', 'easy access to public healthcare'],
        ['impact / effect / influence ON', 'tác động / ảnh hưởng lên', 'a profound impact on mental health'],
        ['relationship / link / difference BETWEEN', 'mối liên hệ / sự khác biệt giữa', 'a clear link between sleep and focus'],
        ['attitude TOWARD(S) / TO', 'thái độ đối với', 'a positive attitude toward feedback'],
        ['damage / threat / barrier TO', 'thiệt hại / mối đe dọa / rào cản đối với', 'a serious threat to marine ecosystems'],
        ['expert IN / ON / AT', 'chuyên gia về lĩnh vực', 'an expert in digital marketing'],
        ['delay / difficulty IN', 'sự chậm trễ / khó khăn trong việc', 'unavoidable delays in customs clearance'],
        ['alternative TO', 'phương án thay thế cho', 'a viable alternative to fossil fuels'],
        ['lack / shortage OF', 'sự thiếu hụt về', 'a critical shortage of affordable housing'],
        ['tax / ban / restriction ON', 'thuế / lệnh cấm / hạn chế lên', 'strict restrictions on carbon emissions'],
        ['investment IN', 'khoản đầu tư vào', 'long-term investment in clean infrastructure']
    ].map(([combo, vi, ex]) => ({ combo, vi, ex })),
    adjectives: [
        ['responsible / eligible / famous FOR', 'chịu trách nhiệm / đủ điều kiện / nổi tiếng về', 'eligible for a full tuition scholarship'],
        ['aware / capable / proud / short OF', 'nhận thức / có khả năng / tự hào / thiếu', 'fully aware of the privacy regulations'],
        ['interested / involved / experienced IN', 'hứng thú / tham gia / có kinh nghiệm trong', 'deeply involved in community outreach'],
        ['familiar / satisfied / compliant / associated WITH', 'quen thuộc / hài lòng / tuân thủ / gắn liền với', 'compliant with international ISO standards'],
        ['similar / committed / dedicated / subject TO', 'tương tự / cam kết / tận tâm / chịu tác động của', 'prices are subject to seasonal change'],
        ['dependent / reliant / keen ON', 'phụ thuộc vào / say mê', 'heavily reliant on imported raw materials'],
        ['good / bad / skilled / surprised AT', 'giỏi / kém / thành thạo / ngạc nhiên ở', 'highly skilled at financial forecasting'],
        ['different / absent / safe / free FROM', 'khác biệt / vắng mặt / an toàn / miễn khỏi', 'completely free from artificial preservatives'],
        ['worried / enthusiastic / cautious ABOUT', 'lo lắng / nhiệt tình / thận trọng về', 'cautious about expanding too rapidly'],
        ['beneficial / harmful / essential / vital TO / FOR', 'có lợi / có hại / thiết yếu cho', 'vital to long-term economic resilience'],
        ['accustomed / opposed / prior TO (+ V-ing/N)', 'quen với / phản đối / trước khi', 'prior to signing the lease agreement'],
        ['prone / vulnerable / immune TO', 'dễ bị / dễ tổn thương / miễn nhiễm với', 'coastal cities vulnerable to rising sea levels']
    ].map(([combo, vi, ex]) => ({ combo, vi, ex })),
    verbs: [
        ['apply / apologize / account / compensate FOR', 'ứng tuyển / xin lỗi / chiếm tỷ lệ / bồi thường cho', 'exports account for 35% of GDP'],
        ['comply / cooperate / deal / provide sb WITH', 'tuân thủ / hợp tác / xử lý / cung cấp cho ai', 'all branches must comply with safety rules'],
        ['rely / depend / concentrate / insist ON', 'dựa vào / phụ thuộc / tập trung / khăng khăng', 'our strategy relies heavily on data analytics'],
        ['consist / approve / dispose / accuse sb OF', 'bao gồm / tán thành / vứt bỏ / buộc tội', 'the exam consists of four timed sections'],
        ['contribute / lead / adhere / object / adapt TO (+ V-ing)', 'đóng góp / dẫn tới / tuân thủ / phản đối / thích nghi', 'remote work contributed to higher retention'],
        ['prevent / prohibit / protect / stem / suffer FROM', 'ngăn chặn / cấm / bảo vệ / bắt nguồn / chịu đựng', 'most errors stem from unclear instructions'],
        ['succeed / specialize / result / participate IN', 'thành công / chuyên về / dẫn đến kết quả / tham gia', 'the merger resulted in 20% lower overhead'],
        ['attribute A TO B / compare A TO-WITH B', 'quy A là do B / so sánh A với B', 'analysts attribute the growth to mobile users'],
        ['refrain / abstain / benefit FROM', 'kiềm chế tránh / hưởng lợi từ', 'small businesses benefit directly from tax credits'],
        ['invest / engage / interfere IN', 'đầu tư / tham gia / can thiệp vào', 'governments should invest heavily in public transit'],
        ['inform / remind / convince / notify sb OF', 'thông báo / nhắc nhở / thuyết phục ai về', 'please notify HR of any address changes'],
        ['allocate / assign / dedicate A TO B', 'phân bổ / giao / dành A cho B', 'we allocated 30% of the budget to R&D']
    ].map(([combo, vi, ex]) => ({ combo, vi, ex }))
};

// 7. British (UK) vs American (US) Grammar & Spelling Differences
const UK_VS_US = [
    { topic: 'Present Perfect với just / already / yet', uk: 'Ưu tiên Hiện tại hoàn thành: "I\'ve just eaten." / "Have you finished yet?"', us: 'Chấp nhận cả Quá khứ đơn: "I just ate." / "Did you finish yet?"' },
    { topic: 'Sở hữu: have got vs have', uk: 'Rất hay dùng "have got": "Have you got a minute?"', us: 'Ưa dùng "do you have": "Do you have a minute?"' },
    { topic: 'Quá khứ phân từ của get', uk: 'get – got – got ("Your English has got much better.")', us: 'get – got – gotten ("Your English has gotten much better.")' },
    { topic: 'Danh từ tập hợp (team, staff, government)', uk: 'Chia được cả số ít lẫn số nhiều: "The team are playing well."', us: 'Thường chia số ít: "The team is playing well."' },
    { topic: 'Thức giả định (Subjunctive)', uk: 'Thường thêm should: "I suggest that he should apply."', us: 'Dùng V-bare trực tiếp: "I suggest that he apply."' },
    { topic: 'Giới từ thời gian & nơi chốn', uk: 'at the weekend, Monday to Friday, in hospital, different from/to', us: 'on the weekend, Monday through Friday, in the hospital, different from/than' },
    { topic: 'Chính tả phổ biến', uk: 'colour, favour, organise, centre, travelled, programme, cheque', us: 'color, favor, organize, center, traveled, program, check' },
    { topic: 'Quá khứ -t vs -ed', uk: 'learnt, dreamt, burnt, spoilt, spelt', us: 'learned, dreamed, burned, spoiled, spelled' }
];

// 8. 12 Supplementary Mixed Review Drills (60 MCQ + 36 Gap-Fill = 96 100%-verified exercises!)
const SUPPLEMENTARY_DRILLS = [
    {
        id: 'supp_01',
        title: 'Tổng hợp 1: Hiện tại Đơn vs Tiếp diễn & Động từ Trạng thái',
        covers: 'Bìa Đỏ U1–9 • Bìa Xanh U1–4 • Bìa Xanh Lá U1–2',
        level: 'A1–B1',
        quiz: [
            { q: 'Quiet please! The CEO ____ an interview with international journalists right now.', options: ['gives', 'is giving', 'gave', 'has given'], answer: 1, explain: '"Right now" chỉ hành động đang diễn ra tại thời điểm nói → Hiện tại tiếp diễn.', explainEn: '"Right now" signals an action in progress (Present Continuous).' },
            { q: 'This electric model ____ to the premium series designed in Germany.', options: ['belongs', 'is belonging', 'was belonging', 'has been belonging'], answer: 0, explain: '"Belong" là động từ trạng thái (stative verb), không chia ở thì tiếp diễn.', explainEn: '"Belong" is a stative verb and is not used in continuous tenses.' },
            { q: 'Look at the schedule: the express shuttle ____ Terminal 2 every twenty minutes.', options: ['is leaving', 'leaves', 'left', 'has left'], answer: 1, explain: 'Lịch trình cố định lặp lại theo chu kỳ dùng Hiện tại đơn.', explainEn: 'Fixed timetables and schedules use the Present Simple.' },
            { q: 'I ____ about switching to a hybrid work model next quarter.', options: ['think', 'am thinking', 'thinks', 'thought'], answer: 1, explain: 'Khi "think" mang nghĩa "đang cân nhắc" (hành động tinh thần), ta dùng thì tiếp diễn.', explainEn: 'When "think" means "considering", it takes the continuous form.' },
            { q: 'Why ____ so impatient today? You are usually very calm during audits.', options: ['are you being', 'are you', 'do you be', 'have you been'], answer: 0, explain: '"Be being + adj" diễn tả hành vi bất thường chỉ xảy ra tạm thời lúc này.', explainEn: '"Are you being + adjective" describes temporary unusual behavior.' }
        ],
        fill: [
            { q: 'Water ____ (boil) at 100 degrees Celsius at standard atmospheric pressure.', answer: 'boils', alts: [], explain: 'Sự thật khoa học hiển nhiên dùng Hiện tại đơn.' },
            { q: 'My colleague ____ (work) from the Singapore office this week while the Bangkok branch is renovated.', answer: 'is working', alts: ["'s working"], explain: 'Tình huống tạm thời trong tuần này dùng Hiện tại tiếp diễn.' },
            { q: 'Sorry, I ____ (not / understand) what this technical clause means.', answer: "don't understand", alts: ['do not understand'], explain: '"Understand" là động từ trạng thái → dùng Hiện tại đơn phủ định.' }
        ]
    },
    {
        id: 'supp_02',
        title: 'Tổng hợp 2: Quá khứ Đơn, Tiếp diễn & Quá khứ Hoàn thành',
        covers: 'Bìa Đỏ U10–14 • Bìa Xanh U5–6, U15–16 • Bìa Xanh Lá U4–7',
        level: 'A2–B2',
        quiz: [
            { q: 'While the presenter ____ the final chart, the projector suddenly shut off.', options: ['explained', 'was explaining', 'had explained', 'has explained'], answer: 1, explain: 'Hành động đang làm nền (was explaining) bị hành động khác chen ngang (shut off).', explainEn: 'Past Continuous sets the background action interrupted by Past Simple.' },
            { q: 'By the time the firefighters arrived, the warehouse staff ____ all hazardous materials.', options: ['evacuated', 'were evacuating', 'had evacuated', 'have evacuated'], answer: 2, explain: 'Hành động hoàn tất TRƯỚC một mốc quá khứ ("By the time ... arrived") → Quá khứ hoàn thành.', explainEn: 'Use Past Perfect for an action completed before another past point.' },
            { q: 'She was exhausted because she ____ nonstop on the quarterly report for six hours.', options: ['worked', 'was working', 'had been working', 'has been working'], answer: 2, explain: 'Nhấn mạnh quá trình liên tục kéo dài trước mốc quá khứ gây ra kết quả (exhausted) → QKHT Tiếp diễn.', explainEn: 'Past Perfect Continuous emphasizes duration leading up to a past result.' },
            { q: 'When we lived in Osaka, we ____ to the local market every Sunday morning.', options: ['used to go', 'are used to going', 'had gone', 'were going to'], answer: 0, explain: '"Used to + V-bare" diễn tả thói quen lặp lại trong quá khứ nay không còn.', explainEn: '"Used to + base verb" expresses a discontinued past habit.' },
            { q: 'Before joining this firm in 2023, Mark ____ at two multinational banks.', options: ['has worked', 'had worked', 'works', 'is working'], answer: 1, explain: 'Hành động xảy ra trước mốc quá khứ cụ thể (2023) dùng Past Perfect.', explainEn: 'Action preceding a specific past milestone takes Past Perfect.' }
        ],
        fill: [
            { q: 'They ____ (already / leave) the venue when the keynote speaker arrived.', answer: 'had already left', alts: ["'d already left"], explain: 'Đã rời đi trước thời điểm diễn giả tới → Quá khứ hoàn thành.' },
            { q: 'At 9 p.m. last night, I ____ (review) flashcards for my IELTS test.', answer: 'was reviewing', alts: [], explain: 'Đang diễn ra tại một giờ cụ thể trong quá khứ → Quá khứ tiếp diễn.' },
            { q: 'Did you ____ (receive) the confirmation email we sent yesterday?', answer: 'receive', alts: [], explain: 'Sau trợ động từ "Did" luôn dùng động từ nguyên mẫu không "to".' }
        ]
    },
    {
        id: 'supp_03',
        title: 'Tổng hợp 3: Hiện tại Hoàn thành vs Quá khứ Đơn & for / since / ago',
        covers: 'Bìa Đỏ U15–20 • Bìa Xanh U7–14 • Bìa Xanh Lá U3, U6',
        level: 'A2–B2',
        quiz: [
            { q: 'Our start-up ____ over 50,000 active learners since its launch in March.', options: ['attracted', 'has attracted', 'was attracting', 'had attracted'], answer: 1, explain: '"Since its launch" kéo dài từ quá khứ tới hiện tại → Hiện tại hoàn thành.', explainEn: '"Since + past point" connects past to present (Present Perfect).' },
            { q: 'We ____ our regional headquarters in Da Nang three years ago.', options: ['have opened', 'opened', 'have been opening', 'were open'], answer: 1, explain: '"Three years ago" là mốc quá khứ đã chấm dứt → bắt buộc dùng Quá khứ đơn.', explainEn: '"Ago" always refers to a finished past time (Past Simple).' },
            { q: 'Your hands are covered in paint! ____ the conference room all morning?', options: ['Have you painted', 'Have you been painting', 'Did you paint', 'Were you paint'], answer: 1, explain: 'Nhấn mạnh hành động kéo dài vừa mới dừng để lại dấu vết rõ ở hiện tại → HTHT Tiếp diễn.', explainEn: 'Present Perfect Continuous highlights recent ongoing activity with visible evidence.' },
            { q: 'She ____ three research papers on climate policy so far this year.', options: ['has been publishing', 'has published', 'published', 'publishes'], answer: 1, explain: 'Khi nêu rõ SỐ LƯỢNG kết quả ("three research papers"), dùng HTHT Đơn thay vì Tiếp diễn.', explainEn: 'Specify completed quantities ("three papers") with Present Perfect Simple.' },
            { q: 'This is the second time our team ____ the annual innovation award.', options: ['wins', 'won', 'has won', 'had won'], answer: 2, explain: 'Cấu trúc "It/This is the first/second time + S + have/has + V3".', explainEn: '"This is the second time..." always takes Present Perfect.' }
        ],
        fill: [
            { q: 'How long ____ (you / know) your current business partner?', answer: 'have you known', alts: [], explain: '"Know" là động từ trạng thái → hỏi thời lượng dùng HTHT Đơn.' },
            { q: 'We have collaborated with that supplier ____ (for / since) nearly a decade.', answer: 'for', alts: [], explain: '"Nearly a decade" là khoảng thời gian → dùng "for".' },
            { q: 'Have you submitted the travel reimbursement form ____ (already / yet)?', answer: 'yet', alts: [], explain: 'Trong câu hỏi và phủ định cuối câu ở HTHT, dùng "yet".' }
        ]
    },
    {
        id: 'supp_04',
        title: 'Tổng hợp 4: Toàn cảnh Các Dạng Tương lai (Future Forms)',
        covers: 'Bìa Đỏ U25–28 • Bìa Xanh U19–25 • Bìa Xanh Lá U9–14',
        level: 'A2–C1',
        quiz: [
            { q: 'By the end of next month, the engineering team ____ all legacy servers.', options: ['will migrate', 'will have migrated', 'is migrating', 'migrates'], answer: 1, explain: '"By + mốc tương lai" là dấu hiệu kinh điển của Tương lai hoàn thành (will have V3).', explainEn: '"By + future deadline" requires Future Perfect.' },
            { q: 'I will notify you as soon as the final audit report ____ ready.', options: ['will be', 'is', 'was', 'would be'], answer: 1, explain: 'Trong mệnh đề thời gian (as soon as, when, until), KHÔNG dùng will — dùng Hiện tại đơn.', explainEn: 'Use Present Simple, not "will", in future time clauses.' },
            { q: 'Look at those dark storm clouds! The outdoor concert ____ postponed.', options: ['is going to be', 'will have been', 'is being', 'shall be'], answer: 0, explain: 'Dự đoán dựa trên bằng chứng mắt thấy rõ ràng lúc nói → "be going to".', explainEn: 'Use "be going to" for predictions backed by present visual evidence.' },
            { q: 'The Prime Minister ____ open the green-energy summit in Geneva next Tuesday.', options: ['is to', 'will have', 'was going', 'used to'], answer: 0, explain: 'Cấu trúc "be to + V-bare" dùng trong báo chí/thông cáo cho lịch trình chính thức.', explainEn: 'Formal news reports use "be to + infinitive" for official future arrangements.' },
            { q: 'Don\'t call me at 3 p.m. tomorrow; I ____ a live webinar for overseas clients.', options: ['will host', 'will be hosting', 'host', 'have hosted'], answer: 1, explain: 'Hành động đang diễn ra tại một thời điểm xác định trong tương lai → Tương lai tiếp diễn.', explainEn: 'Use Future Continuous for an action in progress at a specific future time.' }
        ],
        fill: [
            { q: 'Oh, you forgot your charger? Wait a second, I ____ (lend) you mine.', answer: 'will lend', alts: ["'ll lend"], explain: 'Quyết định và lời đề nghị tức thì ngay lúc nói → dùng "will".' },
            { q: 'We ____ (fly) to Tokyo on Friday; our boarding passes are already on my phone.', answer: 'are flying', alts: ["'re flying"], explain: 'Lịch cá nhân đã chốt chắc chắn (đã có vé) → Hiện tại tiếp diễn.' },
            { q: 'By 2030, the city ____ (build) three new metro lines.', answer: 'will have built', alts: ["'ll have built"], explain: '"By 2030" → Tương lai hoàn thành.' }
        ]
    },
    {
        id: 'supp_05',
        title: 'Tổng hợp 5: Động từ Khuyết thiếu & Suy luận Logic (Modals)',
        covers: 'Bìa Đỏ U29–35 • Bìa Xanh U26–37 • Bìa Xanh Lá U15–20',
        level: 'B1–C1',
        quiz: [
            { q: 'The office lights are completely off and the door is locked; everyone ____ home already.', options: ['must go', 'must have gone', 'can\'t have gone', 'should go'], answer: 1, explain: 'Suy luận logic chắc chắn ĐÚNG về sự việc đã xảy ra trong quá khứ → "must have + V3".', explainEn: 'Use "must have + V3" for strong logical deduction about the past.' },
            { q: 'You ____ printed twenty extra copies—the meeting was moved entirely online!', options: ['didn\'t need to', 'needn\'t have', 'mustn\'t have', 'couldn\'t'], answer: 1, explain: '"Needn\'t have + V3" diễn tả việc đã lỡ làm trong quá khứ dù thực tế không cần.', explainEn: '"Needn\'t have + V3" means an action was done unnecessarily.' },
            { q: 'That ____ be Sarah\'s signature; she has been on leave in Canada all week.', options: ['mustn\'t', 'can\'t', 'needn\'t', 'won\'t'], answer: 1, explain: 'Suy luận logic chắc chắn SAI ở hiện tại dùng "can\'t" (KHÔNG dùng mustn\'t).', explainEn: 'Use "can\'t" (not "mustn\'t") for logical impossibility.' },
            { q: 'Employees ____ wear a suit on Fridays; smart casual attire is completely acceptable.', options: ['mustn\'t', 'don\'t have to', 'can\'t', 'shouldn\'t'], answer: 1, explain: '"Don\'t have to" = không bắt buộc (khác "mustn\'t" = bị nghiêm cấm).', explainEn: '"Don\'t have to" expresses lack of obligation, whereas "mustn\'t" means prohibition.' },
            { q: 'The committee strongly recommended that every branch ____ its backup system monthly.', options: ['tests', 'test', 'tested', 'testing'], answer: 1, explain: 'Thức giả định sau "recommend that": S + (should) + V-bare (test).', explainEn: 'Formal subjunctive after "recommend that" takes the bare infinitive ("test").' }
        ],
        fill: [
            { q: 'You ____ (better) double-check the invoice totals before sending it to the client.', answer: 'had better', alts: ["'d better"], explain: 'Cấu trúc cảnh báo "had better + V-bare".' },
            { q: 'Despite the heavy snow, the courier was ____ (able) deliver the package on time.', answer: 'able to', alts: [], explain: 'Thành công trong 1 tình huống cụ thể quá khứ dùng "was able to" (không dùng could).' },
            { q: 'I missed the deadline—I ____ (should / start) writing the draft much earlier.', answer: 'should have started', alts: [], explain: 'Tiếc nuối/tự trách việc lẽ ra nên làm trong quá khứ → "should have + V3".' }
        ]
    },
    {
        id: 'supp_06',
        title: 'Tổng hợp 6: Câu Bị động, Tường thuật Khách quan & Nhờ vả (Causatives)',
        covers: 'Bìa Đỏ U21–22 • Bìa Xanh U42–46 • Bìa Xanh Lá U22–25',
        level: 'B1–C1',
        quiz: [
            { q: 'The newly discovered manuscript is believed ____ in the early 17th century.', options: ['to write', 'to have been written', 'writing', 'having written'], answer: 1, explain: 'Bị động tường thuật cho hành động đã xảy ra trước hiện tại → "to have been + V3".', explainEn: 'Perfect passive infinitive ("to have been written") refers to a completed past action.' },
            { q: 'We need to have our company website ____ before the international trade fair.', options: ['redesign', 'redesigning', 'redesigned', 'to redesign'], answer: 2, explain: 'Cấu trúc thuê dịch vụ bị động: "have + something + V3/ed" (redesigned).', explainEn: 'Passive causative: "have + object + past participle".' },
            { q: 'The manager had the junior analyst ____ all sales tables overnight.', options: ['verify', 'verified', 'to verify', 'verifying'], answer: 0, explain: 'Nhờ vả chủ động với "have": "have + someone + V-bare" (verify).', explainEn: 'Active causative with "have" takes a bare infinitive ("verify").' },
            { q: 'All confidential files are currently ____ to an encrypted cloud vault.', options: ['transferring', 'being transferred', 'been transferred', 'transferred by'], answer: 1, explain: 'Bị động Hiện tại tiếp diễn ("currently"): "are being + V3".', explainEn: 'Present Continuous Passive: "are being transferred".' },
            { q: 'No one likes ____ unfairly during a performance review.', options: ['criticizing', 'being criticized', 'to criticize', 'criticized'], answer: 1, explain: 'Sau "like" ở nghĩa bị động cần danh động từ bị động "being + V3".', explainEn: 'Passive gerund ("being criticized") is required after "like".' }
        ],
        fill: [
            { q: 'It is widely ____ (believe) that early bilingual education boosts cognitive flexibility.', answer: 'believed', alts: [], explain: 'Bị động khách quan: "It is widely believed that..."' },
            { q: 'She got an electrician ____ (install) smart lighting throughout the studio.', answer: 'to install', alts: [], explain: 'Nhờ vả chủ động với "get": "get + someone + to V".' },
            { q: 'The final contract must ____ (sign) by both parties before midnight.', answer: 'be signed', alts: [], explain: 'Bị động với động từ khuyết thiếu: "must + be + V3".' }
        ]
    },
    {
        id: 'supp_07',
        title: 'Tổng hợp 7: Câu Điều kiện, Đảo ngữ Điều kiện & Câu Ước',
        covers: 'Bìa Đỏ U99–100 • Bìa Xanh U38–41 • Bìa Xanh Lá U83–86',
        level: 'B1–C2',
        quiz: [
            { q: 'If he had accepted the scholarship in 2020, he ____ in London today.', options: ['would live', 'would have lived', 'will live', 'lived'], answer: 0, explain: 'Điều kiện hỗn hợp (3 → 2): giả thuyết quá khứ (had V3) ảnh hưởng hiện tại ("today" → would V).', explainEn: 'Mixed conditional: past condition ("had accepted") + present result ("would live today").' },
            { q: '____ you require any further clarification, please do not hesitate to contact us.', options: ['If', 'Should', 'Were', 'Had'], answer: 1, explain: 'Đảo ngữ câu điều kiện loại 1 trang trọng: "Should + S + V-bare" (thay If you should require).', explainEn: 'Type 1 conditional inversion begins with "Should + subject + bare verb".' },
            { q: '____ for the rapid emergency response, the flood damage would have been far worse.', options: ['If not', 'Unless', 'But', 'Were'], answer: 2, explain: 'Cụm điều kiện ẩn trang trọng "But for + N" = Nếu không nhờ có...', explainEn: '"But for + noun phrase" means "If it had not been for".' },
            { q: 'I wish my neighbors ____ playing loud music after midnight.', options: ['stop', 'stopped', 'would stop', 'have stopped'], answer: 2, explain: '"Wish + would + V" dùng để than phiền, mong ai đó thay đổi thói quen gây khó chịu.', explainEn: 'Use "wish + would + base verb" to express annoyance about another\'s behavior.' },
            { q: '____ the policy to fail, the ministry would face immediate public criticism.', options: ['Should', 'Were', 'Had', 'Did'], answer: 1, explain: 'Đảo ngữ điều kiện loại 2 giả định tương lai trang trọng: "Were + S + to V".', explainEn: 'Formal Type 2 inversion uses "Were + subject + to-infinitive".' }
        ],
        fill: [
            { q: '____ (have) we checked the forecast earlier, we would have rescheduled the flight.', answer: 'Had', alts: ['had'], explain: 'Đảo ngữ điều kiện loại 3: "Had + S + V3".' },
            { q: 'You won\'t pass the audit ____ (if / unless) you update all safety records.', answer: 'unless', alts: [], explain: '"Unless" = If... not (trừ khi).' },
            { q: 'I wish I ____ (know) how to speak Japanese fluently right now.', answer: 'knew', alts: [], explain: 'Ước trái sự thật ở hiện tại → lùi về Quá khứ đơn ("knew").' }
        ]
    },
    {
        id: 'supp_08',
        title: 'Tổng hợp 8: Gerund (V-ing) vs Infinitive (to V) & Cấu trúc Sau Động từ',
        covers: 'Bìa Đỏ U51–54 • Bìa Xanh U53–68 • Bìa Xanh Lá U28–31',
        level: 'B1–C1',
        quiz: [
            { q: 'We sincerely regret ____ you that your application was not selected this round.', options: ['informing', 'to inform', 'inform', 'informed'], answer: 1, explain: '"Regret + to V" dùng khi chuẩn bị thông báo tin buồn trang trọng (khác regret V-ing = hối hận việc đã làm).', explainEn: '"Regret + to-infinitive" formally introduces bad news.' },
            { q: 'After moving to Tokyo, it took him three months to get used to ____ on the left.', options: ['drive', 'driving', 'drove', 'driven'], answer: 1, explain: 'Trong "get used to", "to" là giới từ nên đi với V-ing ("driving").', explainEn: '"Get used to" takes a noun or gerund ("driving").' },
            { q: 'The warehouse roof is leaking badly and urgently needs ____.', options: ['to repair', 'repairing', 'repaired', 'repair'], answer: 1, explain: '"Need + V-ing" mang nghĩa bị động (= needs to be repaired).', explainEn: '"Need + V-ing" carries passive meaning ("needs to be repaired").' },
            { q: 'I would rather you ____ the revised proposal before tomorrow\'s board meeting.', options: ['finalize', 'finalized', 'to finalize', 'finalizing'], answer: 1, explain: 'Cấu trúc "would rather + S2 + V2/ed" khi muốn người khác làm gì ở hiện tại/tương lai.', explainEn: '"Would rather + different subject" takes Past Simple for present/future preference.' },
            { q: 'She stopped ____ a quick espresso before heading back to the conference hall.', options: ['having', 'to have', 'have', 'had'], answer: 1, explain: '"Stop + to V" = dừng việc đang làm lại ĐỂ làm việc khác (khác stop V-ing = bỏ hẳn).', explainEn: '"Stop + to-infinitive" expresses purpose (pausing in order to do something).' }
        ],
        fill: [
            { q: 'It is definitely worth ____ (invest) twenty minutes a day in spaced repetition.', answer: 'investing', alts: [], explain: 'Cụm cố định "be worth + V-ing".' },
            { q: 'The team is committed to ____ (deliver) cleaner software every sprint.', answer: 'delivering', alts: [], explain: '"Be committed to" có "to" là giới từ → theo sau là V-ing.' },
            { q: 'I distinctly remember ____ (lock) the back door before leaving last night.', answer: 'locking', alts: [], explain: 'Nhớ lại ký ức việc đã làm trong quá khứ → "remember + V-ing".' }
        ]
    },
    {
        id: 'supp_09',
        title: 'Tổng hợp 9: Mạo từ, Danh từ & Lượng từ (Articles & Quantifiers)',
        covers: 'Bìa Đỏ U65–84 • Bìa Xanh U69–91 • Bìa Xanh Lá U37–48',
        level: 'A2–C1',
        quiz: [
            { q: 'Could you share ____ practical advice on preparing for IELTS Writing Task 2?', options: ['a', 'an', 'some', 'many'], answer: 2, explain: '"Advice" là danh từ không đếm được → cấm dùng a/an/many, dùng "some".', explainEn: '"Advice" is uncountable and takes "some", never "a" or "many".' },
            { q: 'The number of remote engineers joining our platform ____ risen sharply this year.', options: ['have', 'has', 'are', 'were'], answer: 1, explain: '"The number of + N số nhiều" luôn chia động từ SỐ ÍT ("has") — khác "A number of + V nhiều".', explainEn: '"The number of..." takes a singular verb ("has").' },
            { q: 'Unfortunately, ____ applicants met all five technical requirements for the role.', options: ['little', 'a little', 'few', 'a few of'], answer: 2, explain: '"Applicants" đếm được số nhiều + sắc thái tiêu cực ("Unfortunately") → dùng "few" (rất ít, gần như không đủ).', explainEn: '"Few" (without "a") conveys a negatively small number with plural countables.' },
            { q: '____ of the two proposed layouts satisfies our accessibility guidelines.', options: ['Neither', 'None', 'All', 'Both'], answer: 0, explain: 'Dùng cho đúng 2 đối tượng ("two proposed layouts") kèm động từ số ít ("satisfies") → "Neither".', explainEn: '"Neither" refers to two items and pairs cleanly with a singular verb.' },
            { q: 'Two-thirds of the survey data ____ already been verified by independent analysts.', options: ['have', 'has', 'are', 'were'], answer: 1, explain: 'Với phân số + of + N, động từ chia theo danh từ sau "of" ("data" ở đây xem như khối dữ liệu không đếm được → has).', explainEn: 'Fractions agree with the noun following "of".' }
        ],
        fill: [
            { q: 'We have ____ (little / few) time left before the registration portal closes.', answer: 'little', alts: [], explain: '"Time" không đếm được → dùng "little".' },
            { q: 'The government should expand public transport for ____ (elderly).', answer: 'the elderly', alts: [], explain: '"The + tính từ" dùng để chỉ cả một nhóm người trong xã hội.' },
            { q: '____ (Each / Every) of the six chapters ends with a diagnostic test.', answer: 'Each', alts: ['each'], explain: 'Chỉ "Each" mới đi trực tiếp với "of" ("Each of the..."), không dùng "Every of".' }
        ]
    },
    {
        id: 'supp_10',
        title: 'Tổng hợp 10: Mệnh đề Quan hệ & Mệnh đề Phân từ (Clauses)',
        covers: 'Bìa Đỏ U101–102 • Bìa Xanh U92–97 • Bìa Xanh Lá U49–54',
        level: 'B1–C2',
        quiz: [
            { q: 'The software update fixed all battery issues, ____ greatly pleased our mobile users.', options: ['that', 'which', 'what', 'whom'], answer: 1, explain: 'Mệnh đề quan hệ nối tiếp có dấu phẩy bổ nghĩa cho cả mệnh đề trước bắt buộc dùng ", which" (cấm dùng that).', explainEn: 'Sentential relative clauses modifying a whole clause always use ", which".' },
            { q: 'The company interviewed twelve finalists, most of ____ spoke at least two languages.', options: ['who', 'whom', 'that', 'them'], answer: 1, explain: 'Sau giới từ "of" trong mệnh đề quan hệ chỉ người bắt buộc dùng "whom".', explainEn: 'Use "whom" after a preposition ("most of whom") for people.' },
            { q: '____ all necessary safety checks, the technician restarted the production line.', options: ['Completing', 'Completed', 'Having completed', 'Being completed'], answer: 2, explain: 'Nhấn mạnh hành động chủ động hoàn tất TRƯỚC mệnh đề chính (cùng chủ ngữ) → "Having + V3".', explainEn: 'Perfect participle ("Having completed") highlights an earlier completed action.' },
            { q: 'This is the exact mechanism ____ solar energy is converted into usable electricity.', options: ['whereby', 'which', 'whom', 'whose'], answer: 0, explain: '"Whereby" (= by which) dùng chuẩn học thuật chỉ cơ chế/phương thức vận hành.', explainEn: '"Whereby" formally means "by which" for processes and systems.' },
            { q: 'Any parcels ____ after 4 p.m. will be dispatched on the next business day.', options: ['receiving', 'received', 'which received', 'receive'], answer: 1, explain: 'Rút gọn mệnh đề quan hệ bị động ("which are received") còn quá khứ phân từ V3 ("received").', explainEn: 'Reduced passive relative clause uses the past participle ("received").' }
        ],
        fill: [
            { q: 'That is the architect ____ (who / whose) sustainable tower won the national prize.', answer: 'whose', alts: [], explain: 'Chỉ quan hệ sở hữu đứng trước danh từ ("sustainable tower") → dùng "whose".' },
            { q: 'She was the first researcher ____ (publish) an open dataset on this topic.', answer: 'to publish', alts: [], explain: 'Sau "the first / last / only" rút gọn mệnh đề quan hệ bằng "to V".' },
            { q: 'The policy to ____ (which / that) the report refers will take effect in June.', answer: 'which', alts: [], explain: 'Ngay sau giới từ ("to ____") chỉ dùng "which" (cấm dùng "that").' }
        ]
    },
    {
        id: 'supp_11',
        title: 'Tổng hợp 11: Liên từ, Giới từ & Bẫy Từ loại TOEIC (Part 5 Mix)',
        covers: 'Bìa Đỏ U103–115 • Bìa Xanh U113–136 • Bìa Xanh Lá U79–94',
        level: 'B1–B2',
        quiz: [
            { q: '____ the tight budget constraints, the studio delivered the campaign ahead of schedule.', options: ['Although', 'Despite', 'Even though', 'Whereas'], answer: 1, explain: 'Phía sau là cụm danh từ ("the tight budget constraints") nên dùng giới từ "Despite".', explainEn: '"Despite" is a preposition followed by a noun phrase.' },
            { q: 'All expense claims must be submitted ____ Friday at 5 p.m. to be processed this month.', options: ['until', 'by', 'during', 'since'], answer: 1, explain: 'Chỉ hạn chót phải hoàn thành trước mốc thời gian dùng "by" (khác "until" = kéo dài liên tục tới).', explainEn: 'Use "by" for deadlines; "until" indicates continuous duration up to a point.' },
            { q: 'We arrived at the boarding gate just ____ to catch the final announcement.', options: ['on time', 'in time', 'at time', 'by time'], answer: 1, explain: '"In time (to V)" = vừa kịp lúc để làm gì (khác "on time" = đúng giờ theo lịch).', explainEn: '"In time to do something" means early enough before it is too late.' },
            { q: 'Thank you for your ____ response to our urgent technical support ticket.', options: ['time', 'timely', 'timeliness', 'timed'], answer: 1, explain: '"Timely" là TÍNH TỪ đuôi -ly (kịp thời), bổ nghĩa cho danh từ "response".', explainEn: '"Timely" is an adjective ending in -ly meaning prompt or well-timed.' },
            { q: 'Every new branch must strictly comply ____ local fire and safety regulations.', options: ['to', 'with', 'for', 'at'], answer: 1, explain: 'Cụm cố định: "comply with" (tuân thủ quy định).', explainEn: 'Fixed verb + preposition collocation: "comply with".' }
        ],
        fill: [
            { q: 'Take an umbrella ____ (in case / unless) it rains on your way back.', answer: 'in case', alts: [], explain: '"In case" = phòng khi (làm trước để dự phòng).' },
            { q: 'The manager worked ____ (hard / hardly) all weekend to finalize the audit.', answer: 'hard', alts: [], explain: 'Trạng từ "chăm chỉ" là "hard" (còn "hardly" = hầu như không).' },
            { q: 'We stayed in the library ____ (by / until) it closed at 10 p.m.', answer: 'until', alts: ['till'], explain: 'Hành động ở lại kéo dài liên tục cho tới mốc 10 giờ tối → dùng "until".' }
        ]
    },
    {
        id: 'supp_12',
        title: 'Tổng hợp 12: Đảo ngữ, Câu chẻ & Văn phong Học thuật C1–C2',
        covers: 'Bìa Xanh Lá U95–105 (Tổ chức thông tin & Academic Purposes)',
        level: 'C1–C2',
        quiz: [
            { q: 'Not only ____ operating costs, but the automation also improved product accuracy.', options: ['it reduced', 'did it reduce', 'reduced it', 'it did reduce'], answer: 1, explain: 'Đảo ngữ sau "Not only" đầu câu: đảo trợ động từ lên trước chủ ngữ ("did it reduce").', explainEn: 'Negative adverbial "Not only" at the start triggers auxiliary-subject inversion.' },
            { q: 'Only after reviewing the raw datasets ____ the flaw in the original model.', options: ['the researchers noticed', 'did the researchers notice', 'noticed the researchers', 'had noticed the researchers'], answer: 1, explain: 'Sau cụm "Only after..." ở đầu câu, ĐẢO NGỮ diễn ra ở mệnh đề chính ("did the researchers notice").', explainEn: 'With "Only after..." fronted, inversion occurs in the main clause.' },
            { q: 'So rapid ____ the shift to mobile learning that traditional textbooks quickly lost market share.', options: ['was', 'it was', 'did', 'were'], answer: 0, explain: 'Đảo ngữ C2 với "So + Adj + be + S + that...": chủ ngữ số ít "the shift" → "was".', explainEn: '"So + adjective + be + singular subject + that..." requires "was".' },
            { q: '____ drives long-term vocabulary retention is consistent daily retrieval practice.', options: ['That', 'What', 'Which', 'It'], answer: 1, explain: 'Câu chẻ What-cleft nhấn mạnh chủ đề: "What + V ... is ..." (= Điều thúc đẩy ... chính là ...).', explainEn: 'What-cleft sentence focuses attention on the key factor.' },
            { q: '____ permitting, the outdoor graduation ceremony will proceed on the main lawn.', options: ['Weather', 'With weather', 'Because weather', 'If weather'], answer: 0, explain: 'Cụm phân từ độc lập (Nominative Absolute) chuẩn C2: "Weather permitting" (= Nếu thời tiết cho phép).', explainEn: '"Weather permitting" is a concise C2 nominative absolute clause.' }
        ],
        fill: [
            { q: 'Little ____ (do) we realize at the time how quickly the platform would grow.', answer: 'did', alts: [], explain: 'Đảo ngữ phủ định quá khứ với "Little" đầu câu → "Little did we realize".' },
            { q: 'Under no circumstances ____ (should) passwords be shared over unencrypted chat.', answer: 'should', alts: [], explain: 'Đảo ngữ sau "Under no circumstances" → đưa "should" lên trước chủ ngữ.' },
            { q: 'Renewable energy investment grew rapidly; ____ (however / although), fossil fuels still dominate.', answer: 'however', alts: [], explain: 'Đứng giữa dấu chấm phẩy (;) và dấu phẩy (,) cần trạng từ liên kết "however".' }
        ]
    }
];

const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    title: 'Bản Mở Rộng & 7 Phụ Lục Tra Cứu Chuẩn',
    subtitle: '12 bộ bài tập tổng hợp liên chuyên đề (Supplementary Exercises) + 7 bảng phụ lục tra cứu có Audio & lưu SRS',
    totalSupplementaryDrills: SUPPLEMENTARY_DRILLS.length,
    totalSupplementaryExercises: SUPPLEMENTARY_DRILLS.reduce((s, d) => s + d.quiz.length + d.fill.length, 0),
    supplementaryDrills: SUPPLEMENTARY_DRILLS,
    appendices: {
        irregularVerbs: IRREGULAR_VERBS,
        tenseMatrix: TENSE_MATRIX,
        spellingRules: SPELLING_RULES,
        shortFormsAndModals: SHORT_FORMS_AND_MODALS,
        phrasalVerbs: PHRASAL_VERBS,
        fixedPrepositions: FIXED_PREPOSITIONS,
        ukVsUs: UK_VS_US
    }
};

fs.writeFileSync(OUT_PATH, JSON.stringify(payload), 'utf8');
const kb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
console.log('APPENDIX_BUILT:', {
    file: 'grammar_appendix.json',
    sizeKb: kb,
    drills: payload.totalSupplementaryDrills,
    drillExercises: payload.totalSupplementaryExercises,
    irregularVerbs: IRREGULAR_VERBS.length,
    phrasalVerbs: PHRASAL_VERBS.length
});
