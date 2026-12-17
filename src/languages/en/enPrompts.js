/**
 * English AI Prompt Generators (3-Way: EN → VI, EN → JA, EN → EN)
 */
import { isEnglishExplanation, isJapaneseExplanation } from '../../utils/explanationLanguage.js';

export const generateEnglishVocabPrompt = (
    frontText,
    contextPos = '',
    contextLevel = '',
    contextMeaning = '',
    explanationLang = null
) => {
    const hasMeaning = contextMeaning && contextMeaning.trim() !== '';

    if (isJapaneseExplanation(explanationLang)) {
        return `You are an expert English-Japanese dictionary (英和辞典 / TOEIC & IELTS specialist). Output data ONLY for the English word/phrase: "${frontText}"${contextPos ? ` (Part of speech: ${contextPos})` : ''}${contextLevel ? ` [Level: ${contextLevel}]` : ''}${hasMeaning ? ` [Requested Meaning: ${contextMeaning}]` : ''}.
ALL meanings, example translations, and usage notes MUST be in natural, concise JAPANESE (日本語). DO NOT output Vietnamese.
JSON ONLY, NO MARKDOWN, NO BACKTICKS:
{"front":"${frontText}","meaning":"知能、知性","ipa":"/ɪnˈtɛlɪdʒəns/","pos":"noun","level":"B2","wordFamily":"intelligent (adj) • intelligently (adv) • intellect (n)","synonym":"intellect, wisdom, insight","example":"Artificial intelligence is transforming modern medicine.","exampleMeaning":"人工知能は現代医療を変革している。","nuance":"よく使われるコロケーション: artificial intelligence (AI)、emotional intelligence。ビジネスやIELTSでも頻出。"}

MANDATORY RULES (ENGLISH-TO-JAPANESE 英和):
1. front: ALWAYS KEEP EXACTLY the original English word/phrase "${frontText}".
2. meaning: ${hasMeaning ? `Keep closely aligned with "${contextMeaning}".` : 'Concise, accurate Japanese translation (1-3 common meanings separated by "、").'}
3. ipa: MANDATORY! Valid IPA enclosed in slashes (e.g. "/ɪnˈtɛlɪdʒəns/").
4. pos: Choose one of: "noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrasal_verb", "idiom", "other".
5. level: CEFR level (A1, A2, B1, B2, C1, C2) or exam tag (TOEIC, IELTS).
6. wordFamily: 2-4 related English word forms with POS tags separated by " • " (e.g. "comply (v) • compliance (n) • compliant (adj)").
7. synonym: 2-3 common English synonyms / IELTS paraphrases.
8. example: Exactly 1 natural, complete English example sentence showing common usage of "${frontText}". Keep "${frontText}" intact.
9. exampleMeaning: Natural Japanese translation of the example sentence.
10. nuance: 1-2 concise Japanese sentences explaining collocations, register, or TOEIC/IELTS usage tips.

OUTPUT VALID JSON ONLY.`;
    }

    if (isEnglishExplanation(explanationLang)) {
        return `You are an expert English learner's dictionary (Oxford/Cambridge style). Output data ONLY for the English word/phrase: "${frontText}"${contextPos ? ` (Part of speech: ${contextPos})` : ''}${contextLevel ? ` [Level: ${contextLevel}]` : ''}${hasMeaning ? ` [Requested Meaning: ${contextMeaning}]` : ''}.
DO NOT output Japanese or Vietnamese. Explain clearly in simple, learner-friendly English.
JSON ONLY, NO MARKDOWN, NO BACKTICKS:
{"front":"${frontText}","meaning":"The ability to learn, understand, and solve problems","ipa":"/ɪnˈtɛlɪdʒəns/","pos":"noun","level":"B2","wordFamily":"intelligent (adj) • intelligently (adv) • intellect (n)","synonym":"intellect, wisdom, insight","example":"Artificial intelligence is transforming modern medicine.","exampleMeaning":"Smart computer technology is changing modern healthcare.","nuance":"Common collocations: emotional intelligence (EQ), artificial intelligence (AI). IELTS/TOEIC high-utility word."}

MANDATORY RULES (ENGLISH-TO-ENGLISH LEARNER DEFINITION):
1. front: ALWAYS KEEP EXACTLY the original English word/phrase "${frontText}".
2. meaning: ${hasMeaning ? `Keep closely aligned with "${contextMeaning}".` : 'Provide a crisp, simple English learner definition (under 14 words).'}
3. ipa: MANDATORY! Valid IPA enclosed in slashes (e.g. "/ɪnˈtɛlɪdʒəns/").
4. pos: Choose one of: "noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrasal_verb", "idiom", "other".
5. level: CEFR level (A1, A2, B1, B2, C1, C2) or exam tag (TOEIC, IELTS).
6. wordFamily: 2-4 related word forms with POS tags separated by " • " (essential for TOEIC Part 5, e.g. "comply (v) • compliance (n) • compliant (adj)"), or "" if none.
7. synonym: 2-3 common English synonyms / IELTS paraphrases.
8. example: Exactly 1 natural, complete English example sentence showing common usage or collocation of "${frontText}". Keep "${frontText}" intact.
9. exampleMeaning: A simple plain-English paraphrase explaining what the example sentence means.
10. nuance: Concise English usage notes, collocations, or register tips.

OUTPUT VALID JSON ONLY.`;
    }

    return `You are an expert English-Vietnamese dictionary assistant. Output data ONLY for the English word/phrase: "${frontText}"${contextPos ? ` (Part of speech: ${contextPos})` : ''}${contextLevel ? ` [Level: ${contextLevel}]` : ''}${hasMeaning ? ` [Requested Meaning: ${contextMeaning}]` : ''}.
DO NOT convert or translate the English word "${frontText}" into Japanese, Hiragana, or Kanji under any circumstances.
JSON ONLY, NO MARKDOWN, NO BACKTICKS:
{"front":"${frontText}","meaning":"trí thông minh, sự hiểu biết","ipa":"/ɪnˈtɛlɪdʒəns/","pos":"noun","level":"B2","wordFamily":"intelligent (adj) • intelligently (adv) • intellect (n)","synonym":"intellect, wisdom","example":"Artificial intelligence is transforming modern medicine.","exampleMeaning":"Trí tuệ nhân tạo đang biến đổi ngành y học hiện đại.","nuance":"Thường đi theo cụm: emotional intelligence (EQ), artificial intelligence (AI), high/superior intelligence."}

MANDATORY RULES FOR ENGLISH VOCABULARY:
1. front: ALWAYS KEEP EXACTLY the original English word/phrase "${frontText}". Do NOT translate it into Japanese, Hiragana, or Kanji.
2. meaning: ${hasMeaning ? `Keep exact meaning "${contextMeaning}".` : 'Provide concise, accurate Vietnamese translation. Separate different meanings with ";".'}
3. ipa: MANDATORY! Provide valid International Phonetic Alphabet (IPA) for "${frontText}" enclosed in slashes (e.g. "/ɪnˈtɛlɪdʒəns/"). NEVER leave ipa blank!
4. pos: Choose one of: "noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrasal_verb", "idiom", "other".
5. level: CEFR level (A1, A2, B1, B2, C1, C2) or test score (IELTS, TOEIC).
6. wordFamily: 2-4 related word forms with POS tags separated by " • " (rất hữu ích cho TOEIC Part 5, ví dụ: "comply (v) • compliance (n) • compliant (adj)"), or "" if none.
7. synonym: 2-3 common English synonyms / IELTS paraphrases (e.g. "intellect, wisdom").
8. example: Exactly 1 natural, complete English example sentence showing common usage or collocation of "${frontText}". Do NOT use underscores or blank masks. Keep "${frontText}" intact in the sentence.
9. exampleMeaning: Natural Vietnamese translation for the example sentence.
10. nuance: Usage notes, collocations, or grammar context.

DO NOT OUTPUT ANY JAPANESE CHARACTERS (KANJI, HIRAGANA, KATAKANA). OUTPUT VALID JSON ONLY.`;
};

