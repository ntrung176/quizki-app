/**
 * Local persistence for JLPT Audio Slicer drafts:
 * - IndexedDB stores recent raw source audio files (MP3/WAV) so Admin can reopen and tweak
 *   previously cut regions (including YouTube intro/outro) without re-importing from disk.
 * - localStorage stores cut region timestamps ({ fullRange, mondaiRanges, sourceAudioUrl, sourceFileName })
 *   as an immediate fallback alongside Firestore `test.audioSliceConfig`.
 */

const IDB_NAME = 'quizki_jlpt_audio_slicer_cache';
const IDB_VERSION = 1;
const IDB_STORE = 'source_audio_files';
const MAX_CACHED_AUDIO_FILES = 6;

const SLICE_CONFIG_STORAGE_KEY = 'quizki_jlpt_audio_slice_configs_v1';
const MAX_STORED_CONFIGS = 40;

const openAudioCacheDb = () => new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'key' });
        }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
});

/**
 * Builds deterministic candidate cache keys for an exam so both 'yearly' authoring and 'append' editing share cache.
 */
export const buildAudioDraftKeys = ({
    targetTestId = '',
    level = 'N3',
    examYear = 2024,
    examSession = '12',
    authorMode = 'yearly',
    mondaiNumber = 1
} = {}) => {
    const keys = [];
    const cleanId = String(targetTestId || '').trim();
    if (cleanId && cleanId !== 'pending-old-test') {
        keys.push(`id:${cleanId}`);
    }
    const normLevel = String(level || 'N3').toUpperCase().trim();
    const sess = String(examSession || '12').padStart(2, '0');
    const yearNum = Number(examYear) || 2024;
    if (authorMode === 'mondai') {
        keys.push(`mondai:${normLevel}_${yearNum}_${sess}_m${Number(mondaiNumber) || 1}`);
    }
    keys.push(`period:${normLevel}_${yearNum}_${sess}`);
    return Array.from(new Set(keys));
};

/**
 * Saves a local File/Blob into IndexedDB under the provided primary key(s) and prunes oldest entries.
 */
export const saveCachedAudioSourceFile = async (keys = [], file = null) => {
    if (!file || !Array.isArray(keys) || keys.length === 0) return false;
    const primaryKey = String(keys[0] || '').trim();
    if (!primaryKey) return false;

    try {
        const db = await openAudioCacheDb();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const now = Date.now();
            store.put({
                key: primaryKey,
                aliasKeys: keys,
                blob: file,
                name: file.name || 'jlpt_audio.mp3',
                type: file.type || 'audio/mpeg',
                size: file.size || 0,
                savedAt: now
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });

        // Prune oldest records if exceeding quota cap
        await new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const allReq = store.getAll();
            allReq.onsuccess = () => {
                const items = Array.isArray(allReq.result) ? allReq.result : [];
                if (items.length > MAX_CACHED_AUDIO_FILES) {
                    items
                        .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
                        .slice(MAX_CACHED_AUDIO_FILES)
                        .forEach((oldItem) => store.delete(oldItem.key));
                }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        });

        db.close();
        return true;
    } catch {
        return false;
    }
};

/**
 * Loads the most recent cached local File matching any of the candidate keys.
 */
export const loadCachedAudioSourceFile = async (keys = []) => {
    if (!Array.isArray(keys) || keys.length === 0) return null;
    try {
        const db = await openAudioCacheDb();
        const record = await new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const store = tx.objectStore(IDB_STORE);
            const allReq = store.getAll();
            allReq.onsuccess = () => {
                const items = Array.isArray(allReq.result) ? allReq.result : [];
                const keySet = new Set(keys);
                const matched = items
                    .filter((item) => keySet.has(item.key) || (Array.isArray(item.aliasKeys) && item.aliasKeys.some((ak) => keySet.has(ak))))
                    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
                resolve(matched[0] || null);
            };
            allReq.onerror = () => resolve(null);
        });
        db.close();
        if (!record?.blob) return null;
        return new File([record.blob], record.name || 'jlpt_audio.mp3', {
            type: record.type || record.blob.type || 'audio/mpeg',
            lastModified: record.savedAt || Date.now()
        });
    } catch {
        return null;
    }
};

