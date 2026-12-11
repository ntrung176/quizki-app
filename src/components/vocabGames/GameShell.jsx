import React from 'react';
import {
    X, RotateCcw, Trophy, Flame, Heart, Clock, Grid, Volume2, VolumeX, Music, Sparkles
} from 'lucide-react';
import { ACCENT_STYLES } from './vocabGameUtils';

/**
 * Fresh Airy Arcade HUD (with BGM Music toggle + SFX toggle + Hearts/Timer/Combo + Quick Game Switcher)
 */
export const GameHudBar = ({
    title,
    accent = 'emerald',
    score,
    combo = 0,
    hearts = null,
    maxHearts = 3,
    timerText = null,
    timerDanger = false,
    progressText = null,
    soundEnabled = true,
    onToggleSound,
    bgmEnabled = false,
    onToggleBgm,
    onSwitchGame,
    onClose,
}) => {
    const accentCfg = ACCENT_STYLES[accent] || ACCENT_STYLES.emerald;

    return (
        <div className="w-full flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 z-40">
            {/* Left: Clear Always-Visible Exit Button + Title */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-2.5 sm:px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 border border-rose-200/90 dark:border-rose-800/80 text-rose-600 dark:text-rose-300 flex items-center justify-center gap-1 font-black text-xs transition-all active:scale-95 cursor-pointer shrink-0 shadow-2xs"
                    title="Thoát trò chơi"
                    aria-label="Thoát trò chơi"
                >
                    <X className="w-4 h-4 stroke-[2.75]" />
                    <span>Thoát</span>
                </button>
                <div className="min-w-0 hidden md:block">
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate leading-tight">
                        {title}
                    </h3>
                    {progressText && (
                        <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500 font-mono block leading-none mt-0.5">
                            {progressText}
                        </span>
                    )}
                </div>
            </div>

            {/* Center: Hearts / Timer / Combo / Score */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                {progressText && (
                    <span className="md:hidden px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10.5px] font-black font-mono shrink-0">
                        {progressText}
                    </span>
                )}
                {hearts !== null && (
                    <div className="flex items-center gap-0.5 px-2 py-1 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60">
                        {Array.from({ length: maxHearts }).map((_, i) => (
                            <Heart
                                key={i}
                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-all duration-300 ${
                                    i < hearts
                                        ? 'text-rose-500 fill-rose-500 scale-100'
                                        : 'text-slate-300 dark:text-slate-700 scale-75'
                                }`}
                            />
                        ))}
                    </div>
                )}

                {timerText !== null && (
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full font-mono font-black text-xs sm:text-sm border ${
                        timerDanger
                            ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    }`}>
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{timerText}</span>
                    </div>
                )}

                {combo >= 2 && (
                    <div className="hidden sm:flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-600 dark:text-amber-400 font-black text-xs font-mono animate-bounce">
                        <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>x{combo}</span>
                    </div>
                )}

                {score !== undefined && score !== null && (
                    <div className={`px-2 sm:px-2.5 py-1 rounded-full font-mono font-black text-xs sm:text-sm ${accentCfg.pill}`}>
                        {score}
                    </div>
                )}
            </div>

            {/* Right: BGM + SFX + Switch Game */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {onToggleBgm && (
                    <button
                        type="button"
                        onClick={onToggleBgm}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer border ${
                            bgmEnabled
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        }`}
                        title={bgmEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền vui nhộn'}
                    >
                        <Music className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                )}
                {onToggleSound && (
                    <button
                        type="button"
                        onClick={onToggleSound}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer border ${
                            soundEnabled
                                ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-600 dark:text-sky-400'
                                : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        }`}
                        title={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
                    >
                        {soundEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                    </button>
                )}
                {onSwitchGame && (
                    <button
                        type="button"
                        onClick={onSwitchGame}
                        className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all active:scale-95 cursor-pointer"
                        title="Đổi trò chơi khác"
                    >
                        <Grid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Đổi trò</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export const GameResultView = ({
    title = 'Xuất sắc!',
    subtitle = '',
    primaryStatLabel = 'Điểm số',
    primaryStatValue = '0',
    secondaryStats = [],
    isNewBest = false,
    bestText = null,
    backLabel = 'Quay lại sổ tay',
    onReplay,
    onSwitchGame,
    onClose,
}) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 text-center animate-fade-in overflow-y-auto bg-gradient-to-b from-sky-50 via-white to-emerald-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                <div className="relative mx-auto w-20 h-20 rounded-3xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-300 dark:border-amber-700 flex items-center justify-center shadow-sm">
                    <Trophy className="w-10 h-10 text-amber-500" />
                    {isNewBest && (
                        <span className="absolute -top-2.5 -right-3 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" /> Kỷ lục mới
                        </span>
                    )}
                </div>

                <div className="space-y-1">
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">{title}</h2>
                    {subtitle && (
                        <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">{subtitle}</p>
                    )}
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">{primaryStatLabel}</div>
                    <div className="text-4xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">{primaryStatValue}</div>
                    {bestText && (
                        <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-1">
                            🏆 Kỷ lục cá nhân: {bestText}
                        </div>
                    )}
                </div>

                {secondaryStats.length > 0 && (
                    <div className={`grid gap-2 ${secondaryStats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                        {secondaryStats.map((st, idx) => (
                            <div key={idx} className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-2.5 border border-slate-200/70 dark:border-slate-700/70">
                                <div className="text-base sm:text-lg font-black font-mono text-slate-800 dark:text-white">{st.value}</div>
                                <div className="text-[10px] font-bold text-slate-400 uppercase">{st.label}</div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                        type="button"
                        onClick={onReplay}
                        className="flex-1 py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-500/20"
                    >
                        <RotateCcw className="w-4 h-4" /> Chơi lại
                    </button>
                    <button
                        type="button"
                        onClick={onSwitchGame}
                        className="flex-1 py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-sky-500/20"
                    >
                        <Grid className="w-4 h-4" /> Đổi trò khác
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer py-1.5 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    {backLabel}
                </button>
            </div>
        </div>
    );
};
