import { callAI, getEffectiveModel } from '../../utils/aiProvider';
import { updateGrammarPoint, getSharedGrammarData, invalidateGrammarCache, getStandardizedGrammarIds, addStandardizedGrammarIds } from '../../utils/grammarService';
import { isEnglishExplanation, isJapaneseExplanation } from '../../utils/explanationLanguage.js';

/**
 * Check if a grammar point has already been standardized
 */
export const isGrammarPointStandardized = (gp) => {
    if (!gp) return false;
    if (gp.isStandardized === true) return true;

    // Check localStorage / memory standardized IDs set
    const stdIds = getStandardizedGrammarIds();
    if (gp.id && stdIds.has(gp.id)) return true;

    // Check structureRaw / connection for [ ] brackets
    const raw = (gp.structureRaw || (Array.isArray(gp.connection) ? gp.connection.join('\n') : '')).trim();
    if (raw.includes('[') && raw.includes(']')) return true;

    if (Array.isArray(gp.structure) && gp.structure.length > 0) {
        const hasStructuredBracket = gp.structure.some(s => (s.text || '').includes('[') && (s.text || '').includes(']'));
        if (hasStructuredBracket) return true;
    }

    return false;
};

/**
 * Prompt template for standardizing grammar structure into textbook bracket notation and concise explanations
 */
