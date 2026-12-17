import React from 'react';
import { BarChart3, ArrowRight, ArrowDown, Table2, TrendingUp, GitBranch } from 'lucide-react';

const ENERGY_TABLE = {
    headers: ['Country', '2010', '2015', '2020', '2025', 'Change'],
    rows: [
        ['Country A', '18%', '26%', '39%', '54%', '+36%'],
        ['Country B', '42%', '45%', '51%', '62%', '+20%'],
        ['Country C', '8%', '12%', '19%', '31%', '+23%'],
        ['Country D', '25%', '24%', '28%', '35%', '+10%']
    ]
};

const LINE_YEARS = [2000, 2006, 2012, 2018, 2024];
const LINE_SERIES = [
    { name: 'Coal', color: '#f43f5e', values: [180, 155, 118, 70, 35] },
    { name: 'Natural Gas', color: '#f59e0b', values: [92, 102, 90, 98, 95] },
    { name: 'Wind', color: '#0ea5e9', values: [10, 28, 56, 94, 130] },
    { name: 'Solar', color: '#10b981', values: [2, 5, 14, 48, 85] }
];

const COMMUTE_BARS = [
    { label: 'Private Car', y2005: 52, y2025: 31 },
    { label: 'Metro & Bus', y2005: 28, y2025: 39 },
    { label: 'Cycling / E-bike', y2005: 9, y2025: 21 },
    { label: 'Walking', y2005: 11, y2025: 9 }
];

const RECYCLING_STEPS = [
    { n: '1', title: 'Sorting & Collection', sub: 'Households separate PET bottles' },
    { n: '2', title: 'Plant Transport', sub: 'Trucks deliver bales to facility' },
    { n: '3', title: 'Washing & Optical Sort', sub: 'Clean & separate by color' },
    { n: '4', title: 'Shredding', sub: 'Cut into clean plastic flakes' },
    { n: '5', title: 'Melting & Pelletizing', sub: 'Extrude raw resin pellets' },
    { n: '6', title: 'Molding New Goods', sub: 'New bottles & polyester fibers' }
];

const DESALINATION_STEPS = [
    { n: '1', title: 'Seawater Intake', sub: 'Coarse screens remove debris', color: 'sky' },
    { n: '2', title: 'Pre-treatment', sub: 'Sand filters trap fine algae', color: 'cyan' },
    { n: '3', title: 'High-Pressure RO', sub: 'Semi-permeable membranes split salt', color: 'teal' },
    { n: '4', title: 'Brine Discharge', sub: 'Diluted & returned safely to sea', color: 'amber' },
    { n: '5', title: 'UV & Remineralize', sub: 'Clean water → Municipal tanks', color: 'emerald' }
];

