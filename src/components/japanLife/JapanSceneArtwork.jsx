import React from 'react';

/**
 * Custom Atmospheric Vector Japanese Scene Backdrop
 * Reacts to sceneType (sharehouse, konbini, station, izakaya, cafe, clinic, office, matsuri)
 * and timeOfDay (morning, afternoon, evening, night). Strictly zero purple/violet/indigo.
 */
const SKY_PALETTES = {
    morning: { top: '#38bdf8', mid: '#bae6fd', bot: '#fef3c7', sun: '#fde047', stars: false, glow: '#38bdf8' },
    afternoon: { top: '#0ea5e9', mid: '#7dd3fc', bot: '#ffedd5', sun: '#fbbf24', stars: false, glow: '#f59e0b' },
    evening: { top: '#0f172a', mid: '#f97316', bot: '#fda4af', sun: '#fb7185', stars: true, glow: '#fb923c' },
    night: { top: '#020617', mid: '#0f172a', bot: '#164e63', sun: '#fef08a', stars: true, glow: '#22d3ee' },
};

const JapanSceneArtwork = ({ sceneType = 'izakaya', timeOfDay = 'night', className = 'w-full h-44 sm:h-52' }) => {
    const pal = SKY_PALETTES[timeOfDay] || SKY_PALETTES.night;
    const isNightish = timeOfDay === 'night' || timeOfDay === 'evening';
    const uid = `jp_${sceneType}_${timeOfDay}`;

    return (
        <svg
            viewBox="0 0 800 260"
            preserveAspectRatio="xMidYMid slice"
            className={`${className} block select-none`}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={`${uid}_sky`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={pal.top} />
                    <stop offset="60%" stopColor={pal.mid} />
                    <stop offset="100%" stopColor={pal.bot} />
                </linearGradient>
                <radialGradient id={`${uid}_moon`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={pal.sun} stopOpacity="0.95" />
                    <stop offset="100%" stopColor={pal.sun} stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* Sky */}
            <rect width="800" height="260" fill={`url(#${uid}_sky)`} />

            {/* Sun / Moon */}
            <circle cx={timeOfDay === 'evening' ? 640 : 120} cy={timeOfDay === 'evening' ? 145 : 62} r="48" fill={`url(#${uid}_moon)`} opacity="0.55" />
            <circle cx={timeOfDay === 'evening' ? 640 : 120} cy={timeOfDay === 'evening' ? 145 : 62} r="22" fill={pal.sun} />

            {/* Stars & subtle clouds */}
            {pal.stars ? (
                <g fill="#f8fafc" opacity="0.8">
                    <circle cx="90" cy="36" r="1.6" />
                    <circle cx="190" cy="54" r="1.2" />
                    <circle cx="290" cy="28" r="1.8" />
                    <circle cx="430" cy="46" r="1.4" />
                    <circle cx="520" cy="24" r="1.6" />
                    <circle cx="685" cy="40" r="1.5" />
                    <circle cx="740" cy="64" r="1.2" />
                </g>
            ) : (
                <g fill="#ffffff" opacity="0.55">
                    <ellipse cx="260" cy="60" rx="52" ry="14" />
                    <ellipse cx="290" cy="54" rx="34" ry="12" />
                    <ellipse cx="600" cy="72" rx="64" ry="15" />
                </g>
            )}

            {/* Distant Mt. Fuji / Tokyo skyline silhouette */}
            <path d="M0 210 L140 165 L230 112 L270 112 L365 168 L520 190 L800 170 L800 260 L0 260 Z" fill={isNightish ? '#0f172a' : '#334155'} opacity="0.35" />
            <path d="M230 112 L270 112 L286 125 L258 121 L248 128 L234 120 L214 126 Z" fill="#f8fafc" opacity={isNightish ? '0.3' : '0.75'} />

            {/* Distant city buildings */}
            <g fill={isNightish ? '#0f172a' : '#475569'} opacity="0.55">
                <rect x="40" y="135" width="44" height="100" rx="3" />
                <rect x="92" y="110" width="52" height="125" rx="3" />
                <rect x="490" y="105" width="58" height="130" rx="3" />
                <rect x="556" y="122" width="48" height="113" rx="3" />
                <rect x="612" y="92" width="64" height="143" rx="3" />
                <rect x="688" y="128" width="76" height="107" rx="3" />
            </g>

            {/* Scene-Specific Foreground Architecture */}
            {sceneType === 'izakaya' && (
                <g>
                    {/* Warm wooden izakaya alley */}
                    <rect x="0" y="218" width="800" height="42" fill="#1e293b" />
                    <rect x="170" y="106" width="460" height="116" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="3" />
                    {/* Slanted tiled roof */}
                    <path d="M150 112 L400 74 L650 112 Z" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
                    {/* Glowing Noren curtains */}
                    {[200, 278, 356, 434, 512].map((x, idx) => (
                        <g key={x}>
                            <rect x={x} y="120" width="66" height="44" rx="4" fill={idx % 2 === 0 ? '#0f766e' : '#0369a1'} stroke="#e2e8f0" strokeWidth="1.5" />
                            <text x={x + 33} y="148" textAnchor="middle" fill="#fef3c7" fontSize="18" fontWeight="900">
                                {['酒', '焼', '鳥', '呑', '処'][idx]}
                            </text>
                        </g>
                    ))}
                    {/* Glowing red & amber paper lanterns (Chochin) */}
                    {[156, 240, 560, 644].map((x, i) => (
                        <g key={x}>
                            <line x1={x} y1="96" x2={x} y2="118" stroke="#94a3b8" strokeWidth="2" />
                            <ellipse cx={x} cy="136" rx="16" ry="22" fill={i % 2 === 0 ? '#ef4444' : '#f59e0b'} stroke="#fef3c7" strokeWidth="2" />
                            <line x1={x - 14} y1="128" x2={x + 14} y2="128" stroke="#7f1d1d" strokeWidth="1.5" opacity="0.5" />
                            <line x1={x - 15} y1="138" x2={x + 15} y2="138" stroke="#7f1d1d" strokeWidth="1.5" opacity="0.5" />
                        </g>
                    ))}
                    {/* Warm interior glow */}
                    <rect x="200" y="172" width="400" height="44" rx="4" fill="#fbbf24" opacity="0.28" />
                </g>
            )}

            {sceneType === 'konbini' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#334155" />
                    <rect x="145" y="96" width="510" height="126" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
                    {/* Signature 3-stripe Konbini fascia: Orange / Emerald / Rose */}
                    <rect x="145" y="96" width="510" height="12" fill="#f97316" />
                    <rect x="145" y="108" width="510" height="12" fill="#10b981" />
                    <rect x="145" y="120" width="510" height="10" fill="#f43f5e" />
                    {/* Illuminated sign */}
                    <rect x="295" y="76" width="210" height="32" rx="8" fill="#ffffff" stroke="#10b981" strokeWidth="3" />
                    <text x="400" y="98" textAnchor="middle" fill="#0f172a" fontSize="16" fontWeight="900">QUIZKI MART 24H</text>
                    {/* Glass doors & shelves */}
                    <rect x="175" y="142" width="140" height="76" rx="4" fill="#bae6fd" opacity="0.8" />
                    <rect x="335" y="142" width="130" height="76" rx="4" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
                    <line x1="400" y1="142" x2="400" y2="218" stroke="#0284c7" strokeWidth="2" />
                    <rect x="485" y="142" width="140" height="76" rx="4" fill="#bae6fd" opacity="0.8" />
                </g>
            )}

            {sceneType === 'station' && (
                <g>
                    {/* Yamanote Line platform & iconic emerald train */}
                    <rect x="0" y="210" width="800" height="50" fill="#475569" />
                    {/* Yellow tactile paving strip */}
                    <rect x="0" y="218" width="800" height="7" fill="#facc15" />
                    {/* Station sign board */}
                    <rect x="290" y="70" width="220" height="44" rx="8" fill="#ffffff" stroke="#10b981" strokeWidth="4" />
                    <rect x="290" y="98" width="220" height="10" fill="#10b981" />
                    <text x="400" y="92" textAnchor="middle" fill="#0f172a" fontSize="17" fontWeight="900">新宿 SHINJUKU</text>
                    {/* Yamanote green-stripe commuter train */}
                    <rect x="80" y="132" width="640" height="76" rx="14" fill="#e2e8f0" stroke="#64748b" strokeWidth="2.5" />
                    <rect x="80" y="176" width="640" height="12" fill="#22c55e" />
                    {[120, 210, 300, 390, 480, 570].map((x) => (
                        <rect key={x} x={x} y="146" width="62" height="24" rx="4" fill="#38bdf8" opacity="0.75" />
                    ))}
                </g>
            )}

            {sceneType === 'sharehouse' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#1e293b" opacity="0.75" />
                    {/* Cozy wooden Japanese house */}
                    <rect x="190" y="114" width="420" height="108" rx="6" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
                    <path d="M160 118 L400 62 L640 118 Z" fill="#0f766e" stroke="#064e3b" strokeWidth="3" />
                    {/* Warm shoji glowing windows */}
                    <rect x="225" y="138" width="90" height="58" rx="4" fill="#fde68a" stroke="#92400e" strokeWidth="3" />
                    <line x1="270" y1="138" x2="270" y2="196" stroke="#92400e" strokeWidth="2" />
                    <line x1="225" y1="167" x2="315" y2="167" stroke="#92400e" strokeWidth="2" />
                    {/* Sliding front door */}
                    <rect x="355" y="134" width="90" height="88" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="2.5" />
                    <rect x="366" y="144" width="68" height="42" fill="#fef08a" opacity="0.7" />
                    {/* Right window */}
                    <rect x="485" y="138" width="90" height="58" rx="4" fill="#fde68a" stroke="#92400e" strokeWidth="3" />
                    <line x1="530" y1="138" x2="530" y2="196" stroke="#92400e" strokeWidth="2" />
                    {/* Potted sakura bush */}
                    <circle cx="145" cy="196" r="24" fill="#10b981" />
                    <circle cx="655" cy="196" r="24" fill="#10b981" />
                </g>
            )}

            {sceneType === 'cafe' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#334155" />
                    <rect x="175" y="102" width="450" height="120" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="3" />
                    {/* Striped cafe awning */}
                    {[175, 225, 275, 325, 375, 425, 475, 525, 575].map((x, idx) => (
                        <rect key={x} x={x} y="96" width="50" height="28" rx="4" fill={idx % 2 === 0 ? '#f43f5e' : '#ffffff'} />
                    ))}
                    <rect x="215" y="138" width="160" height="72" rx="6" fill="#fef3c7" stroke="#92400e" strokeWidth="2.5" />
                    <rect x="405" y="138" width="180" height="72" rx="6" fill="#e0f2fe" stroke="#92400e" strokeWidth="2.5" />
                    <text x="495" y="178" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="900">SHIBUYA CAFÉ ☕</text>
                </g>
            )}

            {sceneType === 'clinic' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#475569" />
                    <rect x="195" y="92" width="410" height="130" rx="12" fill="#f8fafc" stroke="#06b6d4" strokeWidth="3" />
                    {/* Clinic cross sign */}
                    <rect x="372" y="66" width="56" height="56" rx="14" fill="#06b6d4" stroke="#ffffff" strokeWidth="3" />
                    <rect x="394" y="78" width="12" height="32" rx="2" fill="#ffffff" />
                    <rect x="384" y="88" width="32" height="12" rx="2" fill="#ffffff" />
                    {/* Clean windows */}
                    {[225, 315, 485].map((x) => (
                        <rect key={x} x={x} y="140" width="72" height="52" rx="6" fill="#cffafe" stroke="#0891b2" strokeWidth="2" />
                    ))}
                </g>
            )}

            {sceneType === 'office' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#1e293b" />
                    {/* Glass skyscrapers */}
                    <rect x="180" y="54" width="130" height="168" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                    <rect x="330" y="34" width="150" height="188" rx="6" fill="#1e293b" stroke="#0ea5e9" strokeWidth="2.5" />
                    <rect x="500" y="68" width="125" height="154" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                    {/* Glowing office grid windows */}
                    {[348, 384, 420, 456].map((x) =>
                        [56, 84, 112, 140, 168].map((y) => (
                            <rect key={`${x}_${y}`} x={x} y={y} width="22" height="14" rx="2" fill={(x + y) % 3 === 0 ? '#fde047' : '#38bdf8'} opacity="0.7" />
                        ))
                    )}
                </g>
            )}

            {sceneType === 'matsuri' && (
                <g>
                    <rect x="0" y="218" width="800" height="42" fill="#0f172a" />
                    {/* Fireworks bursts */}
                    {[
                        { cx: 210, cy: 76, color: '#fb7185' },
                        { cx: 420, cy: 62, color: '#fbbf24' },
                        { cx: 610, cy: 84, color: '#38bdf8' },
                    ].map((fw, idx) => (
                        <g key={idx} stroke={fw.color} strokeWidth="2.5" opacity="0.9">
                            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                                const rad = (deg * Math.PI) / 180;
                                return (
                                    <line
                                        key={deg}
                                        x1={fw.cx + Math.cos(rad) * 8}
                                        y1={fw.cy + Math.sin(rad) * 8}
                                        x2={fw.cx + Math.cos(rad) * 32}
                                        y2={fw.cy + Math.sin(rad) * 32}
                                        strokeLinecap="round"
                                    />
                                );
                            })}
                        </g>
                    ))}
                    {/* Torii gate silhouette */}
                    <rect x="310" y="138" width="180" height="12" rx="4" fill="#ef4444" />
                    <rect x="328" y="158" width="144" height="8" rx="3" fill="#dc2626" />
                    <rect x="342" y="148" width="14" height="74" fill="#ef4444" />
                    <rect x="444" y="148" width="14" height="74" fill="#ef4444" />
                    {/* Festival string lanterns */}
                    {[120, 190, 260, 540, 610, 680].map((x, i) => (
                        <circle key={x} cx={x} cy={176 + (i % 2) * 6} r="12" fill={i % 2 === 0 ? '#f97316' : '#fef08a'} stroke="#ffffff" strokeWidth="1.5" />
                    ))}
                </g>
            )}
        </svg>
    );
};

export default JapanSceneArtwork;