const buildStandardizePrompt = ({ pattern, meaning, meaningFull, currentStructure, examples, level }) => {
    const examplesText = Array.isArray(examples) && examples.length > 0
        ? examples.slice(0, 4).map(ex => `• ${typeof ex === 'string' ? ex : `${ex.ja || ''} (${ex.vi || ''})`}`).join('\n')
        : '';

    if (isJapaneseExplanation()) {
        return `あなたは日本語JLPT教材の専門家です。以下の日本語文法項目を標準化し、すべての意味・解説・ヒントを「やさしい日本語（日→日）」のみで作成してください（ベトナム語・英語は禁止）。
- 文法項目: ${pattern || ''} (JLPT ${level || 'N/A'})
- 現在の意味: ${meaning || ''}
- 現在の接続: ${currentStructure || 'なし'}
${examplesText ? `- 参考例文:\n${examplesText}` : ''}

必須ルール:
1. 接続公式 (structureRaw / connection) は [ V-る ] + ばかりだ のように角括弧 [ ... ] で正確な語順で記述。
2. meaningShort / meaning: やさしい日本語で簡潔な言い換え（15文字以内）。
3. meaningFull: ニュアンス・場面（話し言葉/書き言葉）をやさしい日本語で1〜2文。
4. tips: 使い方や注意点をやさしい日本語で1〜2個。

有効なJSONのみ返してください（マークダウン禁止）:
{"pattern":"${pattern || ''}","meaningShort":"ますます〜になる","meaning":"ますます〜になる","meaningFull":"物事が一方の方向へどんどん変化し続けることを表します。悪い変化に使うことが多いです。","structureRaw":"[ V-る ] + ばかりだ","connection":["[ V-る ] + ばかりだ"],"tips":["「増える・減る・悪くなる」など変化の動詞とよく使います。"]}`;
    }

    if (isEnglishExplanation()) {
        return `You are an expert Japanese JLPT textbook author (Shinkanzen Master, Soumatome, Try! style).
Your task: Standardize the following Japanese grammar point into:
1. CONNECTION FORMULA (接続) using clean textbook square brackets [ ... ] in the EXACT grammatical order (NEVER invert word order).
2. SUPER CONCISE ENGLISH GLOSS (meaningShort & meaning): 2-8 words only.
3. CONCISE ENGLISH EXPLANATION (meaningFull): 1-2 textbook sentences covering core meaning, nuance (written/spoken, positive/negative), and usage context.

CURRENT GRAMMAR INFO:
- Pattern: ${pattern || ''}
- JLPT Level: ${level || 'N/A'}
- Current meaning: ${meaning || ''}
- Current explanation: ${meaningFull ? meaningFull.slice(0, 400) : ''}
- Current raw structure:
"""
${currentStructure || 'None'}
"""
${examplesText ? `- Reference examples:\n${examplesText}` : ''}

MANDATORY RULES:
1. Preserve exact grammatical word order:
   - Prefixes/adverbs go BEFORE brackets: とても + [ いA / なA ], 決して + [ V-ない ]
   - Suffixes go AFTER brackets: [ V-る ] + ばかりだ, [ 普通形 (Naだ→な / Nだ→である) ] + わけではない
   - Conjunctive connectors go BETWEEN clauses: [ V-た / N-の ] + あげく + [ Bad result ]
2. Bracket notation symbols: 普通形, V-る, V-ない, V-た, V-ている, V-て, V-stem, いA, なA, N, N-の, grouped with '/'.
3. ALL meanings, explanations, and tips MUST BE IN ENGLISH:
   - "meaningShort" & "meaning": Super short English gloss (2-8 words, e.g., "More and more...", "Once... then must...", "Not necessarily..."). Put detailed explanation in "meaningFull" and "tips".
   - "meaningFull": 1-2 crisp English sentences (under 180 chars) explaining nuance & context.
   - "tips": Practical English usage tips/restrictions/comparisons.
   - FURIGANA: Only attach 漢字(かんじ) immediately after Kanji using contextual readings; NEVER wrap optional particles like 際(に).

RETURN VALID JSON OBJECT ONLY (NO MARKDOWN BACKTICKS, NO EXTRA TEXT):
{
  "pattern": "${pattern || ''}",
  "meaningShort": "More and more...",
  "meaning": "More and more...",
  "meaningFull": "Describes a continuous change in one direction, typically carrying a negative nuance (rising prices, worsening condition).",
  "structureRaw": "[ V-る ] + ばかりだ",
  "connection": [
    "[ V-る ] + ばかりだ"
  ],
  "tips": [
    "Commonly used with verbs of change such as 増える, 減る, 上がる, and 悪くなる."
  ]
}`;
    }

    return `Bạn là một chuyên gia sư phạm hàng đầu về ngữ pháp tiếng Nhật JLPT (tác giả các bộ giáo trình Shinkanzen Master, Soumatome, Try!).
Nhiệm vụ của bạn: Chuẩn hóa lại toàn diện mẫu ngữ pháp tiếng Nhật sau đây thành:
1. CÔNG THỨC KẾT NỐI (接続) theo chuẩn ngoặc vuông [ ... ] TRỰC QUAN, ĐÚNG THỨ TỰ NGỮ PHÁP (TUYỆT ĐỐI KHÔNG ĐẢO VỊ TRÍ).
2. NGHĨA NGẮN GỌN (meaningShort) & BẢN DỊCH CHÍNH XÁC (meaning).
3. GIẢI THÍCH CHI TIẾT NGẮN GỌN (meaningFull): Tối đa 2-3 câu súc tích, dễ hiểu như sách giáo khoa, nêu rõ bản chất, sắc thái (văn viết/nói, tích cực/tiêu cực) và dấu hiệu nhận biết.

THÔNG TIN MẪU NGỮ PHÁP HIỆN TẠI:
- Mẫu ngữ pháp: ${pattern || ''}
- Cấp độ JLPT: ${level || 'N/A'}
- Ý nghĩa hiện tại: ${meaning || ''}
- Giải thích hiện tại: ${meaningFull ? meaningFull.slice(0, 400) : ''}
- Cấu trúc thô hiện tại:
"""
${currentStructure || 'Chưa có'}
"""
${examplesText ? `- Các câu ví dụ tham khảo:\n${examplesText}` : ''}

QUY TẮC BẮT BUỘC KHI XÂY DỰNG CÔNG THỨC KẾT NỐI (ĐẶC BIỆT CHÚ Ý VỊ TRÍ TỪ):
1. XÁC ĐỊNH ĐÚNG VỊ TRÍ NGỮ PHÁP TRONG CÂU (TUYỆT ĐỐI KHÔNG ĐẢO NGƯỢC):
   a. PHÓ TỪ / TỪ BỔ NGHĨA ĐỨNG ĐẦU (Prefix / Introductory modifier):
      - Ví dụ: とても, あまり, ぜんぜん, けっして, どうしても, まるで, どうせ, めったに, おそらく, たぶん, いくら, どんなに, たとえ...
      - Công thức PHẢI ĐẶT MẪU NGỮ PHÁP Ở ĐẦU:
        • とても + [ いA / なA ]  (TUYỆT ĐỐI KHÔNG VIẾT: [ いA / なA ] + とても)
        • 決して + [ V-ない ]
        • まるで + [ 普通形 / N-の ] + ようだ / みたいだ
        • めったに + [ V-ない ]
        • どんなに + [ V-ても / いA-くても / なA-でも ]
   b. HẬU TỐ / MẪU ĐỨNG CUỐI CÂU (Suffix / End pattern):
      - Ví dụ: 〜びる, 〜げ, 〜っこない, 〜わけではない, 〜に違いない, 〜はずだ, 〜ことになっている...
      - Công thức ĐẶT MẪU NGỮ PHÁP Ở CUỐI:
        • [ N / いA-stem ] + びる
        • [ V-stem ] + っこない
        • [ 普通形 (Naだ→な / Nだ→である) ] + わけではない
   c. MẪU LIÊN TỪ / NỐI GIỮA 2 VẾ (Conjunctive connector):
      - Ví dụ: 〜あげく, 〜ばかりに, 〜一方で, 〜反面, 〜につれて, 〜とたん(に)...
      - Công thức ĐẶT MẪU Ở GIỮA HOẶC SAU VẾ 1:
        • [ V-た / N-の ] + あげく (、) + [ Mệnh đề / Kết quả xấu ]
        • [ V-る / N ] + につれて + [ Biến đổi ]
   d. CẤU TRÚC ĐÔI / TƯƠNG HỖ (Correlative structure):
      - Ví dụ: 〜ば〜ほど: [ V-ば ] + [ V-る ] + ほど / [ いA-ければ ] + [ いA-い ] + ほど
      - Ví dụ: 〜から〜にかけて: [ N1 (Thời gian/Địa điểm) ] + から + [ N2 ] + にかけて

2. QUY CHUẨN KÝ HIỆU TỪ LOẠI TRONG NGOẶC VUÔNG:
   - Thể thông thường: 普通形  (Nếu có quy tắc với Na/N thì ghi rõ: 普通形 (Naだ→な / Nだ→である))
   - Động từ: V-る (từ điển), V-ない (phủ định), V-た (quá khứ), V-ている, V-て, V-stem (bỏ ます), V-意向形, V-可能形, V-受身, V-使役, V-ば, V-たら, V-命令形
   - Tính từ đuôi i: いA, いA-く, いA-くて, いA-stem
   - Tính từ đuôi na: なA, なA-な, なA-で, なA-である
   - Danh từ: N, N-の, N-である, N-で, N-な, N-に
   - Các trường hợp cùng thể gộp lại cách nhau bởi dấu gạch chéo '/': [ V-る / V-ない / N-の ]

3. NGHĨA TẠM DỊCH & GIẢI THÍCH (CHUẨN SƯ PHẠM DỄ HỌC):
   - "meaningShort" và "meaning": ƯU TIÊN CỤM TẠM DỊCH TIẾNG VIỆT SIÊU NGẮN (2–8 từ, ví dụ: "〜るばかりだ" → "Ngày càng...", "〜上は" → "Một khi đã... thì phải...", "〜わけではない" → "Không hẳn là..."). TUYỆT ĐỐI KHÔNG viết giải thích dài dòng trong "meaning" — đưa toàn bộ giải thích xuống "meaningFull" và "tips"!
   - "meaningFull" (Cách dùng): Giải thích sư phạm ngắn gọn (1–2 câu, tối đa 180 chữ) nêu rõ bản chất, sắc thái (văn viết/nói, tích cực/tiêu cực) và hoàn cảnh sử dụng.
   - "tips" (Chú ý): Lưu ý hạn chế vế sau, từ đi kèm hoặc phân biệt mẫu dễ nhầm.
   - FURIGANA: Nếu gắn furigana cho chữ Hán trong pattern/connection, chỉ đặt dạng 漢字(かんじ) ngay sau chữ Hán đúng âm đọc ngữ cảnh; TUYỆT ĐỐI KHÔNG viết trợ từ tùy chọn trong ngoặc sau Kanji như '際(に)'.

TRẢ VỀ DUY NHẤT 1 OBJECT JSON HỢP LỆ (KHÔNG DÙNG MARKDOWN BACKTICKS, KHÔNG GIẢI THÍCH THÊM):
{
  "pattern": "${pattern || ''}",
  "meaningShort": "Ngày càng...",
  "meaning": "Ngày càng...",
  "meaningFull": "Diễn tả trạng thái thay đổi liên tục theo một chiều hướng, thường mang sắc thái tiêu cực.",
  "structureRaw": "[ V-る ] + ばかりだ",
  "connection": [
    "[ V-る ] + ばかりだ"
  ],
  "tips": [
    "Thường đi với các động từ chỉ biến đổi như 増える, 減る, 上がる, 悪くなる."
  ]
}`;
};

