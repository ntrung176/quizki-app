import React from 'react';

/**
 * ChristmasBackground Component (Đêm Giáng Sinh)
 * Pure SVG & CSS GPU-accelerated festive winter atmosphere:
 * - Deep winter pine-teal sky with subtle emerald/sky aurora glow (Dark) or frosty snow sky (Light)
 * - Soft curved fairy light garland along the upper edge
 * - Snow-capped pine hills & decorated Christmas tree silhouette with warm golden star topper
 * - Gentle deterministic snowfall respecting the global `isAnimated` toggle
 * - Strict zero-purple palette (emerald, teal, sky, amber, crimson, slate)
 */

const SNOWFLAKES = Array.from({ length: 42 }, (_, i) => {
    const x = ((i * 23.7 + 5) % 98) + 1;
    const staticY = ((i * 19.3 + 6) % 82) + 4;
    const size = i % 6 === 0 ? 5 : i % 3 === 0 ? 3.5 : 2.2;
    const opacity = 0.32 + ((i % 6) * 0.1);
    const duration = 9 + ((i % 7) * 2.1);
    const delay = -((i * 1.37) % duration);
    const driftX = (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 10);

    return { id: i, x, staticY, size, opacity, duration, delay, driftX };
});

const FAIRY_LIGHTS = [
    { x: 6, y: 14, color: '#fbbf24' },
    { x: 14, y: 24, color: '#ef4444' },
    { x: 23, y: 30, color: '#34d399' },
    { x: 32, y: 26, color: '#38bdf8' },
    { x: 41, y: 16, color: '#fbbf24' },
    { x: 50, y: 22, color: '#ef4444' },
    { x: 59, y: 29, color: '#34d399' },
    { x: 68, y: 27, color: '#fbbf24' },
    { x: 77, y: 18, color: '#38bdf8' },
    { x: 86, y: 24, color: '#ef4444' },
    { x: 94, y: 15, color: '#34d399' },
];

