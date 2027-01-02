import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, FileJson, Sparkles, AlertCircle, ArrowDownToLine, Zap, Loader2 } from 'lucide-react';
import { showToast } from '../../utils/toast';
import { cleanJapaneseExampleSentence } from '../../utils/furiganaHelper';
import { normalizePosKey } from '../../config/constants';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { useLanguage } from '../../context/LanguageContext';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { getExplanationOptions, getStudyPairBadge } from '../../utils/explanationLanguage';
import { useAiCredits } from '../../hooks/useAiCredits';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';
import {
    assertCanAffordAi,
    consumeAiCredits,
    calculateBatchImportCreditCost,
    getFeatureCreditCost,
    AI_FEATURE_CREDITS
} from '../../utils/aiCreditManager';

const SAMPLE_PROMPT_JA = `Bạn là chuyên gia ngôn ngữ và công cụ trích xuất/chuyển đổi từ vựng tiếng Nhật chuẩn cho ứng dụng Flashcard QuizKi.

Nhiệm vụ: Chuyển đổi dữ liệu input hoặc tài liệu đính kèm thành bộ thẻ từ vựng đơn giản, dễ nhớ nhất cho người học.
CHỈ trả về JSON Array hợp lệ, KHÔNG giải thích, KHÔNG markdown, KHÔNG code block.

Format output:
[
  {
    "word": "từ vựng (Kanji/Katakana/Hiragana)",
    "reading": "cách đọc Hiragana (Katakana giữ nguyên)",
    "sinoVietnamese": "ÂM HÁN VIỆT VIẾT HOA (để trống \"\" nếu không có Kanji)",
    "meaning": "Nghĩa tiếng Việt ngắn gọn cốt lõi (1 - 5 từ)",
    "pos": "CHỈ CHỌN ĐÚNG 1 MÃ TRONG: noun | verb | suru_verb | adj-i | adj-na | noun/adj-na | adverb | conjunction | particle | phrase | other",
    "level": "N5 / N4 / N3 / N2 / N1",
    "example": "Câu ví dụ tiếng Nhật ngắn thông dụng (5 - 10 từ)",
    "exampleMeaning": "Nghĩa câu ví dụ tiếng Việt",
    "nuance": "Ngắn gọn, chi tiết ngữ cảnh dùng (trang trọng/thân mật/văn nói/công sở, cụm đi kèm) trong 1 - 2 câu tiếng Việt (BẮT BUỘC). Riêng từ Katakana: mở đầu bằng nguồn gốc từ gốc (từ tiếng Anh/Đức/Pháp/... hoặc Wasei-eigo)"
  }
]

User có thể cung cấp input ở BẤT KỲ dạng nào:
- Chỉ list từ vựng (vd: 学校, 先生, すみません)
- Chỉ nghĩa tiếng Việt (vd: trường học, giáo viên) → tra ngược ra từ tiếng Nhật thông dụng nhất
- JSON thiếu field (vd: [{"word":"学校"}])
- Text thô có hoặc không có nghĩa, reading
- Bảng copy từ sách/web hoặc tài liệu đính kèm

QUY TẮC BẮT BUỘC ĐỂ THẺ ĐƠN GIẢN, DỄ HỌC NHẤT:
1. word: 
   - Giữ nguyên chữ Kanji/Katakana/Hiragana gốc.
   - Nếu input chỉ có Hiragana và nghĩa (vd: がっこう + trường học), hãy đưa về đúng chữ Kanji tương ứng (学校). Nếu từ thuần Hiragana/Katakana thì giữ nguyên.
   - Giữ nguyên cụm từ nếu người dùng nhập cụm (vd: "お腹が空いた").

2. reading:
   - Cách đọc phiên âm Hiragana thuần túy cho Kanji (từ gốc Katakana giữ nguyên Katakana).
   - TUYỆT ĐỐI KHÔNG để lẫn chữ Hán trong trường reading.

3. sinoVietnamese (Âm Hán Việt):
   - PHIÊN ÂM Hán Việt TỪNG CHỮ HÁN theo âm chuẩn, viết HOA TOÀN BỘ, phân cách bằng dấu cách (ĐÚNG: 前日 → "TIỀN NHẬT", 学校 → "HỌC HIỆU", 先生 → "TIÊN SINH"; SAI: "TIỀN NGÀY", "HỌC TRƯỜNG").
   - Nếu từ không chứa chữ Hán nào (như すみません, パン) thì để rỗng "".

4. meaning (Tối ưu cho người học dễ nhớ):
   - BẮT BUỘC NGẮN GỌN (chỉ từ 1 đến 5 từ tiếng Việt), viết hoa chữ cái đầu tiên (vd: "Trường học", "Ăn", "Giáo viên").
   - TUYỆT ĐỐI KHÔNG sao chép nguyên cả bài từ điển dài dòng; CHỈ chọn 1 đến 2 nét nghĩa thông dụng nhất trong đời sống hàng ngày (ngăn cách bằng dấu chấm phẩy ";" nếu có 2 nghĩa).

5. example & exampleMeaning (Nhớ lâu & đúng ngữ cảnh):
   - CHỈ 1 CÂU HOẶC CỤM COLLOCATION NGẮN (từ 5 đến 10 từ tiếng Nhật), phản ánh ngữ cảnh quen thuộc nhất của từ đó (vd: "毎朝8時に学校へ行きます。", "約束を守る。").
   - Ngữ pháp và từ vựng trong câu ví dụ phải phù hợp với trình độ của từ (từ N5 dùng câu N5, tránh dùng câu phức tạp nhiều mệnh đề).
   - Giữ nguyên từ vựng trong câu (có thể chia thể tự nhiên như 食べた, 行きます), KHÔNG chèn ngoặc furigana hay dấu gạch dưới trong câu.
   - exampleMeaning: Dịch thoát ý, tự nhiên sang tiếng Việt.

6. nuance (Sắc thái, ngữ cảnh dùng & Nguồn gốc Katakana — BẮT BUỘC ĐIỀN CHO MỌI TỪ):
   - Viết 1 - 2 câu tiếng Việt ngắn gọn nhưng chi tiết, giải thích rõ NGỮ CẢNH SỬ DỤNG thực tế (đời sống / công sở / văn nói / văn viết / trang trọng / thân mật), trợ từ hoặc cụm đi kèm hay gặp, hoặc phân biệt nhanh với từ dễ nhầm (tránh viết chung chung).
   - ĐẶC BIỆT VỚI TỪ KATAKANA (từ vay mượn ngoại lai / Wasei-eigo): BẮT BUỘC mở đầu bằng NGUỒN GỐC TỪ GỐC (tiếng Anh / Đức / Pháp / Bồ Đào Nha... là từ nào, nghĩa gốc nếu khác nghĩa tiếng Nhật, hoặc ghi rõ nếu là từ ghép/rút gọn kiểu Nhật Wasei-eigo), sau đó nêu ngắn gọn ngữ cảnh sử dụng:
     • VD: アルバイト → "Gốc tiếng Đức 'Arbeit' (lao động). Dùng cho việc làm thêm bán thời gian của học sinh/sinh viên, thân mật hay gọi tắt là バイト."
     • VD: マンション → "Gốc tiếng Anh 'mansion' (biệt thự), nhưng ở Nhật chỉ chung cư hiện đại bằng bê tông (khác アパート là nhà trọ nhỏ/gỗ)."
     • VD: パソコン → "Từ rút gọn kiểu Nhật (Wasei-eigo) từ 'personal computer'. Dùng phổ biến trong đời sống và công sở để chỉ máy tính cá nhân."
   - TUYỆT ĐỐI KHÔNG bỏ trống trường "nuance" hoặc bỏ qua trường này trong JSON.

7. pos & level (CỐ ĐỊNH NGHIÊM NGẶT — KHÔNG TỰ ĐẶT TÊN KHÁC):
   - pos: BẮT BUỘC chọn ĐÚNG 1 trong 11 mã cố định sau (viết thường đúng y hệt, TUYỆT ĐỐI KHÔNG viết tiếng Việt hay tiếng Anh tự do như "Na-adjective", "Tính từ đuôi な", "Godan verb"):
     • "noun" (Danh từ)
     • "verb" (Động từ)
     • "suru_verb" (Danh động từ đi với する)
     • "adj-i" (Tính từ đuôi い)
     • "adj-na" (Tính từ đuôi な)
     • "noun/adj-na" (Danh từ kiêm Tính từ đuôi な)
     • "adverb" (Trạng từ / Phó từ)
     • "conjunction" (Liên từ)
     • "particle" (Trợ từ)
     • "phrase" (Cụm từ / Quán dụng ngữ)
     • "other" (Khác)
   - level: Điền cấp độ JLPT từ "N5", "N4", "N3", "N2", "N1". Nếu không rõ ghi "".

8. Bảo toàn dữ liệu:
   - Mỗi từ = 1 item trong mảng, giữ nguyên thứ tự xuất hiện gốc trong tài liệu/input.
   - Nếu người dùng đã cung cấp sẵn trường nào thì ưu tiên giữ nguyên, chỉ bổ sung các trường còn thiếu.`;

