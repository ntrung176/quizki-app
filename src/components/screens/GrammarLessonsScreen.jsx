import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit2, Save, ChevronRight, ChevronLeft, FileJson, Clipboard, Check, AlertCircle, Crown } from 'lucide-react';
import { subscribeTextbooks, subscribeLessons, addLesson, updateLesson, deleteLesson, importLessonsFromJson } from '../../utils/grammarService';
import { PremiumLockedModal, TopTabBar } from '../ui';
import { GRAMMAR_TABS } from '../../config/tabs';

const SAMPLE_LESSONS_JSON = `[
  {
    "sectionLabel": "第1部 1課",
    "title": "〜とき・〜直後に",
    "meaning": "Thời điểm / Ngay sau khi"
  },
  {
    "sectionLabel": "第1部 2課",
    "title": "Ôn tập tổng hợp",
    "meaning": "Bài luyện tập trắc nghiệm",
    "isReview": true
  }
]`;

const GrammarLessonsScreen = ({ isAdmin, profile = null }) => {
    const { textbookId } = useParams();
    const navigate = useNavigate();
    const [textbook, setTextbook] = useState(null);
    const [lessons, setLessons] = useState([]);
    
    // Premium locked states
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [lockedPkgName, setLockedPkgName] = useState('Ngữ pháp chuyên sâu Zen');
    const [showAdd, setShowAdd] = useState(false);
    const [showJsonImport, setShowJsonImport] = useState(false);
    const [jsonText, setJsonText] = useState('');
    const [importError, setImportError] = useState('');
    const [importSuccess, setImportSuccess] = useState('');
    const [copied, setCopied] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({ sectionLabel: '', title: '', meaning: '', isReview: false });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const unsub1 = subscribeTextbooks(tbs => { setTextbook(tbs.find(t => t.id === textbookId) || null); }, isAdmin);
        const unsub2 = subscribeLessons(textbookId, setLessons, isAdmin);
        return () => { unsub1 && unsub1(); unsub2 && unsub2(); };
    }, [textbookId, isAdmin]);

    const handleSave = async () => {
        setSaving(true);
        const lessonData = {
            ...form,
            isReview: !!form.isReview
        };
        if (editId) await updateLesson(textbookId, editId, lessonData);
        else await addLesson(textbookId, lessonData, 'admin');
        setShowAdd(false); setEditId(null); setForm({ sectionLabel: '', title: '', meaning: '', isReview: false });
        setSaving(false);
    };

    const handleJsonImportSubmit = async () => {
        setSaving(true);
        setImportError('');
        setImportSuccess('');
        try {
            const parsed = JSON.parse(jsonText);
            if (!Array.isArray(parsed)) {
                throw new Error("Dữ liệu JSON phải là một Danh sách các Bài học (Array).");
            }
            const res = await importLessonsFromJson(textbookId, parsed, 'admin');
            if (res.success) {
                setImportSuccess(`Nhập bài học thành công! Đã thêm ${res.count} bài học.`);
                setJsonText('');
                setTimeout(() => setShowJsonImport(false), 2000);
            } else {
                setImportError(res.error || "Có lỗi xảy ra khi lưu vào Firestore.");
            }
        } catch (e) {
            setImportError(`JSON không hợp lệ: ${e.message}`);
        }
        setSaving(false);
    };

    const handleCopySample = () => {
        navigator.clipboard.writeText(SAMPLE_LESSONS_JSON);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleEdit = (l) => { setForm({ sectionLabel: l.sectionLabel || '', title: l.title || '', meaning: l.meaning || '', isReview: !!l.isReview }); setEditId(l.id); setShowAdd(true); setShowJsonImport(false); };
    const handleDelete = async (id) => {
        if (await window.showConfirm('Xoá bài học này?', { type: 'danger' })) {
            await deleteLesson(textbookId, id);
        }
    };
    const handleToggleLessonPremium = async (lesson) => {
        try {
            await updateLesson(textbookId, lesson.id, {
                isPremium: !lesson.isPremium
            });
        } catch (error) {
            console.error("Error updating lesson premium status: ", error);
        }
    };

    if (!textbook) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="p-8 text-center text-slate-500">Đang tải...</div>
            </div>
        );
    }

    return (
        <div className="w-full pb-8">
            <TopTabBar tabs={GRAMMAR_TABS} />
            <div className="max-w-4xl mx-auto space-y-6 animate-fade-in px-4 md:px-0 mt-4">
                {/* Header Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-xs">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <button
                            onClick={() => navigate('/grammar/study')}
                            className="flex items-center justify-center w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 active:translate-y-0.5 active:border-b-2 transition-all shadow-xs shrink-0 mt-0.5 cursor-pointer"
                            title="Quay lại danh sách giáo trình"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap gap-1.5 mb-1.5">
                                {(textbook.levels || []).map(lvl => (
                                    <span key={lvl} className="px-2.5 py-0.5 text-[10px] font-black rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                                        {lvl}
                                    </span>
                                ))}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                                {textbook.title || textbook.titleVi}
                            </h1>
                            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                                {lessons.length} bài học
                            </p>
                        </div>
                    </div>

                    {isAdmin && (
                        <div className="flex flex-wrap gap-2 shrink-0 sm:self-center">
                            <button onClick={() => { setShowAdd(true); setShowJsonImport(false); setEditId(null); setForm({ sectionLabel: '', title: '', meaning: '', isReview: false }); }}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer">
                                <Plus className="w-3.5 h-3.5" /> Thêm bài học
                            </button>
                            <button onClick={() => { setShowJsonImport(true); setShowAdd(false); setImportError(''); setImportSuccess(''); }}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer">
                                <FileJson className="w-3.5 h-3.5 text-emerald-500" /> Nhập bằng JSON
                            </button>
                        </div>
                    )}
                </div>

            {showAdd && isAdmin && (
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3">
                    <h3 className="font-bold text-slate-800 dark:text-white">{editId ? 'Sửa bài học' : 'Thêm bài học'}</h3>
                    <input placeholder="Nhãn phần (VD: 第1部 1課)" value={form.sectionLabel} onChange={e => setForm(f => ({ ...f, sectionLabel: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none" />
                    <input placeholder="Tiêu đề (VD: 〜とき・〜直後に)" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none" />
                    <input placeholder="Ý nghĩa (VD: Thời điểm • Ngay sau khi)" value={form.meaning} onChange={e => setForm(f => ({ ...f, meaning: e.target.value }))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none" />
                    <label className="flex items-center gap-2 cursor-pointer py-1.5">
                        <input type="checkbox" checked={form.isReview || false} onChange={e => setForm(f => ({ ...f, isReview: e.target.checked }))}
                            className="w-4 h-4 text-emerald-600 border-slate-350 rounded focus:ring-emerald-500" />
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Bài ôn tập / Trắc nghiệm (Chỉ làm Quiz, không chứa ngữ pháp)</span>
                    </label>
                    <div className="flex gap-2">
                        <button onClick={handleSave} disabled={saving || !form.title} className="px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-lg disabled:opacity-50 flex items-center gap-1.5"><Save className="w-4 h-4" /> Lưu</button>
                        <button onClick={() => setShowAdd(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm rounded-lg">Huỷ</button>
                    </div>
                </div>
            )}

            {/* Admin: JSON Import Panel */}
            {showJsonImport && isAdmin && (
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <FileJson className="w-5 h-5 text-emerald-500" /> Nhập bài học hàng loạt từ JSON
                        </h3>
                        <button onClick={() => handleCopySample()} className="flex items-center gap-1 px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-600 dark:text-slate-300 hover:text-emerald-600 text-xs font-bold rounded-lg transition-all border border-transparent hover:border-emerald-200">
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                            {copied ? 'Đã sao chép mẫu!' : 'Copy JSON mẫu'}
                        </button>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                        Nhập danh sách bài học cho giáo trình này. Định dạng mẫu gồm các trường: <code>sectionLabel</code> (Ví dụ: 第1部 1課), <code>title</code>, và <code>meaning</code>.
                    </p>

                    <textarea placeholder="Paste chuỗi JSON bài học vào đây..." value={jsonText} onChange={e => setJsonText(e.target.value)} rows={8}
                        className="w-full font-mono text-xs px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white outline-none resize-y" />

                    {importError && (
                        <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/40 rounded-xl text-xs text-red-600 font-medium">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{importError}</span>
                        </div>
                    )}

                    {importSuccess && (
                        <div className="flex items-start gap-2 p-3 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-xs text-emerald-600 font-medium">
                            <Check className="w-4 h-4 shrink-0 text-emerald-500" />
                            <span>{importSuccess}</span>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <button onClick={handleJsonImportSubmit} disabled={saving || !jsonText.trim()} className="px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-lg hover:bg-emerald-700 disabled:opacity-50">
                            {saving ? 'Đang nhập...' : 'Nhập bài học'}
                        </button>
                        <button onClick={() => setShowJsonImport(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600">
                            Huỷ
                        </button>
                    </div>
                </div>
            )}

            {lessons.length === 0 && <p className="text-center text-slate-400 py-12">Chưa có bài học nào. {isAdmin ? 'Nhấn "Thêm bài học" hoặc "Nhập bằng JSON" để bắt đầu.' : ''}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {lessons.map(lesson => {
                    const isTextbookN5 = (Array.isArray(textbook.levels) && textbook.levels.length > 0 && textbook.levels.every(lvl => lvl === 'N5')) || textbook.levels === 'N5';
                    const hasGrammarAccess = isAdmin || profile?.isPremiumUnlocked || profile?.isPremium || (profile?.unlockedSpecializedPackages || []).includes('grammar_zen') || (profile?.unlockedSpecializedPackages || []).includes('premium');
                    const isLocked = (!isTextbookN5 || lesson.isPremium) && !hasGrammarAccess;
                    const handleLessonClick = () => {
                        if (isLocked) {
                            setLockedPkgName('Ngữ pháp chuyên sâu Zen');
                            setShowPremiumModal(true);
                        } else {
                            navigate(`/grammar/textbook/${textbookId}/lesson/${lesson.id}`);
                        }
                    };
                    return (
                        <div key={lesson.id} className="group relative text-left p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 transition-all duration-200">
                            <button onClick={handleLessonClick} className="w-full text-left">
                                <div className="flex items-center gap-2">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{lesson.sectionLabel}</p>
                                    {lesson.isPremium && (
                                        <span className="flex items-center gap-1 px-2 py-0.5 text-[8px] font-black tracking-widest text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 rounded-full uppercase">
                                            <Crown className="w-2.5 h-2.5 fill-current" /> Premium
                                        </span>
                                    )}
                                    {lesson.isReview && (
                                        <span className="flex items-center gap-1 px-2 py-0.5 text-[8px] font-black tracking-widest text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-full uppercase">
                                            📝 Ôn tập
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-lg font-extrabold text-slate-800 dark:text-white mt-1 pr-16 flex items-center gap-1.5">
                                    {lesson.title}
                                    {isLocked && <span className="text-sm">🔒</span>}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{lesson.meaning}</p>
                            </button>
                            <div className="absolute top-3 right-3 flex items-center gap-1">
                                {isAdmin && (
                                    <>
                                        <button 
                                            onClick={() => handleToggleLessonPremium(lesson)} 
                                            className="p-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/30 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1"
                                            title={lesson.isPremium ? "Đặt làm bài học miễn phí" : "Đặt làm bài học Premium"}
                                        >
                                            {lesson.isPremium ? (
                                                <span className="flex items-center gap-0.5 text-xs text-amber-500 font-bold">
                                                    <Crown className="w-3.5 h-3.5 fill-current" /> Premium
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400 font-bold">🔓 Free</span>
                                            )}
                                        </button>
                                        <button onClick={() => handleEdit(lesson)} className="p-1.5 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/30 opacity-0 group-hover:opacity-100 transition-all"><Edit2 className="w-3.5 h-3.5 text-emerald-600" /></button>
                                        <button onClick={() => handleDelete(lesson.id)} className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                                    </>
                                )}
                                <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                            </div>
                        </div>
                    );
                })}
            </div>
            {/* Premium Locked Modal */}
            <PremiumLockedModal 
                isOpen={showPremiumModal} 
                onClose={() => setShowPremiumModal(false)} 
                pkgName={lockedPkgName} 
            />
            </div>
        </div>
    );
};

export default GrammarLessonsScreen;
