/**
 * Japanese AI Prompt Generators (Standardized with QuizKi High-Efficiency Prompting)
 * Supports 3 explanation languages: Vietnamese ('vi'), English ('en'), and Monolingual Japanese ('ja' / 国語辞典).
 */
import { isEnglishExplanation, isJapaneseExplanation } from '../../utils/explanationLanguage.js';

export const generateVocabPrompt = (
    frontText,
    contextPos = '',
    contextLevel = '',
    contextMeaning = '',
    explanationLang = null
) => {
    const isGrammar = contextPos === 'grammar';
    const hasMeaning = contextMeaning && contextMeaning.trim() !== '';
    const isKatakanaEntry = !isGrammar && /[\u30A0-\u30FF]/.test(frontText || '');

    if (isJapaneseExplanation(explanationLang)) {
        const grammarNote = isGrammar
            ? `\n文法項目の特別ルール:\n- "meaning": やさしい日本語で超簡潔な言い換え・意味（15文字以内）。\n- "nuance": 接続公式（例: V-て + から）と使い分け・ニュアンスをやさしい日本語で1〜2文。`
            : isKatakanaEntry
                ? `\nカタカナ語（外来語）の特別ルール:\n- "nuance": 必ず冒頭に語源（元の英語・ドイツ語・フランス語などの原語と元の意味、和製英語・略語の場合はその旨）を明記し、続けて実際に使う場面・ニュアンス・よく使う表現をやさしい日本語で簡潔に1〜2文で説明する（例: 「語源: ドイツ語「Arbeit（労働）」。学生などのパートタイムの仕事を指し、日常では「バイト」と略す。」）。`
                : '';
        return `あなたは日本語学習者向けのやさしい国語辞典（日日辞典）です。対象語: "${frontText}"${contextPos ? ` (品詞: ${contextPos})` : ''}${contextLevel ? ` [レベル: ${contextLevel}]` : ''}${hasMeaning ? ` [指定意味: ${contextMeaning}]` : ''}
すべての意味・言い換え・解説を「やさしい日本語」のみで出力してください（ベトナム語・英語は禁止）。
JSON ONLY（マークダウン・コードブロック禁止）:
{"front":"${frontText}","reading":"すいどう","meaning":"飲み水などを家まで運ぶ管や仕組み","pos":"noun","level":"N3","sinoVietnamese":"","synonym":"配管","synonymReading":"はいかん","synonymSinoVietnamese":"","example":"水道の水が止まった。","exampleMeaning":"家に来る飲み水が出なくなった。","nuance":"生活で使う水を通す設備やシステムを指す日常語。","accent":"0"}
${grammarNote}
必須ルール（日→日 モノリンガル）:
1. front: 元の漢字・仮名をそのまま保持。ふりがな括弧は入れない。
2. reading: ひらがなのみ（カタカナ語はカタカナ）。漢字を含めない。
3. sinoVietnamese & synonymSinoVietnamese: 空文字 "" にする。
4. meaning: 学習者に分かりやすい「やさしい日本語」の簡潔な定義（10〜25文字程度）。
5. example: 日常でよく使う自然な例文を1つ（5〜10語、下線やふりがな括弧禁止）。
6. exampleMeaning: 上記例文をさらにやさしい日本語で言い換えた説明文。
7. nuance: 使う場面（日常・ビジネス・話し言葉・書き言葉）やよく使う組み合わせ・類義語との違いをやさしい日本語で簡潔かつ具体的に1〜2文で書く。カタカナ語・外来語の場合は必ず冒頭に語源（元の英語・他言語の原語、和製英語・略語ならその旨）を記載する。
8. pos: 次から1つのみ選択: "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "grammar", "phrase", "other".
9. level: N5 / N4 / N3 / N2 / N1（不明なら ""）。accent: ピッチアクセント数字文字列。
有効なJSONのみ返してください。`;
    }

    if (isEnglishExplanation(explanationLang)) {
        let grammarInstruction = '';
        let exampleRule = '';
        let exampleMeaningRule = '6. exampleMeaning: Concise, natural English translation matching the example sentence.';

        if (isGrammar) {
            grammarInstruction = `SPECIAL INSTRUCTIONS (THIS IS A JAPANESE GRAMMAR PATTERN):
- "meaning": Provide a super concise English gloss/translation (2-8 words, capitalized first letter, e.g., "More and more...", "Once... then must..."). Put detailed explanations in "nuance", NOT in "meaning".
- "nuance": Explain the exact CONNECTION FORMULA (e.g., V-て + から, N + に限って, A-い / A-な + くらい), core nuance, register (spoken/written), and usage restrictions in clear English (1-3 concise sentences).
- "sinoVietnamese": Leave empty "".`;

            if (hasMeaning) {
                exampleRule = `5. example: Write 1 natural, quintessential Japanese example sentence demonstrating "${frontText}" specifically with the meaning "${contextMeaning}". Keep "${frontText}" intact in the sentence (NEVER use underscores ＿＿＿＿ or mask the pattern). Do NOT add furigana brackets.`;
                exampleMeaningRule = `6. exampleMeaning: Natural English translation of the example sentence matching the context.`;
            } else {
                exampleRule = `5. example: For EACH meaning listed in "meaning", write 1 natural Japanese example sentence demonstrating common everyday usage (numbered 1, 2, 3... on separate lines if multiple). Keep "${frontText}" intact (NEVER use underscores ＿＿＿＿ or mask the pattern). Do NOT add furigana or brackets.`;
                exampleMeaningRule = `6. exampleMeaning: Natural English translation for each example above, numbered 1, 2, 3... matching "example".`;
            }
        } else {
            if (isKatakanaEntry) {
                grammarInstruction = `SPECIAL INSTRUCTIONS (THIS IS A KATAKANA / LOANWORD ENTRY):
- "nuance": MUST start by stating the exact word origin/etymology (source language + original word, e.g., English "mansion", German "Arbeit" = work, French "enquête" = survey, or Wasei-eigo/Japanese clipping like "personal computer" -> パソコン, noting any meaning shift from English). Then concisely explain its real-life usage context, register, or key collocations in 1-2 crisp sentences.`;
            }
            exampleRule = contextLevel === 'N5'
                ? `5. example: ONE short, simple natural Japanese sentence (5-10 Japanese words) showing the most common everyday collocation of "${frontText}". Keep "${frontText}" intact (NEVER use underscores ＿＿＿＿ or mask the word), using Hiragana and basic N5 Kanji. Do NOT add furigana brackets.`
                : `5. example: ONE short, natural everyday Japanese example sentence (5-10 Japanese words) showing the most common real-life collocation of "${frontText}" (e.g. 水を飲む, 約束を守る, 時間に間に合う). Keep "${frontText}" intact (or naturally conjugated, NEVER use underscores ＿＿＿＿ or mask the word). Avoid overly long academic sentences. Do NOT add furigana brackets.`;
        }

        return `Smart Japanese-English Dictionary. Entry: "${frontText}"${contextPos ? ` (POS: ${contextPos})` : ''}${contextLevel ? ` [Level: ${contextLevel}]` : ''}${hasMeaning ? ` [Requested Meaning: ${contextMeaning}]` : ''}
JSON ONLY, no markdown, no code block:
{"front":"${frontText}","reading":"すいどう","meaning":"Water supply; Tap water","pos":"noun","level":"N3","sinoVietnamese":"","synonym":"配管","synonymReading":"はいかん","synonymSinoVietnamese":"","example":"水道の水が止まった。","exampleMeaning":"The tap water has stopped running.","nuance":"Refers to municipal/household running water supply (often used in 水道代 'water bill' or 水道水 'tap water').","accent":"0"}

${grammarInstruction}

MANDATORY RULES (ALL EXPLANATIONS & TRANSLATIONS MUST BE IN ENGLISH):
1. front: Keep the original Kanji/Katakana/Hiragana. If input is only reading + meaning, find the exact standard Kanji word. If input is a phrase or full sentence, preserve it intact. NEVER include furigana parentheses.
2. reading: Full reading in Hiragana only (keep Katakana as-is). NEVER contain Kanji.
3. sinoVietnamese & synonymSinoVietnamese: Leave as empty strings "" in Japanese-English mode.
4. meaning: Concise English definition, capitalized first letter (e.g., "Teacher", "School", "To experience"). STRICTLY CONCISE (1-6 English words), pick ONLY the 1-2 most common everyday meanings (separated by "; " if 2). NEVER copy long dictionary essays.${hasMeaning ? ` Stay closely aligned with: "${contextMeaning}".` : ''}
${exampleRule}
${exampleMeaningRule}
7. nuance: REQUIRED (1-2 crisp, specific English sentences). Clearly explain real-life usage context (formal/casual/spoken/written/workplace), common particles/collocations, or quick distinction from near-synonyms — avoid vague filler. If the word is a Katakana loanword (gairaigo/wasei-eigo), MUST start with its origin (e.g., 'From German "Arbeit" (work). Used for part-time jobs, often shortened to バイト.' or 'From English "mansion", but in Japanese means a concrete apartment/condo.').
8. synonym: Pure Japanese word/Kanji without furigana brackets (or "" if none).
9. pos (STRICT CANONICAL CODE): MUST choose EXACTLY ONE lowercase key from: "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "grammar", "phrase", "other".
10. level: N5 / N4 / N3 / N2 / N1 (or "" if unclear).
11. accent: Pitch accent number as string (e.g., "0", "1", "2").

Output valid JSON only.`;
    }

    let grammarInstruction = '';
    let exampleRule = '';
    let exampleMeaningRule = '';

    if (isGrammar) {
        grammarInstruction = `CHÚ Ý ĐẶC BIỆT (ĐÂY LÀ ĐIỂM NGỮ PHÁP TIẾNG NHẬT):
- "meaning": Giải thích nghĩa tiếng Việt ngắn gọn, súc tích (1 - 8 từ) của cấu trúc ngữ pháp này, viết hoa chữ cái đầu tiên.
- "nuance": Giải thích CẤU TRÚC KẾT HỢP chi tiết (Ví dụ: V-て + から, N + に限って, A-い / A-な + くらい), sắc thái ý nghĩa đặc trưng, bối cảnh sử dụng, lưu ý quan trọng.
- Trường "sinoVietnamese": Bỏ trống "".`;

        if (hasMeaning) {
            exampleRule = `4. example: Viết 1 câu ví dụ mẫu tự nhiên tiêu biểu nhất thể hiện rõ cách dùng thông dụng của điểm ngữ pháp "${frontText}" với nghĩa "${contextMeaning}". Giữ nguyên vẹn cấu trúc ngữ pháp "${frontText}" trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿ hay che từ). KHÔNG thêm phiên âm furigana vào câu.`;
            exampleMeaningRule = `5. exampleMeaning: Dịch câu ví dụ sang tiếng Việt tự nhiên, chuẩn ngữ cảnh.`;
        } else {
            exampleRule = `4. example: Đối với MỖI nghĩa của ngữ pháp được liệt kê ở trường "meaning", hãy viết 1 câu ví dụ tương ứng tiêu biểu nhất thể hiện cách dùng thông dụng của nghĩa đó (đánh số 1, 2, 3... tương ứng trên từng dòng). Giữ nguyên cấu trúc ngữ pháp "${frontText}" trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿ hay che từ). Các câu ví dụ phải có cấu trúc kết hợp chuẩn xác tuyệt đối, tự nhiên, chuẩn Nhật Bản. KHÔNG thêm phiên âm hay ngoặc furigana vào câu.`;
            exampleMeaningRule = `5. exampleMeaning: Dịch nghĩa tiếng Việt tương ứng cho từng câu ví dụ ở trên, phân dòng và đánh số 1, 2, 3... khớp hoàn toàn với các câu ví dụ ở trường "example".`;
        }
    } else {
        if (isKatakanaEntry) {
            grammarInstruction = `CHÚ Ý ĐẶC BIỆT (ĐÂY LÀ TỪ VỰNG KATAKANA / TỪ VAY MƯỢN NGOẠI LAI):
- "nuance" (BẮT BUỘC): Mở đầu bằng NGUỒN GỐC TỪ GỐC (ngôn ngữ gốc + từ gốc + nghĩa gốc nếu khác nghĩa tiếng Nhật, hoặc ghi rõ nếu là Wasei-eigo / từ rút gọn kiểu Nhật), sau đó giải thích NGẮN GỌN, CHI TIẾT ngữ cảnh sử dụng thực tế (1 - 2 câu súc tích).
  Ví dụ chuẩn:
  • アルバイト -> "Gốc tiếng Đức 'Arbeit' (lao động). Dùng cho việc làm thêm bán thời gian (hay gọi tắt là バイト), phổ biến với học sinh, sinh viên."
  • マンション -> "Gốc tiếng Anh 'mansion' (biệt thự), nhưng trong tiếng Nhật chỉ chung cư hiện đại bằng bê tông (khác アパート là nhà trọ nhỏ/gỗ)."
  • パソコン -> "Từ rút gọn kiểu Nhật (Wasei-eigo) từ 'personal computer'. Dùng hằng ngày và ở công sở để chỉ máy tính cá nhân."`;
        }
        exampleRule = `4. example: MỘT câu ví dụ tiếng Nhật ngắn, tự nhiên, đúng ngữ pháp (5 đến 10 từ tiếng Nhật), thể hiện cách dùng quen thuộc nhất trong đời sống thường nhật của từ "${frontText}" (Ví dụ các cụm collocation tự nhiên: 水を飲む, 約束を守る, 時間に間に合う, バスに乗る, 意見を述べる...). Giữ nguyên vẹn từ vựng "${frontText}" trong câu (hoặc dạng chia thì tự nhiên, TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ). TUYỆT ĐỐI KHÔNG viết câu phức ghép dài dòng, lan man, nhiều mệnh đề hay từ ngữ hàn lâm khó hiểu. KHÔNG thêm phiên âm hay ngoặc furigana vào câu.`;
        if (contextLevel === 'N5') {
            exampleRule = `4. example: MỘT câu ví dụ tiếng Nhật ngắn đơn giản (5-10 từ tiếng Nhật) thể hiện cách dùng thông dụng nhất của từ "${frontText}". Giữ nguyên vẹn từ vựng trong câu (TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿, KHÔNG che từ), viết bằng HIRAGANA và Kanji cơ bản. TUYỆT ĐỐI KHÔNG viết câu dài lan man. KHÔNG thêm ngoặc phiên âm furigana.`;
        }
    }

    return `Từ điển Nhật-Việt thông minh. Từ: "${frontText}"${contextPos ? ` (Từ loại: ${contextPos})` : ''}${contextLevel ? ` [Cấp độ: ${contextLevel}]` : ''}${hasMeaning ? ` [Nghĩa yêu cầu: ${contextMeaning}]` : ''}
JSON only, không markdown, không code block:
{"front":"${frontText}","reading":"すいどう","meaning":"Đường ống nước","pos":"noun","level":"N3","sinoVietnamese":"THUỶ ĐẠO","synonym":"配管","synonymReading":"はいかん","synonymSinoVietnamese":"PHỐI QUẢN","example":"水道の水が止まった。","exampleMeaning":"Nước đường ống đã ngừng chảy.","nuance":"Chỉ hệ thống cấp nước máy sinh hoạt; thường gặp trong các cụm như 水道代 (tiền nước), 水道水 (nước máy).","accent":"0"}

${grammarInstruction}

QUY TẮC BẮT BUỘC:
1. front: Giữ nguyên Kanji/Katakana/Hiragana gốc. Nếu input chỉ có cách đọc (hiragana) và nghĩa, hãy tìm đúng từ Kanji tương ứng dựa vào cách đọc + nghĩa (vd: がっこう + trường học → 学校). Nếu từ không có Kanji thì giữ nguyên Hiragana/Katakana. Nếu người dùng nhập cụm từ dài hoặc cả câu, giữ nguyên vẹn. TUYỆT ĐỐI KHÔNG chứa ngoặc phiên âm furigana.
2. reading: Chuyển sang Hiragana. Katakana giữ nguyên. Nếu input chỉ có Hiragana/Katakana thì reading = front. TUYỆT ĐỐI KHÔNG chứa chữ Hán (Kanji).
3. sinoVietnamese: PHIÊN ÂM Hán Việt TỪNG CHỮ HÁN theo âm chuẩn, viết HOA TOÀN BỘ — KHÔNG dịch nghĩa (ĐÚNG: 前日→"TIỀN NHẬT", 学校→"HỌC HIỆU", 先生→"TIÊN SINH"; SAI: "TIỀN NGÀY", "HỌC TRƯỜNG"). Nếu từ không có Kanji thì để "".
4. meaning: Nghĩa tiếng Việt ngắn gọn, viết hoa chữ cái đầu tiên (vd: "Giáo viên", "Trường học", "Ăn cơm"). BẮT BUỘC NGẮN GỌN (1 - 5 từ tiếng Việt), CHỈ CHỌN 1 ĐẾN 2 NÉT NGHĨA PHỔ BIẾN NHẤT trong đời sống thực tế (ngăn cách bởi dấu chấm phẩy ";" nếu có 2 nghĩa). TUYỆT ĐỐI KHÔNG sao chép nguyên bài từ điển dài dòng.
5. ${exampleRule}
6. ${exampleMeaningRule || 'exampleMeaning: Dịch nghĩa câu ví dụ sang tiếng Việt ngắn gọn, tự nhiên, chuẩn ngữ cảnh.'}
7. nuance (BẮT BUỘC, ngắn gọn & cụ thể): Viết 1 - 2 câu tiếng Việt súc tích nhưng chi tiết, nêu rõ ngữ cảnh sử dụng thực tế (đời sống / công sở / trang trọng / thân mật / văn nói / văn viết), trợ từ hoặc cụm từ hay đi kèm, hoặc phân biệt nhanh với từ dễ nhầm (tránh viết chung chung). ĐẶC BIỆT với từ Katakana / từ ngoại lai: BẮT BUỘC ghi rõ nguồn gốc từ gốc (từ tiếng Anh/Đức/Pháp/... là gì, nghĩa gốc nếu khác nghĩa tiếng Nhật, hoặc ghi chú Wasei-eigo / từ rút gọn) ngay đầu câu giải thích.
8. synonym: Chữ Hán/từ thuần túy (không chứa ngoặc phiên âm). Nếu không có để "".
9. pos (CỐ ĐỊNH NGHIÊM NGẶT): BẮT BUỘC chọn ĐÚNG 1 trong các mã sau (viết thường y hệt, KHÔNG tự đặt chuỗi khác): "noun", "verb", "suru_verb", "adj-i", "adj-na", "noun/adj-na", "adverb", "conjunction", "particle", "grammar", "phrase", "other".
10. level: N5 / N4 / N3 / N2 / N1 (không rõ để "").
11. accent: Số biểu thị cao độ từ vựng (Pitch Accent), ví dụ: '0', '1', '2'.

Không trả lời gì ngoài JSON.`;
};

