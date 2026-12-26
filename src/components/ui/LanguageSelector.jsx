import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage, SUPPORTED_LANGUAGES } from '../../context/LanguageContext';
import { Globe, ChevronDown, Check } from 'lucide-react';
import FlagIcon from './FlagIcon';

const LanguageSelector = ({ compact = false, minimal = false, direction = 'up', align = 'right', fullWidth = false }) => {
    const { language, setLanguage, currentLangObj, t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [menuStyle, setMenuStyle] = useState(null);
    const dropdownRef = useRef(null);
    const menuRef = useRef(null);

    const updatePosition = useCallback(() => {
        if (!dropdownRef.current) return;
        const rect = dropdownRef.current.getBoundingClientRect();
        const margin = 12;
        const menuWidth = Math.min(200, window.innerWidth - margin * 2);
        const preferredLeft = align === 'left' ? rect.left : rect.right - menuWidth;
        const left = Math.max(margin, Math.min(preferredLeft, window.innerWidth - menuWidth - margin));

        const spaceAbove = rect.top;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openDown = direction === 'down' || (spaceAbove < 210 && spaceBelow > spaceAbove);

        if (openDown) {
            setMenuStyle({
                position: 'fixed',
                top: `${Math.min(rect.bottom + 8, window.innerHeight - margin)}px`,
                left: `${left}px`,
                width: `${menuWidth}px`,
                zIndex: 9999,
            });
        } else {
            setMenuStyle({
                position: 'fixed',
                bottom: `${Math.max(margin, window.innerHeight - rect.top + 8)}px`,
                left: `${left}px`,
                width: `${menuWidth}px`,
                zIndex: 9999,
            });
        }
    }, [align, direction]);

    useLayoutEffect(() => {
        if (!isOpen) return;
        updatePosition();
    }, [isOpen, updatePosition]);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e) => {
            const inTrigger = dropdownRef.current && dropdownRef.current.contains(e.target);
            const inMenu = menuRef.current && menuRef.current.contains(e.target);
            if (!inTrigger && !inMenu) {
                setIsOpen(false);
            }
        };
        const handleReposition = () => updatePosition();
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
        };
    }, [isOpen, updatePosition]);

    return (
        <div className={`relative ${fullWidth ? 'block w-full' : 'inline-block'} text-left`} ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`${fullWidth ? 'w-full justify-between' : 'justify-center'} inline-flex items-center transition-all cursor-pointer border shadow-sm ${
                    minimal
                        ? 'w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-base'
                        : compact
                            ? 'px-2.5 py-1.5 rounded-xl gap-1.5 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700'
                            : 'px-3 py-2 rounded-xl gap-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white text-xs font-bold hover:border-cyan-500/50'
                }`}
                title={t('common.selectLanguage', 'Chọn ngôn ngữ')}
            >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                    <FlagIcon countryCode={currentLangObj?.countryCode} fallbackFlag={currentLangObj?.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs shrink-0" />
                    {!minimal && <span className="font-mono uppercase font-black ml-0.5">{currentLangObj.code}</span>}
                </span>
                {!minimal && <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />}
            </button>

            {isOpen && menuStyle && createPortal(
                <div
                    ref={menuRef}
                    data-language-dropdown="true"
                    style={menuStyle}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                            <Globe className="w-3 h-3 text-cyan-500" />
                            {t('common.selectLanguage')}
                        </span>
                    </div>

                    <div className="max-h-60 overflow-y-auto scrollbar-hide py-1">
                        {SUPPORTED_LANGUAGES.map((lang) => {
                            const isSelected = language === lang.code;
                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => {
                                        setLanguage(lang.code);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer text-left ${
                                        isSelected
                                            ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <FlagIcon countryCode={lang.countryCode} fallbackFlag={lang.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs" />
                                        <div>
                                            <p className="font-semibold leading-none">{lang.name}</p>
                                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">{lang.country}</p>
                                        </div>
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 text-cyan-500 stroke-[3]" />}
                                </button>
                            );
                        })}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default LanguageSelector;
