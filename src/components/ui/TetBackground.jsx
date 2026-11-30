import React from 'react';

/**
 * TetBackground Component (Tết Nguyên Đán)
 * Pure SVG & CSS GPU-accelerated Lunar New Year atmosphere:
 * - Warm lacquer crimson-gold night sky (Dark) or spring cream-blossom morning sky (Light)
 * - Hanging traditional red silk lanterns with golden tassels gently swaying
 * - Blooming golden Apricot (Hoa Mai) & Peach (Hoa Đào) blossom branch framing bottom-right
 * - Drifting golden & rose blossom petals + distant golden firework sparkles respecting `isAnimated`
 * - Strict zero-purple palette (crimson, rose, amber, gold, warm wood, cream)
 */

const BLOSSOM_PETALS = Array.from({ length: 32 }, (_, i) => {
    const x = ((i * 29.3 + 4) % 96) + 2;
    const staticY = ((i * 21.7 + 10) % 78) + 6;
    const isMai = i % 2 === 0; // Alternate golden Hoa Mai & soft pink Hoa Đào
    const size = i % 5 === 0 ? 9 : i % 3 === 0 ? 7 : 5.5;
    const opacity = 0.35 + ((i % 5) * 0.1);
    const duration = 11 + ((i % 6) * 2.4);
    const delay = -((i * 1.65) % duration);
    const driftX = (i % 3 === 0 ? -1 : 1) * (26 + (i % 4) * 14);
    const rot = (i * 47) % 360;

    return { id: i, x, staticY, isMai, size, opacity, duration, delay, driftX, rot };
});

const FIREWORK_BURSTS = [
    { left: '22%', top: '18%', size: 78, color: '#fcd34d', delay: '0s', duration: '3.6s' },
    { left: '68%', top: '14%', size: 64, color: '#fb7185', delay: '1.2s', duration: '4.1s' },
    { left: '46%', top: '26%', size: 52, color: '#fbbf24', delay: '2.1s', duration: '3.8s' },
];

