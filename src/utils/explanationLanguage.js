/**
 * Explanation / Study Meaning Language utility.
 * Controls the language used for definitions, translations, AI-generated notes,
 * copy-paste JSON prompts, grammar explanations, and Kaiwa feedback.
 * Independent from UI display language so users can study Japanese via English
 * while keeping Vietnamese (or any other) app interface.
 */

export const EXPLANATION_LANGUAGES = {
  VI: 'vi',
  EN: 'en',
};

export const EXPLANATION_LANG_KEY = 'quizki_explanation_language';
export const EXPLANATION_LANG_EVENT = 'quizki-explanation-lang-changed';
const QUIZKI_SETTINGS_KEY = 'quizki-settings';

export const normalizeExplanationLanguage = (lang) => {
  if (typeof lang === 'string' && lang.trim().toLowerCase() === 'en') {
    return EXPLANATION_LANGUAGES.EN;
  }
  return EXPLANATION_LANGUAGES.VI;
};

export const getExplanationLanguage = () => {
  if (typeof localStorage === 'undefined') {
    return EXPLANATION_LANGUAGES.VI;
  }
  try {
    const direct = localStorage.getItem(EXPLANATION_LANG_KEY);
    if (direct === 'en' || direct === 'vi') {
      return direct;
    }
    const rawSettings = localStorage.getItem(QUIZKI_SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed?.explanationLanguage === 'en' || parsed?.explanationLanguage === 'vi') {
        return parsed.explanationLanguage;
      }
    }
  } catch {
    // ignore storage errors
  }
  return EXPLANATION_LANGUAGES.VI;
};

export const isEnglishExplanation = (langOverride = null) => {
  const effective = langOverride ? normalizeExplanationLanguage(langOverride) : getExplanationLanguage();
  return effective === EXPLANATION_LANGUAGES.EN;
};

export const setExplanationLanguage = (lang, { silent = false } = {}) => {
  const normalized = normalizeExplanationLanguage(lang);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(EXPLANATION_LANG_KEY, normalized);
      let existing = {};
      try {
        const raw = localStorage.getItem(QUIZKI_SETTINGS_KEY);
        if (raw) existing = JSON.parse(raw) || {};
      } catch {
        existing = {};
      }
      const merged = { ...existing, explanationLanguage: normalized };
      localStorage.setItem(QUIZKI_SETTINGS_KEY, JSON.stringify(merged));
      if (!silent && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(EXPLANATION_LANG_EVENT, { detail: normalized }));
        window.dispatchEvent(new CustomEvent('quizki-settings-changed', { detail: merged }));
      }
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
};

/**
 * Helper label for the active study pair badge (e.g., "JA-VI" vs "JA-EN").
 */
export const getStudyPairBadge = (targetLanguage = 'ja', langOverride = null) => {
  const src = String(targetLanguage || 'ja').toUpperCase();
  const dest = isEnglishExplanation(langOverride) ? 'EN' : 'VI';
  return `${src}-${dest}`;
};
