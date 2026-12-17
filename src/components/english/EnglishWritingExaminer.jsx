import React, { useState, useEffect, useMemo } from 'react';
import {
    PenTool, Clock, Sparkles, Loader2, CheckCircle2, AlertCircle,
    ArrowRight, FileText, Play, Pause, RotateCcw, Award, History
} from 'lucide-react';
import { ENGLISH_WRITING_PROMPTS } from '../../data/english/englishPracticeData';
import { evaluateEnglishWriting } from '../../services/ai/englishWritingAiService';
import {
    readLocalEnglishProgress,
    syncEnglishProgressFromCloud,
    saveWritingAttempt
} from '../../services/englishProgressService';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { getExplanationOptions } from '../../utils/explanationLanguage';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';
import { showToast } from '../../utils/toast';
import IeltsTask1Visual from './IeltsTask1Visual';

const PROMPT_TYPE_FILTERS = [
    { id: 'all', label: 'Tất cả' },
    { id: 'ielts_task2', label: 'IELTS Task 2' },
    { id: 'ielts_task1', label: 'IELTS Task 1' },
    { id: 'toeic_email', label: 'TOEIC Email' },
    { id: 'toeic_essay', label: 'TOEIC Essay' },
];

const EnglishWritingExaminer = ({ userId, aiCreditsRemaining, canUserUseAI = true, awardXP }) => {
    const { explanationLanguage, setExplanationLanguage } = useExplanationLanguage();
    const [typeFilter, setTypeFilter] = useState('all');
    const [selectedPromptId, setSelectedPromptId] = useState(ENGLISH_WRITING_PROMPTS[0].id);
    const [useCustomPrompt, setUseCustomPrompt] = useState(false);
    const [customExamType, setCustomExamType] = useState('ielts_task2');
    const [customPromptText, setCustomPromptText] = useState('');

    const [essay, setEssay] = useState('');
    const [isGrading, setIsGrading] = useState(false);
    const [gradeResult, setGradeResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [history, setHistory] = useState(() => readLocalEnglishProgress(userId).writingHistory || []);
    const [showHistory, setShowHistory] = useState(false);

    useEffect(() => {
        let active = true;
        setHistory(readLocalEnglishProgress(userId).writingHistory || []);
        if (userId) {
            syncEnglishProgressFromCloud(userId).then(p => {
                if (active) setHistory(p.writingHistory || []);
            }).catch(() => {});
        }
        return () => { active = false; };
    }, [userId]);

    const filteredPrompts = useMemo(() => (
        typeFilter === 'all'
            ? ENGLISH_WRITING_PROMPTS
            : ENGLISH_WRITING_PROMPTS.filter(p => p.examType === typeFilter)
    ), [typeFilter]);

    // Optional countdown timer
    const activePrompt = useMemo(
        () => filteredPrompts.find(p => p.id === selectedPromptId) || filteredPrompts[0] || ENGLISH_WRITING_PROMPTS[0],
        [selectedPromptId, filteredPrompts]
    );
    const [secondsLeft, setSecondsLeft] = useState(activePrompt.timeMinutes * 60);
    const [timerRunning, setTimerRunning] = useState(false);

    useEffect(() => {
        setSecondsLeft((useCustomPrompt ? 30 : activePrompt.timeMinutes) * 60);
        setTimerRunning(false);
    }, [selectedPromptId, useCustomPrompt, activePrompt.timeMinutes]);

    useEffect(() => {
        if (!timerRunning || secondsLeft <= 0) return undefined;
        const id = setInterval(() => setSecondsLeft(s => Math.max(0, s - 1)), 1000);
        return () => clearInterval(id);
    }, [timerRunning, secondsLeft]);

    const wordCount = useMemo(() => {
        const cleaned = essay.trim();
        return cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;
    }, [essay]);

    const targetWords = useCustomPrompt
        ? (customExamType === 'ielts_task1' ? 150 : customExamType === 'toeic_email' ? 100 : 250)
        : activePrompt.targetWords;

    const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

    const handleGradeSubmit = async () => {
        if (!canUserUseAI) {
            showToast('Tính năng Giám khảo AI yêu cầu tài khoản có Credit AI.', 'warning');
            return;
        }
        if (wordCount < 15) {
            setErrorMsg('Vui lòng viết ít nhất 15 từ trước khi gửi Giám khảo AI chấm bài.');
            return;
        }

        setErrorMsg('');
        setIsGrading(true);
        setTimerRunning(false);
        try {
            const res = await evaluateEnglishWriting({
                examType: useCustomPrompt ? customExamType : activePrompt.examType,
                promptText: useCustomPrompt ? customPromptText : activePrompt.prompt,
                essayText: essay
            });
            setGradeResult(res);
            const saved = saveWritingAttempt(userId, {
                taskType: useCustomPrompt ? customExamType : activePrompt.examType,
                promptId: useCustomPrompt ? 'custom' : activePrompt.id,
                title: useCustomPrompt ? (customPromptText.slice(0, 60) || 'Đề tự nhập') : activePrompt.title,
                essay,
                wordCount,
                report: res
            });
            setHistory(saved.writingHistory || []);
            showToast('Giám khảo AI đã chấm & lưu lịch sử bài viết! 🎉', 'success');
            if (awardXP) awardXP(25, 'Luyện Writing TOEIC/IELTS');
        } catch (err) {
            console.error('Writing grade error:', err);
            setErrorMsg(err?.message || 'Có lỗi xảy ra khi chấm bài. Vui lòng thử lại.');
        } finally {
            setIsGrading(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Prompt Selection Strip */}
            <div className="bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <PenTool className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                            Chọn đề IELTS / TOEIC Writing
                        </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700" title="Ngôn ngữ nhận xét từ Giám khảo AI (VI / JP / EN)">
                            {getExplanationOptions(true).map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setExplanationLanguage(opt.id)}
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer transition-all ${
                                        explanationLanguage === opt.id
                                            ? opt.badgeCls
                                            : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                >
                                    {opt.code}
                                </button>
                            ))}
                        </div>
                        <AiCreditPill featureId="english_writing_grade" remaining={aiCreditsRemaining} compact />
                        <button
                            type="button"
                            onClick={() => { setUseCustomPrompt(v => !v); setGradeResult(null); }}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black border cursor-pointer transition-all ${
                                useCustomPrompt
                                    ? 'bg-sky-500 text-white border-sky-600'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                        >
                            {useCustomPrompt ? '✓ Đang dùng đề tự nhập' : '+ Tự nhập đề'}
                        </button>
                    </div>
                </div>

                {!useCustomPrompt ? (
                    <div className="space-y-2.5">
                        {/* Clean Filter + Compact Prompt Dropdown */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none shrink-0">
                                {PROMPT_TYPE_FILTERS.map(f => (
                                    <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => {
                                            setTypeFilter(f.id);
                                            setGradeResult(null);
                                            const firstMatch = f.id === 'all'
                                                ? ENGLISH_WRITING_PROMPTS[0]
                                                : ENGLISH_WRITING_PROMPTS.find(p => p.examType === f.id);
                                            if (firstMatch) setSelectedPromptId(firstMatch.id);
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer border ${
                                            typeFilter === f.id
                                                ? 'bg-emerald-500 text-white border-emerald-600'
                                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <select
                                value={activePrompt.id}
                                onChange={(e) => { setSelectedPromptId(e.target.value); setGradeResult(null); }}
                                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500 cursor-pointer"
                            >
                                {filteredPrompts.map((p, idx) => (
                                    <option key={p.id} value={p.id}>
                                        #{idx + 1} [{p.badge.split('•')[0].trim()}] {p.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                            <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                                {activePrompt.badge} • Mục tiêu ≥ {activePrompt.targetWords} từ • {activePrompt.timeMinutes} phút
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                                {activePrompt.prompt}
                            </p>
                            {activePrompt.examType === 'ielts_task1' && (
                                <div className="pt-1.5">
                                    <IeltsTask1Visual promptId={activePrompt.id} />
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {[
                                { id: 'ielts_task2', label: 'IELTS Task 2' },
                                { id: 'ielts_task1', label: 'IELTS Task 1' },
                                { id: 'toeic_email', label: 'TOEIC Email' },
                                { id: 'toeic_essay', label: 'TOEIC Essay' }
                            ].map(t => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setCustomExamType(t.id)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer border ${
                                        customExamType === t.id
                                            ? 'bg-emerald-500 text-white border-emerald-600'
                                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                        <textarea
                            rows={3}
                            value={customPromptText}
                            onChange={(e) => setCustomPromptText(e.target.value)}
                            placeholder="Dán đề bài IELTS Writing hoặc TOEIC Email của bạn vào đây..."
                            className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 focus:border-sky-500 outline-none text-xs sm:text-sm text-slate-800 dark:text-slate-100"
                        />
                    </div>
                )}
            </div>

            {/* Essay Editor Box */}
            <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-xl text-xs font-black ${
                            wordCount >= targetWords
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}>
                            {wordCount} / {targetWords}+ từ
                        </span>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-black text-slate-700 dark:text-slate-200">
                            <Clock className="w-3.5 h-3.5 text-sky-500" />
                            <span>{formattedTime}</span>
                            <button
                                type="button"
                                onClick={() => setTimerRunning(r => !r)}
                                className="p-0.5 hover:text-sky-500 cursor-pointer"
                                title={timerRunning ? 'Tạm dừng' : 'Bắt đầu bấm giờ'}
                            >
                                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            </button>
                            <button
                                type="button"
                                onClick={() => { setTimerRunning(false); setSecondsLeft((useCustomPrompt ? 30 : activePrompt.timeMinutes) * 60); }}
                                className="p-0.5 hover:text-amber-500 cursor-pointer"
                                title="Đặt lại đồng hồ"
                            >
                                <RotateCcw className="w-3 h-3" />
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={isGrading || wordCount < 15}
                        onClick={handleGradeSubmit}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white text-xs sm:text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
                    >
                        {isGrading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        <span>{isGrading ? 'Giám khảo AI đang chấm...' : 'Chấm bài AI'}</span>
                        {!isGrading && <AiCostTag featureId="english_writing_grade" darkBg />}
                    </button>
                </div>

                <textarea
                    rows={10}
                    value={essay}
                    onChange={(e) => {
                        setEssay(e.target.value);
                        if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Viết bài luận hoặc email tiếng Anh của bạn tại đây..."
                    className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm leading-relaxed text-slate-800 dark:text-slate-100 resize-y"
                />

                {errorMsg && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </div>

            {/* AI Examiner Scorecard Result */}
            {gradeResult && (
                <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl border-2 border-emerald-300 dark:border-emerald-800 p-4 sm:p-6 space-y-5 shadow-md">
                    {/* Overall Band Score Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex flex-col items-center justify-center shadow-sm shrink-0">
                                <Award className="w-4 h-4 opacity-90" />
                                <span className="text-lg font-black leading-none mt-0.5">{gradeResult.overallScore}</span>
                            </div>
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                    {gradeResult.scaleLabel}
                                </span>
                                <h3 className="text-base font-black text-slate-900 dark:text-white">Đánh giá chi tiết từ Giám khảo AI</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{gradeResult.summary}</p>
                            </div>
                        </div>
                    </div>

                    {/* 4 Criteria Breakdown */}
                    {gradeResult.criteria.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {gradeResult.criteria.map((c, idx) => (
                                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-black text-slate-800 dark:text-white">{c.name}</span>
                                        <span className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-black">
                                            {c.score}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.comment}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Inline Corrections */}
                    {gradeResult.corrections.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4" /> Sửa lỗi trực tiếp trên bài viết
                            </h4>
                            <div className="space-y-2">
                                {gradeResult.corrections.map((fix, i) => (
                                    <div key={i} className="p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50 text-xs space-y-1">
                                        <div className="flex flex-wrap items-center gap-1.5 font-bold">
                                            <span className="line-through text-rose-600 dark:text-rose-400">{fix.original}</span>
                                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            <span className="text-emerald-700 dark:text-emerald-300">{fix.corrected}</span>
                                        </div>
                                        <p className="text-slate-600 dark:text-slate-400">{fix.reason}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Vocabulary Upgrades */}
                    {gradeResult.vocabUpgrades.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4" /> Gợi ý nâng cấp từ vựng Band 8.0+
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {gradeResult.vocabUpgrades.map((up, i) => (
                                    <div key={i} className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 text-xs">
                                        <div className="font-bold flex items-center gap-1.5 flex-wrap">
                                            <span className="text-slate-500">{up.basic}</span>
                                            <ArrowRight className="w-3 h-3 text-amber-500" />
                                            <span className="text-emerald-700 dark:text-emerald-300">{up.upgraded}</span>
                                        </div>
                                        {up.note && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{up.note}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Strengths & Priority Improvements */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {gradeResult.strengths.length > 0 && (
                            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 space-y-1.5">
                                <span className="font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Điểm mạnh
                                </span>
                                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                                    {gradeResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                </ul>
                            </div>
                        )}
                        {gradeResult.improvements.length > 0 && (
                            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/70 dark:border-sky-900/50 space-y-1.5">
                                <span className="font-black text-sky-700 dark:text-sky-300 flex items-center gap-1">
                                    <Sparkles className="w-3.5 h-3.5" /> Cần ưu tiên cải thiện
                                </span>
                                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                                    {gradeResult.improvements.map((imp, i) => <li key={i}>{imp}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Model Band 8.0+ Rewrite */}
                    {gradeResult.modelRewrite && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-emerald-500" /> Bản viết lại chuẩn điểm cao (giữ nguyên ý của bạn)
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                                {gradeResult.modelRewrite}
                            </p>
                        </div>
                    )}
                </div>
            )}
            {/* Saved AI Writing History Strip */}
            {history.length > 0 && (
                <div className="bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                    <button
                        type="button"
                        onClick={() => setShowHistory(v => !v)}
                        className="w-full flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            <History className="w-4 h-4 text-emerald-500" />
                            Lịch sử bài Writing AI đã chấm ({history.length} bài)
                        </span>
                        <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                            {showHistory ? 'Thu gọn' : 'Xem lại miễn phí'}
                        </span>
                    </button>
                    {showHistory && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {history.map(item => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        if (item.essay) setEssay(item.essay);
                                        if (item.report) setGradeResult(item.report);
                                        if (item.promptId && item.promptId !== 'custom') setSelectedPromptId(item.promptId);
                                        showToast(`Đã mở lại bài "${item.title}"`, 'info');
                                    }}
                                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-2 text-[10px] font-black">
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                            {item.overallBand ? `Band/Điểm ${item.overallBand}` : 'Đã chấm'} {item.cefr ? `• ${item.cefr}` : ''}
                                        </span>
                                        <span className="text-slate-400">{item.date}</span>
                                    </div>
                                    <p className="text-xs font-bold text-slate-800 dark:text-white line-clamp-1">{item.title}</p>
                                    <p className="text-[10px] text-slate-500">{item.wordCount} từ • Nhấn để xem nhận xét AI</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default EnglishWritingExaminer;
