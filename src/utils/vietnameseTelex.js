/**
 * Unikey/EVKey-grade Vietnamese Telex Input Engine & Vietnamese Orthography Normalizer.
 *
 * Guarantees:
 * 1. Real-time keystroke Telex (`applyRealtimeTelexInput` / `applyTelexKeyToWord`) supporting
 *    flexible key ordering (early/late tone, early/late circumflex/horn/breve, late `dd`,
 *    automatic tone relocation, `uơ` -> `ươ` and `ưo` -> `ươ`, `qu`/`gi` onset awareness,
 *    and double-tap undo like Unikey/EVKey).
 * 2. Zero conflict with OS IMEs (Unikey, EVKey, macOS, iOS, Android) and safe Backspace/cursor preservation.
 * 3. Canonical Vietnamese matching (`normalizeVietnameseTone` & `normalizeVietnameseForMatch`):
 *    - Any tone placement variant matches (`tuỷ` === `tủy`, `hoà` === `hòa`, `khoẻ` === `khỏe`, `qúy` === `quý`, Title Case / UPPERCASE included).
 *    - Vietnamese `i` <-> `y` spelling variants match (`hi` === `hy`, `Hy` === `hi`, `kĩ` === `kỹ`, `lí` === `lý`, `mĩ` === `mỹ`, `tỉ` === `tỷ`, `sĩ` === `sỹ`, `qui` === `quy`, `ý` === `í`),
 *      while keeping distinct sounds strictly separate (`tai` !== `tay`, `mai` !== `may`, `tủi` !== `tủy`).
 */

// Base vowel rows: index 0..5 = [ngang, sắc, huyền, hỏi, ngã, nặng]
const VOWEL_MATRIX = {
    a: [
        ['a', 'á', 'à', 'ả', 'ã', 'ạ'], // shape 0: plain
        ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ'], // shape 1: circumflex
        ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ'], // shape 2: breve
    ],
    e: [
        ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ'],
        ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ'],
        null,
    ],
    i: [
        ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị'],
        null,
        null,
    ],
    o: [
        ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ'],
        ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ'],
        ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ'],
    ],
    u: [
        ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ'],
        null,
        ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự'],
    ],
    y: [
        ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ'],
        null,
        null,
    ],
};

// Reverse lookup: any Vietnamese vowel char -> { base, shape, tone, isUpper }
const CHAR_INFO = new Map();
for (const [base, shapes] of Object.entries(VOWEL_MATRIX)) {
    shapes.forEach((row, shape) => {
        if (!row) return;
        row.forEach((lowerCh, tone) => {
            CHAR_INFO.set(lowerCh, { base, shape, tone, isUpper: false });
            const upperCh = lowerCh.toUpperCase();
            CHAR_INFO.set(upperCh, { base, shape, tone, isUpper: true });
        });
    });
}

const TONE_KEYS = { s: 1, f: 2, r: 3, x: 4, j: 5, z: 0 };

// Valid Vietnamese initial consonants (ordered longest-first for greedy match)
const VALID_ONSETS = [
    'ngh',
    'ch', 'gh', 'kh', 'ng', 'nh', 'ph', 'th', 'tr',
    'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'x',
];

// Valid Vietnamese final consonants (codas)
const VALID_CODAS = new Set(['', 'c', 'ch', 'm', 'n', 'ng', 'nh', 'p', 't']);

// Onsets that permit Vietnamese `i` <-> `y` interchange in open syllables (excludes `g` / `gi`)
const IY_INTERCHANGE_ONSETS = new Set([
    '', 'qu',
    'ngh', 'ch', 'kh', 'ng', 'nh', 'ph', 'th', 'tr',
    'b', 'c', 'd', 'đ', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x',
]);

const WORD_CHAR_REGEX = /[a-zA-Z\u00C0-\u024F\u1EA0-\u1EF9]/;
const WORD_TOKEN_REGEX = /[a-zA-Z\u00C0-\u024F\u1EA0-\u1EF9]+/g;

export const decomposeVowel = (ch) => CHAR_INFO.get(ch) || null;

export const composeVowel = (base, shape, tone, isUpper = false) => {
    const row = VOWEL_MATRIX[base]?.[shape];
    if (!row || !row[tone]) return base;
    return isUpper ? row[tone].toUpperCase() : row[tone];
};

