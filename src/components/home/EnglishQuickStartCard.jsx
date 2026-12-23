import React, { useState } from 'react';
import { Rocket, CheckCircle2, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { loadEnglishThemedDecks } from '../../services/englishCorpusService';
import { loadEnglishGrammar60, saveGrammarPointToSrs } from '../../services/englishGrammarSrsService';
import { showToast } from '../../utils/toast';

const QUICK_START_TRACKS = [
    {
        id: 'toeic_650',
        badge: 'CEFR B1 • TOEIC 650+',
        title: 'Nền tảng Công sở',
        desc: '20 từ tủ Văn phòng & Vận hành + 10 chuyên đề Ngữ pháp B1 cốt lõi',
        deckId: 'toeic_office_ops',
        grammarModuleId: 'cefr_b1',
        folderName: 'Khởi động TOEIC 650+ • Office Ops',
        accent: 'emerald',
        pillCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        btnCls: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
    },
    {
        id: 'toeic_800',
        badge: 'CEFR B2 • TOEIC 800+',
        title: 'Hợp đồng & Tài chính',
        desc: '20 từ tủ Hợp đồng & Đàm phán + 10 chuyên đề Ngữ pháp B2 nâng cao',
        deckId: 'toeic_contracts',
        grammarModuleId: 'cefr_b2',
        folderName: 'Khởi động TOEIC 800+ • Contracts',
        accent: 'sky',
        pillCls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        btnCls: 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
    },
    {
        id: 'ielts_70',
        badge: 'CEFR C1 • IELTS 7.0+',
        title: 'Học thuật & Viết luận',
        desc: '20 động từ Học thuật Band 7–8 + 10 chuyên đề Đảo ngữ & Cấu trúc C1',
        deckId: 'ielts_academic_verbs',
        grammarModuleId: 'cefr_c1',
        folderName: 'Khởi động IELTS 7.0+ • Academic Verbs',
        accent: 'amber',
        pillCls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        btnCls: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-white'
    }
];

const EnglishQuickStartCard = ({
    userId,
    onSaveCard,
    onAddFolder,
    awardXP,
    onStartReview
}) => {
    const [loadingTrackId, setLoadingTrackId] = useState(null);
    const [completedTrack, setCompletedTrack] = useState(null);

    const handleQuickStart = async (track) => {
        if (!onSaveCard || loadingTrackId) return;
        setLoadingTrackId(track.id);
        try {
            const [themedData, grammarData] = await Promise.all([
                loadEnglishThemedDecks(),
                loadEnglishGrammar60()
            ]);

            const deck = (themedData?.decks || []).find(d => d.id === track.deckId) || themedData?.decks?.[0];
            const words = (deck?.words || []).slice(0, 20);

            let folderId = null;
            if (onAddFolder) {
                try {
                    folderId = await onAddFolder(track.folderName, track.desc);
                } catch (_) {
                    folderId = null;
                }
            }

            let savedWords = 0;
            for (const w of words) {
                const combinedNuance = [
                    w.collocations ? `Collocations: ${w.collocations}` : '',
                    w.nuance || ''
                ].filter(Boolean).join('\n');

                const ok = await onSaveCard({
                    front: w.front,
                    back: w.back,
                    definitionEn: w.definitionEn || '',
                    meaningJa: w.meaningJa || '',
                    ipa: w.ipa || '',
                    pos: w.pos || '',
                    level: w.level || track.badge,
                    wordFamily: w.wordFamily || '',
                    synonym: w.synonym || '',
                    example: w.example || '',
                    exampleMeaning: w.exampleMeaning || '',
                    nuance: combinedNuance,
                    targetLanguage: 'en',
                    folderId,
                    action: 'continue'
                });
                if (ok !== false) savedWords++;
            }

            const grammarMod = (grammarData?.modules || []).find(m => m.id === track.grammarModuleId);
            const grammarItems = (grammarMod?.items || []).slice(0, 10);
            for (const g of grammarItems) {
                await saveGrammarPointToSrs(userId, g.id);
            }

            window.dispatchEvent(new CustomEvent('srs-updated'));
            if (awardXP && savedWords > 0) {
                awardXP(20, 'Khởi động lộ trình Tiếng Anh');
            }
            setCompletedTrack({ ...track, savedWords, savedGrammar: grammarItems.length });
            showToast(
                `Đã nạp ${savedWords} từ vựng + ${grammarItems.length} điểm ngữ pháp ${track.badge} vào lộ trình SRS!`,
                'success'
            );
        } catch (err) {
            console.error('English Quick-Start error:', err);
            showToast('Không thể khởi tạo lộ trình lúc này. Vui lòng thử lại.', 'error');
        } finally {
            setLoadingTrackId(null);
        }
    };

    if (completedTrack) {
        return (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 rounded-3xl border-2 border-emerald-300 dark:border-emerald-700 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-sm font-black text-emerald-900 dark:text-emerald-100">
                            Đã sẵn sàng lộ trình {completedTrack.badge} ({completedTrack.title})!
                        </p>
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 mt-0.5">
                            Đã thêm {completedTrack.savedWords} thẻ từ vựng và {completedTrack.savedGrammar} chuyên đề ngữ pháp vào hàng đợi SRS của bạn.
                        </p>
                    </div>
                </div>
                {onStartReview && (
                    <button
                        type="button"
                        onClick={onStartReview}
                        className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                        Ôn tập ngay <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-b-4 border-emerald-200 dark:border-emerald-800/80 p-4 sm:p-5 space-y-3.5 shadow-xs animate-fade-in">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <Rocket className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                Khởi động nhanh 1 chạm
                            </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                            Chọn mục tiêu Tiếng Anh của bạn
                        </h2>
                    </div>
                </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Sổ tay Tiếng Anh của bạn đang trống. Chọn 1 mục tiêu bên dưới để tự động nạp ngay <strong>20 từ vựng trọng tâm + 10 chuyên đề ngữ pháp SRS</strong> và bắt đầu học luôn:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {QUICK_START_TRACKS.map(track => {
                    const isBusy = loadingTrackId === track.id;
                    return (
                        <div
                            key={track.id}
                            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
                        >
                            <div className="space-y-1.5">
                                <span className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-black border ${track.pillCls}`}>
                                    {track.badge}
                                </span>
                                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                    {track.title}
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                    {track.desc}
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={Boolean(loadingTrackId)}
                                onClick={() => handleQuickStart(track)}
                                className={`w-full py-2 rounded-xl border-b-3 active:translate-y-0.5 active:border-b-0 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${track.btnCls}`}
                            >
                                {isBusy ? (
                                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang nạp...</>
                                ) : (
                                    <>Bắt đầu lộ trình <ArrowRight className="w-3.5 h-3.5" /></>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnglishQuickStartCard;