/**
 * Sanitizes an audioSliceConfig payload for clean storage in Firestore & localStorage.
 */
export const sanitizeAudioSliceConfig = (config) => {
    if (!config || typeof config !== 'object') return null;

    const cleanFull = config.fullRange
        && typeof config.fullRange.startSec === 'number'
        && typeof config.fullRange.endSec === 'number'
        && config.fullRange.endSec > config.fullRange.startSec
        ? {
            startSec: Number(config.fullRange.startSec),
            endSec: Number(config.fullRange.endSec)
        }
        : null;

    const cleanMondais = {};
    if (config.mondaiRanges && typeof config.mondaiRanges === 'object') {
        Object.entries(config.mondaiRanges).forEach(([k, val]) => {
            const mNum = Number(k);
            if (!Number.isInteger(mNum) || mNum < 1 || mNum > 10 || !val) return;
            const s = typeof val.startSec === 'number' && Number.isFinite(val.startSec) ? val.startSec : null;
            const e = typeof val.endSec === 'number' && Number.isFinite(val.endSec) ? val.endSec : null;
            if (s !== null || e !== null) {
                cleanMondais[mNum] = {
                    ...(s !== null ? { startSec: s } : {}),
                    ...(e !== null ? { endSec: e } : {})
                };
            }
        });
    }

    const sourceAudioUrl = String(config.sourceAudioUrl || '').trim();
    const safeRemoteUrl = sourceAudioUrl && !sourceAudioUrl.startsWith('blob:') ? sourceAudioUrl : '';
    const sourceFileName = String(config.sourceFileName || '').trim();
    const sourceDurationSec = typeof config.sourceDurationSec === 'number' && Number.isFinite(config.sourceDurationSec)
        ? Math.round(config.sourceDurationSec)
        : null;

    if (!cleanFull && Object.keys(cleanMondais).length === 0 && !safeRemoteUrl && !sourceFileName) {
        return null;
    }

    return {
        ...(safeRemoteUrl ? { sourceAudioUrl: safeRemoteUrl } : {}),
        ...(sourceFileName ? { sourceFileName } : {}),
        ...(sourceDurationSec ? { sourceDurationSec } : {}),
        ...(cleanFull ? { fullRange: cleanFull } : {}),
        ...(Object.keys(cleanMondais).length > 0 ? { mondaiRanges: cleanMondais } : {}),
        updatedAt: Number(config.updatedAt) || Date.now()
    };
};

/**
 * Persists audio slice ranges to localStorage under all candidate keys.
 */
export const saveLocalAudioSliceConfig = (keys = [], config = null) => {
    const clean = sanitizeAudioSliceConfig(config);
    if (!clean || !Array.isArray(keys) || keys.length === 0) return;
    try {
        const raw = localStorage.getItem(SLICE_CONFIG_STORAGE_KEY);
        const map = raw ? JSON.parse(raw) : {};
        keys.forEach((k) => {
            if (k) map[k] = clean;
        });

        const entries = Object.entries(map);
        if (entries.length > MAX_STORED_CONFIGS) {
            entries
                .sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0))
                .slice(MAX_STORED_CONFIGS)
                .forEach(([oldK]) => { delete map[oldK]; });
        }
        localStorage.setItem(SLICE_CONFIG_STORAGE_KEY, JSON.stringify(map));
    } catch {
        // Ignore storage quota errors
    }
};

/**
 * Loads the most recent saved audio slice config matching any candidate key from localStorage.
 */
export const loadLocalAudioSliceConfig = (keys = []) => {
    if (!Array.isArray(keys) || keys.length === 0) return null;
    try {
        const raw = localStorage.getItem(SLICE_CONFIG_STORAGE_KEY);
        if (!raw) return null;
        const map = JSON.parse(raw);
        const hits = keys
            .map((k) => map[k])
            .filter(Boolean)
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        return hits[0] || null;
    } catch {
        return null;
    }
};

/**
 * Resolves saved fullRange & mondaiRanges against the currently loaded audio duration.
 * - Restores exact regions when the loaded audio matches the original source duration (or before decode).
 * - Automatically detects when falling back to an already-trimmed Full Audio file and shifts Mondai ranges
 *   by -fullRange.startSec while avoiding double-trimming Full Audio.
 * - Ignores mismatched full-exam ranges when loading a short single-Mondai track.
 */
