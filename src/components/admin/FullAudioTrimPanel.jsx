import React from 'react';
import { CheckCircle2, RotateCcw, MapPin, Flag, Volume2, Download } from 'lucide-react';
import { formatTimeShort } from '../../utils/jlptAudioProcessor';

/**
 * Modular Full Audio Trim control card for stripping YouTube channel intro/outro
 * while preserving full continuous Real-Exam playback.
 */
const FullAudioTrimPanel = ({
    activeBuffer,
    durationSec = 0,
    currentTime = 0,
    fullRange = { startSec: 0, endSec: 0 },
    hasValidFullTrim = false,
    fullTrimmedDuration = 0,
    trimmedHeadSec = 0,
    trimmedTailSec = 0,
    activeFullRemoteUrl = '',
    validRows = [],
    timeDrafts = {},
    setTimeDrafts = () => {},
    updateFullRange = () => {},
    commitFullTimeDraft = () => {},
    handleSyncFullFromMondais = () => {},
    previewRangeWindow = () => {},
    downloadFullTrimWav = () => {}
}) => {
    return (
        <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500 text-white text-xs font-black shrink-0">
                        FULL
                    </span>
                    <div>
                        <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                            <span>Audio Full Thi Thực Tế (Bỏ Intro / Outro)</span>
                            {activeFullRemoteUrl && (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5">
                                    <CheckCircle2 className="w-3 h-3" /> Đã gắn Audio Full
                                </span>
                            )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                            <span>
                                Sau cắt: <strong className="text-emerald-600 dark:text-emerald-400">{formatTimeShort(fullTrimmedDuration)}</strong>
                            </span>
                            {trimmedHeadSec > 0 && (
                                <span className="text-rose-500 font-bold">· Bỏ đầu {formatTimeShort(trimmedHeadSec)}</span>
                            )}
                            {trimmedTailSec > 0 && (
                                <span className="text-rose-500 font-bold">· Bỏ cuối {formatTimeShort(trimmedTailSec)}</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {validRows.length > 0 && (
                        <button
                            type="button"
                            onClick={handleSyncFullFromMondais}
                            className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[11px] font-black cursor-pointer"
                            title="Tự đặt Start = đầu M1 và End = cuối Mondai cuối cùng"
                        >
                            Lấy theo M1 → M{validRows[validRows.length - 1].mondai}
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={!activeBuffer}
                        onClick={() => {
                            updateFullRange({ startSec: 0, endSec: Math.ceil(durationSec) });
                            setTimeDrafts((prev) => {
                                const next = { ...prev };
                                delete next.full_start;
                                delete next.full_end;
                                return next;
                            });
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        title="Đặt lại toàn bộ file gốc từ 00:00 đến hết"
                    >
                        <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-emerald-200/70 dark:border-emerald-900/60">
                <div className="flex flex-wrap items-center gap-1.5">
                    <input
                        type="text"
                        value={timeDrafts.full_start ?? formatTimeShort(fullRange.startSec)}
                        onChange={(e) => setTimeDrafts((p) => ({ ...p, full_start: e.target.value }))}
                        onBlur={() => commitFullTimeDraft('start')}
                        onKeyDown={(e) => { if (e.key === 'Enter') commitFullTimeDraft('start'); }}
                        placeholder="00:00"
                        className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-center font-bold text-slate-800 dark:text-white"
                    />
                    <button
                        type="button"
                        disabled={!activeBuffer}
                        onClick={() => {
                            const sec = Math.floor(currentTime);
                            updateFullRange({ startSec: Math.min(sec, Math.max(0, fullRange.endSec - 2)) });
                            setTimeDrafts((p) => { const n = { ...p }; delete n.full_start; return n; });
                        }}
                        title="Lấy mốc đang phát làm điểm bắt đầu (bỏ phần intro phía trước)"
                        className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[11px] font-black flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                        <MapPin className="w-3 h-3" /> Đặt Start (Bỏ Intro)
                    </button>

                    <span className="text-slate-400 font-bold text-xs px-1">→</span>

                    <input
                        type="text"
                        value={timeDrafts.full_end ?? formatTimeShort(fullRange.endSec)}
                        onChange={(e) => setTimeDrafts((p) => ({ ...p, full_end: e.target.value }))}
                        onBlur={() => commitFullTimeDraft('end')}
                        onKeyDown={(e) => { if (e.key === 'Enter') commitFullTimeDraft('end'); }}
                        placeholder="35:00"
                        className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-center font-bold text-slate-800 dark:text-white"
                    />
                    <button
                        type="button"
                        disabled={!activeBuffer}
                        onClick={() => {
                            const sec = Math.min(Math.ceil(durationSec), Math.ceil(currentTime));
                            updateFullRange({ endSec: Math.max(sec, Math.min(Math.ceil(durationSec), fullRange.startSec + 2)) });
                            setTimeDrafts((p) => { const n = { ...p }; delete n.full_end; return n; });
                        }}
                        title="Lấy mốc đang phát làm điểm kết thúc (bỏ phần outro phía sau)"
                        className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-black flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                        <Flag className="w-3 h-3" /> Đặt End (Bỏ Outro)
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        disabled={!hasValidFullTrim}
                        onClick={() => previewRangeWindow(fullRange.startSec, fullRange.startSec + 6)}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400 text-[11px] font-black flex items-center gap-1 cursor-pointer disabled:opacity-35"
                        title="Nghe thử 6 giây đầu sau khi cắt để kiểm tra đã hết intro chưa"
                    >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> Nghe 6s đầu
                    </button>
                    <button
                        type="button"
                        disabled={!hasValidFullTrim}
                        onClick={() => previewRangeWindow(Math.max(fullRange.startSec, fullRange.endSec - 6), fullRange.endSec)}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400 text-[11px] font-black flex items-center gap-1 cursor-pointer disabled:opacity-35"
                        title="Nghe thử 6 giây cuối trước điểm cắt để kiểm tra outro"
                    >
                        <Volume2 className="w-3.5 h-3.5 text-amber-500" /> Nghe 6s cuối
                    </button>
                    <button
                        type="button"
                        disabled={!hasValidFullTrim}
                        onClick={downloadFullTrimWav}
                        title="Tải về máy file WAV Full đã cắt"
                        className="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer disabled:opacity-35"
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FullAudioTrimPanel;
