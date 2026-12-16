/**
 * Language-scoped Leaderboard & Activity Statistics Helper
 * Keeps English (TOEIC/IELTS) and Japanese (JLPT/Kanji) leaderboard metrics
 * strictly separated so Japanese stats never pollute the English leaderboard and vice versa.
 */

import { isEnglishCard } from './englishVocab';
import { isVocabCardMastered } from './srs';
import { getSafeLocalDateString } from './streakHelper';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const getDateOffsetStr = (daysAgo = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return getSafeLocalDateString(d);
};

/**
 * Splits a user's vocabulary collection cleanly into English cards and Japanese cards.
 */
export const splitCardsByLanguage = (allCards = []) => {
    const enCards = [];
    const jaCards = [];
    (allCards || []).forEach((card) => {
        if (!card) return;
        if (isEnglishCard(card, true) && (
            card.targetLanguage === 'en'
            || (typeof card.ipa === 'string' && card.ipa.trim() !== '')
            || (card.targetLanguage !== 'ja' && /[a-zA-Z]/.test(String(card.front || card.word || '')))
        )) {
            enCards.push(card);
        } else {
            jaCards.push(card);
        }
    });
    return {
        enCards,
        jaCards,
        enTotalCards: enCards.length,
        enMastered: enCards.filter((c) => isVocabCardMastered(c)).length,
        jaTotalCards: jaCards.length,
        jaMastered: jaCards.filter((c) => isVocabCardMastered(c)).length,
    };
};

/**
 * Computes English Grammar SRS mastery statistics.
 */
export const computeEnglishGrammarStats = (srsMap = {}) => {
    const entries = Object.values(srsMap || {}).filter(Boolean);
    const total = entries.length;
    const mastered = entries.filter((item) => (
        Number(item.interval || 0) >= 21 || Number(item.reps || 0) >= 3
    )).length;
    return { total, mastered };
};

/**
 * Computes honest English-only weekly score & consecutive streak from
 * English dailyActivity fields, English vocab cards, and English grammar SRS.
 */
export const computeEnglishActivityStats = ({
    dailyActivityLogs = [],
    enCards = [],
    enGrammarSrsMap = {},
    savedEnStreak = 0,
    savedEnLastStudyDate = null,
}) => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const cutoffStr = getSafeLocalDateString(sevenDaysAgo);

    const last7 = (dailyActivityLogs || []).filter((l) => l && l.id && String(l.id) >= cutoffStr);

    const enAddedLast7Days = last7.reduce((s, l) => s + (Number(l.enWordsAdded) || 0), 0);
    const enReviewsLast7Days = last7.reduce(
        (s, l) => s + (Number(l.enReviewsDone) || 0) + (Number(l.enGrammarReviewsDone) || 0),
        0
    );
    const enXpGainedLast7Days = last7.reduce((s, l) => s + (Number(l.enXpGained) || 0), 0);
    const enActiveDaysLast7Days = last7.filter((l) => (
        (Number(l.enWordsAdded) || 0) > 0
        || (Number(l.enReviewsDone) || 0) > 0
        || (Number(l.enGrammarReviewsDone) || 0) > 0
        || (Number(l.enXpGained) || 0) > 0
    )).length;

    const formulaScore = (enReviewsLast7Days * 4) + (enAddedLast7Days * 3) + (enActiveDaysLast7Days * 15);
    const enWeeklyScore = Math.min(21000, Math.max(enXpGainedLast7Days, formulaScore));

    // Collect strictly English study dates
    const activeDates = new Set();
    (dailyActivityLogs || []).forEach((l) => {
        if (!l) return;
        const hasEnActivity = (
            (Number(l.enWordsAdded) || 0) > 0
            || (Number(l.enReviewsDone) || 0) > 0
            || (Number(l.enGrammarReviewsDone) || 0) > 0
            || (Number(l.enXpGained) || 0) > 0
        );
        if (!hasEnActivity) return;
        const dateStr = (typeof l.id === 'string' && ISO_DATE_RE.test(l.id))
            ? l.id
            : getSafeLocalDateString(l.date || l.lastUpdated);
        if (dateStr) activeDates.add(dateStr);
    });

    (enCards || []).forEach((c) => {
        if (!c) return;
        const d1 = getSafeLocalDateString(c.lastReviewed || c.lastStudied);
        if (d1) activeDates.add(d1);
        const d2 = getSafeLocalDateString(c.createdAt);
        if (d2) activeDates.add(d2);
    });

    Object.values(enGrammarSrsMap || {}).forEach((item) => {
        if (!item) return;
        const d1 = getSafeLocalDateString(item.lastReviewed);
        if (d1) activeDates.add(d1);
        const d2 = getSafeLocalDateString(item.addedAt);
        if (d2) activeDates.add(d2);
    });

    const todayStr = getDateOffsetStr(0);
    const yesterdayStr = getDateOffsetStr(1);

    let computedStreak = 0;
    if (activeDates.has(todayStr) || activeDates.has(yesterdayStr)) {
        const startOffset = activeDates.has(todayStr) ? 0 : 1;
        for (let offset = startOffset; offset < 3650; offset++) {
            if (activeDates.has(getDateOffsetStr(offset))) {
                computedStreak++;
            } else {
                break;
            }
        }
    }

    let latestDate = null;
    activeDates.forEach((d) => {
        if (!latestDate || d > latestDate) latestDate = d;
    });

    const cleanSavedStreak = Math.max(0, Math.floor(Number(savedEnStreak) || 0));
    const savedAnchorValid = Boolean(
        cleanSavedStreak > 0
        && typeof savedEnLastStudyDate === 'string'
        && (savedEnLastStudyDate === todayStr || savedEnLastStudyDate === yesterdayStr)
    );
    const enStreak = savedAnchorValid
        ? Math.max(computedStreak, cleanSavedStreak)
        : computedStreak;

    const enLastStudyDate = latestDate || (enStreak > 0 ? savedEnLastStudyDate : null);

    return {
        enAddedLast7Days,
        enReviewsLast7Days,
        enXpGainedLast7Days,
        enActiveDaysLast7Days,
        enWeeklyScore,
        enStreak,
        enLastStudyDate,
    };
};

/**
 * Validates a public user's stored English streak so expired streaks decay honestly to 0.
 */
export const getEffectivePublicEnglishStreak = (u) => {
    if (!u) return 0;
    const raw = Math.max(0, Math.floor(Number(u.enStreak) || 0));
    if (raw === 0) return 0;
    const lastDate = typeof u.enLastStudyDate === 'string' ? u.enLastStudyDate : null;
    if (!lastDate || !ISO_DATE_RE.test(lastDate)) return 0;
    const todayStr = getDateOffsetStr(0);
    const yesterdayStr = getDateOffsetStr(1);
    return (lastDate === todayStr || lastDate === yesterdayStr) ? raw : 0;
};
