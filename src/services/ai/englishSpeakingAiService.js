/**
 * IELTS Speaking Mock Test AI Examiner (Band 0–9.0 across 4 Official Criteria)
 */

import { callAI, parseJsonFromAI } from '../../utils/aiProvider';
import { getExplanationLanguage } from '../../utils/explanationLanguage';

export const evaluateIeltsSpeakingMock = async ({ setTopic, responses = [] }) => {
    const expLang = getExplanationLanguage();
    const feedbackLang = expLang === 'en'
        ? 'English'
        : expLang === 'ja'
            ? 'Japanese (日本語)'
            : 'Vietnamese';

    const transcriptBlock = responses
        .map((r, i) => `[${r.part} - Q${i + 1}] Examiner: ${r.question}\nCandidate: ${r.answer || '(No response recorded)'}`)
        .join('\n\n');

    const prompt = `You are a certified senior IELTS Speaking Examiner.
Evaluate this candidate's IELTS Speaking Mock Test performance strictly according to the official 4 IELTS Speaking Band Descriptors (0.0 to 9.0 in 0.5 increments).

Topic: ${setTopic}
Full Transcript:
"""
${transcriptBlock}
"""

Provide ALL feedback, explanations, and tips in ${feedbackLang}, while keeping English corrections, upgraded expressions, and sample answers in natural Band 8.0+ English.
Return ONLY valid JSON (no markdown fences):
{
  "overallBand": "6.5",
  "cefrLevel": "B2",
  "summary": "2-3 sentence overall examiner verdict in ${feedbackLang}",
  "criteria": [
    { "name": "Fluency & Coherence", "score": "6.5", "comment": "specific feedback in ${feedbackLang}" },
    { "name": "Lexical Resource", "score": "6.5", "comment": "specific feedback in ${feedbackLang}" },
    { "name": "Grammatical Range & Accuracy", "score": "6.0", "comment": "specific feedback in ${feedbackLang}" },
    { "name": "Pronunciation & Naturalness", "score": "6.5", "comment": "estimated delivery/phrasing/stress advice in ${feedbackLang}" }
  ],
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["priority fix 1", "priority fix 2"],
  "corrections": [
    { "original": "exact awkward phrase from candidate", "improved": "natural Band 8.0+ spoken phrasing", "reason": "brief explanation in ${feedbackLang}" }
  ],
  "vocabUpgrades": [
    { "basic": "basic spoken word used", "advanced": "idiomatic / Band 8.0 collocation", "example": "short spoken example sentence" }
  ],
  "part2Sample": "A natural 120-160 word Band 8.0 spoken model answer for the Part 2 Cue Card."
}`;

    const raw = await callAI(prompt, {
        featureId: 'english_speaking_grade',
        temperature: 0.3,
        maxTokens: 2200
    });
    const parsed = parseJsonFromAI(raw);
    if (!parsed || typeof parsed !== 'object') {
        throw new Error('AI không trả về dữ liệu chấm điểm Speaking hợp lệ. Vui lòng thử lại.');
    }
    return parsed;
};
