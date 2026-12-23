import React from 'react';
import { Plus, Check, Layers, Sparkles, Loader2, Database, ChevronRight, GraduationCap } from 'lucide-react';

const EnglishVocabCatalogGrid = ({
    trackFilter = 'all',
    themedDecks,
    filteredCuratedDecks,
    totalThemedWords,
    filteredCorpusPacks,
    cefrPacks = [],
    corpusManifest,
    existingFrontSet,
    importingKey,
    accentStyles,
    unitSize,
    isEnglishExplanation,
    isJapaneseExplanation,
    onSelectDeck,
    onImportWords,
    onOpenCorpusPack
}) => (
    <>
        {/* SECTION 0: Clean CEFR A1 -> C2 Roadmap (ForumFlash-style structured levels -> 1-click SRS) */}
        {(trackFilter === 'all' || trackFilter === 'cefr') && cefrPacks.length > 0 && (
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-emerald-500 shrink-0" />
                        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                            Lộ Trình CEFR A1 → C2 ({(corpusManifest?.uniqueWords || 5403).toLocaleString()} từ chuẩn hóa)
                        </h3>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
                        IPA US/UK • Collocations • Ví dụ • 25 từ/Unit SRS
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cefrPacks.map(pack => {
                        const style = accentStyles[pack.accent] || accentStyles.emerald;
                        const units = Math.ceil(pack.total / (pack.unitSize || unitSize));
                        return (
                            <div
                                key={pack.id}
                                onClick={() => onOpenCorpusPack(pack.id)}
                                className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.border} p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                            >
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                                            {pack.badge}
                                        </span>
                                        <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                                            {pack.total.toLocaleString()} từ
                                        </span>
                                    </div>
                                    <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                        {pack.title}
                                    </h4>
                                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                                        {pack.subtitle}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <span className="text-[11px] font-bold text-slate-400">
                                        {units} Unit • Lưu SRS từng bài
                                    </span>
                                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                                        Học ngay <ChevronRight className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        )}

        {/* SECTION 1: Curated Themed TOEIC & IELTS Decks */}
        {trackFilter !== 'cefr' && filteredCuratedDecks.length > 0 && (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        {themedDecks.length} Bộ Chủ Đề Trọng Tâm ({totalThemedWords} từ)
                    </h3>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                    {isEnglishExplanation ? 'EN → EN Focus' : isJapaneseExplanation ? 'EN → JP 英和 Focus' : 'IPA • Word Family • Ví dụ'}
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredCuratedDecks.map(deck => {
                    const style = accentStyles[deck.accent || deck.accentColor] || accentStyles.emerald;
                    const savedCount = (deck.words || []).filter(w => existingFrontSet.has(w.front.trim().toLowerCase())).length;
                    return (
                        <div
                            key={deck.id}
                            onClick={() => onSelectDeck(deck.id)}
                            className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.border} p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                        >
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                                        {deck.badge}
                                    </span>
                                    <span className="text-xs font-extrabold text-slate-400 flex items-center gap-1">
                                        <Layers className="w-3.5 h-3.5" /> {(deck.words || []).length} từ
                                    </span>
                                </div>
                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                    {deck.title}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                    {deck.subtitle}
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <span className="text-[11px] font-bold text-slate-400">
                                    {savedCount > 0 ? `Đã lưu ${savedCount}/${(deck.words || []).length} từ` : 'IPA + Word Family + Paraphrase + Ví dụ'}
                                </span>
                                <button
                                    type="button"
                                    disabled={importingKey === deck.id}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onImportWords(
                                            deck.words || [],
                                            `${deck.badge.split('•')[0].trim()} — ${deck.title}`,
                                            deck.subtitle,
                                            deck.id
                                        );
                                    }}
                                    className={`px-3 py-1.5 rounded-xl border-b-3 active:translate-y-0.5 active:border-b-0 text-xs font-black inline-flex items-center gap-1 cursor-pointer ${style.btn}`}
                                >
                                    {importingKey === deck.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : savedCount === (deck.words || []).length && savedCount > 0 ? (
                                        <><Check className="w-3.5 h-3.5" /> Đã lưu</>
                                    ) : (
                                        <><Plus className="w-3.5 h-3.5" /> Lưu SRS</>
                                    )}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
        )}

        {/* SECTION 2: Full Exam Corpus Packs (NGSL / TSL / BSL / NAWL) */}
        {trackFilter !== 'cefr' && filteredCorpusPacks.length > 0 && corpusManifest && (
            <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Kho Từ Theo Kỳ Thi ({corpusManifest.totalWords.toLocaleString()} mục NGSL / TSL / BSL / NAWL)
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredCorpusPacks.map(pack => {
                        const style = accentStyles[pack.accent] || accentStyles.emerald;
                        const units = Math.ceil(pack.total / (pack.unitSize || unitSize));
                        return (
                            <div
                                key={pack.id}
                                onClick={() => onOpenCorpusPack(pack.id)}
                                className={`group bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 ${style.border} p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all cursor-pointer hover:-translate-y-0.5 shadow-xs`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${style.badge}`}>
                                            {pack.badge}
                                        </span>
                                        <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                                            {pack.total.toLocaleString()} từ • {units} Unit
                                        </span>
                                    </div>
                                    <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                        {pack.title}
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {pack.subtitle}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <span className="text-[11px] font-bold text-slate-400 truncate max-w-[65%]">
                                        Gắn chuẩn CEFR A1–C2 • IPA US/UK • Ví dụ song ngữ
                                    </span>
                                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                        Mở lộ trình <ChevronRight className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        )}
    </>
);

export default EnglishVocabCatalogGrid;
