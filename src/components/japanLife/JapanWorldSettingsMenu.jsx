import React from 'react';
import {
    Shirt, Sliders, Sun, Sunset, Moon, Eye, Volume2, VolumeX,
    Music, Maximize2, Minimize2, UserCog, CalendarPlus, X
} from 'lucide-react';

/**
 * Unified Compact Settings Popover inside Fullscreen 3D World
 * Consolidates 9 cluttered top-bar buttons into ONE clean, game-native dropdown!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanWorldSettingsMenu = ({
    day = 1,
    outfitStyle = 'hikari_polo',
    graphicsLabel = 'Vừa',
    timeOfDay = 'auto',
    cameraMode = 'third',
    soundEnabled = true,
    bgmEnabled = true,
    isNativeFullscreen = false,
    onToggleOutfit,
    onOpenGraphics,
    onCycleTimeOfDay,
    onToggleCamera,
    onToggleSound,
    onToggleBgm,
    onToggleFullscreen,
    onOpenCreator,
    onAdvanceNextDay,
    onClose,
}) => {
    const timeLabel = timeOfDay === 'sunset' ? 'Hoàng hôn' : timeOfDay === 'night' ? 'Ban đêm' : timeOfDay === 'morning' ? 'Buổi sáng' : 'Tự động';

    const items = [
        {
            icon: <Shirt className="w-4 h-4 text-sky-400" />,
            label: outfitStyle === 'hikari_jacket' ? 'Đổi sang Áo thun Hikari' : 'Đổi sang Áo khoác Hikari',
            badge: outfitStyle === 'hikari_jacket' ? 'Khoác' : 'Thun',
            onClick: onToggleOutfit,
        },
        {
            icon: <Sliders className="w-4 h-4 text-emerald-400" />,
            label: 'Cấu hình Đồ hoạ 3D',
            badge: graphicsLabel,
            onClick: () => { onClose(); onOpenGraphics(); },
        },
        {
            icon: timeOfDay === 'sunset'
                ? <Sunset className="w-4 h-4 text-orange-400" />
                : timeOfDay === 'night'
                    ? <Moon className="w-4 h-4 text-sky-300" />
                    : <Sun className="w-4 h-4 text-amber-400" />,
            label: 'Ánh sáng / Thời gian',
            badge: timeLabel,
            onClick: onCycleTimeOfDay,
        },
        {
            icon: <Eye className="w-4 h-4 text-cyan-400" />,
            label: 'Góc nhìn Camera',
            badge: cameraMode === 'third' ? 'Sau lưng' : 'Góc 1',
            onClick: onToggleCamera,
        },
        {
            icon: soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />,
            label: 'Giọng AI & Hiệu ứng',
            badge: soundEnabled ? 'BẬT' : 'TẮT',
            onClick: onToggleSound,
        },
        {
            icon: <Music className={`w-4 h-4 ${bgmEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />,
            label: 'Nhạc nền & Âm môi trường',
            badge: bgmEnabled ? 'BẬT' : 'TẮT',
            onClick: onToggleBgm,
        },
        {
            icon: isNativeFullscreen ? <Minimize2 className="w-4 h-4 text-slate-300" /> : <Maximize2 className="w-4 h-4 text-slate-300" />,
            label: isNativeFullscreen ? 'Thu nhỏ trình duyệt' : 'Phóng toàn màn hình',
            badge: isNativeFullscreen ? 'ON' : 'OFF',
            onClick: onToggleFullscreen,
        },
        {
            icon: <UserCog className="w-4 h-4 text-amber-400" />,
            label: 'Tùy chỉnh nhân vật 3D',
            badge: 'Avatar',
            onClick: () => { onClose(); onOpenCreator(); },
        },
        {
            icon: <CalendarPlus className="w-4 h-4 text-teal-400" />,
            label: `Kết thúc Ngày ${day} → Sang Ngày ${day + 1}`,
            badge: `Ngày ${day + 1}`,
            onClick: () => { onClose(); onAdvanceNextDay(); },
        },
    ];

    return (
        <div className="absolute top-12 sm:top-14 right-2 sm:right-4 z-40 w-72 max-w-[calc(100vw-20px)] rounded-2xl bg-slate-950/95 backdrop-blur-md border-2 border-slate-700 text-white shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                <span className="text-xs font-black text-sky-300">⚙️ Cài đặt & Tiện ích 3D</span>
                <button
                    type="button"
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            </div>
            <div className="p-2 space-y-1 max-h-[70dvh] overflow-y-auto">
                {items.map((it, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={it.onClick}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-800/90 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                    >
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-100 min-w-0 truncate">
                            {it.icon}
                            <span className="truncate">{it.label}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-black text-sky-300 shrink-0">
                            {it.badge}
                        </span>
                    </button>
                ))}
            </div>
            <div className="px-3 py-2 bg-slate-900/90 border-t border-slate-800 text-[10px] text-slate-400 font-semibold leading-relaxed">
                Phím tắt: <b className="text-slate-200">WASD</b> Di chuyển • <b className="text-slate-200">E</b> Tương tác • <b className="text-slate-200">F</b> Lên/Xuống xe • <b className="text-slate-200">J</b> Sổ 順路帳 • <b className="text-slate-200">H</b> Còi
            </div>
        </div>
    );
};

export default JapanWorldSettingsMenu;