const SAMPLE_PROMPT_EN = `You are an English-Vietnamese TOEIC & IELTS flashcard assistant for QuizKi.
Output ONLY a valid JSON Array, NO markdown, NO code block.

Format output:
[
  {
    "word": "English word/phrase",
    "ipa": "/IPA pronunciation/",
    "meaning": "Concise Vietnamese meaning (1 - 5 words)",
    "pos": "noun | verb | adjective | adverb | phrasal_verb | idiom | phrase | other",
    "level": "A2 / B1 / B2 / C1 / TOEIC / IELTS",
    "wordFamily": "related (adj) • relation (n) • relate (v)",
    "synonym": "2-3 IELTS paraphrases / synonyms",
    "example": "1 short natural English example sentence (6 - 14 words)",
    "exampleMeaning": "Natural Vietnamese translation of the example sentence",
    "nuance": "1-2 concise Vietnamese sentences on collocations, register, or exam usage (REQUIRED)"
  }
]

Rules:
1. word: Keep the original English word/phrase.
2. ipa: Mandatory IPA in slashes (e.g. "/səˈsteɪnəbl/").
3. meaning: Crisp, accurate Vietnamese meaning.
4. wordFamily & synonym: Helpful word forms & paraphrases for TOEIC Part 5 / IELTS.
5. example: 1 natural sentence without blanks or underscores.
6. nuance (REQUIRED): Concise Vietnamese notes on collocations, tone, or exam traps.`;

