/**
 * Lazy-loaded KANJIDIC2 English meanings for all 2,443 JLPT N5–N1 Kanji.
 * Loaded strictly on demand when the user selects English explanation mode (JA → EN),
 * adding 0 KB to the initial JS bundle.
 */

import { useState, useEffect } from 'react';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';

let cachedMap = null;
let loadPromise = null;

export const loadKanjiEnglishMeanings = async () => {
    if (cachedMap) return cachedMap;
    if (loadPromise) return loadPromise;

    const base = (import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
    const url = `${base.replace(/\/$/, '')}/data/kanji_meanings_en.json?v=20261217`;

    loadPromise = fetch(url)
        .then(res => (res.ok ? res.json() : {}))
        .then(data => {
            cachedMap = data || {};
            return cachedMap;
        })
        .catch(() => {
            loadPromise = null;
            return {};
        });

    return loadPromise;
};

export const getKanjiEnglishMeaningSync = (char) => {
    if (!cachedMap || !char) return '';
    return cachedMap[String(char).trim()] || '';
};

/**
 * React hook returning a resolver `getKanjiMeaning(kanjiObjOrChar, fallbackVi)`
 * that automatically switches to KANJIDIC2 English meanings when JA → EN is active.
 */
export const useKanjiMeaningResolver = () => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [enMap, setEnMap] = useState(() => cachedMap);

    useEffect(() => {
        if (!isEnglishExplanation || enMap) return;
        let active = true;
        loadKanjiEnglishMeanings().then(map => {
            if (active) setEnMap(map);
        });
        return () => { active = false; };
    }, [isEnglishExplanation, enMap]);

    const resolveKanjiMeaning = (charOrObj, fallbackVi = '') => {
        const ch = typeof charOrObj === 'string'
            ? charOrObj.trim()
            : String(charOrObj?.character || charOrObj?.literal || charOrObj?.kanji || '').trim();
        const vi = fallbackVi || (typeof charOrObj === 'object' ? (charOrObj?.meaning || charOrObj?.meaningVi || '') : '');

        if (isEnglishExplanation) {
            const en = (typeof charOrObj === 'object' && charOrObj?.meaningEn) || enMap?.[ch] || '';
            if (en) return en;
        }
        return vi;
    };

    return {
        resolveKanjiMeaning,
        isEnglishExplanation,
        isJapaneseExplanation,
        kanjiEnMap: enMap
    };
};
