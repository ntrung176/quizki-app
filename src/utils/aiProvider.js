// --- AI Provider: OpenRouter Only ---
// Sử dụng duy nhất OpenRouter (Gemini 2.5 Flash) cho tất cả AI generation

// ============== KANJI → HÁN VIỆT LOOKUP ==============
export { getSinoVietnamese } from './kanjiHVLookup';
import { getSinoVietnamese } from './kanjiHVLookup';
import { generateFuriganaText, ensureFuriganaFormat, cleanJapaneseExampleSentence } from './furiganaHelper';
import { db } from '../config/firebase';
import { doc, getDoc, getDocs, collection, query, collectionGroup, setDoc, updateDoc, where } from 'firebase/firestore';
import { normalizePosKey } from '../config/constants';
import { isEnglishText } from './englishVocab';
import { getLanguageService } from '../languages';
import { getJotobaKanjiData } from '../data/jotobaKanjiData';
import { assertCanAffordAi, canAffordFeature, consumeAiCredits } from './aiCreditManager';
import { isEnglishExplanation } from './explanationLanguage.js';
import { generateVocabPrompt as generateJaVocabPromptLang, generateMoreExamplePrompt as generateJaMoreExamplePromptLang } from '../languages/ja/jaPrompts.js';
import { generateEnglishVocabPrompt as generateEnVocabPromptLang, generateEnglishMoreExamplePrompt as generateEnMoreExamplePromptLang } from '../languages/en/enPrompts.js';
// ============== KEY MANAGEMENT ==============

export const getAiProxyUrl = () => {
    return (import.meta.env.VITE_AI_PROXY_URL || import.meta.env.VITE_OPENROUTER_PROXY_URL || '').trim();
};

// Lấy tất cả OpenRouter keys (hoặc kích hoạt proxy mode nếu có proxyUrl)
export const getOpenRouterKeys = () => {
    const keys = [];
    let i = 1;
    while (true) {
        const key = import.meta.env[`VITE_OPENROUTER_API_KEY_${i}`];
        if (key) {
            keys.push(key);
            i++;
        } else {
            break;
        }
    }
    const singleKey = import.meta.env.VITE_OPENROUTER_API_KEY;
    if (singleKey && !keys.includes(singleKey)) {
        keys.unshift(singleKey);
    }
    // Nếu có Cloudflare Proxy URL và không có key client nào, đưa một identifier giả lập để qua được guard check
    if (keys.length === 0 && getAiProxyUrl()) {
        keys.push('cloudflare-proxy-active');
    }
    return keys;
};


// ============== OPENROUTER API CALL ==============

const OPENROUTER_MODELS = [
    'google/gemini-2.5-flash',
    'google/gemini-3.1-flash-lite',
    'openai/gpt-4o-mini',
    'deepseek/deepseek-chat',
    'meta-llama/llama-3.1-8b-instruct',
    'google/gemini-2.0-flash-exp:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'deepseek/deepseek-r1:free',
    'google/gemini-2.5-pro',
    'openai/gpt-4o',
    'anthropic/claude-sonnet-4.6',
    'anthropic/claude-sonnet-4.5',
    'anthropic/claude-sonnet-4',
    '~anthropic/claude-sonnet-latest',
    'anthropic/claude-3.5-haiku',
    'anthropic/claude-3.5-sonnet'
];

const MODEL_ALIASES = {
    'anthropic/claude-3.5-sonnet': 'anthropic/claude-sonnet-4.6'
};

export const getEffectiveModel = (model) => {
    return MODEL_ALIASES[model] || model;
};


const buildOpenRouterRequest = (prompt, model, apiKey, maxTokens = 1500) => {
    const proxyUrl = getAiProxyUrl();
    const isProxy = !!proxyUrl;

    const safeOrigin = (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http'))
        ? window.location.origin
        : 'https://quizki.app';

    const isMultimodal = Array.isArray(prompt);
    const messages = isMultimodal
        ? [
            { role: 'system', content: 'You are a professional dictionary and language assistant. Always respond with valid JSON only, no markdown, no explanation.' },
            { role: 'user', content: prompt }
        ]
        : [
            { role: 'system', content: 'You are a professional dictionary and language assistant. Always respond with valid JSON only, no markdown, no explanation.' },
            { role: 'user', content: prompt }
        ];

    const headers = {
        'Content-Type': 'application/json',
        'HTTP-Referer': safeOrigin,
        'X-Title': 'Quizki Vocab'
    };

    if (!isProxy && apiKey && apiKey !== 'cloudflare-proxy-active') {
        headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const targetUrl = isProxy
        ? (proxyUrl.endsWith('/chat/completions') || proxyUrl.endsWith('/v1/chat/completions')
            ? proxyUrl
            : `${proxyUrl.replace(/\/+$/, '')}/v1/chat/completions`)
        : 'https://openrouter.ai/api/v1/chat/completions';

    return {
        url: targetUrl,
        options: {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: model,
                messages,
                temperature: 0.3,
                max_tokens: maxTokens,
                provider: {
                    sort: 'price',
                    allow_fallbacks: true
                }
            })
        }
    };
};

const extractOpenRouterText = (result) => result?.choices?.[0]?.message?.content || null;


// Core API call with retry across keys and models
const callWithRetry = async (prompt, keyIndex = 0, modelIndex = 0, preferredModel = null, maxTokensOverride = null) => {
    const keys = getOpenRouterKeys();
    if (keys.length === 0) {
        throw new Error('Chưa cấu hình AI. Vui lòng thêm VITE_AI_PROXY_URL hoặc VITE_OPENROUTER_API_KEY vào file .env');
    }

    let models = [...OPENROUTER_MODELS];
    const effectivePreferred = getEffectiveModel(preferredModel);
    if (effectivePreferred) {
        models = [effectivePreferred, ...models.filter(m => m !== effectivePreferred)];
    }

    const currentKey = keys[keyIndex];
    const currentModel = models[modelIndex];

    const currentMaxTokens = maxTokensOverride || 1500;
    const { url, options } = buildOpenRouterRequest(prompt, currentModel, currentKey, currentMaxTokens);

    try {
        const response = await fetch(url, options);

        if (response.ok) {
            const result = await response.json();
            const text = extractOpenRouterText(result);
            if (text) {
                console.log(`✅ OpenRouter (${currentModel}) thành công!`);
                return text;
            }
        }

        const status = response.status;
        const errorText = await response.text().catch(() => '');

        // 402: Payment Required / Credit limit exceeded max_tokens
        if (status === 402) {
            console.warn(`⚠️ OpenRouter 402 (Hạn mức credit hoặc max_tokens trên ${currentModel}):`, errorText);

            // Kiểm tra xem OpenRouter có gợi ý số token tối đa người dùng có thể chi trả:
            const affordMatch = errorText.match(/can only afford (\d+)/i);
            if (affordMatch && affordMatch[1]) {
                const affordableTokens = parseInt(affordMatch[1], 10);
                if (affordableTokens >= 150 && (!maxTokensOverride || maxTokensOverride > affordableTokens)) {
                    const loweredTokens = Math.max(150, affordableTokens - 30);
                    console.log(`🔄 Tự động thử lại với max_tokens = ${loweredTokens}...`);
                    return callWithRetry(prompt, keyIndex, modelIndex, preferredModel, loweredTokens);
                }
            }

            // Thử key tiếp theo nếu còn
            if (keyIndex < keys.length - 1) {
                console.log(`⚠️ Thử OpenRouter key ${keyIndex + 2}...`);
                return callWithRetry(prompt, keyIndex + 1, modelIndex, preferredModel, maxTokensOverride);
            }

            // Hết key -> Thử model tiếp theo (bao gồm model giá rẻ hoặc model free)
            if (modelIndex < models.length - 1) {
                console.log(`⚠️ Hết credits cho ${currentModel}, chuyển sang model dự phòng ${models[modelIndex + 1]}...`);
                return callWithRetry(prompt, 0, modelIndex + 1, preferredModel, maxTokensOverride);
            }
        }

        // Rate limited (429, 503) → thử key tiếp theo
        if ((status === 429 || status === 503) && keyIndex < keys.length - 1) {
            console.log(`⚠️ OpenRouter key ${keyIndex + 1} rate limited, thử key ${keyIndex + 2}...`);
            await new Promise(r => setTimeout(r, 500));
            return callWithRetry(prompt, keyIndex + 1, modelIndex, preferredModel, maxTokensOverride);
        }

        // Hết quota cho model này → thử model tiếp
        if ((status === 429 || status === 503) && modelIndex < models.length - 1) {
            console.log(`⚠️ Hết quota cho ${currentModel}, thử ${models[modelIndex + 1]}...`);
            await new Promise(r => setTimeout(r, 500));
            return callWithRetry(prompt, 0, modelIndex + 1, preferredModel, maxTokensOverride);
        }

        // Model not found (404)
        if (status === 404 && modelIndex < models.length - 1) {
            console.log(`⚠️ Model ${currentModel} không tồn tại, thử ${models[modelIndex + 1]}...`);
            return callWithRetry(prompt, keyIndex, modelIndex + 1, preferredModel, maxTokensOverride);
        }

        console.error(`❌ OpenRouter error (${status}):`, errorText);
        throw new Error(`OpenRouter API error: ${status}`);

    } catch (error) {
        if (error.message?.startsWith('OpenRouter API error')) throw error;
        console.error(`❌ OpenRouter network error:`, error.message);
        if (keyIndex < keys.length - 1) {
            return callWithRetry(prompt, keyIndex + 1, modelIndex, preferredModel, maxTokensOverride);
        }
        if (modelIndex < models.length - 1) {
            return callWithRetry(prompt, 0, modelIndex + 1, preferredModel, maxTokensOverride);
        }
        throw error;
    }
};

// ============== UNIFIED AI CALL (OPENROUTER ONLY) ==============

export const callAI = async (prompt, forcedOpenRouterModel = null, featureId = null, maxTokens = null) => {
    const keys = getOpenRouterKeys();
    if (keys.length === 0) {
        throw new Error('Chưa cấu hình AI. Vui lòng thêm VITE_AI_PROXY_URL hoặc VITE_OPENROUTER_API_KEY vào file .env');
    }

    const effectiveFeatureId = featureId || 'default';
    assertCanAffordAi(effectiveFeatureId);

    let activeModel = forcedOpenRouterModel;
    if (!activeModel) {
        try {
            const { loadAdminConfig } = await import('./adminSettings');
            const config = await loadAdminConfig();
            if (featureId && config?.aiFeatureModels?.[featureId]) {
                activeModel = config.aiFeatureModels[featureId];
            }
        } catch (e) {
            console.warn('Failed to load admin config for AI model:', e);
        }
    }
    if (!activeModel) {
        const FEATURE_DEFAULTS = {
            vocab_gen: 'google/gemini-2.5-flash',
            grammar_gen: 'google/gemini-2.5-flash',
            vocab_sino_viet: 'google/gemini-3.1-flash-lite',
            more_examples: 'openai/gpt-4o-mini',
            fill_example_blanks: 'google/gemini-2.5-flash',
            ocr_image: 'openai/gpt-4o-mini',
            grammar_check: 'openai/gpt-4o-mini',
            kaiwa_agent: 'google/gemini-2.5-flash',
            pdf_ingest: 'google/gemini-2.5-flash'
        };
        activeModel = FEATURE_DEFAULTS[featureId] || 'google/gemini-2.5-flash';
    }

    activeModel = getEffectiveModel(activeModel);
    const effectiveMaxTokens = maxTokens || (featureId === 'pdf_ingest' ? 8192 : null);
    console.log(
        `%c[AI Provider] 🔵 OPENROUTER (${keys.length} keys) | Feature: ${effectiveFeatureId} | Model: ${activeModel} | MaxTokens: ${effectiveMaxTokens || 1500}`,
        'color: #38bdf8; font-weight: bold; background: #0c4a6e; padding: 4px 8px; border-radius: 4px;'
    );
    const responseText = await callWithRetry(prompt, 0, 0, activeModel, effectiveMaxTokens);
    if (responseText && String(responseText).trim()) {
        await consumeAiCredits(effectiveFeatureId);
    }
    return responseText;
};


// ============== PARSE JSON RESPONSE ==============

// Helper to fix malformed, extra-braced, or truncated JSON strings returned by AI
export const repairTruncatedJson = (str) => {
    if (!str) return '{}';
    let s = str.trim();

    // 1. Remove markdown code blocks if present
    if (s.startsWith('```json')) s = s.slice(7);
    if (s.startsWith('```')) s = s.slice(3);
    if (s.endsWith('```')) s = s.slice(0, -3);
    s = s.trim();

    // 2. Find starting brace or bracket
    const firstBrace = s.indexOf('{');
    const firstBracket = s.indexOf('[');
    
    let startIdx = -1;
    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
        startIdx = firstBrace;
    } else if (firstBracket !== -1) {
        startIdx = firstBracket;
    }

    if (startIdx !== -1) {
        s = s.slice(startIdx);
    }

    // Try parsing as-is first
    try {
        JSON.parse(s);
        return s;
    } catch (_) {}

    // 3. Track open braces/brackets/quotes to close unclosed JSON or trim extra trailing characters
    let inString = false;
    let escaped = false;
    const stack = [];

    for (let i = 0; i < s.length; i++) {
        const char = s[i];

        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (char === '\\') {
                escaped = true;
            } else if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === '{' || char === '[') {
            stack.push(char);
        } else if (char === '}') {
            if (stack.length > 0 && stack[stack.length - 1] === '{') {
                stack.pop();
                if (stack.length === 0) {
                    // Reached complete balanced top-level object!
                    return s.slice(0, i + 1);
                }
            }
        } else if (char === ']') {
            if (stack.length > 0 && stack[stack.length - 1] === '[') {
                stack.pop();
                if (stack.length === 0) {
                    // Reached complete balanced top-level array!
                    return s.slice(0, i + 1);
                }
            }
        }
    }

    // If string was truncated mid-way:
    let repaired = s;
    if (inString) {
        repaired += '"';
    }

    // Remove any trailing comma inside unclosed object/array
    repaired = repaired.replace(/,\s*$/, '');

    // Close any unclosed braces/brackets
    while (stack.length > 0) {
        const open = stack.pop();
        if (open === '{') repaired += '}';
        if (open === '[') repaired += ']';
    }

    return repaired;
};

