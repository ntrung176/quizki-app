import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, Check, Loader2, Edit3, BookOpen } from 'lucide-react';
import { showToast } from '../../utils/toast';

const LEVEL_OPTIONS = ['N5', 'N4', 'N3', 'N2', 'N1', 'Custom'];

const normalizeExamplesForForm = (examples = []) => {
    if (!Array.isArray(examples) || examples.length === 0) {
        return [{ ja: '', vi: '' }];
    }
    return examples.map((ex) => {
        if (typeof ex === 'string') return { ja: ex, vi: '' };
        return {
            ja: ex?.ja || ex?.japanese || ex?.sentence || ex?.jp || '',
            vi: ex?.vi || ex?.meaning || ex?.vietnamese || ex?.translation || ''
        };
    });
};

const normalizeConnectionForForm = (item) => {
    if (!item) return '';
    if (typeof item.connection === 'string' && item.connection.trim()) return item.connection;
    if (Array.isArray(item.connection) && item.connection.length > 0) return item.connection.join(' / ');
    if (typeof item.structureRaw === 'string' && item.structureRaw.trim()) return item.structureRaw;
    if (typeof item.structure === 'string' && item.structure.trim()) return item.structure;
    return '';
};

const SavedGrammarEditModalInner = ({ item, onClose, onSave }) => {
    const [pattern, setPattern] = useState(item.pattern || '');
    const [meaning, setMeaning] = useState(item.meaning || item.meaningShort || '');
    const [level, setLevel] = useState(item.level || item.jlpt || 'Custom');
    const [connection, setConnection] = useState(() => normalizeConnectionForForm(item));
    const [usageScope, setUsageScope] = useState(item.usageScope || item.meaningFull || item.explanation || '');
    const [notes, setNotes] = useState(item.notes || (Array.isArray(item.tips) ? item.tips.join('\n') : ''));
    const [examples, setExamples] = useState(() => normalizeExamplesForForm(item.examples));
    const [saving, setSaving] = useState(false);

    const handleUpdateExample = (idx, field, val) => {
        setExamples((prev) => prev.map((ex, i) => (i === idx ? { ...ex, [field]: val } : ex)));
    };

    const handleAddExample = () => {
        setExamples((prev) => [...prev, { ja: '', vi: '' }]);
    };

    const handleRemoveExample = (idx) => {
        setExamples((prev) => (prev.length <= 1 ? [{ ja: '', vi: '' }] : prev.filter((_, i) => i !== idx)));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!pattern.trim() || !meaning.trim()) {
            showToast('Vui lòng nhập đầy đủ Mẫu ngữ pháp và Ý nghĩa.', 'warning');
            return;
        }
        setSaving(true);
        try {
            await onSave({
                pattern: pattern.trim(),
                meaning: meaning.trim(),
                level: level || 'Custom',
                connection: connection.trim(),
                usageScope: usageScope.trim(),
                notes: notes.trim(),
                examples: examples.filter((ex) => ex.ja.trim() || ex.vi.trim())
            });
            onClose();
        } catch (err) {
            showToast(err?.message || 'Lỗi khi lưu chỉnh sửa ngữ pháp.', 'error');
        } finally {
            setSaving(false);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in font-sans"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            >
                {/* Header */}
                <div className="px-5 py-4 border-b-2 border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/50">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-sky-500 border-b-4 border-sky-700 text-white flex items-center justify-center shrink-0">
                            <Edit3 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                                Chỉnh sửa mẫu ngữ pháp đã lưu
                            </h3>
                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
                                <BookOpen className="w-3 h-3 text-emerald-500 shrink-0" />
                                <span>
                                    {item.isNotebookPoint
                                        ? `Từ sổ tay: ${item.textbookTitle || 'Sổ tay ngữ pháp'} · Tự đồng bộ sổ tay & SRS`
                                        : 'Lưu bản chỉnh sửa riêng vào bộ ôn tập SRS của bạn'}
                                </span>
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer transition"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-3 space-y-1">
                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Mẫu ngữ pháp *
                            </label>
                            <input
                                type="text"
                                value={pattern}
                                onChange={(e) => setPattern(e.target.value)}
                                placeholder="VD: 〜ばかりに"
                                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-sm font-bold font-japanese text-slate-900 dark:text-white"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Cấp độ
                            </label>
                            <select
                                value={LEVEL_OPTIONS.includes(level) ? level : 'Custom'}
                                onChange={(e) => setLevel(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-sm font-black text-slate-800 dark:text-white"
                            >
                                {LEVEL_OPTIONS.map((lvl) => (
                                    <option key={lvl} value={lvl}>{lvl === 'Custom' ? 'Tự tạo' : lvl}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Ý nghĩa tiếng Việt *
                        </label>
                        <input
                            type="text"
                            value={meaning}
                            onChange={(e) => setMeaning(e.target.value)}
                            placeholder="VD: Chỉ vì... (dẫn đến kết quả không mong muốn)"
                            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-sm font-semibold text-slate-900 dark:text-white"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Cách kết nối / Cấu trúc
                        </label>
                        <input
                            type="text"
                            value={connection}
                            onChange={(e) => setConnection(e.target.value)}
                            placeholder="VD: V-た / Nである / A-い / A-な + ばかりに"
                            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-xs sm:text-sm font-japanese text-slate-900 dark:text-white"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Sắc thái / Phạm vi dùng
                            </label>
                            <textarea
                                rows={2}
                                value={usageScope}
                                onChange={(e) => setUsageScope(e.target.value)}
                                placeholder="Mô tả ngữ cảnh sử dụng..."
                                className="w-full px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-xs font-medium text-slate-900 dark:text-white resize-none"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Ghi chú / Mẹo nhớ
                            </label>
                            <textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Ghi chú riêng của bạn..."
                                className="w-full px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 focus:border-sky-500 outline-none text-xs font-medium text-slate-900 dark:text-white resize-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Câu ví dụ ({examples.length})
                            </label>
                            <button
                                type="button"
                                onClick={handleAddExample}
                                className="px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 text-[11px] font-black flex items-center gap-1 cursor-pointer hover:bg-sky-100 dark:hover:bg-sky-900/60 transition"
                            >
                                <Plus className="w-3.5 h-3.5" /> Thêm ví dụ
                            </button>
                        </div>

                        <div className="space-y-2">
                            {examples.map((ex, idx) => (
                                <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-start gap-2">
                                    <div className="flex-1 space-y-1.5">
                                        <input
                                            type="text"
                                            value={ex.ja}
                                            onChange={(e) => handleUpdateExample(idx, 'ja', e.target.value)}
                                            placeholder="Câu ví dụ tiếng Nhật..."
                                            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-sky-500 outline-none text-xs font-japanese text-slate-900 dark:text-white"
                                        />
                                        <input
                                            type="text"
                                            value={ex.vi}
                                            onChange={(e) => handleUpdateExample(idx, 'vi', e.target.value)}
                                            placeholder="Nghĩa tiếng Việt..."
                                            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-sky-500 outline-none text-xs text-slate-700 dark:text-slate-200"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveExample(idx)}
                                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition"
                                        title="Xoá ví dụ"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3.5 border-t-2 border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-b-4 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black uppercase tracking-wider active:translate-y-0.5 active:border-b-2 transition cursor-pointer"
                    >
                        Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 active:translate-y-0.5 active:border-b-2 disabled:opacity-50 transition cursor-pointer"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[2.5]" />}
                        <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
};

const SavedGrammarEditModal = ({ item, onClose, onSave }) => {
    if (!item || typeof document === 'undefined') return null;
    return <SavedGrammarEditModalInner key={item.id} item={item} onClose={onClose} onSave={onSave} />;
};

export default SavedGrammarEditModal;
