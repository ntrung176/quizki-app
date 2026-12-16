import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, FileJson, AlertCircle, ArrowDownToLine, Zap, Loader2 } from 'lucide-react';
import { showToast } from '../../utils/toast';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { useAiCredits } from '../../hooks/useAiCredits';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';
import {
    assertCanAffordAi,
    consumeAiCredits,
    calculateBatchImportCreditCost,
    getFeatureCreditCost,
    AI_FEATURE_CREDITS
} from '../../utils/aiCreditManager';

const GRAMMAR_SAMPLE_PROMPT = `Bạn là chuyên gia ngôn ngữ tiếng Nhật JLPT cho ứng dụng QuizKi.
Nhiệm vụ: Chuyển đổi tài liệu hoặc danh sách ngữ pháp được cung cấp thành định dạng JSON chuẩn.
CHỈ trả về JSON Array hợp lệ, KHÔNG markdown, KHÔNG code block (\`\`\`json), KHÔNG thẻ HTML.

Format output:
[
  {
    "pattern": "Mẫu ngữ pháp (có Kanji thì gắn đúng furigana dạng 漢字(かんじ), VD: 〜上(うえ)は, 〜並(な)み, 〜際(さい)に; KHÔNG viết ngoặc trợ từ như 際(に))",
    "meaning": "Cụm TẠM DỊCH tiếng Việt siêu ngắn gọn (2–8 từ, VD: 'Ngày càng...', 'Một khi đã... thì phải...'). KHÔNG viết giải thích dài ở đây!",
    "connection": "Công thức kết nối tối giản, gom thể bằng '/' (VD: 'V-る + ばかりだ', 'V-る / V-た / Nである + 上(うえ)は')",
    "usageScope": "Giải thích chi tiết cách dùng, sắc thái (tích cực/tiêu cực, văn nói/viết) trong 1–2 câu súc tích",
    "notes": "Chú ý hạn chế vế sau, từ đi kèm hoặc phân biệt mẫu tương đồng (1 câu ngắn, để \"\" nếu không có)",
    "examples": [
      {
        "ja": "Câu ví dụ tiếng Nhật ngắn thực tế, gắn furigana chuẩn xác đúng âm đọc ngữ cảnh dạng 漢字(かんじ) (VD: 物価(ぶっか)は上(あ)がるばかりだ。)",
        "vi": "Dịch tiếng Việt tự nhiên khớp với tạm dịch ở trường meaning"
      }
    ]
  }
]

QUY TẮC BẮT BUỘC:
1. meaning: Ưu tiên CÁCH DỊCH TẠM ngắn gọn (2–8 từ). Mọi giải thích sắc thái/ngữ cảnh PHẢI đưa xuống usageScope và notes.
2. Furigana: Chỉ đặt Hiragana trong ngoặc đơn NGAY SAU cụm chữ Hán (漢字(かんじ)), tuyệt đối không bọc trợ từ/okurigana và không dùng ngoặc đơn cho trợ từ tùy chọn như 際(に).`;

const SAMPLE_JSON_PREVIEW = `[
  {
    "pattern": "〜るばかりだ",
    "meaning": "Ngày càng...",
    "connection": "V-る + ばかりだ",
    "usageScope": "Diễn tả trạng thái thay đổi liên tục theo một chiều hướng, thường mang sắc thái tiêu cực.",
    "notes": "Thường đi với động từ chỉ sự biến đổi như 増(ふ)える, 減(へ)る, 上(あ)がる, 悪(わる)くなる.",
    "examples": [
      {
        "ja": "最近(さいきん)、物価(ぶっか)は上(あ)がるばかりだ。",
        "vi": "Gần đây vật giá ngày càng tăng."
      }
    ]
  }
]`;

