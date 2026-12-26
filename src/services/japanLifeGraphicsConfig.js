/**
 * Graphics Quality Presets & Hardware Auto-Detection for Tadaima Tokyo 3D
 * Prevents frame drops/lag on mobile phones & low-end laptops while preserving crisp visuals on PCs.
 */

const STORAGE_KEY = 'quizki_tadaima_graphics_v1';

export const GRAPHICS_PRESETS = {
    low: {
        id: 'low',
        badge: '🍃',
        label: 'Nhẹ • Siêu mượt',
        shortLabel: 'Nhẹ',
        desc: 'Tắt bóng đổ & phản xạ PBR, giảm hạt mưa, tối ưu tối đa cho điện thoại & máy cấu hình yếu.',
        pixelRatioMax: 1.0,
        antialias: false,
        shadows: false,
        shadowType: 'basic',
        envReflections: false,
        envIntensity: 0,
        rainCount: 130,
        streetLightsCount: 2,
        farClip: 48,
        uiSyncInterval: 0.08,
    },
    medium: {
        id: 'medium',
        badge: '⚡',
        label: 'Cân bằng',
        shortLabel: 'Vừa',
        desc: 'Khử răng cưa, bóng đổ nhẹ & phản xạ vừa phải — cân bằng mượt mà cho đa số laptop & smartphone.',
        pixelRatioMax: 1.35,
        antialias: true,
        shadows: true,
        shadowType: 'basic',
        envReflections: true,
        envIntensity: 0.25,
        rainCount: 300,
        streetLightsCount: 4,
        farClip: 75,
        uiSyncInterval: 0.06,
    },
    high: {
        id: 'high',
        badge: '✨',
        label: 'Cao • Sắc nét',
        shortLabel: 'Cao',
        desc: 'Độ phân giải Retina/2x, bóng đổ mềm PCFSoft, phản xạ PBR & đầy đủ hiệu ứng mưa/pháo hoa.',
        pixelRatioMax: 2.0,
        antialias: true,
        shadows: true,
        shadowType: 'pcfsoft',
        envReflections: true,
        envIntensity: 0.34,
        rainCount: 520,
        streetLightsCount: 6,
        farClip: 100,
        uiSyncInterval: 0.05,
    },
};

export const GRAPHICS_PRESET_LIST = [
    GRAPHICS_PRESETS.low,
    GRAPHICS_PRESETS.medium,
    GRAPHICS_PRESETS.high,
];

/**
 * Automatically recommends the smoothest preset based on CPU cores, RAM, and screen size.
 */
export const detectRecommendedGraphicsId = () => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'medium';
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth < 768;
    const cores = Number(navigator.hardwareConcurrency || 4);
    const memGb = Number(navigator.deviceMemory || 4);

    if (isMobile && (cores <= 4 || memGb <= 4)) return 'low';
    if (cores <= 2 || memGb <= 2) return 'low';
    if (!isMobile && cores >= 8 && memGb >= 8) return 'high';
    return 'medium';
};

export const loadGraphicsSettings = () => {
    const recommended = detectRecommendedGraphicsId();
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && GRAPHICS_PRESETS[parsed.presetId]) {
                return {
                    presetId: parsed.presetId,
                    showFps: Boolean(parsed.showFps),
                    recommendedId: recommended,
                };
            }
        }
    } catch { /* ignore */ }
    return {
        presetId: recommended,
        showFps: false,
        recommendedId: recommended,
    };
};

export const saveGraphicsSettings = (settings) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            presetId: settings.presetId,
            showFps: Boolean(settings.showFps),
        }));
    } catch { /* ignore */ }
};

export const getGraphicsPreset = (presetId) =>
    GRAPHICS_PRESETS[presetId] || GRAPHICS_PRESETS.medium;
