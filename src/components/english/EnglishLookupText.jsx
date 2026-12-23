import React, { useState, useMemo } from 'react';
import { Volume2, Plus, Check, X, Loader2 } from 'lucide-react';
import { lookupEnglishWord } from '../../services/englishDictionaryLookup';
import { speakEnglishWithAccent, getEnglishAccent } from '../../utils/audio';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { showToast } from '../../utils/toast';

/**
 * Renders an English sentence where tapping ANY word opens an instant 0ms dictionary card
 * (IPA US/UK + CEFR + Meaning + Collocations) with 1-tap "+ Lưu SRS".
 */
const EnglishLookupText = ({
    text = '',
    className = '',
    allCards = [],
    onSaveNewCard,
    awardXP
}) => {
    const { isEnglishExplanation, isJapaneseExplanation } = useExplanationLanguage();
    const [lookupState, setLookupState] = useState(null); // { loading, tapped, matched, entry }
    const [saving, setSaving] = useState(false);

    const existingFrontSet = useMemo(() => (
        new Set((allCards || []).map(c => String(c.front || '').trim().toLowerCase()).filter(Boolean))
    ), [allCards]);

    const tokens = useMemo(() => String(text || '').split(/(\s+)/), [text]);

    const handleWordTap = async (rawToken, e) => {
        e.stopPropagation();
        const clean = rawToken.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, '');
        if (!clean || clean.length < 2) return;
        speakEnglishWithAccent(clean, getEnglishAccent());
        setLookupState({ loading: true, tapped: clean, matched: false, entry: null });
        try {
            const res = await lookupEnglishWord(clean);
            setLookupState({ loading: false, ...(res || { tapped: clean, matched: false, entry: null }) });
        } catch {
            setLookupState({ loading: false, tapped: clean, matched: false, entry: null });
        }
    };

    const handleSave = async () => {
        if (!lookupState) return;
        if (!onSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu từ vào Sổ tay SRS!', 'warning');
            return;
        }
        const entry = lookupState.entry;
        const wordFront = entry?.front || lookupState.tapped;
        const key = wordFront.trim().toLowerCase();
        if (existingFrontSet.has(key)) {
            showToast(`"${wordFront}" đã có sẵn trong Sổ tay SRS!`, 'info');
            return;
        }
        setSaving(true);
        try {
            const combinedNuance = entry?.collocations ? `Collocations: ${entry.collocations}` : '';
            await onSaveNewCard({
                front: wordFront,
                back: entry?.back || '(Chỉnh sửa hoặc bổ sung nghĩa trong Sổ tay)',
                definitionEn: entry?.definitionEn || '',
                meaningJa: entry?.meaningJa || '',
                ipa: entry?.ipa || '',
                ipaUk: entry?.ipaUk || '',
                pos: entry?.pos || '',
                cefr: entry?.cefr || '',
                level: entry?.cefr || entry?.level || 'B1',
                wordFamily: entry?.wordFamily || '',
                synonym: entry?.synonym || '',
                example: entry?.example || text,
                exampleMeaning: entry?.exampleMeaning || '',
                nuance: combinedNuance,
                targetLanguage: 'en',
                action: 'continue'
            });
            showToast(`Đã lưu "${wordFront}" vào Sổ tay SRS!`, 'success');
            awardXP?.(3);
        } catch {
            showToast('Không thể lưu từ lúc này.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const entry = lookupState?.entry;
    const frontWord = entry?.front || lookupState?.tapped || '';
    const isSaved = frontWord ? existingFrontSet.has(frontWord.trim().toLowerCase()) : false;
    const displayMeaning = entry
        ? (isEnglishExplanation && entry.definitionEn
            ? entry.definitionEn
            : isJapaneseExplanation && entry.meaningJa
                ? entry.meaningJa
                : entry.back)
        : '';

    return (
        <div className="space-y-1.5">
            <p className={className}>
                {tokens.map((tok, i) => {
                    if (/^\s+$/.test(tok)) return <React.Fragment key={i}>{tok}</React.Fragment>;
                    const hasAlpha = /[a-zA-Z]{2,}/.test(tok);
                    if (!hasAlpha) return <React.Fragment key={i}>{tok}</React.Fragment>;
                    const isSelected = lookupState?.tapped
                        && tok.toLowerCase().includes(lookupState.tapped.toLowerCase());
                    return (
                        <span
                            key={i}
                            onClick={(e) => handleWordTap(tok, e)}
                            title="Chạm để nghe & tra nghĩa nhanh"
                            className={`rounded px-0.5 cursor-pointer transition-colors hover:bg-sky-100/90 dark:hover:bg-sky-900/50 hover:underline decoration-dotted decoration-sky-400 ${
                                isSelected ? 'bg-sky-200/80 dark:bg-sky-800/70 text-sky-900 dark:text-sky-100' : ''
                            }`}
                        >
                            {tok}
                        </span>
                    );
                })}
            </p>

            {lookupState && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-sky-800 shadow-sm space-y-1.5 animate-fade-in"
                >
                    {lookupState.loading ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                            Đang tra &ldquo;{lookupState.tapped}&rdquo;...
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => speakEnglishWithAccent(frontWord, getEnglishAccent())}
                                        className="w-6 h-6 rounded-lg bg-sky-500 hover:bg-sky-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                    >
                                        <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <span className="text-sm font-black text-slate-900 dark:text-white">
                                        {frontWord}
                                    </span>
                                    {entry && lookupState.tapped.toLowerCase() !== entry.front.toLowerCase() && (
                                        <span className="text-[10px] font-bold text-slate-400">
                                            ({lookupState.tapped})
                                        </span>
                                    )}
                                    {entry?.cefr && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black">
                                            {entry.cefr}
                                        </span>
                                    )}
                                    {entry?.pos && (
                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold uppercase">
                                            {entry.pos}
                                        </span>
                                    )}
                                    {entry?.ipa && (
                                        <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                                            {entry.ipa}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {onSaveNewCard && (
                                        <button
                                            type="button"
                                            disabled={isSaved || saving}
                                            onClick={handleSave}
                                            className={`px-2 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-0.5 cursor-pointer ${
                                                isSaved
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                                    : 'bg-emerald-500 hover:bg-emerald-400 text-white'
                                            }`}
                                        >
                                            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : isSaved ? <><Check className="w-3 h-3" /> Đã lưu</> : <><Plus className="w-3 h-3" /> SRS</>}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setLookupState(null)}
                                        className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                        aria-label="Đóng tra từ"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                            {entry ? (
                                <div className="space-y-0.5 text-xs">
                                    <p className="font-bold text-emerald-700 dark:text-emerald-400">{displayMeaning}</p>
                                    {entry.collocations && (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            <strong>Collocations:</strong> {entry.collocations}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Từ chưa có trong kho 5.403 từ chuẩn — bạn vẫn có thể bấm <strong>+ SRS</strong> để lưu kèm câu ngữ cảnh này.
                                </p>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default EnglishLookupText;