const GRAMMAR_SAMPLE_PROMPT_EN = `You are a Japanese JLPT grammar expert for QuizKi App.
Task: Convert the provided grammar list or study notes into clean JSON with ENGLISH explanations and translations.
Output ONLY a valid JSON Array, NO markdown, NO code block (\`\`\`json), NO HTML tags.

Format output (keep exact JSON key names, including "vi" for example translations!):
[
  {
    "pattern": "Grammar pattern (attach contextual Kanji furigana as 漢字(かんじ), e.g., 〜上(うえ)は, 〜並(な)み, 〜際(さい)に; NEVER wrap optional particles like 際(に))",
    "meaning": "Super concise ENGLISH gloss (2-8 words, e.g., 'More and more...', 'Once... then must...'). NEVER put long explanations here!",
    "connection": "Minimalist connection formula grouped with '/' (e.g., 'V-る + ばかりだ', 'V-る / V-た / Nである + 上(うえ)は')",
    "usageScope": "Concise ENGLISH explanation of core usage, nuance (positive/negative, spoken/written) in 1-2 sentences",
    "notes": "Short ENGLISH tip on restrictions, collocations, or distinctions from similar patterns (1 sentence, or \"\" if none)",
    "examples": [
      {
        "ja": "Short everyday Japanese sentence with accurate contextual Kanji furigana as 漢字(かんじ) (e.g., 物価(ぶっか)は上(あ)がるばかりだ。)",
        "vi": "Natural ENGLISH translation matching the gloss in meaning (keep key name 'vi')"
      }
    ]
  }
]

MANDATORY RULES (ALL MEANINGS, NOTES & TRANSLATIONS IN ENGLISH):
1. meaning: Super short English gloss (2-8 words). Put all detailed nuance/context in usageScope and notes.
2. Furigana: Place Hiragana in parentheses immediately after Kanji only (漢字(かんじ)); NEVER wrap okurigana or optional particles like 際(に).`;

const SAMPLE_JSON_PREVIEW_EN = `[
  {
    "pattern": "〜るばかりだ",
    "meaning": "More and more...; Only keeps...",
    "connection": "V-る + ばかりだ",
    "usageScope": "Describes a continuous change in one direction, typically carrying a negative nuance.",
    "notes": "Often pairs with verbs of change like 増(ふ)える, 減(へ)る, 上(あ)がる, 悪(わる)くなる.",
    "examples": [
      {
        "ja": "最近(さいきん)、物価(ぶっか)は上(あ)がるばかりだ。",
        "vi": "Lately, prices just keep rising more and more."
      }
    ]
  }
]`;