const isVowelChar = (ch) => CHAR_INFO.has(ch);

const stripToneFromChar = (ch) => {
    const info = CHAR_INFO.get(ch);
    if (!info || info.tone === 0) return ch;
    return composeVowel(info.base, info.shape, 0, info.isUpper);
};

/**
 * Analyzes a single word into Vietnamese syllable parts:
 * { valid, onset, onsetLen, vowelIndices, coda, existingTone }
 */
const analyzeSyllable = (chars) => {
    const len = chars.length;
    if (len === 0) {
        return { valid: true, onset: '', onsetLen: 0, vowelIndices: [], coda: '', existingTone: 0 };
    }

    const lower = chars.map(c => c.toLowerCase()).join('');

    // Extract any existing tone across the whole word (handles `gì` + `a` -> `già`)
    let existingTone = 0;
    for (let i = 0; i < len; i++) {
        const info = CHAR_INFO.get(chars[i]);
        if (info && info.tone > 0) {
            existingTone = info.tone;
        }
    }

    // 1. Match onset (with special `qu` and `gi` handling)
    let onset = '';
    let onsetLen = 0;

    if (lower.startsWith('q') && len >= 2 && CHAR_INFO.get(chars[1])?.base === 'u' && CHAR_INFO.get(chars[1])?.shape === 0) {
        onset = 'qu';
        onsetLen = 2;
    } else if (lower.startsWith('g') && len >= 2 && CHAR_INFO.get(chars[1])?.base === 'i') {
        // `gi` is a 2-char onset ONLY when followed by another vowel (`gia`, `giờ`, `giữ`, `giường`)
        if (len >= 3 && isVowelChar(chars[2])) {
            onset = 'gi';
            onsetLen = 2;
        } else {
            onset = 'g';
            onsetLen = 1;
        }
    } else {
        for (const cand of VALID_ONSETS) {
            if (lower.startsWith(cand)) {
                onset = cand;
                onsetLen = cand.length;
                break;
            }
        }
    }

    // If word starts with a consonant that isn't a valid Vietnamese onset (e.g. `f`, `j`, `w`, `z`)
    if (onsetLen === 0 && !isVowelChar(chars[0])) {
        return { valid: false, onset: '', onsetLen: 0, vowelIndices: [], coda: '', existingTone };
    }

    // Check that onset isn't immediately followed by an invalid consonant cluster (e.g. `cl`, `bl`, `str`, `pl`, `dd`)
    if (onsetLen < len && !isVowelChar(chars[onsetLen])) {
        return { valid: false, onset, onsetLen, vowelIndices: [], coda: lower.slice(onsetLen), existingTone };
    }

    // 2. Collect contiguous vowel nucleus
    const vowelIndices = [];
    let idx = onsetLen;
    while (idx < len && isVowelChar(chars[idx])) {
        vowelIndices.push(idx);
        idx++;
    }

    if (vowelIndices.length > 3) {
        return { valid: false, onset, onsetLen, vowelIndices, coda: lower.slice(idx), existingTone };
    }

    // 3. Collect coda (must be all consonants and a valid Vietnamese coda)
    const coda = lower.slice(idx);
    for (let i = idx; i < len; i++) {
        if (isVowelChar(chars[i])) {
            // Another vowel after consonant -> multi-syllable/foreign word (e.g. "video", "banana")
            return { valid: false, onset, onsetLen, vowelIndices, coda, existingTone };
        }
    }

    // Reject impossible doubled identical vowels (e.g. after triple-key undo: aa, ee, ii, yy, oo except xoong/boong)
    if (vowelIndices.length >= 2) {
        for (let i = 0; i < vowelIndices.length - 1; i++) {
            const a = CHAR_INFO.get(chars[vowelIndices[i]]);
            const b = CHAR_INFO.get(chars[vowelIndices[i + 1]]);
            if (a && b && a.base === b.base && a.shape === b.shape) {
                if (a.base === 'u' && a.shape === 0) continue; // `uu` is valid precursor for `ưu`
                if (a.base === 'o' && a.shape === 0 && (coda === 'n' || coda === 'ng')) continue; // `xoong`/`boong`
                return { valid: false, onset, onsetLen, vowelIndices, coda, existingTone };
            }
        }
    }

    const valid = VALID_CODAS.has(coda);
    return { valid, onset, onsetLen, vowelIndices, coda, existingTone };
};

