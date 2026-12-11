import React from 'react';
import { createPortal } from 'react-dom';
import { Settings, X, RotateCcw, Volume2, Layers } from 'lucide-react';

export const DEFAULT_GRAMMAR_FLASHCARD_SETTINGS = {
    reviewType: 'flashcard', // 'flashcard' | 'multiple_choice' | 'typing'
    studyMode: 'ja_to_vi', // 'ja_to_vi' | 'vi_to_ja' | 'random'
    showLevel: true,       // Mandatory (always shown)
    showAudioButton: true, // Follows audioEnabled
    showMeaning: true,     // Mandatory (always shown)
    showExampleVi: true,   // Always shown whenever examples are enabled
    showConnection: true,
    showUsage: true,
    showNotes: true,
    showExamples: true,
    showFurigana: true,
    audioEnabled: true,
    autoPlayAudio: false,
};

const normalizeGrammarReviewType = (val) => {
    if (val === 'multiple_choice' || val === 'typing' || val === 'flashcard') return val;
    return 'flashcard';
};

const SettingSwitchRow = ({ label, checked, onChange, icon = null, muted = false }) => (
    <div className="flex items-center justify-between gap-3">
        <span className={`flex items-center gap-1.5 ${muted ? 'text-slate-500 dark:text-slate-400' : 'text-slate-700 dark:text-slate-200 font-semibold'}`}>
            {icon}
            {label}
        </span>
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
        </label>
    </div>
);

const GrammarFlashcardSettingsModal = ({
    isOpen,
    onClose,
    settings = DEFAULT_GRAMMAR_FLASHCARD_SETTINGS,
    onUpdateSettings,
}) => {
    if (!isOpen) return null;

    const currentSettings = {
        ...DEFAULT_GRAMMAR_FLASHCARD_SETTINGS,
        ...settings,
        showLevel: true,
        showMeaning: true,
        showExampleVi: true,
        reviewType: normalizeGrammarReviewType(settings?.reviewType),
    };

    const handleToggle = (key) => {
        onUpdateSettings({
            ...currentSettings,
            [key]: !currentSettings[key],
        });
    };

    const handleSetMode = (mode) => {
        onUpdateSettings({ ...currentSettings, studyMode: mode });
    };

    const handleSetReviewType = (reviewType) => {
        onUpdateSettings({ ...currentSettings, reviewType: normalizeGrammarReviewType(reviewType) });
    };

    const handleReset = () => {
        onUpdateSettings({ ...DEFAULT_GRAMMAR_FLASHCARD_SETTINGS });
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" />

            <div
                className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md p-5 sm:p-6 space-y-4 border border-slate-200 dark:border-slate-800 animate-scale-up text-slate-800 dark:text-slate-150 max-h-[90vh] overflow-y-auto custom-scrollbar"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <Settings className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="font-bold text-base md:text-lg text-slate-900 dark:text-white leading-tight">
                                Cấu hình thẻ Ngữ pháp
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                Mẫu ngữ pháp, cấp độ và ý nghĩa luôn hiển thị cố định
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-all cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Phương pháp ôn tập */}
                <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        <Layers className="w-3.5 h-3.5 text-sky-500" />
                        <span>Phương pháp ôn tập:</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-700/70">
                        {[
                            { id: 'flashcard', label: 'Lật thẻ', activeClass: 'bg-sky-500 text-white shadow-sm' },
                            { id: 'multiple_choice', label: 'Trắc nghiệm', activeClass: 'bg-amber-500 text-white shadow-sm' },
                            { id: 'typing', label: 'Gõ từ', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                        ].map((opt) => {
                            const isSelected = currentSettings.reviewType === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleSetReviewType(opt.id)}
                                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                            ? opt.activeClass
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Chiều câu hỏi */}
                <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        <Layers className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Chiều câu hỏi:</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'ja_to_vi', label: 'JP ➔ VN', title: 'Nhật ➔ Việt' },
                            { id: 'vi_to_ja', label: 'VN ➔ JP', title: 'Việt ➔ Nhật' },
                            { id: 'random', label: '🔀', title: 'Ngẫu nhiên' },
                        ].map((m) => {
                            const isSelected = currentSettings.studyMode === m.id;
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => handleSetMode(m.id)}
                                    className={`py-2 px-2 rounded-2xl flex flex-col items-center justify-center text-center border-2 transition-all cursor-pointer ${
                                        isSelected
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-xs'
                                            : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                                    }`}
                                >
                                    <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">{m.label}</span>
                                    <span className="text-xs font-bold leading-tight mt-0.5">{m.title}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Tùy chọn hiển thị thêm (chỉ giữ mục tùy chọn, bỏ các mục cố định) */}
                <div className="space-y-2.5 pt-2 border-t border-slate-150 dark:border-slate-800 text-xs">
                    <p className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Hiển thị bổ sung:
                    </p>
                    <SettingSwitchRow
                        label="Cách kết hợp (cấu trúc nối)"
                        checked={currentSettings.showConnection !== false}
                        onChange={() => handleToggle('showConnection')}
                    />
                    <SettingSwitchRow
                        label="Phiên âm Furigana"
                        checked={currentSettings.showFurigana !== false}
                        onChange={() => handleToggle('showFurigana')}
                    />
                    <SettingSwitchRow
                        label="Cách dùng & sắc thái"
                        checked={currentSettings.showUsage !== false}
                        onChange={() => handleToggle('showUsage')}
                    />
                    <SettingSwitchRow
                        label="Mục Chú ý quan trọng (💡)"
                        checked={currentSettings.showNotes !== false}
                        onChange={() => handleToggle('showNotes')}
                    />
                    <SettingSwitchRow
                        label="Câu ví dụ minh họa"
                        checked={currentSettings.showExamples !== false}
                        onChange={() => handleToggle('showExamples')}
                    />
                </div>

                {/* Âm thanh */}
                <div className="space-y-2.5 pt-2 border-t border-slate-150 dark:border-slate-800 text-xs">
                    <SettingSwitchRow
                        icon={<Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
                        label="Bật âm thanh phát âm"
                        checked={currentSettings.audioEnabled !== false}
                        onChange={() => handleToggle('audioEnabled')}
                    />
                    {currentSettings.audioEnabled !== false && (
                        <div className="pl-4 border-l-2 border-emerald-500/30">
                            <SettingSwitchRow
                                label="Tự động phát khi lật thẻ"
                                checked={Boolean(currentSettings.autoPlayAudio)}
                                onChange={() => handleToggle('autoPlayAudio')}
                                muted
                            />
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="pt-2 border-t border-slate-150 dark:border-slate-800 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={handleReset}
                        className="px-3.5 py-2.5 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Mặc định
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black uppercase tracking-wider rounded-2xl transition-all shadow-xs active:translate-y-0.5 active:border-b-0 text-xs md:text-sm cursor-pointer text-center select-none"
                    >
                        Áp dụng & Đóng
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default GrammarFlashcardSettingsModal;
