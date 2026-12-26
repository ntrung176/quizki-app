import React, { useState, useMemo } from 'react';
import {
    ChevronLeft, Volume2, Plus, Check, Search, Sparkles, BookMarked, CheckCircle2
} from 'lucide-react';
import { speakEnglishWithAccent } from '../../utils/audio';
import { showToast } from '../../utils/toast';
import EnglishGrammarUnitDetail from './EnglishGrammarUnitDetail';
import EnglishLookupText from './EnglishLookupText';

const APPENDIX_TABS = [
    { id: 'irregular', label: '129 ĐT Bất quy tắc' },
    { id: 'tenses', label: 'Bảng 12 Thì' },
    { id: 'phrasal', label: '60 Phrasal Verbs' },
    { id: 'preps', label: 'Giới từ cố định' },
    { id: 'spelling', label: 'Chính tả' },
    { id: 'modals', label: 'Rút gọn & Modals' },
    { id: 'ukus', label: 'Anh (UK) vs Mỹ (US)' }
];

const EnglishGrammarAppendixView = ({
    appendixData,
    allCards = [],
    onSaveNewCard,
    completedTopics,
    onMarkCompleted,
    awardXP,
    onBack
}) => {
    const [mode, setMode] = useState('drills'); // 'drills' | 'reference'
    const [activeRefTab, setActiveRefTab] = useState('irregular');
    const [selectedDrillId, setSelectedDrillId] = useState(null);
    const [searchQ, setSearchQ] = useState('');
    const [patternFilter, setPatternFilter] = useState('ALL');

    const existingFrontSet = useMemo(() => (
        new Set((allCards || []).map(c => String(c.front || '').trim().toLowerCase()).filter(Boolean))
    ), [allCards]);

    if (!appendixData) return null;

    const drills = appendixData.supplementaryDrills || [];
    const apps = appendixData.appendices || {};
    const activeDrill = drills.find(d => d.id === selectedDrillId) || null;

    const handleSaveVocabItem = async (payload) => {
        if (!onSaveNewCard) {
            showToast('Vui lòng đăng nhập để lưu vào Sổ tay Từ vựng SRS!', 'warning');
            return;
        }
        const key = String(payload.front || '').trim().toLowerCase();
        if (existingFrontSet.has(key)) {
            showToast(`"${payload.front}" đã có sẵn trong Sổ tay SRS của bạn.`, 'info');
            return;
        }
        await onSaveNewCard({ ...payload, targetLanguage: 'en', action: 'continue' });
        showToast(`Đã lưu "${payload.front}" vào Sổ tay Từ vựng SRS!`, 'success');
        awardXP?.(3);
    };

    if (activeDrill) {
        return (
            <EnglishGrammarUnitDetail
                unit={{
                    ...activeDrill,
                    badge: `Supplementary • ${activeDrill.covers}`,
                    summary: `Bài tập tổng hợp trộn chéo nhiều Unit (${activeDrill.covers}) gồm 5 câu Trắc nghiệm + 3 câu Điền từ tự luận.`,
                    formulas: [],
                    traps: [],
                    examples: []
                }}
                backLabel="12 Bộ Bài tập Tổng hợp"
                isCompleted={completedTopics?.has(activeDrill.id)}
                allCards={allCards}
                onSaveNewCard={onSaveNewCard}
                onBack={() => setSelectedDrillId(null)}
                onMarkCompleted={onMarkCompleted}
                awardXP={awardXP}
            />
        );
    }

    const qLower = searchQ.trim().toLowerCase();
    const filteredIrregular = (apps.irregularVerbs || []).filter(v => {
        if (patternFilter !== 'ALL' && v.pattern !== patternFilter) return false;
        if (!qLower) return true;
        return v.v1.includes(qLower) || v.v2.includes(qLower) || v.v3.includes(qLower) || v.vi.toLowerCase().includes(qLower);
    });

    const filteredPhrasals = (apps.phrasalVerbs || []).filter(p =>
        !qLower || p.phrase.toLowerCase().includes(qLower) || p.vi.toLowerCase().includes(qLower)
    );

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header + 2-Mode Switch */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-200 dark:border-amber-900/70 p-4 sm:p-5 space-y-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" /> Tủ sách Ngữ pháp
                    </button>

                    <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={() => setMode('drills')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
                                mode === 'drills' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            <Sparkles className="w-3.5 h-3.5" /> 12 Bộ Tổng hợp ({appendixData.totalSupplementaryExercises} câu)
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('reference')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
                                mode === 'reference' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            <BookMarked className="w-3.5 h-3.5" /> 7 Phụ lục Tra cứu
                        </button>
                    </div>
                </div>

                <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {appendixData.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {appendixData.subtitle}
                    </p>
                </div>
            </div>

            {/* MODE 1: 12 SUPPLEMENTARY MIXED DRILLS */}
            {mode === 'drills' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {drills.map((d, idx) => {
                        const isDone = completedTopics?.has(d.id);
                        return (
                            <button
                                key={d.id}
                                type="button"
                                onClick={() => setSelectedDrillId(d.id)}
                                className="text-left bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-amber-400 p-4 space-y-2 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-black">
                                        Đề #{idx + 1} • {d.level}
                                    </span>
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                        <span>{(d.quiz?.length || 0) + (d.fill?.length || 0)} câu (MCQ + Điền từ)</span>
                                    </div>
                                </div>
                                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                                    {d.title}
                                </h3>
                                <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                                    Phủ kiến thức: {d.covers}
                                </p>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* MODE 2: 7 REFERENCE APPENDICES */}
            {mode === 'reference' && (
                <div className="space-y-3.5">
                    <div className="flex flex-wrap gap-1.5">
                        {APPENDIX_TABS.map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => { setActiveRefTab(tab.id); setSearchQ(''); }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                                    activeRefTab === tab.id
                                        ? 'bg-emerald-500 text-white border-b-2 border-emerald-700'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Appendix 1: Irregular Verbs */}
                    {activeRefTab === 'irregular' && (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-1">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={searchQ}
                                        onChange={(e) => setSearchQ(e.target.value)}
                                        placeholder="Tìm động từ bất quy tắc (vd: write, went, biết...)"
                                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-white"
                                    />
                                </div>
                                <div className="inline-flex gap-1">
                                    {['ALL', 'AAA', 'ABA', 'ABB', 'ABC'].map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setPatternFilter(p)}
                                            className={`px-2.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                                                patternFilter === p ? 'bg-sky-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                            }`}
                                        >
                                            {p === 'ALL' ? 'Tất cả' : p}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                                    <thead>
                                        <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-400">
                                            <th className="py-2 pr-2">V1 (Nguyên mẫu)</th>
                                            <th className="py-2 pr-2">V2 (Quá khứ)</th>
                                            <th className="py-2 pr-2">V3 (Phân từ)</th>
                                            <th className="py-2 pr-2">Nghĩa</th>
                                            <th className="py-2 text-right">SRS</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {filteredIrregular.map(v => {
                                            const saved = existingFrontSet.has(v.v1.toLowerCase());
                                            return (
                                                <tr key={v.v1} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                                    <td className="py-2 pr-2 font-black text-slate-900 dark:text-white whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => speakEnglishWithAccent(`${v.v1}, ${v.v2}, ${v.v3}`)}
                                                            className="inline-flex items-center gap-1.5 hover:text-sky-600 cursor-pointer"
                                                        >
                                                            <Volume2 className="w-3.5 h-3.5 text-sky-500" /> {v.v1}
                                                        </button>
                                                    </td>
                                                    <td className="py-2 pr-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">{v.v2}</td>
                                                    <td className="py-2 pr-2 font-mono font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">{v.v3}</td>
                                                    <td className="py-2 pr-2 text-slate-600 dark:text-slate-300">{v.vi}</td>
                                                    <td className="py-2 text-right">
                                                        <button
                                                            type="button"
                                                            disabled={saved}
                                                            onClick={() => handleSaveVocabItem({
                                                                front: v.v1,
                                                                back: `${v.vi} (${v.v1} – ${v.v2} – ${v.v3})`,
                                                                pos: 'v',
                                                                wordFamily: `${v.v1} • ${v.v2} • ${v.v3}`,
                                                                level: 'Irregular'
                                                            })}
                                                            className={`px-2 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-0.5 cursor-pointer ${
                                                                saved ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 hover:bg-emerald-500 hover:text-white dark:bg-slate-800'
                                                            }`}
                                                        >
                                                            {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Appendix 2: 12-Tense Matrix */}
                    {activeRefTab === 'tenses' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(apps.tenseMatrix || []).map((t, i) => (
                                <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-black text-slate-900 dark:text-white">{t.tense}</h4>
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">{t.group}</span>
                                    </div>
                                    <p className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300">Chủ động: {t.active}</p>
                                    <p className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300">Bị động: {t.passive}</p>
                                    <p className="text-[11px] text-slate-500"><strong>Dấu hiệu:</strong> {t.signal}</p>
                                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-0.5">
                                        <p className="font-semibold text-slate-800 dark:text-slate-100">{t.example}</p>
                                        {t.passiveEx !== '—' && <p className="text-slate-500 italic">→ {t.passiveEx}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Appendix 3: 60 Phrasal Verbs */}
                    {activeRefTab === 'phrasal' && (
                        <div className="space-y-3">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchQ}
                                    onChange={(e) => setSearchQ(e.target.value)}
                                    placeholder="Tìm cụm động từ (vd: carry out, put off, hủy bỏ...)"
                                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-white"
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {filteredPhrasals.map(p => {
                                    const saved = existingFrontSet.has(p.phrase.toLowerCase());
                                    return (
                                        <div key={p.phrase} className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => speakEnglishWithAccent(p.phrase)}
                                                            className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center cursor-pointer"
                                                        >
                                                            <Volume2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <span className="text-sm font-black text-slate-900 dark:text-white">{p.phrase}</span>
                                                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500">
                                                            {p.separable ? 'Tách được' : 'Không tách'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1">{p.vi}</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={saved}
                                                    onClick={() => handleSaveVocabItem({
                                                        front: p.phrase,
                                                        back: p.vi,
                                                        pos: 'v',
                                                        level: 'Phrasal Verb',
                                                        example: p.ex,
                                                        exampleMeaning: p.exm
                                                    })}
                                                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                                                        saved ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-500 hover:bg-emerald-400 text-white'
                                                    }`}
                                                >
                                                    {saved ? <><Check className="w-3 h-3" /> Đã lưu</> : <><Plus className="w-3 h-3" /> SRS</>}
                                                </button>
                                            </div>
                                            <div className="text-xs bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2 space-y-0.5">
                                                <EnglishLookupText
                                                    text={p.ex}
                                                    className="font-semibold text-slate-800 dark:text-slate-100"
                                                    allCards={allCards}
                                                    onSaveNewCard={onSaveNewCard}
                                                    awardXP={awardXP}
                                                />
                                                <p className="text-slate-500">{p.exm}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Appendix 4: Fixed Prepositions */}
                    {activeRefTab === 'preps' && (
                        <div className="space-y-3">
                            {[
                                { key: 'nouns', title: 'Danh từ + Giới từ (IELTS Task 1 & TOEIC)', items: apps.fixedPrepositions?.nouns || [] },
                                { key: 'adjectives', title: 'Tính từ + Giới từ cố định', items: apps.fixedPrepositions?.adjectives || [] },
                                { key: 'verbs', title: 'Động từ + Giới từ cố định', items: apps.fixedPrepositions?.verbs || [] }
                            ].map(grp => (
                                <div key={grp.key} className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                                    <h4 className="text-xs sm:text-sm font-black text-teal-700 dark:text-teal-400 uppercase tracking-wider">{grp.title}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        {grp.items.map((it, idx) => (
                                            <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5 text-xs">
                                                <p className="font-black text-slate-900 dark:text-white">{it.combo}</p>
                                                <p className="font-semibold text-emerald-700 dark:text-emerald-400">{it.vi}</p>
                                                <p className="text-slate-500 italic">&ldquo;{it.ex}&rdquo;</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Appendix 5: Spelling Rules */}
                    {activeRefTab === 'spelling' && (
                        <div className="space-y-3">
                            {(apps.spellingRules || []).map((sec, i) => (
                                <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2">
                                    <h4 className="text-sm font-black text-slate-900 dark:text-white">{sec.title}</h4>
                                    <div className="space-y-2">
                                        {sec.rules.map((r, j) => (
                                            <div key={j} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
                                                <p className="font-bold text-slate-800 dark:text-slate-100">{r.rule}</p>
                                                <p className="font-mono text-sky-700 dark:text-sky-300">{r.examples}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Appendix 6: Short Forms & Modals */}
                    {activeRefTab === 'modals' && (
                        <div className="space-y-3">
                            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                                <h4 className="text-sm font-black text-slate-900 dark:text-white">Dạng rút gọn (Short Forms) dễ nhầm</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {(apps.shortFormsAndModals?.shortForms || []).map((sf, i) => (
                                        <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
                                            <p className="font-black text-sky-600 dark:text-sky-400">{sf.short} = {sf.full}</p>
                                            <p className="text-slate-600 dark:text-slate-300">{sf.tip}</p>
                                            <p className="italic text-slate-500">{sf.ex}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                                <h4 className="text-sm font-black text-slate-900 dark:text-white">Ma trận Động từ Khuyết thiếu (Modals)</h4>
                                <div className="space-y-2">
                                    {(apps.shortFormsAndModals?.modalsMatrix || []).map((m, i) => (
                                        <div key={i} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-0.5">
                                            <p className="font-black text-emerald-700 dark:text-emerald-400">{m.modal} — {m.function}</p>
                                            <p className="text-slate-600 dark:text-slate-300">{m.nuance}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Appendix 7: UK vs US */}
                    {activeRefTab === 'ukus' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(apps.ukVsUs || []).map((item, i) => (
                                <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                                    <h4 className="text-sm font-black text-slate-900 dark:text-white">{item.topic}</h4>
                                    <div className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/60">
                                        <span className="font-black text-sky-700 dark:text-sky-300">🇬🇧 Anh – Anh (UK): </span>
                                        <span className="text-slate-700 dark:text-slate-200">{item.uk}</span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60">
                                        <span className="font-black text-emerald-700 dark:text-emerald-300">🇺🇸 Anh – Mỹ (US): </span>
                                        <span className="text-slate-700 dark:text-slate-200">{item.us}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default EnglishGrammarAppendixView;
