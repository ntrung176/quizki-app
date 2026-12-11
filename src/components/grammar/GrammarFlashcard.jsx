import React, { useMemo, useEffect, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import FuriganaText, { stripOnlyFuriganaBrackets } from '../ui/FuriganaText';
import { speakExampleSentence } from '../../utils/audio';

/**
 * Safely parse and render formatted text containing HTML tags like <s>, <del>, <b>, <i>, <br>, <u>.
 * Renders strikethrough for <s> / <del> without leaking raw HTML tags.
 */
export const renderFormattedContent = (str, keyPrefix = 'fmt') => {
    if (!str) return null;
    if (typeof str !== 'string') return String(str);
    if (!/<[a-z][\s\S]*>/i.test(str)) {
        return str;
    }

    const tokens = str.split(/(<\/?(?:s|del|strike|b|strong|i|em|u|br\s*\/?)>)/gi);
    let inStrike = false;
    let inBold = false;
    let inItalic = false;
    let inUnderline = false;

    return tokens.map((part, idx) => {
        const lower = part.toLowerCase();
        if (lower === '<s>' || lower === '<del>' || lower === '<strike>') {
            inStrike = true;
            return null;
        }
        if (lower === '</s>' || lower === '</del>' || lower === '</strike>') {
            inStrike = false;
            return null;
        }
        if (lower === '<b>' || lower === '<strong>') {
            inBold = true;
            return null;
        }
        if (lower === '</b>' || lower === '</strong>') {
            inBold = false;
            return null;
        }
        if (lower === '<i>' || lower === '<em>') {
            inItalic = true;
            return null;
        }
        if (lower === '</i>' || lower === '</em>') {
            inItalic = false;
            return null;
        }
        if (lower === '<u>') {
            inUnderline = true;
            return null;
        }
        if (lower === '</u>') {
            inUnderline = false;
            return null;
        }
        if (lower === '<br>' || lower === '<br/>' || lower === '<br />') {
            return <br key={`${keyPrefix}-br-${idx}`} />;
        }
        if (!part) return null;

        const cleanText = part.replace(/<[^>]*>/g, '');
        if (!cleanText) return null;

        let node = <span key={`${keyPrefix}-${idx}`}>{cleanText}</span>;
        if (inStrike) {
            node = (
                <del
                    key={`${keyPrefix}-del-${idx}`}
                    className="line-through opacity-75 decoration-rose-500/80 decoration-2 font-semibold px-0.5"
                >
                    {cleanText}
                </del>
            );
        }
        if (inBold) {
            node = <strong key={`${keyPrefix}-b-${idx}`} className="font-black">{node}</strong>;
        }
        if (inItalic) {
            node = <em key={`${keyPrefix}-i-${idx}`} className="italic">{node}</em>;
        }
        if (inUnderline) {
            node = <u key={`${keyPrefix}-u-${idx}`} className="underline underline-offset-2">{node}</u>;
        }
        return node;
    }).filter(Boolean);
};

/**
 * Helper trích xuất chuỗi cách nối / liên kết của điểm ngữ pháp
 */
const getConnectionText = (card) => {
    if (!card) return '';
    if (typeof card.connection === 'string' && card.connection.trim()) {
        return card.connection.trim();
    }
    if (Array.isArray(card.connection) && card.connection.length > 0) {
        return card.connection
            .map(c => typeof c === 'string' ? c : (c?.text || c?.structure || c?.formula || ''))
            .filter(Boolean)
            .join(' / ');
    }
    if (typeof card.structureRaw === 'string' && card.structureRaw.trim()) {
        return card.structureRaw.trim();
    }
    if (typeof card.structure === 'string' && card.structure.trim()) {
        return card.structure.trim();
    }
    if (Array.isArray(card.structures) && card.structures.length > 0) {
        return card.structures
            .map(s => typeof s === 'string' ? s : (s?.structure || s?.text || s?.formula || ''))
            .filter(Boolean)
            .join(' / ');
    }
    if (Array.isArray(card.structure) && card.structure.length > 0) {
        return card.structure
            .map(s => typeof s === 'string' ? s : (s?.structure || s?.text || ''))
            .filter(Boolean)
            .join(' / ');
    }
    return '';
};

/**
 * Helper trích xuất danh sách câu ví dụ
 */
const getExamplesList = (card) => {
    if (!card) return [];
    const raw = card.examples || card.example || [];
    if (!Array.isArray(raw)) return [];
    return raw.map(ex => {
        if (typeof ex === 'string') {
            const lines = ex.split('\n').map(l => l.trim()).filter(Boolean);
            return { ja: lines[0] || '', vi: lines[1] || '', furigana: '' };
        }
        if (ex && typeof ex === 'object') {
            return {
                ja: (ex.ja || ex.japanese || ex.sentence || '').trim(),
                vi: (ex.vi || ex.vietnamese || ex.meaning || '').trim(),
                furigana: (ex.furigana || '').trim(),
            };
        }
        return null;
    }).filter(ex => ex && (ex.ja || ex.vi));
};

const GrammarFlashcard = ({
    card,
    isFlipped = false,
    onFlip,
    disableFrontClick = false,
    compact = false,
    mobileTyping = false,
    isAnimatingFlip = true,
    slideDirection = '',
    settings = {},
    onSpeak,
}) => {
    const lastPlayedCardIdRef = useRef(null);

    // Xác định chiều học thực tế của thẻ (JP -> VN | VN -> JP | Ngẫu nhiên)
    const effectiveStudyMode = useMemo(() => {
        if (!settings.studyMode || settings.studyMode === 'ja_to_vi') return 'ja_to_vi';
        if (settings.studyMode === 'vi_to_ja') return 'vi_to_ja';
        // Random mode: ổn định theo ID thẻ
        if (settings.studyMode === 'random' && card?.id) {
            const sum = String(card.id).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            return sum % 2 === 0 ? 'ja_to_vi' : 'vi_to_ja';
        }
        return 'ja_to_vi';
    }, [settings.studyMode, card?.id]);

    const isJaToVi = effectiveStudyMode === 'ja_to_vi';

    // Trích xuất dữ liệu thẻ
    const patternText = card?.pattern || card?.title || '—';
    const connectionText = useMemo(() => getConnectionText(card), [card]);
    const meaningText = card?.meaning || card?.meaningShort || card?.meaningFull || card?.mean || '—';
    const usageText = card?.usageScope || card?.usage || card?.explanation || card?.desc || '';
    const notesText = card?.notes || card?.note || card?.attention || '';
    const examplesList = useMemo(() => getExamplesList(card), [card]);
    const levelBadge = card?.level || card?.jlpt || 'N3';

    // Tự động phát âm thanh khi lật thẻ
    useEffect(() => {
        if (
            isFlipped &&
            settings.autoPlayAudio &&
            settings.audioEnabled &&
            card &&
            lastPlayedCardIdRef.current !== `${card.id}-flipped`
        ) {
            lastPlayedCardIdRef.current = `${card.id}-flipped`;
            const textToSpeak = card.pattern || examplesList[0]?.ja || '';
            if (textToSpeak) {
                const timer = setTimeout(() => {
                    if (onSpeak) onSpeak(textToSpeak);
                    else speakExampleSentence(textToSpeak);
                }, 150);
                return () => clearTimeout(timer);
            }
        }
    }, [isFlipped, settings.autoPlayAudio, settings.audioEnabled, card, onSpeak, examplesList]);

    const handlePlayAudio = (text, e) => {
        e?.stopPropagation?.();
        if (settings.audioEnabled && text) {
            if (onSpeak) onSpeak(text);
            else speakExampleSentence(text);
        }
    };

    if (!card) return null;

    const cleanPatternForSize = stripOnlyFuriganaBrackets(patternText);
    const patternFontClass = mobileTyping
        ? (cleanPatternForSize.length > 10 ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl')
        : (cleanPatternForSize.length > 12
            ? 'text-2xl sm:text-3xl md:text-4xl'
            : cleanPatternForSize.length > 7
                ? 'text-3xl sm:text-4xl md:text-[46px]'
                : 'text-4xl sm:text-5xl md:text-[56px]');

    const stageSizeClass = mobileTyping
        ? (isFlipped ? 'h-full min-h-[200px]' : 'h-full min-h-[150px]')
        : compact
            ? 'h-[330px] sm:h-[385px] md:h-[415px]'
            : 'aspect-[1.04/1] min-h-[395px] sm:min-h-[500px] max-h-[min(580px,calc(100dvh-185px))]';

    return (
        <div className={`w-full max-w-[600px] mx-auto relative select-none ${mobileTyping ? 'h-full pb-1 flex flex-col justify-center' : 'pb-3.5'}`}>
            {/* Stacked Deck Depth Layers */}
            {!mobileTyping && (
                <>
                    <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-6 right-6 h-10 rounded-b-[28px] bg-slate-100/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/60 shadow-sm" />
                    <div aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-3 right-3 h-10 rounded-b-[28px] bg-white/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-md" />
                </>
            )}

            {/* Slide Wrapper */}
            <div
                className={`relative z-10 w-full ${stageSizeClass} ${
                    slideDirection === 'left'
                        ? 'slide-out-left'
                        : slideDirection === 'right'
                            ? 'slide-out-right'
                            : ''
                }`}
                style={{
                    perspective: '1600px',
                    WebkitPerspective: '1600px',
                    transition: slideDirection
                        ? 'transform 0.16s cubic-bezier(0.4, 0.0, 0.2, 1), opacity 0.16s ease'
                        : undefined,
                }}
            >
                {/* Rotating 3D Pivot — Direct child of perspective stage, slow smooth 0.72s flip */}
                <div
                    onClick={() => {
                        if (disableFrontClick && !isFlipped) return;
                        if (onFlip) onFlip();
                    }}
                    className={disableFrontClick && !isFlipped ? 'cursor-default' : 'cursor-pointer'}
                    style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        transformStyle: 'preserve-3d',
                        WebkitTransformStyle: 'preserve-3d',
                        transition: isAnimatingFlip
                            ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
                            : 'none',
                        WebkitTransition: isAnimatingFlip
                            ? '-webkit-transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
                            : 'none',
                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                        WebkitTransform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                        willChange: 'transform',
                    }}
                >
                    {/* ========================================================= */}
                    {/* ==================== MẶT TRƯỚC (FRONT) ================== */}
                    {/* ========================================================= */}
                    <div
                        className="absolute inset-0 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/90 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 w-full h-full"
                        style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'rotateY(0deg)',
                            WebkitTransform: 'rotateY(0deg)',
                            pointerEvents: isFlipped ? 'none' : 'auto',
                        }}
                    >
                        <div className={`relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden ${mobileTyping ? 'p-3.5 sm:p-6' : 'p-4 sm:p-7'} flex flex-col justify-between`}>
                            {/* Minimal Top Controls: Speaker left + JLPT badge right */}
                            <div className="flex items-center justify-between w-full shrink-0">
                                {isJaToVi && settings.audioEnabled !== false ? (
                                    <button
                                        type="button"
                                        onClick={(e) => handlePlayAudio(patternText, e)}
                                        className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-sky-100/90 hover:bg-sky-200/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-200/60 dark:border-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center transition-all active:scale-90 cursor-pointer shadow-2xs shrink-0"
                                        title="Nghe phát âm mẫu câu"
                                    >
                                        <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                ) : <div />}

                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-xl text-xs font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300">
                                    JLPT {levelBadge}
                                </span>
                            </div>

                            {/* Nội dung chính Mặt trước (cuộn an toàn nếu dài — không bao giờ bị cắt mất khung Cách nối) */}
                            <div className="flex-1 min-h-0 w-full overflow-y-auto custom-scrollbar flex flex-col items-center px-1 py-2">
                                <div className="my-auto w-full text-center flex flex-col items-center justify-center gap-3 sm:gap-4 pb-1">
                                    {isJaToVi ? (
                                        <>
                                            <h2 className={`${patternFontClass} font-black text-slate-900 dark:text-white font-japanese tracking-tight leading-snug break-words px-1 max-w-full`}>
                                                {settings.showFurigana !== false ? (
                                                    <FuriganaText text={patternText} compact={mobileTyping || cleanPatternForSize.length > 9} />
                                                ) : (
                                                    cleanPatternForSize
                                                )}
                                            </h2>

                                            {/* Khung Cách nối (Cấu trúc liên kết) */}
                                            {settings.showConnection !== false && connectionText && (
                                                <div className="flex justify-center w-full max-w-xl px-1">
                                                    <div className={`inline-flex items-center justify-center px-3.5 py-2 bg-sky-50/90 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/80 rounded-2xl font-japanese font-bold text-sky-700 dark:text-sky-300 shadow-2xs max-w-full text-center break-words leading-relaxed ${
                                                        connectionText.length > 55
                                                            ? 'text-xs sm:text-sm'
                                                            : 'text-[13px] sm:text-base'
                                                    }`}>
                                                        <span className="max-w-full break-words">
                                                            {settings.showFurigana !== false ? (
                                                                <FuriganaText text={connectionText} compact={true} />
                                                            ) : (
                                                                renderFormattedContent(stripOnlyFuriganaBrackets(connectionText), 'conn-front')
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <h2 className={`${mobileTyping ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-3xl md:text-4xl'} font-black text-emerald-600 dark:text-emerald-400 leading-snug break-words max-w-xl`}>
                                                {renderFormattedContent(meaningText, 'mean-front')}
                                            </h2>

                                            {usageText && (
                                                <div className="max-w-md p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic break-words">
                                                    {renderFormattedContent(usageText, 'usage-front')}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ========================================================= */}
                    {/* ==================== MẶT SAU (BACK) ===================== */}
                    {/* ========================================================= */}
                    <div
                        className="absolute inset-0 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/90 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 w-full h-full"
                        style={{
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                            WebkitTransform: 'rotateY(180deg)',
                            pointerEvents: isFlipped ? 'auto' : 'none',
                        }}
                    >
                        <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden p-5 sm:p-7 flex flex-col justify-between">
                            {/* Minimal Top Controls on Back */}
                            <div className="flex items-center justify-between shrink-0 pb-2.5 border-b border-slate-100 dark:border-slate-700/80">
                                <div className="flex items-center gap-2">
                                    {settings.audioEnabled && (
                                        <button
                                            type="button"
                                            onClick={(e) => handlePlayAudio(patternText, e)}
                                            className="w-9 h-9 rounded-full bg-sky-100/90 hover:bg-sky-200/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-200/60 dark:border-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0"
                                            title="Nghe phát âm"
                                        >
                                            <Volume2 className="w-4 h-4" />
                                        </button>
                                    )}
                                    <span className="text-sm font-black text-slate-800 dark:text-white font-japanese truncate max-w-[260px] sm:max-w-[360px]">
                                        {cleanPatternForSize}
                                    </span>
                                </div>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-xl text-xs font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 shrink-0">
                                    JLPT {levelBadge}
                                </span>
                            </div>

                            {/* Vùng nội dung cuộn Mặt sau */}
                            <div
                                className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-full min-w-0 custom-scrollbar my-3 pr-1 space-y-3.5 text-left"
                                onClick={(e) => e.stopPropagation()}
                            >
                            {/* Chiều VN -> JP: Header mẫu câu tiếng Nhật to rõ ở mặt sau */}
                            {!isJaToVi && (
                                <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                                    <div className="space-y-0.5 min-w-0">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                            MẪU NGỮ PHÁP TIẾNG NHẬT
                                        </span>
                                        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-japanese break-words">
                                            {settings.showFurigana !== false ? (
                                                <FuriganaText text={patternText} compact={true} />
                                            ) : (
                                                cleanPatternForSize
                                            )}
                                        </h2>
                                    </div>
                                    {settings.audioEnabled && (
                                        <button
                                            type="button"
                                            onClick={(e) => handlePlayAudio(patternText, e)}
                                            className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border-2 border-b-4 border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 flex items-center justify-center transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer shadow-xs shrink-0"
                                            title="Nghe phát âm"
                                        >
                                            <Volume2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Ý NGHĨA (Bắt buộc luôn hiển thị trên mặt sau) */}
                            <div className="space-y-1">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                    Ý NGHĨA
                                </span>
                                <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 leading-snug break-words">
                                    {renderFormattedContent(meaningText, 'mean-back')}
                                </p>
                            </div>

                            {/* CÁCH NỐI / LIÊN KẾT (Hiển thị ở mặt sau khi học chiều VN -> JP) */}
                            {!isJaToVi && connectionText && (
                                <div className="space-y-1">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                        CÁCH NỐI (CẤU TRÚC)
                                    </span>
                                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-sky-50/80 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/80 rounded-2xl text-xs sm:text-sm font-japanese font-bold text-sky-700 dark:text-sky-300 shadow-2xs max-w-full break-words">
                                        <span>
                                            {settings.showFurigana !== false ? (
                                                <FuriganaText text={connectionText} />
                                            ) : (
                                                renderFormattedContent(connectionText, 'conn-back')
                                            )}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* CÁCH DÙNG / PHẠM VI SỬ DỤNG */}
                            {settings.showUsage !== false && usageText && (
                                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                                    <span className="font-bold text-slate-700 dark:text-slate-200 mr-1.5">Cách dùng:</span>
                                    {renderFormattedContent(usageText, 'usage-back')}
                                </div>
                            )}

                            {/* 💡 CHÚ Ý */}
                            {settings.showNotes !== false && notesText && (
                                <div className="p-3 bg-amber-500/10 dark:bg-amber-950/20 rounded-2xl border border-amber-500/30 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                                    <span className="font-bold text-amber-600 dark:text-amber-400 mr-1.5">💡 Chú ý:</span>
                                    {renderFormattedContent(notesText, 'notes-back')}
                                </div>
                            )}

                            {/* VÍ DỤ TIÊU BIỂU */}
                            {settings.showExamples !== false && examplesList.length > 0 && (
                                <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                        VÍ DỤ TIÊU BIỂU
                                    </span>
                                    <div className="space-y-2.5">
                                        {examplesList.slice(0, 3).map((ex, exIdx) => {
                                            const cleanJa = (ex.ja || '').replace(/<[^>]*>/g, '');
                                            const cleanVi = (ex.vi || '').replace(/<[^>]*>/g, '');
                                            return (
                                                <div
                                                    key={exIdx}
                                                    className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1 w-full max-w-full overflow-hidden"
                                                >
                                                    <div className="flex items-baseline justify-between gap-2">
                                                        <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 font-japanese leading-relaxed break-words min-w-0 flex-1">
                                                            {settings.showFurigana !== false ? (
                                                                <FuriganaText text={cleanJa} compact={true} />
                                                            ) : (
                                                                stripOnlyFuriganaBrackets(cleanJa)
                                                            )}
                                                        </div>
                                                        {settings.audioEnabled !== false && (
                                                            <span className="relative inline-block w-7 shrink-0 text-xs sm:text-sm leading-none select-none">
                                                                &#8203;
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        const audioJa = stripOnlyFuriganaBrackets(cleanJa);
                                                                        handlePlayAudio(audioJa || cleanJa, e);
                                                                    }}
                                                                    className="absolute right-0 top-1/2 -translate-y-1/2 w-7 h-7 rounded-xl bg-white dark:bg-slate-800 text-slate-400 hover:text-sky-500 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center cursor-pointer shadow-2xs active:scale-95"
                                                                    title="Nghe câu ví dụ"
                                                                >
                                                                    <Volume2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </span>
                                                        )}
                                                    </div>
                                                    {cleanVi && (
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-words">
                                                            {renderFormattedContent(cleanVi, `ex-vi-${exIdx}`)}
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GrammarFlashcard;
