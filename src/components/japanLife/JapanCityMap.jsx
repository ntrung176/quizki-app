import React from 'react';
import { MapPin, CheckCircle2, Sparkles, Zap, Heart, ChevronRight } from 'lucide-react';
import { JAPAN_LOCATIONS, JAPAN_NPCS, TIME_OF_DAY_OPTIONS } from '../../data/japanLifeWorld';
import { JAPAN_LIFE_SCENARIOS } from '../../data/japanLifeScenarios';

const THEME_STYLES = {
    emerald: {
        pin: 'bg-emerald-500 border-emerald-700 text-white',
        cardBorder: 'hover:border-emerald-400 dark:hover:border-emerald-500',
        badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    },
    sky: {
        pin: 'bg-sky-500 border-sky-700 text-white',
        cardBorder: 'hover:border-sky-400 dark:hover:border-sky-500',
        badge: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    },
    teal: {
        pin: 'bg-teal-500 border-teal-700 text-white',
        cardBorder: 'hover:border-teal-400 dark:hover:border-teal-500',
        badge: 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    },
    amber: {
        pin: 'bg-amber-500 border-amber-700 text-white',
        cardBorder: 'hover:border-amber-400 dark:hover:border-amber-500',
        badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    },
    rose: {
        pin: 'bg-rose-500 border-rose-700 text-white',
        cardBorder: 'hover:border-rose-400 dark:hover:border-rose-500',
        badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    },
    cyan: {
        pin: 'bg-cyan-500 border-cyan-700 text-white',
        cardBorder: 'hover:border-cyan-400 dark:hover:border-cyan-500',
        badge: 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    },
    slate: {
        pin: 'bg-slate-600 border-slate-800 text-white',
        cardBorder: 'hover:border-sky-400 dark:hover:border-sky-500',
        badge: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
    },
    orange: {
        pin: 'bg-orange-500 border-orange-700 text-white',
        cardBorder: 'hover:border-orange-400 dark:hover:border-orange-500',
        badge: 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    },
};