export const parseJsonFromAI = (text) => {
    if (!text) return null;

    let jsonStr = text.trim();
    // Clean markdown code blocks if present
    jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    // 1. Direct JSON parse attempt
    try {
        return JSON.parse(jsonStr);
    } catch (_) {}

    // 2. Extract JSON Array [...] or Object candidate {...} if wrapped in intro/outro text
    try {
        const firstBracket = jsonStr.indexOf('[');
        const lastBracket = jsonStr.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket > firstBracket) {
            const candidate = jsonStr.substring(firstBracket, lastBracket + 1);
            return JSON.parse(candidate);
        }
    } catch (_) {}

    try {
        const firstBrace = jsonStr.indexOf('{');
        const lastBrace = jsonStr.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            const candidate = jsonStr.substring(firstBrace, lastBrace + 1);
            return JSON.parse(candidate);
        }
    } catch (_) {}

    // 3. Fix unescaped quotes inside JSON string field values (e.g. "replyVi": "Text with "quote" inside")
    try {
        const sanitized = jsonStr.replace(/("(?:replyVi|replyJa|explanationVi|pronunciationTips|userOriginal|correctedJa|meaning|example|exampleMeaning|nuance|mnemonic|vi|furigana|ja)"\s*:\s*")([\s\S]*?)("\s*,\s*"\w+"|\s*}\s*$)/g, (match, prefix, val, suffix) => {
            // Escape any inner unescaped double quotes inside value
            const cleanVal = val.replace(/(?<!\\)"/g, '’');
            return prefix + cleanVal + suffix;
        });
        return JSON.parse(sanitized);
    } catch (_) {}

    // 4. Structural repair and parse
    try {
        const repaired = repairTruncatedJson(jsonStr);
        const parsed = JSON.parse(repaired);
        return parsed;
    } catch (err) {
        console.error('Error parsing AI response JSON:', err, 'Raw text:', text);
        return null;
    }
};


// ============== VOCAB GENERATION PROMPT ==============

export const generateVocabPrompt = (frontText, contextPos = '', contextLevel = '', contextMeaning = '') => {
    if (isEnglishExplanation()) {
        return generateJaVocabPromptLang(frontText, contextPos, contextLevel, contextMeaning, 'en');
    }
    const isGrammar = contextPos === 'grammar';
    const hasMeaning = contextMeaning && contextMeaning.trim() !== '';

    let grammarInstruction = '';
    let exampleRule = '';
    let exampleMeaningRule = '5. exampleMeaning: Nghĩa tiếng Việt ngắn gọn, tự nhiên, sát ngữ cảnh của câu/cụm ví dụ.';

    if (isGrammar) {
        if (hasMeaning) {
            grammarInstruction = `Bạn đang tạo thẻ ngữ pháp cho cấu trúc "${frontText}" với nghĩa cụ thể được yêu cầu là: "${contextMeaning}".
Yêu cầu cấu trúc kết quả:
- meaning: Giữ nguyên nghĩa "${contextMeaning}".
- nuance: Giải thích cấu trúc ngữ pháp kết hợp chính xác (cách chia động từ/danh từ/tính từ đi kèm với ngữ pháp này) và cách dùng/sắc thái cụ thể của nghĩa này.`;

            exampleRule = `4. example: CHỈ 1 CÂU ví dụ tiêu biểu xuất sắc nhất thể hiện ĐÚNG nghĩa "${contextMeaning}" và cách dùng thông dụng của ngữ pháp "${frontText}". Giữ nguyên vẹn cấu trúc ngữ pháp "${frontText}" trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ). Câu ví dụ phải tự nhiên, chuẩn Nhật Bản, có ngữ cảnh rõ ràng, phản ánh đúng cấu trúc ngữ pháp kết hợp chính xác. KHÔNG thêm phiên âm hay ngoặc furigana vào câu.`;
        } else {
            grammarInstruction = `Bạn đang tạo thẻ ngữ pháp cho cấu trúc "${frontText}". Vì cấu trúc ngữ pháp này có thể có nhiều nghĩa khác nhau, bạn phải:
Yêu cầu cấu trúc kết quả:
- meaning: Liệt kê đầy đủ và chính xác tất cả các nghĩa phổ biến của ngữ pháp này, đánh số thứ tự rõ ràng (Ví dụ: "1. Nghĩa A; 2. Nghĩa B; 3. Nghĩa C").
- nuance: Với mỗi nghĩa ở trên, hãy giải thích rõ cấu trúc ngữ pháp kết hợp chính xác (cách chia động từ, danh từ, tính từ đi kèm) và bối cảnh/sắc thái sử dụng tương ứng.`;

            exampleRule = `4. example: Đối với MỖI nghĩa của ngữ pháp được liệt kê ở trường "meaning", hãy viết 1 câu ví dụ tương ứng tiêu biểu nhất thể hiện cách dùng thông dụng đặc trưng của nghĩa đó (đánh số 1, 2, 3... tương ứng trên từng dòng). Giữ nguyên cấu trúc ngữ pháp "${frontText}" trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ). Các câu ví dụ phải có cấu trúc kết hợp chuẩn xác tuyệt đối, tự nhiên, chuẩn Nhật Bản. KHÔNG thêm phiên âm hay ngoặc furigana vào câu.`;
            exampleMeaningRule = `5. exampleMeaning: Dịch nghĩa tiếng Việt tương ứng cho từng câu ví dụ ở trên, phân dòng và đánh số 1, 2, 3... khớp hoàn toàn với các câu ví dụ ở trường "example".`;
        }
    } else {
        // Build example rule dynamically based on level
        exampleRule = `4. example: CHỈ 1 CÂU HOẶC CỤM TỪ NGẮN THÔNG DỤNG (COLLOCATION) từ 5 đến 12 từ tiếng Nhật, thể hiện cách dùng quen thuộc nhất trong đời sống thường nhật của từ "${frontText}" (Ví dụ các cụm collocation tự nhiên: 水を飲む, 約束を守る, 時間に間に合う, バスに乗る, 意見を述べる...). Giữ nguyên vẹn từ vựng "${frontText}" trong câu (hoặc dạng chia thì tự nhiên, TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ). TUYỆT ĐỐI KHÔNG viết câu phức ghép dài dòng, lan man, nhiều mệnh đề hay từ ngữ hàn lâm khó hiểu. KHÔNG thêm phiên âm hay ngoặc furigana vào câu.`;
        if (contextLevel === 'N5') {
            exampleRule = `4. example: CHỈ 1 CÂU HOẶC CỤM TỪ NGẮN ĐƠN GIẢN (5-10 từ tiếng Nhật) thể hiện cách dùng thông dụng nhất của từ "${frontText}". Giữ nguyên vẹn từ vựng trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ), viết bằng HIRAGANA và Kanji cơ bản. TUYỆT ĐỐI KHÔNG viết câu dài lan man. KHÔNG thêm ngoặc phiên âm furigana.`;
        }
    }

    return `Từ điển Nhật-Việt. Từ: "${frontText}"${contextPos ? ` (Từ loại: ${contextPos})` : ''}${contextLevel ? ` [Cấp độ: ${contextLevel}]` : ''}${hasMeaning ? ` [Nghĩa yêu cầu: ${contextMeaning}]` : ''}
JSON only, không markdown/backtick:
{"front":"${frontText}","reading":"すいどう","meaning":"đường ống nước","pos":"noun","level":"N3","sinoVietnamese":"THUỶ ĐẠO","synonym":"配管","synonymReading":"はいかん","synonymSinoVietnamese":"PHỐI QUẢN","example":"水道の水が止まった。","exampleMeaning":"Nước đường ống đã ngừng chảy.","nuance":"Chỉ hệ thống cấp nước sinh hoạt.","accent":"0"}

${grammarInstruction}

QUY TẮC BẮT BUỘC:
1. Giữ nguyên cụm từ dài: Nếu người dùng nhập cụm từ dài hoặc cả câu (Ví dụ: "日本語を勉強する", "お腹が空いた"), TUYỆT ĐỐI KHÔNG được rút gọn thành từ vựng đơn (như "勉強する", "空く"). Hãy giữ nguyên vẹn cụm từ gốc đó. Nếu cụm từ nhập có lỗi chính tả/ngữ pháp, hãy chuẩn hóa/sửa nó thành cụm từ chuẩn chính xác nhưng giữ nguyên độ dài và ý định gốc.
2. front (Từ gốc): Chữ Hán/từ vựng thuần túy (TUYỆT ĐỐI KHÔNG chứa ngoặc phiên âm furigana, ví dụ "募集", "水道", "食べる", "日本語を勉強する", "スマホを使う").
3. reading (Cách đọc): BẮT BUỘC điền cách đọc chỉ bằng chữ Hiragana/Katakana cho TOÀN BỘ từ gốc/cụm từ (Ví dụ: "ぼしゅう", "すいどう", "たべる", "にほんごをべんきょうする", "スマホをつかう"). TUYỆT ĐỐI KHÔNG chứa chữ Hán (Kanji).
4. synonym (Từ đồng nghĩa): Chữ Hán/từ thuần túy (TUYỆT ĐỐI KHÔNG chứa ngoặc phiên âm, ví dụ "配管"). N5 hoặc không có -> "".
5. meaning: ${isGrammar ? 'Định nghĩa ngữ pháp theo hướng dẫn ở trên.' : `BẮT BUỘC NGẮN GỌN DỄ HỌC (khoảng 1 - 8 từ tiếng Việt). CHỈ CHỌN 1 ĐẾN 2 NÉT NGHĨA PHỔ BIẾN / ĐẶC TRƯNG NHẤT trong đời sống thực tế (ngăn cách bởi dấu chấm phẩy ";" nếu có 2 nghĩa). TUYỆT ĐỐI KHÔNG sao chép nguyên cả bài từ điển dài dòng, không liệt kê nghĩa hiếm gặp, không viết các định nghĩa hàn lâm dài dòng khó nhớ.${hasMeaning ? ' [LƯU Ý ĐẶC BIỆT: Hãy dựa vào thông tin nghĩa tham khảo/Mazii được cung cấp ở trên để chắt lọc lấy 1-2 nghĩa thông dụng, ngắn gọn, tự nhiên và dễ nhớ nhất cho người học; TUYỆT ĐỐI KHÔNG sao chép y chang cả đoạn dài từ điển].' : ''} Đặc biệt, nếu từ gốc là một cụm từ dài, câu, collocation hoặc có pos là "phrase" (Ví dụ: "進学を契機にテニス部に入った"), thì trường "meaning" BẮT BUỘC phải là một bản dịch tiếng Việt tự nhiên, thoát ý duy nhất cho TOÀN BỘ cụm từ/câu đó. TUYỆT ĐỐI KHÔNG dịch tách nhỏ từng vế hoặc liệt kê nhiều nghĩa rời rạc phân cách bởi dấu chấm phẩy (;).`}
6. pos/level: Phải khớp ngữ cảnh nếu đã chọn. Grammar→giải thích như ngữ pháp.
   - pos (CỐ ĐỊNH NGHIÊM NGẶT — TUYỆT ĐỐI KHÔNG TỰ ĐẶT CHUỖI KHÁC): Bắt buộc trả về ĐÚNG 1 mã tiếng Anh viết thường trong 12 mã sau: "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "grammar", "phrase", "other". Không viết tiếng Việt hay biến thể tự do như "Na-adjective", "Godan verb".

${exampleRule}
${exampleMeaningRule}
7. sinoVietnamese: BẮT BUỘC dịch ĐẦY ĐỦ TẤT CẢ các chữ Kanji xuất hiện trong từ vựng/cụm từ (bao gồm cả tiền tố, hậu tố hay các Kanji phụ trong cụm dài) sang âm Hán Việt viết IN HOA, ngăn cách bằng dấu cách. Tuyệt đối không được lược bỏ, rút gọn hay dịch thiếu bất kỳ chữ Kanji nào. Không Kanji→"". KHÔNG bịa.
8. nuance: ${isGrammar ? 'Chi tiết cấu trúc ngữ pháp kết hợp chính xác và sắc thái sử dụng theo hướng dẫn ở trên.' : 'Chi tiết bối cảnh sử dụng.'}
9. synonymSinoVietnamese: BẮT BUỘC dịch đầy đủ tất cả chữ Kanji của synonym sang âm Hán Việt nếu có synonym.
10. level: N5-N1, không rõ→"".
11. accent: Bắt buộc điền số biểu thị cao độ từ vựng (Pitch Accent), ví dụ: '0', '1', '2', '3' (0=bình bình Heiban, 1=đầu cao Atamadaka, v.v.). Nếu không có hoặc không rõ, điền "0".

Không trả lời gì ngoài JSON.`;
};

