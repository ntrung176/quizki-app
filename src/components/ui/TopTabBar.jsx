import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';

const isTabActive = (tab, pathname, search, isEnglishMode = false) => {
    const searchParams = new URLSearchParams(search);
    const from = searchParams.get('from');

    if (pathname.startsWith('/grammar/detail') || pathname.startsWith('/grammar/practice')) {
        if (from === 'list') {
            return tab.id === 'grammar-list';
        }
        if (from === 'saved') {
            return tab.id === 'grammar-saved';
        }
        return tab.id === 'grammar-study';
    }

    if (pathname.startsWith('/kanji/list/')) {
        if (from === 'saved') {
            return tab.id === 'kanji-saved';
        }
        return tab.id === 'kanji-list';
    }

    if (tab.id === 'grammar-study') {
        return pathname === '/grammar' || 
               pathname === '/grammar/study' || 
               pathname.startsWith('/grammar/textbook');
    }

    if (tab.id === 'grammar-specialized') {
        return pathname.startsWith('/grammar/curriculum') ||
               pathname.startsWith('/grammar/nuances') ||
               pathname.startsWith('/grammar/cheatsheets');
    }

    if (tab.id === 'grammar-notebook') {
        return pathname.startsWith('/grammar/notebook');
    }

    if (tab.id === 'vocab-books' && isEnglishMode) {
        return pathname === '/english/vocab';
    }

    return pathname === tab.route || (tab.exact === false && pathname.startsWith(tab.route));
};

const getThemeClasses = () => {
    return {
        bg: 'bg-emerald-500 border-b-2 sm:border-b-4 border-emerald-700',
        shadow: 'shadow-emerald-500/10 dark:shadow-emerald-950/10',
    };
};

