import React from 'react';

export const renderTextWithClickableLinks = (text) => {
    if (!text || typeof text !== 'string') return text;
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, i) => {
        if (part.match(urlRegex)) {
            const href = part.startsWith('www.') ? `https://${part}` : part;
            return (
                <a
                    key={i}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-cyan-600 dark:text-cyan-400 font-bold underline hover:text-cyan-500 break-all transition-colors cursor-pointer"
                >
                    {part} 🔗
                </a>
            );
        }
        return part;
    });
};

export const KanaMenuIcon = ({ className = 'w-4.5 h-4.5' }) => (
    <span className={`${className} flex items-center justify-center font-japanese font-black text-sm leading-none select-none text-current shrink-0`}>
        あ
    </span>
);

export const IpaMenuIcon = ({ className = 'w-4.5 h-4.5' }) => (
    <span className={`${className} flex items-center justify-center font-serif font-black text-xs leading-none select-none text-current shrink-0 tracking-tighter`}>
        /ə/
    </span>
);

// Colorful Signature Themes for Navigation Items (Strictly Duolingo Palette — Zero Purple)
export const MENU_ICON_THEMES = {
    HOME: {
        color: 'text-sky-500 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-sky-950/70 border-sky-200/80 dark:border-sky-800/60'
    },
    KANA_STUDY: {
        color: 'text-rose-500 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-950/70 border-rose-200/80 dark:border-rose-800/60'
    },
    IPA_STUDY: {
        color: 'text-cyan-500 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-cyan-950/70 border-cyan-200/80 dark:border-cyan-800/60'
    },
    ENGLISH_HUB: {
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200/80 dark:border-emerald-800/60'
    },
    VOCAB_LIST: {
        color: 'text-emerald-500 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200/80 dark:border-emerald-800/60'
    },
    KANJI_STUDY: {
        color: 'text-amber-500 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200/80 dark:border-amber-800/60'
    },
    DICTIONARY: {
        color: 'text-cyan-500 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-cyan-950/70 border-cyan-200/80 dark:border-cyan-800/60'
    },
    GRAMMAR: {
        color: 'text-teal-500 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-teal-950/70 border-teal-200/80 dark:border-teal-800/60'
    },
    VIDEO_KAIWA: {
        color: 'text-rose-500 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-950/70 border-rose-200/80 dark:border-rose-800/60'
    },
    JLPT_KAIWA: {
        color: 'text-sky-500 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-sky-950/70 border-sky-200/80 dark:border-sky-800/60'
    },
    JLPT_TEST: {
        color: 'text-orange-500 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-orange-950/70 border-orange-200/80 dark:border-orange-800/60'
    },
    JAPAN_LIFE: {
        color: 'text-rose-500 dark:text-rose-400',
        bg: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200/80 dark:border-amber-800/60'
    },
    HUB: {
        color: 'text-amber-500 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200/80 dark:border-amber-800/60'
    },
    ADMIN: {
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200/80 dark:border-emerald-800/60'
    }
};
