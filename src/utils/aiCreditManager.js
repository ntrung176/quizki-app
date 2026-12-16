// --- Centralized AI Credit Economy, Anti-Cheat & Dynamic Cost Config ---
import { doc, getDoc, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, appId } from '../config/firebase';
import { showToast } from './toast';

/**
 * Custom error thrown when user does not have enough AI credits for an operation.
 */
export class InsufficientAiCreditsError extends Error {
    constructor({ featureId, cost, remaining }) {
        const msg = `Không đủ Credit AI! Tính năng này cần ${cost} Credit nhưng bạn hiện chỉ còn ${remaining} Credit. Vui lòng nạp thêm Credit AI tại mục Nâng cấp.`;
        super(msg);
        this.name = 'InsufficientAiCreditsError';
        this.code = 'INSUFFICIENT_AI_CREDITS';
        this.featureId = featureId;
        this.cost = cost;
        this.remaining = remaining;
    }
}

/**
 * Default calibrated AI Credit cost per feature.
 * Admin can override any feature's cost live via adminConfig.aiFeatureCosts.
 */
export const AI_FEATURE_CREDITS = {
    vocab_gen: {
        id: 'vocab_gen',
        cost: 1,
        label: 'Tạo thẻ từ vựng AI',
        shortLabel: 'Tạo từ vựng',
        estimateText: 'Nghĩa, Hán Việt, Furigana & câu ví dụ',
        tier: 'light'
    },
    vocab_sino_viet: {
        id: 'vocab_sino_viet',
        cost: 1,
        label: 'Hán Việt & Trọng âm AI',
        shortLabel: 'Hán Việt / Accent',
        estimateText: 'Phân tích âm Hán Việt & Pitch Accent',
        tier: 'light'
    },
    more_examples: {
        id: 'more_examples',
        cost: 1,
        label: 'Tạo thêm câu ví dụ',
        shortLabel: 'Thêm ví dụ',
        estimateText: 'Sinh câu ví dụ thực tế theo ngữ cảnh',
        tier: 'light'
    },
    sentence_translate: {
        id: 'sentence_translate',
        cost: 1,
        label: 'Dịch câu & Phân tích AI',
        shortLabel: 'Dịch câu AI',
        estimateText: 'Dịch tự nhiên, Furigana & giải thích cấu trúc',
        tier: 'light'
    },
    grammar_check: {
        id: 'grammar_check',
        cost: 1,
        label: 'AI Chấm điểm câu dịch',
        shortLabel: 'Chấm điểm ngữ pháp',
        estimateText: 'Chấm điểm chi tiết & sửa lỗi đặt câu',
        tier: 'light'
    },
    'grammar-notebook-ai': {
        id: 'grammar-notebook-ai',
        cost: 1,
        label: 'AI Soạn mẫu Sổ tay ngữ pháp',
        shortLabel: 'Soạn mẫu ngữ pháp',
        estimateText: 'Tạo nhanh 1 mẫu ngữ pháp vào sổ tay',
        tier: 'light'
    },
    grammar_gen: {
        id: 'grammar_gen',
        cost: 2,
        label: 'Tạo & Chuẩn hóa Ngữ pháp',
        shortLabel: 'Chuẩn hóa ngữ pháp',
        estimateText: 'Phân tích chuyên sâu cấu trúc & bài tập',
        tier: 'medium'
    },
    jlpt_explain: {
        id: 'jlpt_explain',
        cost: 2,
        label: 'AI Kiểm tra & Giải thích JLPT',
        shortLabel: 'Giải thích JLPT',
        estimateText: 'Xác minh đáp án & viết giải thích chi tiết',
        tier: 'medium'
    },
    kanji_format: {
        id: 'kanji_format',
        cost: 2,
        label: 'Chuẩn hóa Kanji AI',
        shortLabel: 'Chuẩn hóa Kanji',
        estimateText: 'Chuẩn hóa nghĩa & Hán Việt hàng loạt',
        tier: 'medium'
    },
    fill_example_blanks: {
        id: 'fill_example_blanks',
        cost: 2,
        label: 'AI Điền khuyết ví dụ',
        shortLabel: 'Điền khuyết AI',
        estimateText: 'Chia thể & lắp từ vựng vào câu ví dụ',
        tier: 'medium'
    },
    kaiwa_scorecard: {
        id: 'kaiwa_scorecard',
        cost: 2,
        label: 'Báo cáo chấm điểm Kaiwa',
        shortLabel: 'Báo cáo Kaiwa',
        estimateText: 'Đánh giá phản xạ, ngữ pháp & độ trôi chảy',
        tier: 'medium'
    },
    ocr_image: {
        id: 'ocr_image',
        cost: 3,
        label: 'Quét ảnh trích xuất từ vựng (OCR)',
        shortLabel: 'Quét ảnh OCR',
        estimateText: 'Nhận diện chữ Nhật/Anh từ ảnh sách',
        tier: 'heavy'
    },
    english_writing_grade: {
        id: 'english_writing_grade',
        cost: 3,
        label: 'Giám khảo AI chấm IELTS / TOEIC Writing',
        shortLabel: 'Chấm Writing AI',
        estimateText: 'Chấm 4 tiêu chí Band Score, sửa lỗi chi tiết & nâng cấp Band 8.0+',
        tier: 'heavy'
    },
    english_speaking_grade: {
        id: 'english_speaking_grade',
        cost: 3,
        label: 'Giám khảo AI chấm IELTS Speaking Mock Test',
        shortLabel: 'Chấm Speaking AI',
        estimateText: 'Chấm Band 0–9.0 cho 4 tiêu chí Fluency, Lexical, Grammar & Pronunciation',
        tier: 'heavy'
    },
    kaiwa_agent: {
        id: 'kaiwa_agent',
        cost: 3,
        label: 'Phòng Kaiwa AI (Hội thoại 1-1)',
        shortLabel: 'Kaiwa AI 1-1',
        estimateText: 'Hội thoại tương tác + sửa lỗi + giọng đọc (mỗi lượt)',
        tier: 'heavy'
    },
    'kanji-vocab-generator': {
        id: 'kanji-vocab-generator',
        cost: 3,
        label: 'AI Tạo từ vựng theo Kanji',
        shortLabel: 'Từ vựng Kanji AI',
        estimateText: 'Tổng hợp đầy đủ từ vựng Kunyomi/Onyomi',
        tier: 'heavy'
    },
    kanji_enrich: {
        id: 'kanji_enrich',
        cost: 4,
        label: 'Làm giàu dữ liệu Kanji hàng loạt',
        shortLabel: 'Enrich Kanji',
        estimateText: 'Tạo bộ thủ, mẹo nhớ & âm đọc',
        tier: 'heavy'
    },
    'grammar-notebook-batch': {
        id: 'grammar-notebook-batch',
        cost: 4,
        label: 'AI Soạn hàng loạt Sổ tay ngữ pháp',
        shortLabel: 'Soạn hàng loạt',
        estimateText: 'Tạo cả chủ đề nhiều mẫu ngữ pháp cùng lúc',
        tier: 'heavy'
    },
    pdf_ingest: {
        id: 'pdf_ingest',
        cost: 8,
        label: 'AI Phân tích tài liệu PDF',
        shortLabel: 'Phân tích PDF',
        estimateText: 'Trích xuất ngữ cảnh lớn từ tài liệu',
        tier: 'heavy'
    },
    json_import_vocab: {
        id: 'json_import_vocab',
        cost: 1,
        cardsPerUnit: 5,
        label: 'Nhập JSON từ vựng thủ công (Audio AI)',
        shortLabel: 'Nhập JSON từ vựng',
        estimateText: '1 Credit / 5 từ (rẻ hơn 80% tạo AI, bù phí tạo Audio)',
        tier: 'light'
    },
    json_import_grammar: {
        id: 'json_import_grammar',
        cost: 1,
        cardsPerUnit: 10,
        label: 'Nhập JSON sổ tay ngữ pháp',
        shortLabel: 'Nhập JSON ngữ pháp',
        estimateText: '1 Credit / 10 mẫu (rẻ hơn 90% tạo AI trong App)',
        tier: 'light'
    },
    audio_regen: {
        id: 'audio_regen',
        cost: 1,
        label: 'Tạo lại phát âm AI (Azure Neural TTS)',
        shortLabel: 'Tạo lại Audio AI',
        estimateText: 'Sinh mới giọng đọc chuẩn Tokyo Pitch Accent',
        tier: 'light'
    },
    whisper_stt: {
        id: 'whisper_stt',
        cost: 1,
        label: 'Chấm phát âm AI Whisper (dự phòng)',
        shortLabel: 'Whisper STT AI',
        estimateText: 'Chuyển giọng nói sang văn bản khi trình duyệt không hỗ trợ',
        tier: 'light'
    }
};