const ChristmasTreeSvg = ({ isDarkMode = true, isAnimated = true, opacity = 1 }) => {
    const ornaments = [
        { cx: 195, cy: 175, r: 6, fill: '#ef4444', delay: '0s' },
        { cx: 228, cy: 205, r: 5.5, fill: '#fbbf24', delay: '0.6s' },
        { cx: 168, cy: 238, r: 6.5, fill: '#38bdf8', delay: '1.1s' },
        { cx: 215, cy: 260, r: 6, fill: '#ef4444', delay: '0.3s' },
        { cx: 256, cy: 282, r: 6.5, fill: '#fbbf24', delay: '1.5s' },
        { cx: 146, cy: 310, r: 7, fill: '#fbbf24', delay: '0.9s' },
        { cx: 196, cy: 328, r: 6.5, fill: '#34d399', delay: '1.8s' },
        { cx: 248, cy: 342, r: 7, fill: '#ef4444', delay: '0.4s' },
        { cx: 286, cy: 365, r: 6, fill: '#38bdf8', delay: '1.3s' },
        { cx: 128, cy: 375, r: 6.5, fill: '#ef4444', delay: '0.8s' },
        { cx: 175, cy: 392, r: 6, fill: '#fbbf24', delay: '1.6s' },
        { cx: 230, cy: 398, r: 6.5, fill: '#38bdf8', delay: '0.2s' },
    ];

    return (
        <svg
            viewBox="0 0 420 480"
            className="w-full h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMax meet"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ opacity }}
        >
            <defs>
                <linearGradient id="xmasTreeBody" x1="50%" y1="0%" x2="50%" y2="100%">
                    <stop offset="0%" stopColor={isDarkMode ? '#10b981' : '#059669'} />
                    <stop offset="55%" stopColor={isDarkMode ? '#047857' : '#047857'} />
                    <stop offset="100%" stopColor={isDarkMode ? '#064e3b' : '#065f46'} />
                </linearGradient>
                <linearGradient id="xmasSnowCap" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.3" />
                </linearGradient>
                <radialGradient id="xmasStarGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
                    <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* Warm Star Halo */}
            <circle cx="210" cy="76" r="54" fill="url(#xmasStarGlow)" />

            {/* Tree Trunk */}
            <rect x="190" y="405" width="40" height="58" rx="6" fill={isDarkMode ? '#451a03' : '#78350f'} />

            {/* Gift Boxes beneath the tree */}
            <g>
                <rect x="122" y="424" width="46" height="36" rx="5" fill={isDarkMode ? '#dc2626' : '#ef4444'} />
                <rect x="141" y="424" width="8" height="36" fill="#fbbf24" />
                <rect x="122" y="438" width="46" height="7" fill="#fbbf24" />

                <rect x="252" y="428" width="42" height="32" rx="5" fill={isDarkMode ? '#0284c7' : '#0ea5e9'} />
                <rect x="269" y="428" width="7" height="32" fill="#f8fafc" />
                <rect x="252" y="440" width="42" height="6" fill="#f8fafc" />
            </g>

            {/* Bottom Pine Tier */}
            <path d="M 210 250 L 76 416 Q 210 434 344 416 Z" fill="url(#xmasTreeBody)" />
            <path d="M 102 384 Q 152 394 210 386 Q 268 394 318 384 L 344 416 Q 210 432 76 416 Z" fill="url(#xmasSnowCap)" opacity="0.28" />

            {/* Middle-Lower Pine Tier */}
            <path d="M 210 185 L 104 340 Q 210 356 316 340 Z" fill="url(#xmasTreeBody)" />
            <path d="M 126 314 Q 170 322 210 316 Q 254 322 294 314 L 316 340 Q 210 354 104 340 Z" fill="url(#xmasSnowCap)" opacity="0.32" />

            {/* Middle-Upper Pine Tier */}
            <path d="M 210 132 L 130 264 Q 210 278 290 264 Z" fill="url(#xmasTreeBody)" />
            <path d="M 148 242 Q 180 248 210 244 Q 242 248 272 242 L 290 264 Q 210 276 130 264 Z" fill="url(#xmasSnowCap)" opacity="0.36" />

            {/* Top Pine Tier */}
            <path d="M 210 88 L 156 192 Q 210 202 264 192 Z" fill="url(#xmasTreeBody)" />

            {/* Sweeping Golden Tinsel Garlands */}
            <path
                d="M 164 176 Q 214 198 258 178"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="6 6"
                opacity="0.75"
            />
            <path
                d="M 136 250 Q 212 278 282 244"
                stroke="#fde047"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="7 7"
                opacity="0.75"
            />
            <path
                d="M 108 330 Q 210 364 308 320"
                stroke="#fde047"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="8 8"
                opacity="0.75"
            />

            {/* Glowing Ornaments */}
            {ornaments.map((orn, idx) => (
                <circle
                    key={idx}
                    cx={orn.cx}
                    cy={orn.cy}
                    r={orn.r}
                    fill={orn.fill}
                    style={{
                        animation: isAnimated ? `pulse ${2.4 + (idx % 3) * 0.6}s ease-in-out infinite` : 'none',
                        animationDelay: isAnimated ? orn.delay : '0s',
                    }}
                />
            ))}

            {/* 5-Point Golden Star Topper */}
            <polygon
                points="210,48 218,68 239,69 222,82 228,102 210,90 192,102 198,82 181,69 202,68"
                fill="#fef08a"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    );
};

const SnowyHillsSvg = ({ isDarkMode = true }) => (
    <svg
        viewBox="0 0 1200 220"
        className="w-full h-full select-none pointer-events-none"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
    >
        {/* Distant Frosty Ridge */}
        <path
            d="M 0 140 Q 220 70 460 128 T 940 112 T 1200 135 L 1200 220 L 0 220 Z"
            fill={isDarkMode ? '#09242d' : '#cbd5e1'}
            opacity={isDarkMode ? '0.65' : '0.45'}
        />
        {/* Foreground Soft Snowdrift */}
        <path
            d="M 0 170 Q 310 120 640 165 T 1200 148 L 1200 220 L 0 220 Z"
            fill={isDarkMode ? '#0f2f38' : '#e2e8f0'}
            opacity={isDarkMode ? '0.7' : '0.65'}
        />
        {/* Snow Highlight Rim */}
        <path
            d="M 0 170 Q 310 120 640 165 T 1200 148"
            stroke={isDarkMode ? '#bae6fd' : '#ffffff'}
            strokeWidth="2.5"
            opacity={isDarkMode ? '0.22' : '0.8'}
        />
    </svg>
);

