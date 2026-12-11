import React from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';

const ToggleSwitch = ({ checked, onChange }) => (
    <label className="relative inline-flex items-center cursor-pointer shrink-0">
        <input type="checkbox" checked={checked} onChange={onChange} className="sr-only peer" />
        <div className="w-9 h-5 bg-gray-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
    </label>
);

const CheckItem = ({ checked, onChange, label, muted = false }) => (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className="rounded border-gray-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 focus:ring-emerald-500 w-4 h-4 shrink-0"
        />
        <span className={muted ? 'text-gray-500 dark:text-gray-400' : ''}>{label}</span>
    </label>
);

const VocabCardSettingsModal = ({
    isOpen,
    onClose,
    cardSettings,
    setCardSettings,
    isKoreanMode = false,
    isEnglishMode = false,
}) => {
    const { t } = useLanguage();

    if (!isOpen) return null;

    const updateFront = (patch) =>
        setCardSettings(prev => ({ ...prev, front: { ...prev.front, word: true, ...patch } }));
    const updateBack = (patch) =>
        setCardSettings(prev => ({ ...prev, back: { ...prev.back, meaning: true, image: true, ...patch } }));

    const isTyping = cardSettings.reviewType === 'typing';

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" />
            <div
                className="relative bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-sm p-5 sm:p-6 space-y-4 border border-gray-200 dark:border-slate-700/80 animate-fade-in text-slate-850 dark:text-slate-200 max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <div className="border-b border-gray-150 dark:border-slate-700 pb-2.5">
                    <h4 className="font-extrabold text-lg">
                        {t('vocab.cardSettingsTitle', 'Cấu hình thẻ ghi nhớ')}
                    </h4>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        Từ vựng, định nghĩa và hình ảnh luôn được hiển thị cố định
                    </p>
                </div>

                <div className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-350">
                    {/* Review Type: Flashcard / Quiz / Typing */}
                    <div className="border-b border-gray-150/40 dark:border-slate-700 pb-3">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold block mb-2">
                            {t('vocab.reviewMethodTitle', 'Phương pháp ôn tập')}
                        </span>
                        <div className="grid grid-cols-3 gap-1.5 bg-gray-100 dark:bg-slate-900/70 p-1 rounded-xl border border-gray-200/70 dark:border-slate-700/70">
                            {[
                                { id: 'flashcard', label: t('srs.modeShortFlashcard', 'Lật thẻ'), activeClass: 'bg-sky-500 text-white shadow-sm' },
                                { id: 'multiple_choice', label: t('srs.modeShortQuiz', 'Trắc nghiệm'), activeClass: 'bg-amber-500 text-white shadow-sm' },
                                { id: 'typing', label: t('srs.modeShortTyping', 'Gõ từ'), activeClass: 'bg-emerald-600 text-white shadow-sm' },
                            ].map((opt) => {
                                const isSelected = (cardSettings.reviewType || 'flashcard') === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setCardSettings(prev => ({ ...prev, reviewType: opt.id }))}
                                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${isSelected
                                            ? opt.activeClass
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Core Switches: Swap + Audio */}
                    <div className="space-y-3 border-b border-gray-150/40 dark:border-slate-700 pb-3">
                        <div className="flex items-center justify-between">
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                {t('vocab.swapSides', 'Đổi mặt trước/mặt sau')}
                            </span>
                            <ToggleSwitch
                                checked={Boolean(cardSettings.swapSides)}
                                onChange={(e) => setCardSettings(prev => ({ ...prev, swapSides: e.target.checked }))}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                {t('vocab.playAudio', 'Phát âm thanh từ vựng')}
                            </span>
                            <ToggleSwitch
                                checked={cardSettings.audioEnabled !== false}
                                onChange={(e) => setCardSettings(prev => ({ ...prev, audioEnabled: e.target.checked }))}
                            />
                        </div>

                        {cardSettings.audioEnabled !== false && (
                            <div className="flex items-center justify-between pl-3 border-l-2 border-emerald-500/30">
                                <span className="text-slate-500 dark:text-slate-400">
                                    {t('vocab.autoPlayAudio', 'Tự động phát khi lật thẻ')}
                                </span>
                                <ToggleSwitch
                                    checked={Boolean(cardSettings.autoPlayAudio)}
                                    onChange={(e) => setCardSettings(prev => ({ ...prev, autoPlayAudio: e.target.checked }))}
                                />
                            </div>
                        )}
                    </div>

                    {/* Front Optional Displays (Word is always ON) */}
                    <div>
                        <p className="text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 text-[10px]">
                            {isTyping
                                ? t('vocab.questionHintsTitle', 'Gợi ý mặt câu hỏi:')
                                : isKoreanMode
                                    ? t('vocab.koreanFrontOptional', 'Mặt tiếng Hàn (tùy chọn thêm):')
                                    : isEnglishMode
                                        ? t('vocab.englishFrontOptional', 'Mặt tiếng Anh (tùy chọn thêm):')
                                        : t('vocab.japaneseFrontOptional', 'Mặt tiếng Nhật (tùy chọn thêm):')}
                        </p>
                        <div className="space-y-2.5 pl-1 text-[13px]">
                            {isKoreanMode ? (
                                <>
                                    <CheckItem
                                        checked={cardSettings.front.reading !== false}
                                        onChange={(e) => updateFront({ reading: e.target.checked })}
                                        label={t('vocab.romaja', 'Phiên âm Romaja')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.front.hanviet)}
                                        onChange={(e) => updateFront({ hanviet: e.target.checked })}
                                        label={t('vocab.hanhan', 'Âm Hán Hàn')}
                                    />
                                    {!isTyping && (
                                        <CheckItem
                                            checked={cardSettings.front.example !== false}
                                            onChange={(e) => updateFront({ example: e.target.checked })}
                                            label={t('vocab.exampleFront', 'Câu ví dụ')}
                                        />
                                    )}
                                </>
                            ) : isEnglishMode ? (
                                <>
                                    <CheckItem
                                        checked={cardSettings.front.ipa !== false}
                                        onChange={(e) => updateFront({ ipa: e.target.checked })}
                                        label={t('vocab.ipa', 'Phiên âm quốc tế IPA')}
                                    />
                                    {!isTyping && (
                                        <CheckItem
                                            checked={cardSettings.front.example !== false}
                                            onChange={(e) => updateFront({ example: e.target.checked })}
                                            label={t('vocab.exampleFront', 'Câu ví dụ')}
                                        />
                                    )}
                                </>
                            ) : isTyping ? (
                                <CheckItem
                                    checked={Boolean(cardSettings.front.hanviet)}
                                    onChange={(e) => updateFront({ hanviet: e.target.checked })}
                                    label={t('vocab.hanvietHint', 'Âm Hán Việt (gợi ý)')}
                                />
                            ) : (
                                <>
                                    <CheckItem
                                        checked={Boolean(cardSettings.front.furigana)}
                                        onChange={(e) => updateFront({ furigana: e.target.checked })}
                                        label={t('vocab.furigana', 'Phiên âm Furigana')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.front.hanviet)}
                                        onChange={(e) => updateFront({ hanviet: e.target.checked })}
                                        label={t('vocab.hanviet', 'Âm Hán Việt')}
                                    />
                                    <CheckItem
                                        checked={cardSettings.front.example !== false}
                                        onChange={(e) => updateFront({ example: e.target.checked })}
                                        label={t('vocab.exampleFront', 'Câu ví dụ tiếng Nhật')}
                                    />
                                    {cardSettings.front.example !== false && (
                                        <div className="pl-6 border-l border-gray-200 dark:border-slate-700">
                                            <CheckItem
                                                checked={Boolean(cardSettings.front.exampleFurigana)}
                                                onChange={(e) => updateFront({ exampleFurigana: e.target.checked })}
                                                label={t('vocab.exampleFurigana', 'Furigana câu ví dụ')}
                                                muted
                                            />
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/* Back Optional Displays (Meaning & Image are always ON) */}
                    <div>
                        <p className="text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 text-[10px]">
                            {t('vocab.backCardOptional', 'Mặt nghĩa dịch (tùy chọn thêm):')}
                        </p>
                        <div className="space-y-2.5 pl-1 text-[13px]">
                            {isKoreanMode ? (
                                <>
                                    <CheckItem
                                        checked={cardSettings.back.reading !== false}
                                        onChange={(e) => updateBack({ reading: e.target.checked })}
                                        label={t('vocab.romaja', 'Phiên âm Romaja')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.hanviet)}
                                        onChange={(e) => updateBack({ hanviet: e.target.checked })}
                                        label={t('vocab.hanhan', 'Âm Hán Hàn')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.synonym)}
                                        onChange={(e) => updateBack({ synonym: e.target.checked })}
                                        label={t('vocab.synonym', 'Đồng nghĩa')}
                                    />
                                    <CheckItem
                                        checked={cardSettings.back.example !== false}
                                        onChange={(e) => updateBack({ example: e.target.checked, exampleMeaning: e.target.checked })}
                                        label={t('vocab.exampleMeaningOnly', 'Nghĩa dịch câu ví dụ')}
                                    />
                                </>
                            ) : isEnglishMode ? (
                                <>
                                    <CheckItem
                                        checked={cardSettings.back.ipa !== false}
                                        onChange={(e) => updateBack({ ipa: e.target.checked })}
                                        label={t('vocab.ipa', 'Phiên âm quốc tế IPA')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.synonym)}
                                        onChange={(e) => updateBack({ synonym: e.target.checked })}
                                        label={t('vocab.synonym', 'Đồng nghĩa')}
                                    />
                                    <CheckItem
                                        checked={cardSettings.back.example !== false}
                                        onChange={(e) => updateBack({ example: e.target.checked, exampleMeaning: e.target.checked })}
                                        label={t('vocab.exampleMeaningOnly', 'Nghĩa dịch câu ví dụ')}
                                    />
                                </>
                            ) : (
                                <>
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.reading)}
                                        onChange={(e) => updateBack({ reading: e.target.checked })}
                                        label={t('vocab.readingHiragana', 'Cách đọc (Hiragana)')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.hanviet)}
                                        onChange={(e) => updateBack({ hanviet: e.target.checked })}
                                        label={t('vocab.hanviet', 'Âm Hán Việt')}
                                    />
                                    <CheckItem
                                        checked={Boolean(cardSettings.back.synonym)}
                                        onChange={(e) => updateBack({ synonym: e.target.checked })}
                                        label={t('vocab.synonym', 'Đồng nghĩa')}
                                    />
                                    {cardSettings.back.synonym && (
                                        <div className="pl-6 border-l border-gray-200 dark:border-slate-700">
                                            <CheckItem
                                                checked={cardSettings.back.synonymFurigana !== false}
                                                onChange={(e) => updateBack({ synonymFurigana: e.target.checked })}
                                                label={t('vocab.synonymFurigana', 'Furigana đồng nghĩa')}
                                                muted
                                            />
                                        </div>
                                    )}
                                    <CheckItem
                                        checked={cardSettings.back.example !== false}
                                        onChange={(e) => updateBack({ example: e.target.checked, exampleMeaning: e.target.checked })}
                                        label={t('vocab.exampleMeaningOnly', 'Nghĩa dịch câu ví dụ')}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black uppercase tracking-wider rounded-2xl transition-all shadow-xs text-xs cursor-pointer select-none"
                    >
                        {t('common.close', 'Đóng')}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default VocabCardSettingsModal;
