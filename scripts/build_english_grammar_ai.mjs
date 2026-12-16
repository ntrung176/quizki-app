#!/usr/bin/env node
/**
 * QuizKi 60-Point English Grammar Database Builder (A1 -> TOEIC B2 -> IELTS C1 + Traps)
 * Outputs lazy-loaded `public/data/english/grammar_60.json` (0 KB JS bundle overhead).
 * Supports Groq Llama 3.3 70B or Gemini 2.5 Flash via `.env`, with checkpoint resume.
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_FILE = path.resolve(process.cwd(), 'public', 'data', 'english', 'grammar_60.json');
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });

const loadEnv = () => {
    const map = { ...process.env };
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
        for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
            const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
            if (m && !map[m[1]]) map[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
        }
    }
    return map;
};

const ENV = loadEnv();
const geminiKey = ENV.GEMINI_API_KEY || ENV.VITE_GEMINI_API_KEY || '';
const groqKey = ENV.GROQ_API_KEY || ENV.VITE_GROQ_API_KEY || '';
const provider = geminiKey ? 'gemini' : (groqKey ? 'groq' : '');

if (!provider) {
    console.error('No GEMINI_API_KEY or VITE_GROQ_API_KEY found.');
    process.exit(1);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const callLLM = async (prompt, attempt = 1) => {
    try {
        if (provider === 'gemini') {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.25, responseMimeType: 'application/json' }
                })
            });
            if (res.status === 429 && attempt <= 5) { await sleep(4000 * attempt); return callLLM(prompt, attempt + 1); }
            if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
            const j = await res.json();
            return j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }

        const modelArgIdx = process.argv.indexOf('--model');
        const groqModel = (modelArgIdx !== -1 && process.argv[modelArgIdx + 1]) ? process.argv[modelArgIdx + 1] : 'openai/gpt-oss-120b';
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
            body: JSON.stringify({
                model: groqModel,
                temperature: 0.2,
                max_completion_tokens: 6000,
                response_format: { type: 'json_object' },
                messages: [
                    {
                        role: 'system',
                        content: 'You are a senior Vietnamese IELTS 9.0 & TOEIC 990 grammar curriculum author. Return ONLY strict valid JSON with crisp, accurate Vietnamese explanations and natural English exam examples.'
                    },
                    { role: 'user', content: prompt }
                ]
            })
        });
        if (res.status === 429 && attempt <= 6) {
            const waitSec = Number(res.headers.get('retry-after')) || (7 * attempt);
            console.log(`  Rate limited, waiting ${waitSec}s (attempt ${attempt})...`);
            await sleep(waitSec * 1000);
            return callLLM(prompt, attempt + 1);
        }
        if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
        const j = await res.json();
        return j?.choices?.[0]?.message?.content || '';
    } catch (err) {
        if (attempt <= 3) { await sleep(2500 * attempt); return callLLM(prompt, attempt + 1); }
        throw err;
    }
};

const MODULES = [
    {
        id: 'foundation',
        title: 'Chặng 1: Nền tảng A1–A2 (10 chuyên đề)',
        level: 'A1–A2',
        badge: 'Nền tảng bắt buộc',
        color: 'emerald',
        points: [
            ['en_g01', 'Present Simple (Hiện tại đơn)', 'A1', 'Thói quen, sự thật hiển nhiên, lịch trình cố định'],
            ['en_g02', 'Present Continuous (Hiện tại tiếp diễn)', 'A1', 'Hành động đang diễn ra & kế hoạch đã chốt'],
            ['en_g03', 'Past Simple (Quá khứ đơn)', 'A1', 'Sự việc đã chấm dứt trong quá khứ & IELTS Task 1 số liệu cũ'],
            ['en_g04', 'Past Continuous (Quá khứ tiếp diễn)', 'A2', 'Hành động đang xảy ra tại mốc quá khứ & while/when'],
            ['en_g05', 'Present Perfect (Hiện tại hoàn thành)', 'A2', 'Kéo dài đến hiện tại, kinh nghiệm & since/for/over the past'],
            ['en_g06', 'Future Simple & Be going to (Tương lai)', 'A2', 'Dự đoán, quyết định tức thì và dự định có kế hoạch'],
            ['en_g07', 'Articles: a / an / the / Ø (Mạo từ)', 'A2', 'Quy tắc chọn mạo từ chuẩn viết học thuật & TOEIC'],
            ['en_g08', 'Countable, Uncountable & Quantifiers (Lượng từ)', 'A2', 'much/many, some/any, a lot of, danh từ luôn không đếm được'],
            ['en_g09', 'Pronouns & Possessives (Đại từ & Sở hữu)', 'A2', 'Phân biệt S / O / Possessive Adj / Possessive Pronoun'],
            ['en_g10', 'Prepositions of Time & Place (in / on / at / by / until)', 'A2', 'Giới từ thời gian, địa điểm & hạn chót trong email TOEIC']
        ]
    },
    {
        id: 'verbs_tenses',
        title: 'Chặng 2: Thì nâng cao & Động từ B1–B2 (10 chuyên đề)',
        level: 'B1–B2',
        badge: 'TOEIC 550–700',
        color: 'sky',
        points: [
            ['en_g11', 'Past Perfect (Quá khứ hoàn thành)', 'B1', 'Hành động xảy ra trước một mốc/hành động khác trong quá khứ'],
            ['en_g12', 'Present Perfect Continuous (HTHT Tiếp diễn)', 'B1', 'Nhấn mạnh tính liên tục kéo dài từ quá khứ đến hiện tại'],
            ['en_g13', 'Future Perfect (Tương lai hoàn thành)', 'B2', 'Dấu hiệu kinh điển by + mốc tương lai (will have V3)'],
            ['en_g14', 'Sequence of Tenses (Phối hợp Thì)', 'B1', 'Quy tắc phối hợp thì với before, after, when, as soon as, until'],
            ['en_g15', 'Modal Verbs (must / have to / should / may / might)', 'B1', 'Nghĩa vụ, khuyên nhủ, xin phép và khả năng xảy ra'],
            ['en_g16', 'Perfect Modals (must have / should have / might have V3)', 'B2', 'Suy đoán logic và tiếc nuối về sự việc trong quá khứ'],
            ['en_g17', 'Gerunds (V-ing) & Preposition "to + V-ing"', 'B1', 'Nhóm động từ + V-ing & bẫy look forward to / committed to + V-ing'],
            ['en_g18', 'Infinitives (to V / V-bare)', 'B1', 'Nhóm động từ + to V, động từ tri giác & sai khiến make/let/have'],
            ['en_g19', 'Passive Voice (Câu bị động chuẩn & 2 tân ngữ)', 'B1', 'Chuyển chủ động sang bị động và nhận diện thiếu tân ngữ TOEIC'],
            ['en_g20', 'Impersonal & Process Passive (Bị động IELTS Task 1 & 2)', 'B2', 'Bị động mô tả quy trình & It is widely believed that / be expected to']
        ]
    },
    {
        id: 'toeic_core',
        title: 'Chặng 3: Trọng tâm TOEIC Part 5–6 (10 chuyên đề)',
        level: 'TOEIC 600–850',
        badge: 'Ăn điểm nhanh Part 5',
        color: 'teal',
        points: [
            ['en_g21', 'Word Form Rules (Quy tắc Danh – Động – Tính – Trạng)', 'B1', 'Nhìn đuôi từ & vị trí chỗ trống giải Part 5 trong 5 giây'],
            ['en_g22', 'Adjectives ending in -ly (Bẫy tính từ đuôi -ly)', 'B2', 'timely, costly, quarterly, friendly, likely, daily'],
            ['en_g23', 'Compound Nouns (Cụm danh từ ghép công sở)', 'B2', 'safety regulations, customer satisfaction, sales forecast'],
            ['en_g24', 'Subject–Verb Agreement (Hòa hợp Chủ ngữ – Động từ)', 'B1', 'Xác định chủ ngữ chính khi có cụm giới từ chen giữa'],
            ['en_g25', 'A number of vs The number of & Indefinite Pronouns', 'B2', 'Each/Every/Neither + V ít; A number of + V nhiều vs The number of + V ít'],
            ['en_g26', 'Reflexive Pronouns (myself / themselves / by oneself)', 'B1', 'Nhấn mạnh tự làm & phân biệt với đại từ tân ngữ'],
            ['en_g27', 'Comparatives & Modifiers (So sánh hơn + far/much/slightly)', 'B1', 'Trạng từ nhấn mạnh trước so sánh hơn (cấm dùng very)'],
            ['en_g28', 'Superlatives & Multiple Numbers (twice as... as)', 'B2', 'So sánh nhất, so sánh gấp bội & that of / those of'],
            ['en_g29', 'Correlative Conjunctions (both...and / neither...nor)', 'B1', 'Cặp liên từ tương quan & quy tắc chia động từ theo chủ ngữ gần nhất'],
            ['en_g30', 'Conjunctions vs Prepositions (Although/Despite, Because/Due to)', 'B1', 'Phân biệt nhóm + Mệnh đề (S+V) vs nhóm + Cụm danh từ']
        ]
    },
    {
        id: 'clauses_b2',
        title: 'Chặng 4: Câu phức & Mệnh đề B2 (10 chuyên đề)',
        level: 'B2',
        badge: 'IELTS 6.5 / TOEIC 750',
        color: 'amber',
        points: [
            ['en_g31', 'Relative Clauses (who / whom / which / whose / where)', 'B1', 'Mệnh đề quan hệ xác định và không xác định'],
            ['en_g32', 'Reduced Relative Clauses (Rút gọn V-ing / V3 / to V)', 'B2', 'Rút gọn chủ động, bị động và the first/only + to V'],
            ['en_g33', 'Preposition + Which/Whom & Sentential ", which"', 'B2', 'in which / by whom & mệnh đề ", which" thay cho cả câu trước'],
            ['en_g34', 'Noun Clauses (That / What / Whether / Wh-words)', 'B2', 'Mệnh đề danh từ làm chủ ngữ và tân ngữ'],
            ['en_g35', 'Conditionals Type 0, 1, 2, 3 (Câu điều kiện chuẩn)', 'B1', 'Công thức 4 loại câu điều kiện & unless / provided that'],
            ['en_g36', 'Mixed Conditionals (Câu điều kiện hỗn hợp)', 'B2', 'Giả thuyết quá khứ ảnh hưởng hiện tại (If + had V3, would V)'],
            ['en_g37', 'Conditional Inversion (Should / Were / Had đầu câu)', 'B2', 'Đảo ngữ điều kiện loại 1–2–3 chuẩn email thương mại TOEIC'],
            ['en_g38', 'Wish & If only (Câu ước hiện tại & quá khứ)', 'B1', 'Ước trái hiện tại (V2/were), trái quá khứ (had V3) & than phiền (would V)'],
            ['en_g39', 'Reported Speech (Câu tường thuật & lùi thì)', 'B1', 'Tường thuật câu kể, câu hỏi Yes/No, Wh-question và mệnh lệnh'],
            ['en_g40', 'Causatives (Have/Get sth done & Have sb do sth)', 'B2', 'Cấu trúc nhờ vả/thuê dịch vụ chủ động và bị động rất hay ra TOEIC']
        ]
    },
    {
        id: 'ielts_c1',
        title: 'Chặng 5: Cấu trúc C1 ăn điểm IELTS Band 7.5–9.0 (10 chuyên đề)',
        level: 'C1 • IELTS 7.5+',
        badge: 'Band 7.5–9.0 Grammar',
        color: 'emerald',
        points: [
            ['en_g41', 'Negative Inversion (Not only / Rarely / Seldom / Little)', 'C1', 'Đảo ngữ phủ định đầu câu nâng điểm Grammatical Range'],
            ['en_g42', 'Inversion with Only (Only by / Only after / Under no circumstances)', 'C1', 'Đảo ngữ ở mệnh đề chính sau cụm Only đầu câu'],
            ['en_g43', 'Subjunctive Mood (recommend / essential / imperative that S + V-bare)', 'C1', 'Thức giả định trang trọng chủ động & bị động (be V3)'],
            ['en_g44', 'Participle Clauses (V-ing / V3 / Having V3 đầu câu)', 'C1', 'Gộp 2 mệnh đề cùng chủ ngữ mượt mà, tránh lỗi phân từ treo'],
            ['en_g45', 'Parallelism (Cấu trúc song song học thuật)', 'B2', 'Đồng nhất từ loại và dạng động từ trong liệt kê & so sánh'],
            ['en_g46', 'Cleft Sentences (Câu chẻ nhấn mạnh: It is... that / What... is)', 'C1', 'Nhấn mạnh luận điểm chính trong IELTS Writing & Speaking'],
            ['en_g47', 'Double Comparatives (The more..., the more...)', 'B2', 'Cấu trúc càng... càng... phân tích nguyên nhân – hệ quả'],
            ['en_g48', 'Advanced Concession (Adj/Adv + as/though + S + V; Much as...)', 'C1', 'Diễn đạt nhượng bộ tinh tế thay thế Although thông thường'],
            ['en_g49', 'Academic Discourse Markers (However, Nevertheless, Consequently)', 'B2', 'Dấu câu chuẩn (; however,) và liên kết mạch Coherence Task 2'],
            ['en_g50', 'Academic Hedging (tend to, appear to, be likely to, arguably)', 'C1', 'Tránh khẳng định tuyệt đối quá đà để đạt giọng văn học thuật Band 8.0']
        ]
    },
    {
        id: 'confusable_traps',
        title: 'Chặng 6: 10 Cặp Bẫy Dễ Nhầm Kinh Điển (10 chuyên đề)',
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
            ['en_g60', 'Raise vs Rise & Lay vs Lie', 'B2', 'Ngoại động từ (có tân ngữ) vs Nội động từ (không tân ngữ)']
        ]
    }
];

const buildBatchPrompt = (mod, batchPoints) => {
    const listText = batchPoints.map(([id, title, lvl, focus]) => `- ${id} | ${title} | ${lvl} | Focus: ${focus}`).join('\n');
    return `Create structured English grammar lessons in Vietnamese for TOEIC & IELTS learners.
Module: ${mod.title}
Grammar points to generate (EXACTLY these ${batchPoints.length} items):
${listText}

Return ONLY valid JSON:
{
  "items": [
    {
      "id": "exact id e.g. en_g01",
      "title": "Clean Vietnamese/English title",
      "level": "CEFR/Exam level",
      "summary": "1-2 clear sentences summarizing core use in Vietnamese",
      "formulas": [
        { "name": "Short label", "pattern": "Clear formula e.g. S + have/has + V3/ed", "signal": "Key signals or context in Vietnamese" }
      ],
      "traps": [
        "1-2 concrete TOEIC/IELTS exam traps in Vietnamese"
      ],
      "examples": [
        { "en": "Natural realistic TOEIC/IELTS English sentence", "vi": "Natural Vietnamese translation" }
      ],
      "quiz": [
        {
          "q": "Fill-in-the-blank exam sentence with ____",
          "options": ["optA", "optB", "optC", "optD"],
          "answer": 0,
          "explain": "Concise Vietnamese explanation why this option is the ONLY correct answer"
        }
      ]
    }
  ]
}
Requirements per grammar point:
- 2 to 3 formulas
- 2 traps
- 2 realistic examples
- 2 unambiguous multiple-choice quiz questions (answer is integer 0..3).`;
};

const parseJsonSafe = (raw) => {
    const cleaned = String(raw || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    return JSON.parse(cleaned);
};

const main = async () => {
    let existingMap = new Map();
    if (fs.existsSync(OUT_FILE)) {
        try {
            const parsed = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
            for (const mod of parsed.modules || []) {
                for (const pt of mod.items || []) {
                    if (pt?.id && pt?.quiz?.length >= 2) existingMap.set(pt.id, pt);
                }
            }
        } catch (_) {}
    }

    console.log(`Building 60-Point English Grammar DB via ${provider} (${existingMap.size}/60 cached)...`);

    for (const mod of MODULES) {
        const missing = mod.points.filter(([id]) => !existingMap.has(id));
        if (missing.length === 0) {
            console.log(`Module ${mod.id}: all 10 points cached.`);
            continue;
        }
        // Generate 5 points per call so output JSON is rich & never truncated
        for (let i = 0; i < missing.length; i += 5) {
            const batch = missing.slice(i, i + 5);
            console.log(`  Generating ${mod.id} [${batch.map(b => b[0]).join(', ')}]...`);
            const raw = await callLLM(buildBatchPrompt(mod, batch));
            const parsed = parseJsonSafe(raw);
            for (const item of parsed?.items || []) {
                if (!item?.id || !item?.title || !Array.isArray(item.quiz) || item.quiz.length === 0) continue;
                existingMap.set(item.id, {
                    ...item,
                    moduleId: mod.id,
                    moduleTitle: mod.title,
                    badge: mod.badge
                });
            }

            // Checkpoint save after every 5-point batch
            const outputModules = MODULES.map(m => ({
                id: m.id,
                title: m.title,
                level: m.level,
                badge: m.badge,
                color: m.color,
                items: m.points.map(([id]) => existingMap.get(id)).filter(Boolean)
            }));
            const totalPoints = outputModules.reduce((s, m) => s + m.items.length, 0);
            const totalQuiz = outputModules.reduce((s, m) => s + m.items.reduce((q, it) => q + (it.quiz?.length || 0), 0), 0);

            fs.writeFileSync(OUT_FILE, JSON.stringify({
                version: 1,
                generatedAt: new Date().toISOString(),
                provider,
                totalPoints,
                totalQuiz,
                modules: outputModules
            }, null, 2), 'utf8');
            console.log(`  Checkpoint saved: ${totalPoints}/60 points, ${totalQuiz} quiz Qs`);
            await sleep(1000);
        }
    }

    const finalJson = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    console.log(`DONE! 60-Point English Grammar DB ready: ${finalJson.totalPoints} points, ${finalJson.totalQuiz} practice questions.`);
};

main().catch(err => {
    console.error('Grammar builder error:', err.message);
    process.exit(1);
});
