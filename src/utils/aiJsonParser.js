/**
 * Resilient JSON Repair & Extraction Helpers for AI LLM Outputs
 */

export const repairTruncatedJson = (str) => {
    if (!str) return '{}';
    let s = str.trim();

    if (s.startsWith('```json')) s = s.slice(7);
    if (s.startsWith('```')) s = s.slice(3);
    if (s.endsWith('```')) s = s.slice(0, -3);
    s = s.trim();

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

    try {
        JSON.parse(s);
        return s;
    } catch (_) {}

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
                    return s.slice(0, i + 1);
                }
            }
        } else if (char === ']') {
            if (stack.length > 0 && stack[stack.length - 1] === '[') {
                stack.pop();
                if (stack.length === 0) {
                    return s.slice(0, i + 1);
                }
            }
        }
    }

    let repaired = s;
    if (inString) {
        repaired += '"';
    }

    repaired = repaired.replace(/,\s*$/, '');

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
    jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    try {
        return JSON.parse(jsonStr);
    } catch (_) {}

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

    try {
        const sanitized = jsonStr.replace(/("(?:replyVi|replyJa|explanationVi|pronunciationTips|userOriginal|correctedJa|meaning|example|exampleMeaning|nuance|mnemonic|vi|furigana|ja)"\s*:\s*")([\s\S]*?)("\s*,\s*"\w+"|\s*}\s*$)/g, (match, prefix, val, suffix) => {
            const cleanVal = val.replace(/(?<!\\)"/g, '’');
            return prefix + cleanVal + suffix;
        });
        return JSON.parse(sanitized);
    } catch (_) {}

    try {
        const repaired = repairTruncatedJson(jsonStr);
        const parsed = JSON.parse(repaired);
        return parsed;
    } catch (err) {
        console.error('Error parsing AI response JSON:', err, 'Raw text:', text);
        return null;
    }
};
