#!/usr/bin/env node
/**
 * QuizKi 120-Lesson CEFR A1->C2 English Grammar Curriculum Builder
 * ----------------------------------------------------------------
 * Preserves ALL 60 existing grammar IDs (`en_g01`..`en_g60`) so existing users
 * never lose SRS intervals/bookmarks, reorganizes cleanly into 7 CEFR A1->C2 + Traps
 * stages, and authors 60 brand-new high-value lessons (`en_g61`..`en_g120`) with:
 *   - Clean Vietnamese summary + English summary (`summaryEn`) + Japanese summary (`summaryJa`)
 *   - 2-4 crystal-clear formulas with signals
 *   - 2 concrete TOEIC/IELTS exam traps
 *   - 2 natural exam-grade bilingual examples (ready for US/UK/AU/CA TTS)
 *   - 4 unambiguous multiple-choice quiz questions with BOTH VI (`explain`) & EN (`explainEn`)
 *
 * Writes `public/data/english/grammar_60.json` (backwards-compatible filename) AND
 * `public/data/english/grammar_120.json` with checkpoint resume after every batch.
 */

import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
const LEGACY_FILE = path.join(DATA_DIR, 'grammar_60.json');
const OUT_FILE = path.join(DATA_DIR, 'grammar_120.json');

