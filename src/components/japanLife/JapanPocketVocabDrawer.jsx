import React, { useState, useMemo } from 'react';
import { BookOpen, ShoppingBag, Volume2, Plus, Check, Sparkles } from 'lucide-react';
import { KONBINI_SHOP_ITEMS } from '../../data/japanLifeEconomyData';
import { WORLD_ZONES } from '../../data/japanLife3DData';
import { ASAHI_DELIVERY_STOPS } from '../../data/japanLifeAsahiShiftData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice } from '../../services/japanLifeAudioEngine';

const JapanPocketVocabDrawer = ({
    activeSubTab = 'vocab',
    gameState,
    existingFrontSet,
    onSaveSingleVocab,
    onSaveChapterToSrs,
    onBuyShopItem,
}) => {
    const [tab, setTab] = useState(activeSubTab);
    const [selectedZoneId, setSelectedZoneId] = useState(WORLD_ZONES[0].id);
    const [busyKey, setBusyKey] = useState(null);

    const activeZone = WORLD_ZONES.find((z) => z.id === selectedZoneId) || WORLD_ZONES[0];
    const zoneVocab = useMemo(() => {
        const seen = new Set();
        const stopVocab = activeZone.id === 'asahi_route'
            ? ASAHI_DELIVERY_STOPS.map((s) => s.vocab).filter(Boolean)
            : [];
        return [
            ...activeZone.hotspots.flatMap((hs) => [
                ...(hs.vocab || []),
                ...(hs.steps || []).flatMap((st) => st.vocab || []),
            ]),
            ...stopVocab,
        ].filter((v) => {
                if (!v?.front || seen.has(v.front)) return false;
                seen.add(v.front);
                return true;
            });
    }, [activeZone]);
    const savedInZone = zoneVocab.filter((v) => existingFrontSet.has(normalizeJaKey(v.front))).length;

    const handleSingle = async (v) => {
        setBusyKey(v.front);
        try {
            await onSaveSingleVocab(v, activeZone.name);
        } finally {
            setBusyKey(null);
        }
    };

    const handleChapter = async () => {
        setBusyKey(`all_${activeZone.id}`);
        try {
            await onSaveChapterToSrs(activeZone, zoneVocab);
        } finally {
            setBusyKey(null);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Switcher */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1">
                <button
                    type="button"
                    onClick={() => setTab('vocab')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
                        tab === 'vocab'
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    <BookOpen className="w-3.5 h-3.5" /> Sổ tay Từ vựng Tokyo
                </button>
                <button
                    type="button"
                    onClick={() => setTab('shop')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
                        tab === 'shop'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    <ShoppingBag className="w-3.5 h-3.5" /> Tiệm Konbini (¥{gameState.yen.toLocaleString()})
                </button>
            </div>

            {tab === 'vocab' ? (
                <div className="space-y-3">
                    {/* 7 3D Zone filter pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
                        {WORLD_ZONES.map((z) => (
                            <button
                                key={z.id}
                                type="button"
                                onClick={() => setSelectedZoneId(z.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border cursor-pointer transition-all shrink-0 ${
                                    selectedZoneId === z.id
                                        ? 'bg-sky-500 text-white border-sky-600 shadow-xs'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {z.badge} {z.name} ({z.level})
                            </button>
                        ))}
                    </div>

                    {/* Zone Header + Bulk Save */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                                {activeZone.badge} {activeZone.name} • {activeZone.jaName}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Đã đồng bộ vào SRS QuizKi: <b className="text-emerald-600 dark:text-emerald-400">{savedInZone}/{zoneVocab.length} từ</b>
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={busyKey === `all_${activeZone.id}` || savedInZone >= zoneVocab.length}
                            onClick={handleChapter}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer active:translate-y-0.5"
                        >
                            {savedInZone >= zoneVocab.length ? (
                                <><Check className="w-3.5 h-3.5" /> Đã lưu đủ bộ</>
                            ) : (
                                <><Plus className="w-3.5 h-3.5" /> {busyKey === `all_${activeZone.id}` ? 'Đang lưu...' : 'Lưu cả bộ vào Sổ tay SRS'}</>
                            )}
                        </button>
                    </div>

                    {/* Word cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {zoneVocab.map((v) => {
                            const isSaved = existingFrontSet.has(normalizeJaKey(v.front));
                            return (
                                <div
                                    key={v.front}
                                    className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2.5"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-base font-japanese font-black text-slate-900 dark:text-white">
                                                    {v.front}
                                                </span>
                                                <span className="text-xs font-japanese font-bold text-sky-600 dark:text-sky-400">
                                                    {v.hiragana}
                                                </span>
                                                {v.sinoVietnamese && (
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                                                        {v.sinoVietnamese}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mt-1">
                                                {v.back}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => playGameAiVoice(v.front, 'female')}
                                            className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-600 dark:text-sky-400 cursor-pointer shrink-0"
                                            title="Phát âm AI"
                                        >
                                            <Volume2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {v.example && (
                                        <div className="text-[11px] bg-slate-50 dark:bg-slate-800/70 p-2 rounded-xl text-slate-600 dark:text-slate-300">
                                            <p className="font-japanese font-bold text-slate-800 dark:text-slate-100">{v.example}</p>
                                            <p className="mt-0.5">{v.exampleMeaning}</p>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pt-1">
                                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                            {v.level} • {v.pos}
                                        </span>
                                        {isSaved ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                                                <Check className="w-3.5 h-3.5" /> Đã có SRS
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={busyKey === v.front}
                                                onClick={() => handleSingle(v)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                                            >
                                                <Plus className="w-3.5 h-3.5" /> Lưu SRS
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                /* Konbini & Omiyage Souvenir Shop */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {KONBINI_SHOP_ITEMS.map((item) => {
                        const owned = gameState.inventory?.[item.id] || 0;
                        const canAfford = gameState.yen >= item.price;
                        const isSouvenirOwned = item.type === 'souvenir' && owned > 0;

                        return (
                            <div
                                key={item.id}
                                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-2xl shrink-0">
                                        {item.icon}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="font-black text-sm text-slate-900 dark:text-white leading-tight">
                                            {item.name}
                                        </h4>
                                        <p className="text-[11px] font-japanese font-bold text-slate-400 dark:text-slate-500">
                                            {item.jaName}
                                        </p>
                                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1">
                                            {item.effectText}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                                        ¥{item.price.toLocaleString()}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={!canAfford || isSouvenirOwned}
                                        onClick={() => onBuyShopItem(item)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black border-b-3 transition-all cursor-pointer active:translate-y-0.5 disabled:opacity-45 ${
                                            isSouvenirOwned
                                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                                : 'bg-amber-500 hover:bg-amber-400 text-white border-amber-700'
                                        }`}
                                    >
                                        {isSouvenirOwned ? (
                                            <span className="inline-flex items-center gap-1"><Sparkles className="w-3 h-3" /> Đã sở hữu</span>
                                        ) : (
                                            'Mua ngay'
                                        )}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default JapanPocketVocabDrawer;