export const generateEnglishVocabPrompt = (frontText, contextPos = '', contextLevel = '', contextMeaning = '') => {
    if (isEnglishExplanation()) {
        return generateEnVocabPromptLang(frontText, contextPos, contextLevel, contextMeaning, 'en');
    }
    const hasMeaning = contextMeaning && contextMeaning.trim() !== '';

    return `You are an expert English-Vietnamese dictionary assistant. Output data ONLY for the English word/phrase: "${frontText}"${contextPos ? ` (Part of speech: ${contextPos})` : ''}${contextLevel ? ` [Level: ${contextLevel}]` : ''}${hasMeaning ? ` [Requested Meaning: ${contextMeaning}]` : ''}.
DO NOT convert or translate the English word "${frontText}" into Japanese, Hiragana, or Kanji under any circumstances.
JSON ONLY, NO MARKDOWN, NO BACKTICKS:
{"front":"${frontText}","meaning":"trí thông minh, sự hiểu biết","ipa":"/ɪnˈtɛlɪdʒəns/","pos":"noun","level":"B2","synonym":"intellect, wisdom","example":"Artificial intelligence is transforming modern medicine.","exampleMeaning":"Trí tuệ nhân tạo đang biến đổi ngành y học hiện đại.","nuance":"Thường đi theo cụm: emotional intelligence (EQ), artificial intelligence (AI), high/superior intelligence."}

MANDATORY RULES FOR ENGLISH VOCABULARY:
1. front: ALWAYS KEEP EXACTLY the original English word/phrase "${frontText}". Do NOT translate it into Japanese, Hiragana, or Kanji.
2. meaning: ${hasMeaning ? `Keep exact meaning "${contextMeaning}".` : 'Provide concise, accurate Vietnamese translation. Separate different meanings with ";".'}
3. ipa: MANDATORY! Provide valid International Phonetic Alphabet (IPA) for "${frontText}" enclosed in slashes (e.g. "/ɪnˈtɛlɪdʒəns/"). NEVER leave ipa blank!
4. pos: Choose one of: "noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrasal_verb", "idiom", "other".
5. level: CEFR level (A1, A2, B1, B2, C1, C2) or test score (IELTS, TOEIC).
6. synonym: 2-3 common English synonyms (e.g. "intellect, wisdom").
7. example: Exactly 1 natural, complete English example sentence showing common usage/collocation of "${frontText}". Do NOT use underscores or blank masks. Keep "${frontText}" intact in the sentence.
8. exampleMeaning: Natural Vietnamese translation for the example sentence.
9. nuance: Usage notes, collocations, or grammar context.

DO NOT OUTPUT ANY JAPANESE CHARACTERS (KANJI, HIRAGANA, KATAKANA). OUTPUT VALID JSON ONLY.`;
};

export const generateEnglishMoreExamplePrompt = (frontText, targetMeaning) => {
    if (isEnglishExplanation()) {
        return generateEnMoreExamplePromptLang(frontText, targetMeaning, 'en');
    }
    return `You are an expert English teacher. Create 1 short, natural, and clear example sentence showing the most common usage/collocation for the English vocabulary "${frontText}" with the specific Vietnamese meaning "${targetMeaning}".

REQUIREMENTS:
1. Concise & Natural: The example sentence must be natural, concise (max 10-14 words), with clear context showing the common usage of "${frontText}" and the meaning "${targetMeaning}".
2. Keep full word: Keep the complete word "${frontText}" (or its inflected forms) in the sentence. Do NOT use underscores or blank masks.
3. "exampleMeaning": Natural Vietnamese translation for the example sentence.

JSON ONLY (no markdown, no backticks):
{"example":"[short complete English sentence containing ${frontText}]","exampleMeaning":"[Vietnamese translation]"}`;
};

export const generateMoreExamplePrompt = (frontText, targetMeaning) => {
    if (isEnglishExplanation()) {
        return generateJaMoreExamplePromptLang(frontText, targetMeaning, 'en');
    }
    return `Bạn là giáo viên tiếng Nhật. Hãy tạo 1 câu ví dụ ngắn gọn, tự nhiên và thể hiện CÁCH DÙNG THÔNG DỤNG NHẤT (collocation / ngữ cảnh quen thuộc) cho từ vựng "${frontText}" với nghĩa cụ thể là "${targetMeaning}".

YÊU CẦU:
1. Ngắn gọn & Tự nhiên: Câu ví dụ phải tự nhiên nhưng NGẮN GỌN, súc tích (tối đa 12-15 từ), có ngữ cảnh rõ ràng thể hiện cách dùng thông dụng theo đúng nghĩa "${targetMeaning}" của từ "${frontText}". Tránh các câu quá dài dòng, dông dài hoặc quá phức tạp.
2. Giữ nguyên từ vựng: Giữ nguyên vẹn từ "${frontText}" (hoặc dạng chia ngữ pháp tự nhiên của nó) trong câu. TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿ hay che từ.
3. Không thêm phiên âm/furigana/romaji hay bất kỳ dấu ngoặc nào vào câu tiếng Nhật.
4. "exampleMeaning": Dịch nghĩa tiếng Việt ngắn gọn, tự nhiên và chính xác với câu ví dụ.

JSON ONLY (không markdown, không giải thích):
{"example":"[câu ví dụ tiếng Nhật hoàn chỉnh có chứa ${frontText}]","exampleMeaning":"[nghĩa tiếng Việt ngắn gọn]"}`;
};


// Helpers for DB updates inside aiProvider.js
const updateBookVocabInFirestore = async (docPath, originalWord, updatedFields) => {
    if (!docPath || !originalWord) return;
    try {
        const docRef = doc(db, docPath);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.vocab && Array.isArray(data.vocab)) {
                let changed = false;
                const updatedVocab = data.vocab.map(v => {
                    const word = v.word || v.front || '';
                    if (word === originalWord) {
                        changed = true;
                        return {
                            ...v,
                            word: updatedFields.front || v.word,
                            front: updatedFields.front || v.front,
                            synonym: updatedFields.synonym !== undefined ? updatedFields.synonym : (v.synonym || ''),
                            pos: updatedFields.pos || v.pos || '',
                            sinoVietnamese: updatedFields.sinoVietnamese || v.sinoVietnamese || '',
                            meaning: updatedFields.meaning || v.meaning || '',
                            example: updatedFields.example || v.example || '',
                            exampleMeaning: updatedFields.exampleMeaning || v.exampleMeaning || '',
                            nuance: updatedFields.nuance || v.nuance || '',
                        };
                    }
                    return v;
                });

                if (changed) {
                    await updateDoc(docRef, { vocab: updatedVocab });
                    console.log(`✅ [aiAssistVocab] Automatically updated/standardized book vocabulary in Firestore path: ${docPath} for "${originalWord}"`);
                }
            }
        }
    } catch (e) {
        console.warn(`[aiAssistVocab] Failed to update book vocabulary in Firestore:`, e);
    }
};

// SaveSharedVocab mechanism disabled as requested
const saveSharedVocab = async (word, data) => {};

// Variable to store cached lesson documents for book vocab lookup
let cachedLessons = null;

const lookupBookVocabInAI = async (key) => {
    try {
        const normalizedKey = key.split('（')[0].split('(')[0].trim().toLowerCase();
        
        if (!cachedLessons) {
            const lessonsQuery = query(collectionGroup(db, 'lessons'));
            const lessonsSnap = await getDocs(lessonsQuery);
            cachedLessons = lessonsSnap.docs.map(doc => ({
                id: doc.id,
                _docPath: doc.ref.path,
                ...doc.data()
            }));
        }
        
        for (const lessonData of cachedLessons) {
            if (lessonData.vocab && Array.isArray(lessonData.vocab)) {
                const match = lessonData.vocab.find(v => {
                    const word = v.word || v.front || '';
                    const normalizedWord = word.split('（')[0].split('(')[0].trim().toLowerCase();
                    return normalizedWord === normalizedKey;
                });
                
                if (match) {
                    console.log(`📚 aiAssistVocab: Found "${key}" in book database!`);
                    const rawFront = match.word || match.front || key;
                    const bracketMatch = rawFront.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/);
                    const cleanFront = bracketMatch ? bracketMatch[1].trim() : rawFront.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                    const cleanReading = match.reading || (bracketMatch ? bracketMatch[2].trim() : '');
                    const cleanSynonym = (match.synonym || '').replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                    
                    return {
                        front: cleanFront,
                        frontWithFurigana: cleanFront,
                        meaning: match.meaning || match.back || match.meaningVi || match.vietnamese || '',
                        synonym: cleanSynonym,
                        example: match.example || '',
                        exampleMeaning: match.exampleMeaning || '',
                        nuance: match.nuance || match.note || '',
                        pos: match.pos || '',
                        level: match.level || '',
                        sinoVietnamese: match.sinoVietnamese || '',
                        synonymSinoVietnamese: '',
                        reading: cleanReading,
                        accent: match.accent !== undefined && match.accent !== null ? String(match.accent) : '',
                        _fromBook: true,
                        _docPath: lessonData._docPath,
                        _originalWord: match.word || match.front || key
                    };
                }
            }
        }
    } catch (e) {
        console.warn('Error in lookupBookVocabInAI:', e);
    }
    return null;
};

const lookupSharedVocabInAI = async (key) => {
    try {
        if (!key) return null;
        const normalized = key.split('（')[0].split('(')[0].trim();
        const normalizedLower = normalized.toLowerCase();
        
        // 1. Tìm theo ID normalized chính xác (phân biệt hoa thường)
        let docRef = doc(db, 'sharedVocabulary', normalized);
        let docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            console.log(`📚 aiAssistVocab: Found "${key}" in sharedVocabulary (exact ID)!`);
            const data = docSnap.data();
            const rawFront = data.front || data.frontWithFurigana || key;
            const bracketMatch = rawFront.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/);
            const cleanFront = bracketMatch ? bracketMatch[1].trim() : rawFront.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
            const cleanReading = data.reading || (bracketMatch ? bracketMatch[2].trim() : '');
            const cleanSynonym = (data.synonym || '').replace(/[（\(][^）\)]+[）\)]/g, '').trim();
            return {
                front: cleanFront,
                frontWithFurigana: cleanFront,
                meaning: data.back || data.meaning || '',
                synonym: cleanSynonym,
                example: data.example || '',
                exampleMeaning: data.exampleMeaning || '',
                nuance: data.nuance || '',
                pos: data.pos || '',
                level: data.level || '',
                sinoVietnamese: data.sinoVietnamese || '',
                synonymSinoVietnamese: data.synonymSinoVietnamese || '',
                reading: cleanReading,
                accent: data.accent !== undefined && data.accent !== null ? String(data.accent) : '',
                _fromShared: true
            };
        }
        
        // 2. Tìm theo ID normalized chữ thường (nếu khác biệt)
        if (normalized !== normalizedLower) {
            docRef = doc(db, 'sharedVocabulary', normalizedLower);
            docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                console.log(`📚 aiAssistVocab: Found "${key}" in sharedVocabulary (lower ID)!`);
                const data = docSnap.data();
                const rawFront = data.front || data.frontWithFurigana || key;
                const bracketMatch = rawFront.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/);
                const cleanFront = bracketMatch ? bracketMatch[1].trim() : rawFront.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                const cleanReading = data.reading || (bracketMatch ? bracketMatch[2].trim() : '');
                const cleanSynonym = (data.synonym || '').replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                return {
                    front: cleanFront,
                    frontWithFurigana: cleanFront,
                    meaning: data.back || data.meaning || '',
                    synonym: cleanSynonym,
                    example: data.example || '',
                    exampleMeaning: data.exampleMeaning || '',
                    nuance: data.nuance || '',
                    pos: data.pos || '',
                    level: data.level || '',
                    sinoVietnamese: data.sinoVietnamese || '',
                    synonymSinoVietnamese: data.synonymSinoVietnamese || '',
                    reading: cleanReading,
                    accent: data.accent !== undefined && data.accent !== null ? String(data.accent) : '',
                    _fromShared: true
                };
            }
        }
    } catch (e) {
        console.warn('Error in lookupSharedVocabInAI:', e);
    }
    return null;
};

// Variable to track duplicate clicks to force AI recreate
let lastAssistedWordInAI = { word: '', timestamp: 0 };

