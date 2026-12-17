/**
 * AI Writing Examiner Service for IELTS (Task 1 & Task 2) and TOEIC Writing (Email & Essay).
 * Uses QuizKi's unified OpenRouter/Gemini AI provider and respects Explanation Language (VI/EN).
 */
import { callAI, parseJsonFromAI } from '../../utils/aiProvider';
import { getExplanationLanguage } from '../../utils/explanationLanguage.js';

export const evaluateEnglishWriting = async ({
    examType = 'ielts_task2',
    promptText = '',
    essayText = ''
}) => {
    const cleanEssay = String(essayText || '').trim();
    if (!cleanEssay || cleanEssay.split(/\s+/).length < 15) {
        throw new Error('Bài viết quá ngắn (cần tối thiểu 15 từ để Giám khảo AI đánh giá chính xác).');
    }

    const isToeic = examType.startsWith('toeic');
    const expLang = getExplanationLanguage();
    const feedbackLang = expLang === 'en'
        ? 'concise, clear ENGLISH'
        : expLang === 'ja'
            ? 'concise, natural JAPANESE (日本語)'
            : 'concise, clear VIETNAMESE';

    const examSpec = isToeic
        ? (examType === 'toeic_email'
            ? 'TOEIC Writing — Respond to a Written Request (Email). Score overall on the official TOEIC Writing scale (0-200) and evaluate 4 criteria (0-5 scale each): Task Completion & Directions, Tone & Business Appropriateness, Vocabulary & Collocations, Grammar & Mechanics.'
            : 'TOEIC Writing — Opinion Essay. Score overall on the official TOEIC Writing scale (0-200) and evaluate 4 criteria (0-5 scale each): Opinion & Support, Organization & Cohesion, Vocabulary Range, Grammar & Sentence Variety.')
        : (examType === 'ielts_task1'
            ? 'IELTS Academic Writing Task 1. Score strictly on the official IELTS Band scale (0.0 to 9.0 in 0.5 steps) across 4 official criteria: Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy.'
            : 'IELTS Writing Task 2. Score strictly on the official IELTS Band scale (0.0 to 9.0 in 0.5 steps) across 4 official criteria: Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy.');

    const prompt = `You are a certified senior IELTS & TOEIC Writing Examiner.
EXAM FORMAT: ${examSpec}

PROMPT / TASK:
"""
${promptText || 'General English essay'}
"""

CANDIDATE RESPONSE:
"""
${cleanEssay}
"""

INSTRUCTIONS:
1. Grade objectively and strictly (do NOT inflate scores; penalize off-topic writing, short word count, repetitive basic vocabulary, or frequent grammar errors).
2. Write all "summary", "strengths", "improvements", and "corrections[].reason" strictly in ${feedbackLang}.
3. Keep "corrections[].original", "corrections[].corrected", "vocabUpgrades", and "modelRewrite" in natural high-scoring English.
4. Return VALID JSON ONLY (NO markdown code fences, NO extra text):
{
  "overallScore": "${isToeic ? '160 / 200' : '6.5'}",
  "scaleLabel": "${isToeic ? 'TOEIC Writing Scale (0–200)' : 'IELTS Band Score (0–9.0)'}",
  "criteria": [
    { "name": "${isToeic ? 'Task & Directions' : (examType === 'ielts_task1' ? 'Task Achievement' : 'Task Response')}", "score": "${isToeic ? '4/5' : '6.5'}", "comment": "..." },
    { "name": "${isToeic ? 'Organization & Tone' : 'Coherence & Cohesion'}", "score": "${isToeic ? '4/5' : '6.5'}", "comment": "..." },
    { "name": "Lexical Resource", "score": "${isToeic ? '4/5' : '6.0'}", "comment": "..." },
    { "name": "Grammatical Range & Accuracy", "score": "${isToeic ? '4/5' : '6.5'}", "comment": "..." }
  ],
  "summary": "<2-sentence overall examiner verdict>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<actionable priority improvement 1>", "<actionable priority improvement 2>"],
  "corrections": [
    { "original": "<exact erroneous phrase from candidate essay>", "corrected": "<natural improved English>", "reason": "<brief explanation>" }
  ],
  "vocabUpgrades": [
    { "basic": "<basic word/phrase used>", "upgraded": "<Band 8.0 / high-score collocation>", "note": "<brief usage note>" }
  ],
  "modelRewrite": "<Polished ${isToeic ? '190/200' : 'Band 8.0+'} rewrite preserving the candidate's core ideas, cleanly structured into paragraphs>"
}`;

    const raw = await callAI(prompt, null, 'english_writing_grade', 3000);
    if (!raw) throw new Error('Không nhận được phản hồi từ Giám khảo AI. Vui lòng thử lại.');

    const parsed = parseJsonFromAI(raw);
    if (!parsed || !parsed.overallScore) {
        throw new Error('Không thể phân tích kết quả chấm bài từ AI. Vui lòng thử lại.');
    }

    return {
        overallScore: String(parsed.overallScore || ''),
        scaleLabel: String(parsed.scaleLabel || (isToeic ? 'TOEIC Writing' : 'IELTS Band')),
        criteria: Array.isArray(parsed.criteria) ? parsed.criteria : [],
        summary: String(parsed.summary || ''),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
        corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
        vocabUpgrades: Array.isArray(parsed.vocabUpgrades) ? parsed.vocabUpgrades : [],
        modelRewrite: String(parsed.modelRewrite || '')
    };
};
