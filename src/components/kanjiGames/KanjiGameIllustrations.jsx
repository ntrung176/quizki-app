import React from 'react';

/**
 * Crisp Duolingo-palette SVG cover artwork for the 10 Kanji Arcade Games.
 * Strictly zero purple/violet/indigo!
 */
export const KanjiGameIllustration = ({ gameId, className = 'w-full h-full' }) => {
    switch (gameId) {
        case 'kanji_slice':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#FFF1F2" />
                    <circle cx="90" cy="58" r="32" fill="#FB7185" />
                    <circle cx="90" cy="58" r="24" fill="#FFE4E6" />
                    <text x="90" y="67" textAnchor="middle" fill="#BE123C" fontSize="28" fontWeight="900">火</text>
                    <path d="M24 88 Q90 42 158 20" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
                    <path d="M28 88 Q90 44 156 22" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="142" cy="78" r="13" fill="#1E293B" />
                    <path d="M148 66 Q155 60 158 64" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
                </svg>
            );

        case 'whack_a_kanji':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#FEF3C7" />
                    <rect y="58" width="180" height="52" fill="#86EFAC" />
                    <ellipse cx="48" cy="84" rx="26" ry="10" fill="#78350F" />
                    <ellipse cx="132" cy="84" rx="26" ry="10" fill="#78350F" />
                    <path d="M30 82 C30 50 66 50 66 82 Z" fill="#D97706" />
                    <text x="48" y="75" textAnchor="middle" fill="#FFFBEB" fontSize="20" fontWeight="900">山</text>
                    <path d="M114 82 C114 44 150 44 150 82 Z" fill="#F59E0B" />
                    <text x="132" y="72" textAnchor="middle" fill="#FFFBEB" fontSize="22" fontWeight="900">木</text>
                    <rect x="86" y="16" width="32" height="18" rx="6" transform="rotate(-24 86 16)" fill="#EF4444" />
                    <rect x="74" y="28" width="10" height="32" rx="4" transform="rotate(-24 74 28)" fill="#92400E" />
                </svg>
            );

        case 'kanji_balloon':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#E0F2FE" />
                    <circle cx="52" cy="48" r="22" fill="#38BDF8" />
                    <text x="52" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">水</text>
                    <path d="M52 70 Q46 86 54 100" stroke="#0284C7" strokeWidth="2" />
                    <circle cx="102" cy="38" r="24" fill="#F43F5E" />
                    <text x="102" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="900">日</text>
                    <path d="M102 62 Q108 82 98 100" stroke="#E11D48" strokeWidth="2" />
                    <circle cx="142" cy="58" r="19" fill="#10B981" />
                    <text x="142" y="65" textAnchor="middle" fill="#FFFFFF" fontSize="19" fontWeight="900">月</text>
                    <path d="M142 77 Q138 90 144 102" stroke="#059669" strokeWidth="2" />
                </svg>
            );

        case 'kanji_memory':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#ECFDF5" />
                    <rect x="24" y="18" width="54" height="72" rx="12" fill="#10B981" stroke="#047857" strokeWidth="3" />
                    <text x="51" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="900">花</text>
                    <rect x="100" y="18" width="56" height="72" rx="12" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
                    <text x="128" y="54" textAnchor="middle" fill="#059669" fontSize="15" fontWeight="900">HOA</text>
                    <text x="128" y="72" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="700">Bông hoa</text>
                    <path d="M82 54 H96" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
                </svg>
            );

        case 'kanji_tile_connect':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#F0FDFA" />
                    <rect x="20" y="20" width="44" height="34" rx="10" fill="#14B8A6" />
                    <text x="42" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="900">森</text>
                    <rect x="116" y="20" width="44" height="34" rx="10" fill="#0EA5E9" />
                    <text x="138" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">SÂM</text>
                    <rect x="20" y="64" width="44" height="30" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
                    <text x="42" y="85" textAnchor="middle" fill="#334155" fontSize="18" fontWeight="900">林</text>
                    <rect x="116" y="64" width="44" height="30" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
                    <text x="138" y="84" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="900">LÂM</text>
                    <path d="M64 37 H116" stroke="#F59E0B" strokeWidth="4" strokeDasharray="6 4" strokeLinecap="round" />
                </svg>
            );

        case 'kanji_bomb_defuse':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#FFF7ED" />
                    <rect x="44" y="24" width="92" height="58" rx="14" fill="#1E293B" stroke="#F97316" strokeWidth="3" />
                    <rect x="58" y="34" width="64" height="24" rx="6" fill="#0F172A" />
                    <text x="90" y="51" textAnchor="middle" fill="#F43F5E" fontSize="15" fontWeight="900" fontFamily="monospace">00:08</text>
                    <path d="M22 44 H44" stroke="#10B981" strokeWidth="5" strokeLinecap="round" />
                    <path d="M22 64 H44" stroke="#0EA5E9" strokeWidth="5" strokeLinecap="round" />
                    <path d="M136 44 H158" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
                    <path d="M136 64 H158" stroke="#F43F5E" strokeWidth="5" strokeLinecap="round" />
                    <text x="90" y="74" textAnchor="middle" fill="#FDE68A" fontSize="15" fontWeight="900">電</text>
                </svg>
            );

        case 'kanji_falling':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#0F172A" />
                    <line x1="45" y1="0" x2="45" y2="110" stroke="#1E293B" strokeWidth="2" />
                    <line x1="90" y1="0" x2="90" y2="110" stroke="#1E293B" strokeWidth="2" />
                    <line x1="135" y1="0" x2="135" y2="110" stroke="#1E293B" strokeWidth="2" />
                    <rect x="52" y="26" width="32" height="36" rx="10" fill="#06B6D4" />
                    <text x="68" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="900">星</text>
                    <rect x="96" y="52" width="32" height="36" rx="10" fill="#10B981" />
                    <text x="112" y="77" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="900">空</text>
                    <rect x="8" y="42" width="30" height="32" rx="8" fill="#F59E0B" opacity="0.85" />
                    <text x="23" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900">天</text>
                </svg>
            );

        case 'kanji_millionaire':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#0F172A" />
                    <polygon points="90,14 148,46 90,78 32,46" fill="#0284C7" stroke="#FBBF24" strokeWidth="3" />
                    <text x="90" y="55" textAnchor="middle" fill="#FEF3C7" fontSize="28" fontWeight="900">金</text>
                    <rect x="24" y="84" width="58" height="16" rx="8" fill="#F59E0B" />
                    <text x="53" y="96" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="900">50:50</text>
                    <rect x="98" y="84" width="58" height="16" rx="8" fill="#10B981" />
                    <text x="127" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900">GỢI Ý</text>
                </svg>
            );

        case 'kanji_fishing':
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#BAE6FD" />
                    <rect y="36" width="180" height="74" fill="#0EA5E9" />
                    <ellipse cx="62" cy="70" rx="26" ry="15" fill="#F97316" />
                    <polygon points="36,70 22,58 22,82" fill="#EA580C" />
                    <text x="64" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900">魚</text>
                    <ellipse cx="132" cy="84" rx="22" ry="13" fill="#10B981" />
                    <polygon points="154,84 166,74 166,94" fill="#059669" />
                    <text x="130" y="89" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="900">海</text>
                    <path d="M92 0 V46 Q92 56 84 56" stroke="#FEF3C7" strokeWidth="3" fill="none" />
                </svg>
            );

        case 'kanji_runner':
        default:
            return (
                <svg viewBox="0 0 180 110" className={className} fill="none">
                    <rect width="180" height="110" fill="#D1FAE5" />
                    <polygon points="62,20 118,20 158,110 22,110" fill="#334155" />
                    <line x1="90" y1="20" x2="90" y2="110" stroke="#94A3B8" strokeWidth="2" strokeDasharray="6 6" />
                    <rect x="64" y="24" width="52" height="10" rx="4" fill="#EF4444" />
                    <rect x="72" y="34" width="6" height="24" fill="#DC2626" />
                    <rect x="102" y="34" width="6" height="24" fill="#DC2626" />
                    <text x="90" y="54" textAnchor="middle" fill="#FEF3C7" fontSize="20" fontWeight="900">道</text>
                    <circle cx="90" cy="86" r="12" fill="#0F172A" stroke="#10B981" strokeWidth="3" />
                    <rect x="82" y="81" width="16" height="5" rx="2" fill="#F43F5E" />
                </svg>
            );
    }
};
