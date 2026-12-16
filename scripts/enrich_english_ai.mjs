#!/usr/bin/env node
/**
 * QuizKi AI Batch English Vocabulary Enricher & Themed Deck Builder
 * ------------------------------------------------------------------
 * Generates 100% original, copyright-clean, commercial-grade TOEIC & IELTS
 * vocabulary entries (crisp Vietnamese meanings, IPA, Word Family, Paraphrases,
 * Collocations, and authentic exam example sentences + Vietnamese translations).
 *
 * Supports:
 *   - Groq Llama 3.3 70B (auto-reads VITE_GROQ_API_KEY / GROQ_API_KEY from .env)
 *   - Google Gemini 2.5 Flash (reads GEMINI_API_KEY / --gemini-key)
 *
 * Usage:
 *   # 1. Generate 20 curated themed TOEIC & IELTS decks (~400–500 words) with resume support:
 *   node scripts/enrich_english_ai.mjs --mode themed
 *
 *   # 2. Enrich open-corpus packs (tsl / nawl / bsl / ngsl) in place with checkpoint resume:
 *   node scripts/enrich_english_ai.mjs --mode pack --pack tsl --limit 200
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Load .env silently without logging secret values
const loadEnv = () => {
    const map = { ...process.env };
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
        for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
            const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
            if (m && !map[m[1]]) {
                map[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
            }
        }
    }
    return map;
};

const ENV = loadEnv();
const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
    const i = args.indexOf(flag);
    return (i !== -1 && i + 1 < args.length) ? args[i + 1] : fallback;
};

const mode = getArg('--mode', 'themed');
const providerArg = getArg('--provider', '');
const geminiKey = getArg('--gemini-key', ENV.GEMINI_API_KEY || ENV.VITE_GEMINI_API_KEY || '');
const groqKey = getArg('--groq-key', ENV.GROQ_API_KEY || ENV.VITE_GROQ_API_KEY || '');
const provider = providerArg || (geminiKey ? 'gemini' : (groqKey ? 'groq' : ''));

if (!provider) {
    console.error('Error: No API key found. Set GEMINI_API_KEY or VITE_GROQ_API_KEY in .env.');
    process.exit(1);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const GROQ_MODEL_POOL = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
let groqModelCursor = 0;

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
            if (res.status === 429 && attempt <= 4) {
                await sleep(4000 * attempt);
                return callLLM(prompt, attempt + 1);
            }
            if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
            const j = await res.json();
            return j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }

        // Groq 3-model rotation for 3x throughput & automatic 429 failover
        const pinnedModel = getArg('--model', '');
        const groqModel = pinnedModel || GROQ_MODEL_POOL[groqModelCursor % GROQ_MODEL_POOL.length];
        groqModelCursor++;

        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${groqKey}`
            },
            body: JSON.stringify({
                model: groqModel,
                temperature: 0.2,
                max_completion_tokens: 6000,
                response_format: { type: 'json_object' },
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert Vietnamese-English TOEIC & IELTS lexicographer. Output ONLY strict valid JSON with crisp, accurate Vietnamese translations (no archaic dictionary tags, no fluff).'
                    },
                    { role: 'user', content: prompt }
                ]
            })
        });
        if (res.status === 429 && attempt <= 8) {
            if (!pinnedModel && attempt % GROQ_MODEL_POOL.length !== 0) {
                // Immediately try next model in pool with tiny pause
                console.log(`  [${groqModel}] 429 -> rotating model (attempt ${attempt})...`);
                await sleep(1200);
                return callLLM(prompt, attempt + 1);
            }
            const waitSec = Math.min(20, Number(res.headers.get('retry-after')) || (6 * attempt));
            console.log(`  All Groq models throttled, waiting ${waitSec}s (attempt ${attempt})...`);
            await sleep(waitSec * 1000);
            return callLLM(prompt, attempt + 1);
        }
        if (!res.ok) {
            const errTxt = await res.text();
            throw new Error(`Groq (${groqModel}) HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
        }
        const j = await res.json();
        return j?.choices?.[0]?.message?.content || '';
    } catch (err) {
        if (attempt <= 4) {
            await sleep(2500 * attempt);
            return callLLM(prompt, attempt + 1);
        }
        throw err;
    }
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

// 20 High-Yield Curated TOEIC & IELTS Topics (10 TOEIC + 10 IELTS = 400 clean original cards!)
const THEMED_SPECS = [
    // --- 10 TOEIC BUSINESS & WORKPLACE TOPICS ---
    {
        id: 'toeic_contracts', track: 'toeic', badge: 'TOEIC 650+ • Hợp đồng', level: 'TOEIC 650', accent: 'emerald',
        title: 'Contracts & Agreements (Hợp đồng & Thỏa thuận)',
        subtitle: '20 từ tủ Part 5–7 về ký kết, điều khoản, tuân thủ và gia hạn hợp đồng',
        words: ['abide', 'agreement', 'assurance', 'cancellation', 'clause', 'comply', 'draft', 'engage', 'establish', 'obligate', 'party', 'provision', 'renew', 'resolve', 'specify', 'stipulate', 'terminate', 'valid', 'binding', 'amendment']
    },
    {
        id: 'toeic_marketing', track: 'toeic', badge: 'TOEIC 650+ • Marketing', level: 'TOEIC 650', accent: 'sky',
        title: 'Marketing, Sales & Branding (Tiếp thị & Bán hàng)',
        subtitle: '20 từ cốt lõi về chiến dịch quảng bá, khảo sát thị trường và doanh số',
        words: ['attract', 'campaign', 'compare', 'compete', 'consume', 'convince', 'currently', 'demographic', 'endorse', 'expand', 'fad', 'inspire', 'launch', 'market', 'persuade', 'productive', 'promote', 'satisfaction', 'strategy', 'target']
    },
    {
        id: 'toeic_hr_recruiting', track: 'toeic', badge: 'TOEIC 600+ • Nhân sự', level: 'TOEIC 600', accent: 'teal',
        title: 'Human Resources & Recruiting (Tuyển dụng & Nhân sự)',
        subtitle: '20 từ hay ra nhất trong thông báo tuyển dụng, phỏng vấn và đánh giá nhân viên',
        words: ['applicant', 'appraise', 'background', 'candidate', 'commensurate', 'conduct', 'credential', 'eligible', 'hire', 'mentor', 'orientation', 'payroll', 'probation', 'proficient', 'qualified', 'recruit', 'resign', 'retention', 'submit', 'vacancy']
    },
    {
        id: 'toeic_finance_accounting', track: 'toeic', badge: 'TOEIC 750+ • Tài chính', level: 'TOEIC 750', accent: 'amber',
        title: 'Finance, Accounting & Budgets (Tài chính & Kế toán)',
        subtitle: '20 từ chuyên sâu về ngân sách, kiểm toán, hóa đơn, hoàn phí và lợi nhuận',
        words: ['allocate', 'asset', 'audit', 'balance', 'budget', 'capital', 'deficit', 'depreciate', 'discrepancy', 'dividend', 'expenditure', 'fiscal', 'forecast', 'invoice', 'liability', 'merger', 'overhead', 'profitable', 'reimburse', 'revenue']
    },
    {
        id: 'toeic_office_ops', track: 'toeic', badge: 'TOEIC 600+ • Văn phòng', level: 'TOEIC 600', accent: 'emerald',
        title: 'Office Operations & Procedures (Vận hành Văn phòng)',
        subtitle: '20 từ thực chiến trong email nội bộ, quy trình, bảo trì và thiết bị văn phòng',
        words: ['accessible', 'accommodate', 'adjacent', 'assemble', 'authorize', 'collaborate', 'coordinate', 'delegate', 'distribute', 'efficient', 'facility', 'implement', 'inspect', 'maintain', 'mandatory', 'notify', 'procedure', 'relocate', 'revise', 'streamline']
    },
    {
        id: 'toeic_logistics_shipping', track: 'toeic', badge: 'TOEIC 700+ • Vận tải', level: 'TOEIC 700', accent: 'sky',
        title: 'Logistics, Inventory & Shipping (Kho vận & Giao hàng)',
        subtitle: '20 từ khóa tủ Part 3, 4 & 7 về tồn kho, xuất nhập khẩu và đơn hàng',
        words: ['cargo', 'carrier', 'consignment', 'customs', 'defect', 'deliver', 'dispatch', 'expedite', 'freight', 'fulfill', 'inventory', 'merchandise', 'order', 'outsource', 'packaging', 'procurement', 'shipment', 'shortage', 'supplier', 'warehouse']
    },
    {
        id: 'toeic_meetings_events', track: 'toeic', badge: 'TOEIC 650+ • Hội nghị', level: 'TOEIC 650', accent: 'teal',
        title: 'Conferences, Meetings & Travel (Hội nghị & Công tác)',
        subtitle: '20 từ hay gặp về lịch trình, đặt vé, khách sạn, diễn giả và sự kiện công ty',
        words: ['agenda', 'attendee', 'banquet', 'boardroom', 'book', 'briefing', 'chair', 'commute', 'complimentary', 'confirm', 'consensus', 'convention', 'itinerary', 'keynote', 'lodging', 'postpone', 'reschedule', 'tentative', 'unanimous', 'venue']
    },
    {
        id: 'toeic_customer_service', track: 'toeic', badge: 'TOEIC 650+ • CSKH', level: 'TOEIC 650', accent: 'amber',
        title: 'Customer Service & Warranties (Bảo hành & Khiếu nại)',
        subtitle: '20 từ xuất hiện liên tục trong thư phản hồi khách hàng, đổi trả và bảo hành',
        words: ['apologize', 'assist', 'compensate', 'complaint', 'courteous', 'coverage', 'exchange', 'expire', 'faulty', 'feedback', 'guarantee', 'inconvenience', 'inquiry', 'prompt', 'receipt', 'refund', 'remedy', 'replace', 'representative', 'warranty']
    },
    {
        id: 'toeic_tech_manufacturing', track: 'toeic', badge: 'TOEIC 750+ • Kỹ thuật', level: 'TOEIC 750', accent: 'emerald',
        title: 'Technology, IT & Manufacturing (Công nghệ & Sản xuất)',
        subtitle: '20 từ vựng về phần mềm, nâng cấp hệ thống, sản xuất và kiểm soát chất lượng',
        words: ['automate', 'compatible', 'component', 'configure', 'customize', 'database', 'deploy', 'diagnostic', 'durable', 'encrypt', 'enhance', 'malfunction', 'obsolete', 'optimize', 'outage', 'prototype', 'reliable', 'specification', 'troubleshoot', 'upgrade']
    },
    {
        id: 'toeic_real_estate_media', track: 'toeic', badge: 'TOEIC 750+ • Truyền thông', level: 'TOEIC 750', accent: 'sky',
        title: 'Real Estate, Media & Dining (Bất động sản & Truyền thông)',
        subtitle: '20 từ vựng thuê văn phòng, báo chí, xuất bản và nhà hàng sự kiện',
        words: ['amenity', 'appreciate', 'broadcast', 'circulation', 'commence', 'cater', 'editorial', 'feature', 'furnish', 'headline', 'lease', 'occupant', 'patron', 'premises', 'press', 'renovate', 'signature', 'subscribe', 'tenant', 'utility']
    },

    // --- 10 IELTS ACADEMIC TOPICS (BAND 6.5–8.5+) ---
    {
        id: 'ielts_environment', track: 'ielts', badge: 'IELTS 7.0+ • Môi trường', level: 'IELTS 7.0', accent: 'emerald',
        title: 'Environment & Climate Action (Môi trường & Khí hậu)',
        subtitle: '20 từ học thuật ăn điểm Lexical Resource cho chủ đề môi trường & năng lượng',
        words: ['biodiversity', 'catastrophic', 'conservation', 'contaminate', 'deforestation', 'deplete', 'ecosystem', 'emission', 'erosion', 'exacerbate', 'habitat', 'irreversible', 'mitigate', 'pollutant', 'preserve', 'renewable', 'scarce', 'sustainable', 'toxic', 'vulnerable']
    },
    {
        id: 'ielts_education', track: 'ielts', badge: 'IELTS 7.0+ • Giáo dục', level: 'IELTS 7.0', accent: 'teal',
        title: 'Education, Pedagogy & Research (Giáo dục & Nghiên cứu)',
        subtitle: '20 từ chuẩn NAWL cho IELTS Reading & Writing Task 2 về trường học và đào tạo',
        words: ['acquire', 'aptitude', 'assessment', 'cognitive', 'compulsory', 'curriculum', 'discipline', 'empirical', 'enrol', 'foster', 'holistic', 'illiteracy', 'literacy', 'nurture', 'pedagogy', 'plagiarism', 'prestigious', 'proficiency', 'scholarship', 'vocational']
    },
    {
        id: 'ielts_technology_ai', track: 'ielts', badge: 'IELTS 7.5+ • Công nghệ', level: 'IELTS 7.5', accent: 'sky',
        title: 'Technology, AI & Automation (Công nghệ & Trí tuệ nhân tạo)',
        subtitle: '20 từ học thuật C1–C2 về AI, quyền riêng tư số, tự động hóa và đổi mới',
        words: ['algorithm', 'breakthrough', 'cybersecurity', 'digital', 'disruptive', 'ethical', 'indispensable', 'inevitable', 'innovation', 'obsolescence', 'pervasive', 'pioneer', 'privacy', 'proliferation', 'revolutionize', 'sophisticated', 'surveillance', 'technological', 'transformative', 'ubiquitous']
    },
    {
        id: 'ielts_health_medicine', track: 'ielts', badge: 'IELTS 7.0+ • Sức khỏe', level: 'IELTS 7.0', accent: 'amber',
        title: 'Health, Lifestyle & Medicine (Sức khỏe & Y tế cộng đồng)',
        subtitle: '20 từ vựng chủ đề bệnh lý, lối sống ít vận động, dinh dưỡng và y tế dự phòng',
        words: ['addictive', 'alleviate', 'chronic', 'contagious', 'detrimental', 'diagnose', 'epidemic', 'immune', 'longevity', 'malnutrition', 'mental', 'nutritious', 'obesity', 'pandemic', 'preventive', 'rehabilitation', 'resilience', 'sedentary', 'symptom', 'well-being']
    },
    {
        id: 'ielts_urbanization', track: 'ielts', badge: 'IELTS 7.5+ • Đô thị hóa', level: 'IELTS 7.5', accent: 'emerald',
        title: 'Urbanization & Infrastructure (Đô thị hóa & Giao thông)',
        subtitle: '20 từ trọng tâm về quy hoạch thành phố, ùn tắc, nhà ở và giao thông công cộng',
        words: ['affordable', 'commuter', 'congestion', 'cosmopolitan', 'densely', 'gentrification', 'housing', 'infrastructure', 'inhabitant', 'livable', 'metropolis', 'migration', 'municipal', 'overcrowded', 'pedestrian', 'residential', 'sanitation', 'sprawl', 'suburban', 'transit']
    },
    {
        id: 'ielts_economy_globalization', track: 'ielts', badge: 'IELTS 7.5+ • Kinh tế', level: 'IELTS 7.5', accent: 'teal',
        title: 'Economy & Globalization (Kinh tế & Toàn cầu hóa)',
        subtitle: '20 từ C1 cho Writing Task 2 về tăng trưởng, bất bình đẳng, lạm phát và thương mại',
        words: ['affluent', 'austerity', 'commodity', 'consumption', 'disparity', 'domestic', 'entrepreneur', 'fluctuate', 'globalization', 'incentive', 'inequality', 'inflation', 'lucrative', 'monopoly', 'poverty', 'prosperity', 'recession', 'stagnant', 'subsidize', 'tariff']
    },
    {
        id: 'ielts_government_law', track: 'ielts', badge: 'IELTS 7.5+ • Chính sách', level: 'IELTS 7.5', accent: 'sky',
        title: 'Government, Policy & Crime (Chính sách & Pháp luật)',
        subtitle: '20 từ học thuật về lập pháp, thuế, ngăn chặn tội phạm và trách nhiệm công dân',
        words: ['accountable', 'advocate', 'amend', 'bureaucracy', 'censorship', 'civic', 'deterrent', 'enforce', 'impose', 'incarcerate', 'intervention', 'jurisdiction', 'legislation', 'offender', 'penalty', 'policy', 'regulate', 'rehabilitate', 'transparent', 'welfare']
    },
    {
        id: 'ielts_culture_society', track: 'ielts', badge: 'IELTS 7.0+ • Xã hội', level: 'IELTS 7.0', accent: 'amber',
        title: 'Culture, Heritage & Media (Văn hóa, Di sản & Truyền thông)',
        subtitle: '20 từ ăn điểm Speaking & Writing về bản sắc văn hóa, di sản và mạng xã hội',
        words: ['assimilate', 'authentic', 'bias', 'cohesion', 'commercialize', 'contemporary', 'conventional', 'cultural', 'diversity', 'heritage', 'identity', 'indigenous', 'influence', 'mainstream', 'misinformation', 'multicultural', 'norm', 'preserve', 'stereotype', 'tradition']
    },
    {
        id: 'ielts_work_career', track: 'ielts', badge: 'IELTS 7.0+ • Việc làm', level: 'IELTS 7.0', accent: 'emerald',
        title: 'Work, Automation & Balance (Nghề nghiệp & Cân bằng sống)',
        subtitle: '20 từ cho IELTS Speaking Part 1–3 & Task 2 về thị trường lao động hiện đại',
        words: ['ambitious', 'autonomous', 'burnout', 'career', 'collaborative', 'competence', 'demanding', 'flexibility', 'fulfilling', 'freelance', 'hierarchy', 'income', 'jobless', 'meritocracy', 'occupation', 'productivity', 'remuneration', 'rewarding', 'unemployment', 'workforce']
    },
    {
        id: 'ielts_academic_verbs', track: 'ielts', badge: 'IELTS 8.0+ • Writing Verbs', level: 'IELTS 8.0', accent: 'teal',
        title: 'High-Band Academic Verbs & Transitions (Động từ Học thuật Band 8.0)',
        subtitle: '20 động từ & từ nối xương sống nâng cấp mọi bài IELTS Writing & Reading Paraphrase',
        words: ['acknowledge', 'attribute', 'bolster', 'compel', 'contradict', 'correlate', 'curb', 'demonstrate', 'diminish', 'elucidate', 'emphasize', 'hinder', 'imply', 'instigate', 'justify', 'necessitate', 'prevail', 'substantiate', 'undermine', 'yield']
    }
];

const buildPromptForWords = (words, track, topicTitle) => {
    const contextHint = track === 'ielts'
        ? 'IELTS Academic Reading / Writing Task 2 / Speaking Band 7.0–8.5'
        : 'TOEIC Listening & Reading Part 1–7 workplace & business context';

    return `Create high-quality English-Vietnamese vocabulary cards for ${contextHint}.
Topic: ${topicTitle}
Words to process (EXACTLY these ${words.length} words in order): ${words.join(', ')}

Return ONLY valid JSON with shape:
{
  "cards": [
    {
      "front": "exact English word",
      "ipa": "/US IPA transcription/",
      "pos": "n | v | adj | adv | prep",
      "back": "Short, natural, exam-accurate Vietnamese meaning (max 8 Vietnamese words, NO dictionary tags)",
      "wordFamily": "2-3 related forms e.g. comply (v) • compliance (n) • compliant (adj)",
      "synonym": "2-3 accurate English synonyms/paraphrases",
      "collocations": "2-3 high-frequency exam collocations",
      "example": "1 natural, realistic ${track.toUpperCase()} sentence (10-18 words) using the target word",
      "exampleMeaning": "Natural Vietnamese translation of the example sentence",
      "nuance": "1 short practical exam tip in Vietnamese (max 18 words)"
    }
  ]
}`;
};

const runThemedMode = async () => {
    const outFile = path.join(OUT_DIR, 'themed_decks.json');
    let existingDecks = [];
    if (fs.existsSync(outFile)) {
        try {
            const parsed = JSON.parse(fs.readFileSync(outFile, 'utf8'));
            existingDecks = Array.isArray(parsed.decks) ? parsed.decks : [];
        } catch (_) {}
    }

    const doneMap = new Map(existingDecks.map(d => [d.id, d]));
    const filterTopic = getArg('--topic', '');
    const specs = filterTopic ? THEMED_SPECS.filter(s => s.id === filterTopic) : THEMED_SPECS;

    console.log(`Starting AI Themed Deck Builder (${provider}) — ${specs.length} topics (${doneMap.size} already cached)...`);

    for (let i = 0; i < specs.length; i++) {
        const spec = specs[i];
        const cached = doneMap.get(spec.id);
        if (cached && Array.isArray(cached.words) && cached.words.length >= spec.words.length - 2) {
            console.log(`[${i + 1}/${specs.length}] Skipping cached ${spec.id} (${cached.words.length} words)`);
            continue;
        }

        console.log(`[${i + 1}/${specs.length}] Generating ${spec.id} (${spec.words.length} words)...`);
        // Split 20 words into two 10-word batches so JSON is never truncated
        const allCards = [];
        for (let b = 0; b < spec.words.length; b += 10) {
            const batch = spec.words.slice(b, b + 10);
            const raw = await callLLM(buildPromptForWords(batch, spec.track, spec.title));
            const parsed = parseJsonSafe(raw);
            const cards = Array.isArray(parsed?.cards) ? parsed.cards : [];
            for (const c of cards) {
                if (!c?.front || !c?.back) continue;
                allCards.push({
                    front: String(c.front).trim(),
                    ipa: String(c.ipa || '').trim(),
                    pos: String(c.pos || '').trim(),
                    level: spec.level,
                    back: String(c.back).trim(),
                    wordFamily: String(c.wordFamily || '').trim(),
                    synonym: String(c.synonym || '').trim(),
                    collocations: String(c.collocations || '').trim(),
                    example: String(c.example || '').trim(),
                    exampleMeaning: String(c.exampleMeaning || '').trim(),
                    nuance: String(c.nuance || '').trim()
                });
            }
            await sleep(900);
        }

        doneMap.set(spec.id, {
            id: spec.id,
            track: spec.track,
            badge: spec.badge,
            level: spec.level,
            accent: spec.accent,
            title: spec.title,
            subtitle: spec.subtitle,
            words: allCards
        });

        // Checkpoint save after every single topic!
        const orderedDecks = THEMED_SPECS.map(s => doneMap.get(s.id)).filter(Boolean);
        const totalWords = orderedDecks.reduce((acc, d) => acc + d.words.length, 0);
        fs.writeFileSync(outFile, JSON.stringify({
            version: 1,
            generatedAt: new Date().toISOString(),
            provider,
            totalDecks: orderedDecks.length,
            totalWords,
            decks: orderedDecks
        }, null, 2), 'utf8');
        console.log(`  Saved ${spec.id}: ${allCards.length} cards (Total so far: ${totalWords})`);
    }

    const finalData = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    console.log(`ALL DONE! ${finalData.totalDecks} themed decks, ${finalData.totalWords} commercial-grade TOEIC/IELTS cards saved to ${outFile}`);
};

const runPackMode = async () => {
    const packId = getArg('--pack', 'tsl');
    const limit = Math.max(10, Number(getArg('--limit', '100')) || 100);
    const filePath = path.join(OUT_DIR, `${packId}.json`);
    if (!fs.existsSync(filePath)) {
        console.error(`Pack not found: ${filePath}. Run build_english_corpus.mjs first.`);
        process.exit(1);
    }

    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const targets = pack.words.filter(w => !w.ai).slice(0, limit);
    console.log(`Enriching ${targets.length} words in ${packId}.json via ${provider}...`);

    for (let i = 0; i < targets.length; i += 12) {
        const batch = targets.slice(i, i + 12);
        const raw = await callLLM(buildPromptForWords(batch.map(x => x.w), pack.track || 'toeic', pack.title));
        const parsed = parseJsonSafe(raw);
        const byWord = new Map((parsed?.cards || []).map(c => [String(c.front || '').toLowerCase().trim(), c]));

        for (const item of batch) {
            const c = byWord.get(item.w.toLowerCase());
            if (!c) continue;
            if (c.ipa) item.p = c.ipa;
            if (c.pos) item.pos = c.pos;
            if (c.back) item.m = c.back;
            if (c.wordFamily) item.wf = c.wordFamily;
            if (c.synonym) item.syn = c.synonym;
            if (c.collocations) item.col = c.collocations;
            if (c.example) item.ex = c.example;
            if (c.exampleMeaning) item.exm = c.exampleMeaning;
            if (c.nuance) item.nu = c.nuance;
            item.ai = 1;
        }
        fs.writeFileSync(filePath, JSON.stringify(pack), 'utf8');
        console.log(`  Enriched ${Math.min(i + 12, targets.length)}/${targets.length} words in ${packId}.json`);
        await sleep(1000);
    }
    console.log(`Finished enriching ${packId}.json!`);
};

(mode === 'pack' ? runPackMode() : runThemedMode()).catch(err => {
    console.error('Enricher failed:', err.message);
    process.exit(1);
});