const SAMPLE_PROMPT_JA_EN = `You are a Japanese-English lexicographer and flashcard formatter for QuizKi.

Task: Convert the provided vocabulary list, notes, or document into clean, memorable Japanese-English flashcards.
Output ONLY a valid JSON Array, NO explanations, NO markdown, NO code block.

Format output:
[
  {
    "word": "Japanese word (Kanji/Katakana/Hiragana)",
    "reading": "Hiragana reading only (keep Katakana as-is, NO Kanji)",
    "sinoVietnamese": "",
    "meaning": "Concise English meaning (1 - 6 words, capitalized)",
    "pos": "STRICTLY ONE CODE FROM: noun | verb | suru_verb | adj-i | adj-na | noun/adj-na | adverb | conjunction | particle | phrase | other",
    "level": "N5 / N4 / N3 / N2 / N1",
    "example": "1 short natural Japanese example sentence (5 - 10 words, NO furigana brackets)",
    "exampleMeaning": "Natural English translation of the example sentence",
    "nuance": "1-2 concise, specific English sentences explaining real-life usage context (register/collocations/distinctions). For Katakana loanwords, MUST start with origin/etymology (source language + original word or Wasei-eigo) (REQUIRED)"
  }
]

Input can be in ANY form (word list, English meanings to reverse-lookup, partial JSON, raw notes, or copied table).

MANDATORY RULES (ALL EXPLANATIONS & TRANSLATIONS MUST BE IN ENGLISH):
1. word: Keep original Kanji/Kana. If input is only Hiragana + meaning, restore the standard Kanji. Preserve full phrases intact. NO furigana parentheses.
2. reading: Pure Hiragana (or Katakana for loanwords). NEVER include Kanji.
3. sinoVietnamese: Always leave as empty string "" in Japanese-English mode.
4. meaning: STRICTLY CONCISE English (1 - 6 words, capitalized, e.g. "Experience", "To commute", "Water supply; Tap water"). Pick only 1-2 most common everyday meanings separated by "; ".
5. example & exampleMeaning: 1 short, natural everyday Japanese collocation/sentence (5-10 words) matching the word's JLPT level. Keep the word intact (naturally conjugated), NO underscores/blanks, NO furigana brackets. Translate naturally into English in "exampleMeaning".
6. nuance (REQUIRED FOR EVERY WORD): Write 1-2 crisp, specific English sentences explaining real-life usage context (formal/casual/written/spoken/workplace), key particles/collocations, or quick distinction from near-synonyms. SPECIAL RULE FOR KATAKANA LOANWORDS: MUST start with the word's origin/etymology (source language + original word, noting any Wasei-eigo clipping or meaning shift, e.g. 'From German "Arbeit" (work). Used for part-time jobs, often shortened to バイト.' or 'From English "mansion", but in Japanese means a concrete apartment/condo.'). NEVER leave blank.
7. pos (STRICT CANONICAL KEY): Choose EXACTLY ONE lowercase key: "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "phrase", "other". NEVER write variants like "Na-adjective" or "Godan verb".
8. Preserve original input order and keep any fields already supplied by the user.`;