// Hàm chính để tạo vocab với AI
export const aiAssistVocab = async (frontText, contextPos = '', contextLevel = '', contextMeaning = '', targetLanguage = 'ja') => {
    if (!frontText || frontText.trim() === '') return null;

    const now = Date.now();
    let forceRefresh = false;
    if (lastAssistedWordInAI.word === frontText && (now - lastAssistedWordInAI.timestamp) < 15000) {
        forceRefresh = true;
        console.log(`🔄 [aiAssistVocab] Same word "${frontText}" requested again within 15s. Forcing AI generation (Retry/Recreate mode).`);
    }
    lastAssistedWordInAI = { word: frontText, timestamp: now };

    const enableDbLookup = false; // Tạm thời vô hiệu hoá lấy dữ liệu từ kho sách và kho từ vựng chung
    if (!forceRefresh && enableDbLookup) {
        // 1. Kiểm tra kho sách trước
    try {
        const bookMatch = await lookupBookVocabInAI(frontText);
        if (bookMatch) {
            const cachedPosNormalized = bookMatch.pos ? normalizePosKey(bookMatch.pos) : '';
            const contextPosNormalized = contextPos ? normalizePosKey(contextPos) : '';
            const posMatch = !contextPosNormalized || cachedPosNormalized === contextPosNormalized;
            const levelMatch = !contextLevel || bookMatch.level === contextLevel;

            if (posMatch && levelMatch) {
                const result = { ...bookMatch };
                if (result.pos) result.pos = normalizePosKey(result.pos);
                return result;
            }
        }
    } catch (e) {
        console.warn('aiAssistVocab: Book lookup error:', e);
    }

    // 2. Kiểm tra kho shared vocab
    try {
        const sharedMatch = await lookupSharedVocabInAI(frontText);
        if (sharedMatch) {
            const cachedPosNormalized = sharedMatch.pos ? normalizePosKey(sharedMatch.pos) : '';
            const contextPosNormalized = contextPos ? normalizePosKey(contextPos) : '';
            const posMatch = !contextPosNormalized || cachedPosNormalized === contextPosNormalized;
            const levelMatch = !contextLevel || sharedMatch.level === contextLevel;

            if (posMatch && levelMatch) {
                const result = { ...sharedMatch };
                if (result.pos) result.pos = normalizePosKey(result.pos);
                return result;
            }
        }
    } catch (e) {
        if (e?.code !== 'permission-denied' && !e?.message?.includes('permission')) {
            console.warn('aiAssistVocab: Shared lookup error:', e);
        }
    }
    }

    // 3. Không tìm thấy ở cả 2 kho -> Gọi AI để tạo mới theo ngôn ngữ mục tiêu
    const langService = getLanguageService(targetLanguage || frontText);
    const isEnglish = langService.code === 'en';
    const prompt = langService.generateVocabPrompt(frontText, contextPos, contextLevel, contextMeaning);

    const featureId = contextPos === 'grammar' ? 'grammar_gen' : 'vocab_gen';
    const responseText = await callAI(prompt, null, featureId);
    let result = parseJsonFromAI(responseText);

    if (Array.isArray(result) && result.length > 0) {
        result = result[0];
    }

    if (result) {
        if (result.word && !result.front) result.front = result.word;
        if (result.hanviet && !result.sinoVietnamese) result.sinoVietnamese = result.hanviet;
        if (result.meaning_en && !result.meaning) result.meaning = result.meaning_en;
        if (result.back && !result.meaning) result.meaning = result.back;
        if (result.pos) result.pos = normalizePosKey(result.pos);

        if (isEnglish) {
            result.targetLanguage = 'en';
            if (!result.front) result.front = frontText;
        } else {
            // Normalize front & reading: Bóc tách ngoặc furigana nếu AI vô tình trả về ngoặc
            const rawFront = (result.front || result.frontWithFurigana || frontText).trim();
            const bracketMatch = rawFront.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/);
            if (bracketMatch) {
                result.front = bracketMatch[1].trim();
                if (!result.reading) {
                    result.reading = bracketMatch[2].trim();
                }
            } else {
                result.front = rawFront.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
            }
            // Chuẩn hóa dữ liệu: Furigana của từ vựng luôn gắn theo cách đọc reading chính xác
            const cleanReading = (result.reading || '').trim();
            if (cleanReading && /[\u4E00-\u9FAF\u3400-\u4DBF]/.test(result.front)) {
                result.frontWithFurigana = `${result.front}（${cleanReading}）`;
            } else {
                result.frontWithFurigana = result.front;
            }

            // Normalize synonym: Bỏ ngoặc nếu có
            if (result.synonym) {
                const synBracket = result.synonym.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/);
                if (synBracket) {
                    result.synonym = synBracket[1].trim();
                    if (!result.synonymReading) result.synonymReading = synBracket[2].trim();
                } else {
                    result.synonym = result.synonym.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                }
            }

            // Ghi đè âm Hán Việt bằng bảng tra cứu cứng (chỉ cho tiếng Nhật ở chế độ giải nghĩa Tiếng Việt)
            if (isEnglishExplanation()) {
                result.sinoVietnamese = '';
                result.synonymSinoVietnamese = '';
            } else {
                const lookupHV = getSinoVietnamese(result.front || frontText);
                if (lookupHV) {
                    console.log(`📘 Hán Việt lookup: "${result.front || frontText}" → "${lookupHV}" (AI: "${result.sinoVietnamese || ''}")`);
                    result.sinoVietnamese = lookupHV;
                }
            }

            // Xử lý câu ví dụ
            if (result.example) {
                result.example = cleanJapaneseExampleSentence(result.example);
            }
        }

        // Đã tắt tự động lưu vào shared vocab theo yêu cầu admin
    }

    return result;
};

// ============== KANJI BATCH FORMAT (AI clean up) ==============

export const aiBatchFormatKanji = async (kanjiItems) => {
    // kanjiItems: [{character, meaning, sinoViet}, ...]
    const listStr = kanjiItems.map((k, i) =>
        `${i + 1}. ${k.character} | meaning: "${k.meaning}" | sinoViet: "${k.sinoViet}"`
    ).join('\n');

    const prompt = isEnglishExplanation()
        ? `You are a Kanji and radicals expert. Clean up and standardize the following Kanji/radical entries:
${listStr}

RULES:
1. "meaning": Provide concise, common English meanings (UNDER 5 words, lowercase). Remove duplicates and rare meanings. Fill in accurate English meaning if empty or "-".
   Example: "hero, hero, distinguished, excellent, calyx" → "hero, excellent"
2. "sinoViet": Keep existing value as-is or leave "".

JSON ONLY, no markdown/backticks. Return a JSON ARRAY:
[{"character":"英","meaning":"hero, excellent","sinoViet":""}]`
        : `Bạn là chuyên gia Hán tự và bộ thủ. Hãy format lại dữ liệu Kanji/bộ thủ sau:
${listStr}

QUY TẮC:
1. "meaning": Sửa ý nghĩa tiếng Việt ngắn gọn (DƯỚI 5 từ). Xoá nghĩa trùng lặp, chỉ giữ nghĩa phổ biến nhất. Viết thường.
   - Nếu meaning trống hoặc là "-", hãy ĐIỀN ý nghĩa đúng cho chữ đó.
   VD: "Anh, Anh, anh hùng, xuất sắc, đài hoa" → "anh hùng, xuất sắc"
   VD: "nặng nề, quan trọng, quý trọng, kính trọng, chất đống" → "nặng, quan trọng"
2. "sinoViet": Chỉ giữ 1-2 âm Hán Việt PHỔ BIẾN NHẤT, IN HOA. Xoá âm hiếm dùng.
   - Nếu sinoViet trống hoặc là "-", hãy ĐIỀN âm Hán Việt đúng cho chữ đó.
   - Với bộ thủ, dùng tên bộ thủ Hán Việt phổ biến nhất.
   VD: "TRỌNG, TRÙNG" → "TRỌNG"
   VD: "" (trống) cho 木 → "MỘC"

JSON only, không markdown/backtick. Trả về MẢNG JSON:
[{"character":"英","meaning":"anh hùng, xuất sắc","sinoViet":"ANH"}]`;

    const responseText = await callAI(prompt, null, 'kanji_format');
    if (!responseText) return null;

    let jsonStr = responseText.trim();
    if (jsonStr.startsWith('```json')) jsonStr = jsonStr.slice(7);
    if (jsonStr.startsWith('```')) jsonStr = jsonStr.slice(3);
    if (jsonStr.endsWith('```')) jsonStr = jsonStr.slice(0, -3);
    jsonStr = jsonStr.trim();

    // Try to extract JSON array
    const arrMatch = jsonStr.match(/\[[\s\S]*\]/);
    if (arrMatch) jsonStr = arrMatch[0];

    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error('Error parsing AI batch format response:', e, 'Raw:', responseText);
        return null;
    }
};

// ============== KANJI DATA ENRICHMENT (Gemini Flash) ==============
export const aiEnrichKanjiBatch = async (characters) => {
    if (!characters || characters.length === 0) return [];
    const charListStr = characters.join(', ');

    const prompt = isEnglishExplanation()
        ? `You are a Japanese Kanji expert. Create accurate, concise English dictionary entries for the following Japanese Kanji:
[${charListStr}]

MANDATORY RULES FOR EACH KANJI (EXPLANATIONS IN ENGLISH):
1. "character": Original Kanji (e.g., "炒").
2. "sinoViet": Leave empty "".
3. "meaning": Common, concise English meaning (1-3 words, capitalized first letter, e.g., "Stir-fry, roast").
4. "onyomi": Standard Katakana On'yomi readings separated by "、" (e.g., "ソウ").
5. "kunyomi": Standard Hiragana Kun'yomi readings with okurigana dot (e.g., "いた.める, い.る"), or "" if none.
6. "strokeCount": Exact stroke count integer (e.g., 9).
7. "parts": Component radicals separated by "、" (e.g., "火、少").
8. "mnemonic": Short, vivid English memory story (1 sentence under 20 words) linking the radicals to the meaning! (e.g., "Cooking over FIRE (火) for a LITTLE (少) time means to STIR-FRY.").

Pure JSON ONLY, NO markdown, NO backticks:
[
  {
    "character": "炒",
    "sinoViet": "",
    "meaning": "Stir-fry, roast",
    "onyomi": "ソウ",
    "kunyomi": "いた.める",
    "strokeCount": 9,
    "parts": "火、少",
    "mnemonic": "Cooking over FIRE (火) for a LITTLE (少) time means to STIR-FRY."
  }
]`
        : `Bạn là chuyên gia ngôn ngữ tiếng Nhật và Hán tự (Kanji). Hãy tạo dữ liệu chuẩn xác, đầy đủ và dễ học nhất theo format từ điển cho danh sách các chữ Hán tự tiếng Nhật sau:
[${charListStr}]

QUY TẮC BẮT BUỘC CHO TỪNG CHỮ HÁN TỰ:
1. "character": Chữ Hán gốc (ví dụ: "炒").
2. "sinoViet": Âm Hán Việt chuẩn, viết IN HOA (ví dụ: "SẢO, SAO", "QUẶC", "NGHỄ").
3. "meaning": Ý nghĩa tiếng Việt thông dụng, ngắn gọn, súc tích (1 - 3 từ dễ hiểu nhất). Viết hoa chữ cái đầu. (Ví dụ: "Xào, rang", "Nắm bắt", "Lườm, liếc").
4. "onyomi": Âm On viết bằng Katakana chuẩn (ngăn cách bởi dấu "、" nếu nhiều âm, ví dụ: "ソウ").
5. "kunyomi": Âm Kun viết bằng Hiragana chuẩn có dấu chấm phân cách okurigana (ví dụ: "いた.める, い.る"). Nếu không có thì để "".
6. "strokeCount": Số nét vẽ chính xác (dạng số nguyên, ví dụ: 9).
7. "parts": Các bộ thủ cấu thành chữ Hán ngăn cách bởi dấu "、" (ví dụ: "火、少").
8. "mnemonic": Mẹo nhớ / Câu chuyện cực ngắn (1 câu dưới 20 từ) giải thích cách nhớ chữ dựa trên các bộ thủ cấu thành để người học nhìn vào là nhớ ngay! (Ví dụ: "Dùng LỬA (火) nấu trong thời gian ÍT (少) là món XÀO").

Định dạng JSON thuần túy, KHÔNG markdown, KHÔNG backtick:
[
  {
    "character": "炒",
    "sinoViet": "SẢO",
    "meaning": "Xào, rang",
    "onyomi": "ソウ",
    "kunyomi": "いた.める",
    "strokeCount": 9,
    "parts": "火、少",
    "mnemonic": "Dùng LỬA (火) nấu trong thời gian ÍT (少) là món XÀO"
  }
]`;

    const responseText = await callAI(prompt, 'google/gemini-2.5-flash', 'kanji_enrich', 4000);
    if (!responseText) return [];
    const result = parseJsonFromAI(responseText);
    return Array.isArray(result) ? result : [];
};

// ============== OCR IMAGE EXTRACTION ==============

export const extractVocabFromImage = async (imageBase64, targetLanguage = 'ja') => {
    if (!imageBase64) return null;

    const imageUrl = imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;

    const isEnglish = targetLanguage === 'en';
    const promptText = isEnglish
        ? `Hãy trích xuất tất cả các từ vựng và cụm từ tiếng Anh (English words, key vocabulary terms, phrases) xuất hiện trong ảnh này.
Yêu cầu trả về duy nhất một mảng JSON các chuỗi chứa các từ được tìm thấy (array of strings), ví dụ: ["intelligence", "sustainable", "take into account"].
Không trả về bất kỳ văn bản giải thích nào khác ngoài mảng JSON này.`
        : `Hãy trích xuất tất cả các từ vựng tiếng Nhật (Kanji, Hiragana, Katakana hoặc chữ Hán đơn) xuất hiện trong ảnh này.
Yêu cầu trả về duy nhất một mảng JSON các chuỗi chứa các từ được tìm thấy (array of strings), ví dụ: ["単語1", "単語2"].
Không trả về bất kỳ văn bản giải thích nào khác ngoài mảng JSON này.`;

    const prompt = [
        { type: 'text', text: promptText },
        { type: 'image_url', image_url: { url: imageUrl } }
    ];

    const responseText = await callAI(prompt, null, 'ocr_image');
    if (!responseText) return null;

    let jsonStr = responseText.trim();
    if (jsonStr.startsWith('```json')) jsonStr = jsonStr.slice(7);
    if (jsonStr.startsWith('```')) jsonStr = jsonStr.slice(3);
    if (jsonStr.endsWith('```')) jsonStr = jsonStr.slice(0, -3);
    jsonStr = jsonStr.trim();

    // Try to extract JSON array
    const arrMatch = jsonStr.match(/\[[\s\S]*\]/);
    if (arrMatch) jsonStr = arrMatch[0];

    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error('Lỗi khi phân tích danh sách từ vựng từ AI:', e, 'Văn bản gốc:', responseText);
        return null;
    }
};