const TetLanternSvg = ({
    cordLength = 42,
    scale = 1,
    character = '福',
    isDarkMode = true,
    isAnimated = true,
    delay = '0s',
}) => (
    <div
        className="origin-top pointer-events-none"
        style={{
            animation: isAnimated ? 'quizkiLanternSway 4.8s ease-in-out infinite' : 'none',
            animationDelay: isAnimated ? delay : '0s',
        }}
    >
        <svg
            width={Math.round(84 * scale)}
            height={Math.round((cordLength + 126) * scale)}
            viewBox={`0 0 84 ${cordLength + 126}`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <radialGradient id={`lanternBody_${character}_${cordLength}`} cx="45%" cy="40%" r="58%">
                    <stop offset="0%" stopColor="#f97316" />
                    <stop offset="45%" stopColor="#dc2626" />
                    <stop offset="100%" stopColor="#7f1d1d" />
                </radialGradient>
            </defs>

            {/* Hanging Gold Cord */}
            <line
                x1="42"
                y1="0"
                x2="42"
                y2={cordLength}
                stroke="#f59e0b"
                strokeWidth="2.5"
            />

            <g transform={`translate(0, ${cordLength})`}>
                {/* Soft Warm Lantern Glow */}
                <circle
                    cx="42"
                    cy="42"
                    r="40"
                    fill="#f59e0b"
                    opacity={isDarkMode ? '0.2' : '0.14'}
                />

                {/* Top Gold Cap */}
                <rect x="28" y="4" width="28" height="8" rx="3" fill="#f59e0b" />
                <rect x="31" y="2" width="22" height="4" rx="2" fill="#fde047" />

                {/* Red Silk Lantern Body */}
                <ellipse
                    cx="42"
                    cy="42"
                    rx="30"
                    ry="32"
                    fill={`url(#lanternBody_${character}_${cordLength})`}
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                />
                {/* Silk Ribs */}
                <ellipse cx="42" cy="42" rx="18" ry="31" stroke="#fbbf24" strokeWidth="1" opacity="0.45" />
                <ellipse cx="42" cy="42" rx="8" ry="31" stroke="#fbbf24" strokeWidth="1" opacity="0.35" />

                {/* Gold Diamond Medallion */}
                <polygon points="42,26 56,42 42,58 28,42" fill="#b45309" stroke="#fde047" strokeWidth="1.2" opacity="0.92" />
                <text
                    x="42"
                    y="47"
                    textAnchor="middle"
                    fill="#fef08a"
                    fontSize="14"
                    fontWeight="bold"
                    fontFamily="serif"
                >
                    {character}
                </text>

                {/* Bottom Gold Cap */}
                <rect x="29" y="72" width="26" height="8" rx="3" fill="#f59e0b" />

                {/* Gold & Crimson Tassel */}
                <line x1="42" y1="80" x2="42" y2="92" stroke="#fbbf24" strokeWidth="2.5" />
                <circle cx="42" cy="92" r="3.5" fill="#fde047" />
                <line x1="38" y1="95" x2="35" y2="118" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                <line x1="42" y1="95" x2="42" y2="122" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="46" y1="95" x2="49" y2="118" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
            </g>
        </svg>
    </div>
);

const BlossomFlower = ({ cx, cy, r = 12, isMai = true }) => {
    const petalColor = isMai ? '#fbbf24' : '#fda4af';
    const centerColor = isMai ? '#b45309' : '#e11d48';
    const angles = [0, 72, 144, 216, 288];
    return (
        <g transform={`translate(${cx}, ${cy})`}>
            {angles.map((angle) => (
                <ellipse
                    key={angle}
                    cx="0"
                    cy={-r * 0.62}
                    rx={r * 0.42}
                    ry={r * 0.58}
                    fill={petalColor}
                    transform={`rotate(${angle})`}
                    opacity="0.92"
                />
            ))}
            <circle cx="0" cy="0" r={r * 0.25} fill={centerColor} />
            <circle cx={-r * 0.14} cy={-r * 0.12} r={r * 0.08} fill="#fef08a" />
            <circle cx={r * 0.14} cy={-r * 0.08} r={r * 0.08} fill="#fef08a" />
        </g>
    );
};

const TetBlossomBranchSvg = ({ isDarkMode = true, opacity = 1 }) => (
    <svg
        viewBox="0 0 460 380"
        className="w-full h-full select-none pointer-events-none"
        preserveAspectRatio="xMaxYMax meet"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ opacity }}
    >
        {/* Main Sweeping Branch */}
        <path
            d="M 460 360 Q 370 295 280 265 Q 205 240 120 198 Q 74 176 34 148"
            stroke={isDarkMode ? '#5c2d16' : '#78350f'}
            strokeWidth="12"
            strokeLinecap="round"
        />
        {/* Secondary Upper Twigs */}
        <path
            d="M 332 280 Q 315 215 274 150 Q 254 120 226 98"
            stroke={isDarkMode ? '#5c2d16' : '#78350f'}
            strokeWidth="7.5"
            strokeLinecap="round"
        />
        <path
            d="M 218 242 Q 194 185 156 142"
            stroke={isDarkMode ? '#5c2d16' : '#78350f'}
            strokeWidth="6"
            strokeLinecap="round"
        />
        <path
            d="M 294 268 Q 254 294 214 316"
            stroke={isDarkMode ? '#5c2d16' : '#78350f'}
            strokeWidth="5.5"
            strokeLinecap="round"
        />
        <path
            d="M 390 315 Q 368 250 388 188"
            stroke={isDarkMode ? '#5c2d16' : '#78350f'}
            strokeWidth="6.5"
            strokeLinecap="round"
        />

        {/* Fresh Spring Emerald Leaf Buds */}
        <ellipse cx="145" cy="186" rx="10" ry="4.5" fill="#10b981" transform="rotate(-32 145 186)" opacity="0.75" />
        <ellipse cx="268" cy="196" rx="11" ry="4.5" fill="#10b981" transform="rotate(24 268 196)" opacity="0.75" />
        <ellipse cx="356" cy="240" rx="10" ry="4.5" fill="#10b981" transform="rotate(-48 356 240)" opacity="0.75" />

        {/* Golden Hoa Mai & Soft Rose Hoa Đào Blossoms */}
        <BlossomFlower cx="226" cy="96" r="17" isMai />
        <BlossomFlower cx="272" cy="148" r="19" isMai />
        <BlossomFlower cx="308" cy="198" r="15" isMai={false} />
        <BlossomFlower cx="386" cy="184" r="18" isMai />
        <BlossomFlower cx="364" cy="248" r="16" isMai={false} />
        <BlossomFlower cx="154" cy="140" r="16" isMai={false} />
        <BlossomFlower cx="102" cy="188" r="18" isMai />
        <BlossomFlower cx="42" cy="150" r="14" isMai={false} />
        <BlossomFlower cx="204" cy="240" r="17" isMai />
        <BlossomFlower cx="222" cy="312" r="15" isMai={false} />
        <BlossomFlower cx="316" cy="284" r="19" isMai />
        <BlossomFlower cx="404" cy="306" r="17" isMai />
    </svg>
);