const envRaw = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const keyMatch = envRaw.match(/^VITE_GROQ_API_KEY=(.*)$/m) || envRaw.match(/^GROQ_API_KEY=(.*)$/m);
const GROQ_KEY = keyMatch ? keyMatch[1].trim().replace(/^["']|["']$/g, '') : (process.env.GROQ_API_KEY || '');

if (!GROQ_KEY) {
    console.error('Missing VITE_GROQ_API_KEY in .env');
    process.exit(1);
}

const MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
let modelIdx = 0;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const MODULES = [
    {
        id: 'cefr_a1',
        title: 'A1: Nền tảng Sơ cấp (16 chuyên đề)',
        level: 'A1',
        badge: 'CEFR A1 • Mất gốc',
        color: 'emerald',
        points: [
            ['en_g61', 'Verb "To Be" (Động từ To Be: am / is / are / was / were)', 'A1', 'Chia to be ở hiện tại & quá khứ, câu phủ định và câu hỏi'],
            ['en_g62', 'There is / There are (Mô tả sự tồn tại & vị trí)', 'A1', 'There is + N số ít/không đếm được, There are + N số nhiều, câu hỏi Is/Are there'],
            ['en_g01', 'Present Simple (Hiện tại đơn)', 'A1', 'Thói quen, sự thật hiển nhiên, lịch trình cố định'],
            ['en_g02', 'Present Continuous (Hiện tại tiếp diễn)', 'A1', 'Hành động đang diễn ra & kế hoạch đã chốt'],
            ['en_g03', 'Past Simple (Quá khứ đơn)', 'A1', 'Sự việc đã chấm dứt trong quá khứ & động từ bất quy tắc'],
            ['en_g63', 'Subject Pronouns & Possessive Adjectives (Đại từ chủ ngữ & Tính từ sở hữu)', 'A1', 'Phân biệt I/my, he/his, she/her, it/its, they/their'],
            ['en_g64', 'Demonstratives: This / That / These / Those (Đại từ chỉ định)', 'A1', 'Chỉ khoảng cách gần/xa và số ít/số nhiều'],
            ['en_g65', 'Singular & Plural Nouns (Danh từ số ít & số nhiều)', 'A1', 'Quy tắc thêm -s/-es/-ies và danh từ số nhiều bất quy tắc (people, children, men, data)'],
            ['en_g66', 'Possessive Case: \'s / s\' / of (Sở hữu cách)', 'A1', 'Sở hữu cách cho người, số nhiều (employees\' rights) và vật (of)'],
            ['en_g67', 'Modal Verb Can / Can\'t (Khả năng & Xin phép)', 'A1', 'Diễn tả khả năng hiện tại, xin phép lịch sự và sự cấm đoán cơ bản'],
            ['en_g68', 'Imperatives (Câu mệnh lệnh: V-bare / Don\'t V / Let\'s V)', 'A1', 'Đưa ra hướng dẫn, yêu cầu lịch sự và đề nghị cùng làm gì'],
            ['en_g69', 'Yes/No & Wh-Questions (Câu hỏi cơ bản)', 'A1', 'Trật tự trợ động từ trong câu hỏi What, Where, When, Who, Why, How much/many'],
            ['en_g70', 'Adverbs of Frequency (Trạng từ tần suất)', 'A1', 'Vị trí của always, usually, often, sometimes, rarely, never với to be và động từ thường'],
            ['en_g71', 'Basic Adjectives & Position (Tính từ cơ bản & Vị trí)', 'A1', 'Đứng trước danh từ (a reliable supplier) và sau động từ to be (is efficient)'],
            ['en_g72', 'Basic Conjunctions: and / but / or / so / because', 'A1', 'Nối ý liệt kê, tương phản, lựa chọn, kết quả và nguyên nhân'],
            ['en_g73', 'Like / Love / Enjoy + V-ing & Would like + to V', 'A1', 'Phân biệt nói về sở thích chung (+ V-ing) và mong muốn lịch sự (+ to V)']
        ]
    },
    {
        id: 'cefr_a2',
        title: 'A2: Giao tiếp Căn bản (18 chuyên đề)',
        level: 'A2',
        badge: 'CEFR A2 • Căn bản',
        color: 'sky',
        points: [
            ['en_g04', 'Past Continuous (Quá khứ tiếp diễn)', 'A2', 'Hành động đang xảy ra tại mốc quá khứ & while/when'],
            ['en_g05', 'Present Perfect (Hiện tại hoàn thành)', 'A2', 'Kéo dài đến hiện tại, kinh nghiệm & since/for'],
            ['en_g74', 'Past Simple vs Present Perfect (Phân biệt QKĐ & HTHT)', 'A2', 'Thời gian đã chấm dứt (ago, last year) vs liên quan đến hiện tại (since, yet, already)'],
            ['en_g06', 'Future Simple & Be going to (Tương lai)', 'A2', 'Dự đoán, quyết định tức thì và kế hoạch đã định'],
            ['en_g75', 'Present Tenses for Future (Hiện tại nói về Tương lai)', 'A2', 'Present Continuous cho lịch hẹn cá nhân vs Present Simple cho lịch tàu xe/hội nghị'],
            ['en_g76', 'Stative Verbs (Động từ trạng thái không chia tiếp diễn)', 'A2', 'know, believe, own, belong, prefer, understand & nhóm động từ 2 nghĩa (think, have, see)'],
            ['en_g07', 'Articles: a / an / the / Ø (Mạo từ)', 'A2', 'Quy tắc chọn mạo từ chuẩn viết học thuật & TOEIC'],
            ['en_g08', 'Countable, Uncountable & Quantifiers (Lượng từ)', 'A2', 'much/many, some/any, a lot of, danh từ không đếm được (information, equipment, advice)'],
            ['en_g09', 'Pronouns & Possessives (Đại từ & Sở hữu đầy đủ)', 'A2', 'Phân biệt S / O / Possessive Adj / Possessive Pronoun'],
            ['en_g10', 'Prepositions of Time & Place (in / on / at / by / until)', 'A2', 'Giới từ thời gian, địa điểm & hạn chót trong email TOEIC'],
            ['en_g77', 'Adverbs of Manner (Trạng từ cách thức)', 'A2', 'Cách tạo trạng từ -ly & các trạng từ bất quy tắc: well, fast, hard, late'],
            ['en_g78', 'Basic Comparisons & Equatives (as...as / -er / more)', 'A2', 'So sánh bằng, không bằng và quy tắc tạo tính từ so sánh cơ bản'],
            ['en_g79', 'Too + Adj/Adv & Adj/Adv + Enough (Quá / Đủ để làm gì)', 'A2', 'Vị trí đứng của too, enough với tính từ, trạng từ và danh từ (enough + N)'],
            ['en_g80', 'Prepositions of Movement (into / onto / through / across / along)', 'A2', 'Phân biệt giới từ chỉ hướng di chuyển qua không gian 2D/3D trong bài nghe mô tả tranh'],
            ['en_g81', 'Indefinite Pronouns (someone / anyone / nothing / everywhere)', 'A2', 'Cách dùng some-/any-/no-/every- và quy tắc luôn chia động từ số ít'],
            ['en_g82', 'Question Tags (Câu hỏi đuôi)', 'A2', 'Nguyên tắc trái dấu khẳng định/phủ định & các trường hợp đặc biệt (I am -> aren\'t I, Let\'s -> shall we)'],
            ['en_g83', 'It takes + time + to V vs Spend + time + V-ing', 'A2', 'Cấu trúc diễn đạt tốn bao nhiêu thời gian/tiền bạc làm việc gì'],
            ['en_g84', 'Linking Verbs + Adjective (seem / become / feel / look / remain)', 'A2', 'Động từ liên kết đi với tính từ thay vì trạng từ (bẫy kinh điển TOEIC Part 5)']
        ]
    },
    {
        id: 'cefr_b1',
        title: 'B1: Trung cấp & TOEIC 600+ (22 chuyên đề)',
        level: 'B1',
        badge: 'CEFR B1 • TOEIC 600+',
        color: 'teal',
        points: [
            ['en_g11', 'Past Perfect (Quá khứ hoàn thành)', 'B1', 'Hành động xảy ra trước một mốc/hành động khác trong quá khứ'],
            ['en_g12', 'Present Perfect Continuous (HTHT Tiếp diễn)', 'B1', 'Nhấn mạnh tính liên tục kéo dài từ quá khứ đến hiện tại'],
            ['en_g14', 'Sequence of Tenses (Phối hợp Thì)', 'B1', 'Quy tắc phối hợp thì với before, after, when, as soon as, until'],
            ['en_g15', 'Modal Verbs (must / have to / should / may / might)', 'B1', 'Nghĩa vụ, khuyên nhủ, xin phép và khả năng xảy ra'],
            ['en_g17', 'Gerunds (V-ing) & Preposition "to + V-ing"', 'B1', 'Nhóm động từ + V-ing & bẫy look forward to / committed to + V-ing'],
            ['en_g18', 'Infinitives (to V / V-bare)', 'B1', 'Nhóm động từ + to V, động từ tri giác & sai khiến make/let/have'],
            ['en_g19', 'Passive Voice (Câu bị động chuẩn & 2 tân ngữ)', 'B1', 'Chuyển chủ động sang bị động và nhận diện thiếu tân ngữ TOEIC'],
            ['en_g21', 'Word Form Rules (Quy tắc Danh – Động – Tính – Trạng)', 'B1', 'Nhìn đuôi từ & vị trí chỗ trống giải Part 5 trong 5 giây'],
            ['en_g24', 'Subject–Verb Agreement (Hòa hợp Chủ ngữ – Động từ)', 'B1', 'Xác định chủ ngữ chính khi có cụm giới từ chen giữa'],
            ['en_g26', 'Reflexive Pronouns (myself / themselves / by oneself)', 'B1', 'Nhấn mạnh tự làm & phân biệt với đại từ tân ngữ'],
            ['en_g27', 'Comparatives & Modifiers (So sánh hơn + far/much/slightly)', 'B1', 'Trạng từ nhấn mạnh trước so sánh hơn (cấm dùng very)'],
            ['en_g29', 'Correlative Conjunctions (both...and / neither...nor)', 'B1', 'Cặp liên từ tương quan & quy tắc chia động từ theo chủ ngữ gần nhất'],
            ['en_g30', 'Conjunctions vs Prepositions (Although/Despite, Because/Due to)', 'B1', 'Phân biệt nhóm + Mệnh đề (S+V) vs nhóm + Cụm danh từ'],
            ['en_g31', 'Relative Clauses (who / whom / which / whose / where)', 'B1', 'Mệnh đề quan hệ xác định và không xác định'],
            ['en_g35', 'Conditionals Type 0, 1, 2, 3 (Câu điều kiện chuẩn)', 'B1', 'Công thức 4 loại câu điều kiện & unless / provided that'],
            ['en_g38', 'Wish & If only (Câu ước hiện tại & quá khứ)', 'B1', 'Ước trái hiện tại (V2/were), trái quá khứ (had V3) & than phiền'],
            ['en_g39', 'Reported Speech (Câu tường thuật & lùi thì)', 'B1', 'Tường thuật câu kể, câu hỏi Yes/No, Wh-question và mệnh lệnh'],
            ['en_g85', 'So... that & Such... that (Quá... đến nỗi mà)', 'B1', 'Phân biệt so + adj/adv vs such + (a/an) + adj + N và so much/many'],
            ['en_g86', 'Indirect & Embedded Questions (Câu hỏi gián tiếp lịch sự)', 'B1', 'Giữ trật tự S + V (không đảo trợ động từ) sau Could you tell me / I wonder'],
            ['en_g87', 'Phrasal Verbs Patterns (Cụm động từ tách được & không tách được)', 'B1', 'Quy tắc vị trí đại từ tân ngữ (turn it off vs look after it) và cụm động từ công sở'],
            ['en_g88', 'Verb + Preposition Collocations (Động từ + Giới từ cố định)', 'B1', 'depend on, consist of, apply for, comply with, apologize for, result in'],
            ['en_g89', 'Adjective + Preposition Collocations (Tính từ + Giới từ cố định)', 'B1', 'responsible for, eligible for, familiar with, capable of, aware of, keen on']
        ]
    },
    {
        id: 'cefr_b2',
        title: 'B2: Trung cao & TOEIC 800+ (22 chuyên đề)',
        level: 'B2',
        badge: 'CEFR B2 • TOEIC 800 / IELTS 6.5',
        color: 'amber',
        points: [
            ['en_g13', 'Future Perfect (Tương lai hoàn thành)', 'B2', 'Dấu hiệu kinh điển by + mốc tương lai (will have V3)'],
            ['en_g90', 'Future Continuous (Tương lai tiếp diễn: will be V-ing)', 'B2', 'Hành động đang diễn ra tại thời điểm cụ thể tương lai & hỏi lịch trình lịch sự'],
            ['en_g91', 'Past Perfect Continuous (Quá khứ hoàn thành tiếp diễn)', 'B2', 'Nhấn mạnh quá trình kéo dài liên tục trước một mốc quá khứ (had been V-ing)'],
            ['en_g92', 'Modals of Deduction in Present (must be / can\'t be / might be)', 'B2', 'Suy luận logic hiện tại dựa trên bằng chứng (chắc chắn đúng, chắc chắn sai, có thể)'],
            ['en_g16', 'Perfect Modals (must have / should have / might have V3)', 'B2', 'Suy đoán logic và tiếc nuối về sự việc trong quá khứ'],
            ['en_g20', 'Impersonal & Process Passive (Bị động IELTS Task 1 & 2)', 'B2', 'Bị động mô tả quy trình & It is widely believed that / be expected to'],
            ['en_g22', 'Adjectives ending in -ly (Bẫy tính từ đuôi -ly)', 'B2', 'timely, costly, quarterly, friendly, likely, daily'],
            ['en_g23', 'Compound Nouns (Cụm danh từ ghép công sở)', 'B2', 'safety regulations, customer satisfaction, sales forecast'],
            ['en_g25', 'A number of vs The number of & Indefinite Pronouns', 'B2', 'Each/Every/Neither + V ít; A number of + V nhiều vs The number of + V ít'],
            ['en_g28', 'Superlatives & Multiple Numbers (twice as... as)', 'B2', 'So sánh nhất, so sánh gấp bội & that of / those of'],
            ['en_g32', 'Reduced Relative Clauses (Rút gọn V-ing / V3 / to V)', 'B2', 'Rút gọn chủ động, bị động và the first/only + to V'],
            ['en_g33', 'Preposition + Which/Whom & Sentential ", which"', 'B2', 'in which / by whom & mệnh đề ", which" thay cho cả câu trước'],
            ['en_g34', 'Noun Clauses (That / What / Whether / Wh-words)', 'B2', 'Mệnh đề danh từ làm chủ ngữ và tân ngữ'],
            ['en_g36', 'Mixed Conditionals (Câu điều kiện hỗn hợp)', 'B2', 'Giả thuyết quá khứ ảnh hưởng hiện tại (If + had V3, would V)'],
            ['en_g37', 'Conditional Inversion (Should / Were / Had đầu câu)', 'B2', 'Đảo ngữ điều kiện loại 1–2–3 chuẩn email thương mại TOEIC'],
            ['en_g40', 'Causatives (Have/Get sth done & Have sb do sth)', 'B2', 'Cấu trúc nhờ vả/thuê dịch vụ chủ động và bị động rất hay ra TOEIC'],
            ['en_g45', 'Parallelism (Cấu trúc song song học thuật)', 'B2', 'Đồng nhất từ loại và dạng động từ trong liệt kê & so sánh'],
            ['en_g47', 'Double Comparatives (The more..., the more...)', 'B2', 'Cấu trúc càng... càng... phân tích nguyên nhân – hệ quả'],
            ['en_g49', 'Academic Discourse Markers (However, Nevertheless, Consequently)', 'B2', 'Dấu câu chuẩn (; however,) và liên kết mạch Coherence Task 2'],
            ['en_g93', 'Advanced Reporting Verbs (suggest / advise / insist / accuse)', 'B2', 'Các mẫu động từ tường thuật kèm to V, V-ing, prep + V-ing và that-clause'],
            ['en_g94', 'Adjective Order (OSASCOMP) & Adverb Placement', 'B2', 'Thứ tự nhiều tính từ trước danh từ & vị trí trạng từ cách thức-nơi chốn-thời gian'],
            ['en_g95', 'Would rather & It\'s (high) time (Giả định quá khứ đơn)', 'B2', 'Phân biệt would rather + V (cùng chủ ngữ) vs would rather + S + V2/ed & It\'s high time']
        ]
    },
    {
        id: 'cefr_c1',
        title: 'C1: Học thuật IELTS 7.5+ (16 chuyên đề)',
        level: 'C1',
        badge: 'CEFR C1 • IELTS 7.5+',
        color: 'emerald',
        points: [
            ['en_g41', 'Negative Inversion (Not only / Rarely / Seldom / Little)', 'C1', 'Đảo ngữ phủ định đầu câu nâng điểm Grammatical Range'],
            ['en_g42', 'Inversion with Only (Only by / Only after / Under no circumstances)', 'C1', 'Đảo ngữ ở mệnh đề chính sau cụm Only đầu câu'],
            ['en_g43', 'Subjunctive Mood (recommend / essential / imperative that S + V-bare)', 'C1', 'Thức giả định trang trọng chủ động & bị động (be V3)'],
            ['en_g44', 'Participle Clauses (V-ing / V3 / Having V3 đầu câu)', 'C1', 'Gộp 2 mệnh đề cùng chủ ngữ mượt mà, tránh lỗi phân từ treo'],
            ['en_g46', 'Cleft Sentences (Câu chẻ nhấn mạnh: It is... that / What... is)', 'C1', 'Nhấn mạnh luận điểm chính trong IELTS Writing & Speaking'],
            ['en_g48', 'Advanced Concession (Adj/Adv + as/though + S + V; Much as...)', 'C1', 'Diễn đạt nhượng bộ tinh tế thay thế Although thông thường'],
            ['en_g50', 'Academic Hedging (tend to, appear to, be likely to, arguably)', 'C1', 'Tránh khẳng định tuyệt đối quá đà để đạt giọng văn học thuật Band 8.0'],
            ['en_g96', 'Nominalisation (Danh từ hóa học thuật IELTS Writing)', 'C1', 'Biến cụm động/tính từ thành cụm danh từ cô đọng nâng Band Task 1 & 2'],
            ['en_g97', 'Ellipsis & Substitution (Tỉnh lược & Thay thế: so / not / do so / ones)', 'C1', 'Tránh lặp từ học thuật bằng đại từ và trợ động từ thay thế chuẩn Band 8'],
            ['en_g98', 'Fronting & Emphatic Structures (Đảo bổ ngữ nhấn mạnh đầu câu)', 'C1', 'Đưa tính từ, cụm giới từ hoặc tân ngữ lên đầu câu tạo nhịp điệu văn bản sắc nét'],
            ['en_g99', 'Complex Prepositional Phrases (in light of / with a view to / by means of)', 'C1', 'Cụm giới từ học thuật và thương mại cao cấp (+ N / V-ing)'],
            ['en_g100', 'Distancing & Impersonal Reporting (is believed to have V3 / allegedly)', 'C1', 'Giữ giọng khách quan khoa học khi trích dẫn nghiên cứu và số liệu'],
            ['en_g101', 'Quantifiers + Relative Pronouns (all of whom / most of which / none of which)', 'C1', 'Gộp số liệu và mệnh đề quan hệ mượt mà trong IELTS Writing Task 1'],
            ['en_g102', 'Advanced Comparisons (nowhere near as / marginally / all the more)', 'C1', 'Sắc thái so sánh tinh tế cho miêu tả biểu đồ và phản biện luận điểm'],
            ['en_g103', 'Advanced Clauses of Purpose & Result (so as not to / whereby / in order that)', 'C1', 'Diễn đạt mục đích, cơ chế vận hành (whereby) và kết quả chuẩn học thuật'],
            ['en_g104', 'Future in the Past (was going to / was about to / was due to / would)', 'C1', 'Diễn đạt kế hoạch, dự đoán và sự kiện sắp xảy ra tại một mốc quá khứ']
        ]
    },
    {
        id: 'cefr_c2',
        title: 'C2: Tinh thông IELTS 8.5–9.0 (12 chuyên đề)',
        level: 'C2',
        badge: 'CEFR C2 • Band 8.5–9.0',
        color: 'sky',
        points: [
            ['en_g109', 'So / Such Inversion & Inverted Comparatives (So rapid was... / ...than did)', 'C2', 'Đảo ngữ với So + Adj / Such + Be và đảo trợ động từ sau than/as trong văn học thuật'],
            ['en_g110', 'Formal "Be to" & "Were to" Structures (Kế hoạch chính thức & Giả định trang trọng)', 'C2', 'is to be implemented, were the policy to fail — chuẩn báo chí The Economist & IELTS 9.0'],
            ['en_g111', 'Nominative Absolute Clauses (Cụm phân từ độc lập: Weather permitting, With...)', 'C2', 'Mệnh đề phân từ có chủ ngữ riêng giúp câu văn cô đọng, đẳng cấp C2'],
            ['en_g112', 'Locative & Participle Inversion (Attached is... / Standing at the forefront is...)', 'C2', 'Đảo ngữ sau cụm nơi chốn và phân từ đầu câu trong email trang trọng & bài luận'],
            ['en_g113', 'Complex Conditionals (But for / Were it not for / Had it not been for / Supposing)', 'C2', 'Điều kiện ẩn trang trọng thay thế If... not cho lập luận phản biện sắc bén'],
            ['en_g114', 'Emphatic Do / Does / Did & Ever-words / Whatsoever', 'C2', 'Nhấn mạnh động từ khẳng định (does demonstrate) và phủ định tuyệt đối (none whatsoever)'],
            ['en_g115', 'Nuanced Modals: Will / Would for Habit, Refusal & Prediction', 'C2', 'Sắc thái tinh tế của will/would (từ chối: won\'t start, thói quen điển hình, suy đoán)'],
            ['en_g116', 'Dangling & Misplaced Modifiers (Chữa lỗi phân từ treo học thuật)', 'C2', 'Phát hiện và sửa lỗi lệch chủ ngữ giữa cụm phân từ đầu câu và mệnh đề chính'],
            ['en_g117', 'Cohesion via Shell Nouns & Referencing (This phenomenon / The former & latter)', 'C2', 'Dùng danh từ vỏ bọc tóm tắt ý trước tạo độ mạch lạc Cohesion Band 9.0'],
            ['en_g118', 'Academic Punctuation Mastery (Semicolon, Colon, Em-Dash & Appositives)', 'C2', 'Dùng dấu chấm phẩy, hai chấm, gạch ngang tránh lỗi Comma Splice trong Writing'],
            ['en_g119', 'Advanced Concession (Be that as it may / Notwithstanding / Irrespective of)', 'C2', 'Cấu trúc nhượng bộ trang trọng ở mức C2 cho tranh luận học thuật và pháp lý'],
            ['en_g120', 'Academic Conciseness & Formal Register Shifting (Loại bỏ rườm rà chuẩn C2)', 'C2', 'Chuyển câu nói thông thường sang văn phong học thuật súc tích, không thừa chữ']
        ]
    },
    {
        id: 'confusable_traps',
        title: 'Bẫy Thi Kinh Điển: TOEIC & IELTS (14 chuyên đề)',
        level: 'B1–C1',
        badge: 'Chống mất điểm oan',
        color: 'rose',
        points: [
            ['en_g51', 'Which vs That (Bẫy dấu phẩy & giới từ)', 'B1', 'Khi nào bắt buộc dùng which, khi nào ưu tiên that'],
            ['en_g52', 'Used to V vs Be/Get used to V-ing', 'B1', 'Thói quen đã bỏ trong quá khứ vs Đang quen với việc gì'],
            ['en_g53', 'Remember / Forget / Stop / Try + to V vs V-ing', 'B2', 'Khác biệt hoàn toàn về nghĩa giữa to V và V-ing'],
            ['en_g54', 'Few / A few vs Little / A little', 'B1', 'Đếm được vs không đếm được & sắc thái tích cực / tiêu cực'],
            ['en_g55', 'Another / Other / The other / Others', 'B2', 'Bẫy đại từ thay thế xuất hiện dày đặc trong TOEIC Part 5'],
            ['en_g56', 'Say / Tell / Speak / Talk', 'B1', 'Khác biệt về tân ngữ đi kèm (tell sb vs say to sb)'],
            ['en_g57', 'Make vs Do (Collocations công sở & học thuật)', 'B1', 'make a decision/profit/progress vs do research/business/damage'],
            ['en_g58', 'Hard vs Hardly & Late vs Lately', 'B1', 'Cặp trạng từ khác nghĩa hoàn toàn dù cùng gốc từ'],
            ['en_g59', 'Economic vs Economical & Historic vs Historical', 'B2', 'Cặp tính từ -ic / -ical bẫy nghĩa kinh điển TOEIC & IELTS'],
            ['en_g60', 'Raise vs Rise & Lay vs Lie', 'B2', 'Ngoại động từ (có tân ngữ) vs Nội động từ (không tân ngữ)'],
            ['en_g105', 'Affect vs Effect & Advise vs Advice & Principal vs Principle', 'B1', 'Các cặp từ đồng âm dễ sai chính tả và từ loại nhất trong Writing & TOEIC'],
            ['en_g106', 'Beside vs Besides & Among vs Between', 'B1', 'Giới từ vị trí vs trạng từ liên kết; 2 đối tượng vs từ 3 trở lên'],
            ['en_g107', 'Almost vs Most vs Mostly vs The most', 'B2', 'Phân biệt trạng từ, lượng từ và so sánh nhất rất hay bẫy TOEIC Part 5'],
            ['en_g108', 'Borrow vs Lend & Bring vs Take & Hear vs Listen', 'A2', 'Các cặp động từ ngược chiều hành động và chủ động/bị động giác quan']
        ]
    }
];

const extractJson = (raw) => {
    if (!raw) return null;
    let s = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try { return JSON.parse(s); } catch {}
    const a = s.indexOf('{');
    const b = s.lastIndexOf('}');
    if (a !== -1 && b > a) {
        try { return JSON.parse(s.slice(a, b + 1)); } catch {}
    }
    return null;
};

const callGroq = async (prompt, attempt = 1) => {
    const model = MODELS[modelIdx % MODELS.length];
    modelIdx++;
    try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${GROQ_KEY}`
            },
            body: JSON.stringify({
                model,
                temperature: 0.2,
                max_completion_tokens: 5500,
                response_format: { type: 'json_object' },
                messages: [
                    {
                        role: 'system',
                        content: 'You are a senior Vietnamese IELTS 9.0 & TOEIC 990 English grammar curriculum author. Return ONLY strictly valid JSON. Every quiz question MUST have exactly ONE unambiguous correct answer matching the integer index `answer` (0..3).'
                    },
                    { role: 'user', content: prompt }
                ]
            })
        });
        if (res.status === 429 && attempt <= 12) {
            const waitMs = attempt % MODELS.length !== 0 ? 1800 : Math.min(25000, 5000 * Math.ceil(attempt / 3));
            console.log(`  [429 ${model}] rotating/waiting ${Math.round(waitMs / 1000)}s (try ${attempt})...`);
            await sleep(waitMs);
            return callGroq(prompt, attempt + 1);
        }
        if (!res.ok) {
            const errTxt = await res.text().catch(() => '');
            console.log(`  [HTTP ${res.status} ${model}] ${errTxt.slice(0, 120)}`);
            if (attempt <= 5) {
                await sleep(2000 * attempt);
                return callGroq(prompt, attempt + 1);
            }
            return null;
        }
        const j = await res.json();
        const parsed = extractJson(j?.choices?.[0]?.message?.content || '');
        if (!parsed && attempt <= 4) {
            await sleep(1500);
            return callGroq(prompt, attempt + 1);
        }
        return parsed;
    } catch (err) {
        if (attempt <= 4) {
            await sleep(2500 * attempt);
            return callGroq(prompt, attempt + 1);
        }
        return null;
    }
};

const buildPrompt = (mod, batch) => {
    const list = batch.map(([id, title, lvl, focus]) => `- ${id} | ${title} | CEFR ${lvl} | Focus: ${focus}`).join('\n');
    return `Author EXACTLY ${batch.length} clean, learner-friendly English grammar lessons for Vietnamese TOEIC & IELTS students.
Stage: ${mod.title}
Lessons to author:
${list}

Return STRICT JSON matching this exact schema:
{
  "items": [
    {
      "id": "exact id e.g. en_g61",
      "title": "Clean concise English (Vietnamese) title",
      "level": "A1|A2|B1|B2|C1|C2",
      "summary": "1-2 crisp sentences in Vietnamese explaining core usage",
      "summaryEn": "1 crisp English sentence summarizing the grammar rule (under 24 words)",
      "summaryJa": "1 natural concise Japanese sentence explaining the rule",
      "formulas": [
        { "name": "Short label", "pattern": "Clear formula", "signal": "Key signals or usage note in Vietnamese" }
      ],
      "traps": [
        "Concrete exam/learner mistake to avoid in Vietnamese"
      ],
      "examples": [
        { "en": "Natural realistic English sentence", "vi": "Natural Vietnamese translation" }
      ],
      "quiz": [
        {
          "q": "Natural sentence with ____ blank",
          "options": ["opt0", "opt1", "opt2", "opt3"],
          "answer": 0,
          "explain": "Concise Vietnamese explanation of why options[answer] is the ONLY correct choice",
          "explainEn": "Concise English explanation"
        }
      ]
    }
  ]
}

STRICT QUALITY RULES per lesson:
- 2 to 3 formulas (concise, scannable)
- 2 practical traps
- 2 realistic natural examples (appropriate to CEFR level)
- EXACTLY 4 multiple-choice quiz questions, each with 4 distinct options and integer answer (0..3) verified 100% accurate.`;
};

const validateItem = (item) => {
    if (!item?.id || !item?.title || !item?.summary) return false;
    if (!Array.isArray(item.formulas) || item.formulas.length < 2) return false;
    if (!Array.isArray(item.examples) || item.examples.length < 2) return false;
    if (!Array.isArray(item.quiz) || item.quiz.length < 4) return false;
    for (const q of item.quiz) {
        if (!q?.q || !Array.isArray(q.options) || q.options.length !== 4) return false;
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return false;
        if (!q.explain) return false;
    }
    return true;
};

const saveCheckpoint = (existingMap) => {
    const outputModules = MODULES.map(m => ({
        id: m.id,
        title: m.title,
        level: m.level,
        badge: m.badge,
        color: m.color,
        items: m.points.map(([id, , lvl]) => {
            const it = existingMap.get(id);
            if (!it) return null;
            return {
                ...it,
                level: it.level || lvl,
                moduleId: m.id,
                moduleTitle: m.title,
                badge: m.badge
            };
        }).filter(Boolean)
    }));

    const totalPoints = outputModules.reduce((s, m) => s + m.items.length, 0);
    const totalQuiz = outputModules.reduce((s, m) => s + m.items.reduce((q, it) => q + (it.quiz?.length || 0), 0), 0);

    const payload = {
        version: 2,
        generatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        totalPoints,
        totalQuiz,
        modules: outputModules
    };

    const jsonStr = JSON.stringify(payload, null, 2);
    fs.writeFileSync(OUT_FILE, jsonStr, 'utf8');
    fs.writeFileSync(LEGACY_FILE, jsonStr, 'utf8');
    return { totalPoints, totalQuiz };
};

async function main() {
    const existingMap = new Map();
    for (const f of [OUT_FILE, LEGACY_FILE]) {
        if (!fs.existsSync(f)) continue;
        try {
            const parsed = JSON.parse(fs.readFileSync(f, 'utf8'));
            for (const mod of parsed.modules || []) {
                for (const pt of mod.items || []) {
                    if (validateItem(pt) && !existingMap.has(pt.id)) {
                        existingMap.set(pt.id, pt);
                    }
                }
            }
        } catch (_) {}
    }

    const plannedIds = MODULES.flatMap(m => m.points.map(p => p[0]));
    console.log(`Planned grammar points: ${plannedIds.length} (cached valid: ${existingMap.size})`);

    for (const mod of MODULES) {
        const missing = mod.points.filter(([id]) => !existingMap.has(id));
        if (missing.length === 0) {
            console.log(`[${mod.id}] All ${mod.points.length} lessons ready.`);
            continue;
        }
        // Generate 3 lessons per call -> rich 4-question quizzes with zero JSON truncation
        for (let i = 0; i < missing.length; i += 3) {
            const batch = missing.slice(i, i + 3);
            console.log(`  Generating ${mod.id} [${batch.map(b => b[0]).join(', ')}]...`);
            const parsed = await callGroq(buildPrompt(mod, batch));
            let accepted = 0;
            for (const item of parsed?.items || []) {
                if (validateItem(item)) {
                    existingMap.set(item.id, item);
                    accepted++;
                }
            }
            const stats = saveCheckpoint(existingMap);
            console.log(`  -> accepted ${accepted}/${batch.length} | total: ${stats.totalPoints}/120 lessons, ${stats.totalQuiz} Qs`);
            await sleep(1200);
        }
    }

    // Retry pass for any single straggler that failed schema validation
    const stillMissing = [];
    for (const mod of MODULES) {
        for (const pt of mod.points) {
            if (!existingMap.has(pt[0])) stillMissing.push({ mod, pt });
        }
    }
    if (stillMissing.length > 0) {
        console.log(`Retrying ${stillMissing.length} straggler lessons...`);
        for (let i = 0; i < stillMissing.length; i += 2) {
            const slice = stillMissing.slice(i, i + 2);
            const parsed = await callGroq(buildPrompt(slice[0].mod, slice.map(s => s.pt)));
            for (const item of parsed?.items || []) {
                if (validateItem(item)) existingMap.set(item.id, item);
            }
            saveCheckpoint(existingMap);
            await sleep(1200);
        }
    }

    const finalStats = saveCheckpoint(existingMap);
    console.log('GRAMMAR_120_COMPLETE:', finalStats);
}

main().catch(err => {
    console.error('GRAMMAR_120_ERROR:', err);
    process.exit(1);
});