const SAMPLE_PROMPT_EN_MONO = `You are an English learner's dictionary assistant (Oxford/Cambridge style) for QuizKi.
Output ONLY a valid JSON Array, NO markdown, NO code block. ALL meanings, paraphrases & notes MUST BE IN SIMPLE ENGLISH.

Format output:
[
  {
    "word": "English word/phrase",
    "ipa": "/IPA pronunciation/",
    "meaning": "Simple, crisp English learner definition (under 12 words)",
    "pos": "noun | verb | adjective | adverb | phrasal_verb | idiom | phrase | other",
    "level": "A2 / B1 / B2 / C1 / TOEIC / IELTS",
    "wordFamily": "related (adj) • relation (n) • relate (v)",
    "synonym": "2-3 natural English synonyms / IELTS paraphrases",
    "example": "1 short natural English example sentence (6 - 14 words)",
    "exampleMeaning": "Simple plain-English paraphrase of the example sentence",
    "nuance": "1-2 concise English sentences on collocations, register, or usage vs near-synonyms (REQUIRED)"
  }
]`;

const SAMPLE_PROMPT_EN_JA = `You are an English-Japanese TOEIC & IELTS flashcard assistant (英和辞典) for QuizKi.
Output ONLY a valid JSON Array, NO markdown, NO code block. ALL meanings, example translations & nuances MUST BE IN JAPANESE (日本語).

Format output:
[
  {
    "word": "English word/phrase",
    "ipa": "/IPA pronunciation/",
    "meaning": "簡潔な日本語訳（1〜3語）",
    "pos": "noun | verb | adjective | adverb | phrasal_verb | idiom | phrase | other",
    "level": "A2 / B1 / B2 / C1 / TOEIC / IELTS",
    "wordFamily": "related (adj) • relation (n) • relate (v)",
    "synonym": "2-3 English synonyms / IELTS paraphrases",
    "example": "1 short natural English example sentence (6 - 14 words)",
    "exampleMeaning": "自然な日本語訳",
    "nuance": "コロケーションやTOEIC/IELTSでの使い方を日本語で1〜2文（必須）"
  }
]`;

const SAMPLE_PROMPT_JA_JA = `あなたは日本語学習者向けの国語辞典（日日辞典）フラッシュカード作成ツールです。
JSON配列のみ出力してください（マークダウン・コードブロック禁止）。すべての意味・言い換え・解説を「やさしい日本語」で記述してください。

Format output:
[
  {
    "word": "日本語の単語（漢字・かな）",
    "reading": "ひらがな読み（カタカナ語はそのまま、漢字禁止）",
    "sinoVietnamese": "",
    "meaning": "やさしい日本語での簡潔な定義（10〜25文字）",
    "pos": "noun | verb | suru_verb | adj-i | adj-na | noun/adj-na | adverb | conjunction | particle | phrase | other",
    "level": "N5 / N4 / N3 / N2 / N1",
    "example": "日常でよく使う自然な日本語例文（5〜10語、ふりがな括弧禁止）",
    "exampleMeaning": "例文のやさしい日本語での言い換え",
    "nuance": "使う場面（日常・ビジネス・話し言葉・書き言葉）や類義語との違いをやさしい日本語で簡潔かつ具体的に1〜2文。カタカナ語は必ず冒頭に語源（元の英語・他言語の原語、和製英語・略語ならその旨）を明記（必須）"
  }
]

カタカナ語（外来語）の特別ルール:
- 単語がカタカナ語の場合、"nuance" の冒頭に必ず語源（例: 「語源: ドイツ語『Arbeit（労働）』」「語源: 英語『mansion（大邸宅）』だが日本語では鉄筋集合住宅」「和製英語『personal computer』の略」）を記載し、続けて実際の使用場面を簡潔に1〜2文で説明する。`;