const IeltsTask1Visual = ({ promptId }) => {
    if (!promptId) return null;

    if (promptId === 'ielts_t1_energy') {
        return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <Table2 className="w-3.5 h-3.5" /> Data Table — Share of Renewable Electricity (%)
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {ENERGY_TABLE.headers.map(h => (
                                    <th key={h} className="px-3 py-2 font-black border-b border-slate-200 dark:border-slate-700">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {ENERGY_TABLE.rows.map((row, rIdx) => (
                                <tr key={row[0]} className={rIdx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/70 dark:bg-slate-800/40'}>
                                    {row.map((cell, cIdx) => (
                                        <td
                                            key={cIdx}
                                            className={`px-3 py-2 border-b border-slate-100 dark:border-slate-800 ${
                                                cIdx === 0 ? 'font-black text-slate-900 dark:text-white'
                                                    : cIdx === 5 ? 'font-black text-emerald-600 dark:text-emerald-400'
                                                        : 'font-mono font-bold text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            {cell}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    if (promptId === 'ielts_t1_energy_graph') {
        const W = 520, H = 215, padL = 42, padR = 18, padT = 16, padB = 30;
        const maxY = 200;
        const xFor = (idx) => padL + (idx / (LINE_YEARS.length - 1)) * (W - padL - padR);
        const yFor = (val) => H - padB - (val / maxY) * (H - padT - padB);

        return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        <TrendingUp className="w-3.5 h-3.5" /> Line Graph — Electricity Generation (TWh, 2000–2024)
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-black">
                        {LINE_SERIES.map(s => (
                            <span key={s.name} className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                                {s.name}
                            </span>
                        ))}
                    </div>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-56">
                    {[0, 50, 100, 150, 200].map(tick => (
                        <g key={tick}>
                            <line x1={padL} y1={yFor(tick)} x2={W - padR} y2={yFor(tick)} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 3" />
                            <text x={padL - 6} y={yFor(tick) + 3} textAnchor="end" fontSize="10" className="fill-slate-400 font-mono">{tick}</text>
                        </g>
                    ))}
                    {LINE_YEARS.map((yr, i) => (
                        <text key={yr} x={xFor(i)} y={H - 10} textAnchor="middle" fontSize="10" className="fill-slate-500 dark:fill-slate-400 font-bold">{yr}</text>
                    ))}
                    {LINE_SERIES.map(s => {
                        const pts = s.values.map((v, i) => `${xFor(i)},${yFor(v)}`).join(' ');
                        return (
                            <g key={s.name}>
                                <polyline fill="none" stroke={s.color} strokeWidth="2.8" strokeLinejoin="round" points={pts} />
                                {s.values.map((v, i) => (
                                    <g key={i}>
                                        <circle cx={xFor(i)} cy={yFor(v)} r="3.8" fill={s.color} />
                                        {(i === 0 || i === s.values.length - 1) && (
                                            <text x={xFor(i)} y={yFor(v) - 7} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={s.color}>{v}</text>
                                        )}
                                    </g>
                                ))}
                            </g>
                        );
                    })}
                </svg>
            </div>
        );
    }

    if (promptId === 'ielts_t1_commute_bar') {
        const W = 520, H = 205, padL = 38, padR = 16, padT = 18, padB = 34;
        const maxY = 60;
        const groupW = (W - padL - padR) / COMMUTE_BARS.length;
        const barW = 26;
        const yFor = (v) => H - padB - (v / maxY) * (H - padT - padB);

        return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <BarChart3 className="w-3.5 h-3.5" /> Bar Chart — Urban Commuting Share (%)
                    </span>
                    <div className="flex items-center gap-3 text-[10px] font-black text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> 2005</span>
                        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> 2025</span>
                    </div>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-56">
                    {[0, 20, 40, 60].map(t => (
                        <g key={t}>
                            <line x1={padL} y1={yFor(t)} x2={W - padR} y2={yFor(t)} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 3" />
                            <text x={padL - 6} y={yFor(t) + 3} textAnchor="end" fontSize="10" className="fill-slate-400 font-mono">{t}%</text>
                        </g>
                    ))}
                    {COMMUTE_BARS.map((item, idx) => {
                        const cx = padL + idx * groupW + groupW / 2;
                        const y1 = yFor(item.y2005);
                        const y2 = yFor(item.y2025);
                        const base = H - padB;
                        return (
                            <g key={item.label}>
                                <rect x={cx - barW - 3} y={y1} width={barW} height={base - y1} rx="4" fill="#0ea5e9" />
                                <text x={cx - barW / 2 - 3} y={y1 - 4} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0284c7">{item.y2005}%</text>
                                <rect x={cx + 3} y={y2} width={barW} height={base - y2} rx="4" fill="#10b981" />
                                <text x={cx + barW / 2 + 3} y={y2 - 4} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#059669">{item.y2025}%</text>
                                <text x={cx} y={H - 12} textAnchor="middle" fontSize="10" fontWeight="700" className="fill-slate-600 dark:fill-slate-300">{item.label}</text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        );
    }

    if (promptId === 'ielts_t1_process' || promptId === 'ielts_t1_water_process') {
        const steps = promptId === 'ielts_t1_process' ? RECYCLING_STEPS : DESALINATION_STEPS;
        const title = promptId === 'ielts_t1_process'
            ? 'Process Diagram — Plastic Bottle Recycling Loop (6 Stages)'
            : 'Process Diagram — Reverse-Osmosis Seawater Desalination (5 Stages)';
        return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-teal-600 dark:text-teal-400">
                    <GitBranch className="w-3.5 h-3.5" /> {title}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {steps.map((st, idx) => (
                        <div key={st.n} className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-start gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-emerald-500 text-white text-xs font-black flex items-center justify-center shrink-0">
                                {st.n}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">{st.title}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{st.sub}</p>
                            </div>
                            {idx < steps.length - 1 && (
                                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-emerald-500 shrink-0 self-center" />
                            )}
                            {idx < steps.length - 1 && (
                                <ArrowDown className="lg:hidden w-3.5 h-3.5 text-emerald-500 shrink-0 self-center" />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return null;
};

export default IeltsTask1Visual;
