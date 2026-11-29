import React from 'react';
import { Upload, Music, Image as ImageIcon, Scissors, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatTimeShort } from '../../utils/jlptAudioProcessor';

/**
 * Streamlined audio slicing & optional illustration PDF/image input bar for JLPT Studio.
 */
const JlptStudioInputGrid = ({
    audioFile,
    audioBuffer,
    audioUploadPct,
    uploadingAudio = false,
    audioUrl,
    handleSelectAudio,
    handleUploadAudioNow,
    onChangeFullAudioUrl = null,
    applyAudioUrlToAllListening,
    listenFiles = [],
    setListenFiles = () => {},
    onOpenFullAudioTrimmer = () => {},
    onOpenMondaiSlicer = () => {},
    mondaiAudioUrls = {},
    listeningQuestions = []
}) => {
    const slicedKeys = Object.keys(mondaiAudioUrls || {}).filter((k) => Boolean(mondaiAudioUrls[k]));
    const slicedCount = slicedKeys.length;
    const validFullUrl = audioUrl && !String(audioUrl).startsWith('blob:');
    const distinctQuestionUrls = new Set(
        (listeningQuestions || []).map((q) => String(q?.audioUrl || '').trim()).filter((u) => u && !u.startsWith('blob:'))
    );
    const hasPerMondaiCuts = slicedCount > 1 || distinctQuestionUrls.size > 1;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Listening Audio & Manual Mondai Slicer */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-200 dark:border-amber-900/60 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <Music className="w-4 h-4 text-amber-500" />
                        1. Audio Full (Thi thực tế) &amp; Cắt từng phần Mondai (Luyện tập)
                    </h3>
                    {audioBuffer && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black font-mono">
                            {formatTimeShort(audioBuffer.duration)}
                        </span>
                    )}
                </div>

                {/* Live Separation Status Badges */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border ${
                        validFullUrl
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}>
                        {validFullUrl ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                        <span>
                            {validFullUrl
                                ? 'Thi thực tế: Đã có Audio Full ✓'
                                : 'Thi thực tế: Chưa upload Audio Full'}
                        </span>
                    </span>

                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border ${
                        hasPerMondaiCuts
                            ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}>
                        <Scissors className="w-3.5 h-3.5 shrink-0" />
                        <span>
                            {hasPerMondaiCuts
                                ? `Luyện tập & Menu Mondai: Đã tách ${Math.max(slicedCount, distinctQuestionUrls.size)} đoạn ✓`
                                : 'Luyện tập & Menu Mondai: Chưa cắt theo Mondai'}
                        </span>
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 border-b-2 border-amber-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{audioFile ? audioFile.name : 'Chọn file MP3 từ máy'}</span>
                        <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleSelectAudio(e.target.files?.[0])} />
                    </label>

                    <button
                        type="button"
                        disabled={uploadingAudio}
                        onClick={onOpenFullAudioTrimmer}
                        className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 border-b-2 border-cyan-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                        title="Cắt bỏ đoạn intro / outro YouTube để tạo file Audio Full sạch cho Thi thực tế"
                    >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>Cắt Audio Full (Bỏ Intro)</span>
                    </button>

                    <button
                        type="button"
                        disabled={uploadingAudio}
                        onClick={onOpenMondaiSlicer}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-2 border-emerald-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                        title="Cắt file audio dài thành từng file riêng cho từng Mondai (M1..M5) — giữ nguyên Audio Full"
                    >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>
                            Cắt Audio theo Mondai
                            {slicedCount > 0 ? ` (${slicedCount} M)` : ''}
                        </span>
                    </button>

                    {audioFile && (
                        <button
                            type="button"
                            disabled={uploadingAudio}
                            onClick={handleUploadAudioNow}
                            className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-2 border-sky-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                            title="Upload file Audio Full cho Thi thực tế (KHÔNG ghi đè các đoạn đã cắt M1..M5)"
                        >
                            {uploadingAudio && audioUploadPct > 0 && audioUploadPct < 100
                                ? `Đang upload (${audioUploadPct}%)...`
                                : 'Upload file MP3 Full gốc'}
                        </button>
                    )}
                </div>

                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-[10px] font-black uppercase text-slate-400">
                            URL Audio Full gốc (Thi thực tế · không làm mất đoạn cắt M1..M5)
                        </label>
                        {validFullUrl && listeningQuestions.length > 0 && (
                            <button
                                type="button"
                                onClick={() => applyAudioUrlToAllListening?.(audioUrl, { overwriteExisting: false })}
                                className="text-[10px] font-black text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                                title="Chỉ điền link này vào các câu hỏi chưa có audio riêng"
                            >
                                Điền cho câu chưa có link
                            </button>
                        )}
                    </div>
                    <input
                        type="text"
                        value={audioUrl}
                        onChange={(e) => (onChangeFullAudioUrl ? onChangeFullAudioUrl(e.target.value) : applyAudioUrlToAllListening(e.target.value, { overwriteExisting: false }))}
                        placeholder="https://firebasestorage... hoặc /audio/jlpt/n3/2023-12.mp3"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-white"
                    />
                </div>
            </div>

            {/* 2. Optional PDF/Image File Only for Cropping Figures */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-sky-200 dark:border-sky-900/60 p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-sky-500" />
                            2. Cắt hình minh họa (tùy chọn)
                        </h3>
                        {listenFiles.length > 0 && (
                            <span className="text-[11px] font-black text-sky-600">{listenFiles.length} file</span>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Nạp PDF/Ảnh đề Nghe nếu muốn cắt hình câu 2番 trực tiếp từ đề (hoặc dán <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-mono">Ctrl+V</kbd> ảnh ngay trên từng thẻ câu nghe).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-2 border-sky-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Chọn PDF / Ảnh đề nghe</span>
                        <input
                            type="file"
                            multiple
                            accept=".pdf,image/*"
                            className="hidden"
                            onChange={(e) => setListenFiles(Array.from(e.target.files || []))}
                        />
                    </label>
                    {listenFiles.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setListenFiles([])}
                            className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                        >
                            Xóa file
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JlptStudioInputGrid;