/**
 * Places `tone` (0..5) on the canonical vowel of a Vietnamese syllable character array.
 * Always strips any previous tone marks first so no syllable ever ends up with two tones.
 */
const placeToneOnChars = (rawChars, tone) => {
    const chars = rawChars.map(stripToneFromChar);
    if (tone === 0) return chars;

    const info = analyzeSyllable(chars);
    const vIdxs = info.vowelIndices;
    if (vIdxs.length === 0) return chars;

    const vInfos = vIdxs.map(i => CHAR_INFO.get(chars[i]));
    let targetPos = -1;

    // Priority 1: `ươ` diphthong -> tone ALWAYS goes on `ơ`
    for (let i = 0; i < vInfos.length - 1; i++) {
        if (vInfos[i].base === 'u' && vInfos[i].shape === 2 && vInfos[i + 1].base === 'o' && vInfos[i + 1].shape === 2) {
            targetPos = vIdxs[i + 1];
            break;
        }
    }

    // Priority 2: Any vowel with circumflex (`â`, `ê`, `ô`), breve (`ă`), or horn (`ơ`, `ư`)
    if (targetPos === -1) {
        for (let i = 0; i < vInfos.length; i++) {
            if (vInfos[i].shape > 0) {
                targetPos = vIdxs[i];
                break;
            }
        }
    }

    // Priority 3: Plain vowels (1, 2, or 3 vowels)
    if (targetPos === -1) {
        const hasCoda = info.coda.length > 0;
        if (vIdxs.length === 1) {
            targetPos = vIdxs[0];
        } else if (vIdxs.length === 3) {
            // 3-vowel cluster (oai, oay, uya, uyu): middle vowel
            targetPos = vIdxs[1];
        } else {
            // 2-vowel cluster
            if (hasCoda) {
                targetPos = vIdxs[1];
            } else {
                const pair = vInfos[0].base + vInfos[1].base;
                // Modern standard (Bộ GD&ĐT / Unikey new style): oa, oe, uy -> second vowel
                if (pair === 'oa' || pair === 'oe' || pair === 'uy') {
                    targetPos = vIdxs[1];
                } else {
                    targetPos = vIdxs[0];
                }
            }
        }
    }

    if (targetPos === -1) targetPos = vIdxs[0];
    const targetInfo = CHAR_INFO.get(chars[targetPos]);
    if (!targetInfo) return chars;
    chars[targetPos] = composeVowel(targetInfo.base, targetInfo.shape, tone, targetInfo.isUpper);
    return chars;
};

/**
 * Auto-upgrades `ưo` -> `ươ`, and upgrades `uơ` -> `ươ` whenever followed by a glide or coda.
 */
const harmonizeUoHorn = (chars) => {
    const info = analyzeSyllable(chars);
    if (!info.valid || info.vowelIndices.length < 2) return chars;
    const vIdxs = info.vowelIndices;
    const vInfos = vIdxs.map(i => CHAR_INFO.get(chars[i]));

    for (let i = 0; i < vInfos.length - 1; i++) {
        const a = vInfos[i];
        const b = vInfos[i + 1];
        const hasFollowing = info.coda.length > 0 || (i + 2 < vInfos.length);
        // `ư` + `o` upgrades to `ươ` once followed by glide/coda (so BOTH `nguwowif` and `nguwoif` produce `người`!)
        if (hasFollowing && a.base === 'u' && a.shape === 2 && b.base === 'o' && b.shape === 0) {
            chars[vIdxs[i + 1]] = composeVowel('o', 2, b.tone, b.isUpper);
        }
        // `u` + `ơ` upgrades to `ươ` once followed by glide/coda (`thươn`, `ngươi`, `hươu`, while keeping `thuở` intact!)
        if (hasFollowing && a.base === 'u' && a.shape === 0 && b.base === 'o' && b.shape === 2) {
            chars[vIdxs[i]] = composeVowel('u', 2, a.tone, a.isUpper);
        }
    }
    return chars;
};

/**
 * Checks whether applying circumflex (`â`, `ê`, `ô`) to vowel at `vIdxPos` yields a valid Vietnamese vowel cluster.
 */
