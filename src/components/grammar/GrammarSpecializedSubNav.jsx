import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutGrid, Brain, Bookmark } from 'lucide-react';
import { ROUTES } from '../../router';

const SUB_TABS = [
    {
        id: 'curriculum',
        label: 'Chủ đề theo cấp độ',
        shortLabel: 'Chủ đề',
        icon: LayoutGrid,
        route: ROUTES.GRAMMAR_CURRICULUM,
        match: (path) => path.startsWith('/grammar/curriculum')
    },
    {
        id: 'nuances',
        label: 'Bản đồ tư duy',
        shortLabel: 'Tư duy',
        icon: Brain,
        route: ROUTES.GRAMMAR_NUANCES,
        match: (path) => path.startsWith('/grammar/nuances')
    },
    {
        id: 'cheatsheets',
        label: 'Sổ tay chuyên đề',
        shortLabel: 'Chuyên đề',
        icon: Bookmark,
        route: ROUTES.GRAMMAR_CHEATSHEETS,
        match: (path) => path.startsWith('/grammar/cheatsheets')
    }
];

export const GrammarSpecializedSubNav = () => {
    const navigate = useNavigate();
    const location = useLocation();

    return (
        <div className="w-full flex items-center justify-center py-0.5 sm:py-2 mb-1 sm:mb-3">
            <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 sm:p-1.5 bg-slate-100/95 dark:bg-slate-800/95 backdrop-blur-md rounded-2xl border sm:border-2 border-slate-200 dark:border-slate-700/80 shadow-xs gap-1 sm:gap-1.5">
                {SUB_TABS.map((tab) => {
                    const isActive = tab.match(location.pathname);
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => navigate(tab.route)}
                            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-black leading-snug transition-all cursor-pointer whitespace-nowrap select-none border sm:border-2 active:translate-y-0.5 ${
                                isActive
                                    ? 'bg-emerald-500 border-emerald-600 border-b-3 sm:border-b-4 border-b-emerald-700 text-white shadow-xs'
                                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60 hover:text-emerald-600 dark:hover:text-emerald-400'
                            }`}
                        >
                            <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                            <span className="sm:hidden">{tab.shortLabel}</span>
                            <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default GrammarSpecializedSubNav;