// ============== INFO ==============

export const getAIProviderInfo = () => {
    const proxyUrl = getAiProxyUrl();
    const keys = getOpenRouterKeys();
    const hasProxy = !!proxyUrl;
    return {
        available: [{
            id: 'openrouter',
            name: hasProxy ? 'Cloudflare AI Proxy (OpenRouter)' : 'OpenRouter (Gemini)',
            models: OPENROUTER_MODELS,
            keyCount: hasProxy ? 'Cloudflare Proxy Active' : keys.length
        }],
        totalKeys: hasProxy ? 1 : keys.length,
        summary: hasProxy
            ? 'Cloudflare AI Proxy (Bảo mật)'
            : (keys.length > 0 ? `OpenRouter(${keys.length} keys)` : 'Chưa cấu hình OpenRouter API key')
    };
};

// ============== GRAMMAR ANSWER CHECK ==============

export const aiCheckGrammarAnswer = async (userAnswer, questionVi, correctAnswers, grammarPattern) => {
    if (!userAnswer || !userAnswer.trim()) return null;

    const answersStr = correctAnswers.map((a, i) => `${i + 1}. ${a}`).join('\n');

    const prompt = isEnglishExplanation()
        ? `You are a Japanese teacher. Grade and analyze the student's Japanese sentence translation. ALL feedback, errors, and explanations MUST BE IN ENGLISH.

TARGET GRAMMAR: ${grammarPattern}
SOURCE PROMPT: ${questionVi}
REFERENCE ANSWERS:
${answersStr}

STUDENT ANSWER: ${userAnswer}

Evaluate and return VALID JSON ONLY (no markdown, no code fences):
{
  "score": <0-100>,
  "isCorrect": <true/false>,
  "feedback": "<Brief overall feedback in clear English>",
  "errors": ["<Specific error in English, e.g., 'Used particle に instead of は', or empty array [] if none>"],
  "explanation": "<Concise bullet comparison in English using '**A** vs **B**: 1-sentence nuance difference' comparing student word choices with reference answers.>",
  "correction": "<Complete corrected natural Japanese sentence, or null if already completely correct>",
  "grammarUsed": <true/false whether student properly used ${grammarPattern}>
}

SCORING RUBRIC:
- 90-100: Accurate vocabulary, grammar, nuance, and target pattern.
- 70-89: Correct meaning and target pattern with minor particle/conjugation/kanji slips.
- 50-69: Correct meaning without target pattern, or serious connection error in the target pattern.
- 30-49: Multiple grammar/vocabulary mistakes though general idea is recognizable.
- 0-29: Wrong meaning and basic Japanese grammar errors.

Return valid JSON only.`
        : `Bạn là giáo viên tiếng Nhật. Hãy chấm điểm và phân tích chi tiết bản dịch của học sinh.

NGỮ PHÁP ĐANG HỌC: ${grammarPattern}
CÂU TIẾNG VIỆT: ${questionVi}
ĐÁP ÁN MẪU:
${answersStr}

BÀI LÀM CỦA HỌC SINH: ${userAnswer}

Hãy đánh giá bài làm và trả về JSON (không markdown, không bọc ngoài bằng từ khóa):
{
  "score": <0-100>,
  "isCorrect": <true/false>,
  "feedback": "<Nhận xét tổng quát ngắn gọn bằng tiếng Việt>",
  "errors": ["<Danh sách lỗi sai cụ thể bằng tiếng Việt, ví dụ: 'Sai trợ từ に thành は', 'Chưa chia đúng thể động từ V-ta', hoặc mảng rỗng [] nếu không có lỗi nào>"],
  "explanation": "<Phân tích so sánh ngắn gọn, súc tích (không viết dông dài) dưới dạng các gạch đầu dòng ngắn. Sử dụng cấu trúc markdown '**A** vs **B**: giải thích ngắn 1 câu'. Đối chiếu trực tiếp từ vựng học sinh đã dùng với từ vựng trong đáp án mẫu và sắc thái ngữ cảnh của chúng (ví dụ: '**登録する** vs **申し込む**: 登録する là đăng ký tài khoản/hệ thống, còn 申し込む là đăng ký tham gia sự kiện/khóa học').>",
  "correction": "<Câu tiếng Nhật đúng gợi ý hoàn chỉnh để sửa lại bài làm của học sinh, hoặc null nếu học sinh viết đúng hoàn toàn>",
  "grammarUsed": <true/false nếu học sinh có dùng đúng cấu trúc ngữ pháp ${grammarPattern}>
}

QUY TẮC CHẤM ĐIỂM (CỰC KỲ KHÁCH QUAN VÀ HỢP LÝ):
- 90-100: Câu viết hoàn hảo, đúng hoàn toàn cả về từ vựng, ngữ pháp và ngữ cảnh, có sử dụng chính xác mẫu ngữ pháp đang học.
- 70-89: Viết đúng ý, có sử dụng mẫu ngữ pháp đang học nhưng mắc lỗi nhỏ không nghiêm trọng (như sai nhẹ trợ từ, nhầm lẫn nhỏ về kanji hoặc cách chia thể động từ nhẹ).
- 50-69: Dịch đúng nghĩa tiếng Việt nhưng không sử dụng mẫu ngữ pháp đang học, hoặc sử dụng mẫu ngữ pháp nhưng mắc lỗi nghiêm trọng về cấu trúc liên kết.
- 30-49: Sai nhiều về cấu trúc ngữ pháp, diễn đạt lủng củng, dùng sai từ vựng quan trọng mặc dù vẫn hiểu được đại ý.
- 0-29: Sai hoàn toàn nghĩa của câu, không sử dụng mẫu ngữ pháp đang học và sai ngữ pháp tiếng Nhật cơ bản.

Chỉ trả về JSON hợp lệ.`;

    try {
        const responseText = await callAI(prompt, null, 'grammar_check');
        return parseJsonFromAI(responseText);
    } catch (e) {
        console.error('AI grammar check error:', e);
        return null;
    }
};

// ============== SENTENCE TRANSLATION ==============
export const aiTranslateSentence = async (japaneseText) => {
    if (!japaneseText || japaneseText.trim() === '') return null;
    const prompt = isEnglishExplanation()
        ? `Translate the following Japanese sentence/passage into natural English and briefly explain the key grammar structures and vocabulary in English.
JAPANESE TEXT: "${japaneseText}"

Return VALID JSON ONLY (no markdown, no backticks):
{
  "translation": "<Natural, polished English translation>",
  "grammarNotes": ["<Key vocabulary or grammar explanation 1 in English>", "<Key vocabulary or grammar explanation 2 in English>"]
}

Return valid JSON only.`
        : `Dịch câu/đoạn văn tiếng Nhật sau sang tiếng Việt tự nhiên và giải thích ngắn gọn các cấu trúc ngữ pháp và từ vựng chính.
VĂN BẢN TIẾNG NHẬT: "${japaneseText}"

Hãy trả về JSON (không markdown, không bọc ngoài bằng bất cứ gì khác):
{
  "translation": "<Bản dịch tiếng Việt tự nhiên, trau chuốt>",
  "grammarNotes": ["<Giải thích từ vựng hoặc cấu trúc chính 1>", "<Giải thích từ vựng hoặc cấu trúc chính 2>"]
}

Chỉ trả về JSON hợp lệ.`;

    try {
        const responseText = await callAI(prompt, null, 'sentence_translate');
        return parseJsonFromAI(responseText);
    } catch (e) {
        console.error('AI sentence translation error:', e);
        return null;
    }
};

// ============== KAIWA MULTI-TURN AGENT CALL ==============
export const callKaiwaAI = async (systemPrompt, conversationHistory = [], userMessage = '', forcedModel = null) => {
    const keys = getOpenRouterKeys();
    if (keys.length === 0) {
        const historyText = conversationHistory.map(m => `${m.role === 'assistant' ? 'AI' : 'User'}: ${m.content}`).join('\n');
        const prompt = `${systemPrompt}\n\n${historyText ? `Lịch sử hội thoại:\n${historyText}\n\n` : ''}Người dùng: ${userMessage}`;
        return callAI(prompt, forcedModel, 'kaiwa_agent');
    }

    assertCanAffordAi('kaiwa_agent');

    let activeModel = forcedModel;
    if (!activeModel) {
        try {
            const { loadAdminConfig } = await import('./adminSettings');
            const config = await loadAdminConfig();
            if (config?.aiFeatureModels?.kaiwa_agent) {
                activeModel = config.aiFeatureModels.kaiwa_agent;
            }
        } catch (e) {
            console.warn('Failed to load admin config for Kaiwa model:', e);
        }
    }
    if (!activeModel) {
        activeModel = 'google/gemini-2.5-flash';
    }
    activeModel = getEffectiveModel(activeModel);

    // Build message list
    const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: userMessage }
    ];

    const callWithMessagesRetry = async (messagesList, keyIndex = 0, modelIndex = 0, preferredModel = null) => {
        const currentKey = keys[keyIndex];
        let models = [...OPENROUTER_MODELS];
        const effectivePreferred = getEffectiveModel(preferredModel);
        if (effectivePreferred) {
            models = [effectivePreferred, ...models.filter(m => m !== effectivePreferred)];
        }
        const currentModel = models[modelIndex];
        const safeOrigin = (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http')) 
            ? window.location.origin 
            : 'https://quizki.app';

        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            console.warn(`⏰ OpenRouter Kaiwa timeout after 18s (${currentModel}), aborting request...`);
            controller.abort();
        }, 18000);

        const proxyUrl = getAiProxyUrl();
        const isProxy = !!proxyUrl;
        const targetUrl = isProxy
            ? (proxyUrl.endsWith('/chat/completions') || proxyUrl.endsWith('/v1/chat/completions')
                ? proxyUrl
                : `${proxyUrl.replace(/\/+$/, '')}/v1/chat/completions`)
            : 'https://openrouter.ai/api/v1/chat/completions';

        const headers = {
            'Content-Type': 'application/json',
            'HTTP-Referer': safeOrigin,
            'X-Title': 'Quizki Kaiwa'
        };

        if (!isProxy && currentKey && currentKey !== 'cloudflare-proxy-active') {
            headers['Authorization'] = `Bearer ${currentKey}`;
        }

        const options = {
            method: 'POST',
            signal: controller.signal,
            headers,
            body: JSON.stringify({
                model: currentModel,
                messages: messagesList,
                temperature: 0.7,
                max_tokens: 2048,
                response_format: { type: 'json_object' },
                provider: {
                    sort: 'price',
                    allow_fallbacks: true
                }
            })
        };

        try {
            const response = await fetch(targetUrl, options);
            clearTimeout(timeoutId);

            if (response.ok) {
                const result = await response.json();
                const text = extractOpenRouterText(result);
                if (text) {
                    console.log(`✅ OpenRouter Kaiwa (${currentModel}) thành công!`);
                    await consumeAiCredits('kaiwa_agent');
                    return text;
                }
            }

            const status = response.status;
            if ((status === 429 || status === 503) && keyIndex < keys.length - 1) {
                console.log(`⚠️ OpenRouter Kaiwa key ${keyIndex + 1} rate limited, thử key ${keyIndex + 2}...`);
                await new Promise(r => setTimeout(r, 500));
                return callWithMessagesRetry(messagesList, keyIndex + 1, modelIndex, preferredModel);
            }
            if ((status === 429 || status === 503) && modelIndex < models.length - 1) {
                console.log(`⚠️ Hết quota cho ${currentModel}, thử ${models[modelIndex + 1]}...`);
                await new Promise(r => setTimeout(r, 500));
                return callWithMessagesRetry(messagesList, 0, modelIndex + 1, preferredModel);
            }
            if (status === 404 && modelIndex < models.length - 1) {
                console.log(`⚠️ Model ${currentModel} không tồn tại, thử ${models[modelIndex + 1]}...`);
                return callWithMessagesRetry(messagesList, keyIndex, modelIndex + 1, preferredModel);
            }

            const errorText = await response.text().catch(() => '');
            console.error(`❌ OpenRouter Kaiwa error (${status}):`, errorText);
            throw new Error(`OpenRouter API error: ${status}`);
        } catch (error) {
            clearTimeout(timeoutId);
            if (keyIndex < keys.length - 1) {
                return callWithMessagesRetry(messagesList, keyIndex + 1, modelIndex, preferredModel);
            }
            if (modelIndex < models.length - 1) {
                return callWithMessagesRetry(messagesList, 0, modelIndex + 1, preferredModel);
            }
            console.warn('⚠️ OpenRouter hội thoại thất bại, chuyển sang fallback qua callAI...');
            const historyText = conversationHistory.map(m => `${m.role === 'assistant' ? 'AI' : 'User'}: ${m.content}`).join('\n');
            const prompt = `${systemPrompt}\n\n${historyText ? `Lịch sử hội thoại:\n${historyText}\n\n` : ''}Người dùng: ${userMessage}`;
            return callAI(prompt, forcedModel, 'kaiwa_agent');
        }
    };

    return callWithMessagesRetry(messages, 0, 0, activeModel);
};