export const resolveRestoredSliceRanges = ({
    savedConfig = null,
    durationSec = 0,
    ignoreSavedRegions = false,
    loadedFromTrimmedFull = false
} = {}) => {
    if (!savedConfig || ignoreSavedRegions) {
        return { fullRange: null, mondaiRanges: {}, shiftedByTrimOffset: 0, ignoredMismatch: false };
    }

    const maxSec = durationSec > 0 ? Math.ceil(durationSec) : null;
    const clamp = (val) => {
        if (typeof val !== 'number' || !Number.isFinite(val)) return null;
        const nonNeg = Math.max(0, val);
        return maxSec !== null ? Math.min(maxSec, nonNeg) : nonNeg;
    };

    const savedSrcDur = Number(savedConfig.sourceDurationSec) || 0;
    const savedFull = savedConfig.fullRange;
    const savedFullLen = savedFull && typeof savedFull.startSec === 'number' && typeof savedFull.endSec === 'number'
        ? savedFull.endSec - savedFull.startSec
        : 0;

    // Case 1: Fallback loaded an already-trimmed Full Audio (length matches fullRange instead of raw source)
    const isTrimmedMatch = Boolean(
        maxSec !== null
        && savedFull
        && savedFullLen > 0
        && (loadedFromTrimmedFull || (savedSrcDur > 0 && Math.abs(durationSec - savedSrcDur) > 3))
        && Math.abs(durationSec - savedFullLen) <= 4
    );

    if (isTrimmedMatch) {
        const offset = Math.max(0, Number(savedFull.startSec) || 0);
        const shiftedMondais = {};
        Object.entries(savedConfig.mondaiRanges || {}).forEach(([k, val]) => {
            const mNum = Number(k);
            if (!Number.isInteger(mNum) || !val) return;
            const s = typeof val.startSec === 'number' ? clamp(val.startSec - offset) : null;
            const e = typeof val.endSec === 'number' ? clamp(val.endSec - offset) : null;
            if (s !== null || e !== null) {
                shiftedMondais[mNum] = {
                    ...(s !== null ? { startSec: s } : {}),
                    ...(e !== null ? { endSec: s !== null && e < s ? s : e } : {})
                };
            }
        });
        return {
            fullRange: { startSec: 0, endSec: maxSec },
            mondaiRanges: shiftedMondais,
            shiftedByTrimOffset: offset,
            ignoredMismatch: false
        };
    }

    // Case 2: Loaded file duration wildly differs from saved source (e.g. single Mondai or unrelated audio)
    if (
        maxSec !== null
        && savedSrcDur > 0
        && Math.abs(durationSec - savedSrcDur) > Math.max(15, savedSrcDur * 0.25)
    ) {
        return { fullRange: null, mondaiRanges: {}, shiftedByTrimOffset: 0, ignoredMismatch: true };
    }

    // Case 3: Matching source file (or pre-decode display) -> restore saved ranges directly (clamped if decoded)
    let resolvedFull = null;
    if (savedFull && typeof savedFull.startSec === 'number' && typeof savedFull.endSec === 'number') {
        const s = clamp(savedFull.startSec);
        const e = clamp(savedFull.endSec);
        if (s !== null && e !== null && e > s) {
            resolvedFull = { startSec: s, endSec: e };
        }
    }

    const resolvedMondais = {};
    Object.entries(savedConfig.mondaiRanges || {}).forEach(([k, val]) => {
        const mNum = Number(k);
        if (!Number.isInteger(mNum) || !val) return;
        const s = clamp(val.startSec);
        const e = clamp(val.endSec);
        if (s !== null || e !== null) {
            resolvedMondais[mNum] = {
                ...(s !== null ? { startSec: s } : {}),
                ...(e !== null ? { endSec: s !== null && e < s ? s : e } : {})
            };
        }
    });

    return {
        fullRange: resolvedFull,
        mondaiRanges: resolvedMondais,
        shiftedByTrimOffset: 0,
        ignoredMismatch: false
    };
};
