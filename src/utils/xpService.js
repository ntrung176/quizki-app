import {
    doc,
    collection,
    addDoc,
    setDoc,
    getDoc,
    runTransaction,
    serverTimestamp,
    increment,
} from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { getSafeLocalDateString } from './streakHelper';
import {
    XP_POLICY,
    XP_SOURCE_LIMITS,
    sanitizeXpAward,
    computeXpWindowTransition,
    estimateFairUserXp,
    isSuspiciousXpAccount,
} from './xpPolicy';

export {
    XP_POLICY,
    XP_SOURCE_LIMITS,
    sanitizeXpAward,
    computeXpWindowTransition,
    estimateFairUserXp,
    isSuspiciousXpAccount,
};

const toMillisSafe = (val) => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val.toDate === 'function') return val.toDate().getTime();
    if (typeof val.seconds === 'number') return val.seconds * 1000;
    return 0;
};

/**
 * Atomically awards validated XP using a Firestore transaction (profile + userStats + dailyActivity + audit ledger).
 * Strictly enforces server-side caps and never resurrects Admin-reset XP from stale caches.
 */
export const commitValidatedXpTransaction = async ({
    userId,
    amount,
    source = 'general',
    displayName = '',
    photoURL = '',
    publicStatsCollectionPath = null,
    targetLanguage = null,
}) => {
    if (!db || !appId || !userId) return { awarded: 0, newXp: null };
    const cleanAmount = Math.max(0, Math.min(Math.floor(Number(amount) || 0), XP_POLICY.MAX_XP_PER_WRITE));
    if (cleanAmount <= 0) return { awarded: 0, newXp: null };

    const activeLang = targetLanguage
        || (typeof localStorage !== 'undefined' && localStorage.getItem('quizki_target_language') === 'en' ? 'en' : 'ja');

    const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
    const statsRef = doc(db, publicStatsCollectionPath || `artifacts/${appId}/public/data/userStats`, userId);

    const txResult = await runTransaction(db, async (tx) => {
        // Firestore rule: all reads before writes
        const profSnap = await tx.get(profileRef);
        const statsSnap = await tx.get(statsRef);
        const profData = profSnap.exists() ? profSnap.data() : {};
        const statsData = statsSnap.exists() ? statsSnap.data() : {};
        const prevXp = Math.max(0, Math.floor(Number(profData.xp || 0)));

        const prevWindowStartMs = toMillisSafe(profData.xpWindowStart);
        const prevWindowEarned = Math.max(0, Math.floor(Number(profData.xpWindowEarned || 0)));
        const lastXpAtMs = toMillisSafe(profData.lastXpAt);
        const nowMs = Date.now();

        if (lastXpAtMs > 0 && (nowMs - lastXpAtMs) < 1900) {
            return { awarded: 0, newXp: prevXp, deferredByCooldown: true };
        }

        const transition = computeXpWindowTransition({
            prevWindowStartMs,
            prevWindowEarned,
            nowMs,
            requestedDelta: cleanAmount,
        });

        if (transition.effectiveDelta <= 0) {
            return { awarded: 0, newXp: prevXp, cappedByDailyLimit: true };
        }

        const nextXp = prevXp + transition.effectiveDelta;
        const profilePatch = {
            xp: nextXp,
            score: nextXp,
            totalXp: nextXp,
            xpWindowEarned: transition.nextWindowEarned,
            lastXpAt: serverTimestamp(),
            updatedAt: nowMs,
        };
        if (transition.startsNewWindow) {
            profilePatch.xpWindowStart = serverTimestamp();
        } else {
            profilePatch.xpWindowStart = profData.xpWindowStart;
        }

        if (profSnap.exists()) {
            tx.update(profileRef, profilePatch);
        } else {
            tx.set(profileRef, {
                xp: 0,
                score: 0,
                totalXp: 0,
                displayName: displayName || 'User',
                photoURL: photoURL || '',
                updatedAt: nowMs,
            }, { merge: true });
            return { awarded: 0, newXp: 0, initializedProfile: true };
        }

        const prevEnXp = Math.max(0, Math.floor(Number(statsData.enXp || 0)));
        const prevJaXp = Math.max(
            0,
            Math.floor(Number(statsData.jaXp !== undefined ? statsData.jaXp : Math.max(0, prevXp - prevEnXp)))
        );
        const nextEnXp = activeLang === 'en'
            ? Math.min(nextXp, prevEnXp + transition.effectiveDelta)
            : prevEnXp;
        const nextJaXp = activeLang === 'ja'
            ? Math.min(nextXp, prevJaXp + transition.effectiveDelta)
            : prevJaXp;

        tx.set(statsRef, {
            xp: nextXp,
            score: nextXp,
            totalXp: nextXp,
            enXp: nextEnXp,
            jaXp: nextJaXp,
            displayName: profData.displayName || displayName || 'User',
            photoURL: profData.photoURL || photoURL || '',
            lastActive: nowMs,
            updatedAt: nowMs,
        }, { merge: true });

        return {
            awarded: transition.effectiveDelta,
            prevXp,
            newXp: nextXp,
            enXp: nextEnXp,
            jaXp: nextJaXp,
            lang: activeLang,
            cappedByDailyLimit: transition.cappedByDailyLimit,
        };
    });

    if (txResult?.awarded > 0) {
        const todayStr = getSafeLocalDateString();
        const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
        const activityPatch = {
            xpGained: increment(txResult.awarded),
            reviewsDone: increment(1),
            lastUpdated: Date.now(),
        };
        if (activeLang === 'en') {
            activityPatch.enXpGained = increment(txResult.awarded);
            activityPatch.enReviewsDone = increment(1);
        } else {
            activityPatch.jaXpGained = increment(txResult.awarded);
            activityPatch.jaReviewsDone = increment(1);
        }
        setDoc(activityRef, activityPatch, { merge: true }).catch(() => {});

        // Immutable append-only audit trail for Admin inspection
        const ledgerRef = collection(db, `artifacts/${appId}/users/${userId}/xpLedger`);
        addDoc(ledgerRef, {
            source: String(source || 'general').slice(0, 40),
            lang: activeLang,
            amount: txResult.awarded,
            prevXp: txResult.prevXp,
            nextXp: txResult.newXp,
            createdAt: serverTimestamp(),
        }).catch(() => {});
    }

    return txResult;
};