const normalizeFrontText = (str) => {
    if (!str) return '';
    return String(str).split('（')[0].split('(')[0].trim().toLowerCase();
};

const parseVocabJsonInput = (jsonInput, existingCards, isEnglishMode, explanationLanguage = 'vi') => {
    let cleaned = String(jsonInput || '').trim();
    if (!cleaned) return { empty: true, formattedCards: [], duplicateCount: 0, error: null };

    if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleaned);
    let items = [];
    if (Array.isArray(parsed)) {
        items = parsed;
    } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.cards)) items = parsed.cards;
        else if (Array.isArray(parsed.vocabularies)) items = parsed.vocabularies;
        else if (Array.isArray(parsed.words)) items = parsed.words;
        else if (Array.isArray(parsed.data)) items = parsed.data;
        else items = [parsed];
    }

    if (items.length === 0) {
        return { empty: false, formattedCards: [], duplicateCount: 0, error: 'NO_VALID_ITEMS' };
    }

    const existingFrontSet = new Set(
        (existingCards || [])
            .map(c => normalizeFrontText(c.front || c.word || c.character || ''))
            .filter(Boolean)
    );

    const formattedCards = [];
    const seenInBatch = new Set();
    let duplicateCount = 0;

    items.forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;
        const rawFront = String(item.front || item.word || item.kanji || item.vocabulary || item.term || '').trim();
        if (!rawFront) return;

        const norm = normalizeFrontText(rawFront);
        if (existingFrontSet.has(norm) || seenInBatch.has(norm)) {
            duplicateCount++;
            return; // Skip duplicate vocabulary!
        }
        seenInBatch.add(norm);

        const reading = String(item.reading || item.furigana || item.kana || item.pronunciation || item.ipa || item.romaji || '').trim();
        const ipa = String(item.ipa || (isEnglishMode ? reading : '') || '').trim();
        const wordFamily = String(item.wordFamily || item.word_family || '').trim();
        const back = String(item.back || item.meaning || item.meaning_en || item.definition || item.definition_en || item.english || item.vietnamese || item.definition_vi || '').trim();
        const sinoVietnamese = String(item.sinoVietnamese || item.hanviet || item.hanViet || item.sino_vietnamese || '').trim();
        const rawPos = String(item.pos || item.partOfSpeech || item.type || '').trim();
        const pos = isEnglishMode ? rawPos.toLowerCase() : (normalizePosKey(rawPos) || 'other');
        const level = String(item.level || item.jlpt || item.jlptLevel || item.cefr || '').trim();

        let rawExample = '';
        let rawExampleMeaning = '';

        if (Array.isArray(item.examples) && item.examples.length > 0) {
            const exList = [];
            const exMeanList = [];
            item.examples.forEach((ex, exIdx) => {
                if (typeof ex === 'string') {
                    exList.push(ex.match(/^\d+\./) ? ex : `${exIdx + 1}. ${ex}`);
                } else if (ex && typeof ex === 'object') {
                    const sentence = ex.sentence || ex.ja || ex.japanese || ex.example || ex.text || (isEnglishMode ? (ex.en || ex.english || '') : '');
                    const meaning = ex.meaning || ex.vi || ex.vietnamese || ex.exampleMeaning || ex.translation || (!isEnglishMode ? (ex.en || ex.english || '') : '');
                    if (sentence) exList.push(sentence.match(/^\d+\./) ? sentence : `${exIdx + 1}. ${sentence}`);
                    if (meaning) exMeanList.push(meaning.match(/^\d+\./) ? meaning : `${exIdx + 1}. ${meaning}`);
                }
            });
            rawExample = exList.join('\n');
            rawExampleMeaning = exMeanList.join('\n');
        } else {
            rawExample = Array.isArray(item.example)
                ? item.example.map((ex, exIdx) => (String(ex).match(/^\d+\./) ? String(ex) : `${exIdx + 1}. ${ex}`)).join('\n')
                : String(item.example || item.exampleSentence || item.sentence || '').trim();
            rawExampleMeaning = Array.isArray(item.exampleMeaning)
                ? item.exampleMeaning.map((exM, exMIdx) => (String(exM).match(/^\d+\./) ? String(exM) : `${exMIdx + 1}. ${exM}`)).join('\n')
                : String(item.exampleMeaning || item.exampleTranslation || item.example_meaning || item.sentence_meaning || '').trim();
        }

        const example = isEnglishMode ? rawExample.trim() : cleanJapaneseExampleSentence(rawExample);
        const exampleMeaning = rawExampleMeaning.trim();
        const synonym = String(item.synonym || item.synonyms || item.antonym || item.antonyms || '').trim();
        const synonymSinoVietnamese = String(item.synonymSinoVietnamese || item.synonymHanViet || item.synonym_sino_vietnamese || '').trim();
        const rawNuance = String(
            item.nuance
            || item.nuances
            || item.note
            || item.notes
            || item.usageNote
            || item.usage_note
            || item.usage
            || item.ghiChu
            || item.sacThai
            || ''
        ).trim();
        const rawOrigin = String(
            item.origin
            || item.etymology
            || item.sourceWord
            || item.nguonGoc
            || ''
        ).trim();
        const originLabel = explanationLanguage === 'en' ? 'Origin' : explanationLanguage === 'ja' ? '語源' : 'Gốc từ';
        const nuance = (rawOrigin && !rawNuance.toLowerCase().includes(rawOrigin.toLowerCase()))
            ? (rawNuance ? `${originLabel}: ${rawOrigin}. ${rawNuance}` : `${originLabel}: ${rawOrigin}`)
            : rawNuance;

        formattedCards.push({
            id: Date.now() + Math.random().toString(36).substr(2, 9) + idx,
            isNew: true,
            front: rawFront,
            reading: reading,
            ipa: ipa,
            wordFamily: wordFamily,
            back: back,
            sinoVietnamese: sinoVietnamese,
            pos: pos,
            level: level,
            example: example,
            exampleMeaning: exampleMeaning,
            synonym: synonym,
            synonymSinoVietnamese: synonymSinoVietnamese,
            nuance: nuance,
            accent: String(item.accent || '0'),
            targetLanguage: isEnglishMode ? 'en' : 'ja',
            imageBase64: null,
            audioBase64: null
        });
    });

    return { empty: false, formattedCards, duplicateCount, error: null };
};

