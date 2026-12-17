import React from 'react';
import { Camera } from 'lucide-react';

const ToeicPart1SceneSvg = ({ sceneId }) => {
    if (!sceneId) return null;

    return (
        <div className="rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 max-w-md mx-auto">
            <div className="px-3 py-1.5 bg-slate-200/80 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-sky-500" /> TOEIC Part 1 • Photo Reference
                </span>
                <span>Quan sát ảnh &amp; chọn A / B / C / D</span>
            </div>

            {sceneId === 'expo_booth' && (
                <svg viewBox="0 0 420 220" className="w-full h-auto block" role="img" aria-label="Trade expo display table">
                    <rect width="420" height="220" fill="#f1f5f9" />
                    {/* Expo hall wall & banner */}
                    <rect x="25" y="18" width="370" height="120" rx="10" fill="#e2e8f0" />
                    <rect x="70" y="28" width="280" height="44" rx="8" fill="#0ea5e9" />
                    <rect x="108" y="42" width="140" height="8" rx="4" fill="#ffffff" opacity="0.9" />
                    <rect x="130" y="56" width="96" height="6" rx="3" fill="#bae6fd" />
                    {/* Standing woman behind table */}
                    <circle cx="195" cy="84" r="17" fill="#fed7aa" />
                    <path d="M178 82 C178 65, 212 65, 212 82 C210 74, 180 74, 178 82 Z" fill="#334155" />
                    <path d="M170 138 C172 108, 218 108, 220 138 Z" fill="#10b981" />
                    {/* Arms reaching onto brochures */}
                    <path d="M180 118 L156 136" stroke="#10b981" strokeWidth="9" strokeLinecap="round" />
                    <path d="M210 118 L234 136" stroke="#10b981" strokeWidth="9" strokeLinecap="round" />
                    <circle cx="154" cy="137" r="5" fill="#fed7aa" />
                    <circle cx="236" cy="137" r="5" fill="#fed7aa" />
                    {/* Display table */}
                    <rect x="44" y="136" width="332" height="16" rx="4" fill="#0f766e" />
                    <rect x="56" y="152" width="308" height="58" fill="#14b8a6" />
                    {/* Rows of colorful brochures arranged on display table */}
                    <rect x="82" y="124" width="36" height="13" rx="2" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
                    <rect x="130" y="122" width="38" height="15" rx="2" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
                    <rect x="180" y="124" width="38" height="13" rx="2" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                    <rect x="230" y="122" width="38" height="15" rx="2" fill="#e0f2fe" stroke="#0ea5e9" strokeWidth="2" />
                    <rect x="280" y="124" width="36" height="13" rx="2" fill="#ffe4e6" stroke="#f43f5e" strokeWidth="2" />
                    {/* Standing brochure rack */}
                    <polygon points="334,136 344,104 360,104 352,136" fill="#334155" />
                    <rect x="342" y="108" width="12" height="16" rx="1" fill="#ffffff" />
                </svg>
            )}

            {sceneId === 'warehouse_boxes' && (
                <svg viewBox="0 0 420 220" className="w-full h-auto block" role="img" aria-label="Warehouse boxes stacked along wall">
                    {/* Warehouse wall & floor */}
                    <rect width="420" height="155" fill="#e2e8f0" />
                    <rect y="155" width="420" height="65" fill="#cbd5e1" />
                    {/* Wall panel lines */}
                    <line x1="0" y1="52" x2="420" y2="52" stroke="#cbd5e1" strokeWidth="2" />
                    <line x1="0" y1="104" x2="420" y2="104" stroke="#cbd5e1" strokeWidth="2" />
                    <line x1="140" y1="0" x2="140" y2="155" stroke="#cbd5e1" strokeWidth="2" />
                    <line x1="280" y1="0" x2="280" y2="155" stroke="#cbd5e1" strokeWidth="2" />
                    {/* Wooden pallets along wall */}
                    <rect x="44" y="154" width="150" height="12" rx="2" fill="#92400e" />
                    <rect x="220" y="154" width="150" height="12" rx="2" fill="#92400e" />
                    {/* Stack 1 — neatly stacked cardboard boxes */}
                    <rect x="52" y="114" width="66" height="40" rx="3" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                    <rect x="122" y="114" width="64" height="40" rx="3" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
                    <rect x="56" y="76" width="60" height="38" rx="3" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
                    <rect x="120" y="76" width="62" height="38" rx="3" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                    <rect x="84" y="42" width="62" height="34" rx="3" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
                    {/* Stack 2 */}
                    <rect x="228" y="114" width="64" height="40" rx="3" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
                    <rect x="296" y="114" width="66" height="40" rx="3" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                    <rect x="234" y="76" width="58" height="38" rx="3" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                    <rect x="296" y="76" width="62" height="38" rx="3" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
                    {/* Shipping labels on boxes */}
                    <rect x="64" y="124" width="20" height="12" rx="1" fill="#ffffff" opacity="0.9" />
                    <rect x="134" y="86" width="20" height="12" rx="1" fill="#ffffff" opacity="0.9" />
                    <rect x="242" y="124" width="20" height="12" rx="1" fill="#ffffff" opacity="0.9" />
                    <rect x="310" y="86" width="20" height="12" rx="1" fill="#ffffff" opacity="0.9" />
                    {/* Safety floor stripe */}
                    <line x1="20" y1="194" x2="400" y2="194" stroke="#f59e0b" strokeWidth="4" strokeDasharray="16 10" />
                </svg>
            )}

            {sceneId === 'patio_umbrellas' && (
                <svg viewBox="0 0 420 220" className="w-full h-auto block" role="img" aria-label="Outdoor cafe patio with open umbrellas">
                    {/* Sunny sky & stone terrace */}
                    <rect width="420" height="135" fill="#bae6fd" />
                    <circle cx="366" cy="36" r="18" fill="#fde047" />
                    <rect y="135" width="420" height="85" fill="#e2e8f0" />
                    {/* Café building facade in background */}
                    <rect x="20" y="54" width="110" height="82" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                    <rect x="36" y="72" width="34" height="38" rx="3" fill="#7dd3fc" />
                    <rect x="82" y="72" width="34" height="64" rx="3" fill="#0f766e" />
                    {/* Umbrella 1 + Patio Table & Chairs */}
                    <line x1="185" y1="74" x2="185" y2="178" stroke="#475569" strokeWidth="4" />
                    <path d="M122 86 Q185 36 248 86 Z" fill="#10b981" stroke="#047857" strokeWidth="2" />
                    <path d="M155 86 Q185 48 215 86 Z" fill="#34d399" />
                    <rect x="148" y="142" width="74" height="9" rx="3" fill="#92400e" />
                    <rect x="128" y="150" width="18" height="28" rx="2" fill="#64748b" />
                    <rect x="224" y="150" width="18" height="28" rx="2" fill="#64748b" />
                    {/* Umbrella 2 + Patio Table & Chairs */}
                    <line x1="320" y1="80" x2="320" y2="180" stroke="#475569" strokeWidth="4" />
                    <path d="M262 92 Q320 44 378 92 Z" fill="#0ea5e9" stroke="#0369a1" strokeWidth="2" />
                    <path d="M292 92 Q320 56 348 92 Z" fill="#38bdf8" />
                    <rect x="284" y="146" width="72" height="9" rx="3" fill="#92400e" />
                    <rect x="266" y="154" width="18" height="26" rx="2" fill="#64748b" />
                    <rect x="356" y="154" width="18" height="26" rx="2" fill="#64748b" />
                </svg>
            )}
        </div>
    );
};

export default ToeicPart1SceneSvg;