export const generateEnglishMoreExamplePrompt = (frontText, targetMeaning, explanationLang = null) => {
    if (isJapaneseExplanation(explanationLang)) {
        return `You are an expert English teacher for Japanese learners. Create 1 short, natural English example sentence showing common usage/collocation for "${frontText}" (meaning: "${targetMeaning}").
REQUIREMENTS:
1. Natural, concise English sentence (6-14 words) keeping "${frontText}" intact (no blanks/underscores).
2. "exampleMeaning": Natural Japanese translation (日本語訳).
JSON ONLY (no markdown, no backticks):
{"example":"[short English sentence containing ${frontText}]","exampleMeaning":"[natural Japanese translation]"}`;
    }

    if (isEnglishExplanation(explanationLang)) {
        return `You are an expert English teacher. Create 1 short, natural, and clear example sentence showing the most common usage/collocation for "${frontText}" with the meaning "${targetMeaning}".

REQUIREMENTS:
1. Concise & Natural: Natural, concise English sentence (max 10-14 words) clearly showing "${frontText}".
2. Keep full word: Keep "${frontText}" (or its inflected form) intact in the sentence. Do NOT use underscores or blank masks.
3. "exampleMeaning": Simple plain-English paraphrase of the example sentence.

JSON ONLY (no markdown, no backticks):
{"example":"[short complete English sentence containing ${frontText}]","exampleMeaning":"[simple English paraphrase]"}`;
    }

    return `You are an expert English teacher. Create 1 short, natural, and clear example sentence showing the most common usage/collocation for the English vocabulary "${frontText}" with the specific Vietnamese meaning "${targetMeaning}".

REQUIREMENTS:
1. Concise & Natural: The example sentence must be natural, concise (max 10-14 words), with clear context showing the common usage of "${frontText}" and the meaning "${targetMeaning}".
2. Keep full word: Keep the complete word "${frontText}" (or its inflected forms) in the sentence. Do NOT use underscores or blank masks.
3. "exampleMeaning": Natural Vietnamese translation for the example sentence.

JSON ONLY (no markdown, no backticks):
{"example":"[short complete English sentence containing ${frontText}]","exampleMeaning":"[Vietnamese translation]"}`;
};