const JsonImportModal = ({ isOpen, onClose, onImport, existingCards = [] }) => {
    const { t } = useLanguage();
    const { explanationLanguage, isEnglishExplanation, isJapaneseExplanation, setExplanationLanguage } = useExplanationLanguage();
    const { remaining: aiCreditsRemaining, isUnlimited } = useAiCredits();
    let isEnglishMode = false;
    try {
        const targetLang = useTargetLanguage();
        isEnglishMode = targetLang?.isEnglishMode || (localStorage.getItem('quizki_target_language') === 'en');
    } catch (_) {
        isEnglishMode = localStorage.getItem('quizki_target_language') === 'en';
    }

    const currentPrompt = isEnglishMode
        ? (isEnglishExplanation ? SAMPLE_PROMPT_EN_MONO : isJapaneseExplanation ? SAMPLE_PROMPT_EN_JA : SAMPLE_PROMPT_EN)
        : (isEnglishExplanation ? SAMPLE_PROMPT_JA_EN : isJapaneseExplanation ? SAMPLE_PROMPT_JA_JA : SAMPLE_PROMPT_JA);

    const [jsonInput, setJsonInput] = useState('');
    const [copiedPrompt, setCopiedPrompt] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isImporting, setIsImporting] = useState(false);

    const unitCost = getFeatureCreditCost('json_import_vocab');
    const cardsPerUnit = AI_FEATURE_CREDITS.json_import_vocab?.cardsPerUnit || 5;
    const inAppAiUnitCost = getFeatureCreditCost('vocab_gen');

    const previewStats = useMemo(() => {
        if (!jsonInput.trim()) {
            return { valid: false, newCount: 0, duplicateCount: 0, creditCost: 0, inAppCost: 0 };
        }
        try {
            const parsed = parseVocabJsonInput(jsonInput, existingCards, isEnglishMode, explanationLanguage);
            const newCount = parsed.formattedCards.length;
            const creditCost = calculateBatchImportCreditCost(newCount, 'json_import_vocab', unitCost);
            const inAppCost = newCount * inAppAiUnitCost;
            return {
                valid: true,
                newCount,
                duplicateCount: parsed.duplicateCount,
                creditCost,
                inAppCost
            };
        } catch {
            return { valid: false, newCount: 0, duplicateCount: 0, creditCost: 0, inAppCost: 0 };
        }
    }, [jsonInput, existingCards, isEnglishMode, explanationLanguage, unitCost, inAppAiUnitCost]);

    const isInsufficient = !isUnlimited && previewStats.creditCost > 0 && aiCreditsRemaining < previewStats.creditCost;

    if (!isOpen) return null;

    const handleCopyPrompt = () => {
        navigator.clipboard.writeText(currentPrompt);
        setCopiedPrompt(true);
        showToast('Đã sao chép Prompt AI vào khay nhớ tạm! 🎉', 'success');
        setTimeout(() => setCopiedPrompt(false), 2000);
    };

    const handleImportSubmit = async () => {
        if (isImporting) return;
        setErrorMsg('');
        if (!jsonInput.trim()) {
            setErrorMsg(t('jsonImport.emptyInputError', 'Vui lòng nhập hoặc dán nội dung JSON vào ô bên dưới!'));
            return;
        }

        try {
            const { formattedCards, duplicateCount, error } = parseVocabJsonInput(
                jsonInput,
                existingCards,
                isEnglishMode,
                explanationLanguage
            );

            if (error === 'NO_VALID_ITEMS') {
                setErrorMsg(t('jsonImport.noValidCardsError', 'Không tìm thấy danh sách từ vựng hợp lệ trong chuỗi JSON!'));
                return;
            }

            if (formattedCards.length === 0) {
                setErrorMsg(duplicateCount > 0 
                    ? `Toàn bộ ${duplicateCount} từ trong file JSON đều đã tồn tại trong sổ tay!`
                    : 'Không tìm thấy dữ liệu từ vựng hợp lệ.');
                return;
            }

            const totalCreditCost = calculateBatchImportCreditCost(formattedCards.length, 'json_import_vocab');
            assertCanAffordAi('json_import_vocab', { customCost: totalCreditCost });

            setIsImporting(true);
            try {
                if (totalCreditCost > 0) {
                    await consumeAiCredits('json_import_vocab', { customCost: totalCreditCost });
                }
                onImport(formattedCards);
                onClose();

                const costNote = (!isUnlimited && totalCreditCost > 0) ? ` (-${totalCreditCost}⚡ Credit)` : '';
                if (duplicateCount > 0) {
                    showToast(`Đã nhập ${formattedCards.length} từ${costNote}! (Bỏ qua ${duplicateCount} từ trùng)`, 'warning');
                } else {
                    showToast(`Đã nhập thành công ${formattedCards.length} từ vựng${costNote}! 🎉`, 'success');
                }
            } finally {
                setIsImporting(false);
            }
        } catch (err) {
            if (err?.code === 'INSUFFICIENT_AI_CREDITS') {
                setErrorMsg(err.message);
                return;
            }
            setErrorMsg(`Cú pháp JSON không hợp lệ: ${err.message}`);
        }
    };

    return createPortal(
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={onClose}
        >
            <div 
                className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col border-2 border-slate-200 dark:border-slate-800 overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Duolingo-Styled Header */}
                <div className="p-4 sm:p-5 border-b-2 border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-850">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-2 border-emerald-400/40 flex items-center justify-center font-black shrink-0 shadow-xs">
                            <FileJson className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-black text-slate-900 dark:text-white text-base sm:text-lg tracking-tight truncate">
                                Nhập từ vựng bằng JSON thủ công
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
                                Sao chép Prompt đầy đủ trường dữ liệu bên dưới để nhờ AI soạn danh sách từ vựng
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <AiCreditPill
                            featureId="json_import_vocab"
                            cost={previewStats.creditCost > 0 ? previewStats.creditCost : unitCost}
                            compact
                        />
                        <button 
                            type="button"
                            onClick={onClose} 
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                    {/* Audio AI Credit Info Banner */}
                    {unitCost > 0 && (
                        <div className={`p-3 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                            isInsufficient
                                ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200'
                        }`}>
                            <div className="flex items-center gap-2 min-w-0">
                                <Zap className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                                <span className="font-bold leading-snug">
                                    Phí tạo Audio AI: <strong>{unitCost} Credit / {cardsPerUnit} từ</strong> (rẻ hơn ~80% so với tạo AI trong App — chỉ tính cho từ mới không trùng).
                                </span>
                            </div>
                            {previewStats.valid && previewStats.newCount > 0 && (
                                <span className={`px-2.5 py-1 rounded-xl font-black text-[11px] shrink-0 border ${
                                    isInsufficient
                                        ? 'bg-rose-100 dark:bg-rose-900/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
                                        : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                }`}>
                                    {previewStats.newCount} từ mới{previewStats.duplicateCount > 0 ? ` (-${previewStats.duplicateCount} trùng)` : ''} → {isUnlimited ? 'Miễn phí (Admin)' : `${previewStats.creditCost}⚡`}
                                    {!isUnlimited && previewStats.inAppCost > previewStats.creditCost && (
                                        <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                                            (tiết kiệm {previewStats.inAppCost - previewStats.creditCost}⚡)
                                        </span>
                                    )}
                                </span>
                            )}
                        </div>
                    )}
                    {/* Prompt Box */}
                    <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border-2 border-sky-200 dark:border-sky-800/60 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2.5 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                                <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                <span className="font-black text-xs sm:text-sm text-sky-900 dark:text-sky-200">
                                    Prompt AI ({getStudyPairBadge(isEnglishMode ? 'en' : 'ja', explanationLanguage)})
                                </span>
                                <div className="inline-flex rounded-lg bg-white/90 dark:bg-slate-900/80 p-0.5 border border-sky-200 dark:border-sky-800">
                                    {getExplanationOptions(isEnglishMode).map(opt => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setExplanationLanguage(opt.id)}
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                                                explanationLanguage === opt.id
                                                    ? `${opt.badgeCls} shadow-xs`
                                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                            }`}
                                        >
                                            {opt.code}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleCopyPrompt}
                                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-xs border-b-2 ${
                                    copiedPrompt
                                        ? 'bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-700'
                                        : 'bg-sky-500 hover:bg-sky-400 text-white border-sky-700'
                                }`}
                            >
                                {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedPrompt ? 'Đã sao chép!' : 'Sao chép Prompt'}</span>
                            </button>
                        </div>

                        {/* Prompt Preview Codebox */}
                        <div className="relative">
                            <textarea
                                readOnly
                                rows={6}
                                value={currentPrompt}
                                className="w-full p-3 rounded-xl bg-white dark:bg-slate-950 border border-sky-200/80 dark:border-sky-900/50 text-slate-700 dark:text-slate-300 font-mono text-[11px] sm:text-xs leading-relaxed resize-none focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* JSON Input Area */}
                    <div className="space-y-2">
                        <label className="font-black text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
                            <span>Dán chuỗi mảng JSON từ vựng do AI tạo vào đây:</span>
                            {jsonInput.trim().length > 0 && (
                                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold lowercase">
                                    {jsonInput.length} ký tự
                                </span>
                            )}
                        </label>
                        <textarea
                            rows={8}
                            value={jsonInput}
                            onChange={(e) => setJsonInput(e.target.value)}
                            placeholder={`Dán chuỗi JSON từ AI vào đây, ví dụ:\n[\n  {\n    "word": "勉強",\n    "reading": "べんきょう",\n    "sinoVietnamese": "MIỄN CƯỜNG",\n    "meaning": "Học tập",\n    "example": "毎日日本語を勉強します。",\n    "exampleMeaning": "Mỗi ngày tôi đều học tiếng Nhật."\n  }\n]`}
                            className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-slate-200 dark:border-slate-750 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10 transition-all text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200 outline-none leading-relaxed"
                        />
                    </div>

                    {/* Error Notice */}
                    {errorMsg && (
                        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 flex items-center gap-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 animate-in fade-in">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}
                </div>

                {/* Duolingo-Styled Footer */}
                <div className="p-4 sm:p-5 border-t-2 border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 active:translate-y-0.5 active:border-b-2 transition cursor-pointer"
                    >
                        Hủy
                    </button>

                    <button
                        type="button"
                        onClick={handleImportSubmit}
                        disabled={isImporting || !jsonInput.trim()}
                        className="px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider text-white bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 transition shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                        {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowDownToLine className="w-4 h-4" />}
                        <span>{isImporting ? 'Đang nhập...' : 'Nhập từ vựng vào bài'}</span>
                        {!isImporting && previewStats.creditCost > 0 && (
                            <AiCostTag cost={previewStats.creditCost} darkBg />
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default JsonImportModal;
