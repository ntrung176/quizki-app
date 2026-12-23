/**
 * Canonical 3-Book 365-Unit English Grammar Syllabus Blueprint for QuizKi
 * -----------------------------------------------------------------------
 * Follows the world-standard progressive unit architecture:
 *  - Book 1 (Red   / A1-B1): 115 Units across 21 Sections (Elementary Foundation)
 *  - Book 2 (Blue  / B1-B2): 145 Units across 16 Sections (Intermediate Practical)
 *  - Book 3 (Green / C1-C2): 105 Units across 15 Sections (Advanced + 5 Academic Purpose Units)
 *
 * NOTE: Only standard grammatical topic progression is used as the syllabus map.
 * All explanations, formulas, Vietnamese traps, examples, and exercises are 100% original QuizKi content.
 */

export const BOOKS_SYLLABUS = [
    {
        id: 'red',
        file: 'grammar_red.json',
        code: 'Tập 1 • Bìa Đỏ',
        title: 'Nền tảng Cơ bản (A1 – B1)',
        subtitle: '115 bài học nền tảng từng bước cho người mất gốc và sơ cấp — chia nhỏ dễ hiểu, chắc gốc 100%',
        level: 'A1–B1',
        badge: 'Cơ bản • 115 Unit',
        accent: 'rose',
        sections: [
            {
                id: 'red_s01', title: '1. Thì Hiện tại (Present)', level: 'A1',
                units: [
                    [1, 'am / is / are', 'Động từ To Be ở hiện tại (Khẳng định & Phủ định)', 'A1'],
                    [2, 'am / is / are (questions)', 'Câu hỏi với động từ To Be (am / is / are)', 'A1'],
                    [3, 'I am doing (present continuous)', 'Thì Hiện tại tiếp diễn (Khẳng định & Phủ định)', 'A1'],
                    [4, 'are you doing? (present continuous questions)', 'Câu hỏi thì Hiện tại tiếp diễn', 'A1'],
                    [5, 'I do / work / like etc. (present simple)', 'Thì Hiện tại đơn (Khẳng định & thêm -s/-es)', 'A1'],
                    [6, 'I don\'t ... (present simple negative)', 'Câu phủ định thì Hiện tại đơn (don\'t / doesn\'t)', 'A1'],
                    [7, 'Do you ... ? (present simple questions)', 'Câu hỏi thì Hiện tại đơn (Do / Does)', 'A1'],
                    [8, 'I am doing and I do', 'Phân biệt Hiện tại tiếp diễn & Hiện tại đơn', 'A1'],
                    [9, 'I have ... and I\'ve got ...', 'Cách dùng Have và Have got (Sở hữu & đặc điểm)', 'A1']
                ]
            },
            {
                id: 'red_s02', title: '2. Thì Quá khứ (Past)', level: 'A1',
                units: [
                    [10, 'was / were', 'Động từ To Be ở quá khứ (was / were)', 'A1'],
                    [11, 'worked / got / went etc. (past simple)', 'Thì Quá khứ đơn (Động từ có quy tắc & bất quy tắc)', 'A1'],
                    [12, 'I didn\'t ... Did you ... ?', 'Phủ định & Câu hỏi thì Quá khứ đơn', 'A1'],
                    [13, 'I was doing (past continuous)', 'Thì Quá khứ tiếp diễn (was/were + V-ing)', 'A2'],
                    [14, 'I was doing and I did', 'Phân biệt Quá khứ tiếp diễn & Quá khứ đơn (when/while)', 'A2']
                ]
            },
            {
                id: 'red_s03', title: '3. Thì Hiện tại Hoàn thành (Present Perfect)', level: 'A2',
                units: [
                    [15, 'I have done (present perfect 1)', 'Thì Hiện tại hoàn thành (Khái niệm & Công thức)', 'A2'],
                    [16, 'I\'ve just ... / already ... / yet (present perfect 2)', 'Hiện tại hoàn thành với just, already, yet', 'A2'],
                    [17, 'Have you ever ... ? (present perfect 3)', 'Hỏi trải nghiệm với ever, never, been vs gone', 'A2'],
                    [18, 'How long have you ... ? (present perfect 4)', 'Hỏi thời lượng kéo dài tới hiện tại (How long)', 'A2'],
                    [19, 'for, since and ago', 'Phân biệt for, since và ago', 'A2'],
                    [20, 'I have done and I did', 'Phân biệt Hiện tại hoàn thành & Quá khứ đơn', 'A2']
                ]
            },
            {
                id: 'red_s04', title: '4. Câu Bị động (Passive)', level: 'A2',
                units: [
                    [21, 'is done / was done (passive 1)', 'Câu bị động Hiện tại đơn & Quá khứ đơn', 'A2'],
                    [22, 'is being done / has been done (passive 2)', 'Câu bị động Tiếp diễn & Hiện tại hoàn thành', 'A2']
                ]
            },
            {
                id: 'red_s05', title: '5. Dạng Động từ (Verb Forms)', level: 'A1',
                units: [
                    [23, 'be / have / do in present and past tenses', 'Tổng hợp 3 trợ động từ be, have, do ở hiện tại & quá khứ', 'A1'],
                    [24, 'Regular and irregular verbs', 'Động từ có quy tắc (-ed) & Động từ bất quy tắc', 'A1']
                ]
            },
            {
                id: 'red_s06', title: '6. Thì Tương lai (Future)', level: 'A2',
                units: [
                    [25, 'What are you doing tomorrow?', 'Hiện tại tiếp diễn & Hiện tại đơn nói về tương lai', 'A2'],
                    [26, 'I\'m going to ...', 'Cấu trúc Be going to (Dự định & Dự đoán có căn cứ)', 'A2'],
                    [27, 'will / shall 1', 'Tương lai đơn với will / shall (Dự đoán & Quyết định tức thì)', 'A2'],
                    [28, 'will / shall 2', 'Lời hứa, đề nghị & yêu cầu với will / Shall I / Shall we', 'A2']
                ]
            },
            {
                id: 'red_s07', title: '7. Động từ Khuyết thiếu & Mệnh lệnh (Modals & Imperative)', level: 'A2',
                units: [
                    [29, 'might', 'Cách dùng might / might not (Khả năng có thể xảy ra)', 'A2'],
                    [30, 'can and could', 'Khả năng & Yêu cầu lịch sự với can và could', 'A1'],
                    [31, 'must / mustn\'t / don\'t need to', 'Phân biệt must, mustn\'t (cấm) và don\'t need to (không cần)', 'A2'],
                    [32, 'should', 'Lời khuyên & góp ý với should / shouldn\'t', 'A2'],
                    [33, 'I have to ...', 'Nghĩa vụ bắt buộc với have to / had to / don\'t have to', 'A2'],
                    [34, 'Would you like ... ? I\'d like ...', 'Lời mời & gọi món lịch sự với Would you like / I\'d like', 'A1'],
                    [35, 'Do this! Don\'t do that! Let\'s do this!', 'Câu mệnh lệnh & Đề nghị cùng làm (Imperatives & Let\'s)', 'A1'],
                    [36, 'I used to ...', 'Thói quen trong quá khứ đã chấm dứt với used to + V', 'A2']
                ]
            },
            {
                id: 'red_s08', title: '8. Cấu trúc There & It', level: 'A1',
                units: [
                    [37, 'there is / there are', 'Cấu trúc There is / There are (Mô tả tồn tại)', 'A1'],
                    [38, 'there was/were / there has/have been / there will be', 'There ở các thì quá khứ, hoàn thành và tương lai', 'A2'],
                    [39, 'It ...', 'Chủ ngữ giả It (Thời gian, thời tiết, khoảng cách, nhận xét)', 'A1']
                ]
            },
            {
                id: 'red_s09', title: '9. Trợ động từ & Câu đồng tình (Auxiliary Verbs)', level: 'A2',
                units: [
                    [40, 'I am, I don\'t etc.', 'Trả lời ngắn & tránh lặp động từ bằng trợ động từ', 'A2'],
                    [41, 'Have you? Are you? Don\'t you? etc.', 'Câu hỏi phản hồi bày tỏ sự ngạc nhiên & Question tags cơ bản', 'A2'],
                    [42, 'too / either / so am I / neither do I', 'Cấu trúc đồng tình khẳng định & phủ định', 'A2'],
                    [43, 'isn\'t, haven\'t, don\'t etc. (negatives)', 'Tổng hợp cách tạo câu phủ định chuẩn', 'A1']
                ]
            },
            {
                id: 'red_s10', title: '10. Câu hỏi (Questions)', level: 'A2',
                units: [
                    [44, 'is it ... ? have you ... ? do they ... ? (questions 1)', 'Trật tự đảo trợ động từ trong câu hỏi chuẩn', 'A1'],
                    [45, 'Who saw you? Who did you see? (questions 2)', 'Phân biệt Câu hỏi Chủ ngữ & Câu hỏi Tân ngữ', 'A2'],
                    [46, 'Who is she talking to? What is it like? (questions 3)', 'Câu hỏi có giới từ ở cuối câu & What is ... like?', 'A2'],
                    [47, 'What ... ? Which ... ? How ... ?', 'Phân biệt từ để hỏi What, Which và How (+ adj/adv)', 'A1'],
                    [48, 'How long does it take ... ?', 'Cấu trúc hỏi & trả lời mất bao lâu (It takes ...)', 'A2'],
                    [49, 'Do you know where ... ? I don\'t know what ...', 'Câu hỏi gián tiếp lịch sự (Embedded questions)', 'B1']
                ]
            },
            {
                id: 'red_s11', title: '11. Câu tường thuật (Reported Speech)', level: 'B1',
                units: [
                    [50, 'She said that ... He told me that ...', 'Câu tường thuật cơ bản & phân biệt say vs tell', 'B1']
                ]
            },
            {
                id: 'red_s12', title: '12. Động từ -ing và to V', level: 'A2',
                units: [
                    [51, 'work / working / go / going / do / doing', 'Tổng quan 3 dạng động từ: V-bare, to V và V-ing', 'A2'],
                    [52, 'to ... (I want to do) and -ing (I enjoy doing)', 'Nhóm động từ đi với to V vs đi với V-ing', 'A2'],
                    [53, 'I want you to ... / I told you to ...', 'Cấu trúc V + Tân ngữ + to V & make/let + O + V-bare', 'B1'],
                    [54, 'I went to the shop to ...', 'Dùng to V và for + N để chỉ mục đích', 'A2']
                ]
            },
            {
                id: 'red_s13', title: '13. Cụm từ với Go, Get, Do, Make, Have', level: 'A2',
                units: [
                    [55, 'go to ... / go on ... / go for ... / go -ing', 'Các mẫu kết hợp thông dụng với động từ Go', 'A1'],
                    [56, 'get (get a letter / get hungry / get to)', 'Các nghĩa phổ biến nhất của động từ Get', 'A2'],
                    [57, 'do and make', 'Phân biệt cụm từ cố định với Do và Make', 'A2'],
                    [58, 'have (have breakfast / have a shower / have a look)', 'Các cụm động từ sinh hoạt với Have', 'A1']
                ]
            },
            {
                id: 'red_s14', title: '14. Đại từ & Sở hữu (Pronouns & Possessives)', level: 'A1',
                units: [
                    [59, 'I/me, he/him, they/them etc.', 'Đại từ chủ ngữ & Đại từ tân ngữ', 'A1'],
                    [60, 'my / his / their etc.', 'Tính từ sở hữu đứng trước danh từ', 'A1'],
                    [61, 'Whose is this? It\'s mine / yours / hers', 'Hỏi sở hữu Whose & Đại từ sở hữu (mine, yours...)', 'A1'],
                    [62, 'I / me / my / mine (review)', 'Bảng tổng hợp & thực hành phân biệt 4 cột đại từ', 'A2'],
                    [63, 'myself / yourself / themselves etc.', 'Đại từ phản thân & cụm by oneself', 'A2'],
                    [64, '-\'s (Kate\'s camera / my brother\'s car)', 'Sở hữu cách (\'s, s\') và cấu trúc of', 'A1']
                ]
            },
            {
                id: 'red_s15', title: '15. Mạo từ & Danh từ (A and The)', level: 'A2',
                units: [
                    [65, 'a / an ...', 'Mạo từ không xác định a / an', 'A1'],
                    [66, 'train(s) / bus(es) (singular and plural)', 'Danh từ số ít, số nhiều có quy tắc & bất quy tắc', 'A1'],
                    [67, 'a bottle / some water (countable / uncountable 1)', 'Danh từ đếm được & không đếm được (Phần 1)', 'A2'],
                    [68, 'a cake / some cake (countable / uncountable 2)', 'Danh từ vừa đếm được vừa không đếm được (Phần 2)', 'A2'],
                    [69, 'a / an and the', 'Phân biệt a/an (nhắc lần đầu) và the (đã xác định)', 'A1'],
                    [70, 'the ...', 'Các trường hợp bắt buộc dùng mạo từ The', 'A2'],
                    [71, 'go to work / go home / go to the cinema', 'Cụm địa điểm có "the" vs không có "the"', 'A2'],
                    [72, 'I like music / I hate exams', 'Không dùng "the" khi nói chung chung (Zero article)', 'A2'],
                    [73, 'the ... (names of places)', 'Dùng hay bỏ "the" trước tên quốc gia, sông, núi, đường phố', 'A2']
                ]
            },
            {
                id: 'red_s16', title: '16. Từ hạn định & Lượng từ (Determiners & Pronouns)', level: 'A2',
                units: [
                    [74, 'this / that / these / those', 'Đại từ & tính từ chỉ định (gần/xa, số ít/số nhiều)', 'A1'],
                    [75, 'one / ones', 'Dùng one / ones để tránh lặp lại danh từ đếm được', 'A2'],
                    [76, 'some and any', 'Phân biệt some và any trong câu khẳng định, phủ định, câu hỏi', 'A1'],
                    [77, 'not + any / no / none', 'Cách diễn đạt "không có chút nào" với no, none, not any', 'A2'],
                    [78, 'not + anybody / anyone / anything & nobody / nothing', 'Đại từ bất định phủ định (tránh lỗi phủ định kép)', 'A2'],
                    [79, 'somebody / anything / nowhere etc.', 'Hệ thống đại từ bất định some-/any-/no-/every-', 'A2'],
                    [80, 'every and all', 'Phân biệt every (+ N số ít) và all (+ N số nhiều/không đếm được)', 'A2'],
                    [81, 'all / most / some / any / no / none', 'Cấu trúc Lượng từ + N vs Lượng từ + of the + N', 'A2'],
                    [82, 'both / either / neither', 'Cách dùng both, either, neither cho 2 đối tượng', 'B1'],
                    [83, 'a lot / much / many', 'Lượng từ chỉ số lượng lớn (a lot of, much, many)', 'A1'],
                    [84, '(a) little / (a) few', 'Phân biệt little/a little và few/a few', 'A2']
                ]
            },
            {
                id: 'red_s17', title: '17. Tính từ & Trạng từ (Adjectives & Adverbs)', level: 'A2',
                units: [
                    [85, 'old / nice / interesting etc. (adjectives)', 'Vị trí tính từ trước danh từ & sau động từ liên kết', 'A1'],
                    [86, 'quickly / badly / suddenly etc. (adverbs)', 'Trạng từ cách thức (-ly) & bất quy tắc (well, fast, hard)', 'A2'],
                    [87, 'old / older, expensive / more expensive (comparatives 1)', 'Quy tắc tạo dạng tính từ so sánh hơn', 'A2'],
                    [88, 'older than ... / more expensive than ... (comparatives 2)', 'Cấu trúc câu so sánh hơn & nhấn mạnh (much / a bit)', 'A2'],
                    [89, 'not as ... as', 'So sánh bằng & không bằng với (not) as ... as', 'A2'],
                    [90, 'the oldest / the most expensive (superlatives)', 'Câu so sánh nhất (the -est / the most ...)', 'A2'],
                    [91, 'enough', 'Vị trí của enough (enough + N vs adj/adv + enough)', 'A2'],
                    [92, 'too', 'Cấu trúc too + adj/adv (+ for sb) + to V & too much/many', 'A2']
                ]
            },
            {
                id: 'red_s18', title: '18. Trật tự Từ (Word Order)', level: 'A2',
                units: [
                    [93, 'He speaks English very well (word order 1)', 'Trật tự chuẩn: Động từ + Tân ngữ + Nơi chốn + Thời gian', 'A2'],
                    [94, 'always / usually / often etc. (word order 2)', 'Vị trí trạng từ tần suất với động từ thường và to be', 'A1'],
                    [95, 'still / yet / already', 'Phân biệt sắc thái & vị trí của still, yet, already', 'A2'],
                    [96, 'Give me that book! Give it to me!', 'Động từ có 2 tân ngữ (V + sb + sth vs V + sth + to/for sb)', 'A2']
                ]
            },
            {
                id: 'red_s19', title: '19. Liên từ & Mệnh đề (Conjunctions & Clauses)', level: 'B1',
                units: [
                    [97, 'and / but / or / so / because', '5 liên từ nối câu nền tảng', 'A1'],
                    [98, 'When ...', 'Mệnh đề thời gian với when, before, after, until (dùng HTĐ cho tương lai)', 'A2'],
                    [99, 'If we go ... If you see ... etc.', 'Câu điều kiện loại 1 (Khả năng có thật ở hiện tại/tương lai)', 'A2'],
                    [100, 'If I had ... If we went ... etc.', 'Câu điều kiện loại 2 (Giả định không có thật ở hiện tại)', 'B1'],
                    [101, 'a person who ... a thing that/which ... (relative clauses 1)', 'Mệnh đề quan hệ cơ bản với who, which, that', 'B1'],
                    [102, 'the people we met / the hotel you stayed at (relative clauses 2)', 'Lược bỏ đại từ quan hệ làm tân ngữ & giới từ cuối mệnh đề', 'B1']
                ]
            },
            {
                id: 'red_s20', title: '20. Giới từ (Prepositions)', level: 'A2',
                units: [
                    [103, 'at 8 o\'clock / on Monday / in April', 'Giới từ chỉ thời gian cốt lõi: at, on, in', 'A1'],
                    [104, 'from ... to / until / since / for', 'Giới từ chỉ khoảng thời gian & mốc kết thúc', 'A2'],
                    [105, 'before / after / during / while', 'Phân biệt during + N và while + S + V', 'A2'],
                    [106, 'in / at / on (places 1)', 'Giới từ chỉ vị trí & không gian (Phần 1)', 'A1'],
                    [107, 'in / at / on (places 2)', 'Cụm địa điểm cố định với in, at, on (Phần 2)', 'A2'],
                    [108, 'to / in / at (places 3)', 'Phân biệt giới từ hướng đi (to) và vị trí đứng yên (in/at)', 'A2'],
                    [109, 'under / behind / opposite etc.', 'Giới từ chỉ vị trí tương đối quanh vật thể', 'A1'],
                    [110, 'up / over / through / across etc.', 'Giới từ chỉ hướng di chuyển & chuyển động', 'A2'],
                    [111, 'on / at / by / with / about', 'Các cụm cố định hay gặp với on, at, by, with, about', 'A2'],
                    [112, 'afraid of ... / good at ... / of/at/for + -ing', 'Tính từ + Giới từ cố định (+ N / V-ing)', 'B1'],
                    [113, 'listen to ... / look at ... etc. (verb + preposition)', 'Động từ + Giới từ cố định thường gặp', 'B1']
                ]
            },
            {
                id: 'red_s21', title: '21. Cụm Động từ (Phrasal Verbs)', level: 'B1',
                units: [
                    [114, 'go in / fall off / run away etc. (phrasal verbs 1)', 'Cụm động từ cơ bản không có tân ngữ', 'A2'],
                    [115, 'put on your shoes / put your shoes on (phrasal verbs 2)', 'Cụm động từ tách được & vị trí đại từ tân ngữ (put them on)', 'B1']
                ]
            }
        ]
    },
    {
        id: 'blue',
        file: 'grammar_blue.json',
        code: 'Tập 2 • Bìa Xanh Dương',
        title: 'Trung cấp Thực chiến (B1 – B2)',
        subtitle: '145 bài học cốt lõi phủ trọn ngữ pháp giao tiếp độc lập, TOEIC 650–900 và IELTS Band 6.0–7.5',
        level: 'B1–B2',
        badge: 'Trung cấp • 145 Unit',
        accent: 'sky',
        sections: [
            {
                id: 'blue_s01', title: '1. Hiện tại & Quá khứ (Present & Past)', level: 'B1',
                units: [
                    [1, 'Present continuous (I am doing)', 'Hiện tại tiếp diễn: tình huống tạm thời & xu hướng đang thay đổi', 'B1'],
                    [2, 'Present simple (I do)', 'Hiện tại đơn: tần suất, lịch trình & sự thật khoa học', 'B1'],
                    [3, 'Present continuous and present simple 1', 'Phân biệt hành động đang xảy ra vs sự việc thường xuyên & always + V-ing', 'B1'],
                    [4, 'Present continuous and present simple 2', 'Động từ trạng thái (stative verbs) & nhóm động từ 2 nghĩa (think, have, see)', 'B1'],
                    [5, 'Past simple (I did)', 'Quá khứ đơn: chuỗi sự kiện quá khứ đã chấm dứt', 'B1'],
                    [6, 'Past continuous (I was doing)', 'Quá khứ tiếp diễn: bối cảnh câu chuyện & hành động chen ngang', 'B1']
                ]
            },
            {
                id: 'blue_s02', title: '2. Hiện tại Hoàn thành & Quá khứ (Present Perfect & Past)', level: 'B1',
                units: [
                    [7, 'Present perfect 1 (I have done)', 'Hiện tại hoàn thành: tin mới & kết quả còn ảnh hưởng hiện tại', 'B1'],
                    [8, 'Present perfect 2 (I have done)', 'Hiện tại hoàn thành với today, this week, It\'s the first time...', 'B1'],
                    [9, 'Present perfect continuous (I have been doing)', 'Hiện tại hoàn thành tiếp diễn: nhấn mạnh quá trình vừa diễn ra', 'B1'],
                    [10, 'Present perfect continuous and simple', 'Phân biệt HTHT Tiếp diễn (quá trình) vs HTHT Đơn (kết quả/số lượng)', 'B2'],
                    [11, 'How long have you (been) ... ?', 'Dùng HTHT / HTHT Tiếp diễn cho trạng thái kéo dài tới nay', 'B1'],
                    [12, 'for and since / when ... ? and how long ... ?', 'Phân biệt câu hỏi When (QKĐ) vs How long (HTHT) và for/since', 'B1'],
                    [13, 'Present perfect and past 1', 'Khi nào bắt buộc dùng QKĐ thay vì HTHT (mốc thời gian đã đóng)', 'B1'],
                    [14, 'Present perfect and past 2', 'So sánh sâu QKĐ & HTHT trong văn kể chuyện và báo chí', 'B2'],
                    [15, 'Past perfect (I had done)', 'Quá khứ hoàn thành: hành động xảy ra trước một mốc quá khứ khác', 'B1'],
                    [16, 'Past perfect continuous (I had been doing)', 'Quá khứ hoàn thành tiếp diễn: quá trình kéo dài trước mốc quá khứ', 'B2'],
                    [17, 'have and have got', 'Phân biệt sắc thái Anh–Mỹ và cách chia have vs have got', 'B1'],
                    [18, 'used to (do)', 'Thói quen/trạng thái quá khứ với used to (phân biệt với be used to)', 'B1']
                ]
            },
            {
                id: 'blue_s03', title: '3. Thì Tương lai (Future)', level: 'B1',
                units: [
                    [19, 'Present tenses for the future', 'Hiện tại tiếp diễn (lịch hẹn) vs Hiện tại đơn (lịch tàu xe/chương trình)', 'B1'],
                    [20, 'I\'m going to (do)', 'Be going to cho dự định trước & dự đoán từ dấu hiệu hiện tại', 'B1'],
                    [21, 'will / shall 1', 'Will cho quyết định ngay lúc nói, lời hứa, đề nghị & yêu cầu', 'B1'],
                    [22, 'will / shall 2', 'Will cho dự đoán tương lai với probably, I expect, I\'m sure', 'B1'],
                    [23, 'I will and I\'m going to', 'So sánh sắc thái quyết định tức thì (will) vs dự định sẵn (be going to)', 'B1'],
                    [24, 'will be doing and will have done', 'Tương lai tiếp diễn & Tương lai hoàn thành (by + mốc tương lai)', 'B2'],
                    [25, 'When I do / When I\'ve done / If and when', 'Dùng HTĐ / HTHT trong mệnh đề thời gian & điều kiện chỉ tương lai', 'B1']
                ]
            },
            {
                id: 'blue_s04', title: '4. Động từ Khuyết thiếu (Modals)', level: 'B2',
                units: [
                    [26, 'can, could and (be) able to', 'Phân biệt could vs was/were able to (thành công trong tình huống cụ thể)', 'B2'],
                    [27, 'could (do) and could have (done)', 'Khả năng có thể làm & tiếc nuối lẽ ra đã có thể làm (could have V3)', 'B2'],
                    [28, 'must and can\'t (deduction)', 'Suy luận logic chắc chắn đúng (must) và chắc chắn sai (can\'t)', 'B2'],
                    [29, 'may and might 1', 'Suy đoán khả năng hiện tại & quá khứ (may/might have V3)', 'B2'],
                    [30, 'may and might 2', 'Khả năng tương lai & cấu trúc may/might as well', 'B2'],
                    [31, 'have to and must', 'So sánh nghĩa vụ chủ quan (must) vs quy định khách quan (have to)', 'B1'],
                    [32, 'must / mustn\'t / needn\'t', 'Phân biệt mustn\'t (cấm) vs needn\'t / needn\'t have V3 (đã làm nhưng không cần)', 'B2'],
                    [33, 'should 1', 'Khuyên nhủ, kỳ vọng & trách móc quá khứ (should have V3)', 'B1'],
                    [34, 'should 2 (subjunctive)', 'Thức giả định với suggest/recommend/insist/essential that S (should) + V-bare', 'B2'],
                    [35, 'had better / it\'s time ...', 'Cảnh báo had better + V-bare & cấu trúc It\'s (high) time + S + V2/ed', 'B2'],
                    [36, 'would', 'Các sắc thái của would: tình huống giả định, thói quen quá khứ & từ chối', 'B2'],
                    [37, 'Can / Could / Would you ... ? (Requests & Offers)', 'Mức độ lịch sự trong yêu cầu, xin phép, đề nghị và mời mọc', 'B1']
                ]
            },
            {
                id: 'blue_s05', title: '5. Câu Điều kiện & Câu Ước (If and Wish)', level: 'B2',
                units: [
                    [38, 'If I do ... and If I did ...', 'Phân biệt điều kiện loại 1 (có thể xảy ra) và loại 2 (giả định)', 'B1'],
                    [39, 'If I knew ... I wish I knew ...', 'Điều kiện loại 2 & câu ước trái hiện tại (wish + V2/were)', 'B1'],
                    [40, 'If I had known ... I wish I had known ...', 'Điều kiện loại 3 & câu ước tiếc nuối quá khứ (had V3)', 'B2'],
                    [41, 'Wish (would / could / past)', 'Phân biệt wish + would (than phiền) vs wish + V2 vs hope', 'B2']
                ]
            },
            {
                id: 'blue_s06', title: '6. Câu Bị động (Passive)', level: 'B2',
                units: [
                    [42, 'Passive 1 (is done / was done)', 'Chuyển đổi bị động chuẩn và khi nào nên dùng bị động', 'B1'],
                    [43, 'Passive 2 (be done / been done / being done)', 'Bị động với động từ khuyết thiếu, hoàn thành và tiếp diễn', 'B1'],
                    [44, 'Passive 3 (two objects / born / get passive)', 'Bị động 2 tân ngữ, V-ing bị động (being V3) và get + V3', 'B2'],
                    [45, 'It is said that ... / He is said to ... / be supposed to', 'Bị động khách quan tường thuật & cấu trúc be supposed to', 'B2'],
                    [46, 'Have something done', 'Cấu trúc nhờ/thuê dịch vụ (have/get sth done) & trải nghiệm ngoài ý muốn', 'B2']
                ]
            },
            {
                id: 'blue_s07', title: '7. Câu Tường thuật (Reported Speech)', level: 'B1',
                units: [
                    [47, 'Reported speech 1 (He said that ...)', 'Quy tắc lùi thì chuẩn & trường hợp không cần lùi thì', 'B1'],
                    [48, 'Reported speech 2 (say / tell / ask / advise)', 'Phân biệt say vs tell & tường thuật mệnh lệnh/yêu cầu (tell/ask sb to V)', 'B1']
                ]
            },
            {
                id: 'blue_s08', title: '8. Câu hỏi & Trợ động từ (Questions & Auxiliaries)', level: 'B1',
                units: [
                    [49, 'Questions 1', 'Câu hỏi chủ ngữ vs tân ngữ, câu hỏi phủ định & giới từ cuối câu', 'B1'],
                    [50, 'Questions 2 (Do you know where ... ?)', 'Câu hỏi gián tiếp & tường thuật câu hỏi Yes/No (if/whether)', 'B1'],
                    [51, 'Auxiliary verbs (have/do/can etc.) / I think so', 'Trợ động từ nhấn mạnh, tỉnh lược & I think so / I hope not', 'B2'],
                    [52, 'Question tags (do you? isn\'t it?)', 'Quy tắc lập câu hỏi đuôi chuẩn & ngữ điệu lên/xuống', 'B1']
                ]
            },
            {
                id: 'blue_s09', title: '9. Động từ -ing và to V', level: 'B2',
                units: [
                    [53, 'Verb + -ing (enjoy doing / stop doing)', 'Nhóm động từ bắt buộc theo sau bởi V-ing (avoid, suggest, consider...)', 'B1'],
                    [54, 'Verb + to ... (decide to / forget to)', 'Nhóm động từ + to V & dạng seem/appear/pretend + to be V-ing / to have V3', 'B1'],
                    [55, 'Verb (+ object) + to ... (I want you to)', 'Cấu trúc V + O + to V (advise, persuade, expect, allow)', 'B1'],
                    [56, 'Verb + -ing or to ... 1 (remember, regret, go on)', 'Khác biệt nghĩa giữa remember/regret/go on + V-ing vs to V', 'B2'],
                    [57, 'Verb + -ing or to ... 2 (try, need, help)', 'Khác biệt try to V vs V-ing; need + V-ing (mang nghĩa bị động)', 'B2'],
                    [58, 'Verb + -ing or to ... 3 (like / would like)', 'So sánh like/love/hate + V-ing vs to V & would like/prefer', 'B1'],
                    [59, 'Prefer and would rather', 'Cấu trúc prefer A to B, would rather V than V & would rather S + V2', 'B2'],
                    [60, 'Preposition + -ing (in/for/about + V-ing)', 'Quy tắc mọi giới từ (kể cả look forward to, object to) + V-ing', 'B1'],
                    [61, 'be / get used to ... (I\'m used to ...)', 'Phân biệt be/get used to + N/V-ing vs used to + V-bare', 'B1'],
                    [62, 'Verb + preposition + -ing (succeed in / insist on)', 'Các động từ có giới từ cố định theo sau bởi V-ing', 'B2'],
                    [63, 'Expressions + -ing (it\'s no use / it\'s worth)', 'Cụm cố định đi với V-ing: it\'s worth, have difficulty, spend time', 'B2'],
                    [64, 'to ..., for ... and so that ...', 'Diễn đạt mục đích với to V, in order to, for + N/V-ing và so that', 'B1'],
                    [65, 'Adjective + to ... (difficult to understand)', 'Cấu trúc Adj + to V (easy to use, nice of you to, sorry to hear)', 'B1'],
                    [66, 'To ... (afraid to do) and preposition + -ing (afraid of -ing)', 'Phân biệt sắc thái afraid to V vs afraid of V-ing; interested in vs to V', 'B2'],
                    [67, 'See somebody do and see somebody doing', 'Động từ tri giác (see/hear/watch) + V-bare (trọn vẹn) vs V-ing (đang diễn ra)', 'B2'],
                    [68, '-ing clauses (Feeling tired, I went to bed early)', 'Mệnh đề phân từ V-ing chỉ thời gian và nguyên nhân', 'B2']
                ]
            },
            {
                id: 'blue_s10', title: '10. Mạo từ & Danh từ (Articles & Nouns)', level: 'B1',
                units: [
                    [69, 'Countable and uncountable 1', 'Phân biệt danh từ đếm được & không đếm được trọng tâm TOEIC/IELTS', 'B1'],
                    [70, 'Countable and uncountable 2', 'Các danh từ hay bẫy không đếm được (advice, equipment, news, luggage)', 'B1'],
                    [71, 'Countable nouns with a/an and some', 'Dùng a/an cho nghề nghiệp, phân loại và some với danh từ số nhiều', 'B1'],
                    [72, 'a / an and the', 'Đối chiếu a/an và the trong mạch văn liên tục', 'B1'],
                    [73, 'the 1', 'Dùng the khi cả người nói & nghe cùng biết đối tượng duy nhất', 'B1'],
                    [74, 'the 2 (school / the school)', 'Phân biệt mục đích chính (go to hospital/prison) vs tòa nhà (the hospital)', 'B2'],
                    [75, 'the 3 (children / the children)', 'Nói chung chung (Zero article) vs nhóm cụ thể (the + N)', 'B1'],
                    [76, 'the 4 (the giraffe / the telephone / the old)', 'Dùng the + N số ít chỉ cả giống loài & the + Adj chỉ nhóm người (the elderly)', 'B2'],
                    [77, 'Names with and without the 1', 'Quy tắc the với châu lục, quốc gia, bang, thành phố, đảo, núi', 'B1'],
                    [78, 'Names with and without the 2', 'Quy tắc the với đại dương, sông, khách sạn, bảo tàng, tờ báo, tổ chức', 'B2'],
                    [79, 'Singular and plural (trousers / police / team)', 'Danh từ luôn số nhiều, danh từ tập hợp (staff, government) & đơn vị đo', 'B2'],
                    [80, 'Noun + noun (a tennis ball / a headache)', 'Cụm danh từ ghép chuẩn công sở (danh từ đứng trước luôn số ít)', 'B2'],
                    [81, '-\'s and of ...', 'Khi nào dùng sở hữu cách \'s (người, thời gian, tổ chức) vs dùng of', 'B1']
                ]
            },
            {
                id: 'blue_s11', title: '11. Đại từ & Từ hạn định (Pronouns & Determiners)', level: 'B2',
                units: [
                    [82, 'myself / yourself / themselves / each other', 'Phân biệt đại từ phản thân (-self) và tương hỗ (each other / one another)', 'B1'],
                    [83, 'a friend of mine / my own house / on my own', 'Sở hữu kép (a friend of mine) và on one\'s own vs by oneself', 'B1'],
                    [84, 'there ... and it ...', 'Phân biệt chính xác khi nào dùng There is/are vs It is', 'B1'],
                    [85, 'some and any', 'Cách dùng nâng cao của any (bất kỳ cái nào) và some trong lời mời/đề nghị', 'B1'],
                    [86, 'no / none / any / nothing / nobody', 'Phủ định trang trọng với no/none & none of + N số nhiều', 'B1'],
                    [87, 'much, many, little, few, a lot, plenty', 'Sắc thái văn nói/viết của much/many/plenty & little vs a little', 'B1'],
                    [88, 'all / all of / most / most of / no / none of', 'Quy tắc bắt buộc có "of" trước đại từ (all of them) và từ hạn định', 'B2'],
                    [89, 'both / both of / neither / neither of / either', 'Cấu trúc both...and, neither...nor, either...or & hòa hợp động từ', 'B1'],
                    [90, 'all, every and whole', 'Phân biệt all vs whole (the whole day vs all day) & every + khoảng thời gian', 'B2'],
                    [91, 'each and every', 'Khác biệt tinh tế giữa each (từng cá thể, dùng cho 2) và every (tổng thể ≥ 3)', 'B2']
                ]
            },
            {
                id: 'blue_s12', title: '12. Mệnh đề Quan hệ (Relative Clauses)', level: 'B2',
                units: [
                    [92, 'Relative clauses 1: clauses with who / that / which', 'Mệnh đề quan hệ xác định bổ nghĩa cho người và vật', 'B1'],
                    [93, 'Relative clauses 2: clauses with and without who / that / which', 'Khi nào ĐƯỢC và KHÔNG ĐƯỢC lược bỏ đại từ quan hệ', 'B1'],
                    [94, 'Relative clauses 3: whose / whom / where', 'Cách dùng sở hữu whose, tân ngữ trang trọng whom và trạng từ where', 'B2'],
                    [95, 'Relative clauses 4: extra information clauses (1)', 'Mệnh đề quan hệ không xác định (có dấu phẩy — cấm dùng that)', 'B2'],
                    [96, 'Relative clauses 5: extra information clauses (2)', 'Giới từ + which/whom, lượng từ + of which/whom & mệnh đề ", which"', 'B2'],
                    [97, '-ing and -ed clauses (the woman talking to Tom)', 'Rút gọn mệnh đề quan hệ bằng V-ing (chủ động) và V3/ed (bị động)', 'B2']
                ]
            },
            {
                id: 'blue_s13', title: '13. Tính từ & Trạng từ (Adjectives & Adverbs)', level: 'B2',
                units: [
                    [98, 'Adjectives ending in -ing and -ed (boring / bored)', 'Phân biệt tính từ đuôi -ing (gây ra) và -ed (cảm nhận)', 'B1'],
                    [99, 'Adjectives: a nice new house / you look tired', 'Trật tự nhiều tính từ (OSASCOMP) & tính từ sau động từ liên kết', 'B1'],
                    [100, 'Adjectives and adverbs 1 (quick / quickly)', 'Phân biệt tính từ và trạng từ & cặp bẫy good/well, fast, hard', 'B1'],
                    [101, 'Adjectives and adverbs 2 (well, fast, late, hard / hardly)', 'Cặp dễ nhầm kinh điển: hard vs hardly, late vs lately', 'B1'],
                    [102, 'so and such', 'Phân biệt so + adj/adv vs such + (a/an) + adj + N và so...that/such...that', 'B1'],
                    [103, 'enough and too', 'Cấu trúc enough & too nâng cao kèm for sb + to V', 'B1'],
                    [104, 'quite, pretty, rather and fairly', 'Thang mức độ sắc thái giữa fairly, quite, pretty và rather', 'B2'],
                    [105, 'Comparative 1 (cheaper, more expensive)', 'So sánh hơn chuẩn với tính từ & trạng từ', 'B1'],
                    [106, 'Comparative 2 (much better / any better / the sooner the better)', 'Trạng từ nhấn mạnh so sánh hơn & cấu trúc Càng... càng...', 'B2'],
                    [107, 'Comparative 3 (as ... as / than)', 'So sánh bằng, gấp bội (twice as... as) & cấu trúc the same as', 'B2'],
                    [108, 'Superlative (the longest / the most enjoyable)', 'So sánh nhất kết hợp Present Perfect (the best ... I have ever...)', 'B1'],
                    [109, 'Word order 1: verb + object; place and time', 'Trật tự chuẩn trong câu phức (không tách V và O bằng trạng từ)', 'B1'],
                    [110, 'Word order 2: adverbs with the verb', 'Vị trí trạng từ giữa câu (before main verb / after first auxiliary)', 'B2'],
                    [111, 'still / any more / yet / already', 'Đối chiếu chi tiết still, no longer, any more, yet, already', 'B1'],
                    [112, 'even', 'Cách dùng trạng từ nhấn mạnh even, even though, even if, even when', 'B2']
                ]
            },
            {
                id: 'blue_s14', title: '14. Liên từ & Giới từ Chuyển ý (Conjunctions & Prepositions)', level: 'B2',
                units: [
                    [113, 'although / though / even though / in spite of / despite', 'Phân biệt nhóm nhượng bộ + Mệnh đề vs + Cụm danh từ/V-ing', 'B1'],
                    [114, 'in case', 'Cách dùng in case (phòng khi) & phân biệt sắc nét với if', 'B2'],
                    [115, 'unless / as long as / provided / providing', 'Các từ nối điều kiện nâng cao thay thế If / If... not', 'B2'],
                    [116, 'as (as I walked ... / as I was ...)', 'Hai nghĩa cốt lõi của as: đồng thời (khi đang) và nguyên nhân (bởi vì)', 'B2'],
                    [117, 'like and as', 'Phân biệt like (giống như + N) và as (với tư cách là / như thể + S+V)', 'B2'],
                    [118, 'like / as if / as though', 'Diễn đạt "như thể là" với as if / as though (+ quá khứ giả định)', 'B2'],
                    [119, 'for, during and while', 'Phân biệt for (khoảng thời gian), during (+ N) và while (+ mệnh đề)', 'B1'],
                    [120, 'by and until / by the time ...', 'Phân biệt by (trước hạn chót) vs until (kéo dài đến) — bẫy TOEIC số 1', 'B1']
                ]
            },
            {
                id: 'blue_s15', title: '15. Hệ thống Giới từ Chuyên sâu (Prepositions)', level: 'B2',
                units: [
                    [121, 'at / on / in (time)', 'Các trường hợp đặc biệt của at, on, in (at the end vs in the end)', 'B1'],
                    [122, 'on time and in time / at the end and in the end', 'Cặp giới từ khác nghĩa hoàn toàn cực hay ra đề TOEIC', 'B1'],
                    [123, 'in / at / on (position 1)', 'Vị trí trong không gian 2D/3D và điểm mốc', 'B1'],
                    [124, 'in / at / on (position 2)', 'Cụm cố định: in the corner vs on the corner, in the front vs at the front', 'B2'],
                    [125, 'in / at / on (position 3)', 'Vị trí trên phương tiện, đường phố, sự kiện và công sở', 'B1'],
                    [126, 'to / at / in / into', 'Giới từ với arrive (at/in), get to, enter (không giới từ), go into', 'B1'],
                    [127, 'in / on / at (other uses)', 'Các cụm cố định: on business, on purpose, in cash, at a discount', 'B2'],
                    [128, 'by (by car / by mistake / by 10%)', 'Các cách dùng đa năng của by: phương tiện, chênh lệch, tác nhân', 'B1'],
                    [129, 'Noun + preposition (reason for, cause of, increase in)', 'Danh từ + Giới từ cố định cực quan trọng cho IELTS Task 1 & TOEIC', 'B2'],
                    [130, 'Adjective + preposition 1 (nice of / proud of / aware of)', 'Tính từ + Giới từ nhóm 1 (cảm xúc, thái độ, nhận thức)', 'B1'],
                    [131, 'Adjective + preposition 2 (good at / responsible for / similar to)', 'Tính từ + Giới từ nhóm 2 (năng lực, trách nhiệm, so sánh)', 'B1'],
                    [132, 'Verb + preposition 1 (to and at)', 'Động từ + to vs at (shout at vs shout to, throw at vs throw to)', 'B2'],
                    [133, 'Verb + preposition 2 (about / for / of / after)', 'Động từ + about/for/of (apply for, care about vs care for)', 'B2'],
                    [134, 'Verb + preposition 3 (about and of)', 'Phân biệt think of vs think about, hear of vs hear about, remind of', 'B2'],
                    [135, 'Verb + preposition 4 (of / for / from / on)', 'Động từ + of/for/from/on (consist of, rely on, prevent from, blame for)', 'B2'],
                    [136, 'Verb + preposition 5 (in / into / with / to / on)', 'Động từ + in/into/with/to/on (specialize in, provide with, comply with)', 'B2']
                ]
            },
            {
                id: 'blue_s16', title: '16. Hệ thống Cụm Động từ (Phrasal Verbs)', level: 'B2',
                units: [
                    [137, 'Phrasal verbs 1: General points', 'Cấu trúc, cách tách đại từ & cụm động từ 3 từ (look forward to)', 'B1'],
                    [138, 'Phrasal verbs 2: in / out', 'Hệ thống cụm động từ với in / out (check in, fill out, carry out, find out)', 'B2'],
                    [139, 'Phrasal verbs 3: out', 'Cụm động từ mở rộng với out (work out, run out of, turn out, point out)', 'B2'],
                    [140, 'Phrasal verbs 4: on / off (1)', 'Cụm động từ với on / off (put off, call off, carry on, take off)', 'B2'],
                    [141, 'Phrasal verbs 5: on / off (2)', 'Cụm động từ mở rộng với on / off (keep on, get on with, cut off)', 'B2'],
                    [142, 'Phrasal verbs 6: up / down', 'Cụm động từ với up / down (set up, break down, turn down, cut down on)', 'B2'],
                    [143, 'Phrasal verbs 7: up (1)', 'Cụm động từ nhóm tăng/hoàn tất với up (bring up, come up with, pick up)', 'B2'],
                    [144, 'Phrasal verbs 8: up (2)', 'Cụm động từ nâng cao với up (make up, catch up with, end up, follow up)', 'B2'],
                    [145, 'Phrasal verbs 9: away / back', 'Cụm động từ với away / back (give away, get back to, pay back, hold back)', 'B2']
                ]
            }
        ]
    },
    {
        id: 'green',
        file: 'grammar_green.json',
        code: 'Tập 3 • Bìa Xanh Lá',
        title: 'Nâng cao Học thuật (C1 – C2)',
        subtitle: '105 bài học chuyên sâu (kèm 5 bài Văn phong Học thuật bản mở rộng) chinh phục IELTS 7.5–9.0 & TOEIC 950+',
        level: 'C1–C2',
        badge: 'Nâng cao • 105 Unit',
        accent: 'emerald',
        sections: [
            {
                id: 'green_s01', title: '1. Các Thì Nâng cao (Tenses)', level: 'C1',
                units: [
                    [1, 'Present continuous and present simple 1 (state verbs)', 'Sắc thái tinh tế giữa động từ trạng thái và hành động (be being, think, weigh)', 'C1'],
                    [2, 'Present continuous and present simple 2 (performative & narratives)', 'Động từ ngôn hành (I apologize, I guarantee), tiêu đề báo & kể chuyện', 'C1'],
                    [3, 'Past simple and present perfect', 'Mốc thời gian mở vs đóng & mệnh đề thời gian đi kèm HTHT', 'C1'],
                    [4, 'Past continuous and past simple', 'Sắc thái lịch sự (I was wondering) & hành động lặp lại trong quá khứ', 'C1'],
                    [5, 'Past perfect and past simple', 'Khi nào được giản lược Past Perfect với before/after & kỳ vọng bất thành', 'C1'],
                    [6, 'Present perfect continuous and present perfect', 'Hành động hoàn tất vs chưa hoàn tất & tác động kéo dài gần đây', 'C1'],
                    [7, 'Past perfect continuous, past perfect and past continuous', 'Phân biệt sắc nét 3 thì quá khứ nâng cao trong văn học thuật', 'C1'],
                    [8, 'Present and past time: review', 'Tổng ôn & bẫy phối hợp thì hiện tại – quá khứ cấp độ C1', 'C1']
                ]
            },
            {
                id: 'green_s02', title: '2. Diễn đạt Tương lai Nâng cao (The Future)', level: 'C1',
                units: [
                    [9, 'Will and be going to (nuances)', 'Sự khác biệt trang trọng, điều kiện đi kèm & dự đoán khách quan', 'C1'],
                    [10, 'Present simple and present continuous for the future', 'Lịch trình cố định, sắp xếp cá nhân và giới hạn của hiện tại tiếp diễn', 'C1'],
                    [11, 'Future continuous and future perfect (continuous)', 'Tương lai tiếp diễn lịch sự & Tương lai hoàn thành tiếp diễn (will have been V-ing)', 'C1'],
                    [12, 'Be to + infinitive; be about to + infinitive', 'Cấu trúc báo chí trang trọng is to be + V3, mệnh lệnh chính thức & be about to', 'C2'],
                    [13, 'Other ways of talking about the future', 'Be due to, be set to, be bound to, be on the verge/brink of + V-ing', 'C1'],
                    [14, 'The future seen from the past', 'Tương lai nhìn từ quá khứ: was going to, would, was to have V3, was due to', 'C2']
                ]
            },
            {
                id: 'green_s03', title: '3. Động từ Khuyết thiếu & Bán khuyết thiếu (Modals)', level: 'C1',
                units: [
                    [15, 'Can, could, be able to and be allowed to', 'Khả năng chung vs cụ thể, sự cho phép & suy luận lý thuyết', 'C1'],
                    [16, 'Will, would and used to', 'Will/would chỉ thói quen đặc trưng, sự từ chối (won\'t start) và giả định', 'C2'],
                    [17, 'May and might (concession & formal)', 'May/might trong mệnh đề nhượng bộ (Strange as it may seem) và văn trang trọng', 'C1'],
                    [18, 'Must and have (got) to', 'Suy luận logic với must (be / have V3) & nghĩa vụ trong văn bản pháp quy', 'C1'],
                    [19, 'Need(n\'t), don\'t need to and don\'t have to', 'Phân biệt didn\'t need to V (không làm) vs needn\'t have V3 (đã lỡ làm)', 'C1'],
                    [20, 'Should, ought to and had better', 'Sắc thái trang trọng của ought to, should trong mệnh đề điều kiện/giả định', 'C1']
                ]
            },
            {
                id: 'green_s04', title: '4. Động từ Liên kết, Bị động & Câu hỏi', level: 'C1',
                units: [
                    [21, 'Linking verbs: be, appear, seem; become, get, turn, grow', 'Phân biệt sắc thái động từ liên kết chỉ trạng thái và sự biến chuyển', 'C1'],
                    [22, 'Forming passive sentences 1 (transitive & prepositional verbs)', 'Bị động với động từ 2 tân ngữ & động từ có giới từ (be looked into)', 'C1'],
                    [23, 'Forming passive sentences 2: verb + -ing or to-infinitive', 'Bị động với V-ing (being V3), to-infinitive (to be V3) và các ngoại lệ', 'C2'],
                    [24, 'Using passives (academic focus & get-passive)', 'Tạo mạch liên kết chủ đề (Theme-Rheme) bằng câu bị động trong IELTS', 'C1'],
                    [25, 'Reporting with passives; It is said that ...', 'Bị động tường thuật khách quan: is thought to have V3 / is alleged to be', 'C1'],
                    [26, 'Wh-questions with who, whom, which, how and whose', 'Câu hỏi nâng cao với giới từ đặt trước whom/which trong văn trang trọng', 'C1'],
                    [27, 'Negative questions; echo questions; questions with that-clauses', 'Câu hỏi phủ định thể hiện kỳ vọng, câu hỏi lặp lại và cấu trúc Who do you think...?', 'C1']
                ]
            },
            {
                id: 'green_s05', title: '5. Bổ ngữ Động từ (Verb Complementation)', level: 'C1',
                units: [
                    [28, 'Verbs, objects and complements', 'Nội động từ, ngoại động từ, động từ 2 chức năng & bổ ngữ tân ngữ (find it hard)', 'C1'],
                    [29, 'Verb + two objects (for vs to patterns)', 'Nhóm động từ bắt buộc dùng giới từ (explain sth to sb, suggest sth to sb)', 'C1'],
                    [30, 'Verb + -ing forms and infinitives 1', 'Mẫu V + possessive/object + V-ing (mind my opening) & động từ tri giác nâng cao', 'C2'],
                    [31, 'Verb + -ing forms and infinitives 2', 'Các cặp thay đổi nghĩa tinh tế: mean, dread, propose, go on + to V vs V-ing', 'C2']
                ]
            },
            {
                id: 'green_s06', title: '6. Tường thuật Nâng cao (Reporting)', level: 'C1',
                units: [
                    [32, 'Reporting people\'s words and thoughts', 'Tường thuật bằng động từ biểu đạt thái độ (claim, acknowledge, concede)', 'C1'],
                    [33, 'Reporting statements: that-clauses', 'Động từ bắt buộc có tân ngữ (assure/inform/remind sb that) vs không tân ngữ', 'C1'],
                    [34, 'Verb + wh-clause', 'Tường thuật câu hỏi gián tiếp với whether... or not và wh-word + to V', 'C1'],
                    [35, 'Tense choice in reporting', 'Khi nào giữ nguyên thì gốc vs lùi thì để thể hiện quan điểm người viết', 'C1'],
                    [36, 'Reporting offers, suggestions, orders, intentions', 'Cấu trúc động từ tường thuật đa mẫu (propose, urge, accuse sb of, insist on)', 'C1']
                ]
            },
            {
                id: 'green_s07', title: '7. Danh từ & Hòa hợp Chủ – Vị (Nouns)', level: 'C1',
                units: [
                    [37, 'Agreement between subject and verb 1 (collective & compound)', 'Hòa hợp với danh từ tập hợp (committee, majority), a series of, the number of', 'C1'],
                    [38, 'Agreement between subject and verb 2 (either/neither/any/none)', 'Quy tắc gần nhất (proximity) và hòa hợp trang trọng với none/neither of', 'C1'],
                    [39, 'Agreement between subject and verb 3 (quantifiers, plural forms)', 'Danh từ tận cùng -s chia số ít (economics, means, headquarters) & mệnh đề làm chủ ngữ', 'C2'],
                    [40, 'Compound nouns and noun phrases', 'Danh từ ghép nhiều tầng & cách dùng sở hữu cách trong văn học thuật', 'C1']
                ]
            },
            {
                id: 'green_s08', title: '8. Mạo từ, Từ hạn định & Lượng từ', level: 'C1',
                units: [
                    [41, 'A/an, the and zero article 1 (generic reference)', '3 cách khái quát cả nhóm loài/khái niệm trong IELTS Writing Task 2', 'C1'],
                    [42, 'A/an, the and zero article 2 (abstract & uncountable)', 'Khi nào danh từ trừu tượng/không đếm được dùng a/an (a deep understanding)', 'C2'],
                    [43, 'A/an, the and zero article 3 (institutions, media, times)', 'Các ngoại lệ tinh tế của mạo từ với tổ chức, phương tiện và thời điểm', 'C1'],
                    [44, 'Some, any, no, none and every (advanced nuances)', 'Some mang nghĩa "khá lớn / một người nào đó" và any trong mệnh đề giả định', 'C1'],
                    [45, 'Much, many, little, few, a lot, plenty (formal alternatives)', 'Lượng từ học thuật: a great deal of, a considerable number of, little if any', 'C1'],
                    [46, 'Both, either, neither, each, every (advanced)', 'Vị trí giữa câu của both/all/each và cấu trúc each of whom', 'C1'],
                    [47, 'All, most, some, no, none (quantifiers with of)', 'Quy tắc có/không có "of" và phủ định từng phần (not all / not every)', 'C1'],
                    [48, 'Fraction, percentage, quantity + of', 'Chia động từ với phân số, phần trăm (Two-thirds of the data is/are...) — IELTS Task 1', 'C1']
                ]
            },
            {
                id: 'green_s09', title: '9. Mệnh đề Quan hệ & Mệnh đề Rút gọn', level: 'C1',
                units: [
                    [49, 'Relative pronouns and other relative words', 'Phân biệt tinh tế which vs that, what (nominal relative) và whereby', 'C1'],
                    [50, 'Prepositions in relative clauses', 'Trang trọng hóa mệnh đề quan hệ với Prep + which/whom & Cụm danh từ + of which', 'C1'],
                    [51, 'Participle clauses with -ing and -ed', 'Mệnh đề phân từ hiện tại, quá khứ, hoàn thành (Having V3) & tránh lỗi phân từ treo', 'C1'],
                    [52, 'To-infinitive clauses (reduced & purpose)', 'Rút gọn với the first/last/only + to V & to-infinitive chỉ kết quả bất ngờ (only to find)', 'C1'],
                    [53, 'Relative clauses with where, when, why, whereby', 'Thay thế in which / on which / by which bằng trạng từ quan hệ học thuật', 'C1'],
                    [54, 'Connective relative clauses (sentential ", which")', 'Mệnh đề quan hệ nối tiếp bổ nghĩa cả câu trước & lượng từ + of whom/which', 'C1']
                ]
            },
            {
                id: 'green_s10', title: '10. Đại từ, Thay thế & Tỉnh lược (Cohesion)', level: 'C1',
                units: [
                    [55, 'Reflexive pronouns (emphatic & idiomatic)', 'Đại từ phản thân nhấn mạnh & giới từ không dùng đại từ phản thân (behind him)', 'C1'],
                    [56, 'One and ones (generic & substitution)', 'Đại từ khái quát trang trọng "one" và quy tắc thay thế one/ones', 'C1'],
                    [57, 'Substituting using so and not', 'Thay thế cả mệnh đề với believe so, appear not, if so, if not', 'C1'],
                    [58, 'Doing so / such (academic substitution)', 'Dùng do so / doing so và such + N để tránh lặp động từ/danh từ Band 8.5', 'C2'],
                    [59, 'Leaving out words after auxiliary verbs (ellipsis)', 'Tỉnh lược trang trọng sau trợ động từ & động từ khuyết thiếu (might have done)', 'C2'],
                    [60, 'Leaving out to-infinitives', 'Khi nào được dừng ở "to" (would love to) và khi nào phải giữ be/have', 'C1']
                ]
            },
            {
                id: 'green_s11', title: '11. Tính từ & Trạng từ Nâng cao', level: 'C1',
                units: [
                    [61, 'Position of adjectives (attributive vs predicative)', 'Tính từ chỉ đứng trước N (mere, utter) vs chỉ đứng sau be (afraid, alike) & đổi nghĩa (present/concerned)', 'C2'],
                    [62, 'Gradable and non-gradable adjectives', 'Kết hợp trạng từ cường độ chuẩn: very cold vs absolutely freezing / utterly impossible', 'C1'],
                    [63, 'Adjectives + to-infinitive, -ing, that-clause', 'Bổ ngữ đa dạng sau tính từ (likely to, worth V-ing, essential that S + V-bare)', 'C1'],
                    [64, 'Adjectives acting as nouns (the + adj)', 'Dùng the + adj chỉ nhóm xã hội (the underprivileged) và khái niệm trừu tượng (the unknown)', 'C1'],
                    [65, 'Classifying and qualitative adjectives', 'Phân biệt tính từ phân loại (financial, nuclear) và tính từ phẩm chất', 'C1'],
                    [66, 'Order of adjectives & punctuation', 'Quy tắc dấu phẩy giữa các tính từ đồng đẳng và trật tự nhiều tính từ', 'C1'],
                    [67, 'Nominalisation: turning adjectives & verbs into nouns', 'Danh từ hóa (Nominalisation) giúp văn phong IELTS cô đọng, khách quan Band 8.5', 'C2'],
                    [68, 'Participle adjectives (-ing vs -ed advanced)', 'Phân từ ghép (thought-provoking, far-reaching, well-documented) cho IELTS Writing', 'C1'],
                    [69, 'Adverbs: position with verbs', 'Vị trí trạng từ tạo nhấn mạnh & tránh tách động từ với tân ngữ', 'C1'],
                    [70, 'Adverbs: position with adjectives and other adverbs', 'Trạng từ bổ nghĩa cụm danh từ, lượng từ và giới từ (right behind, well over)', 'C1'],
                    [71, 'Viewpoint and comment adverbs', 'Trạng từ quan điểm & bình luận đầu câu (Economically, Arguably, Notably, Paradoxically)', 'C1'],
                    [72, 'Adverbs of time and frequency (definite & indefinite)', 'Trạng từ chỉ tần suất và mốc thời gian nâng cao (seldom, hitherto, subsequently)', 'C1'],
                    [73, 'Adverbs of degree (much, very, virtually, scarcely)', 'Phân biệt collocation của trạng từ mức độ (greatly appreciated, deeply concerned)', 'C1'],
                    [74, 'Focus adverbs (only, just, even, solely, merely)', 'Vị trí đặt focus adverbs làm thay đổi hoàn toàn trọng tâm nghĩa câu', 'C1'],
                    [75, 'Adverbs of place and direction (+ inversion)', 'Trạng từ nơi chốn đầu câu kéo theo đảo ngữ (Here comes..., Down fell...)', 'C2'],
                    [76, 'Comparative and superlative adverbs', 'So sánh trạng từ & phân biệt sắc thái most (rất) vs the most (nhất)', 'C1'],
                    [77, 'Comparison using as... as, so... as & no more... than', 'Cấu trúc so sánh trang trọng: not so much A as B, as many as, no less than', 'C2'],
                    [78, 'Intensifying & softening comparisons', 'Trạng từ tăng/giảm mức so sánh cho IELTS Task 1 (marginally, overwhelmingly, nowhere near as)', 'C1']
                ]
            },
            {
                id: 'green_s12', title: '12. Mệnh đề Trạng ngữ & Liên từ Nâng cao', level: 'C1',
                units: [
                    [79, 'Adverbial clauses of time (hardly... when / no sooner... than)', 'Liên từ thời gian nâng cao: once, as soon as, the moment, no sooner... than', 'C1'],
                    [80, 'Giving reasons (as, since, for, seeing that, inasmuch as)', 'Các liên từ và cụm giới từ chỉ nguyên nhân trang trọng (owing to, given that)', 'C1'],
                    [81, 'Purposes and results (in order that, lest, such... that)', 'Cấu trúc mục đích & hệ quả C1–C2: lest + S + (should) V, so + adj + a + N + that', 'C2'],
                    [82, 'Contrasts & Concession (much as, adj + as/though, albeit)', 'Nhượng bộ đẳng cấp C1–C2: Difficult though it may be, albeit, notwithstanding', 'C2'],
                    [83, 'Conditional clauses 1 (mixed & formal alternatives)', 'Điều kiện hỗn hợp (Mixed Conditionals) & provided that, on condition that, assuming', 'C1'],
                    [84, 'Conditional clauses 2 (conditional inversion)', 'Đảo ngữ điều kiện Should / Were / Had đầu câu trong văn bản trang trọng', 'C1'],
                    [85, 'Unreal conditionals: Were to / But for / Were it not for', 'Giả định trang trọng mức C2: If it were not for, Had it not been for, But for + N', 'C2'],
                    [86, 'If... not vs unless; if vs whether; even if', 'Phân biệt sâu sắc những trường hợp KHÔNG thể thay If... not bằng Unless', 'C1'],
                    [87, 'Connecting ideas between sentences and paragraphs', 'Từ nối chuyển đoạn học thuật (Nevertheless, Conversely, Consequently) & dấu chấm phẩy', 'C1']
                ]
            },
            {
                id: 'green_s13', title: '13. Giới từ Nâng cao (Prepositions)', level: 'C1',
                units: [
                    [88, 'Prepositions of position and movement (above/over, below/under)', 'Phân biệt sắc thái tinh tế above vs over, beneath vs underneath, across vs through', 'C1'],
                    [89, 'Between and among (and amid)', 'Khi nào dùng between cho hơn 2 đối tượng (mối quan hệ từng cặp) & amid', 'C1'],
                    [90, 'Prepositions of time (throughout, within, prior to, pending)', 'Giới từ thời gian trang trọng cho báo cáo & hợp đồng', 'C1'],
                    [91, 'Talking about exceptions (except, apart from, besides, bar)', 'Phân biệt except (for), apart from, besides, aside from và notwithstanding', 'C1'],
                    [92, 'Prepositions after verbs (advanced combinations)', 'Động từ học thuật + giới từ: attribute A to B, stem from, adhere to, refrain from', 'C1'],
                    [93, 'Prepositions after nouns (complex prepositional phrases)', 'Cụm giới từ học thuật: in light of, with regard to, at the expense of, by virtue of', 'C1'],
                    [94, 'Two- and three-word phrasal verbs: word order & passives', 'Cụm động từ 3 từ (put up with, live up to, do away with) và dạng bị động', 'C1']
                ]
            },
            {
                id: 'green_s14', title: '14. Tổ chức Thông tin & Đảo ngữ (Information Focus)', level: 'C2',
                units: [
                    [95, 'There is / There appears to be / There being', 'Cấu trúc tồn tại trang trọng với động từ khác be (There remains, There exists)', 'C2'],
                    [96, 'Introductory It 1 (It is clear that / It strikes me that)', 'Chủ ngữ giả It tạo giọng khách quan & đánh giá học thuật', 'C1'],
                    [97, 'Introductory It 2 (find/make/deem it + adj + to V)', 'Tân ngữ giả It trong văn học thuật (deem it imperative to, take it for granted that)', 'C2'],
                    [98, 'Focusing: It-clefts and What-clefts (Câu chẻ nhấn mạnh)', 'Câu chẻ nhấn mạnh It is... that, What... is, All that... is', 'C1'],
                    [99, 'Inversion 1 (Negative & Restrictive Adverbials)', 'Đảo ngữ phủ định: Not only, Seldom, Little, Under no circumstances, Only after', 'C1'],
                    [100, 'Inversion 2 (So/Such, Than/As, Participle & Locative)', 'Đảo ngữ C2: So rapid was..., ...than did earlier studies, Attached is...', 'C2']
                ]
            },
            {
                id: 'green_s15', title: '15. Bản Mở Rộng 4th Ed: Ngữ pháp Học thuật (Academic Purposes)', level: 'C2',
                units: [
                    [101, 'Academic Hedging & Modality (Tránh khẳng định tuyệt đối)', 'Dùng tend to, appear to, arguably, may well để viết học thuật chuẩn Band 8.5–9.0', 'C2'],
                    [102, 'Shell Nouns & Reference Cohesion (Danh từ vỏ bọc liên kết)', 'Dùng This phenomenon, Such measures, The former/latter tạo độ mạch lạc Cohesion 9.0', 'C2'],
                    [103, 'Nominative Absolute Clauses (Cụm phân từ độc lập)', 'Cụm phân từ có chủ ngữ riêng: Weather permitting, With emissions rising, All things considered', 'C2'],
                    [104, 'Academic Punctuation & Eliminating Comma Splices', 'Làm chủ chấm phẩy (;), hai chấm (:), gạch ngang (—) và sửa lỗi câu nối phẩy', 'C2'],
                    [105, 'Conciseness, Parallelism & Register Shifting (C2 Editing)', 'Loại bỏ rườm rà, cân đối cấu trúc song song & nâng văn nói lên văn phong học thuật', 'C2']
                ]
            }
        ]
    }
];