const FireworkBurstSvg = ({ color }) => (
    <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
        {Array.from({ length: 12 }, (_, idx) => {
            const angle = idx * 30;
            return (
                <g key={idx} transform={`rotate(${angle} 50 50)`}>
                    <line
                        x1="50"
                        y1="32"
                        x2="50"
                        y2="12"
                        stroke={color}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeDasharray="4 4"
                    />
                    <circle cx="50" cy="8" r="2.2" fill={color} />
                </g>
            );
        })}
        <circle cx="50" cy="50" r="4" fill={color} opacity="0.8" />
    </svg>
);

const TetBackground = ({ isDarkMode = true, isAnimated = true }) => {
    return (
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
            {/* 1. Imperial Crimson Night / Warm Spring Cream Base Gradient */}
            <div
                className={`absolute inset-0 transition-colors duration-300 ${
                    isDarkMode
                        ? 'bg-gradient-to-b from-[#1a0608] via-[#2c0b0e] to-[#170806]'
                        : 'bg-gradient-to-b from-[#fffbeb] via-[#fff7ed] to-[#fef2f2]'
                }`}
            />

            {/* 2. Festive Warm Ambient Glows */}
            <div
                className={`absolute -top-24 right-1/4 w-96 h-96 rounded-full blur-3xl ${
                    isDarkMode ? 'bg-amber-500/15' : 'bg-amber-300/25'
                }`}
            />
            <div
                className={`absolute top-1/3 -left-24 w-96 h-96 rounded-full blur-3xl ${
                    isDarkMode ? 'bg-red-600/18' : 'bg-rose-300/20'
                }`}
            />
            <div
                className={`absolute -bottom-24 right-12 w-96 h-96 rounded-full blur-3xl ${
                    isDarkMode ? 'bg-amber-600/14' : 'bg-amber-200/30'
                }`}
            />

            {/* 3. Luminous Golden Spring Moon */}
            <div
                className={`absolute top-14 sm:top-16 right-16 sm:right-36 w-16 h-16 sm:w-20 sm:h-20 rounded-full transition-all duration-300 ${
                    isDarkMode
                        ? 'bg-gradient-to-br from-amber-100 via-amber-200 to-amber-400/70 shadow-[0_0_50px_rgba(251,191,36,0.38)]'
                        : 'bg-gradient-to-br from-amber-300/50 via-amber-200/35 to-transparent'
                }`}
            />

            {/* 4. Distant Golden Firework Sparkles */}
            {FIREWORK_BURSTS.map((fw, idx) => (
                <div
                    key={idx}
                    className="absolute pointer-events-none"
                    style={{
                        left: fw.left,
                        top: fw.top,
                        width: `${fw.size}px`,
                        height: `${fw.size}px`,
                        opacity: isDarkMode ? 0.34 : 0.22,
                        animation: isAnimated
                            ? `quizkiFireworkPulse ${fw.duration} ease-in-out infinite`
                            : 'none',
                        animationDelay: isAnimated ? fw.delay : '0s',
                    }}
                >
                    <FireworkBurstSvg color={fw.color} />
                </div>
            ))}

            {/* 5. Hanging Traditional Red Silk Lanterns */}
            <div className="absolute top-0 left-4 sm:left-14 flex items-start gap-2 sm:gap-5 opacity-75 dark:opacity-70">
                <TetLanternSvg
                    cordLength={36}
                    scale={0.82}
                    character="福"
                    isDarkMode={isDarkMode}
                    isAnimated={isAnimated}
                    delay="0s"
                />
                <div className="hidden sm:block">
                    <TetLanternSvg
                        cordLength={62}
                        scale={0.68}
                        character="春"
                        isDarkMode={isDarkMode}
                        isAnimated={isAnimated}
                        delay="1.4s"
                    />
                </div>
            </div>
            <div className="absolute top-0 right-4 sm:right-14 hidden md:flex items-start gap-4 opacity-70 dark:opacity-65">
                <TetLanternSvg
                    cordLength={54}
                    scale={0.66}
                    character="寿"
                    isDarkMode={isDarkMode}
                    isAnimated={isAnimated}
                    delay="0.8s"
                />
                <TetLanternSvg
                    cordLength={30}
                    scale={0.8}
                    character="禄"
                    isDarkMode={isDarkMode}
                    isAnimated={isAnimated}
                    delay="2.1s"
                />
            </div>

            {/* 6. Drifting Hoa Mai & Hoa Đào Blossom Petals */}
            <div className="absolute inset-0 pointer-events-none">
                {BLOSSOM_PETALS.map((petal) => (
                    <div
                        key={petal.id}
                        className="absolute rounded-tl-full rounded-br-full rounded-tr-sm rounded-bl-sm"
                        style={{
                            left: `${petal.x}%`,
                            top: isAnimated ? '-14px' : `${petal.staticY}%`,
                            width: `${petal.size}px`,
                            height: `${petal.size * 0.68}px`,
                            backgroundColor: petal.isMai
                                ? (isDarkMode ? '#fbbf24' : '#f59e0b')
                                : (isDarkMode ? '#fda4af' : '#fb7185'),
                            opacity: isDarkMode ? petal.opacity : petal.opacity * 0.65,
                            transform: isAnimated ? undefined : `rotate(${petal.rot}deg)`,
                            '--petal-drift-x': `${petal.driftX}px`,
                            animation: isAnimated
                                ? `quizkiPetalDrift ${petal.duration}s linear infinite`
                                : 'none',
                            animationDelay: isAnimated ? `${petal.delay}s` : '0s',
                        }}
                    />
                ))}
            </div>

            {/* 7. Sweeping Blossom Branch (Bottom-Right) */}
            <div className="absolute bottom-0 right-0 w-72 sm:w-96 md:w-[460px] h-64 sm:h-80 md:h-[380px] pointer-events-none transition-opacity duration-300">
                <TetBlossomBranchSvg
                    isDarkMode={isDarkMode}
                    opacity={isDarkMode ? 0.5 : 0.36}
                />
            </div>

            {/* 8. Soft Warm Bottom Horizon Mist */}
            <div
                className={`absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t pointer-events-none ${
                    isDarkMode ? 'from-[#170806]/90 to-transparent' : 'from-[#fef2f2]/85 to-transparent'
                }`}
            />
        </div>
    );
};

export default React.memo(TetBackground);