const TopTabBar = ({ tabs, theme }) => {
    const location = useLocation();
    const { t, language } = useLanguage();
    const { isEnglishMode } = useTargetLanguage();
    const containerRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0, animated: false });
    const isMounted = useRef(false);

    const themeClasses = getThemeClasses(location.pathname, tabs, theme);

    const getTabLabel = (tab) => {
        if (tab.id === 'vocab-review' || tab.id === 'kanji-review' || tab.id === 'grammar-review') {
            return t('tabs.review', 'Ôn tập');
        }
        if (tab.id === 'vocab-list') return t('tabs.library', 'Sổ tay');
        if (tab.id === 'vocab-add') return t('tabs.addSet', 'Thêm từ vựng');
        if (tab.id === 'vocab-books') return isEnglishMode ? 'Kho TOEIC / IELTS' : t('tabs.curriculum', 'Giáo trình');
        if (tab.id === 'kanji-study' || tab.id === 'grammar-study') {
            return t('tabs.lessons', 'Bài học');
        }
        if (tab.id === 'kanji-saved' || tab.id === 'grammar-saved') return t('tabs.saved', 'Đã lưu');
        if (tab.id === 'kanji-list' || tab.id === 'grammar-list') return t('tabs.search', 'Tra cứu');
        if (tab.id === 'grammar-specialized') return t('tabs.specialized', 'Chuyên đề');
        if (tab.id === 'grammar-notebook') return t('tabs.grammarNotebook', 'Sổ tay ngữ pháp');
        if (tab.id === 'grammar-nuances') return t('tabs.mindmap', 'Bản đồ tư duy');
        if (tab.id === 'grammar-curriculum') return t('tabs.topics', 'Chủ đề');
        if (tab.id === 'grammar-cheatsheets') return t('tabs.cheatsheets', 'Sổ tay chuyên đề');
        return tab.label;
    };

    const updateIndicator = (animate = true) => {
        if (!containerRef.current) return;
        const activeIndex = tabs.findIndex(tab => isTabActive(tab, location.pathname, location.search, isEnglishMode));

        if (activeIndex >= 0) {
            const tabsElements = containerRef.current.querySelectorAll('.tab-item');
            const activeElement = tabsElements[activeIndex];
            
            if (activeElement) {
                setIndicatorStyle({
                    left: activeElement.offsetLeft,
                    width: activeElement.offsetWidth,
                    opacity: 1,
                    animated: animate
                });

                // Auto-center active tab in horizontal scroll on mobile without shifting the parent window
                if (scrollContainerRef.current) {
                    const scrollContainer = scrollContainerRef.current;
                    const containerWidth = scrollContainer.clientWidth;
                    const scrollWidth = scrollContainer.scrollWidth;
                    
                    if (scrollWidth > containerWidth) {
                        const targetLeft = activeElement.offsetLeft - (containerWidth / 2) + (activeElement.offsetWidth / 2);
                        scrollContainer.scrollTo({
                            left: Math.max(0, targetLeft),
                            behavior: animate ? 'smooth' : 'auto'
                        });
                    }
                }
            }
        } else {
            setIndicatorStyle(prev => ({ ...prev, opacity: 0 }));
        }
    };

    // Use async requestAnimationFrame in useEffect to prevent blocking layout reflow on mobile
    useEffect(() => {
        let frameId = requestAnimationFrame(() => {
            updateIndicator(isMounted.current);
            isMounted.current = true;
        });
        return () => {
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [location.pathname, location.search, tabs, language, isEnglishMode]);

    // Handle resize smoothly
    useEffect(() => {
        const handleResize = () => updateIndicator(false);
        window.addEventListener('resize', handleResize, { passive: true });
        return () => window.removeEventListener('resize', handleResize);
    }, [tabs]);

    const useEqualMobileGrid = tabs.length >= 2 && tabs.length <= 5;
    const mobileGridColsClass = tabs.length === 2
        ? 'grid grid-cols-2'
        : tabs.length === 3
            ? 'grid grid-cols-3'
            : tabs.length === 4
                ? 'grid grid-cols-4'
                : 'grid grid-cols-5';

    const getMobileShortLabel = (tab, fullLabel) => {
        if (tab.id === 'vocab-add') return t('common.add', 'Thêm');
        if (tab.id === 'vocab-books' && isEnglishMode) return 'Kho từ';
        if (tab.id === 'grammar-notebook') return t('tabs.notebookShort', 'Sổ tay');
        return fullLabel;
    };

    return (
        <div className="w-full relative z-20 pt-2 pb-1 px-3 sm:px-4 flex justify-center">
            {/* Native Segmented Capsule on Mobile (fits all 4-5 tabs with 0 cutoff & full Vietnamese accents) */}
            <div 
                ref={scrollContainerRef}
                className={`w-full sm:w-auto max-w-full sm:max-w-max p-1 sm:p-1.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 sm:border-2 sm:border-b-4 shadow-sm transition-shadow duration-200 ${useEqualMobileGrid ? 'overflow-hidden sm:overflow-x-auto' : 'overflow-x-auto touch-pan-x'} no-scrollbar ${themeClasses.shadow}`}
            >
                <div
                    className={`relative items-center ${
                        useEqualMobileGrid
                            ? `${mobileGridColsClass} gap-0.5 sm:gap-1 sm:flex sm:justify-between w-full sm:w-auto`
                            : 'flex justify-start sm:justify-between w-max sm:w-auto min-w-full space-x-1'
                    }`}
                    ref={containerRef}
                >
                    {/* Sliding Capsule Pill Indicator (GPU-accelerated translate3d) */}
                    <div 
                        className={`absolute top-0 bottom-0 rounded-xl ${themeClasses.bg} shadow-xs z-0 transform-gpu ${
                            indicatorStyle.animated ? 'transition-all duration-250 ease-out' : 'transition-none'
                        }`}
                        style={{ 
                            transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
                            width: `${indicatorStyle.width}px`,
                            opacity: indicatorStyle.opacity,
                            willChange: 'transform, width'
                        }}
                    />

                    {tabs.map((tab) => {
                        const isActive = isTabActive(tab, location.pathname, location.search, isEnglishMode);
                        
                        let destination = tab.route;
                        if (tab.id === 'vocab-books' && isEnglishMode) {
                            destination = '/english/vocab';
                        } else if (tab.id === 'kanji-study') {
                            const lastLesson = localStorage.getItem('last_kanji_lesson');
                            if (lastLesson) {
                                destination = lastLesson;
                            }
                        }

                        const label = getTabLabel(tab);
                        const mobileShortLabel = getMobileShortLabel(tab, label);
                        const hasShortMobileLabel = mobileShortLabel !== label;

                        return (
                            <Link
                                key={tab.id}
                                to={destination}
                                onClick={() => {
                                    if (tab.id === 'vocab-add') {
                                        setTimeout(() => {
                                            window.scrollTo({ top: document.body.scrollHeight + 500, behavior: 'smooth' });
                                        }, 100);
                                    }
                                }}
                                className={`tab-item group relative z-10 shrink-0 flex ${
                                    useEqualMobileGrid
                                        ? `flex-col sm:flex-row justify-center gap-0.5 sm:gap-1.5 px-0.5 sm:px-4 py-1.5 sm:py-2.5 min-h-[48px] sm:min-h-[40px] ${tabs.length === 5 ? 'text-[10px]' : 'text-[10.5px]'}`
                                        : 'flex-row justify-center space-x-1.5 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[42px] sm:min-h-[40px] text-xs'
                                } items-center sm:text-sm font-black whitespace-nowrap rounded-xl transition-all duration-150 select-none active:scale-95 ${
                                    isActive
                                        ? 'text-white drop-shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                                }`}
                            >
                                {tab.icon && (
                                    <tab.icon className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 stroke-[2.2]" />
                                )}
                                {hasShortMobileLabel ? (
                                    <>
                                        <span className="hidden sm:inline leading-normal">{label}</span>
                                        <span className="inline sm:hidden leading-snug pt-0.5">{mobileShortLabel}</span>
                                    </>
                                ) : (
                                    <span className="leading-snug pt-0.5 sm:pt-0 sm:leading-normal">{label}</span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default React.memo(TopTabBar);

