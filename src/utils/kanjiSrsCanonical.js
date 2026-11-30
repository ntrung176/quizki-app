/**
 * Canonical deduplication for user Kanji SRS records.
 * Firestore `kanjiSRS` may contain legacy alias keys for the same Kanji character
 * (e.g., Firestore `doc.id`, raw character `'日'`, and `'kanji_日'`).
 * Deduplicating strictly by canonical single character ensures counts, JLPT level totals,
 * and batch deletions always match unique saved Kanji (consistent with `computeKanjiSrsStats`).
 */

const VALID_JLPT_LEVELS = new Set(['N5', 'N4', 'N3', 'N2', 'N1']);
const KANJI_CHAR_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆ヶ]/;

const resolveCanonicalChar = (rawKey, srs, kanjiMap) => {
    const doc = kanjiMap.get(rawKey)
        || (srs?.id ? kanjiMap.get(srs.id) : null)
        || (srs?.character ? kanjiMap.get(srs.character) : null);

    if (doc?.character && String(doc.character).trim().length === 1) {
        return { char: String(doc.character).trim(), kanjiDoc: doc };
    }

    const fromField = String(srs?.character || '').trim();
    if (fromField.length === 1 && KANJI_CHAR_RE.test(fromField)) {
        return { char: fromField, kanjiDoc: kanjiMap.get(fromField) || doc || null };
    }

    const keyStr = String(rawKey || '').trim();
    if (keyStr.length === 1 && KANJI_CHAR_RE.test(keyStr)) {
        return { char: keyStr, kanjiDoc: kanjiMap.get(keyStr) || doc || null };
    }
    if (keyStr.startsWith('kanji_')) {
        const stripped = keyStr.slice(6).trim();
        if (stripped.length === 1 && KANJI_CHAR_RE.test(stripped)) {
            return { char: stripped, kanjiDoc: kanjiMap.get(stripped) || doc || null };
        }
    }

    return { char: null, kanjiDoc: null };
};

const mergeSrsRecord = (existing, incoming) => {
    if (!existing) return incoming;
    if (!incoming) return existing;

    const nextReview = Math.max(
        existing.nextReview || 0,
        incoming.nextReview || 0,
        existing.nextReview_back || 0,
        incoming.nextReview_back || 0
    );
    const lastReview = Math.max(
        existing.lastReview || 0,
        incoming.lastReview || 0,
        existing.lastReviewed || 0,
        incoming.lastReviewed || 0
    );
    const reps = Math.max(existing.reps || 0, incoming.reps || 0);
    const interval = Math.max(existing.interval || 0, incoming.interval || 0);
    const state = (existing.state === 'REVIEW' || incoming.state === 'REVIEW')
        ? 'REVIEW'
        : (incoming.state || existing.state);
    const primary = (incoming.lastReview || 0) >= (existing.lastReview || 0) ? incoming : existing;

    return {
        ...existing,
        ...primary,
        nextReview,
        lastReview,
        reps,
        interval,
        state
    };
};

export const buildCanonicalKanjiSrsItems = ({
    srsData = {},
    kanjiList = [],
    getJotobaData = () => null,
    getSrsStatus = () => ({ label: '' }),
    t = (_k, d) => d
} = {}) => {
    const kanjiMap = new Map();
    (kanjiList || []).forEach((k) => {
        if (k?.id) kanjiMap.set(k.id, k);
        if (k?.character) kanjiMap.set(k.character, k);
    });

    const canonicalMap = new Map();

    Object.entries(srsData || {}).forEach(([rawKey, srs]) => {
        if (!srs || typeof srs !== 'object') return;
        const { char, kanjiDoc } = resolveCanonicalChar(rawKey, srs, kanjiMap);
        if (!char) return;

        const existing = canonicalMap.get(char);
        if (!existing) {
            const jData = getJotobaData(char) || null;
            const rawLevel = String(kanjiDoc?.level || jData?.level || srs?.level || '').toUpperCase().trim();
            const level = VALID_JLPT_LEVELS.has(rawLevel) ? rawLevel : 'N1';
            const mergedSrs = { ...srs, character: char };

            canonicalMap.set(char, {
                id: kanjiDoc?.id || rawKey,
                aliasIds: [rawKey],
                character: char,
                sinoViet: kanjiDoc?.sinoViet || jData?.sinoViet || '',
                meaning: kanjiDoc?.meaning || jData?.meaningVi || jData?.meanings?.join(', ') || '',
                level,
                strokeCount: jData?.stroke_count || kanjiDoc?.strokeCount || 0,
                srs: mergedSrs,
                srsStatus: getSrsStatus(mergedSrs, t),
                nextReview: mergedSrs?.nextReview || 0,
                reps: mergedSrs?.reps || 0,
                interval: mergedSrs?.interval || 0
            });
        } else {
            if (!existing.aliasIds.includes(rawKey)) {
                existing.aliasIds.push(rawKey);
            }
            if (kanjiDoc?.id) {
                existing.id = kanjiDoc.id;
            }
            const mergedSrs = mergeSrsRecord(existing.srs, { ...srs, character: char });
            existing.srs = mergedSrs;
            existing.srsStatus = getSrsStatus(mergedSrs, t);
            existing.nextReview = mergedSrs?.nextReview || 0;
            existing.reps = mergedSrs?.reps || 0;
            existing.interval = mergedSrs?.interval || 0;
        }
    });

    return Array.from(canonicalMap.values());
};
