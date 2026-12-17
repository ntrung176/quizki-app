import React from 'react';
import { Mic, History } from 'lucide-react';
import { ENGLISH_ACCENTS } from '../../utils/audio';
import { getExplanationOptions } from '../../utils/explanationLanguage';
import { AiCreditPill } from '../ui/AiCreditBadge';

const IeltsSpeakingLobby = ({
    sets,
    selectedSetId,
    setSelectedSetId,
    activeSet,
    accent,
    onChangeAccent,
    explanationLanguage,
    setExplanationLanguage,
    aiCreditsRemaining,
    history = [],
    onViewHistory,
    onStartMockExam
}) => (
    <div className="space-y-4 animate-fade-in">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-black">
                        IELTS Speaking Full Mock Test
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                        Phòng Thi Thử IELTS Speaking (Part 1 → 2 → 3)
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        Giám khảo đọc câu hỏi giọng bản xứ • Cue Card bấm giờ 1 phút chuẩn bị + 2 phút nói • AI chấm Band 0–9.0 theo 4 tiêu chí.
                    </p>
                </div>
                <AiCreditPill credits={aiCreditsRemaining} />
            </div>

            {/* Examiner Accent Selector + 3-Way Feedback Language Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-slate-500 mr-0.5">Giọng giám khảo:</span>
                    {[...ENGLISH_ACCENTS, { id: 'random', short: '4 giọng', flag: '🎲' }].map(a => (
                        <button
                            key={a.id}
                            type="button"
                            onClick={() => onChangeAccent(a.id)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
                                accent === a.id
                                    ? 'bg-sky-500 text-white border-b-2 border-sky-700'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            {a.flag} {a.short}
                        </button>
                    ))}
                </div>
                <div className="inline-flex items-center gap-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700" title="Ngôn ngữ nhận xét Band AI (VI / JP / EN)">
                    <span className="text-[10px] font-bold text-slate-500 px-1.5">Nhận xét:</span>
                    {getExplanationOptions(true).map(opt => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => setExplanationLanguage(opt.id)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                                explanationLanguage === opt.id
                                    ? opt.badgeCls
                                    : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {opt.code}
                        </button>
                    ))}
                </div>
            </div>

            {/* Topic Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sets.map(s => (
                    <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSetId(s.id)}
                        className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                            selectedSetId === s.id
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-xs'
                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                        }`}
                    >
                        <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">{s.badge}</span>
                        <p className="text-sm font-black text-slate-900 dark:text-white">{s.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{s.part2.prompt}</p>
                    </button>
                ))}
            </div>

            {/* Band 8.0 Vocab Preview */}
            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                <p className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300">
                    Gợi ý từ vựng Band 8.0 cho chủ đề &ldquo;{activeSet.topic}&rdquo;:
                </p>
                <div className="flex flex-wrap gap-1.5">
                    {activeSet.vocabHints.map((v, i) => (
                        <span key={i} className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200">
                            {v}
                        </span>
                    ))}
                </div>
            </div>

            <button
                type="button"
                onClick={onStartMockExam}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
                <Mic className="w-4 h-4" /> Bắt đầu thi thử Speaking ngay
            </button>
        </div>

        {/* Saved AI Speaking Scorecards */}
        {history.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-emerald-500" /> Lịch sử thi thử Speaking AI đã chấm ({history.length} lần)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {history.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onViewHistory?.(item)}
                            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
                        >
                            <div className="flex items-center justify-between text-[10px] font-black">
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    Band {item.overallBand || '—'} {item.cefr ? `• ${item.cefr}` : ''}
                                </span>
                                <span className="text-slate-400">{item.date}</span>
                            </div>
                            <p className="text-xs font-black text-slate-900 dark:text-white line-clamp-1">{item.title}</p>
                            <p className="text-[11px] text-slate-500">{(item.responses || []).length} câu trả lời • Xem lại Scorecard</p>
                        </button>
                    ))}
                </div>
            </div>
        )}
    </div>
);

export default IeltsSpeakingLobby;