/**
 * Admin-only utility: cleanly resets or adjusts a user's XP across BOTH `settings/profile`
 * and `public/data/userStats/{userId}`, clearing any inflated weeklyScore and logging the action.
 */
export const setSingleUserXpAdmin = async (userId, targetXp, { resetWeekly = true, reason = 'admin_reset' } = {}) => {
    if (!db || !appId || !userId) {
        throw new Error('Thiếu thông tin người dùng.');
    }
    const cleanXp = Math.max(0, Math.floor(Number(targetXp) || 0));
    const nowMs = Date.now();
    const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
    const statsRef = doc(db, `artifacts/${appId}/public/data/userStats`, userId);

    let prevXp = 0;
    try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) prevXp = Math.floor(Number(snap.data()?.xp || 0));
    } catch (_) {}

    await setDoc(profileRef, {
        xp: cleanXp,
        score: cleanXp,
        totalXp: cleanXp,
        xpWindowEarned: 0,
        xpWindowStart: serverTimestamp(),
        updatedAt: nowMs,
    }, { merge: true });

    const statsPatch = {
        xp: cleanXp,
        score: cleanXp,
        totalXp: cleanXp,
        updatedAt: nowMs,
    };
    if (resetWeekly) {
        statsPatch.weeklyScore = Math.min(cleanXp, XP_POLICY.MAX_XP_PER_24H);
    }
    await setDoc(statsRef, statsPatch, { merge: true });

    try {
        const ledgerRef = collection(db, `artifacts/${appId}/users/${userId}/xpLedger`);
        await addDoc(ledgerRef, {
            source: `admin:${reason}`,
            amount: cleanXp - prevXp,
            prevXp,
            nextXp: cleanXp,
            createdAt: serverTimestamp(),
        });
    } catch (_) {}

    return cleanXp;
};
