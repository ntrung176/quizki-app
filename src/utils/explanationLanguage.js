/**
 * Explanation / Study Meaning Language utility (3-way: VI / EN / JA).
 * Controls the language used for definitions, translations, AI-generated notes,
 * copy-paste JSON prompts, grammar explanations, Writing/Speaking AI feedback, and Kaiwa.
 *
 * Supported Study Pairs:
 *   - Learning English (EN): EN → VI (Anh-Việt), EN → JA (Anh-Nhật), EN → EN (Anh-Anh)
 *   - Learning Japanese (JA): JA → VI (Nhật-Việt), JA → EN (Nhật-Anh), JA → JA (Nhật-Nhật)
 */

export const EXPLANATION_LANGUAGES = {
  VI: 'vi',
  EN: 'en',
  JA: 'ja',
};

export const EXPLANATION_LANG_KEY = 'quizki_explanation_language';
export const EXPLANATION_LANG_EVENT = 'quizki-explanation-lang-changed';
const QUIZKI_SETTINGS_KEY = 'quizki-settings';

export const normalizeExplanationLanguage = (lang) => {
  if (typeof lang === 'string') {
    const clean = lang.trim().toLowerCase();
    if (clean === 'en') return EXPLANATION_LANGUAGES.EN;
    if (clean === 'ja' || clean === 'jp') return EXPLANATION_LANGUAGES.JA;
  }
  return EXPLANATION_LANGUAGES.VI;
};

export const getExplanationLanguage = () => {
  if (typeof localStorage === 'undefined') {
    return EXPLANATION_LANGUAGES.VI;
  }
  try {
    const direct = localStorage.getItem(EXPLANATION_LANG_KEY);
    if (direct === 'en' || direct === 'vi' || direct === 'ja') {
      return direct;
    }
    const rawSettings = localStorage.getItem(QUIZKI_SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed?.explanationLanguage === 'en' || parsed?.explanationLanguage === 'vi' || parsed?.explanationLanguage === 'ja') {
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

export const isJapaneseExplanation = (langOverride = null) => {
  const effective = langOverride ? normalizeExplanationLanguage(langOverride) : getExplanationLanguage();
  return effective === EXPLANATION_LANGUAGES.JA;
};

export const isVietnameseExplanation = (langOverride = null) => {
  const effective = langOverride ? normalizeExplanationLanguage(langOverride) : getExplanationLanguage();
  return effective === EXPLANATION_LANGUAGES.VI;
};

export const getExplanationLanguageName = (langOverride = null) => {
  const effective = langOverride ? normalizeExplanationLanguage(langOverride) : getExplanationLanguage();
  if (effective === 'en') return 'English';
  if (effective === 'ja') return 'Japanese (日本語)';
  return 'Vietnamese';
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
 * Helper label for the active study pair badge (e.g., "JA → VI", "JA → EN", "JA → JA", "EN → VI", "EN → JA", "EN → EN").
 */
export const getStudyPairBadge = (targetLanguage = 'ja', langOverride = null, arrow = '→') => {
  const src = String(targetLanguage || 'ja').toUpperCase();
  const effective = langOverride ? normalizeExplanationLanguage(langOverride) : getExplanationLanguage();
  const dest = effective.toUpperCase();
  return arrow ? `${src} ${arrow} ${dest}` : `${src}-${dest}`;
};

/**
 * Ordered 3-option configuration for Settings & quick pickers (Strictly Zero Purple).
 */
export const getExplanationOptions = (isEnglishMode = false) => {
  if (isEnglishMode) {
    return [
      {
        id: 'vi',
        code: 'VI',
        shortLabel: 'EN→VI',
        label: 'Anh – Việt',
        pair: 'EN → VI',
        desc: 'Dịch nghĩa từ vựng, ví dụ, mẹo TOEIC/IELTS và chấm bài Writing/Speaking AI bằng Tiếng Việt',
        sample: 'sustainable → Bền vững, lâu dài',
        activeCls: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 border-b-emerald-600 text-emerald-900 dark:text-emerald-100',
        badgeCls: 'bg-emerald-500 text-white',
        codeBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
      },
      {
        id: 'ja',
        code: 'JP',
        shortLabel: 'EN→JA',
        label: 'Anh – Nhật',
        pair: 'EN → JA',
        desc: 'Học tiếng Anh giải nghĩa bằng Tiếng Nhật (英和辞典) — giữ vững cả 2 ngoại ngữ Anh & Nhật',
        sample: 'sustainable → 持続可能な',
        activeCls: 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 border-b-amber-600 text-amber-900 dark:text-amber-100',
        badgeCls: 'bg-amber-500 text-white',
        codeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
      },
      {
        id: 'en',
        code: 'EN',
        shortLabel: 'EN→EN',
        label: 'Anh – Anh',
        pair: 'EN → EN',
        desc: 'Giải nghĩa hoàn toàn bằng Tiếng Anh chuẩn Oxford/Cambridge & nhận xét Giám khảo AI bằng English',
        sample: 'sustainable → Able to continue long-term',
        activeCls: 'bg-sky-50 dark:bg-sky-950/30 border-sky-500 border-b-sky-600 text-sky-900 dark:text-sky-100',
        badgeCls: 'bg-sky-500 text-white',
        codeBg: 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
      }
    ];
  }

  return [
    {
      id: 'vi',
      code: 'VI',
      shortLabel: 'JA→VI',
      label: 'Nhật – Việt',
      pair: 'JA → VI',
      desc: 'Giải nghĩa, dịch ví dụ, âm Hán Việt & giải thích ngữ pháp JLPT bằng Tiếng Việt',
      sample: '経験 → Kinh nghiệm (KINH NGHIỆM)',
      activeCls: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 border-b-emerald-600 text-emerald-900 dark:text-emerald-100',
      badgeCls: 'bg-emerald-500 text-white',
      codeBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
    },
    {
      id: 'en',
      code: 'EN',
      shortLabel: 'JA→EN',
      label: 'Nhật – Anh',
      pair: 'JA → EN',
      desc: 'Học tiếng Nhật bằng Tiếng Anh: định nghĩa, dịch ví dụ, sắc thái & ngữ pháp bằng English',
      sample: '経験 → Experience',
      activeCls: 'bg-sky-50 dark:bg-sky-950/30 border-sky-500 border-b-sky-600 text-sky-900 dark:text-sky-100',
      badgeCls: 'bg-sky-500 text-white',
      codeBg: 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
    },
    {
      id: 'ja',
      code: 'JP',
      shortLabel: 'JA→JA',
      label: 'Nhật – Nhật',
      pair: 'JA → JA',
      desc: 'Giải nghĩa trực tiếp bằng Tiếng Nhật dễ hiểu (やさしい日本語 / 国語辞典) để tư duy như người bản xứ',
      sample: '経験 → 実際にやってみて知ること',
      activeCls: 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 border-b-amber-600 text-amber-900 dark:text-amber-100',
      badgeCls: 'bg-amber-500 text-white',
      codeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
    }
  ];
};
