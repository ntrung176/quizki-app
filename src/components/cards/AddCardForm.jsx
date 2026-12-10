import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Wand2, Loader2, Image as ImageIcon, Check, X, Languages, ChevronDown, CreditCard, Trash2, Folder, PenTool, RotateCcw, AlertTriangle, Cpu, FileJson, Camera, Wrench } from 'lucide-react';
import { POS_TYPES, ENGLISH_POS_TYPES, KOREAN_POS_TYPES, JLPT_LEVELS, getPosLabel } from '../../config/constants'
import { compressImage } from '../../utils/image';

import { TopTabBar } from '../ui';
import { SectionErrorBoundary } from '../ErrorBoundary';
import { VOCAB_TABS } from '../../config/tabs';
import { showToast } from '../../utils/toast';
import BatchAiModal from './BatchAiModal';
import JsonImportModal from './JsonImportModal';
import PremiumLockedModal from '../ui/PremiumLockedModal';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { getLanguageService, isEnglishCard, isKoreanCard } from '../../languages';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';

const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
};

export const CardEditorItem = ({
    card,
    index,
    isActive,
    onActivate,
    onUpdate,
    onDelete,
    onAiAssist,
    onGenerateMoreExample,
    aiCreditsRemaining,
    isAiLoading,
    frontInputRef
}) => {
    const { t, language } = useLanguage();
    const { isEnglishMode, isKoreanMode } = useTargetLanguage();
    const cardIsEnglish = isEnglishCard(card, isEnglishMode);
    const cardIsKorean = isKoreanCard(card, isKoreanMode);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [isGeneratingExample, setIsGeneratingExample] = useState(false);
    const [showHandwriting, setShowHandwriting] = useState(false);
    const [posDropdownOpen, setPosDropdownOpen] = useState(false);
    const [showLevels, setShowLevels] = useState(false);

    useEffect(() => {
        if (!posDropdownOpen) {
            setShowLevels(false);
        }
    }, [posDropdownOpen]);
    const [handwritingSuggestions, setHandwritingSuggestions] = useState([]);
    const handwritingStrokesRef = useRef([]);
    const currentStrokeRef = useRef({ xs: [], ys: [] });
    const recognitionTimeoutRef = useRef(null);

    const recognizeHandwriting = async (strokes, canvasWidth, canvasHeight) => {
        if (!strokes || strokes.length === 0) return;
        try {
            const ink = strokes.map(s => [s.xs, s.ys]);
            const payload = JSON.stringify({
                options: 'enable_pre_space',
                requests: [{
                    writing_guide: { writing_area_width: canvasWidth, writing_area_height: canvasHeight },
                    ink: ink,
                    language: 'ja'
                }]
            });
            const resp = await fetch('https://inputtools.google.com/request?itc=ja-t-i0-handwrit&app=translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            });
            const data = await resp.json();
            if (data && data[0] === 'SUCCESS' && data[1] && data[1][0]) {
                const candidates = data[1][0][1] || [];
                const suggestions = candidates
                    .filter(char => char.length === 1)
                    .map((char, idx) => ({
                        id: `hw_${idx}`,
                        character: char
                    }))
                    .slice(0, 18);
                setHandwritingSuggestions(suggestions);
            }
        } catch (err) {
            console.warn('Google handwriting API failed:', err.message);
        }
    };

    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedBase64 = await compressImage(file);
                onUpdate(card.id, 'imageBase64', compressedBase64);
            } catch (error) {
                console.error("Lỗi nén ảnh:", error);
                showToast(language === 'vi' ? "Không thể xử lý ảnh này." : "Cannot process this image.", 'error');
            }
        }
    };

    const handleGenerateExample = async (meaning) => {
        if (!onGenerateMoreExample || !card.front || !meaning) return;
        setIsGeneratingExample(true);
        const aiData = await onGenerateMoreExample(card.front, meaning, card.level);
        if (aiData && aiData.example && aiData.exampleMeaning) {
            onUpdate(card.id, 'example', card.example ? `${card.example}\n${aiData.example}` : aiData.example);
            onUpdate(card.id, 'exampleMeaning', card.exampleMeaning ? `${card.exampleMeaning}\n${aiData.exampleMeaning}` : aiData.exampleMeaning);
        }
        setIsGeneratingExample(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onAiAssist(card.id);
        } else if (e.key === 'g' && (e.altKey || e.metaKey)) {
            e.preventDefault();
            onAiAssist(card.id);
        }
    };

    if (!isActive) {
        return (
            <div 
                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-md border border-slate-200 dark:border-slate-800 hover:shadow-lg cursor-pointer transition-all group flex items-start gap-3 sm:gap-4"
                onClick={() => onActivate(card.id)}
            >
                <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs sm:text-sm shrink-0">
                    {index + 1}
                </div>
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-2 gap-2.5 sm:gap-6">
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-1.5 sm:pb-2">
                        <p className={`text-sm sm:text-lg font-bold ${card.front ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500 italic'} truncate`}>
                            {card.front || (isKoreanMode ? t('forms.termPlaceholderKo', 'Thuật ngữ (Tiếng Hàn)') : isEnglishMode ? t('forms.termPlaceholderEn', 'Thuật ngữ (Tiếng Anh)') : t('forms.termPlaceholderJa', 'Thuật ngữ (Tiếng Nhật)'))}
                        </p>
                        <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                            {card.reading ? `${card.reading} • ` : (card.ipa ? `${card.ipa} • ` : '')}{t('forms.term', 'THUẬT NGỮ')}
                        </p>
                    </div>
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-1.5 sm:pb-2">
                        <p className={`text-sm sm:text-lg font-bold ${card.back ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500 italic'} truncate`}>
                            {card.back || (isEnglishMode ? t('forms.definitionPlaceholderEn', 'Định nghĩa (Tiếng Anh)') : t('forms.definitionPlaceholderJa', 'Định nghĩa (Tiếng Việt)'))}
                        </p>
                        <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">{t('forms.definitionLabel', 'ĐỊNH NGHĨA')}</p>
                    </div>
                </div>
                <button 
                    onClick={(e) => onDelete(e, card.id)} 
                    className="p-1.5 text-slate-300 hover:text-red-500 dark:text-slate-600 dark:hover:text-red-400 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                    title={t('forms.deleteCard', 'Xóa thẻ')}
                >
                    <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 md:p-8 shadow-sm border border-slate-200/90 dark:border-slate-800 transition-all relative space-y-3.5 sm:space-y-6">
            {/* Card Header Info */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/65 pb-3 sm:pb-4">
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-black text-xs sm:text-sm tabular-nums">
                        {index + 1}
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200/70 dark:border-slate-700/70 text-slate-500 dark:text-slate-400 text-[11px] font-bold">
                        <Languages className="w-3.5 h-3.5" />
                        <span>{isKoreanMode ? 'KO-VI' : isEnglishMode ? 'EN-VI' : 'JA-VI'}</span>
                    </div>
                </div>
                <button 
                    type="button"
                    onClick={(e) => onDelete(e, card.id)} 
                    className="w-9 h-9 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors flex items-center justify-center cursor-pointer active:scale-95"
                    title={t('forms.deleteCard', 'Xóa thẻ')}
                >
                    <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
            </div>

            <div className="space-y-4 sm:space-y-5">
                {/* Thuật ngữ & Định nghĩa */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div>
                        <label className="block text-[10.5px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{isKoreanMode ? (t('forms.term', 'THUẬT NGỮ') + ' (Tiếng Hàn)') : isEnglishMode ? (t('forms.term', 'THUẬT NGỮ') + ' (Tiếng Anh)') : t('forms.japaneseTerm', 'THUẬT NGỮ (TIẾNG NHẬT)')} *</label>
                        <div className="flex items-end gap-2">
                            <input
                                type="text"
                                value={card.front}
                                onChange={(e) => onUpdate(card.id, 'front', e.target.value)}
                                onKeyDown={handleKeyDown}
                                ref={frontInputRef}
                                required
                                placeholder={isKoreanMode ? t('forms.termPlaceholderKo', 'Ví dụ: 학교') : isEnglishMode ? t('forms.termPlaceholderEn', 'Ví dụ: Intelligence') : t('forms.termPlaceholderJa', 'Ví dụ: 食べる')}
                                className="w-full min-w-0 bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 py-2 text-lg sm:text-2xl font-bold text-slate-800 dark:text-white outline-none transition-colors"
                            />
                            
                            {!isEnglishMode && !isKoreanMode && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowHandwriting(!showHandwriting);
                                        if (!showHandwriting) {
                                            setHandwritingSuggestions([]);
                                            handwritingStrokesRef.current = [];
                                            currentStrokeRef.current = { xs: [], ys: [] };
                                        }
                                    }}
                                    className={`flex items-center justify-center w-10 h-10 sm:w-auto sm:px-3.5 rounded-xl sm:rounded-2xl border-b-4 font-bold text-sm transition-all flex-shrink-0 active:translate-y-0.5 active:border-b-2 cursor-pointer select-none ${
                                        showHandwriting
                                            ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-700 text-sky-600 dark:text-sky-400'
                                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                    title={t('forms.drawKanji', 'Vẽ để chọn Kanji')}
                                >
                                    <span className="font-japanese font-bold text-base">あ</span>
                                </button>
                            )}

                            {onAiAssist && (
                                <button
                                    type="button"
                                    onClick={() => onAiAssist(card.id)}
                                    disabled={isAiLoading || !card.front.trim()}
                                    className="flex items-center justify-center gap-1 h-10 px-3 bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white rounded-xl sm:rounded-2xl transition-all font-black text-xs disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer select-none"
                                    title={t('forms.aiAutoFill', 'Tự động điền thông tin bằng AI (Alt+G) — Tốn 1 Credit AI')}
                                >
                                    {isAiLoading ? (
                                        <Loader2 className="animate-spin w-4 h-4" />
                                    ) : (
                                        <>
                                            <span className="tracking-wide">AI</span>
                                            <AiCostTag featureId="vocab_gen" darkBg />
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Handwriting Recognition Section */}
                        {showHandwriting && (
                            <div className="mt-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm space-y-3 relative z-10">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                        <PenTool className="w-3.5 h-3.5 text-sky-500" /> {t('forms.drawKanji', 'Vẽ chữ Kanji để nhập')}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {handwritingStrokesRef.current.length > 0 && (
                                            <span className="text-[9px] text-gray-400 font-mono">{t('forms.strokesCount', '{count} nét').replace('{count}', handwritingStrokesRef.current.length)}</span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const canvas = document.getElementById(`handwriting-canvas-${card.id}`);
                                                if (canvas) {
                                                    const ctx = canvas.getContext('2d');
                                                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                                                }
                                                handwritingStrokesRef.current = [];
                                                currentStrokeRef.current = { xs: [], ys: [] };
                                                if (recognitionTimeoutRef.current) clearTimeout(recognitionTimeoutRef.current);
                                                setHandwritingSuggestions([]);
                                            }}
                                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 transition-colors"
                                            title={t('forms.clearDrawing', 'Xóa và vẽ lại')}
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowHandwriting(false)}
                                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 transition-colors"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="relative w-full h-[180px] bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-crosshair touch-none">
                                    <canvas
                                        id={`handwriting-canvas-${card.id}`}
                                        width="380"
                                        height="180"
                                        className="w-full h-full"
                                        style={{ touchAction: 'none' }}
                                        onMouseDown={(e) => {
                                            const canvas = e.currentTarget;
                                            const rect = canvas.getBoundingClientRect();
                                            const x = (e.clientX - rect.left) * (canvas.width / rect.width);
                                            const y = (e.clientY - rect.top) * (canvas.height / rect.height);
                                            const ctx = canvas.getContext('2d');
                                            ctx.beginPath();
                                            ctx.moveTo(x, y);
                                            canvas.dataset.drawing = 'true';
                                            currentStrokeRef.current = { xs: [Math.round(x)], ys: [Math.round(y)] };
                                        }}
                                        onMouseMove={(e) => {
                                            const canvas = e.currentTarget;
                                            if (canvas.dataset.drawing !== 'true') return;
                                            const rect = canvas.getBoundingClientRect();
                                            const x = (e.clientX - rect.left) * (canvas.width / rect.width);
                                            const y = (e.clientY - rect.top) * (canvas.height / rect.height);
                                            const ctx = canvas.getContext('2d');
                                            ctx.lineTo(x, y);
                                            ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#38bdf8' : '#0284c7';
                                            ctx.lineWidth = 4;
                                            ctx.lineCap = 'round';
                                            ctx.lineJoin = 'round';
                                            ctx.stroke();
                                            currentStrokeRef.current.xs.push(Math.round(x));
                                            currentStrokeRef.current.ys.push(Math.round(y));
                                        }}
                                        onMouseUp={(e) => {
                                            const canvas = e.currentTarget;
                                            canvas.dataset.drawing = 'false';
                                            if (currentStrokeRef.current.xs.length > 1) {
                                                handwritingStrokesRef.current = [...handwritingStrokesRef.current, { ...currentStrokeRef.current }];
                                                currentStrokeRef.current = { xs: [], ys: [] };
                                                if (recognitionTimeoutRef.current) clearTimeout(recognitionTimeoutRef.current);
                                                recognitionTimeoutRef.current = setTimeout(() => {
                                                    recognizeHandwriting(handwritingStrokesRef.current, canvas.width, canvas.height);
                                                }, 300);
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            const canvas = e.currentTarget;
                                            if (canvas.dataset.drawing === 'true') {
                                                canvas.dataset.drawing = 'false';
                                                if (currentStrokeRef.current.xs.length > 1) {
                                                    handwritingStrokesRef.current = [...handwritingStrokesRef.current, { ...currentStrokeRef.current }];
                                                    currentStrokeRef.current = { xs: [], ys: [] };
                                                    if (recognitionTimeoutRef.current) clearTimeout(recognitionTimeoutRef.current);
                                                    recognitionTimeoutRef.current = setTimeout(() => {
                                                        recognizeHandwriting(handwritingStrokesRef.current, canvas.width, canvas.height);
                                                    }, 300);
                                                }
                                            }
                                        }}
                                        onTouchStart={(e) => {
                                            e.preventDefault();
                                            const canvas = e.currentTarget;
                                            const rect = canvas.getBoundingClientRect();
                                            const touch = e.touches[0];
                                            const x = (touch.clientX - rect.left) * (canvas.width / rect.width);
                                            const y = (touch.clientY - rect.top) * (canvas.height / rect.height);
                                            const ctx = canvas.getContext('2d');
                                            ctx.beginPath();
                                            ctx.moveTo(x, y);
                                            canvas.dataset.drawing = 'true';
                                            currentStrokeRef.current = { xs: [Math.round(x)], ys: [Math.round(y)] };
                                        }}
                                        onTouchMove={(e) => {
                                            e.preventDefault();
                                            const canvas = e.currentTarget;
                                            if (canvas.dataset.drawing !== 'true') return;
                                            const rect = canvas.getBoundingClientRect();
                                            const touch = e.touches[0];
                                            const x = (touch.clientX - rect.left) * (canvas.width / rect.width);
                                            const y = (touch.clientY - rect.top) * (canvas.height / rect.height);
                                            const ctx = canvas.getContext('2d');
                                            ctx.lineTo(x, y);
                                            ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#38bdf8' : '#0284c7';
                                            ctx.lineWidth = 4;
                                            ctx.lineCap = 'round';
                                            ctx.lineJoin = 'round';
                                            ctx.stroke();
                                            currentStrokeRef.current.xs.push(Math.round(x));
                                            currentStrokeRef.current.ys.push(Math.round(y));
                                        }}
                                        onTouchEnd={(e) => {
                                            const canvas = e.currentTarget;
                                            canvas.dataset.drawing = 'false';
                                            if (currentStrokeRef.current.xs.length > 1) {
                                                handwritingStrokesRef.current = [...handwritingStrokesRef.current, { ...currentStrokeRef.current }];
                                                currentStrokeRef.current = { xs: [], ys: [] };
                                                if (recognitionTimeoutRef.current) clearTimeout(recognitionTimeoutRef.current);
                                                recognitionTimeoutRef.current = setTimeout(() => {
                                                    recognizeHandwriting(handwritingStrokesRef.current, canvas.width, canvas.height);
                                                }, 300);
                                            }
                                        }}
                                    />
                                </div>

                                {handwritingSuggestions.length > 0 && (
                                    <div className="border-t border-slate-200 dark:border-slate-800 pt-2 bg-slate-50/50 dark:bg-slate-900/30 max-h-36 overflow-y-auto">
                                        <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">{t('forms.kanjiSuggestions', 'Đề xuất Kanji (Bấm để thêm):')}</div>
                                        <div className="flex flex-wrap gap-2">
                                            {handwritingSuggestions.map((sug) => (
                                                <button
                                                    key={sug.id}
                                                    type="button"
                                                    onClick={() => {
                                                        const newVal = (card.front || '') + sug.character;
                                                        onUpdate(card.id, 'front', newVal);
                                                        
                                                        const canvas = document.getElementById(`handwriting-canvas-${card.id}`);
                                                        if (canvas) {
                                                            const ctx = canvas.getContext('2d');
                                                            ctx.clearRect(0, 0, canvas.width, canvas.height);
                                                        }
                                                        handwritingStrokesRef.current = [];
                                                        setHandwritingSuggestions([]);
                                                    }}
                                                    className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg font-japanese font-bold transition-all hover:scale-105 active:scale-95 text-slate-800 dark:text-white shadow-sm"
                                                >
                                                    {sug.character}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{t('forms.definition', 'ĐỊNH NGHĨA')} *</label>
                        <input
                            type="text"
                            value={card.back}
                            onChange={(e) => onUpdate(card.id, 'back', e.target.value)}
                            required
                            placeholder={isEnglishMode ? t('forms.definitionPlaceholderEn', 'Ví dụ: Trí thông minh') : t('forms.definitionPlaceholderJa', 'Ví dụ: Ăn')}
                            className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2.5 text-2xl font-bold text-slate-800 dark:text-white outline-none transition-colors"
                        />
                    </div>
                </div>

                {/* Cách đọc / Phiên âm (IPA/Romaja) & Hán Việt / Hán Hàn & Từ loại */}
                {cardIsKorean ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.romajaLabel', 'PHIÊN ÂM (ROMAJA)')}</label>
                                <input
                                    type="text"
                                    value={card.reading || ''}
                                    onChange={(e) => onUpdate(card.id, 'reading', e.target.value)}
                                    placeholder={t('forms.romajaPlaceholder', 'Ví dụ: hak-gyo, an-nyeong...')}
                                    className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2 text-base font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.sinoKoreanLabel', 'ÂM HÁN HÀN')}</label>
                                <input
                                    type="text"
                                    value={card.sinoVietnamese || ''}
                                    onChange={(e) => onUpdate(card.id, 'sinoVietnamese', e.target.value)}
                                    placeholder={t('forms.sinoKoreanPlaceholder', 'Âm Hán Hàn (ví dụ: Học hiệu)...')}
                                    className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2 text-base font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors"
                                />
                            </div>
                        </div>

                        {/* Từ loại (Tiếng Hàn) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.partOfSpeech', 'TỪ LOẠI')}</label>
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setPosDropdownOpen(!posDropdownOpen)}
                                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 outline-none text-left flex justify-between items-center cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-colors"
                                    >
                                        <span>
                                            {card.pos ? (
                                                KOREAN_POS_TYPES[card.pos]?.label || getPosLabel(card.pos)
                                            ) : (
                                                t('forms.partOfSpeechSelect', '-- Chọn từ loại --')
                                            )}
                                        </span>
                                        <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-200" style={{ transform: posDropdownOpen ? 'rotate(180deg)' : 'none' }} />
                                    </button>

                                    {posDropdownOpen && (
                                        <>
                                            <div 
                                                className="fixed inset-0 z-40" 
                                                onClick={() => setPosDropdownOpen(false)} 
                                            />
                                            
                                            <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-50 text-sm font-medium text-slate-700 dark:text-slate-200 max-h-60 overflow-y-auto">
                                                {Object.entries(KOREAN_POS_TYPES).map(([key, value]) => (
                                                    <button
                                                        key={key}
                                                        type="button"
                                                        onClick={() => {
                                                            onUpdate(card.id, 'pos', key);
                                                            onUpdate(card.id, 'level', '');
                                                            setPosDropdownOpen(false);
                                                        }}
                                                        className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/50 text-left"
                                                    >
                                                        {value.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                ) : cardIsEnglish ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.ipaLabel', 'PHIÊN ÂM (IPA)')}</label>
                            <input
                                type="text"
                                value={card.ipa || ''}
                                onChange={(e) => onUpdate(card.id, 'ipa', e.target.value)}
                                placeholder="/ɪnˈtɛlɪdʒəns/..."
                                className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2 text-base font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.partOfSpeech', 'TỪ LOẠI')}</label>
                            <div className="relative">
                                {/* Trigger Button */}
                                <button
                                    type="button"
                                    onClick={() => setPosDropdownOpen(!posDropdownOpen)}
                                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 outline-none text-left flex justify-between items-center cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-colors"
                                >
                                    <span>
                                        {card.pos ? (
                                            card.pos === 'grammar' ? (
                                                `${t('forms.grammar', 'Ngữ pháp')} ${card.level ? `(${card.level})` : ''}`
                                            ) : (
                                                getPosLabel(card.pos)
                                            )
                                        ) : (
                                            t('forms.partOfSpeechSelect', '-- Chọn từ loại --')
                                        )}
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-200" style={{ transform: posDropdownOpen ? 'rotate(180deg)' : 'none' }} />
                                </button>

                                {/* Dropdown Menu */}
                                {posDropdownOpen && (
                                    <>
                                        <div 
                                            className="fixed inset-0 z-40" 
                                            onClick={() => setPosDropdownOpen(false)} 
                                        />
                                        
                                        <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-50 text-sm font-medium text-slate-700 dark:text-slate-200 max-h-60 overflow-y-auto">
                                            {Object.entries(ENGLISH_POS_TYPES).map(([key, value]) => (
                                                <button
                                                    key={key}
                                                    type="button"
                                                    onClick={() => {
                                                        onUpdate(card.id, 'pos', key);
                                                        onUpdate(card.id, 'level', '');
                                                        setPosDropdownOpen(false);
                                                    }}
                                                    className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/50 text-left"
                                                >
                                                    {value.label}
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.reading', 'CÁCH ĐỌC (HIRAGANA)')}</label>
                                <input
                                    type="text"
                                    value={card.reading || ''}
                                    onChange={(e) => onUpdate(card.id, 'reading', e.target.value)}
                                    placeholder={t('forms.readingPlaceholder', 'Ví dụ: ぼしゅう, たべる...')}
                                    className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2 text-base font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors font-japanese"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.kanjiReading', 'HÁN VIỆT')}</label>
                                <input
                                    type="text"
                                    value={card.sinoVietnamese || ''}
                                    onChange={(e) => onUpdate(card.id, 'sinoVietnamese', e.target.value)}
                                    placeholder={t('forms.sinoVietnamesePlaceholder', 'Âm Hán Việt...')}
                                    className="w-full bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 py-2 text-base font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors"
                                />
                            </div>
                        </div>

                        {/* Từ loại (Tiếng Nhật) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{t('forms.partOfSpeech', 'TỪ LOẠI')}</label>
                                <div className="relative">
                                    {/* Trigger Button */}
                                    <button
                                        type="button"
                                        onClick={() => setPosDropdownOpen(!posDropdownOpen)}
                                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 outline-none text-left flex justify-between items-center cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-800 transition-colors"
                                    >
                                        <span>
                                            {card.pos ? (
                                                card.pos === 'grammar' ? (
                                                    `${t('forms.grammar', 'Ngữ pháp')} ${card.level ? `(${card.level})` : ''}`
                                                ) : (
                                                    POS_TYPES[card.pos]?.label || getPosLabel(card.pos, 'ja')
                                                )
                                            ) : (
                                                t('forms.partOfSpeechSelect', '-- Chọn từ loại --')
                                            )}
                                        </span>
                                        <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-200" style={{ transform: posDropdownOpen ? 'rotate(180deg)' : 'none' }} />
                                    </button>

                                    {/* Dropdown Menu */}
                                    {posDropdownOpen && (
                                        <>
                                            <div 
                                                className="fixed inset-0 z-40" 
                                                onClick={() => setPosDropdownOpen(false)} 
                                            />
                                            
                                            <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-50 text-sm font-medium text-slate-700 dark:text-slate-200 max-h-60 overflow-y-auto">
                                                {Object.entries(POS_TYPES).map(([key, value]) => {
                                                    if (key === 'grammar') {
                                                        return (
                                                            <div key={key} className="relative group/grammar">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        if (window.innerWidth <= 768) {
                                                                            e.preventDefault();
                                                                            e.stopPropagation();
                                                                            setShowLevels(!showLevels);
                                                                        } else {
                                                                            onUpdate(card.id, 'pos', 'grammar');
                                                                            onUpdate(card.id, 'level', '');
                                                                            setPosDropdownOpen(false);
                                                                        }
                                                                    }}
                                                                    className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/50 text-left flex justify-between items-center"
                                                                >
                                                                    <span>{t('forms.grammar', 'Ngữ pháp')}</span>
                                                                    <span className="text-[10px] text-slate-400">▶</span>
                                                                </button>

                                                                {/* Sub-menu for JLPT levels */}
                                                                <div className={`absolute left-full top-0 ml-1 w-24 rounded-lg bg-white dark:bg-slate-800 shadow-lg border border-slate-100 dark:border-slate-700 py-1 ${showLevels ? 'block' : 'hidden md:group-hover/grammar:block'}`}>
                                                                    {JLPT_LEVELS.map((lvl) => (
                                                                        <button
                                                                            key={lvl.value}
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                onUpdate(card.id, 'pos', 'grammar');
                                                                                onUpdate(card.id, 'level', lvl.value);
                                                                                setPosDropdownOpen(false);
                                                                            }}
                                                                            className="w-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700/50 text-left text-xs font-semibold"
                                                                        >
                                                                            {lvl.label}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    }
                                                    return (
                                                        <button
                                                            key={key}
                                                            type="button"
                                                            onClick={() => {
                                                                onUpdate(card.id, 'pos', key);
                                                                onUpdate(card.id, 'level', '');
                                                                setPosDropdownOpen(false);
                                                            }}
                                                            className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/50 text-left"
                                                        >
                                                            {value.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Ví dụ & Ngữ cảnh */}
                <div className="bg-slate-50/50 dark:bg-slate-900/20 p-5 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-4">
                    <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{t('forms.addExample', 'VÍ DỤ & NGỮ CẢNH')}</label>
                        <button
                            type="button"
                            onClick={() => {
                                const jaLines = (card.example || '').split('\n').filter(Boolean);
                                const viLines = (card.exampleMeaning || '').split('\n').filter(Boolean);
                                onUpdate(card.id, 'example', [...jaLines, ''].join('\n'));
                                onUpdate(card.id, 'exampleMeaning', [...viLines, ''].join('\n'));
                            }}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100 dark:text-blue-400 dark:bg-slate-800 dark:hover:bg-slate-700/60 transition-colors shadow-sm"
                        >
                            <Plus className="w-3.5 h-3.5" /> {t('forms.addExample', 'Thêm câu ví dụ')}
                        </button>
                    </div>

                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                        {(() => {
                            const jaLines = (card.example || '').split('\n');
                            const viLines = (card.exampleMeaning || '').split('\n');
                            const maxLines = Math.max(jaLines.length, viLines.length, 1);
                            
                            return Array.from({ length: maxLines }).map((_, idx) => {
                                const jaVal = jaLines[idx] || '';
                                const viVal = viLines[idx] || '';
                                
                                return (
                                    <div key={idx} className="space-y-2 border-b border-slate-150 dark:border-slate-800/50 pb-3 last:border-b-0 last:pb-0">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider">{t('forms.cardItem', 'Ví dụ #{number}').replace('#{number}', idx + 1)}</span>
                                            {maxLines > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const newJaLines = jaLines.filter((_, i) => i !== idx);
                                                        const newViLines = viLines.filter((_, i) => i !== idx);
                                                        onUpdate(card.id, 'example', newJaLines.join('\n'));
                                                        onUpdate(card.id, 'exampleMeaning', newViLines.join('\n'));
                                                    }}
                                                    className="text-[10px] font-bold text-red-505 hover:text-red-650 transition-colors cursor-pointer"
                                                >
                                                    {t('forms.deleteExample', 'Xóa ví dụ này')}
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex flex-col space-y-3">
                                            <div>
                                                <input
                                                    type="text"
                                                    value={jaVal}
                                                    onChange={(e) => {
                                                        const updated = [...jaLines];
                                                        while (updated.length < idx) updated.push('');
                                                        updated[idx] = e.target.value;
                                                        onUpdate(card.id, 'example', updated.join('\n'));
                                                    }}
                                                    placeholder={isKoreanMode ? t('forms.examplePlaceholderKo', 'Câu ví dụ tiếng Hàn') : isEnglishMode ? t('forms.examplePlaceholderEn', 'Câu ví dụ tiếng Anh') : t('forms.examplePlaceholderJa', 'Câu ví dụ tiếng Nhật')}
                                                    className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-emerald-500 py-1.5 text-sm text-slate-750 dark:text-slate-250 outline-none"
                                                />
                                            </div>
                                            <div>
                                                <input
                                                    type="text"
                                                    value={viVal}
                                                    onChange={(e) => {
                                                        const updated = [...viLines];
                                                        while (updated.length < idx) updated.push('');
                                                        updated[idx] = e.target.value;
                                                        onUpdate(card.id, 'exampleMeaning', updated.join('\n'));
                                                    }}
                                                    placeholder={t('forms.exampleMeaningPlaceholder', 'Nghĩa câu ví dụ')}
                                                    className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-emerald-500 py-1.5 text-sm text-slate-500 dark:text-slate-450 outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            });
                        })()}
                    </div>

                    {onGenerateMoreExample && card.back.includes(';') && (
                        <div className="pt-2">
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{t('forms.generateMoreAiExamples', 'Tạo thêm ví dụ bằng AI theo nghĩa:')}</p>
                            <div className="flex flex-wrap gap-2">
                                {card.back.split(';').map(m => m.trim()).filter(Boolean).map((meaning, idx) => (
                                    <button
                                        key={idx}
                                        onClick={(e) => { e.preventDefault(); handleGenerateExample(meaning); }}
                                        disabled={isGeneratingExample}
                                        className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 flex items-center gap-1.5 border border-emerald-100 dark:border-emerald-800/30"
                                    >
                                        {isGeneratingExample ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                                        {meaning}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Advanced section */}
                <div className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50/20 dark:bg-slate-900/10">
                    <button
                        type="button"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{t('forms.additionalOptions', 'TÙY CHỌN BỔ SUNG (ẢNH, ĐỒNG NGHĨA, GHI CHÚ)')}</h3>
                            {card.imageBase64 && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
                        </div>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${showAdvanced ? 'rotate-180' : ''}`} />
                    </button>

                    {showAdvanced && (
                        <div className="p-4 pt-0 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('forms.synonyms', 'Từ đồng nghĩa')}</label>
                                    <input
                                        type="text"
                                        value={card.synonym}
                                        onChange={(e) => onUpdate(card.id, 'synonym', e.target.value)}
                                        placeholder={isKoreanMode ? t('forms.synonymPlaceholderKo', 'Ví dụ: 똑똑하다') : isEnglishMode ? t('forms.synonymPlaceholderEn', 'Ví dụ: Smart, Clever') : t('forms.synonymPlaceholderJa', 'Ví dụ: 食事する')}
                                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-emerald-500 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t('forms.nuanceNote', 'Sắc thái / Ghi chú')}</label>
                                    <input
                                        type="text"
                                        value={card.nuance}
                                        onChange={(e) => onUpdate(card.id, 'nuance', e.target.value)}
                                        placeholder={t('forms.nuanceNotePlaceholder', 'Ghi chú sắc thái...')}
                                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-emerald-500 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-3 mt-4 bg-white dark:bg-gray-800 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
                                <div className="flex-1 space-y-2">
                                    <label htmlFor={`image-upload-${card.id}`} className="flex flex-col items-center justify-center w-full h-16 border-2 border-slate-200 dark:border-slate-700 border-dashed rounded-xl cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all group">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 flex items-center gap-1">
                                            <ImageIcon className="w-4 h-4" /> {t('forms.uploadImage', 'Tải ảnh lên')}
                                        </p>
                                        <input id={`image-upload-${card.id}`} type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                    </label>
                                    <input
                                        type="text"
                                        value={card.imageBase64 && card.imageBase64.startsWith('http') ? card.imageBase64 : ''}
                                        onChange={(e) => onUpdate(card.id, 'imageBase64', e.target.value)}
                                        placeholder={t('forms.pasteImageUrl', 'Hoặc dán URL hình ảnh...')}
                                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 dark:focus:border-emerald-500 rounded-xl text-xs text-slate-700 dark:text-slate-200 outline-none transition-colors"
                                    />
                                </div>
                                {card.imageBase64 && (
                                    <div className="relative w-24 h-24 rounded-xl overflow-hidden shadow-sm flex-shrink-0 group">
                                        <img src={card.imageBase64} alt="Preview" className="w-full h-full object-cover" />
                                        <button type="button" onClick={() => onUpdate(card.id, 'imageBase64', null)} className="absolute top-1 right-1 bg-white/90 p-1 rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity shadow">
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

const AddCardForm = ({
    // Localization

    allCards = [],
    cardFolders = {},
    folders = [],
    onSave,
    onBack,
    onAddFolder,
    onGeminiAssist,
    onExtractVocabFromImage,
    batchMode = false,
    batchVocabList = [],
    onBatchSkip,
    userId,
    onGenerateMoreExample,
    aiCreditsRemaining,
    parentFolders = [],
    canUserUseAI
}) => {
    const { t } = useLanguage();
    const { isEnglishMode, isKoreanMode } = useTargetLanguage();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [coverImage, setCoverImage] = useState(null);
    const [cards, setCards] = useState([
        { id: Date.now(), front: '', back: '', ipa: '', synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null }
    ]);
    const [activeCardId, setActiveCardId] = useState(cards[0].id);
    const [isSaving, setIsSaving] = useState(false);
    const [isAiLoadingMap, setIsAiLoadingMap] = useState({});
    const [showFolderSelector, setShowFolderSelector] = useState(false);
    const [duplicateCheckResult, setDuplicateCheckResult] = useState(null);
    const [showPremiumModal, setShowPremiumModal] = useState(false);

    // Bulk AI & JSON Modal State
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
    const [batchModalInitialTab, setBatchModalInitialTab] = useState('text');
    const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
    const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);

    const handleImportJsonCards = (newCards) => {
        if (!newCards || newCards.length === 0) return;
        const cardsWithIsNew = newCards.map(c => ({ ...c, isNew: true }));
        setCards(prev => {
            if (prev.length === 1 && !prev[0].front && !prev[0].back) {
                return cardsWithIsNew;
            }
            return [...prev, ...cardsWithIsNew];
        });
        showToast(t('forms.cardsImportedSuccess', 'Đã nhập thành công {count} từ vựng vào bài!').replace('{count}', newCards.length), 'success');
    };

    const [searchParams] = useSearchParams();
    const isScrollToBottomRequested = searchParams?.get('scrollToBottom') === 'true' || searchParams?.get('action') === 'add';
    const didAutoScrollRef = useRef(false);

    useEffect(() => {
        if (!didAutoScrollRef.current && isScrollToBottomRequested) {
            didAutoScrollRef.current = true;
            setTimeout(() => {
                window.scrollTo({ top: document.body.scrollHeight + 1000, behavior: 'smooth' });
            }, 300);
        }
    }, [isScrollToBottomRequested]);

    const activeFrontInputRef = useRef(null);

    useEffect(() => {
        if (activeCardId && activeFrontInputRef.current) {
            activeFrontInputRef.current.focus();
        }
    }, [activeCardId]);

    // Init from batch mode
    useEffect(() => {
        if (batchMode && batchVocabList && batchVocabList.length > 0) {
            const initialCards = batchVocabList.map((vocab, index) => ({
                id: Date.now() + index,
                front: typeof vocab === 'string' ? vocab : vocab.front || '',
                back: typeof vocab === 'string' ? '' : vocab.back || '',
                ipa: typeof vocab === 'object' && vocab.ipa ? vocab.ipa : '',
                synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null
            }));
            setCards(initialCards);
            setActiveCardId(initialCards[0].id);
            setTitle(t('forms.autoImportedSetTitle', 'Sổ tay nhập tự động'));
        }
    }, [batchMode, batchVocabList]);

    const handleUpdateCard = (id, field, value) => {
        setCards(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
    };

    const handleDeleteCard = (e, id) => {
        e.stopPropagation();
        if (cards.length === 1) return;
        const newCards = cards.filter(c => c.id !== id);
        setCards(newCards);
        if (activeCardId === id) {
            setActiveCardId(newCards[newCards.length - 1].id);
        }
    };

    const handleActivateCard = (cardId) => {
        setActiveCardId(cardId);
        setTimeout(() => {
            const el = document.getElementById(`vocab-card-${cardId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }, 80);
    };

    const handleAddCardRow = () => {
        const newCard = { id: Date.now(), front: '', back: '', ipa: '', synonym: '', example: '', exampleMeaning: '', nuance: '', pos: '', level: '', sinoVietnamese: '', synonymSinoVietnamese: '', reading: '', accent: '', imageBase64: null, audioBase64: null };
        setCards(prev => [...prev, newCard]);
        setActiveCardId(newCard.id);
        setTimeout(() => {
            window.scrollTo({ top: document.body.scrollHeight + 1000, behavior: 'smooth' });
        }, 120);
    };

    const handleCoverImageChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedBase64 = await compressImage(file);
                setCoverImage(compressedBase64);
            } catch (error) {
                console.error("Lỗi nén ảnh bìa:", error);
                showToast(language === 'vi' ? "Không thể xử lý ảnh bìa này." : "Cannot process this cover image.", 'error');
            }
        }
    };

    const handleAiAssist = async (id) => {
        const card = cards.find(c => c.id === id);
        if (!card || !card.front.trim()) {
            if (activeCardId === id && activeFrontInputRef.current && !isMobileDevice()) {
                activeFrontInputRef.current.focus();
            }
            return;
        }

        if (!canUserUseAI) {
            setShowPremiumModal(true);
            return;
        }

        // Check duplicate in current study set
        const currentFrontNormalized = card.front.split('（')[0].split('(')[0].trim().toLowerCase();
        const isDuplicate = cards.some(c => {
            if (c.id === id) return false;
            const otherFrontNormalized = c.front.split('（')[0].split('(')[0].trim().toLowerCase();
            return otherFrontNormalized === currentFrontNormalized;
        });

        if (isDuplicate) {
            showToast(t('forms.duplicateWordWarning', 'Từ vựng đã có trong sổ tay rồi.'), 'warning');
            return;
        }

        // Keep current selected pos/level/back values to send to AI, but clear the card fields to start fresh
        const selectedPos = card.pos || '';
        const selectedLevel = card.level || '';
        const selectedBack = card.back || '';

        setCards(prev => prev.map(c => {
            if (c.id === id) {
                return {
                    ...c,
                    back: '',
                    synonym: '',
                    example: '',
                    exampleMeaning: '',
                    nuance: '',
                    pos: selectedPos,
                    level: selectedLevel,
                    sinoVietnamese: '',
                    synonymSinoVietnamese: '',
                    reading: '',
                    accent: '',
                    imageBase64: null,
                    audioBase64: null
                };
            }
            return c;
        }));

        setIsAiLoadingMap(prev => ({ ...prev, [id]: true }));
        try {
            const aiData = await onGeminiAssist(card.front, selectedPos, selectedLevel, selectedBack, false);

            if (aiData) {
                const langService = getLanguageService(card.front || card, isEnglishMode, isKoreanMode);
                const cardIsEng = langService.code === 'en';
                const cardIsKo = langService.code === 'ko';

                setCards(prev => prev.map(c => {
                    if (c.id === id) {
                        const rawFront = (cardIsEng || cardIsKo) ? (aiData.front || c.front) : (aiData.front || aiData.frontWithFurigana || c.front);
                        const bracketMatch = (!cardIsEng && !cardIsKo) ? rawFront.match(/^([^（\(]+)[（\(]([^）\)]+)[）\)]/) : null;
                        const cleanFront = bracketMatch ? bracketMatch[1].trim() : rawFront.replace(/[（\(][^）\)]+[）\)]/g, '').trim();
                        const cleanReading = cardIsKo ? (aiData.reading || c.reading || '') : (!cardIsEng ? (aiData.reading || (bracketMatch ? bracketMatch[2].trim() : c.reading || '')) : '');

                        return {
                            ...c,
                            front: cleanFront,
                            back: aiData.meaning || '',
                            ipa: cardIsEng ? (aiData.ipa || c.ipa || '') : '',
                            sinoVietnamese: cardIsEng ? '' : (aiData.sinoVietnamese || ''),
                            synonym: (aiData.synonym || '').replace(/[（\(][^）\)]+[）\)]/g, '').trim(),
                            synonymSinoVietnamese: (cardIsEng || cardIsKo) ? '' : (aiData.synonymSinoVietnamese || ''),
                            example: aiData.example || '',
                            exampleMeaning: aiData.exampleMeaning || '',
                            nuance: aiData.nuance || '',
                            pos: aiData.pos || selectedPos || '',
                            level: aiData.level || selectedLevel || '',
                            reading: cleanReading,
                            accent: (cardIsEng || cardIsKo) ? '' : (aiData.accent !== undefined ? String(aiData.accent) : ''),
                            targetLanguage: cardIsKo ? 'ko' : (cardIsEng ? 'en' : 'ja')
                        };
                    }
                    return c;
                }));
            }
        } catch (err) {
            console.error('Error assisting card with AI:', err);
        } finally {
            setIsAiLoadingMap(prev => ({ ...prev, [id]: false }));
        }
    };

    const handleBatchAiComplete = (generatedCards) => {
        setCards(prev => {
            const cleanPrev = prev.filter(c => c.front.trim() !== '' || c.back.trim() !== '');
            const combined = [...cleanPrev, ...generatedCards];

            if (generatedCards.length > 0) {
                setActiveCardId(generatedCards[0].id);
            }
            return combined;
        });
    };

    const handleSaveSet = () => {
        const validCards = cards.filter(c => c.front.trim() && c.back.trim());
        if (validCards.length === 0) {
            showToast(t('forms.minOneCardError', 'Sổ tay phải có ít nhất 1 thẻ hợp lệ (có Thuật ngữ và Định nghĩa)'), 'error');
            return;
        }

        if (!title.trim()) {
            showToast(t('forms.titleRequiredError', 'Vui lòng nhập tiêu đề sổ tay'), 'error');
            return;
        }

        setShowFolderSelector(true);
    };

    const handleConfirmSaveSet = async (parentFolderId) => {
        setShowFolderSelector(false);
        const validCards = cards.filter(c => c.front.trim() && c.back.trim());

        const getFrontTextOnly = (front) => {
            if (!front) return '';
            return front.split('（')[0].split('(')[0].trim().toLowerCase();
        };

        // 1. Phân loại 1: Trùng lặp nội bộ trong chính sổ tay hiện tại (trên màn hình / từ file JSON vừa nhập)
        const internalGroupMap = new Map(); // norm -> [card1, card2, ...]
        for (const card of validCards) {
            const norm = getFrontTextOnly(card.front);
            if (!norm) continue;

            if (!internalGroupMap.has(norm)) {
                internalGroupMap.set(norm, []);
            }
            internalGroupMap.get(norm).push(card);
        }

        const internalDuplicates = [];
        const internalDuplicateCardIds = [];

        internalGroupMap.forEach((cardGroup) => {
            if (cardGroup.length > 1) {
                // Giữ lại 1 thẻ đầu tiên, đánh dấu các thẻ xuất hiện sau là trùng lặp cần loại bỏ
                const duplicateCards = cardGroup.slice(1);
                duplicateCards.forEach(d => internalDuplicateCardIds.push(d.id));
                internalDuplicates.push({
                    front: cardGroup[0].front.trim(),
                    count: cardGroup.length,
                    removeCount: duplicateCards.length,
                    duplicateCardIds: duplicateCards.map(d => d.id)
                });
            }
        });

        // 2. Phân loại 2: Trùng lặp với sổ tay khác của người dùng
        const externalDuplicates = [];
        // Chỉ kiểm tra các thẻ đầu tiên (không bị đánh dấu là trùng lặp nội bộ)
        const firstOccurrenceCards = validCards.filter(c => !internalDuplicateCardIds.includes(c.id));

        for (const card of firstOccurrenceCards) {
            const norm = getFrontTextOnly(card.front);
            if (!norm) continue;

            const existingDuplicate = allCards?.find(c => {
                const otherNorm = getFrontTextOnly(c.front);
                if (otherNorm !== norm) return false;

                const otherFolderId = cardFolders[c.id];
                if (!otherFolderId || otherFolderId === 'unfiled') return false;

                return true;
            });

            if (existingDuplicate) {
                const otherFolderId = cardFolders[existingDuplicate.id];
                const otherFolder = folders?.find(f => f.id === otherFolderId);
                externalDuplicates.push({
                    cardId: card.id,
                    front: card.front.trim(),
                    otherSetName: otherFolder ? (otherFolder.name || otherFolder.title) : t('editSet.otherSetName', 'Sổ tay khác')
                });
            }
        }

        // Nếu có bất kỳ loại trùng lặp nào -> Hiện Pop-up cảnh báo chi tiết
        if (internalDuplicates.length > 0 || externalDuplicates.length > 0) {
            const allExcludeIds = [
                ...internalDuplicateCardIds,
                ...externalDuplicates.map(d => d.cardId)
            ];

            setDuplicateCheckResult({
                parentFolderId,
                internalDuplicates,
                externalDuplicates,
                allExcludeIds,
                totalExcludedCount: allExcludeIds.length
            });
            return;
        }

        await proceedSaveWithChoices(parentFolderId, []);
    };

    const proceedSaveWithChoices = async (parentFolderId, cardIdsToExclude = []) => {
        setDuplicateCheckResult(null);
        setIsSaving(true);
        const excludeSet = new Set((cardIdsToExclude || []).map(id => String(id)));
        const validCards = cards.filter(c => 
            c.front && c.front.trim() && 
            c.back && c.back.trim() && 
            !excludeSet.has(String(c.id))
        );

        if (validCards.length === 0) {
            showToast('Không còn từ vựng nào để lưu sau khi loại bỏ từ trùng.', 'warning');
            setIsSaving(false);
            return;
        }

        let folderId = null;

        try {
            if (onAddFolder) {
                folderId = await onAddFolder(title.trim(), description.trim(), coverImage, parentFolderId);
            }
        } catch (e) {
            console.error("Lỗi khi tạo thư mục:", e);
            showToast(t('forms.createSetError', 'Có lỗi xảy ra khi tạo sổ tay.'), 'error');
            setIsSaving(false);
            return;
        }

        try {
            const savePromises = validCards.map(async (card) => {
                const cardIsEng = isEnglishCard(card, isEnglishMode);
                const cardIsKo = isKoreanCard(card, isKoreanMode);

                const success = await onSave({
                    ...card,
                    ipa: cardIsEng ? (card.ipa || '') : (card.ipa || ''),
                    sinoVietnamese: cardIsEng ? '' : (card.sinoVietnamese || ''),
                    synonymSinoVietnamese: (cardIsEng || cardIsKo) ? '' : (card.synonymSinoVietnamese || ''),
                    reading: cardIsEng ? '' : (card.reading || ''),
                    accent: (cardIsEng || cardIsKo) ? '' : (card.accent || ''),
                    targetLanguage: cardIsKo ? 'ko' : (cardIsEng ? 'en' : 'ja'),
                    action: 'continue',
                    folderId: folderId
                });
                return success;
            });

            const results = await Promise.all(savePromises);
            const successCount = results.filter(Boolean).length;

            setIsSaving(false);

            if (successCount > 0) {
                showToast(t('forms.cardsSavedSuccess', 'Đã lưu thành công {count} từ vựng vào sổ tay!').replace('{count}', successCount), 'success');
            }

            if (batchMode && onBatchSkip) {
                await onBatchSkip();
            }

            onBack();
        } catch (error) {
            console.error("Lỗi khi lưu thẻ:", error);
            showToast(t('forms.saveCardsError', 'Có lỗi xảy ra khi lưu từ vựng.'), 'error');
            setIsSaving(false);
        }
    };

    return (
        <div className="w-full pb-28 sm:pb-32 bg-transparent min-h-screen">
            <TopTabBar tabs={VOCAB_TABS} />

            <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-8 mt-2.5 sm:mt-5 space-y-3.5 sm:space-y-4.5 animate-fade-in">

                {/* Unified Hero Header (Sleek title row on mobile without duplicate action buttons; full card on desktop) */}
                <div className="relative overflow-hidden md:bg-white md:dark:bg-slate-900 md:border-2 md:border-slate-200 md:dark:border-slate-800 md:rounded-3xl px-0.5 py-0.5 md:p-6 text-slate-800 dark:text-slate-100 md:shadow-sm group">
                    <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-6">
                        <div className="space-y-0.5 sm:space-y-1 flex-1 min-w-0">
                            <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                                {t('forms.addSetTitle', 'Thêm sổ tay mới')}
                            </h2>
                            <p className="hidden md:block text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium">
                                {t('forms.addSetSub', 'Tạo lộ trình học tập của bạn với bộ sưu tập từ vựng tập trung.')}
                            </p>
                        </div>
                        <div className="hidden md:flex items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={onBack}
                                className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer min-h-[42px] select-none"
                            >
                                {t('common.cancel', 'Hủy')}
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveSet}
                                disabled={isSaving}
                                data-tour-id="SAVE_SET_BTN"
                                className="px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer min-h-[42px] select-none"
                            >
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                <span>{t('forms.createSetBtn', 'Tạo sổ tay')}</span>
                            </button>
                        </div>
                        {/* Compact live card count badge on mobile */}
                        <span className="md:hidden text-[11px] font-mono font-black px-2.5 py-1 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                            {cards.length} thẻ
                        </span>
                    </div>
                </div>

                {/* Metadata Card */}
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 shadow-xs border sm:border-2 border-slate-200/90 dark:border-slate-800">
                    <div className="space-y-3.5 sm:space-y-5">
                        <div>
                            <label className="block text-[10.5px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{t('forms.setTitleLabel', 'TIÊU ĐỀ SỔ TAY')}</label>
                            <input
                                type="text"
                                value={title}
                                data-tour-id="STUDY_SET_TITLE"
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={isEnglishMode ? 'e.g., Oxford 3000 Lesson 1...' : t('forms.setTitlePlaceholder', 'VD: Từ vựng N3 bài 1...')}
                                className="w-full px-0 py-1.5 sm:py-2.5 bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white outline-none placeholder-slate-400 transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-[10.5px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{t('forms.setDescriptionLabel', 'THÊM MÔ TẢ')}</label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t('forms.setDescriptionPlaceholder', 'Mô tả mục tiêu của bộ từ vựng này...')}
                                className="w-full px-0 py-1.5 sm:py-2 bg-transparent border-b-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 dark:focus:border-sky-400 text-sm sm:text-base text-slate-600 dark:text-slate-200 outline-none placeholder-slate-400 transition-colors"
                            />
                        </div>
                    </div>
                </div>

                {/* Single-Row Native Tools Bar (Zero orphaned wrap on 393px!) */}
                <div className="flex items-center justify-between gap-1.5 sm:gap-2 relative z-20">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={handleAddCardRow}
                            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[40px] text-[11.5px] sm:text-xs font-black rounded-xl sm:rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shadow-xs select-none whitespace-nowrap shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />
                            <span className="sm:hidden">Thêm thẻ</span>
                            <span className="hidden sm:inline">{t('editSet.addNewCard', 'Thêm thẻ mới')}</span>
                        </button>
                        {onGeminiAssist && (
                            <div className="shrink-0">
                                <AiCreditPill featureId="vocab_gen" remaining={aiCreditsRemaining} compact />
                            </div>
                        )}
                    </div>

                    <div className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
                            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] text-[11.5px] sm:text-xs font-extrabold rounded-xl sm:rounded-2xl text-slate-700 dark:text-slate-200 bg-white/95 hover:bg-slate-100 dark:bg-slate-800/95 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none whitespace-nowrap"
                        >
                            <div className="w-5 h-5 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0">
                                <Wrench className="w-3 h-3" />
                            </div>
                            <span>{t('editSet.tools', 'Công cụ')}</span>
                            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isToolsMenuOpen && (
                            <>
                                <div 
                                    className="fixed inset-0 z-40" 
                                    onClick={() => setIsToolsMenuOpen(false)} 
                                />
                                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-800 shadow-2xl border-2 border-slate-200 dark:border-slate-700 p-1.5 z-50 animate-scale-up space-y-1">
                                    {onGeminiAssist && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsToolsMenuOpen(false);
                                                    if (!canUserUseAI) {
                                                        setShowPremiumModal(true);
                                                        return;
                                                    }
                                                    setBatchModalInitialTab('text');
                                                    setIsBatchModalOpen(true);
                                                }}
                                                data-tour-id="AI_BATCH_BTN"
                                                className="w-full px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer text-left active:scale-[0.98]"
                                            >
                                                <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center text-[10px] font-black shrink-0 border border-sky-200 dark:border-sky-800">
                                                    AI
                                                </div>
                                                <span className="font-extrabold flex-1">{t('forms.aiBatch', 'Tạo bằng AI hàng loạt')}</span>
                                                <AiCostTag featureId="vocab_gen" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsToolsMenuOpen(false);
                                                    if (!canUserUseAI) {
                                                        setShowPremiumModal(true);
                                                        return;
                                                    }
                                                    setBatchModalInitialTab('image');
                                                    setIsBatchModalOpen(true);
                                                }}
                                                className="w-full px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer text-left active:scale-[0.98]"
                                            >
                                                <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800">
                                                    <Camera className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="font-extrabold flex-1">{t('editSet.ocrImage', 'Tạo từ vựng từ ảnh (OCR)')}</span>
                                                <AiCostTag featureId="ocr_image" />
                                            </button>
                                        </>
                                    )}
                                    <div className="h-px bg-slate-100 dark:bg-slate-700/60 my-1" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsToolsMenuOpen(false);
                                            setIsJsonModalOpen(true);
                                        }}
                                        className="w-full px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer text-left active:scale-[0.98]"
                                    >
                                        <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-200 dark:border-amber-800">
                                            <FileJson className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="font-extrabold">{t('editSet.importJson', 'Nhập JSON thủ công')}</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Cards List */}
                <div className="space-y-3 sm:space-y-3.5">
                    {cards.map((card, index) => (
                        <div key={card.id} id={`vocab-card-${card.id}`}>
                            <SectionErrorBoundary name={t('editSet.cardItem', 'Thẻ #{number}').replace('{number}', index + 1)} minimal>
                                <CardEditorItem
                                    card={card}
                                    index={index}
                                    isActive={activeCardId === card.id}
                                    onActivate={handleActivateCard}
                                    onUpdate={handleUpdateCard}
                                    onDelete={handleDeleteCard}
                                    onAiAssist={handleAiAssist}
                                    onGenerateMoreExample={onGenerateMoreExample}
                                    aiCreditsRemaining={aiCreditsRemaining}
                                    isAiLoading={isAiLoadingMap[card.id]}
                                    frontInputRef={activeCardId === card.id ? activeFrontInputRef : null}
                                />
                            </SectionErrorBoundary>
                        </div>
                    ))}
                </div>

                {/* Add Card Button (Centered) */}
                <div className="pt-1 flex justify-center">
                    <button
                        type="button"
                        onClick={handleAddCardRow}
                        className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-500 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/20 font-bold text-xs sm:text-sm w-full transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                        {t('editSet.addNewCard', 'THÊM THẺ MỚI')}
                    </button>
                </div>

                {/* Bottom Actions for Desktop */}
                <div className="hidden md:flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none"
                    >
                        {t('common.cancel', 'Hủy')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSaveSet}
                        disabled={isSaving}
                        className="px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-sm transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer select-none"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        {t('forms.createSetBtn', 'Tạo sổ tay')}
                    </button>
                </div>
            </div>

            {/* Bottom floating native thumb action bar on mobile */}
            <div className="fixed bottom-0 left-0 right-0 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] bg-white/95 dark:bg-[#0b1322]/96 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] md:hidden z-50 flex gap-2.5">
                <button
                    type="button"
                    onClick={onBack}
                    className="flex-[0.75] px-4 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all flex items-center justify-center cursor-pointer select-none"
                >
                    {t('common.cancel', 'Hủy')}
                </button>
                <button
                    type="button"
                    onClick={handleSaveSet}
                    disabled={isSaving}
                    className="flex-[1.25] px-4 py-2.5 min-h-[44px] text-xs font-black uppercase tracking-wider rounded-xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer select-none"
                >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[2.8]" />}
                    <span>{t('forms.createSetBtn', 'Tạo sổ tay')}</span>
                </button>
            </div>

            {/* Bulk AI Creation Modal */}
            <SectionErrorBoundary name={t('batchAi.titleText', 'Tạo từ vựng bằng AI')} onDismiss={() => setIsBatchModalOpen(false)}>
                <BatchAiModal
                    isOpen={isBatchModalOpen}
                    initialTab={batchModalInitialTab}
                    onClose={() => setIsBatchModalOpen(false)}
                    onGeminiAssist={onGeminiAssist}
                    onExtractVocabFromImage={onExtractVocabFromImage}
                    aiCreditsRemaining={aiCreditsRemaining}
                    onGenerateComplete={handleBatchAiComplete}
                    existingCards={cards}
                />
            </SectionErrorBoundary>

            {/* Manual JSON Import Modal */}
            <SectionErrorBoundary name={t('jsonImport.title', 'Nhập JSON thủ công')} onDismiss={() => setIsJsonModalOpen(false)}>
                <JsonImportModal
                    isOpen={isJsonModalOpen}
                    onClose={() => setIsJsonModalOpen(false)}
                    onImport={handleImportJsonCards}
                    existingCards={cards}
                />
            </SectionErrorBoundary>

            {/* Folder Selector Dialog */}
            {showFolderSelector && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-md max-h-[80vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
                        
                        {/* Dialog Header */}
                        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-750">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                                    {t('editSet.chooseFolder', 'Chọn thư mục lưu sổ tay')}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('editSet.chooseFolderSub', 'Chọn thư mục để sắp xếp sổ tay này của bạn.')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFolderSelector(false)}
                                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Folder List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[50vh] custom-scrollbar">
                            {/* Option: Không phân loại (Root level) */}
                            <button
                                type="button"
                                onClick={() => handleConfirmSaveSet(null)}
                                className="w-full flex items-center gap-4 p-3.5 text-left rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900/50 bg-slate-50/30 dark:bg-slate-850/30 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/10 transition-all group"
                            >
                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 shrink-0 flex items-center justify-center">
                                    <Folder className="w-5 h-5 text-slate-450 dark:text-slate-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                        {t('editSet.rootLevel', 'Không phân loại (Thư mục gốc)')}
                                    </h4>
                                    <p className="text-[10px] text-slate-450 dark:text-slate-400 font-semibold mt-0.5">
                                        {t('editSet.rootLevelDesc', 'Lưu ở ngoài cùng thư viện học tập')}
                                    </p>
                                </div>
                                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-850 group-hover:bg-emerald-600 group-hover:text-white transition-all flex items-center justify-center text-slate-400 shrink-0">
                                    <Check className="w-4 h-4" />
                                </div>
                            </button>

                            {/* Parent Folders */}
                            {parentFolders.length > 0 && (
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-750/50">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{t('editSet.yourFolders', 'Thư mục của bạn')}</p>
                                    <div className="space-y-2">
                                        {parentFolders.map((folder) => (
                                            <button
                                                key={folder.id}
                                                type="button"
                                                onClick={() => handleConfirmSaveSet(folder.id)}
                                                className="w-full flex items-center gap-4 p-3.5 text-left rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-900/50 bg-slate-50/30 dark:bg-slate-850/30 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/10 transition-all group"
                                            >
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 shrink-0 flex items-center justify-center">
                                                    <Folder className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                                        {folder.name}
                                                    </h4>
                                                    <p className="text-[10px] text-slate-450 dark:text-slate-400 font-semibold mt-0.5">
                                                        {t('editSet.storageFolder', 'Thư mục lưu trữ')}
                                                    </p>
                                                </div>
                                                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-850 group-hover:bg-emerald-600 group-hover:text-white transition-all flex items-center justify-center text-slate-400 shrink-0">
                                                    <Check className="w-4 h-4" />
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Dialog Footer */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-750/50 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowFolderSelector(false)}
                                className="px-5 py-2 text-sm font-semibold rounded-xl text-slate-600 bg-white hover:bg-slate-100 border border-slate-250 dark:text-slate-300 dark:bg-gray-800 dark:hover:bg-gray-700/60 dark:border-gray-700 transition-colors shadow-sm cursor-pointer"
                            >
                                {t('common.cancel', 'Hủy')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Duplicates Alert Dialog */}
            {duplicateCheckResult && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
                        
                        {/* Dialog Header */}
                        <div className="flex items-center gap-3 p-5 border-b border-slate-100 dark:border-slate-700 bg-amber-50/60 dark:bg-amber-950/20">
                            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-700/50">
                                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                    <span>{t('editSet.duplicatesDetected', 'Phát hiện từ vựng trùng lặp')}</span>
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('editSet.duplicatesSummary', 'Sổ tay có {count} từ vựng trùng lặp cần xử lý').replace('{count}', duplicateCheckResult.totalExcludedCount)}
                                </p>
                            </div>
                        </div>

                        {/* List of Duplicates Categorized */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[48vh] custom-scrollbar">
                            {/* Category 1: Trùng lặp nội bộ trong sổ tay */}
                            {duplicateCheckResult.internalDuplicates && duplicateCheckResult.internalDuplicates.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-xs font-bold">
                                            <span>{t('editSet.internalDuplicates', '🔁 Trùng trong sổ tay này ({count} từ)').replace('{count}', duplicateCheckResult.internalDuplicates.length)}</span>
                                        </span>
                                        <span className="text-[11px] text-slate-400 font-medium">{t('editSet.keepOneRecord', 'Giữ lại 1 bản ghi')}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {t('editSet.internalDuplicatesDesc')}
                                    </p>
                                    <div className="space-y-1.5">
                                        {duplicateCheckResult.internalDuplicates.map((dup, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
                                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate max-w-[240px]">
                                                    {dup.front}
                                                </span>
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 shrink-0">
                                                    {t('editSet.repeatsCount', 'Lặp {count} lần (Bỏ {removeCount})').replace('{count}', dup.count).replace('{removeCount}', dup.removeCount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Category 2: Trùng lặp với sổ tay khác */}
                            {duplicateCheckResult.externalDuplicates && duplicateCheckResult.externalDuplicates.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center justify-between">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                                            <span>{t('editSet.externalDuplicates', '📂 Trùng với sổ tay khác ({count} từ)').replace('{count}', duplicateCheckResult.externalDuplicates.length)}</span>
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {t('editSet.externalDuplicatesDesc')}
                                    </p>
                                    <div className="space-y-1.5">
                                        {duplicateCheckResult.externalDuplicates.map((dup, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
                                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                                                    {dup.front}
                                                </span>
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                                                    <Folder className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                    <span className="truncate max-w-[140px] font-semibold">{dup.otherSetName}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => proceedSaveWithChoices(
                                    duplicateCheckResult.parentFolderId, 
                                    duplicateCheckResult.allExcludeIds
                                )}
                                className="w-full py-2.5 px-4 text-sm font-bold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
                            >
                                <Check className="w-4 h-4" />
                                <span>{t('editSet.saveExcludingDuplicates', 'Lưu và trừ {count} từ trùng lặp').replace('{count}', duplicateCheckResult.totalExcludedCount)}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => proceedSaveWithChoices(duplicateCheckResult.parentFolderId, [])}
                                className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                            >
                                {t('editSet.saveAllAnyway', 'Vẫn lưu tất cả (Bao gồm từ trùng)')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDuplicateCheckResult(null);
                                    setIsSaving(false);
                                }}
                                className="w-full py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer text-center"
                            >
                                {t('editSet.cancelToEdit', 'Hủy bỏ để chỉnh sửa thủ công')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <PremiumLockedModal isOpen={showPremiumModal} onClose={() => setShowPremiumModal(false)} />
        </div>
    );
};

export default AddCardForm;