export const CREDIT_TABLE_IDS = [
    'vocab_gen',
    'json_import_vocab',
    'json_import_grammar',
    'audio_regen',
    'sentence_translate',
    'grammar_check',
    'more_examples',
    'grammar_gen',
    'jlpt_explain',
    'kaiwa_scorecard',
    'ocr_image',
    'kaiwa_agent',
    'grammar-notebook-batch'
];

export const EDITABLE_CREDIT_FEATURE_IDS = [
    'vocab_gen',
    'json_import_vocab',
    'json_import_grammar',
    'audio_regen',
    'whisper_stt',
    'grammar_gen',
    'vocab_sino_viet',
    'more_examples',
    'ocr_image',
    'grammar_check',
    'kaiwa_agent',
    'sentence_translate',
    'jlpt_explain',
    'kaiwa_scorecard',
    'grammar-notebook-ai',
    'grammar-notebook-batch',
    'kanji-vocab-generator'
];

export const WELCOME_AI_CREDITS = 50;
export const MAX_SINGLE_DEDUCT = 50;

export const PREMIUM_INCLUDED_CREDITS = {
    premium_1m: 100,
    premium_1y: 800,
    premium_3y: 3000
};

export const getPremiumBonusCredits = (packageId) => {
    if (packageId === 'premium_3y') return PREMIUM_INCLUDED_CREDITS.premium_3y;
    if (packageId === 'premium_1y') return PREMIUM_INCLUDED_CREDITS.premium_1y;
    if (packageId === 'premium_1m') return PREMIUM_INCLUDED_CREDITS.premium_1m;
    return 0;
};

