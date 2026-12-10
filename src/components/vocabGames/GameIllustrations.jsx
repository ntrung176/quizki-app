import React from 'react';

/**
 * Handcrafted vibrant SVG scene illustrations for all 10 original classic-remake vocabulary games.
 * Strictly adheres to Duolingo color palette (emerald, sky, cyan, teal, amber, orange, rose, slate) — ZERO purple.
 */
export const GameIllustration = ({ gameId, className = 'w-24 h-16' }) => {
    switch (gameId) {
        case 'gold_miner':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#FEF3C7" />
                    <rect y="30" width="120" height="54" rx="14" fill="#92400E" />
                    <rect y="30" width="120" height="10" fill="#B45309" />
                    {/* Rail & Cart */}
                    <rect x="40" y="10" width="40" height="20" rx="6" fill="#0284C7" />
                    <circle cx="48" cy="30" r="4" fill="#334155" />
                    <circle cx="72" cy="30" r="4" fill="#334155" />
                    <circle cx="60" cy="18" r="5" fill="#FDE68A" />
                    {/* Swinging Rope & Claw */}
                    <line x1="60" y1="30" x2="74" y2="54" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M68 52 L74 60 L80 52" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    {/* Gold Nuggets */}
                    <rect x="20" y="48" width="22" height="18" rx="7" fill="#F59E0B" stroke="#FDE68A" strokeWidth="2" />
                    <rect x="74" y="54" width="26" height="20" rx="8" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="2" />
                    <polygon points="56,64 62,56 68,64 62,72" fill="#10B981" stroke="#A7F3D0" strokeWidth="1.5" />
                    <text x="87" y="68" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">金</text>
                </svg>
            );

        case 'archery_target':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#BAE6FD" />
                    <path d="M0 62 Q35 48 70 58 T120 54 L120 84 L0 84 Z" fill="#10B981" />
                    <circle cx="24" cy="20" r="8" fill="#FEF08A" />
                    {/* Bullseye Target */}
                    <circle cx="76" cy="40" r="22" fill="#F43F5E" stroke="#FFF" strokeWidth="2.5" />
                    <circle cx="76" cy="40" r="15" fill="#FFF" />
                    <circle cx="76" cy="40" r="9" fill="#F43F5E" />
                    <circle cx="76" cy="40" r="4" fill="#FBBF24" />
                    {/* Flying Arrow */}
                    <line x1="22" y1="54" x2="68" y2="41" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
                    <polygon points="72,40 62,37 64,45" fill="#0EA5E9" />
                    <path d="M18 51 L26 53 L21 59" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            );

        case 'sushi_conveyor':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#FFEDD5" />
                    {/* Conveyor Belt */}
                    <rect x="8" y="42" width="104" height="22" rx="11" fill="#334155" />
                    <rect x="14" y="47" width="92" height="12" rx="6" fill="#475569" />
                    {/* Sushi Plates */}
                    <ellipse cx="34" cy="44" rx="15" ry="6" fill="#0EA5E9" />
                    <rect x="25" y="34" width="18" height="10" rx="5" fill="#FFF" />
                    <rect x="24" y="31" width="20" height="6" rx="3" fill="#FB7185" />

                    <ellipse cx="76" cy="44" rx="16" ry="6" fill="#10B981" />
                    <rect x="66" y="33" width="20" height="11" rx="5" fill="#FFF" />
                    <rect x="65" y="30" width="22" height="6" rx="3" fill="#F59E0B" />
                    <rect x="73" y="30" width="6" height="13" fill="#1E293B" />

                    {/* Speech Bubble */}
                    <rect x="34" y="8" width="52" height="18" rx="9" fill="#FFF" stroke="#F97316" strokeWidth="2" />
                    <text x="60" y="20" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#EA580C">すし</text>
                </svg>
            );

        case 'vocab_snake':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#DCFCE7" />
                    <rect x="8" y="8" width="104" height="68" rx="12" fill="#BBF7D0" stroke="#86EFAC" strokeWidth="2" />
                    {/* Cute Emerald Snake */}
                    <path d="M22 54 H54 V34 H72" stroke="#10B981" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="76" cy="34" r="9" fill="#059669" />
                    <circle cx="79" cy="31" r="2.2" fill="#FFF" />
                    <circle cx="79" cy="37" r="2.2" fill="#FFF" />
                    <circle cx="80" cy="31" r="1" fill="#0F172A" />
                    <circle cx="80" cy="37" r="1" fill="#0F172A" />
                    {/* Red Apple */}
                    <circle cx="96" cy="54" r="10" fill="#F43F5E" />
                    <path d="M96 44 Q100 38 104 41" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
                    <text x="96" y="58" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFF">語</text>
                </svg>
            );

        case 'cannon_blast':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#E0F2FE" />
                    {/* Ocean Waves */}
                    <path d="M0 56 Q20 50 40 56 T80 56 T120 56 L120 84 L0 84 Z" fill="#0284C7" />
                    <path d="M0 66 Q20 60 40 66 T80 66 T120 66 L120 84 L0 84 Z" fill="#0369A1" />
                    {/* Cannon on Ship */}
                    <path d="M12 58 L46 58 L40 68 L18 68 Z" fill="#B45309" />
                    <rect x="24" y="42" width="22" height="10" rx="5" transform="rotate(-24 24 42)" fill="#1E293B" />
                    <circle cx="28" cy="54" r="5" fill="#F59E0B" />
                    {/* Parabolic Arc & Cannonball */}
                    <path d="M46 38 Q72 10 92 40" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 4" />
                    <circle cx="68" cy="24" r="5" fill="#0F172A" />
                    {/* Crate Target */}
                    <rect x="82" y="40" width="24" height="22" rx="5" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
                    <text x="94" y="55" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFF">砲</text>
                </svg>
            );

        case 'tower_crane':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#CCFBF1" />
                    {/* Crane Hook */}
                    <line x1="60" y1="0" x2="60" y2="18" stroke="#475569" strokeWidth="2.5" />
                    <rect x="40" y="18" width="40" height="16" rx="5" fill="#F59E0B" stroke="#D97706" strokeWidth="2" />
                    <text x="60" y="29" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFF">塔</text>
                    {/* Stacked Tower Floors */}
                    <rect x="38" y="44" width="44" height="16" rx="5" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
                    <rect x="38" y="60" width="44" height="18" rx="5" fill="#10B981" stroke="#047857" strokeWidth="2" />
                    <rect x="46" y="49" width="8" height="6" rx="1.5" fill="#E0F2FE" />
                    <rect x="66" y="49" width="8" height="6" rx="1.5" fill="#E0F2FE" />
                    <rect x="46" y="65" width="8" height="7" rx="1.5" fill="#D1FAE5" />
                    <rect x="66" y="65" width="8" height="7" rx="1.5" fill="#D1FAE5" />
                </svg>
            );

        case 'brick_breaker':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#0F172A" />
                    {/* Bricks */}
                    <rect x="12" y="12" width="28" height="13" rx="4" fill="#F43F5E" />
                    <rect x="46" y="12" width="28" height="13" rx="4" fill="#F59E0B" />
                    <rect x="80" y="12" width="28" height="13" rx="4" fill="#10B981" />
                    <rect x="24" y="29" width="32" height="13" rx="4" fill="#0EA5E9" />
                    <rect x="64" y="29" width="32" height="13" rx="4" fill="#06B6D4" />
                    {/* Glowing Ball */}
                    <circle cx="62" cy="54" r="5.5" fill="#FDE047" />
                    {/* Paddle */}
                    <rect x="38" y="68" width="44" height="8" rx="4" fill="#38BDF8" />
                </svg>
            );

        case 'train_switch':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#E0F2FE" />
                    {/* Mt Fuji */}
                    <polygon points="34,42 60,12 86,42" fill="#0284C7" />
                    <polygon points="51,22 60,12 69,22 64,25 60,22 56,25" fill="#FFF" />
                    {/* Ground & 3 Railway Tracks */}
                    <rect y="40" width="120" height="44" fill="#10B981" />
                    <polygon points="24,84 44,40 50,40 38,84" fill="#64748B" />
                    <polygon points="54,84 57,40 63,40 66,84" fill="#475569" />
                    <polygon points="82,84 70,40 76,40 96,84" fill="#64748B" />
                    {/* Sleek Shinkansen Train */}
                    <rect x="50" y="54" width="20" height="24" rx="8" fill="#FFF" stroke="#0EA5E9" strokeWidth="2.5" />
                    <rect x="54" y="59" width="12" height="6" rx="2" fill="#0284C7" />
                    <rect x="50" y="68" width="20" height="3" fill="#0EA5E9" />
                </svg>
            );

        case 'dragon_boat':
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#CFFAFE" />
                    <rect y="28" width="120" height="56" fill="#06B6D4" />
                    <path d="M8 46 Q24 42 40 46 T72 46 T104 46" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M16 68 Q32 64 48 68 T80 68 T112 68" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
                    {/* Dragon Boat */}
                    <path d="M22 52 Q60 66 96 50 L86 42 L32 42 Z" fill="#10B981" stroke="#047857" strokeWidth="2" />
                    <circle cx="92" cy="44" r="7" fill="#F59E0B" />
                    <circle cx="94" cy="42" r="1.5" fill="#FFF" />
                    {/* Finish Flag */}
                    <line x1="106" y1="14" x2="106" y2="38" stroke="#334155" strokeWidth="2.5" />
                    <rect x="106" y="14" width="10" height="8" fill="#F43F5E" />
                </svg>
            );

        case 'treasure_vault':
        default:
            return (
                <svg viewBox="0 0 120 84" className={className} fill="none">
                    <rect width="120" height="84" rx="16" fill="#FEF3C7" />
                    {/* Vault Box */}
                    <rect x="26" y="14" width="68" height="56" rx="14" fill="#0F766E" stroke="#115E59" strokeWidth="3" />
                    <rect x="34" y="22" width="52" height="40" rx="8" fill="#14B8A6" />
                    {/* Gold Safe Dial */}
                    <circle cx="60" cy="42" r="14" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
                    <circle cx="60" cy="42" r="5" fill="#78350F" />
                    <line x1="60" y1="28" x2="60" y2="34" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="60" y1="50" x2="60" y2="56" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="46" y1="42" x2="52" y2="42" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="68" y1="42" x2="74" y2="42" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
            );
    }
};

export default GameIllustration;
