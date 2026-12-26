import React from 'react';
import { Sliders, X, Check, Gauge, Cpu, Sparkles } from 'lucide-react';
import { GRAPHICS_PRESET_LIST } from '../../services/japanLifeGraphicsConfig';

/**
 * Device-Adaptive Graphics Settings Modal for Tadaima Tokyo 3D
 * Lets players pick Low (Ultra-Smooth), Medium (Balanced), or High (Sharp) + toggle live FPS counter.
 * Strictly zero purple/violet/indigo palette.
 */
const JapanGraphicsSettingsModal = ({
    graphicsSettings,
    onChangeGraphics,
    onClose,
}) => {
    const activeId = graphicsSettings?.presetId || 'medium';
    const recId = graphicsSettings?.recommendedId || 'medium';
    const showFps = Boolean(graphicsSettings?.showFps);

    return (
        <div className="fixed inset-0 z-[115] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 shadow-2xl space-y-4">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <Sliders className="w-5 h-5 text-sky-500" /> Cấu hình Đồ hoạ 3D
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Tùy chỉnh theo cấu hình máy để chơi 60 FPS không giật lag
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Preset Cards */}
                <div className="space-y-2.5">
                    {GRAPHICS_PRESET_LIST.map((preset) => {
                        const isSelected = preset.id === activeId;
                        const isRec = preset.id === recId;
                        return (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => onChangeGraphics({ ...graphicsSettings, presetId: preset.id })}
                                className={`w-full text-left p-3.5 rounded-2xl border-2 border-b-4 transition-all cursor-pointer active:translate-y-0.5 flex items-start justify-between gap-3 ${
                                    isSelected
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-slate-900 dark:text-white'
                                        : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-sky-50/70 dark:hover:bg-slate-700/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                                }`}
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xl flex items-center justify-center shrink-0">
                                        {preset.badge}
                                    </span>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-sm font-black">{preset.label}</span>
                                            {isRec && (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 text-[10px] font-black inline-flex items-center gap-0.5">
                                                    <Cpu className="w-2.5 h-2.5" /> Gợi ý máy bạn
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                                            {preset.desc}
                                        </p>
                                    </div>
                                </div>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 ${
                                    isSelected
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-slate-200 dark:bg-slate-700 text-transparent'
                                }`}>
                                    <Check className="w-3.5 h-3.5" />
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Live FPS Counter Toggle */}
                <button
                    type="button"
                    onClick={() => onChangeGraphics({ ...graphicsSettings, showFps: !showFps })}
                    className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 cursor-pointer"
                >
                    <div className="flex items-center gap-2.5">
                        <Gauge className="w-4 h-4 text-sky-500" />
                        <div className="text-left">
                            <span className="text-xs font-black text-slate-800 dark:text-white block">
                                Hiện đồng hồ FPS trực tiếp
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                Kiểm tra tốc độ khung hình góc màn hình khi chạy xe
                            </span>
                        </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black ${
                        showFps
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}>
                        {showFps ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                    <Sparkles className="w-4 h-4" /> Áp dụng ngay
                </button>
            </div>
        </div>
    );
};

export default JapanGraphicsSettingsModal;
