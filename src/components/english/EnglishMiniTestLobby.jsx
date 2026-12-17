import React from 'react';
import { Clock, Award, History, AlertTriangle } from 'lucide-react';

const EnglishMiniTestLobby = ({
    tests,
    examFilter,
    setExamFilter,
    history,
    onStartTest
}) => {
    const visibleTests = tests.filter(t => examFilter === 'all' || t.examType === examFilter);

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Compact Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-2xl border-2 border-slate-200 dark:border-slate-800">
                    {[
                        { id: 'all', label: `Tất cả (${tests.length})` },
                        { id: 'toeic', label: `TOEIC (${tests.filter(t => t.examType === 'toeic').length})` },
                        { id: 'ielts', label: `IELTS (${tests.filter(t => t.examType === 'ielts').length})` }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setExamFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                examFilter === tab.id
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Hỗ trợ 2 giọng Nam–Nữ, Ảnh Part 1 &amp; Điền từ IELTS Listening
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleTests.map(test => {
                    const hasDialogue = test.questions.some(q => Array.isArray(q.dialogueTurns) && q.dialogueTurns.length > 0);
                    const hasFillBlank = test.questions.some(q => q.questionType === 'fill_blank');
                    return (
                        <div
                            key={test.id}
                            className={`bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 p-5 flex flex-col justify-between gap-4 shadow-xs ${
                                test.isFullLength
                                    ? 'border-amber-300 dark:border-amber-700'
                                    : 'border-slate-200 dark:border-slate-800'
                            }`}
                        >
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black border ${
                                            test.examType === 'toeic'
                                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                        }`}>
                                            {test.badge}
                                        </span>
                                        {hasDialogue && (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                                🎙️ 2 Giọng Nam–Nữ
                                            </span>
                                        )}
                                        {hasFillBlank && (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                                                ✍️ Điền từ Form/Note
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1 shrink-0">
                                        <Clock className="w-3.5 h-3.5" /> {test.durationMinutes} phút • {test.questions.length} câu
                                    </span>
                                </div>
                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                    {test.title}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                    {test.subtitle}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => onStartTest(test)}
                                className={`w-full py-3 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
                                    test.examType === 'toeic'
                                        ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700'
                                        : 'bg-sky-500 hover:bg-sky-400 border-sky-700'
                                }`}
                            >
                                <Award className="w-4 h-4" /> Bắt đầu thi thử ngay
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Saved Diagnostic History (Cloud-Synced) */}
            {history.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <History className="w-4 h-4 text-emerald-500" /> Lịch sử thi thử gần đây ({history.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {history.slice(0, 8).map(item => (
                            <div key={item.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-0.5">
                                <div className="flex items-center justify-between text-[10px] font-black uppercase">
                                    <span className={item.examType === 'toeic' ? 'text-emerald-600' : 'text-sky-600'}>
                                        {item.examType}
                                    </span>
                                    <span className="text-slate-400">{item.date}</span>
                                </div>
                                <p className="text-sm font-black text-slate-900 dark:text-white">{item.scoreLabel}</p>
                                <p className="text-[11px] font-bold text-slate-500">Đúng {item.correct}/{item.total} câu</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>Mẹo: Bật loa hoặc đeo tai nghe trước khi bắt đầu để làm phần Listening 4 giọng Anh – Mỹ – Úc – Canada &amp; hội thoại 2 giọng chuẩn nhất.</span>
            </div>
        </div>
    );
};

export default EnglishMiniTestLobby;