const ChristmasBackground = ({ isDarkMode = true, isAnimated = true }) => {
    return (
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
            {/* 1. Winter Night / Frosty Morning Base Gradient */}
            <div
                className={`absolute inset-0 transition-colors duration-300 ${
                    isDarkMode
                        ? 'bg-gradient-to-b from-[#041018] via-[#072028] to-[#05141c]'
                        : 'bg-gradient-to-b from-[#e0f2fe] via-[#f0f9ff] to-[#f8fafc]'
                }`}
            />

            {/* 2. Winter Northern Lights (Aurora) Glow */}
            <div
                className={`absolute -top-24 left-1/4 w-[38rem] h-64 rounded-full blur-3xl rotate-[-8deg] ${
                    isDarkMode ? 'bg-emerald-400/15' : 'bg-emerald-300/15'
                }`}
            />
            <div
                className={`absolute -top-16 right-1/4 w-[32rem] h-56 rounded-full blur-3xl rotate-[6deg] ${
                    isDarkMode ? 'bg-sky-400/15' : 'bg-sky-300/20'
                }`}
            />
            <div
                className={`absolute bottom-16 right-10 w-80 h-80 rounded-full blur-3xl ${
                    isDarkMode ? 'bg-amber-400/10' : 'bg-amber-300/15'
                }`}
            />

            {/* 3. Subtle Festive Fairy Light String across the top */}
            <svg
                viewBox="0 0 1000 56"
                className="absolute top-0 inset-x-0 w-full h-14 pointer-events-none"
                preserveAspectRatio="none"
                fill="none"
            >
                <path
                    d="M 0 10 Q 250 42 500 22 T 1000 12"
                    stroke={isDarkMode ? '#334155' : '#94a3b8'}
                    strokeWidth="1.5"
                    opacity={isDarkMode ? '0.55' : '0.4'}
                />
                {FAIRY_LIGHTS.map((light, idx) => (
                    <g key={idx}>
                        <circle
                            cx={light.x * 10}
                            cy={light.y}
                            r="9"
                            fill={light.color}
                            opacity={isDarkMode ? '0.2' : '0.16'}
                            style={{
                                animation: isAnimated ? `pulse ${2 + (idx % 4) * 0.55}s ease-in-out infinite` : 'none',
                                animationDelay: isAnimated ? `${(idx * 0.25) % 2}s` : '0s',
                            }}
                        />
                        <circle
                            cx={light.x * 10}
                            cy={light.y}
                            r="3.2"
                            fill={light.color}
                            opacity={isDarkMode ? '0.88' : '0.72'}
                        />
                    </g>
                ))}
            </svg>

            {/* 4. Snowfall Layer (Drifting when animated, serene frost sparkles when static) */}
            <div className="absolute inset-0 pointer-events-none">
                {SNOWFLAKES.map((flake) => (
                    <div
                        key={flake.id}
                        className={`absolute rounded-full ${
                            isDarkMode ? 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]' : 'bg-sky-400/70'
                        }`}
                        style={{
                            left: `${flake.x}%`,
                            top: isAnimated ? '-12px' : `${flake.staticY}%`,
                            width: `${flake.size}px`,
                            height: `${flake.size}px`,
                            opacity: isDarkMode ? flake.opacity : flake.opacity * 0.55,
                            '--snow-drift-x': `${flake.driftX}px`,
                            animation: isAnimated
                                ? `quizkiSnowfall ${flake.duration}s linear infinite`
                                : 'none',
                            animationDelay: isAnimated ? `${flake.delay}s` : '0s',
                        }}
                    />
                ))}
            </div>

            {/* 5. Distant Snowy Hills Horizon */}
            <div className="absolute bottom-0 inset-x-0 h-32 sm:h-44 pointer-events-none">
                <SnowyHillsSvg isDarkMode={isDarkMode} />
            </div>

            {/* 6. Decorated Christmas Tree Silhouette (Bottom-Right) */}
            <div className="absolute bottom-0 right-2 sm:right-12 md:right-24 w-64 sm:w-80 md:w-[380px] h-72 sm:h-96 md:h-[430px] pointer-events-none transition-opacity duration-300">
                <ChristmasTreeSvg
                    isDarkMode={isDarkMode}
                    isAnimated={isAnimated}
                    opacity={isDarkMode ? 0.5 : 0.36}
                />
            </div>

            {/* 7. Bottom Frost Mist for smooth edge grounding */}
            <div
                className={`absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t pointer-events-none ${
                    isDarkMode ? 'from-[#041018]/90 to-transparent' : 'from-[#f8fafc]/85 to-transparent'
                }`}
            />
        </div>
    );
};

export default React.memo(ChristmasBackground);