/**
 * Standardize a single grammar point's structure using AI
 */
export const aiStandardizeGrammarStructure = async (grammarPoint, forcedModel = null) => {
    if (!grammarPoint) return null;

    const rawStructure = Array.isArray(grammarPoint.connection) && grammarPoint.connection.length > 0
        ? grammarPoint.connection.join('\n')
        : (grammarPoint.structureRaw || (Array.isArray(grammarPoint.structure) ? grammarPoint.structure.map(s => s.text || s).join('\n') : ''));

    const prompt = buildStandardizePrompt({
        pattern: grammarPoint.pattern || '',
        meaning: grammarPoint.meaningShort || grammarPoint.meaning || '',
        meaningFull: grammarPoint.meaningFull || '',
        currentStructure: rawStructure,
        examples: grammarPoint.examples || [],
        level: grammarPoint.level || ''
    });

    try {
        let activeModel = forcedModel;
        if (!activeModel) {
            try {
                const { loadAdminConfig } = await import('../../utils/adminSettings');
                const config = await loadAdminConfig();
                if (config?.aiFeatureModels?.grammar_gen) {
                    activeModel = config.aiFeatureModels.grammar_gen;
                }
            } catch (e) {
                console.warn('Failed to load admin config for grammar model:', e);
            }
        }
        if (!activeModel) {
            activeModel = 'google/gemini-2.5-flash';
        }
        activeModel = getEffectiveModel(activeModel);

        const responseText = await callAI(prompt, activeModel, 'grammar_gen');
        if (!responseText) throw new Error('AI không phản hồi');

        let cleanText = responseText.trim();
        if (cleanText.startsWith('```json')) cleanText = cleanText.slice(7);
        else if (cleanText.startsWith('```')) cleanText = cleanText.slice(3);
        if (cleanText.endsWith('```')) cleanText = cleanText.slice(0, -3);

        const parsed = JSON.parse(cleanText.trim());
        const structureRaw = (parsed.structureRaw || (Array.isArray(parsed.connection) ? parsed.connection.join('\n') : '')).trim();
        const connection = Array.isArray(parsed.connection) && parsed.connection.length > 0
            ? parsed.connection.map(c => c.trim()).filter(Boolean)
            : structureRaw.split('\n').map(c => c.trim()).filter(Boolean);

        return {
            pattern: parsed.pattern || grammarPoint.pattern,
            meaningShort: (parsed.meaningShort || '').trim(),
            meaning: (parsed.meaning || '').trim(),
            meaningFull: (parsed.meaningFull || '').trim(),
            structureRaw,
            connection,
            tips: Array.isArray(parsed.tips) ? parsed.tips.map(t => typeof t === 'string' ? { text: t, icon: '💡' } : t) : [],
            notes: parsed.notes || '',
            originalStructureRaw: rawStructure
        };
    } catch (error) {
        console.error('aiStandardizeGrammarStructure error:', error);
        throw error;
    }
};

