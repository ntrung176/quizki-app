import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTargetLanguage, SUPPORTED_TARGET_LANGUAGES } from '../../context/TargetLanguageContext';
import { useLanguage } from '../../context/LanguageContext';
import { ChevronDown, Check, Globe } from 'lucide-react';
import { showToast } from '../../utils/toast';
import FlagIcon from './FlagIcon';

const TargetLanguageSelector = ({ minimal = false, isAdmin = false, align = 'left', fullWidth = false }) => {
    const { t } = useLanguage();
    const { targetLanguage, setTargetLanguage, activeTargetConfig } = useTargetLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [menuStyle, setMenuStyle] = useState(null);
    const dropdownRef = useRef(null);
    const menuRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

    const updatePosition = useCallback(() => {
        if (!dropdownRef.current) return;
        const rect = dropdownRef.current.getBoundingClientRect();
        const margin = 12;
        const desiredWidth = minimal ? 208 : 232;
        const menuWidth = Math.min(desiredWidth, window.innerWidth - margin * 2);
        const preferredLeft = align === 'right' ? rect.right - menuWidth : rect.left;
        const left = Math.max(margin, Math.min(preferredLeft, window.innerWidth - menuWidth - margin));

        const spaceAbove = rect.top;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openDown = spaceAbove < 190 && spaceBelow > spaceAbove;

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
    }, [align, minimal]);

    useLayoutEffect(() => {
        if (!isOpen) return;
        updatePosition();
    }, [isOpen, updatePosition]);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event) => {
            const inTrigger = dropdownRef.current && dropdownRef.current.contains(event.target);
            const inMenu = menuRef.current && menuRef.current.contains(event.target);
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

    const handleSelectLanguage = (langCode) => {
        if (targetLanguage === langCode) {
            setIsOpen(false);
            return;
        }

        const selectedLang = SUPPORTED_TARGET_LANGUAGES.find(l => l.code === langCode);
        if (selectedLang?.disabled && !isAdmin) {
            showToast(`Tính năng học ${selectedLang.name} đang trong quá trình phát triển (Chỉ dành cho Admin thử nghiệm)!`, 'info');
            setIsOpen(false);
            return;
        }

        setTargetLanguage(langCode, isAdmin);
        setIsOpen(false);
        const targetName = t(`languages.${langCode}`, selectedLang?.name || langCode);
        showToast((t('common.switchedTo', 'Đã chuyển sang {name}!') || '').replace('{name}', `${targetName}${selectedLang?.disabled ? ' (BETA)' : ''}`), 'success');

        const path = location.pathname.toLowerCase();
        // Nếu đang ở bất kỳ sổ tay, màn hình sửa, ôn tập, hoặc trang đặc thù:
        // Chuyển hướng an toàn về Thư viện từ vựng (/vocab/sets) để load dữ liệu mới sạch vẽ 100%
        if (path.includes('/set') || path.includes('/study') || path.includes('/flashcard') || path.includes('/review') || path.includes('/kanji') || path.includes('/grammar') || path.includes('/kaiwa')) {
            setTimeout(() => {
                navigate('/vocab/sets');
            }, 150);
        } else {
            setTimeout(() => {
                window.location.reload();
            }, 200);
        }
    };

    if (minimal) {
        return (
            <div className="relative inline-block text-left" ref={dropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    title={`${t('common.studyTarget', 'Ngôn ngữ muốn học')}: ${t(`languages.${activeTargetConfig.code}`, activeTargetConfig.name)}`}
                    className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg hover:scale-105 active:scale-95 transition-all shadow-sm cursor-pointer"
                >
                    <FlagIcon countryCode={activeTargetConfig?.countryCode} fallbackFlag={activeTargetConfig?.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs" />
                </button>

                {isOpen && menuStyle && createPortal(
                    <div
                        ref={menuRef}
                        data-language-dropdown="true"
                        style={menuStyle}
                        className="rounded-2xl bg-white dark:bg-slate-800 shadow-2xl border border-slate-200 dark:border-slate-700 p-1.5 animate-in fade-in zoom-in-95 duration-150"
                    >
                        <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase px-2 py-1 tracking-wider">
                            {t('common.studyTarget', 'NGÔN NGỮ MUỐN HỌC')}
                        </div>
                        {SUPPORTED_TARGET_LANGUAGES.map((lang) => {
                            const isSelected = targetLanguage === lang.code;
                            const isRestricted = lang.disabled && !isAdmin;
                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => handleSelectLanguage(lang.code)}
                                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isRestricted
                                            ? 'opacity-70 bg-slate-50 dark:bg-slate-800/40 text-slate-400'
                                            : isSelected
                                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <FlagIcon countryCode={lang.countryCode} fallbackFlag={lang.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs" />
                                        <span>{t(`languages.${lang.code}`, lang.name)}</span>
                                    </span>
                                    {lang.disabled ? (
                                        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${
                                            isAdmin
                                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                                                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                                        }`}>
                                            {isAdmin ? 'BETA' : t('common.inDevelopment', 'Đang phát triển')}
                                        </span>
                                    ) : (
                                        isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    )}
                                </button>
                            );
                        })}
                    </div>,
                    document.body
                )}
            </div>
        );
    }

    return (
        <div className={`relative ${fullWidth ? 'block w-full' : 'inline-block'} text-left`} ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`${fullWidth ? 'w-full justify-between' : ''} flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-850 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 text-slate-800 dark:text-slate-100 text-xs font-bold transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98] cursor-pointer`}
            >
                <span className="flex items-center gap-2 min-w-0">
                    <FlagIcon countryCode={activeTargetConfig?.countryCode} fallbackFlag={activeTargetConfig?.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs shrink-0" />
                    <span className="hidden sm:inline font-bold text-emerald-600 dark:text-emerald-400 truncate">{t(`languages.${activeTargetConfig.code}`, activeTargetConfig.name)}</span>
                    <span className="sm:hidden font-mono">{activeTargetConfig.code.toUpperCase()}</span>
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && menuStyle && createPortal(
                <div
                    ref={menuRef}
                    data-language-dropdown="true"
                    style={menuStyle}
                    className="rounded-2xl bg-white dark:bg-slate-800 shadow-2xl border border-slate-200 dark:border-slate-700 p-2 animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-700 mb-1 flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-emerald-500" />
                        <span>{t('common.studyTarget', 'NGÔN NGỮ MUỐN HỌC')}</span>
                    </div>

                    <div className="space-y-1 pt-1">
                        {SUPPORTED_TARGET_LANGUAGES.map((lang) => {
                            const isSelected = targetLanguage === lang.code;
                            const isRestricted = lang.disabled && !isAdmin;
                            return (
                                <button
                                    key={lang.code}
                                    type="button"
                                    onClick={() => handleSelectLanguage(lang.code)}
                                    className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isRestricted
                                            ? 'opacity-70 bg-slate-50 dark:bg-slate-800/40 text-slate-400 border border-slate-100 dark:border-slate-700/50'
                                            : isSelected
                                                ? 'bg-gradient-to-r from-emerald-50 to-sky-50 dark:from-emerald-950/60 dark:to-sky-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 shadow-sm'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-transparent'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <FlagIcon countryCode={lang.countryCode} fallbackFlag={lang.flag} className="w-5 h-3.5 object-cover rounded-xs shadow-xs" />
                                        <div className="text-left">
                                            <div className="leading-tight flex items-center gap-1.5">
                                                <span>{t(`languages.${lang.code}`, lang.name)}</span>
                                                {lang.disabled && (
                                                    <span className={`text-[9px] font-semibold px-1.5 py-0.2 rounded-md ${
                                                        isAdmin
                                                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300'
                                                            : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                                                    }`}>
                                                        {isAdmin ? 'BETA' : t('common.inDevelopment', 'Đang phát triển')}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[9px] font-normal text-slate-400 font-mono mt-0.5">{lang.testName} • {lang.characterSystem}</div>
                                        </div>
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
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

export default TargetLanguageSelector;