const JapanCityMap = ({
    gameState,
    levelFilter = 'ALL',
    setLevelFilter,
    onSelectLocation,
    existingFrontSet,
}) => {
    const activeTime = TIME_OF_DAY_OPTIONS.find((x) => x.id === gameState.timeOfDay) || TIME_OF_DAY_OPTIONS[0];
    const filteredLocations = JAPAN_LOCATIONS.filter((loc) =>
        levelFilter === 'ALL' ? true : loc.level === levelFilter
    );

    const isNightish = gameState.timeOfDay === 'night' || gameState.timeOfDay === 'evening';

    return (
        <div className="space-y-4">
            {/* Interactive Stylized Tokyo Yamanote Map (Desktop & Tablet visual overview) */}
            <div className={`relative rounded-3xl border-2 border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm bg-gradient-to-br ${activeTime.skyGradient}`}>
                <div className="relative h-56 sm:h-64 w-full">
                    {/* Decorative Yamanote Loop Line SVG */}
                    <svg viewBox="0 0 800 280" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                        <ellipse
                            cx="405"
                            cy="145"
                            rx="275"
                            ry="96"
                            fill="none"
                            stroke={isNightish ? '#10b981' : '#059669'}
                            strokeWidth="4"
                            strokeDasharray="10 8"
                            opacity="0.55"
                        />
                        <text
                            x="405"
                            y="150"
                            textAnchor="middle"
                            fill={isNightish ? '#f8fafc' : '#0f172a'}
                            opacity="0.18"
                            fontSize="30"
                            fontWeight="900"
                            letterSpacing="6"
                        >
                            TOKYO • 山手線
                        </text>
                    </svg>

                    {/* Map Header Badge */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200/80 dark:border-slate-700 text-[11px] font-black text-slate-800 dark:text-white shadow-xs">
                            <MapPin className="w-3.5 h-3.5 text-rose-500" />
                            <span>Bản đồ trải nghiệm Tokyo</span>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border shadow-xs backdrop-blur-xs ${activeTime.badgeClass}`}>
                            {activeTime.ja} • {activeTime.timeLabel}
                        </span>
                    </div>

                    {/* Interactive Location Pins */}
                    {JAPAN_LOCATIONS.map((loc) => {
                        const npc = JAPAN_NPCS[loc.npcId];
                        const done = gameState.completedLocations?.[loc.id];
                        const theme = THEME_STYLES[loc.theme] || THEME_STYLES.emerald;
                        const dimmed = levelFilter !== 'ALL' && loc.level !== levelFilter;

                        return (
                            <button
                                key={loc.id}
                                type="button"
                                onClick={() => onSelectLocation(loc)}
                                style={{ left: `${loc.mapPos.x}%`, top: `${loc.mapPos.y}%` }}
                                className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer transition-all duration-150 hover:scale-110 hover:z-30 ${
                                    dimmed ? 'opacity-35 scale-90' : 'z-20'
                                }`}
                                title={`${loc.title} (${loc.level})`}
                            >
                                <div className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-b-4 shadow-md flex items-center justify-center text-lg sm:text-xl transition-transform group-active:translate-y-0.5 ${theme.pin}`}>
                                    <span>{npc?.avatar || '📍'}</span>
                                    {done && (
                                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900 flex items-center justify-center">
                                            <CheckCircle2 className="w-3 h-3 text-slate-950" />
                                        </span>
                                    )}
                                </div>
                                <span className="mt-1 px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-900/95 text-[10px] font-black text-slate-800 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700 whitespace-nowrap max-w-[116px] truncate">
                                    {loc.title}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Chọn địa điểm trải nghiệm hôm nay</span>
                </h3>
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1">
                    {['ALL', 'N5', 'N4', 'N3'].map((lv) => (
                        <button
                            key={lv}
                            type="button"
                            onClick={() => setLevelFilter(lv)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                                levelFilter === lv
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            {lv === 'ALL' ? 'Tất cả' : lv}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tactile Duolingo Location Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredLocations.map((loc) => {
                    const npc = JAPAN_NPCS[loc.npcId];
                    const scenario = JAPAN_LIFE_SCENARIOS[loc.id];
                    const vocabList = scenario?.vocab || [];
                    const savedCount = vocabList.filter((v) =>
                        existingFrontSet.has(String(v.front || '').trim().replace(/\s+/g, '').toLowerCase())
                    ).length;
                    const done = gameState.completedLocations?.[loc.id];
                    const bond = gameState.npcBonds?.[loc.npcId] || 0;
                    const theme = THEME_STYLES[loc.theme] || THEME_STYLES.emerald;

                    return (
                        <button
                            key={loc.id}
                            type="button"
                            onClick={() => onSelectLocation(loc)}
                            className={`group text-left p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 border-2 border-b-4 border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 ${theme.cardBorder} active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shadow-xs flex flex-col justify-between gap-3`}
                        >
                            <div className="flex items-start gap-3">
                                <div className={`w-12 h-12 rounded-2xl border-2 border-b-4 flex items-center justify-center text-2xl shrink-0 shadow-xs transition-transform group-hover:scale-105 ${theme.pin}`}>
                                    {npc?.avatar}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${theme.badge}`}>
                                            {loc.level}
                                        </span>
                                        {done ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                                <CheckCircle2 className="w-3 h-3" /> Đã đi {done.count}x
                                            </span>
                                        ) : (
                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                                Mới
                                            </span>
                                        )}
                                    </div>
                                    <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white mt-1 leading-tight truncate">
                                        {loc.title}
                                    </h4>
                                    <p className="text-[11px] font-japanese font-bold text-slate-400 dark:text-slate-500 truncate">
                                        {loc.jaTitle}
                                    </p>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                                        {loc.subtitle}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-bold">
                                <div className="flex items-center gap-2.5 flex-wrap text-slate-500 dark:text-slate-400">
                                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-black">
                                        ¥{loc.rewardYen}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400">
                                        <Zap className="w-3 h-3" /> -{loc.energyCost}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 text-rose-500 dark:text-rose-400">
                                        <Heart className="w-3 h-3 fill-current" /> {bond}
                                    </span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                                        SRS: {savedCount}/{vocabList.length}
                                    </span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-black group-hover:translate-x-0.5 transition-transform shrink-0">
                                    Ghé thăm <ChevronRight className="w-3.5 h-3.5" />
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default JapanCityMap;