// ============== WHISPER STT CALL ==============
/**
 * Resolves the Whisper API endpoint, key, and model (OpenAI or Groq).
 */
export const getWhisperApiConfig = async () => {
    let groqKey = import.meta.env.VITE_GROQ_API_KEY;
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;

    // Nếu chưa có trong .env, kiểm tra xem Admin đã lưu trong Firestore adminConfig chưa
    if (!groqKey && !openaiKey) {
        try {
            const { loadAdminConfig } = await import('./adminSettings');
            const config = await loadAdminConfig();
            if (config?.groqApiKey) {
                groqKey = config.groqApiKey;
            }
        } catch (e) {
            console.warn('Failed to load admin config for Groq key:', e);
        }
    }

    if (!groqKey && !openaiKey) {
        throw new Error('Thiếu API Key cho Whisper STT. Vui lòng cấu hình VITE_GROQ_API_KEY trong file .env hoặc tab Quản trị Admin (nhận key miễn phí tại https://console.groq.com/keys)');
    }

    if (openaiKey) {
        return {
            provider: 'openai',
            url: 'https://api.openai.com/v1/audio/transcriptions',
            apiKey: openaiKey,
            model: 'whisper-1'
        };
    }

    return {
        provider: 'groq',
        url: 'https://api.groq.com/openai/v1/audio/transcriptions',
        apiKey: groqKey,
        model: 'whisper-large-v3'
    };
};

export const callWhisperSTT = async (audioBlob, langCode = 'ja', options = {}) => {
    const { skipCreditCharge = false } = options || {};
    if (!skipCreditCharge) {
        assertCanAffordAi('whisper_stt');
    }

    const { provider, url, apiKey, model } = await getWhisperApiConfig();

    const formData = new FormData();
    // Name the file 'audio.webm' or 'audio.wav' so the API maps the container type
    const file = new File([audioBlob], 'audio.webm', { type: audioBlob.type || 'audio/webm' });
    formData.append('file', file);
    formData.append('model', model);
    formData.append('language', langCode || 'ja');
    formData.append('prompt', langCode === 'en' ? 'Natural conversational English speech.' : '日本語の日常会話。です、ます、ひらがな、漢字、カタカナ。');

    console.log(`🎙️ Sending speech to Whisper STT (${langCode || 'ja'}) via ${provider}...`);

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`
        },
        body: formData
    });

    if (!response.ok) {
        const errText = await response.text();
        console.error('Whisper STT Error:', errText);
        throw new Error(`Whisper API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    console.log('🎙️ Whisper STT result:', data.text);
    const transcribed = data.text || '';
    if (!skipCreditCharge && transcribed.trim()) {
        await consumeAiCredits('whisper_stt');
    }
    return transcribed;
};

// ============== OPENAI / AZURE TTS CALL ==============
// Session cache to prevent duplicate paid Neural TTS API calls when replaying Kaiwa bubbles
const kaiwaNeuralTtsCache = new Map();
const MAX_KAIWA_TTS_CACHE = 120;

export const callOpenAITTS = async (text, gender = 'female', langCode = 'ja', teacherId = null, options = {}) => {
    const { fromPaidTurn = false } = options || {};
    const cleanInput = String(text || '').trim();
    if (!cleanInput) return null;

    const cacheKey = `${langCode || 'ja'}:${teacherId || gender}:${cleanInput}`;
    if (kaiwaNeuralTtsCache.has(cacheKey)) {
        return kaiwaNeuralTtsCache.get(cacheKey);
    }

    const azureProxyUrl = import.meta.env.VITE_AZURE_SPEECH_PROXY_URL;
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;

    // Anti-spam guard: if a non-admin user has 0 credits and this is NOT an auto-play from a freshly paid Kaiwa turn,
    // use free Google Translate TTS instead of burning paid Azure/OpenAI Neural TTS API quota.
    const creditStatus = canAffordFeature('audio_regen');
    const allowPaidNeuralTts = fromPaidTurn || creditStatus.isUnlimited || creditStatus.allowed;

    const storeInCache = (url) => {
        if (!url) return url;
        if (kaiwaNeuralTtsCache.size >= MAX_KAIWA_TTS_CACHE) {
            const oldestKey = kaiwaNeuralTtsCache.keys().next().value;
            const oldestUrl = kaiwaNeuralTtsCache.get(oldestKey);
            if (typeof oldestUrl === 'string' && oldestUrl.startsWith('blob:')) {
                try { URL.revokeObjectURL(oldestUrl); } catch (_) {}
            }
            kaiwaNeuralTtsCache.delete(oldestKey);
        }
        kaiwaNeuralTtsCache.set(cacheKey, url);
        return url;
    };

    // Per-persona Azure Neural Japanese & English Voices Map
    const AZURE_VOICE_MAP = {
        sakura: 'ja-JP-ShioriNeural',   // Nữ nhẹ nhàng chuẩn Tokyo
        kenji: 'ja-JP-NaokiNeural',     // Nam điềm đạc chuẩn giảng viên
        tama: 'ja-JP-MayuNeural',       // Nữ nhí nhảnh giọng mèo AI
        tanaka: 'ja-JP-DaichiNeural',   // Nam rất trầm, quản lý uy nghiêm Keigo
        yuki: 'ja-JP-AoiNeural',        // Nữ Gen-Z năng động, khẩu ngữ Tokyo
        alex: 'en-US-GuyNeural',        // Nam Anh-Mỹ
        emma: 'en-GB-SoniaNeural'       // Nữ Anh-Anh
    };

    // Per-persona OpenAI TTS Voices Map (nova, onyx, fable, echo, shimmer)
    const OPENAI_VOICE_MAP = {
        sakura: 'nova',                 // Warm, polite female
        kenji: 'onyx',                  // Confident male
        tama: 'fable',                  // High, playful cat voice
        tanaka: 'echo',                 // Deep executive male
        yuki: 'shimmer',                // Youthful, expressive female
        alex: 'echo',                   // American male
        emma: 'shimmer'                 // British female
    };

    // 1. Try Azure Speech Proxy first if configured & allowed
    if (allowPaidNeuralTts && azureProxyUrl) {
        try {
            const baseProxy = azureProxyUrl.replace(/\/+$/, '');
            const azureVoiceName = (teacherId && AZURE_VOICE_MAP[teacherId])
                ? AZURE_VOICE_MAP[teacherId]
                : (langCode === 'en' 
                    ? (gender === 'female' ? 'en-US-JennyNeural' : 'en-US-GuyNeural')
                    : (gender === 'male' ? 'ja-JP-DaichiNeural' : 'ja-JP-ShioriNeural'));

            const response = await fetch(baseProxy, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: cleanInput,
                    voiceName: azureVoiceName
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                return storeInCache(URL.createObjectURL(blob));
            } else {
                console.warn(`Azure TTS Proxy error status: ${response.status}`);
            }
        } catch (error) {
            console.error('Azure TTS via Proxy failed, trying fallback:', error);
        }
    }

    // 2. Fallback to OpenAI TTS if key is configured & allowed
    if (allowPaidNeuralTts && openaiKey) {
        const voice = (teacherId && OPENAI_VOICE_MAP[teacherId]) 
            ? OPENAI_VOICE_MAP[teacherId] 
            : (gender === 'female' ? 'nova' : 'onyx');

        try {
            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${openaiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: cleanInput,
                    voice: voice
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                return storeInCache(URL.createObjectURL(blob));
            } else {
                throw new Error(`TTS API error: ${response.status}`);
            }
        } catch (error) {
            console.error('OpenAI TTS failed:', error);
        }
    }

    // Fallback miễn phí: Google Translate TTS
    if (cleanInput) {
        const lang = langCode || 'ja';
        return `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(cleanInput)}`;
    }

    return null;
};

// ============== AI VERB NORMALIZATION TOOL ==============
export const aiNormalizeVerbs = async (verbsInput) => {
    if (!verbsInput) return null;
    const verbsList = Array.isArray(verbsInput) ? verbsInput : [verbsInput];
    
    const prompt = `Bạn là một chuyên gia ngôn ngữ tiếng Nhật. Hãy chuẩn hoá các động từ tiếng Nhật đã bị chia ở các thể khác nhau dưới đây trở về thể từ điển (dictionary form - jishokei).
Danh sách động từ cần chuẩn hoá:
${verbsList.map((v, i) => `${i + 1}. ${v}`).join('\n')}

QUY TẮC PHẢN HỒI:
1. Hãy trả về kết quả dưới dạng JSON hợp lệ duy nhất, KHÔNG chứa thêm giải thích hay chữ thừa nào khác ngoài JSON block.
2. Cấu trúc JSON trả về là một mảng các đối tượng có định dạng sau:
[
  {
    "original": "Động từ đã chia gốc mà người dùng nhập vào",
    "dictionaryForm": "Thể từ điển của động từ đó (ví dụ: 行く, 食べる, 勉強する)",
    "reading": "Thể từ điển kèm cách đọc furigana định dạng '漢字（かんじ）' hoặc viết bằng Hiragana nếu không có Kanji (ví dụ: 行く（いく）, 食べる（たべる）)",
    "meaning": "Nghĩa tiếng Việt chính xác và ngắn gọn của động từ thể từ điển đó",
    "sinoVietnamese": "Âm Hán Việt viết hoa của động từ (ví dụ: HÀNH, THỰC, MIỄN CƯỜNG)",
    "pos": "Từ loại động từ, chỉ chọn 1 trong: 'verb' (động từ nhóm 1/2) hoặc 'suru_verb' (động từ nhóm 3/suru)",
    "level": "Cấp độ JLPT phù hợp nhất (N5, N4, N3, N2, N1)",
    "conjugation": "Tên tiếng Việt của thể/cách chia mà động từ gốc đang sử dụng (ví dụ: thể bị động sai khiến, thể lịch sự quá khứ ます, thể tiếp diễn ている)",
    "example": "Một câu ví dụ tiếng Nhật ngắn gọn sử dụng động từ đó (sử dụng thể từ điển hoặc thể đã chia, ưu tiên dạng hay dùng thực tế)",
    "exampleMeaning": "Dịch nghĩa tiếng Việt câu ví dụ trên"
  }
]
`;

    try {
        const responseText = await callAI(prompt, null, 'vocab_gen');
        const result = parseJsonFromAI(responseText);
        return result;
    } catch (e) {
        console.error('Error in aiNormalizeVerbs:', e);
        throw e;
    }
};

// ============== AI VERB SCANNER TOOL ==============
export const aiScanVerbsForNormalization = async (items) => {
    if (!items || items.length === 0) return [];
    
    const prompt = `Bạn là một chuyên gia ngôn ngữ tiếng Nhật. Dưới đây là danh sách các mục từ vựng trong từ điển. Hãy quét và phát hiện các động từ đã bị chia thể hoặc các cụm từ chứa động từ chưa ở thể từ điển, sau đó gợi ý sửa chúng về thể từ điển gốc (Jishokei).

LƯU Ý QUAN TRỌNG:
1. Hãy bỏ qua (không sửa, gắn hành động là "bo_qua") các cụm từ giao tiếp (Kaiwa), từ chào hỏi, cụm cố định hoặc câu chúc phổ biến (ví dụ: "ありがとうございます", "こんにちは", "すみません", "おめでとうございます", "よろしくおねがいします", "ありがとうございます"). Đối với các cụm này, TUYỆT ĐỐI không đưa về thể từ điển.
2. Chỉ gợi ý sửa cho các động từ đơn hoặc cụm động từ thực sự bị chia và cần đưa về thể từ điển (ví dụ: "行きました" -> "行く", "食べさせる" -> "食べる", "勉強している" -> "勉強する").
3. Đối với mỗi mục từ, hãy trả về kết quả phân tích.

Danh sách từ vựng cần quét:
${items.map((it, i) => `${i + 1}. ID: ${it.id} | Chữ: ${it.front} | Nghĩa: ${it.back}`).join('\n')}

QUY TẮC PHẢN HỒI:
Trả về duy nhất một mảng JSON có định dạng sau:
[
  {
    "id": "ID tương ứng từ danh sách đầu vào",
    "front": "Từ gốc đầu vào",
    "action": "chon_sua" hoặc "bo_qua",
    "dictionaryForm": "Từ điển gốc gợi ý (ví dụ: 行く, 食べる) nếu action là chon_sua, còn lại để trống",
    "reading": "Cách đọc furigana gợi ý dạng '漢字（かんじ）' (ví dụ: 行く（いく）) nếu action là chon_sua, còn lại để trống",
    "meaning": "Nghĩa tiếng Việt của thể từ điển",
    "sinoVietnamese": "Âm Hán Việt",
    "reason": "Giải thích ngắn gọn lý do (ví dụ: thể bị động, cụm giao tiếp chào hỏi, đã là thể từ điển...)"
  }
]
`;

    try {
        const responseText = await callAI(prompt, null, 'vocab_gen');
        const result = parseJsonFromAI(responseText);
        return result || [];
    } catch (e) {
        console.error('Error in aiScanVerbsForNormalization:', e);
        throw e;
    }
};