/**
 * Standardize a batch of grammar points with concurrency control and progress tracking
 */
export const aiBatchStandardizeGrammarStructures = async (
    grammarPointsList,
    {
        onProgress = () => {},
        onLog = () => {},
        signal = null,
        forcedModel = null,
        concurrency = 2,
        saveToFirestore = true,
        skipAlreadyStandardized = true,
        limit = null,
        startIndex = 0
    } = {}
) => {
    if (!Array.isArray(grammarPointsList) || grammarPointsList.length === 0) {
        return { total: 0, processed: 0, succeeded: 0, skipped: 0, failed: 0, results: [] };
    }

    let targetList = grammarPointsList;
    if (startIndex > 0) {
        targetList = targetList.slice(startIndex);
    }
    if (limit && limit > 0) {
        targetList = targetList.slice(0, limit);
    }

    const total = targetList.length;
    let processed = 0;
    let succeeded = 0;
    let skipped = 0;
    let failed = 0;
    const results = [];

    onLog(`🚀 Bắt đầu chuẩn hóa cấu trúc cho ${total} mẫu ngữ pháp (Đồng thời: ${concurrency}, Bỏ qua đã chuẩn hóa: ${skipAlreadyStandardized ? 'BẬT' : 'TẮT'})...`);

    // Helper for running queue with concurrency limit
    let queueIndex = 0;
    const runWorker = async (workerId) => {
        while (queueIndex < total) {
            if (signal?.aborted) {
                onLog(`⛔ Quá trình đã được người dùng dừng lại.`);
                break;
            }

            const currentIndex = queueIndex++;
            const gp = targetList[currentIndex];
            if (!gp) continue;

            const patternName = gp.pattern || `GP #${currentIndex + 1}`;

            // Check if already standardized
            if (skipAlreadyStandardized && isGrammarPointStandardized(gp)) {
                skipped++;
                processed++;
                onLog(`⏩ [${currentIndex + 1}/${total}] Bỏ qua: "${patternName}" (Đã chuẩn hóa trước đó)`);
                onProgress({
                    total,
                    processed,
                    succeeded,
                    skipped,
                    failed,
                    percent: Math.round((processed / total) * 100),
                    currentPattern: patternName
                });
                continue;
            }

            try {
                onLog(`[${currentIndex + 1}/${total}] Đang xử lý: "${patternName}" (Level: ${gp.level || '?'})...`);
                const stdResult = await aiStandardizeGrammarStructure(gp, forcedModel);

                if (stdResult && stdResult.structureRaw) {
                    const updatedGp = {
                        ...gp,
                        structureRaw: stdResult.structureRaw,
                        connection: stdResult.connection,
                        structure: stdResult.connection.map(c => ({ text: c, type: 'connector' })),
                        meaningShort: stdResult.meaningShort || gp.meaningShort || '',
                        meaning: stdResult.meaning || gp.meaning || '',
                        meaningFull: stdResult.meaningFull || gp.meaningFull || '',
                        tips: (stdResult.tips && stdResult.tips.length > 0) ? stdResult.tips : (gp.tips || []),
                        isStandardized: true,
                        standardizedAt: Date.now()
                    };

                    if (saveToFirestore && (gp.textbookId || gp.docPath || gp.lessonId)) {
                        const targetTb = gp.textbookId || 'master_bank';
                        const targetLs = gp.lessonId || (gp.level ? `master_lesson_${gp.level.toLowerCase()}` : 'master_lesson');
                        await updateGrammarPoint(targetTb, targetLs, gp.id, {
                            structureRaw: stdResult.structureRaw,
                            connection: stdResult.connection,
                            structure: updatedGp.structure,
                            meaningShort: updatedGp.meaningShort,
                            meaning: updatedGp.meaning,
                            meaningFull: updatedGp.meaningFull,
                            tips: updatedGp.tips,
                            isStandardized: true,
                            standardizedAt: Date.now()
                        });
                    }

                    results.push({
                        id: gp.id,
                        pattern: gp.pattern,
                        level: gp.level,
                        success: true,
                        before: stdResult.originalStructureRaw,
                        after: stdResult.structureRaw,
                        meaningShort: updatedGp.meaningShort,
                        meaningFull: updatedGp.meaningFull,
                        updatedGp
                    });
                    succeeded++;
                    onLog(`✅ [${currentIndex + 1}/${total}] Hoàn thành: "${patternName}" -> ${stdResult.structureRaw.split('\n')[0]}`);
                } else {
                    throw new Error('Kết quả chuẩn hóa rỗng');
                }
            } catch (err) {
                failed++;
                console.error(`Lỗi chuẩn hóa ${patternName}:`, err);
                onLog(`❌ [${currentIndex + 1}/${total}] Thất bại "${patternName}": ${err.message}`);
                results.push({
                    id: gp.id,
                    pattern: gp.pattern,
                    level: gp.level,
                    success: false,
                    error: err.message
                });
            } finally {
                processed++;
                onProgress({
                    total,
                    processed,
                    succeeded,
                    skipped,
                    failed,
                    percent: Math.round((processed / total) * 100),
                    currentPattern: patternName
                });
            }

            // Brief throttle between AI calls
            await new Promise(r => setTimeout(r, 400));
        }
    };

    const workers = Array.from({ length: Math.min(concurrency, total) }, (_, i) => runWorker(i + 1));
    await Promise.all(workers);

    if (saveToFirestore) {
        invalidateGrammarCache();
    }

    onLog(`🏁 Hoàn tất xử lý: Thành công ${succeeded}/${total}, Bỏ qua ${skipped}, Thất bại ${failed}.`);
    return {
        total,
        processed,
        succeeded,
        skipped,
        failed,
        results
    };
};