export const generateMoreExamplePrompt = (frontText, targetMeaning, explanationLang = null) => {
    if (isJapaneseExplanation(explanationLang)) {
        return `あなたは日本語教師です。「${frontText}」（意味: ${targetMeaning}）の最も自然な日常例文を1つ作成してください。
要件:
1. 5〜10語の短く自然な日本語例文（ふりがな括弧・下線禁止、対象語をそのまま含める）。
2. "exampleMeaning": その例文のやさしい日本語での言い換え。
JSON ONLY:
{"example":"[${frontText}を含む自然な例文]","exampleMeaning":"[やさしい日本語での言い換え]"}`;
    }

    if (isEnglishExplanation(explanationLang)) {
        return `You are an expert Japanese teacher. Create 1 SHORT, natural Japanese example sentence or phrase (5-10 Japanese words) showing the MOST COMMON real-life collocation for "${frontText}" with the specific meaning "${targetMeaning}".

MANDATORY REQUIREMENTS:
1. Concise & Natural: Keep the sentence short (5-10 words), natural everyday Japanese clearly demonstrating "${frontText}". NEVER write overly long or academic sentences.
2. Keep the target word: Keep "${frontText}" (or its natural conjugated form) intact in the sentence. NEVER use underscores ＿＿＿＿ or blank masks.
3. Do NOT add furigana, romaji, or parentheses inside the Japanese sentence.
4. "exampleMeaning": Concise, natural English translation matching the context.

RETURN VALID JSON ONLY (no markdown/backticks):
{"example":"[short natural Japanese sentence containing ${frontText}]","exampleMeaning":"[concise English translation]"}`;
    }

    return `Bạn là giáo viên tiếng Nhật. Hãy tạo 1 câu hoặc cụm từ ví dụ NGẮN GỌN (5-10 từ tiếng Nhật), tự nhiên và thể hiện CÁCH DÙNG THÔNG DỤNG NHẤT (collocation / ngữ cảnh quen thuộc trong đời sống) cho từ vựng "${frontText}" với nghĩa cụ thể là "${targetMeaning}".

YÊU CẦU BẮT BUỘC:
1. Ngắn gọn & Cụm thông dụng (Collocation): Câu/cụm từ phải ngắn gọn (5-10 từ), tự nhiên, chuẩn văn phong đời sống Nhật Bản, thể hiện cách dùng thực tế của "${frontText}". TUYỆT ĐỐI KHÔNG viết câu dài lan man khó hiểu.
2. Giữ nguyên từ vựng: Giữ nguyên vẹn từ "${frontText}" (hoặc dạng chia thì tự nhiên của nó) trong câu. TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới ＿＿＿＿ hay che từ.
3. Không thêm phiên âm/furigana/romaji hay bất kỳ dấu ngoặc nào vào câu tiếng Nhật.
4. "exampleMeaning": Dịch nghĩa câu ví dụ sang tiếng Việt ngắn gọn, tự nhiên, chuẩn ngữ cảnh.

GỬI TRẢ VỀ DUY NHẤT ĐỊNH DẠNG JSON (không chứa mã markdown/backticks):
{"example":"[câu/cụm ví dụ tiếng Nhật ngắn gọn chứa ${frontText}]","exampleMeaning":"[bản dịch tiếng Việt ngắn gọn]"}`;
};
