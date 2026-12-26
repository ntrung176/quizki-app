import React from 'react';
import { Volume2, Sparkles, Loader2, AlertTriangle, RotateCcw, Award } from 'lucide-react';
import { AiCostTag } from '../ui/AiCreditBadge';
import { speakEnglishWithAccent } from '../../utils/audio';

const IeltsSpeakingScorecard = ({
    responses,
    report,
    isGrading,
    errorMsg,
    accent,
    onEvaluate,
    onBackToLobby
}) => (
    <div className="space-y-4 animate-fade-in">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                        Hoàn thành 3 phần thi • {responses.length} lượt trả lời
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                        Bảng Ghi Chép & Chấm Điểm IELTS Speaking AI
                    </h2>
                </div>
                <button
                    type="button"
                    onClick={onBackToLobby}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                    <RotateCcw className="w-3.5 h-3.5" /> Đổi đề thi
                </button>
            </div>

            {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
                </div>
            )}

            {!report && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                    <div className="text-xs text-sky-900 dark:text-sky-200">
                        <p className="font-black text-sm">Sẵn sàng gửi toàn bộ bản ghi cho Giám khảo AI?</p>
                        <p className="mt-0.5">AI sẽ chấm Band 0–9.0 theo 4 tiêu chí, chỉ lỗi diễn đạt và tặng bài mẫu Part 2 Band 8.0+.</p>
                    </div>
                    <button
                        type="button"
                        disabled={isGrading}
                        onClick={onEvaluate}
                        className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                        {isGrading ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Đang chấm Band...</>
                        ) : (
                            <><Sparkles className="w-4 h-4" /> Chấm Band AI <AiCostTag featureId="english_speaking_grade" /></>
                        )}
                    </button>
                </div>
            )}

            {report && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-800">
                        <div>
                            <p className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                IELTS Speaking Band Ước Lượng ({report.cefrLevel || 'B2'})
                            </p>
                            <p className="text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-300">
                                Band {report.overallBand}
                            </p>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 max-w-xl leading-relaxed">
                            {report.summary}
                        </p>
                    </div>

                    {Array.isArray(report.criteria) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {report.criteria.map((c, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-black text-slate-900 dark:text-white">{c.name}</span>
                                        <span className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-xs font-black">
                                            {c.score}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">{c.comment}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {Array.isArray(report.corrections) && report.corrections.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-xs font-black uppercase text-amber-700 dark:text-amber-400">
                                Sửa lỗi diễn đạt tự nhiên hơn
                            </h3>
                            {report.corrections.map((fix, i) => (
                                <div key={i} className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
                                    <p className="line-through text-rose-600 dark:text-rose-400">{fix.original}</p>
                                    <p className="font-bold text-emerald-700 dark:text-emerald-300">→ {fix.improved}</p>
                                    <p className="text-slate-600 dark:text-slate-300">{fix.reason}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {report.part2Sample && (
                        <div className="p-4 rounded-2xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-black uppercase text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                                    <Award className="w-4 h-4" /> Bài nói mẫu Part 2 Band 8.0+
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => speakEnglishWithAccent(report.part2Sample, accent)}
                                    className="px-2.5 py-1 rounded-xl bg-teal-500 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Volume2 className="w-3.5 h-3.5" /> Nghe mẫu
                                </button>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                                {report.part2Sample}
                            </p>
                        </div>
                    )}
                </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-black uppercase text-slate-400">Bản ghi câu trả lời của bạn</h3>
                {responses.map((r, i) => (
                    <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
                        <p className="font-black text-sky-600 dark:text-sky-400">{r.part}: {r.question}</p>
                        <p className="text-slate-700 dark:text-slate-200">{r.answer || '(Bỏ trống)'}</p>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

export default IeltsSpeakingScorecard;