const parseGrammarJsonInput = (jsonInput) => {
    let cleanJson = String(jsonInput || '').trim();
    if (!cleanJson) return { empty: true, validItems: [] };
    if (cleanJson.startsWith('```json')) cleanJson = cleanJson.slice(7);
    if (cleanJson.startsWith('```')) cleanJson = cleanJson.slice(3);
    if (cleanJson.endsWith('```')) cleanJson = cleanJson.slice(0, -3);
    cleanJson = cleanJson.trim();

    const parsed = JSON.parse(cleanJson);
    const arrayData = Array.isArray(parsed) ? parsed : (parsed.items || parsed.grammars || [parsed]);

    if (!Array.isArray(arrayData) || arrayData.length === 0) {
        return { empty: false, validItems: [], notArray: true };
    }

    const validItems = [];
    arrayData.forEach((it, idx) => {
        if (!it || typeof it !== 'object') return;
        const pattern = (it.pattern || it.title || it.name || it.grammar || '').trim();
        const meaning = (it.meaning || it.meaningShort || it.mean || it.definition || '').trim();
        const connection = (it.connection || it.structure || it.formula || '').trim();
        const usageScope = (it.usageScope || it.usage || it.explanation || '').trim();
        const notes = (it.notes || it.note || it.attention || '').trim();

        let examples = [];
        const rawEx = it.examples || it.example || [];
        if (Array.isArray(rawEx)) {
            examples = rawEx.map(ex => {
                if (typeof ex === 'string') {
                    const lines = ex.split('\n').map(l => l.trim()).filter(Boolean);
                    return { ja: lines[0] || '', vi: lines[1] || '' };
                }
                if (ex && typeof ex === 'object') {
                    return {
                        ja: (ex.ja || ex.japanese || ex.sentence || '').trim(),
                        vi: (ex.vi || ex.en || ex.english || ex.vietnamese || ex.meaning || ex.translation || '').trim()
                    };
                }
                return null;
            }).filter(ex => ex && (ex.ja || ex.vi));
        }

        if (pattern || meaning) {
            validItems.push({
                id: `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
                pattern,
                meaning,
                connection,
                usageScope,
                notes,
                examples
            });
        }
    });

    return { empty: false, validItems, notArray: false };
};

const GrammarJsonImportModal = ({ isOpen, onClose, onImport }) => {
    const { explanationLanguage, isEnglishExplanation, setExplanationLanguage } = useExplanationLanguage();
    const { remaining: aiCreditsRemaining, isUnlimited } = useAiCredits();
    const [jsonInput, setJsonInput] = useState('');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const activePrompt = isEnglishExplanation ? GRAMMAR_SAMPLE_PROMPT_EN : GRAMMAR_SAMPLE_PROMPT;
    const activePreview = isEnglishExplanation ? SAMPLE_JSON_PREVIEW_EN : SAMPLE_JSON_PREVIEW;

    const unitCost = getFeatureCreditCost('json_import_grammar');
    const itemsPerUnit = AI_FEATURE_CREDITS.json_import_grammar?.cardsPerUnit || 10;

    const previewStats = useMemo(() => {
        if (!jsonInput.trim()) return { valid: false, count: 0, creditCost: 0 };
        try {
            const { validItems } = parseGrammarJsonInput(jsonInput);
            return {
                valid: true,
                count: validItems.length,
                creditCost: calculateBatchImportCreditCost(validItems.length, 'json_import_grammar', unitCost)
            };
        } catch {
            return { valid: false, count: 0, creditCost: 0 };
        }
    }, [jsonInput, unitCost]);

    const isInsufficient = !isUnlimited && previewStats.creditCost > 0 && aiCreditsRemaining < previewStats.creditCost;

    if (!isOpen) return null;

    const handleCopyPrompt = () => {
        navigator.clipboard.writeText(activePrompt).then(() => {
            setCopied(true);
            showToast(
                isEnglishExplanation
                    ? 'Đã sao chép Prompt AI Ngữ pháp (Giải nghĩa English)!'
                    : 'Đã sao chép prompt AI tạo JSON ngữ pháp!',
                'success'
            );
            setTimeout(() => setCopied(false), 2500);
        }).catch(() => {
            showToast('Không thể sao chép tự động', 'error');
        });
    };

    const handlePasteExample = () => {
        setJsonInput(activePreview);
        setError('');
    };

    const handleValidateAndImport = async () => {
        if (isImporting) return;
        setError('');
        if (!jsonInput.trim()) {
            setError('Vui lòng dán chuỗi JSON.');
            return;
        }

        try {
            const { validItems, notArray } = parseGrammarJsonInput(jsonInput);

            if (notArray) {
                setError('Dữ liệu JSON phải là một mảng [] chứa ít nhất 1 mẫu ngữ pháp.');
                return;
            }

            if (validItems.length === 0) {
                setError('Không tìm thấy mẫu ngữ pháp hợp lệ trong JSON (cần có ít nhất trường "pattern" hoặc "meaning").');
                return;
            }

            const totalCreditCost = calculateBatchImportCreditCost(validItems.length, 'json_import_grammar');
            assertCanAffordAi('json_import_grammar', { customCost: totalCreditCost });

            setIsImporting(true);
            try {
                if (totalCreditCost > 0) {
                    await consumeAiCredits('json_import_grammar', { customCost: totalCreditCost });
                }
                onImport(validItems);
                const costNote = (!isUnlimited && totalCreditCost > 0) ? ` (-${totalCreditCost}⚡ Credit)` : '';
                showToast(`Đã nhập thành công ${validItems.length} mẫu ngữ pháp vào sổ tay${costNote}!`, 'success');
                onClose();
            } finally {
                setIsImporting(false);
            }
        } catch (e) {
            if (e?.code === 'INSUFFICIENT_AI_CREDITS') {
                setError(e.message);
                return;
            }
            setError(`Cú pháp JSON không hợp lệ: ${e.message}`);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border-2 border-slate-200 dark:border-slate-800 overflow-hidden my-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                            <FileJson className="w-5 h-5 stroke-[2.5]" />
                        </div>
                        <div>
                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                                Nhập JSON Sổ tay ngữ pháp
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Dán mảng JSON chứa các mẫu ngữ pháp để thêm nhanh vào sổ tay
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <AiCreditPill
                            featureId="json_import_grammar"
                            cost={previewStats.creditCost > 0 ? previewStats.creditCost : unitCost}
                            compact
                        />
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
                    {unitCost > 0 && (
                        <div className={`p-3 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                            isInsufficient
                                ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200'
                        }`}>
                            <div className="flex items-center gap-2 min-w-0">
                                <Zap className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                                <span className="font-bold">
                                    Chi phí nhập JSON: <strong>{unitCost} Credit / {itemsPerUnit} mẫu</strong> (rẻ hơn ~90% so với tạo AI trong App).
                                </span>
                            </div>
                            {previewStats.valid && previewStats.count > 0 && (
                                <span className={`px-2.5 py-1 rounded-xl font-black text-[11px] shrink-0 border ${
                                    isInsufficient
                                        ? 'bg-rose-100 dark:bg-rose-900/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
                                        : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                }`}>
                                    {previewStats.count} mẫu → {isUnlimited ? 'Miễn phí (Admin)' : `${previewStats.creditCost}⚡`}
                                </span>
                            )}
                        </div>
                    )}
                    {/* Action banner: Copy prompt & paste sample */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                Prompt AI ({isEnglishExplanation ? 'English' : 'Tiếng Việt'}):
                            </span>
                            <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-700">
                                {[
                                    { id: 'vi', label: '🇻🇳 VI' },
                                    { id: 'en', label: '🇬🇧 EN' }
                                ].map(opt => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setExplanationLanguage(opt.id)}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                                            explanationLanguage === opt.id
                                                ? (opt.id === 'en' ? 'bg-sky-500 text-white shadow-xs' : 'bg-emerald-500 text-white shadow-xs')
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyPrompt}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:translate-y-0.5"
                            >
                                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copied ? 'Đã sao chép' : 'Sao chép Prompt AI'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handlePasteExample}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all cursor-pointer"
                            >
                                Dán mẫu thử
                            </button>
                        </div>
                    </div>

                    {/* Textarea */}
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            DÁN MẢNG JSON VÀO ĐÂY:
                        </label>
                        <textarea
                            value={jsonInput}
                            onChange={(e) => {
                                setJsonInput(e.target.value);
                                if (error) setError('');
                            }}
                            rows={10}
                            placeholder={activePreview}
                            className="w-full text-xs sm:text-sm font-mono p-3.5 bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:border-sky-500 text-slate-800 dark:text-slate-200 resize-none transition-colors"
                        />
                    </div>

                    {error && (
                        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold animate-shake">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0 bg-slate-50/50 dark:bg-slate-950/50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 border-b-4 border-slate-300 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer select-none"
                    >
                        HỦY
                    </button>
                    <button
                        type="button"
                        onClick={handleValidateAndImport}
                        disabled={isImporting || !jsonInput.trim()}
                        className="px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-2xl text-white bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer select-none"
                    >
                        {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowDownToLine className="w-4 h-4" />}
                        <span>{isImporting ? 'ĐANG NHẬP...' : 'NHẬP VÀO SỔ TAY'}</span>
                        {!isImporting && previewStats.creditCost > 0 && (
                            <AiCostTag cost={previewStats.creditCost} darkBg />
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default GrammarJsonImportModal;
