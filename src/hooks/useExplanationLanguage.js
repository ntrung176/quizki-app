import { useState, useEffect, useCallback } from 'react';
import {
  EXPLANATION_LANG_EVENT,
  EXPLANATION_LANG_KEY,
  getExplanationLanguage,
  setExplanationLanguage as persistExplanationLanguage,
} from '@/utils/explanationLanguage';

/**
 * React hook subscribing to Explanation / Study Meaning Language ('vi' | 'en').
 */
export function useExplanationLanguage() {
  const [explanationLanguage, setState] = useState(() => getExplanationLanguage());

  useEffect(() => {
    const syncFromStorage = () => {
      setState(getExplanationLanguage());
    };

    const handleCustom = (e) => {
      const next = e?.detail === 'en' ? 'en' : e?.detail === 'vi' ? 'vi' : getExplanationLanguage();
      setState(next);
    };

    const handleStorage = (e) => {
      if (!e.key || e.key === EXPLANATION_LANG_KEY || e.key === 'quizki-settings') {
        syncFromStorage();
      }
    };

    window.addEventListener(EXPLANATION_LANG_EVENT, handleCustom);
    window.addEventListener('quizki-settings-changed', syncFromStorage);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(EXPLANATION_LANG_EVENT, handleCustom);
      window.removeEventListener('quizki-settings-changed', syncFromStorage);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setExplanationLanguage = useCallback((lang) => {
    const normalized = persistExplanationLanguage(lang);
    setState(normalized);
    return normalized;
  }, []);

  return {
    explanationLanguage,
    isEnglishExplanation: explanationLanguage === 'en',
    setExplanationLanguage,
  };
}

export default useExplanationLanguage;
