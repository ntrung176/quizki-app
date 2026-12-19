/**
 * Pure helper utilities for Grammar live Firestore delta overlays.
 * Ensures Admin edits, additions, AI standardizations, and tombstone deletions
 * in master_bank immediately overlay static/CDN grammar snapshots for ALL users.
 */

export const mergeGrammarPointRecord = (basePoint, deltaPoint) => {
    const merged = { ...(basePoint || {}), ...(deltaPoint || {}) };
    // Preserve clean connection / structure fields from canonical base if delta omitted them
    if ((!merged.connection || merged.connection.length === 0) && basePoint?.connection) {
        merged.connection = basePoint.connection;
    }
    if (!merged.structureRaw && basePoint?.structureRaw) {
        merged.structureRaw = basePoint.structureRaw;
    }
    if ((!merged.structure || merged.structure.length === 0) && basePoint?.structure) {
        merged.structure = basePoint.structure;
    }
    // Keep original textbook/lesson attachment when delta only carries master_bank defaults
    if (basePoint?.textbookId && (!deltaPoint?.textbookId || deltaPoint.textbookId === 'master_bank' || deltaPoint.textbookId === 'master')) {
        merged.textbookId = basePoint.textbookId;
    }
    if (basePoint?.lessonId && (!deltaPoint?.lessonId || deltaPoint.lessonId === 'master_lesson' || deltaPoint.lessonId === 'master')) {
        merged.lessonId = basePoint.lessonId;
    }
    if (basePoint?.textbookTitle && !deltaPoint?.textbookTitle) {
        merged.textbookTitle = basePoint.textbookTitle;
    }
    if (basePoint?.lessonTitle && !deltaPoint?.lessonTitle) {
        merged.lessonTitle = basePoint.lessonTitle;
    }
    return merged;
};

/**
 * Applies Firestore master_bank delta records (edits, additions, tombstones) onto
 * a base grammar textbook hierarchy without mutating the input array.
 */
export const applyGrammarLiveDeltas = (baseGrammarData, deltas = []) => {
    if (!Array.isArray(baseGrammarData)) return baseGrammarData;
    const cloned = JSON.parse(JSON.stringify(baseGrammarData));
    if (!Array.isArray(deltas) || deltas.length === 0) return cloned;

    const orderedDeltas = [...deltas]
        .filter(d => d && d.id)
        .sort((a, b) => (Number(a.updatedAtMs || a.updatedAt || 0)) - (Number(b.updatedAtMs || b.updatedAt || 0)));

    const deletedIds = new Set();
    const updatedById = new Map();

    for (const d of orderedDeltas) {
        if (d._deleted || d.isDeleted) {
            deletedIds.add(d.id);
            updatedById.delete(d.id);
        } else {
            deletedIds.delete(d.id);
            updatedById.set(d.id, d);
        }
    }

    const matchedIds = new Set();

    for (const textbook of cloned) {
        if (Array.isArray(textbook.lessons)) {
            for (const lesson of textbook.lessons) {
                if (Array.isArray(lesson.points)) {
                    lesson.points = lesson.points
                        .filter(p => p && !deletedIds.has(p.id))
                        .map(p => {
                            if (updatedById.has(p.id)) {
                                matchedIds.add(p.id);
                                return mergeGrammarPointRecord(p, updatedById.get(p.id));
                            }
                            return p;
                        });
                }
                if (Array.isArray(lesson.grammarPoints)) {
                    lesson.grammarPoints = lesson.grammarPoints
                        .filter(p => p && !deletedIds.has(p.id))
                        .map(p => {
                            if (updatedById.has(p.id)) {
                                matchedIds.add(p.id);
                                return mergeGrammarPointRecord(p, updatedById.get(p.id));
                            }
                            return p;
                        });
                }
            }
        }
        if (Array.isArray(textbook.grammarPoints)) {
            textbook.grammarPoints = textbook.grammarPoints
                .filter(p => p && !deletedIds.has(p.id))
                .map(p => {
                    if (updatedById.has(p.id)) {
                        matchedIds.add(p.id);
                        return mergeGrammarPointRecord(p, updatedById.get(p.id));
                    }
                    return p;
                });
        }
    }

    // Append brand-new points belonging to an existing textbook & lesson
    for (const [id, delta] of updatedById.entries()) {
        if (matchedIds.has(id)) continue;
        if (!delta.textbookId || !delta.lessonId || delta.textbookId === 'master_bank' || delta.textbookId === 'master') continue;
        const tb = cloned.find(t => t.id === delta.textbookId);
        const ls = tb?.lessons?.find(l => l.id === delta.lessonId);
        if (ls) {
            if (!Array.isArray(ls.points)) ls.points = [];
            if (!ls.points.some(p => p.id === id)) {
                ls.points.push({ ...delta, id });
            }
        }
    }

    return cloned;
};