// Strict internal state (NOT exposed on window to prevent DevTools tampering)
const DEVELOPER_ADMIN_EMAILS = ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'];
let _moderatorUids = new Set();
let _customFeatureCosts = {};
let _isSimulatingTier = false;
let _lastLocalDeduction = { userId: null, remaining: null, at: 0 };

let _creditsCache = {
    userId: null,
    remaining: 0,
    isUnlimited: false,
    initialized: false
};

const emitCreditsEvent = () => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
        new CustomEvent('quizki-ai-credits-updated', {
            detail: { ..._creditsCache, featureCostsVersion: JSON.stringify(_customFeatureCosts) }
        })
    );
};

/**
 * Sync verified adminConfig moderator UIDs into closed module state.
 */
export const syncAdminModeratorsList = (moderators = []) => {
    _moderatorUids = new Set(Array.isArray(moderators) ? moderators.filter(Boolean) : []);
};

/**
 * Sync Admin-configured AI credit costs per feature from Firestore adminConfig.
 */
export const syncDynamicFeatureCreditCosts = (customCostsMap) => {
    if (!customCostsMap || typeof customCostsMap !== 'object') return;
    const sanitized = {};
    for (const [k, v] of Object.entries(customCostsMap)) {
        const parsed = Math.floor(Number(v));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= MAX_SINGLE_DEDUCT) {
            sanitized[k] = parsed;
        }
    }
    if (JSON.stringify(sanitized) !== JSON.stringify(_customFeatureCosts)) {
        _customFeatureCosts = sanitized;
        emitCreditsEvent();
    }
};