const isValidCircumflexTarget = (vInfos, vIdxPos, targetBase) => {
    const next = vInfos[vIdxPos + 1];
    if (!next) return true;
    if (targetBase === 'a' && (next.base === 'i' || next.base === 'o' || next.base === 'e')) return false;
    if (targetBase === 'o' && (next.base === 'a' || next.base === 'e' || next.base === 'y')) return false;
    if (targetBase === 'e' && (next.base === 'a' || next.base === 'o' || next.base === 'i' || next.base === 'y')) return false;
    return true;
};

/**
 * Applies a single typed key to `prevWord` following Unikey/EVKey Telex rules.
 * Pure, deterministic, O(word.length).
 */
export const applyTelexKeyToWord = (prevWord = '', key = '') => {
    if (!key) return prevWord;
    if (key.length !== 1 || !WORD_CHAR_REGEX.test(key)) {
        return prevWord + key;
    }

    const kLower = key.toLowerCase();
    const chars = Array.from(prevWord.normalize('NFC'));

    // ─── 1. Key 'd' / 'D' -> đ / Đ (or undo đ -> d + d) ───────────────────────
    if (kLower === 'd' && chars.length > 0) {
        const first = chars[0];
        if (first === 'd' || first === 'D') {
            const syl = analyzeSyllable(chars);
            if (syl.valid) {
                chars[0] = first === 'D' ? 'Đ' : 'đ';
                return chars.join('');
            }
        } else if (first === 'đ' || first === 'Đ') {
            const syl = analyzeSyllable(chars);
            if (syl.valid) {
                chars[0] = first === 'Đ' ? 'D' : 'd';
                return chars.join('') + key;
            }
        }
    }

    // ─── 2. Tone keys: s, f, r, x, j, z ───────────────────────────────────────
    if (TONE_KEYS[kLower] !== undefined && chars.length > 0) {
        const syl = analyzeSyllable(chars);
        if (syl.valid && syl.vowelIndices.length > 0) {
            const newTone = TONE_KEYS[kLower];
            if (newTone === 0) {
                // 'z' removes existing tone; if no tone existed, type literal 'z'
                if (syl.existingTone > 0) {
                    return placeToneOnChars(chars, 0).join('');
                }
                return prevWord + key;
            }
            // Double-tap same tone key -> undo tone and emit literal key (e.g. a-s -> á, á-s -> as)
            if (syl.existingTone === newTone) {
                return placeToneOnChars(chars, 0).join('') + key;
            }
            const nextChars = harmonizeUoHorn([...chars]);
            return placeToneOnChars(nextChars, newTone).join('');
        }
    }

    // ─── 3. Circumflex keys: a -> â, e -> ê, o -> ô ───────────────────────────
    if ((kLower === 'a' || kLower === 'e' || kLower === 'o') && chars.length > 0) {
        const syl = analyzeSyllable(chars);
        if (syl.valid && syl.vowelIndices.length > 0) {
            const vInfos = syl.vowelIndices.map(i => CHAR_INFO.get(chars[i]));
            const matchIdx = vInfos.findIndex(v => v.base === kLower);
            if (matchIdx !== -1 && isValidCircumflexTarget(vInfos, matchIdx, kLower)) {
                const charIdx = syl.vowelIndices[matchIdx];
                const v = vInfos[matchIdx];
                if (v.shape === 1) {
                    // Undo circumflex (â + a -> aa, ê + e -> ee, ô + o -> oo)
                    const nextChars = [...chars];
                    nextChars[charIdx] = composeVowel(v.base, 0, 0, v.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                // Apply circumflex (shape 0 or 2 -> shape 1) & relocate existing tone cleanly
                const nextChars = [...chars];
                nextChars[charIdx] = composeVowel(v.base, 1, 0, v.isUpper);
                return placeToneOnChars(nextChars, syl.existingTone).join('');
            }
        }
    }

    // ─── 4. Horn / Breve key: w / W ───────────────────────────────────────────
    if (kLower === 'w') {
        const syl = analyzeSyllable(chars);

        // 4a. Standalone `w` or onset-only + `w` -> `ư` (e.g. `w` -> `ư`, `twf` -> `từ`, `nhwxng` -> `những`, `ddwocj` -> `được`)
        if (chars.length === 0 || (syl.valid && syl.vowelIndices.length === 0 && syl.onset !== 'q' && syl.onset !== 'qu')) {
            return prevWord + (key === 'W' ? 'Ư' : 'ư');
        }

        if (syl.valid && syl.vowelIndices.length > 0) {
            const vIdxs = syl.vowelIndices;
            const vInfos = vIdxs.map(i => CHAR_INFO.get(chars[i]));
            const nextChars = [...chars];

            // Helper: apply horn/breve edits and re-place existing tone
            const finalize = () => placeToneOnChars(nextChars, syl.existingTone).join('');

            // Case 4b: `u` + `o` cluster (e.g. `uo`, `ưo`, `uơ`, `ươ`)
            const uoPos = vInfos.findIndex((v, i) => i + 1 < vInfos.length && v.base === 'u' && vInfos[i + 1].base === 'o');
            if (uoPos !== -1) {
                const uInfo = vInfos[uoPos];
                const oInfo = vInfos[uoPos + 1];
                const uIdx = vIdxs[uoPos];
                const oIdx = vIdxs[uoPos + 1];
                const hasTrailing = syl.coda.length > 0 || (uoPos + 2 < vInfos.length);

                if (uInfo.shape === 2 && oInfo.shape === 2) {
                    // Undo `ươ` + `w` -> `uo` + `w`
                    nextChars[uIdx] = composeVowel('u', 0, 0, uInfo.isUpper);
                    nextChars[oIdx] = composeVowel('o', 0, 0, oInfo.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                if (uInfo.shape === 0 && oInfo.shape === 2) {
                    // `uơ` + `w` -> `ươ`
                    nextChars[uIdx] = composeVowel('u', 2, 0, uInfo.isUpper);
                    return finalize();
                }
                if (uInfo.shape === 2 && oInfo.shape === 0) {
                    // `ưo` + `w` -> `ươ`
                    nextChars[oIdx] = composeVowel('o', 2, 0, oInfo.isUpper);
                    return finalize();
                }
                // Plain `uo` (or `uô`) + `w`:
                // With coda or 3rd vowel (`nguoif`, `duong`, `truoc`) -> `ươ`; bare open `thuo` -> `thuơ` (upgrades to `ươ` when next char arrives!)
                if (hasTrailing) {
                    nextChars[uIdx] = composeVowel('u', 2, 0, uInfo.isUpper);
                    nextChars[oIdx] = composeVowel('o', 2, 0, oInfo.isUpper);
                } else {
                    nextChars[oIdx] = composeVowel('o', 2, 0, oInfo.isUpper);
                }
                return finalize();
            }

            // Case 4c: `o` + `a` cluster (`hoac` + `w` -> `hoặc`, `xoan` + `w` -> `xoắn`)
            const oaPos = vInfos.findIndex((v, i) => i + 1 < vInfos.length && v.base === 'o' && vInfos[i + 1].base === 'a');
            if (oaPos !== -1) {
                const aInfo = vInfos[oaPos + 1];
                const aIdx = vIdxs[oaPos + 1];
                if (aInfo.shape === 2) {
                    nextChars[aIdx] = composeVowel('a', 0, 0, aInfo.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                nextChars[aIdx] = composeVowel('a', 2, 0, aInfo.isUpper);
                return finalize();
            }

            // Case 4d: `u` + `a` cluster (`của` + `w` -> `cửa`, `mua` + `w` -> `mưa`)
            const uaPos = vInfos.findIndex((v, i) => i + 1 < vInfos.length && v.base === 'u' && vInfos[i + 1].base === 'a');
            if (uaPos !== -1) {
                const uInfo = vInfos[uaPos];
                const uIdx = vIdxs[uaPos];
                if (uInfo.shape === 2) {
                    nextChars[uIdx] = composeVowel('u', 0, 0, uInfo.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                nextChars[uIdx] = composeVowel('u', 2, 0, uInfo.isUpper);
                return finalize();
            }

            // Case 4e: `u` + `u` cluster (`luu` + `w` -> `lưu`, `cuus` + `w` -> `cứu`) — horn ONLY the first `u`!
            const uuPos = vInfos.findIndex((v, i) => i + 1 < vInfos.length && v.base === 'u' && vInfos[i + 1].base === 'u');
            if (uuPos !== -1) {
                const uInfo = vInfos[uuPos];
                const uIdx = vIdxs[uuPos];
                if (uInfo.shape === 2) {
                    nextChars[uIdx] = composeVowel('u', 0, 0, uInfo.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                nextChars[uIdx] = composeVowel('u', 2, 0, uInfo.isUpper);
                return finalize();
            }

            // Case 4f: Single eligible vowel `o`, `u`, or `a` (avoid creating invalid `ău`/`ăo`/`aư`/`oư`)
            const targetPos = vInfos.findIndex((v, i) => {
                if (v.base === 'o' || v.base === 'u') return i === 0;
                if (v.base === 'a') {
                    const nextV = vInfos[i + 1];
                    return !nextV || (nextV.base !== 'u' && nextV.base !== 'o');
                }
                return false;
            });

            if (targetPos !== -1) {
                const v = vInfos[targetPos];
                const charIdx = vIdxs[targetPos];
                if (v.shape === 2) {
                    // Bare standalone `ư` + `w` -> `w`; otherwise revert to plain vowel + `w`
                    if (chars.length === 1 && v.base === 'u' && syl.existingTone === 0) {
                        return key;
                    }
                    nextChars[charIdx] = composeVowel(v.base, 0, 0, v.isUpper);
                    return placeToneOnChars(nextChars, syl.existingTone).join('') + key;
                }
                nextChars[charIdx] = composeVowel(v.base, 2, 0, v.isUpper);
                return finalize();
            }
        }
    }

    // ─── 5. Regular character append + auto `uơ`/`ưo` harmonization + tone relocation ───
    const appended = [...chars, key];
    const nextSyl = analyzeSyllable(appended);
    if (nextSyl.valid && nextSyl.vowelIndices.length > 0) {
        const harmonized = harmonizeUoHorn(appended);
        if (nextSyl.existingTone > 0) {
            return placeToneOnChars(harmonized, nextSyl.existingTone).join('');
        }
        return harmonized.join('');
    }

    return prevWord + key;
};

/**
 * Full-string Telex converter: feeds each word character-by-character through `applyTelexKeyToWord`.
 * Guarantees identical results for pasted raw Telex strings (`dduowngf` -> `đường`) and realtime typing.
 */
export const transformVietnameseTelex = (text = '') => {
    if (!text) return '';
    return String(text)
        .normalize('NFC')
        .replace(WORD_TOKEN_REGEX, (word) => {
            let acc = '';
            for (const ch of Array.from(word)) {
                acc = applyTelexKeyToWord(acc, ch);
            }
            return acc;
        });
};

/**
 * Safe realtime `<input>` Telex handler with exact caret position preservation.
 * - Single-character insertion: applies exact `applyTelexKeyToWord` to the word ending at caret.
 * - Deletion (Backspace/Delete): passes through untouched (never corrupts remaining letters).
 * - Multi-char paste / OS IME commit: passes through untouched if it already contains Vietnamese diacritics.
 */
export const applyRealtimeTelexInput = (prevValue = '', nextValue = '', selectionStart = null) => {
    const prev = String(prevValue || '');
    const next = String(nextValue || '');
    const pos = typeof selectionStart === 'number' ? selectionStart : next.length;

    // Deletion or unchanged length -> never re-transform
    if (next.length <= prev.length) {
        return { value: next, cursor: pos };
    }

    // Exact single-character insertion at caret `pos`
    if (next.length === prev.length + 1 && pos >= 1 && pos <= next.length) {
        const withoutInserted = next.slice(0, pos - 1) + next.slice(pos);
        if (withoutInserted === prev) {
            const insertedChar = next[pos - 1];
            const beforeInsert = next.slice(0, pos - 1);
            const afterInsert = next.slice(pos);

            // Extract the active word ending right before the inserted character
            let wordStart = beforeInsert.length;
            while (wordStart > 0 && WORD_CHAR_REGEX.test(beforeInsert[wordStart - 1])) {
                wordStart--;
            }
            const prevWord = beforeInsert.slice(wordStart);
            const nextWord = applyTelexKeyToWord(prevWord, insertedChar);

            const updatedValue = beforeInsert.slice(0, wordStart) + nextWord + afterInsert;
            const newCursor = wordStart + nextWord.length;
            return { value: updatedValue, cursor: newCursor };
        }
    }

    // Multi-char insert (paste / OS IME composition commit): leave untouched if already Vietnamese or non-ASCII
    if (/[^\x00-\x7F]/.test(next)) {
        return { value: next, cursor: pos };
    }

    return { value: next, cursor: pos };
};

/**
 * Canonicalizes tone position for EVERY Vietnamese syllable (both old & new orthography):
 * `tuỷ` -> `tủy`, `tủy` -> `tủy`, `hoà` -> `hòa`, `Hoà` -> `Hòa`, `TUỶ` -> `TỦY`,
 * `khoẻ` -> `khỏe`, `qúy` -> `quý`, `thuỷ` -> `thủy`, `nguỵ` -> `ngụy`, `toà` -> `tòa`, `gìa` -> `già`.
 */
export const normalizeVietnameseTone = (str = '') => {
    if (!str) return '';
    return String(str)
        .normalize('NFC')
        .replace(WORD_TOKEN_REGEX, (word) => {
            const chars = Array.from(word);
            const syl = analyzeSyllable(chars);
            if (!syl.valid || syl.existingTone === 0 || syl.vowelIndices.length === 0) {
                return word;
            }
            return placeToneOnChars(chars, syl.existingTone).join('');
        });
};

/**
 * Canonicalizes Vietnamese `i` <-> `y` spelling variants on a single word token
 * ONLY where Vietnamese orthography treats them identically:
 * - Standalone `y/ý/ỳ/ỷ/ỹ/ỵ` -> `i/í/ì/ỉ/ĩ/ị`
 * - `qu` + `y` (`quy/quý/quỳ/quỷ/quỹ/quỵ`) -> `qui/quí/quì/quỉ/quĩ/quị`
 * - Open syllable `onset + y` (`hy` -> `hi`, `Hy` -> `hi`, `kỹ` -> `kĩ`, `lý` -> `lí`, `mỹ` -> `mĩ`, `tỷ` -> `tỉ`, `sỹ` -> `sĩ`)
 *
 * Strictly preserves distinct sounds:
 * - `tai` !== `tay`, `mai` !== `may`, `tủi` !== `tủy`, `thúi` !== `thúy`, `gi` !== `gy`.
 */
export const normalizeVietnameseIYWord = (word = '') => {
    if (!word) return '';
    const chars = Array.from(word.normalize('NFC'));
    const syl = analyzeSyllable(chars);
    if (!syl.valid || syl.coda.length > 0 || syl.vowelIndices.length !== 1) {
        return word;
    }
    if (!IY_INTERCHANGE_ONSETS.has(syl.onset)) {
        return word;
    }
    const vIdx = syl.vowelIndices[0];
    const vInfo = CHAR_INFO.get(chars[vIdx]);
    if (!vInfo || vInfo.base !== 'y') {
        return word;
    }
    const nextChars = [...chars];
    nextChars[vIdx] = composeVowel('i', 0, vInfo.tone, vInfo.isUpper);
    return nextChars.join('');
};

/**
 * Canonicalizes a Vietnamese phrase for lenient, orthography-invariant matching:
 * 1. Normalizes Unicode NFC + canonical tone placement (`tuỷ` === `tủy`, `hoà` === `hòa`, `qúy` === `quý`).
 * 2. Normalizes Vietnamese `i`/`y` open-syllable spelling variants (`hi` === `hy`, `Hy` === `hi`, `kỹ` === `kĩ`, `quy` === `qui`).
 * Note: Preserves spaces & structure so callers can strip punctuation/spaces cleanly afterward.
 */
export const normalizeVietnameseOrthography = (str = '') => {
    if (!str) return '';
    return String(str)
        .normalize('NFC')
        .replace(WORD_TOKEN_REGEX, (word) => {
            const chars = Array.from(word);
            const syl = analyzeSyllable(chars);
            if (!syl.valid || syl.vowelIndices.length === 0) return word;
            const toneCanonical = syl.existingTone > 0
                ? placeToneOnChars(chars, syl.existingTone).join('')
                : word;
            return normalizeVietnameseIYWord(toneCanonical);
        });
};
