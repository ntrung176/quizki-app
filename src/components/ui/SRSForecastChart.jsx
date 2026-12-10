import React, { useMemo } from 'react';
import { calculateSrsForecast } from '../../utils/srs';
import { BarChart3, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const formatCompactMobileCount = (count) => {
    if (!count || count <= 0) return '';
    if (count >= 1000) {
        const rounded = Math.round((count / 1000) * 10) / 10;
        return `${rounded}k`;
    }
    return String(count);
};

const SRSForecastChart = ({ items = [], daysCount = 14, title }) => {
    const { t } = useLanguage();
    const chartTitle = title || t('vocab.forecastTitle', 'Dự Báo Thẻ Đến Hạn SRS (14 Ngày Tới)');

    const getLocalizedDayLabel = (item, shortMobile = false) => {
        if (!item) return '';
        if (item.dayOffset === 0) return shortMobile ? 'Nay' : t('vocab.today', 'Hôm nay');
        if (item.dayOffset === 1) return shortMobile ? 'Mai' : t('vocab.tomorrow', 'Ngày mai');
        const dayIdx = item.dayIndex !== undefined
            ? item.dayIndex
            : (item.dayLabel === 'CN' ? 0 : parseInt(String(item.dayLabel).replace('T', ''), 10) - 1);
        if (dayIdx >= 0 && dayIdx < 7) {
            return t(`weekdays.${dayKeys[dayIdx]}`, item.dayLabel);
        }
        return item.dayLabel;
    };

    const forecast = useMemo(() => {
        return calculateSrsForecast(items, daysCount);
    }, [items, daysCount]);

    const maxCount = useMemo(() => {
        const max = Math.max(...forecast.map(f => f.count), 1);
        return max;
    }, [forecast]);

    const totalDueInPeriod = useMemo(() => {
        return forecast.reduce((acc, curr) => acc + curr.count, 0);
    }, [forecast]);

    const peakDay = useMemo(() => {
        let maxObj = forecast[0];
        forecast.forEach(f => {
            if (f.count > maxObj.count) maxObj = f;
        });
        return maxObj;
    }, [forecast]);

    if (!items || items.length === 0) return null;

    return (
        <div className="w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border sm:border-2 border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-5 shadow-xs space-y-3 sm:space-y-4">
            {/* Compact Native Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 sm:pb-3">
                <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-sky-500/12 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                            <BarChart3 className="w-4 h-4 stroke-[2.3]" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-[13.5px] sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                                <span className="sm:hidden">Dự báo SRS 14 ngày</span>
                                <span className="hidden sm:inline">{chartTitle}</span>
                            </h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                                <span className="sm:hidden">
                                    Tổng <strong className="text-slate-800 dark:text-slate-200 tabular-nums">{totalDueInPeriod.toLocaleString()}</strong> thẻ
                                </span>
                                <span className="hidden sm:inline">
                                    {t('vocab.totalForecastSub', 'Tổng số thẻ cần ôn trong 14 ngày:')}{' '}
                                    <strong className="text-slate-800 dark:text-slate-200 tabular-nums">{totalDueInPeriod.toLocaleString()} {t('vocab.cardsUnit', 'thẻ')}</strong>
                                </span>
                            </p>
                        </div>
                    </div>

                    {peakDay && peakDay.count > 0 && (
                        <div className="inline-flex sm:hidden items-center gap-1 px-2 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[10.5px] font-black shrink-0 tabular-nums">
                            <TrendingUp className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>{getLocalizedDayLabel(peakDay, true)}: {peakDay.count.toLocaleString()}</span>
                        </div>
                    )}
                </div>

                {peakDay && peakDay.count > 0 && (
                    <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold shrink-0 tabular-nums">
                        <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                        <span>{t('vocab.peakToday', 'Cao điểm:')} <strong>{getLocalizedDayLabel(peakDay, false)} ({peakDay.count.toLocaleString()} {t('vocab.cardsUnit', 'thẻ')})</strong></span>
                    </div>
                )}
            </div>

            {/* Bar Chart Container */}
            <div className="pt-1 pb-0.5">
                <div className="h-32 sm:h-40 flex items-end gap-1 sm:gap-2 px-0.5 sm:px-1">
                    {forecast.map((item) => {
                        const heightPercent = maxCount > 0 ? Math.max(8, Math.round((item.count / maxCount) * 100)) : 8;
                        const isToday = item.dayOffset === 0;
                        const fullDay = getLocalizedDayLabel(item, false);
                        const shortDay = getLocalizedDayLabel(item, true);

                        return (
                            <div
                                key={item.dayOffset}
                                className="flex-1 min-w-0 flex flex-col items-center justify-end h-full group relative"
                            >
                                {/* Tooltip on hover */}
                                <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-bold py-1 px-2 rounded-xl shadow-lg whitespace-nowrap z-20 transform group-hover:-translate-y-1">
                                    {fullDay} ({item.dateString}): {item.count.toLocaleString()} {t('vocab.cardsUnit', 'thẻ')} {isToday ? `(${t('vocab.dueNowParen', 'cần ôn ngay')})` : ''}
                                </div>

                                {/* Bar Value Label (Compact 1.1k on mobile so bars never collide) */}
                                <span className={`text-[9px] sm:text-xs font-bold mb-1 tabular-nums leading-none whitespace-nowrap transition-colors ${
                                    isToday ? 'text-amber-500 font-black' : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                                }`}>
                                    <span className="sm:hidden">{formatCompactMobileCount(item.count)}</span>
                                    <span className="hidden sm:inline">{item.count > 0 ? item.count : ''}</span>
                                </span>

                                {/* Bar Graphic */}
                                <div className="w-full max-w-[28px] bg-slate-100 dark:bg-slate-800 rounded-t-md sm:rounded-t-lg overflow-hidden flex items-end h-full">
                                    <div
                                        className={`w-full rounded-t-md sm:rounded-t-lg transition-all duration-300 ease-out ${
                                            isToday
                                                ? 'bg-amber-500 hover:bg-amber-400'
                                                : item.count > 0
                                                    ? 'bg-sky-500 hover:bg-sky-400 dark:bg-sky-600 dark:hover:bg-sky-500'
                                                    : 'bg-transparent'
                                        }`}
                                        style={{ height: `${item.count > 0 ? heightPercent : 4}%` }}
                                    />
                                </div>

                                {/* X-axis Label (Always 1 crisp aligned line on mobile!) */}
                                <div className="mt-1.5 sm:mt-2 text-center w-full">
                                    <p className={`text-[9.5px] sm:text-xs font-bold whitespace-nowrap leading-none ${
                                        isToday ? 'text-amber-600 dark:text-amber-400 font-black' : 'text-slate-500 dark:text-slate-400'
                                    }`}>
                                        <span className="sm:hidden">{shortDay}</span>
                                        <span className="hidden sm:inline">{fullDay}</span>
                                    </p>
                                    <p className="text-[9px] text-slate-400 dark:text-slate-500 hidden sm:block mt-0.5">
                                        {item.dateString}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default React.memo(SRSForecastChart);