const verifyCurrentUserIsPrivileged = () => {
    const user = auth?.currentUser;
    if (!user) return false;
    const email = (user.email || '').trim().toLowerCase();
    const envAdmin = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().replace(/^['"]|['"]$/g, '').toLowerCase();
    if ((envAdmin && email === envAdmin) || DEVELOPER_ADMIN_EMAILS.includes(email)) {
        return true;
    }
    return Boolean(user.uid && _moderatorUids.has(user.uid));
};

/**
 * Sync current authenticated user's AI credit balance into closed module cache.
 * - Guards against stale pre-snapshot values clobbering a freshly completed deduction.
 * - Supports Admin trial-tier simulation so Admin can test real credit deduction.
 */
export const syncCurrentUserCreditsCache = (userId, remaining = 0, ...rest) => {
    const options = (rest[1] && typeof rest[1] === 'object')
        ? rest[1]
        : (rest[0] && typeof rest[0] === 'object' ? rest[0] : {});
    const normalizedRemaining = Number.isFinite(Number(remaining)) ? Math.max(0, Math.floor(Number(remaining))) : 0;
    const isSimulatingTier = Boolean(options?.isSimulatingTier);
    _isSimulatingTier = isSimulatingTier;
    const verifiedUnlimited = Boolean(userId) && verifyCurrentUserIsPrivileged() && !isSimulatingTier;

    // Prevent stale re-renders (e.g. fallback WELCOME_AI_CREDITS before Firestore snapshot catches up)
    // from reverting a fresh local deduction made within the last 5 seconds.
    const now = Date.now();
    let effectiveRemaining = normalizedRemaining;
    if (
        !options?.forceServer
        && userId
        && _lastLocalDeduction.userId === userId
        && _lastLocalDeduction.remaining !== null
        && (now - _lastLocalDeduction.at) < 5000
        && normalizedRemaining > _lastLocalDeduction.remaining
    ) {
        effectiveRemaining = _lastLocalDeduction.remaining;
    }

    const changed =
        _creditsCache.userId !== (userId || null) ||
        _creditsCache.remaining !== effectiveRemaining ||
        _creditsCache.isUnlimited !== verifiedUnlimited ||
        !_creditsCache.initialized;

    _creditsCache = {
        userId: userId || null,
        remaining: effectiveRemaining,
        isUnlimited: verifiedUnlimited,
        initialized: true
    };

    if (changed) {
        emitCreditsEvent();
    }
};

export const clearCurrentUserCreditsCache = () => {
    _isSimulatingTier = false;
    _lastLocalDeduction = { userId: null, remaining: null, at: 0 };
    _creditsCache = {
        userId: null,
        remaining: 0,
        isUnlimited: false,
        initialized: false
    };
    emitCreditsEvent();
};

export const getCurrentAiCredits = () => ({ ..._creditsCache });

export const getFeatureCreditCost = (featureId) => {
    if (!featureId) return 1;
    if (Object.prototype.hasOwnProperty.call(_customFeatureCosts, featureId)) {
        return _customFeatureCosts[featureId];
    }
    return AI_FEATURE_CREDITS[featureId]?.cost ?? 1;
};

/**
 * Calculate scaled credit cost for batch manual JSON imports.
 * Cheaper than in-app AI generation because users supply their own LLM output,
 * while still covering backend Azure TTS audio & storage costs fairly.
 */
export const calculateBatchImportCreditCost = (
    itemCount,
    featureId = 'json_import_vocab',
    unitCostOverride = null
) => {
    const safeCount = Math.max(0, Math.floor(Number(itemCount) || 0));
    if (safeCount <= 0) return 0;
    const cardsPerUnit = Math.max(1, Number(AI_FEATURE_CREDITS[featureId]?.cardsPerUnit || 5));
    const unitCost = unitCostOverride !== null && unitCostOverride !== undefined
        ? Math.max(0, Math.floor(Number(unitCostOverride) || 0))
        : getFeatureCreditCost(featureId);
    if (unitCost <= 0) return 0;
    return Math.ceil(safeCount / cardsPerUnit) * unitCost;
};

export const getFeatureCreditInfo = (featureId) => {
    const base = AI_FEATURE_CREDITS[featureId] || {
        id: featureId || 'default',
        cost: 1,
        label: 'Tính năng AI',
        shortLabel: 'AI',
        estimateText: 'Tác vụ AI thông minh',
        tier: 'light'
    };
    const cost = getFeatureCreditCost(featureId);
    const tier = cost >= 3 ? 'heavy' : cost === 2 ? 'medium' : 'light';
    return { ...base, cost, tier };
};

export const getDynamicFeatureCreditTable = () => {
    return CREDIT_TABLE_IDS.map((id) => getFeatureCreditInfo(id));
};

export const getEditableAiCreditFeatures = () => {
    return EDITABLE_CREDIT_FEATURE_IDS.map((id) => getFeatureCreditInfo(id));
};

// Backwards-compatible static reference helper
export const AI_FEATURE_CREDIT_TABLE = CREDIT_TABLE_IDS.map((id) => AI_FEATURE_CREDITS[id]);

const isAdminBypassActive = () => {
    return verifyCurrentUserIsPrivileged() && !_isSimulatingTier;
};

const resolveEffectiveCost = (featureId, options = {}) => {
    if (options && options.customCost !== undefined && options.customCost !== null) {
        const parsed = Math.floor(Number(options.customCost));
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    }
    return getFeatureCreditCost(featureId);
};

/**
 * Check whether current user has sufficient AI credits for a given feature.
 */
export const canAffordFeature = (featureId, options = {}) => {
    const cost = resolveEffectiveCost(featureId, options);
    const activeUid = _creditsCache.userId || auth?.currentUser?.uid || null;

    if (!activeUid) {
        return {
            allowed: false,
            reason: 'AUTH_REQUIRED',
            cost,
            remaining: 0,
            isUnlimited: false
        };
    }

    if (isAdminBypassActive()) {
        return {
            allowed: true,
            reason: null,
            cost: 0,
            remaining: _creditsCache.remaining,
            isUnlimited: true
        };
    }

    if (cost <= 0) {
        return {
            allowed: true,
            reason: null,
            cost: 0,
            remaining: _creditsCache.remaining,
            isUnlimited: false
        };
    }

    if (_creditsCache.remaining < cost) {
        return {
            allowed: false,
            reason: 'INSUFFICIENT_CREDITS',
            cost,
            remaining: _creditsCache.remaining,
            isUnlimited: false
        };
    }

    return {
        allowed: true,
        reason: null,
        cost,
        remaining: _creditsCache.remaining,
        isUnlimited: false
    };
};

/**
 * Guard called before executing an AI network request.
 */
export const assertCanAffordAi = (featureId, options = {}) => {
    const status = canAffordFeature(featureId, options);
    if (status.allowed) return status;

    if (status.reason === 'AUTH_REQUIRED') {
        const authErr = new Error('Vui lòng đăng nhập tài khoản để sử dụng tính năng AI.');
        showToast(authErr.message, 'warning');
        throw authErr;
    }

    const err = new InsufficientAiCreditsError({
        featureId,
        cost: status.cost,
        remaining: status.remaining
    });

    if (typeof window !== 'undefined') {
        window.dispatchEvent(
            new CustomEvent('quizki-insufficient-credits', {
                detail: { featureId, cost: status.cost, remaining: status.remaining }
            })
        );
    }

    showToast(err.message, 'warning');
    throw err;
};

/**
 * Atomically deduct credits AFTER a successful AI response (or validated batch import).
 * Supports multi-credit totals via sequential <= MAX_SINGLE_DEDUCT (50) atomic chunks
 * so Firestore security rules are strictly honored.
 */
export const consumeAiCredits = async (featureId, options = {}) => {
    const activeUid = auth?.currentUser?.uid || _creditsCache.userId || null;
    if (!activeUid || isAdminBypassActive()) {
        return _creditsCache.remaining;
    }

    const cost = resolveEffectiveCost(featureId, options);
    if (cost <= 0) {
        return _creditsCache.remaining;
    }

    const prevRemaining = _creditsCache.initialized ? _creditsCache.remaining : WELCOME_AI_CREDITS;
    const optimisticNext = Math.max(0, prevRemaining - cost);

    _lastLocalDeduction = { userId: activeUid, remaining: optimisticNext, at: Date.now() };
    _creditsCache = {
        ..._creditsCache,
        userId: activeUid,
        remaining: optimisticNext,
        isUnlimited: false,
        initialized: true
    };
    emitCreditsEvent();

    if (!db || !appId) {
        return optimisticNext;
    }

    const profileRef = doc(db, `artifacts/${appId}/users/${activeUid}/settings/profile`);

    // Step 1: Ensure profile doc & numeric aiCreditsRemaining field exist first
    // (required by Firestore security rules before rule 2b's atomic decrement update)
    try {
        const preSnap = await getDoc(profileRef);
        if (!preSnap.exists()) {
            await setDoc(profileRef, { aiCreditsRemaining: WELCOME_AI_CREDITS });
        } else {
            const preData = preSnap.data() || {};
            if (preData.aiCreditsRemaining === undefined || preData.aiCreditsRemaining === null) {
                await updateDoc(profileRef, { aiCreditsRemaining: WELCOME_AI_CREDITS });
            }
        }
    } catch (initErr) {
        console.warn('[AI Credits] Profile init step warning:', initErr?.message || initErr);
    }

    // Step 2: Atomic Firestore transaction(s), chunked <= MAX_SINGLE_DEDUCT (50)
    const deductSingleChunk = async (chunkCost) => {
        try {
            return await runTransaction(db, async (tx) => {
                const snap = await tx.get(profileRef);
                if (!snap.exists()) {
                    const startVal = Math.max(0, WELCOME_AI_CREDITS - Math.min(chunkCost, MAX_SINGLE_DEDUCT));
                    tx.set(profileRef, { aiCreditsRemaining: startVal });
                    return startVal;
                }

                const data = snap.data() || {};
                const rawCurrent = data.aiCreditsRemaining;
                const serverCurrent = typeof rawCurrent === 'number' && Number.isFinite(rawCurrent)
                    ? Math.floor(rawCurrent)
                    : WELCOME_AI_CREDITS;

                if (serverCurrent <= 0) {
                    return 0;
                }

                const actualDeduct = Math.min(serverCurrent, Math.min(chunkCost, MAX_SINGLE_DEDUCT));
                const nextValue = Math.max(0, Math.floor(serverCurrent - actualDeduct));
                if (actualDeduct > 0 && nextValue < serverCurrent) {
                    tx.update(profileRef, { aiCreditsRemaining: nextValue });
                }
                return nextValue;
            });
        } catch (txError) {
            console.warn('[AI Credits] Transaction retry fallback:', txError?.message || txError);
            let serverBalanceOnError = null;
            try {
                const freshSnap = await getDoc(profileRef);
                if (freshSnap.exists()) {
                    const rawCur = freshSnap.data()?.aiCreditsRemaining;
                    const cur = typeof rawCur === 'number' && Number.isFinite(rawCur)
                        ? Math.floor(rawCur)
                        : WELCOME_AI_CREDITS;
                    serverBalanceOnError = cur;
                    const actualDeduct = Math.min(cur, Math.min(chunkCost, MAX_SINGLE_DEDUCT));
                    const nextVal = Math.max(0, Math.floor(cur - actualDeduct));
                    if (actualDeduct > 0 && nextVal < cur) {
                        await updateDoc(profileRef, { aiCreditsRemaining: nextVal });
                        return nextVal;
                    }
                    return cur;
                }
            } catch (fallbackErr) {
                const isPermDenied = fallbackErr?.code === 'permission-denied' || txError?.code === 'permission-denied';
                if (isPermDenied) {
                    console.error(
                        '[AI Credits] Firestore từ chối trừ Credit (permission-denied). Vui lòng Publish file firestore.rules mới lên Firebase Console (Firestore Database → Rules).',
                        fallbackErr?.message || fallbackErr
                    );
                    if (typeof serverBalanceOnError === 'number') {
                        _lastLocalDeduction = { userId: null, remaining: null, at: 0 };
                        _creditsCache = {
                            ..._creditsCache,
                            userId: activeUid,
                            remaining: serverBalanceOnError,
                            isUnlimited: false,
                            initialized: true
                        };
                        emitCreditsEvent();
                        return serverBalanceOnError;
                    }
                } else {
                    console.error('[AI Credits] Fallback deduction failed:', fallbackErr?.message || fallbackErr);
                }
            }
            return null;
        }
    };

    let remainingToDeduct = cost;
    let latestCommitted = null;
    while (remainingToDeduct > 0) {
        const chunk = Math.min(remainingToDeduct, MAX_SINGLE_DEDUCT);
        const committed = await deductSingleChunk(chunk);
        if (committed === null) {
            return optimisticNext;
        }
        latestCommitted = committed;
        remainingToDeduct -= chunk;
        if (latestCommitted <= 0) break;
    }

    if (latestCommitted !== null) {
        _lastLocalDeduction = { userId: activeUid, remaining: latestCommitted, at: Date.now() };
        _creditsCache = {
            ..._creditsCache,
            userId: activeUid,
            remaining: latestCommitted,
            isUnlimited: false,
            initialized: true
        };
        emitCreditsEvent();
        return latestCommitted;
    }
    return optimisticNext;
};
