import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BookOpen, Languages, Layers, Video, FileCheck, MessageSquare,
    Library, Trophy, ChevronRight, Compass
} from 'lucide-react';
import { ROUTES } from '../../router';
import { useLanguage } from '../../context/LanguageContext';

/**
 * HomeStudyHub
 * Native app-style study hub giving 1-tap access to QuizKi's core learning spaces
 * (replaces the removed interactive roadmap with a crisp, scannable mobile + desktop bento grid).
 */
const HomeStudyHub = ({ isJapaneseMode = true }) => {
    const navigate = useNavigate();
    const { t } = useLanguage();

    const modules = isJapaneseMode ? [
        {
            id: 'books',
            title: t('home.hubBooksTitle', 'Giáo trình Sách'),
            subtitle: t('home.hubBooksSub', 'Minna, Mimikara, Tango N5–N1'),
            icon: BookOpen,
            iconClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
            route: ROUTES.BOOKS,
        },
        {
            id: 'kanji',
            title: t('home.hubKanjiTitle', '2.136 Hán tự Kanji'),
            subtitle: t('home.hubKanjiSub', 'Nét viết động, bộ thủ & Hán Việt'),
            icon: Languages,
            iconClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
            route: ROUTES.KANJI_STUDY,
        },
        {
            id: 'grammar',
            title: t('home.hubGrammarTitle', 'Ngữ pháp & Sổ tay'),
            subtitle: t('home.hubGrammarSub', 'Mẫu câu N5–N1 & so sánh sắc thái'),
            icon: Layers,
            iconClass: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25',
            route: ROUTES.GRAMMAR_STUDY,
        },
        {
            id: 'video-kaiwa',
            title: t('home.hubShadowingTitle', 'Video Shadowing'),
            subtitle: t('home.hubShadowingSub', 'Luyện nghe nói theo video bản xứ'),
            icon: Video,
            iconClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
            route: ROUTES.VIDEO_KAIWA,
        },
        {
            id: 'jlpt-test',
            title: t('home.hubJlptTitle', 'Đề thi thử JLPT'),
            subtitle: t('home.hubJlptSub', 'Bấm giờ & giải thích chi tiết AI'),
            icon: FileCheck,
            iconClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
            route: ROUTES.JLPT_TEST,
        },
        {
            id: 'ai-kaiwa',
            title: t('home.hubKaiwaTitle', 'Phòng Kaiwa AI'),
            subtitle: t('home.hubKaiwaSub', 'Đối thoại giọng nói 1-1 thực tế'),
            icon: MessageSquare,
            iconClass: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
            route: ROUTES.JLPT_KAIWA,
        },
    ] : [
        {
            id: 'vocab-library',
            title: t('home.hubLibraryTitle', 'Thư viện Từ vựng'),
            subtitle: t('home.hubLibrarySub', 'Quản lý thư mục & sổ tay cá nhân'),
            icon: Library,
            iconClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
            route: ROUTES.VOCAB_LIST,
        },
        {
            id: 'books',
            title: t('home.hubBooksTitle', 'Kho Giáo trình'),
            subtitle: t('home.hubBooksSub', 'Bộ từ vựng chuẩn theo chủ đề'),
            icon: BookOpen,
            iconClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
            route: ROUTES.BOOKS,
        },
        {
            id: 'video-kaiwa',
            title: t('home.hubShadowingTitle', 'Video Shadowing'),
            subtitle: t('home.hubShadowingSub', 'Luyện phản xạ nghe & phát âm'),
            icon: Video,
            iconClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
            route: ROUTES.VIDEO_KAIWA,
        },
        {
            id: 'hub',
            title: t('home.hubLeaderboardTitle', 'Bảng xếp hạng'),
            subtitle: t('home.hubLeaderboardSub', 'Cộng đồng & tiến độ thi đua'),
            icon: Trophy,
            iconClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
            route: ROUTES.HUB,
        },
    ];

    return (
        <section className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Compass className="w-4 h-4 stroke-[2.4]" />
                    </div>
                    <h2 className="font-black text-sm sm:text-base text-slate-900 dark:text-white tracking-tight truncate">
                        {t('home.studySpaceTitle', 'Không gian học tập')}
                    </h2>
                </div>
                <button
                    type="button"
                    onClick={() => navigate(ROUTES.VOCAB_LIST)}
                    className="text-[11px] sm:text-xs font-extrabold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                >
                    <span>{t('tabs.library', 'Thư viện')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {modules.map((mod) => {
                    const Icon = mod.icon;
                    return (
                        <button
                            key={mod.id}
                            type="button"
                            onClick={() => navigate(mod.route)}
                            className="group flex flex-col justify-between p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 sm:border-2 sm:border-b-4 hover:border-emerald-400 dark:hover:border-emerald-500/70 active:scale-[0.98] sm:active:translate-y-0.5 transition-all text-left select-none cursor-pointer min-h-[92px] sm:min-h-[112px]"
                        >
                            <div className="flex items-center justify-between gap-2 w-full mb-2">
                                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${mod.iconClass}`}>
                                    <Icon className="w-[18px] h-[18px] stroke-[2.3]" />
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[13px] sm:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">
                                    {mod.title}
                                </div>
                                <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-snug mt-0.5 line-clamp-1">
                                    {mod.subtitle}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
};

export default HomeStudyHub;