// ============== AI FILL EXAMPLE BLANKS ==============
export const aiFillExampleBlanks = async (items) => {
    if (!items || items.length === 0) return [];
    
    const prompt = `Bạn là chuyên gia ngôn ngữ tiếng Nhật. Nhiệm vụ của bạn là điền từ vựng mục tiêu vào chỗ trống (ký hiệu bởi ______ hoặc ____ hoặc tương tự) trong các câu ví dụ tiếng Nhật sau.
YÊU CẦU QUAN TRỌNG:
1. Lắp từ vựng vào chỗ trống và CHIA ĐÚNG THỂ ngữ pháp (thể Te, thể Ta, thể Nai, thể Masu, thể khả năng, thể bị động, thể sai khiến, v.v. tùy theo ngữ cảnh của câu ví dụ).
2. Giữ nguyên cấu trúc câu và các furigana đã có dạng 漢字（かんじ）.
3. Khi điền từ vào chỗ trống, nếu từ có Kanji hãy kèm furigana dạng 漢字（かんじ） theo chuẩn Quizki.
4. Giữ nguyên số dòng của câu ví dụ và câu dịch nghĩa tiếng Việt tương ứng (ngăn cách bởi dấu xuống dòng \\n).
5. Trả về đúng định dạng JSON array:
[
  {
    "index": 0,
    "example": "câu ví dụ sau khi đã điền và chia thể đúng",
    "exampleMeaning": "nghĩa tiếng Việt tương ứng"
  }
]

Dưới đây là danh sách từ và câu ví dụ cần điền:
${JSON.stringify(items.map((it, idx) => ({
    index: idx,
    word: it.word || it.front || '',
    reading: it.reading || '',
    meaning: it.meaning || it.back || '',
    example: it.example || it.exampleSentence || '',
    exampleMeaning: it.exampleMeaning || it.exampleTranslation || ''
})), null, 2)}
`;

    try {
        const responseText = await callAI(prompt, 'google/gemini-2.5-flash', 'fill_example_blanks', 2500);
        const result = parseJsonFromAI(responseText);
        return Array.isArray(result) ? result : [];
    } catch (e) {
        console.error('Error in aiFillExampleBlanks:', e);
        throw e;
    }
};

// ============== AI FURIGANA FORMAT FIXER ==============
export const aiFixFuriganaFormat = async (items) => {
    if (!items || items.length === 0) return [];
    
    const prompt = `Bạn là một chuyên gia tiếng Nhật. Dưới đây là danh sách từ vựng có cách viết phiên âm/Furigana không chuẩn (ví dụ: thiếu phiên âm ở cuối, viết sai vị trí mở ngoặc hoặc lẫn lộn).
Hãy chuyển đổi/sửa các từ này về định dạng từ vựng tiếng Nhật chuẩn:
- Nếu từ có chứa chữ Hán (Kanji), định dạng chuẩn bắt buộc phải là: 'ChữHán漢字（かな）' ở cuối từ (ví dụ: '日本語（にほんご）', '勉強する（べんきょうする）').
- Không được đặt dấu ngoặc ở giữa từ (ví dụ: '勉強（べんきょう）する' phải chuyển thành '勉強する（べんきょうする）').
- Nếu từ thuần chữ Kana (Hiragana/Katakana) không có Kanji, thì giữ nguyên từ đó không cần ngoặc (ví dụ: 'あたま', 'カメラ').

Danh sách từ vựng cần sửa định dạng:
${items.map((it, i) => `${i + 1}. ID: ${it.id} | Chữ hiện tại: ${it.front} | Nghĩa: ${it.back || it.meaning || ''}`).join('\n')}

QUY TẮC PHẢN HỒI:
Trả về duy nhất một mảng JSON có định dạng sau:
[
  {
    "id": "ID tương ứng từ danh sách đầu vào",
    "front": "Từ gốc đầu vào",
    "dictionaryForm": "Từ vựng định dạng chuẩn (ví dụ: '勉強する（べんきょうする）' hoặc '日本語（にほんご）')",
    "reading": "Chỉ phần cách đọc Hiragana/Katakana (ví dụ: 'べんきょうする' hoặc 'にほんご')",
    "meaning": "Nghĩa tiếng Việt",
    "sinoVietnamese": "Âm Hán Việt tương ứng",
    "reason": "Giải thích ngắn gọn lỗi định dạng đã sửa (ví dụ: Chuyển ngoặc từ giữa về cuối, Thêm phiên âm bị thiếu...)"
  }
]
`;

    try {
        const responseText = await callAI(prompt, null, 'vocab_gen');
        const result = parseJsonFromAI(responseText);
        return result || [];
    } catch (e) {
        console.error('Error in aiFixFuriganaFormat:', e);
        throw e;
    }
};

// ============== AI RECREATE VOCABULARY ==============
export const aiRecreateVocabulary = async (item) => {
    if (!item) return null;
    
    const useEnglish = isEnglishExplanation();
    const prompt = useEnglish
        ? `You are a Japanese language specialist and Japanese-English lexicographer.
Fix and complete the following vocabulary card with accurate, concise ENGLISH explanations:
- Original Kanji/Kana: ${item.front || ''}
- Current Meaning: ${item.back || item.meaning || ''}
- Part of Speech: ${item.pos || ''}
- Level: ${item.level || ''}

Return ONLY a single valid JSON object (no markdown fences):
{
  "front": "Standardized pure Kanji/Kana WITHOUT furigana brackets (e.g., '勉強する', '日本語', '美味しい').",
  "reading": "Hiragana/Katakana reading only (e.g., 'べんきょうする').",
  "back": "Concise, natural English definition (1-6 words, capitalized). For phrases/full sentences, provide a single natural English translation without splitting by semicolons.",
  "sinoVietnamese": "",
  "pos": "Strictly one lowercase canonical key from: 'noun', 'verb', 'suru_verb', 'adj-i', 'adj-na', 'noun/adj-na', 'adverb', 'conjunction', 'particle', 'grammar', 'phrase', 'other'.",
  "level": "JLPT level ('N5', 'N4', 'N3', 'N2', 'N1') or empty string.",
  "nuance": "Brief English usage context/register note (1 sentence) or empty string.",
  "example": "One short, natural everyday Japanese example sentence without furigana brackets.",
  "exampleMeaning": "Natural English translation of the example sentence.",
  "synonym": "Pure Japanese synonym without furigana brackets, or empty string.",
  "synonymSinoVietnamese": ""
}`
        : `Bạn là một chuyên gia tiếng Nhật kiêm biên dịch viên Nhật-Việt xuất sắc.
Dưới đây là một từ vựng đang bị lỗi hoặc thiếu thông tin trong hệ thống:
- Chữ Kanji/Kana gốc: ${item.front || ''}
- Nghĩa tiếng Việt: ${item.back || item.meaning || ''}
- Hán Việt: ${item.sinoVietnamese || ''}
- Part of Speech: ${item.pos || ''}
- Trình độ: ${item.level || ''}

Hãy dùng trí tuệ nhân tạo để sửa chữa, hoàn thiện và tạo lại từ vựng này thành một từ vựng tiếng Nhật chuẩn chỉnh, đầy đủ trường thông tin.

QUY TẮC PHẢN HỒI:
Trả về duy nhất một đối tượng JSON có định dạng sau:
{
  "front": "Từ gốc chuẩn hóa CHỈ GỒM CHỮ HÁN/KANA (TUYỆT ĐỐI KHÔNG CHỨA NGOẶC PHIÊN ÂM FURIGANA, ví dụ: '勉強する', '日本語', '美味しい').",
  "reading": "Cách đọc Hiragana/Katakana của từ gốc (ví dụ: 'べんきょうする', 'にほんご', 'おいしい').",
  "back": "Nghĩa tiếng Việt chuẩn, gọn gàng, dịch đúng ngữ pháp/ngữ nghĩa. Nếu là cụm từ/câu dài, hãy dịch thoát ý nguyên cụm/câu thành một bản dịch tự nhiên duy nhất, tuyệt đối không tách rời hay liệt kê các nghĩa nhỏ phân cách bởi dấu chấm phẩy (;).",
  "sinoVietnamese": "Chữ Hán Việt viết hoa của từ (ví dụ: 'MIỄN CƯỜNG', 'NHẬT BẢN', 'MỸ VỊ'). Nếu từ không chứa Kanji thì để trống.",
  "pos": "Một trong các mã chuẩn sau: 'noun', 'verb', 'suru_verb', 'adj-i', 'adj-na', 'noun/adj-na', 'adverb', 'conjunction', 'particle', 'grammar', 'phrase', 'other'. Hãy chọn phân loại chính xác nhất.",
  "level": "Trình độ JLPT tương ứng của từ ('N5', 'N4', 'N3', 'N2', 'N1'), hoặc để trống nếu không rõ.",
  "nuance": "Giải thích ngắn gọn sắc thái hoặc ngữ cảnh sử dụng (ví dụ: Dùng lịch sự, Dùng thân mật, Chỉ cảm giác...), nếu không có thì để trống.",
  "example": "Một câu ví dụ bằng tiếng Nhật đơn giản, thực tế, không chứa ngoặc furigana.",
  "exampleMeaning": "Nghĩa tiếng Việt của câu ví dụ.",
  "synonym": "Từ đồng nghĩa tiếng Nhật thuần túy (không chứa ngoặc) nếu có, hoặc để trống.",
  "synonymSinoVietnamese": "Hán Việt của từ đồng nghĩa viết hoa nếu có, hoặc để trống."
}
`;

    try {
        const responseText = await callAI(prompt, null, 'vocab_gen');
        const result = parseJsonFromAI(responseText);
        if (result) {
            if (result.front) {
                result.front = result.front.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                // Chuẩn hóa dữ liệu: Furigana của từ vựng luôn gắn theo cách đọc reading chính xác
            const cleanReading = (result.reading || '').trim();
            if (cleanReading && /[\u4E00-\u9FAF\u3400-\u4DBF]/.test(result.front)) {
                result.frontWithFurigana = `${result.front}（${cleanReading}）`;
            } else {
                result.frontWithFurigana = result.front;
            }
            }
            if (result.synonym) {
                result.synonym = result.synonym.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
            }
        }
        return result || null;
    } catch (e) {
        console.error('Error in aiRecreateVocabulary:', e);
        throw e;
    }
};

export const fetchPitchAccentWithAI = async (word) => {
    try {
        if (!word) return null;
        const cleanWord = word.split('（')[0].split('(')[0].trim();
        if (!cleanWord) return null;

        const prompt = `Bạn là chuyên gia tiếng Nhật. Hãy tìm cách đọc (Hiragana/Katakana) và cao độ (accent - một số nguyên biểu thị accent, ví dụ: 0 cho heiban, 1 cho atamadaka, 2 cho nakadaka, v.v.) của từ vựng dưới đây.
Từ vựng: "${cleanWord}"

Chỉ trả về duy nhất JSON theo định dạng sau (không viết markdown, không giải thích):
{"reading": "...", "accent": "..."}`;

        const responseText = await callAI(prompt, 'google/gemini-2.5-flash', 'vocab_sino_viet');
        if (!responseText) return null;
        
        const cleaned = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        
        return {
            reading: parsed.reading || null,
            accent: parsed.accent !== undefined && parsed.accent !== null ? String(parsed.accent) : null
        };
    } catch (e) {
        console.warn('Error fetching pitch accent with AI:', e);
        return null;
    }
};

export const fetchPitchAccentBatchWithAI = async (words) => {
    if (!words || words.length === 0) return {};
    try {
        const cleanWords = words.map(w => w.split('（')[0].split('(')[0].trim()).filter(Boolean);
        if (cleanWords.length === 0) return {};

        const prompt = `Bạn là chuyên gia tiếng Nhật. Hãy tìm cách đọc (Hiragana/Katakana) và cao độ (accent - một số nguyên biểu thị accent, ví dụ: 0 cho heiban, 1 cho atamadaka, 2 cho nakadaka, v.v.) của danh sách từ vựng dưới đây.
Danh sách từ vựng: ${JSON.stringify(cleanWords)}

Chỉ trả về duy nhất một đối tượng JSON với các khóa là các từ vựng và giá trị là cách đọc và accent tương ứng (không viết markdown, không giải thích):
{
  "từ_1": {"reading": "...", "accent": "..."},
  "từ_2": {"reading": "...", "accent": "..."}
}`;

        // Use google/gemini-3.1-flash-lite for maximum speed and lower latency
        const responseText = await callAI(prompt, 'google/gemini-3.1-flash-lite', 'vocab_sino_viet');
        if (!responseText) return {};
        
        const cleaned = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        
        const results = {};
        cleanWords.forEach(w => {
            const item = parsed[w];
            if (item) {
                results[w] = {
                    reading: item.reading || null,
                    accent: item.accent !== undefined && item.accent !== null ? String(item.accent) : null
                };
            }
        });
        return results;
    } catch (e) {
        console.warn('Error fetching batch pitch accent with AI:', e);
        return {};
    }
};

// AI Generator: Standardize raw grammar text/notes into JSON
export const aiGenerateGrammarPointsJson = async (rawText) => {
    if (!rawText || !rawText.trim()) return [];

    const prompt = isEnglishExplanation()
        ? `You are a Japanese JLPT textbook author for QuizKi App.
Convert the raw grammar text/notes below into a 100% accurate JSON Array of Objects. ALL explanations, meanings, tips, translations, and quiz explanations MUST BE IN ENGLISH.

MANDATORY NOTATION & SCHEMA:
1. Grammar symbols: N, いA, なA, V-る, V-ます, V-て, V-た, V-ない, Pl, Po.
2. structureRaw: Separate forms with '/'. Do NOT repeat the main pattern. Example: "V-る / V-ない / V-ている / いA / なA な / N の".
3. JSON fields per item (keep exact JSON key names for schema compatibility!):
   - pattern: Grammar pattern (e.g., "~うちに", "~際(さい)に").
   - meaningShort: Super concise English gloss (2-8 words).
   - meaning: Concise English meaning.
   - meaningFull: Clear textbook explanation in ENGLISH (nuance, register, usage context).
   - tipsRaw: 3 lines each starting with 💡 in ENGLISH:
       * 💡 Grammar Note: (restrictions, pitfalls, nuances)
       * 💡 Usage Context: (real-life situations)
       * 💡 Register: (spoken vs written, formal vs casual)
   - examplesRaw: Example sentences (each example = 1 Japanese line followed by 1 natural English translation line).
   - quizzes: Multiple-choice fill-in-the-blank questions array:
       * question: Japanese sentence with blank （　　）
       * options: 4 options ["A", "B", "C", "D"]
       * answer: Exact correct option
       * explanation: Brief explanation in ENGLISH why it is correct
   - exercises: Sentence-building exercises (English -> Japanese):
       * questionVi: The ENGLISH prompt sentence for the learner to translate into Japanese (keep key name "questionVi")
       * hint: Helpful Japanese vocabulary hints
       * answers: Array of valid Japanese translations

RAW INPUT TEXT:
"""
${rawText}
"""

RETURN VALID JSON ARRAY ONLY (NO MARKDOWN BACKTICKS, NO EXTRA TEXT).`
        : `Bạn là một chuyên gia biên soạn giáo trình tiếng Nhật JLPT cho ứng dụng QuizKi App. 
Hãy chuyển đổi đoạn văn bản / ghi chú thô dưới đây thành danh sách JSON các điểm ngữ pháp (Array of Objects) chuẩn xác 100%.

DƯỚI ĐÂY LÀ QUY CHUẨN KÝ HIỆU VÀ CẤU TRÚC BẮT BUỘC:
1. Ký hiệu từ loại:
   - Danh từ: N
   - Tính từ i: いA
   - Tính từ na: なA
   - Động từ thể từ điển: V-る
   - Động từ thể Masu: V-ます
   - Động từ thể Te: V-て
   - Động từ thể Ta: V-た
   - Động từ thể Phủ định: V-ない
   - Thể thông thường: Pl
   - Thể lịch sự: Po

2. Cấu trúc (structureRaw):
   - Phân tách các thể kết hợp bằng dấu gạch chéo '/'.
   - KHÔNG lặp lại mẫu ngữ pháp chính trong 'structureRaw'.
   - Ví dụ: "V-る / V-ない / V-ている / いA / なA な / N の"

3. Trả về đúng định dạng JSON Array chứa đầy đủ cả 2 phần BÀI TẬP (Trắc nghiệm + Đặt câu):
   - pattern: Mẫu ngữ pháp (Ví dụ: "~うちに", "~際(に)")
   - meaningShort: Nghĩa ngắn gọn tiếng Việt
   - meaning: Ý nghĩa diễn giải tiếng Việt
   - meaningFull: Giải thích chi tiết 【意味・用法】 HOÀN TOÀN BẰNG TIẾNG VIỆT (KHÔNG DÙNG TIẾNG ANH). Gồm câu giải thích tiếng Nhật và bản dịch giải thích tiếng Việt ngay bên dưới.
   - tipsRaw: Chú ý & Mẹo học chi tiết (mỗi ý một dòng bắt đầu bằng icon 💡). BẮT BUỘC GỒM 3 MỤC:
       * 💡 Lưu ý ngữ pháp: (Các điểm cần lưu ý, điều cấm kỵ hoặc sắc thái đặc biệt của mẫu ngữ pháp)
       * 💡 Tình huống sử dụng: (Dùng trong hoàn cảnh/tình huống nào thực tế)
       * 💡 Văn phong: (Sử dụng trong văn nói hay văn viết, trang trọng hay thân mật)
   - examplesRaw: Các câu ví dụ (mỗi ví dụ gồm 1 dòng Tiếng Nhật và 1 dòng dịch Tiếng Việt bên dưới)
   - quizzes: Mảng câu hỏi TRẮC NGHIỆM (điền chỗ trống 4 lựa chọn). Mỗi item gồm:
       * question: Câu hỏi tiếng Nhật có lỗ trống（　　）
       * options: Mảng 4 đáp án [ "A", "B", "C", "D" ]
       * answer: Đáp án đúng chính xác
       * explanation: Giải thích đáp án tại sao đúng
   - exercises: Mảng câu hỏi ĐẶT CÂU (dịch Việt -> Nhật). Mỗi item gồm:
       * questionVi: Câu dịch tiếng Việt cần người học gõ/đặt câu tiếng Nhật
       * hint: Gợi ý các từ vựng cần dùng
       * answers: Mảng các câu dịch tiếng Nhật đúng chấp nhận được

NỘI DUNG VĂN BẢN THÔ CẦN CHUYỂN ĐỔI:
"""
${rawText}
"""

TRẢ VỀ CHỈ CÓ DUY NHẤT MẢNG JSON HỢP LỆ (ARRAY OF OBJECTS), KHÔNG DÙNG MARKDOWN BACKTICKS, KHÔNG CÓ THÊM BẤT KỲ VĂN BẢN NÀO KHÁC.`;

    try {
        const text = await callAI(prompt, null, 'grammar_gen', 4096);
        if (!text) return [];
        let cleanText = text.trim();
        if (cleanText.startsWith('```json')) cleanText = cleanText.slice(7);
        else if (cleanText.startsWith('```')) cleanText = cleanText.slice(3);
        if (cleanText.endsWith('```')) cleanText = cleanText.slice(0, -3);
        return JSON.parse(cleanText.trim());
    } catch (e) {
        console.error("aiGenerateGrammarPointsJson error:", e);
        throw e;
    }
};

// ============== AI GENERATE VOCABULARY FOR KANJI WITHOUT VOCAB ==============

export const generateVocabForKanjiWithAI = async (kanjiChar, kanjiDoc = null) => {
    const char = (kanjiChar || '').trim();
    if (!char) throw new Error('Chữ Kanji không hợp lệ');

    const jData = getJotobaKanjiData(char);
    const sinoViet = kanjiDoc?.sinoViet || jData?.sinoViet || getSinoVietnamese(char) || '';
    const meaning = kanjiDoc?.meaning || jData?.meaningVi || '';

    const kunyomiList = kanjiDoc?.kunyomi || jData?.kunyomi || [];
    const onyomiList = kanjiDoc?.onyomi || jData?.onyomi || [];

    const kunText = Array.isArray(kunyomiList) ? kunyomiList.join(', ') : String(kunyomiList);
    const onText = Array.isArray(onyomiList) ? onyomiList.join(', ') : String(onyomiList);

    const useEnglish = isEnglishExplanation();
    const kunInstruction = useEnglish
        ? (kunText ? `MANDATORY COVERAGE: The Kanji "${char}" has Kun'yomi readings: [${kunText}]. Include at least 1 common vocabulary word covering EACH Kun'yomi reading.` : '')
        : (kunText ? `BẮT BUỘC KHÔNG ĐƯỢC BỎ SÓT: Chữ Kanji "${char}" có các Âm Kun (Kunyomi): [${kunText}]. Hãy tạo các từ vựng bao phủ TOÀN BỘ các Âm Kun này (với mỗi Âm Kun, hãy tạo ít nhất 1 từ vựng tiêu biểu nhất thể hiện âm đọc đó).` : '');
    const onInstruction = useEnglish
        ? (onText ? `Also include common compound words covering its On'yomi readings: [${onText}].` : '')
        : (onText ? `Đồng thời tạo thêm các từ vựng ghép phổ biến cho các Âm On (Onyomi): [${onText}].` : '');

    const prompt = useEnglish
        ? `You are a Japanese JLPT lexicographer. Generate a list of the most common, practical JLPT (N5-N1) vocabulary words for the Kanji "${char}". ALL meanings, example translations, and nuances MUST BE IN ENGLISH.

${kunInstruction}
${onInstruction}

Each word must have a complete natural Japanese example sentence (NEVER mask with ＿＿＿＿, NO furigana parentheses).

RETURN VALID JSON ARRAY ONLY (NO MARKDOWN BACKTICKS, NO EXTRA TEXT):
[
  {
    "word": "授業中",
    "reading": "じゅぎょうちゅう",
    "sinoViet": "",
    "meaning": "During class; In the middle of a lesson",
    "pos": "phrase",
    "level": "N3",
    "example": "授業中は携帯電話の電源を切ってください。",
    "exampleMeaning": "Please turn off your mobile phone during class.",
    "nuance": "Used in school or classroom contexts."
  }
]

MANDATORY RULES:
1. word: Pure Japanese word without furigana parentheses.
2. reading: Hiragana/Katakana reading only.
3. sinoViet: Leave empty "".
4. meaning: Concise English meaning (1-6 words).
5. pos: Strictly one lowercase key from: "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "phrase", "other".
6. level: N5, N4, N3, N2, or N1.
7. example: Complete natural Japanese sentence without ＿＿＿＿ or furigana brackets.
8. exampleMeaning: Natural English translation of the example sentence.
9. nuance: 1 concise English sentence explaining context/usage.`
        : `Bạn là chuyên gia biên soạn từ điển tiếng Nhật JLPT. Hãy tạo danh sách từ vựng tiếng Nhật phổ biến nhất, hữu ích nhất trong các kỳ thi JLPT (N5-N1) cho chữ Kanji "${char}" (Âm Hán Việt: "${sinoViet}", Nghĩa: "${meaning}").

${kunInstruction}
${onInstruction}

Mỗi từ vựng phải có câu ví dụ tự nhiên hoàn chỉnh thể hiện cách dùng thông dụng của từ đó (không che từ, không dùng ＿＿＿＿).

TRẢ VỀ DUY NHẤT MỘT MẢNG JSON, KHÔNG DÙNG MARKDOWN BACKTICKS, KHÔNG CÓ THÊM BẤT KỲ VĂN BẢN NÀO KHÁC:
[
  {
    "word": "授業中",
    "reading": "じゅぎょうちゅう",
    "sinoViet": "THỤ NGHIỆP TRUNG",
    "meaning": "Trong giờ học; đang trong tiết học",
    "pos": "Cụm từ / Thành ngữ",
    "level": "N3",
    "example": "授業中は携帯電話の電源を切ってください。",
    "exampleMeaning": "Trong giờ học xin hãy tắt nguồn điện thoại di động.",
    "nuance": "Dùng trong trường học hoặc lớp học."
  }
]

QUY TẮC BẮT BUỘC:
1. word: Từ gốc thuần túy (không chứa ngoặc phiên âm).
2. reading: Chỉ chứa Hiragana/Katakana đọc cho từ đó.
3. sinoViet: Âm Hán Việt viết IN HOA đầy đủ cho các chữ Kanji có trong từ vựng đó.
4. pos: Chọn 1 trong các chuỗi: "Danh từ", "Động từ nhóm 1 (Tự động từ)", "Động từ nhóm 1 (Tha động từ)", "Động từ nhóm 2", "Động từ nhóm 3 (Suru)", "Tính từ đuôi -i", "Tính từ đuôi -na", "Phụ từ / Trạng từ", "Liên từ", "Cụm từ / Thành ngữ".
5. level: N5, N4, N3, N2, N1.
6. example: Câu ví dụ tiếng Nhật hoàn chỉnh thể hiện cách dùng thông dụng của từ vựng. TUYỆT ĐỐI KHÔNG dùng ＿＿＿＿, KHÔNG che từ, KHÔNG thêm phiên âm ngoặc đơn vào câu ví dụ.
7. exampleMeaning: Dịch nghĩa câu ví dụ sang tiếng Việt tự nhiên.
8. nuance: Giải thích ngắn gọn bối cảnh sử dụng (1 câu).`;

    const rawText = await callAI(prompt, 'google/gemini-3.1-flash-lite', 'kanji-vocab-generator');
    if (!rawText) throw new Error('Không nhận được phản hồi từ AI');

    let cleanJson = rawText.trim();
    if (cleanJson.startsWith('```json')) cleanJson = cleanJson.slice(7);
    else if (cleanJson.startsWith('```')) cleanJson = cleanJson.slice(3);
    if (cleanJson.endsWith('```')) cleanJson = cleanJson.slice(0, -3);

    const items = JSON.parse(cleanJson.trim());
    if (!Array.isArray(items)) throw new Error('Dữ liệu AI trả về không phải danh sách');

    return items.map(item => {
        const wordRaw = String(item.word || '').trim();
        const wordClean = wordRaw.split('（')[0].split('(')[0].trim();
        const kanjiChars = wordClean.match(/[\u4e00-\u9faf]/g) || [];
        return {
            word: wordRaw,
            reading: String(item.reading || '').trim(),
            sinoViet: useEnglish ? '' : String(item.sinoViet || '').trim().toUpperCase(),
            meaning: String(item.meaning || '').trim(),
            pos: String(item.pos || (useEnglish ? 'noun' : 'Danh từ')).trim(),
            level: String(item.level || kanjiDoc?.level || 'N3').trim(),
            example: String(item.example || '').trim(),
            exampleMeaning: String(item.exampleMeaning || '').trim(),
            nuance: String(item.nuance || '').trim(),
            source: 'AI Generator',
            kanjiList: kanjiChars,
            updatedAt: Date.now()
        };
    });
};

// ============== GRAMMAR AI STANDARDIZER ==============
export { aiStandardizeGrammarStructure, aiBatchStandardizeGrammarStructures } from '../services/ai/grammarAiService';
