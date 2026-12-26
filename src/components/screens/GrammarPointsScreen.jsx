import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft, Plus, Trash2, Edit2, Save, ChevronRight, ChevronLeft, PenTool, FileJson,
    Clipboard, Check, AlertCircle, Wand2, Clock, X,
    Loader2, Award, ClipboardCheck, Lightbulb, Bot, Eye, CheckCircle, BookOpen, Search, ListPlus, CheckSquare, Square,
    Heart
} from 'lucide-react';
import {
    subscribeTextbooks, subscribeLessons, subscribeGrammarPoints,
    addGrammarPoint, updateGrammarPoint, deleteGrammarPoint, importGrammarPointsFromJson,
    updateLesson, getMasterGrammarPoints, assignGrammarPointsToLesson,
    updateCachedUserGrammarSrs, subscribeGrammarSrs
} from '../../utils/grammarService';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, db, appId } from '../../config/firebase';
import { getAuth } from 'firebase/auth';
import { doc, setDoc, deleteDoc, increment } from 'firebase/firestore';
import { useLanguage } from '../../context/LanguageContext';
import { aiCheckGrammarAnswer, aiGenerateGrammarPointsJson } from '../../utils/aiProvider';
import { aiBatchStandardizeGrammarStructures } from '../../services/ai/grammarAiService';
import { playCorrectSound, playIncorrectSound, playCompletionFanfare } from '../../utils/soundEffects';
import { showToast, showConfirm } from '../../utils/toast';
import { getSafeLocalDateString } from '../../utils/streakHelper';
import { TopTabBar } from '../ui';
import { GRAMMAR_TABS } from '../../config/tabs';
import { AiCreditPill, AiCostTag } from '../ui/AiCreditBadge';

const SAMPLE_POINTS_JSON = `[
  {
    "pattern": "〜際(に)",
    "meaningShort": "Nhân dịp / Khi",
    "meaning": "Khi, lúc (dùng trong văn phong trang trọng, thông báo công cộng)",
    "meaningFull": "Cấu trúc trang trọng tương tự とき, dùng khi hướng dẫn, thông báo công cộng.\\nChú ý: Không dùng cho các hoạt động sinh hoạt thường ngày.",
    "structureRaw": "Vた / Nの",
    "examplesRaw": "お降りの際は、足元にご注意ください。\\nKhi xuống xe, xin hãy chú ý dưới chân.\\n緊急の際は、このボタンを押してください。\\nTrong trường hợp khẩn cấp, hãy ấn nút này.",
    "visual": {
      "image": "",
      "sentenceJa": "お降りの際は、足元にご注意ください。",
      "descriptionVi": "Khi xuống xe, xin hãy chú ý dưới chân."
    }
  }
]`;

const AI_SYSTEM_PROMPT = `Bạn là một chuyên gia biên soạn giáo trình tiếng Nhật JLPT cho ứng dụng QuizKi App.
Hãy giúp tôi tạo dữ liệu JSON cho các mẫu ngữ pháp tiếng Nhật tuân thủ STRICT các quy tắc sau:

1. QUY CHUẨN KÝ HIỆU NGUYÊN TẮC:
- Thể thông thường: 普通形
- Danh từ: N, N-の, N-である
- Tính từ đuôi i: いA, いA-く, いA-くて
- Tính từ đuôi na: なA-な, なA-で, なA-である
- Động từ thể từ điển: V-る
- Động từ thể Masu: V-stem / V-ます
- Động từ thể Te: V-て
- Động từ thể Ta: V-た
- Động từ thể Phủ định: V-ない
- Động từ thể Đang làm: V-ている
- Thể thông thường: Pl

2. QUY TẮC CẤU TRÚC (structureRaw):
- Sử dụng công thức đóng mở ngoặc vuông [ ... ] chuẩn giáo trình Shinkanzen Master / Soumatome.
- Nếu các từ loại đều đi với thể thông thường: "[ 普通形 (Naだ→な / Nだ→である) ] + pattern"
- Nếu chỉ đi với các thể cụ thể: "[ V-る / V-ない / V-ている / N-の ] + pattern"

3. BÀI TẬP (BẮT BUỘC TẠO ĐỦ CẢ 2 PHẦN TRẮC NGHIỆM & ĐẶT CÂU):
- "quizzes": Mảng câu hỏi Trắc nghiệm điền lỗ trống (4 đáp án, gồm question, options, answer, explanation).
- "exercises": Mảng câu hỏi Đặt câu dịch Việt -> Nhật (gồm questionVi, hint, answers).

4. ĐỊNH DẠNG JSON KẾT QUẢ:
[
  {
    "pattern": "〜るばかりだ",
    "meaningShort": "Ngày càng...",
    "meaning": "Ngày càng...",
    "meaningFull": "Diễn tả trạng thái thay đổi liên tục theo một chiều hướng, thường mang sắc thái tiêu cực (vật giá tăng, bệnh nặng thêm...).",
    "structureRaw": "[ V-る ] + ばかりだ",
    "tipsRaw": "💡 Chú ý: Thường đi kèm với các động từ chỉ sự biến đổi như 増(ふ)える, 減(へ)る, 上(あ)がる, 悪(わる)くなる.",
    "examplesRaw": "最近(さいきん)、物価(ぶっか)は上(あ)がるばかりだ。\\nGần đây vật giá ngày càng tăng.",
    "quizzes": [
      {
        "question": "最近、物価は上がる（　　）。",
        "options": ["ばかりだ", "はずだ", "わけだ", "つもりだ"],
        "answer": "ばかりだ",
        "explanation": "Dùng 'ばかりだ' để diễn tả sự biến đổi liên tục theo một chiều hướng (ngày càng tăng)."
      }
    ],
    "exercises": [
      {
        "questionVi": "Gần đây vật giá ngày càng tăng.",
        "hint": "最近, 物価, 上がる",
        "answers": [
          "最近、物価は上がるばかりだ。",
          "最近物価は上がるばかりだ。"
        ]
      }
    ]
  }
]`;

const EMPTY_FORM = {
    pattern: '',
    meaningShort: '',
    meaning: '',
    meaningFull: '',
    structureRaw: '',
    tipsRaw: '',
    examplesRaw: '',
    visual: {
        title: '',
        imageLabel: '',
        image: '',
        sentenceJa: '',
        sentenceJaUnderline: '',
        descriptionVi: ''
    }
};

const GrammarPointsScreen = ({ isAdmin, profile = null }) => {
    const { t } = useLanguage();
    const auth = getAuth();
    const userId = auth?.currentUser?.uid;
    const { textbookId, lessonId } = useParams();
    const navigate = useNavigate();
    const [textbook, setTextbook] = useState(null);
    const [lesson, setLesson] = useState(null);
    const [points, setPoints] = useState([]);
    const [userGrammarSRS, setUserGrammarSRS] = useState(new Set());
    const [showAdd, setShowAdd] = useState(false);
    const [showJsonImport, setShowJsonImport] = useState(false);
    const [jsonText, setJsonText] = useState('');
    const [importError, setImportError] = useState('');
    const [importSuccess, setImportSuccess] = useState('');
    const [copied, setCopied] = useState(false);
    const [showAiPromptGuide, setShowAiPromptGuide] = useState(false);
    const [promptCopied, setPromptCopied] = useState(false);
    const [rawAiInput, setRawAiInput] = useState('');
    const [aiGenerating, setAiGenerating] = useState(false);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    // Master Grammar Bank Picker Modal States (Admin)
    const [showMasterBankModal, setShowMasterBankModal] = useState(false);
    const [masterPointsList, setMasterPointsList] = useState([]);
    const [selectedMasterIds, setSelectedMasterIds] = useState(new Set());
    const [masterSearchQuery, setMasterSearchQuery] = useState('');
    const [masterLevelFilter, setMasterLevelFilter] = useState('ALL');
    const [loadingMasterBank, setLoadingMasterBank] = useState(false);
    const [assigningMasterPoints, setAssigningMasterPoints] = useState(false);

    const openMasterBankModal = async () => {
        setShowMasterBankModal(true);
        setLoadingMasterBank(true);
        try {
            const list = await getMasterGrammarPoints();
            setMasterPointsList(list || []);
            // Pre-select points that are already in this lesson
            const currentIds = new Set((points || []).map(p => p.id));
            setSelectedMasterIds(currentIds);
        } catch (e) {
            console.error("Error loading master bank:", e);
            showToast("Không thể nạp danh sách Kho Ngữ Pháp Gốc", "error");
        } finally {
            setLoadingMasterBank(false);
        }
    };

    const handleAssignMasterPoints = async () => {
        setAssigningMasterPoints(true);
        try {
            const selectedPoints = masterPointsList.filter(mp => selectedMasterIds.has(mp.id));
            const res = await assignGrammarPointsToLesson(textbookId, lessonId, selectedPoints);
            if (res.success) {
                showToast(`Đã gắn ${selectedPoints.length} mẫu ngữ pháp vào bài học này!`, 'success');
                setShowMasterBankModal(false);
            } else {
                showToast(`Lỗi khi gắn ngữ pháp: ${res.error}`, 'error');
            }
        } catch (e) {
            showToast(`Lỗi khi gắn ngữ pháp: ${e.message}`, 'error');
        } finally {
            setAssigningMasterPoints(false);
        }
    };

    const [isStandardizingLesson, setIsStandardizingLesson] = useState(false);

    const handleBatchStandardizeCurrentLesson = async () => {
        if (!points || points.length === 0) {
            showToast("Bài học này chưa có mẫu ngữ pháp nào để chuẩn hóa.", "info");
            return;
        }

        const confirmed = await showConfirm(
            `Bạn có chắc chắn muốn dùng AI để chuẩn hóa toàn bộ ${points.length} mẫu ngữ pháp trong bài "${lesson?.title || 'này'}"?\n\nAI sẽ chuẩn hóa lại:\n1. Công thức kết nối chuẩn ngoặc vuông [ ... ] (đúng vị trí từ).\n2. Nghĩa ngắn gọn súc tích.\n3. Phần giải thích ngắn gọn, dễ học theo giáo trình sách.`,
            { type: 'info', confirmText: 'Chuẩn hóa toàn bộ bài', cancelText: 'Hủy' }
        );
        if (!confirmed) return;

        setIsStandardizingLesson(true);
        try {
            const targets = points.map(p => ({
                ...p,
                textbookId,
                lessonId
            }));

            const outcome = await aiBatchStandardizeGrammarStructures(targets, {
                saveToFirestore: true,
                concurrency: 2
            });

            if (outcome.succeeded > 0) {
                showToast(`Đã chuẩn hóa thành công ${outcome.succeeded}/${outcome.total} mẫu ngữ pháp!`, "success");
            } else {
                showToast("Không thể chuẩn hóa các mẫu ngữ pháp. Vui lòng thử lại sau.", "error");
            }
        } catch (e) {
            console.error("Batch standardize error:", e);
            showToast("Lỗi khi chuẩn hóa: " + e.message, "error");
        } finally {
            setIsStandardizingLesson(false);
        }
    };

    // Image uploading state for single visual
    const [uploadingState, setUploadingState] = useState(false);

    // Review Lesson States
    const [activeTab, setActiveTab] = useState('quiz'); // default to quiz
    const [translateAnswers, setTranslateAnswers] = useState({});
    const [translateResults, setTranslateResults] = useState({});
    const [showTranslateAnswer, setShowTranslateAnswer] = useState({});
    const [showTranslateHint, setShowTranslateHint] = useState({});
    const [aiResults, setAiResults] = useState({});
    const [aiLoading, setAiLoading] = useState({});
    const [quizAnswers, setQuizAnswers] = useState({});

    // Admin Review Lesson States
    const [showReviewImportPanel, setShowReviewImportPanel] = useState(false);
    const [showAddQuizPanel, setShowAddQuizPanel] = useState(false);
    const [activeAddQuizTab, setActiveAddQuizTab] = useState('manual'); // 'manual' or 'json'
    const [manualQuizForm, setManualQuizForm] = useState({
        question: '',
        options: ['', '', '', ''],
        answer: '',
        explanation: ''
    });
    const [jsonInputTranslate, setJsonInputTranslate] = useState('');
    const [jsonInputQuiz, setJsonInputQuiz] = useState('');
    const [importingReview, setImportingReview] = useState(false);
    const [editingReviewItem, setEditingReviewItem] = useState(null); // { type: 'translate' | 'quiz', index: number }
    const [editReviewForm, setEditReviewForm] = useState(null);

    const handleReviewAddQuizManually = async () => {
        const q = manualQuizForm.question.trim();
        const opts = manualQuizForm.options.map(o => o.trim()).filter(Boolean);
        const ans = manualQuizForm.answer.trim();
        const expl = manualQuizForm.explanation.trim();

        if (!q) {
            alert("Vui lòng nhập câu hỏi!");
            return;
        }
        if (opts.length < 2) {
            alert("Vui lòng nhập ít nhất 2 lựa chọn!");
            return;
        }
        if (!ans || !opts.includes(ans)) {
            alert("Vui lòng chọn hoặc nhập đáp án đúng nằm trong danh sách các lựa chọn!");
            return;
        }

        setImportingReview(true);
        try {
            const newQuiz = {
                question: q,
                options: opts,
                answer: ans,
                explanation: expl
            };

            const updatedQuizzes = [...(lesson.quizzes || []), newQuiz];

            const success = await updateLesson(textbookId, lessonId, {
                ...lesson,
                quizzes: updatedQuizzes
            });

            if (success) {
                setLesson(prev => ({
                    ...prev,
                    quizzes: updatedQuizzes
                }));
                alert("Đã thêm câu hỏi trắc nghiệm thành công!");
                setManualQuizForm({
                    question: '',
                    options: ['', '', '', ''],
                    answer: '',
                    explanation: ''
                });
                setShowAddQuizPanel(false);
            } else {
                alert("Lỗi khi cập nhật database.");
            }
        } catch (e) {
            console.error(e);
            alert("Lỗi: " + e.message);
        }
        setImportingReview(false);
    };

    const handleReviewAiCheck = async (id) => {
        const ex = (lesson.exercises || []).find(e => e.id === id || e.questionVi === id);
        const user = (translateAnswers[id] || '').trim();
        if (!user || !ex) return;
        setAiLoading(p => ({ ...p, [id]: true }));
        try {
            const result = await aiCheckGrammarAnswer(user, ex.questionVi, ex.answers, lesson.title);
            if (result) {
                setAiResults(p => ({ ...p, [id]: result }));
                if (result.isCorrect) {
                    playCorrectSound();
                    setTranslateResults(p => {
                        const next = { ...p, [id]: 'correct' };
                        const completed = Object.values(next).filter(r => r === 'correct').length;
                        if (completed === (lesson.exercises || []).length) {
                            playCompletionFanfare();
                        }
                        return next;
                    });
                } else {
                    playIncorrectSound();
                    setTranslateResults(p => ({ ...p, [id]: 'incorrect' }));
                }
            }
        } catch (e) {
            console.error(e);
        }
        setAiLoading(p => ({ ...p, [id]: false }));
    };

    const handleReviewImportJson = async (type) => {
        setImportingReview(true);
        const rawJson = type === 'translate' ? jsonInputTranslate : jsonInputQuiz;
        if (!rawJson.trim()) {
            alert("Vui lòng nhập chuỗi JSON!");
            setImportingReview(false);
            return;
        }

        try {
            const parsed = JSON.parse(rawJson);
            if (!Array.isArray(parsed)) {
                throw new Error("Dữ liệu nhập vào phải là một mảng (Array) các câu hỏi.");
            }

            let updatedExercises = [...(lesson.exercises || [])];
            let updatedQuizzes = [...(lesson.quizzes || [])];

            if (type === 'translate') {
                parsed.forEach(item => {
                    if (!item.questionVi || !Array.isArray(item.answers)) {
                        throw new Error("Mỗi câu hỏi Đặt câu cần có 'questionVi' và mảng 'answers'.");
                    }
                });
                updatedExercises = [...updatedExercises, ...parsed];
            } else {
                parsed.forEach(item => {
                    if (!item.question || !Array.isArray(item.options) || !item.answer) {
                        throw new Error("Mỗi câu hỏi Trắc nghiệm cần có 'question', mảng 'options', và đáp án chính xác 'answer'.");
                    }
                });
                updatedQuizzes = [...updatedQuizzes, ...parsed];
            }

            const success = await updateLesson(textbookId, lessonId, {
                ...lesson,
                exercises: updatedExercises,
                quizzes: updatedQuizzes
            });

            if (success) {
                setLesson(prev => ({
                    ...prev,
                    exercises: updatedExercises,
                    quizzes: updatedQuizzes
                }));
                alert(`Đã thêm thành công ${parsed.length} câu hỏi!`);
                if (type === 'translate') setJsonInputTranslate('');
                else setJsonInputQuiz('');
                setShowReviewImportPanel(false);
            } else {
                alert("Lỗi khi lưu dữ liệu lên Firestore.");
            }
        } catch (e) {
            alert("Lỗi JSON không hợp lệ: " + e.message);
        }
        setImportingReview(false);
    };

    const startReviewInlineEdit = (type, index, item) => {
        setEditingReviewItem({ type, index });
        if (type === 'translate') {
            setEditReviewForm({
                questionVi: item.questionVi || '',
                hint: item.hint || '',
                answersRaw: (item.answers || []).join('\n')
            });
        } else {
            setEditReviewForm({
                question: item.question || '',
                options: [...(item.options || ['', '', '', ''])],
                answer: item.answer || '',
                explanation: item.explanation || ''
            });
        }
    };

    const cancelReviewInlineEdit = () => {
        setEditingReviewItem(null);
        setEditReviewForm(null);
    };

    const saveReviewInlineEdit = async (type, index) => {
        let updatedExercises = [...(lesson.exercises || [])];
        let updatedQuizzes = [...(lesson.quizzes || [])];

        if (type === 'translate') {
            const answers = editReviewForm.answersRaw.split('\n').map(a => a.trim()).filter(Boolean);
            if (!editReviewForm.questionVi.trim()) {
                alert("Câu hỏi tiếng Việt không được để trống!");
                return;
            }
            if (answers.length === 0) {
                alert("Vui lòng nhập ít nhất 1 đáp án!");
                return;
            }
            updatedExercises[index] = {
                ...updatedExercises[index],
                questionVi: editReviewForm.questionVi.trim(),
                hint: editReviewForm.hint.trim(),
                answers
            };
        } else {
            if (!editReviewForm.question.trim()) {
                alert("Câu hỏi không được để trống!");
                return;
            }
            const filledOptions = editReviewForm.options.map(o => o.trim()).filter(Boolean);
            if (filledOptions.length < 2) {
                alert("Vui lòng điền ít nhất 2 lựa chọn!");
                return;
            }
            if (!editReviewForm.answer.trim()) {
                alert("Vui lòng chọn hoặc điền đáp án chính xác!");
                return;
            }
            updatedQuizzes[index] = {
                ...updatedQuizzes[index],
                question: editReviewForm.question.trim(),
                options: filledOptions,
                answer: editReviewForm.answer.trim(),
                explanation: editReviewForm.explanation.trim()
            };
        }

        const success = await updateLesson(textbookId, lessonId, {
            ...lesson,
            exercises: updatedExercises,
            quizzes: updatedQuizzes
        });

        if (success) {
            setLesson(prev => ({
                ...prev,
                exercises: updatedExercises,
                quizzes: updatedQuizzes
            }));
            setEditingReviewItem(null);
            setEditReviewForm(null);
        } else {
            alert("Lỗi khi lưu dữ liệu.");
        }
    };

    const deleteReviewQuestion = async (type, index) => {
        if (!await window.showConfirm("Bạn có chắc chắn muốn xoá câu hỏi này?", { type: 'danger' })) return;
        let updatedExercises = [...(lesson.exercises || [])];
        let updatedQuizzes = [...(lesson.quizzes || [])];

        if (type === 'translate') {
            updatedExercises.splice(index, 1);
        } else {
            updatedQuizzes.splice(index, 1);
        }

        const success = await updateLesson(textbookId, lessonId, {
            ...lesson,
            exercises: updatedExercises,
            quizzes: updatedQuizzes
        });

        if (success) {
            setLesson(prev => ({
                ...prev,
                exercises: updatedExercises,
                quizzes: updatedQuizzes
            }));
            setTranslateAnswers({});
            setTranslateResults({});
            setQuizAnswers({});
        } else {
            alert("Lỗi khi xóa dữ liệu.");
        }
    };

    const handleReviewSelectQuiz = (qIdx, opt, quiz) => {
        const isCorrect = opt === quiz.answer;
        if (isCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }
        setQuizAnswers(p => {
            const newAnswers = { ...p, [qIdx]: opt };
            const completed = (lesson.quizzes || []).filter((q, idx) => {
                const ans = idx === qIdx ? opt : newAnswers[idx];
                return ans === q.answer;
            }).length;
            if (completed === (lesson.quizzes || []).length) {
                playCompletionFanfare();
            }
            return newAnswers;
        });
    };

    useEffect(() => {
        const u1 = subscribeTextbooks(tbs => setTextbook(tbs.find(t => t.id === textbookId)), isAdmin);
        const u2 = subscribeLessons(textbookId, ls => setLesson(ls.find(l => l.id === lessonId)), isAdmin);
        const u3 = subscribeGrammarPoints(textbookId, lessonId, setPoints, isAdmin);
        return () => { u1?.(); u2?.(); u3?.(); };
    }, [textbookId, lessonId, isAdmin]);

    useEffect(() => {
        if (!userId) return;
        const unsub = subscribeGrammarSrs(userId, (srsMap) => {
            setUserGrammarSRS(new Set(Object.keys(srsMap || {})));
        });
        return () => unsub?.();
    }, [userId]);

    const toggleBookmark = async (e, gp) => {
        e.stopPropagation();
        if (!userId) {
            showToast('Vui lòng đăng nhập để lưu cấu trúc ngữ pháp', 'error');
            return;
        }

        const isAdded = userGrammarSRS.has(gp.id);
        if (isAdded) {
            setUserGrammarSRS(prev => {
                const next = new Set(prev);
                next.delete(gp.id);
                return next;
            });
            showToast(`Đã xóa "${gp.pattern}" khỏi danh sách ôn tập SRS`, 'info');
            try {
                await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, gp.id));
                updateCachedUserGrammarSrs(userId, gp.id, null);
            } catch (err) {
                console.error('Error removing grammar SRS:', err);
                setUserGrammarSRS(prev => new Set(prev).add(gp.id));
            }
            return;
        }

        setUserGrammarSRS(prev => new Set(prev).add(gp.id));
        showToast(`Đã thêm "${gp.pattern}" vào danh sách ôn tập SRS`, 'success');
        try {
            const now = Date.now();
            const newSrs = {
                interval: 0,
                ease: 2.5,
                nextReview: now,
                lastReview: now,
                reps: 0,
                learningStep: null,
                isLapsed: false,
                lapseCount: 0,
                prelapseInterval: null,
                state: 'NEW'
            };
            await setDoc(doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, gp.id), newSrs, { merge: true });
            updateCachedUserGrammarSrs(userId, gp.id, newSrs);

            const today = getSafeLocalDateString();
            await setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, today), {
                newGrammarAdded: increment(1)
            }, { merge: true }).catch(() => {});
        } catch (err) {
            console.error('Error saving grammar SRS:', err);
            setUserGrammarSRS(prev => {
                const next = new Set(prev);
                next.delete(gp.id);
                return next;
            });
            showToast('Lỗi khi lưu vào SRS', 'error');
        }
    };

    useEffect(() => {
        if (lesson && profile) {
            const userIsAdmin = profile?.email && ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'].includes(profile.email);
            const isLocked = lesson.isPremium && !userIsAdmin && !profile?.isPremiumUnlocked && !(profile?.unlockedSpecializedPackages || []).includes('grammar_zen');
            if (isLocked) {
                navigate(`/grammar/textbook/${textbookId}`);
            }
        }
    }, [lesson, profile, textbookId, navigate]);

    // Parse helpers: admin inputs simple text, we convert to arrays
    const parseStructure = (raw) => {
        if (!raw) return [];
        return raw.split('+').map(s => {
            const t = s.trim();
            if (t.startsWith('*')) return { text: t.slice(1), type: 'highlight' };
            if (t.startsWith('V')) return { text: t, type: 'verb' };
            if (t.startsWith('N') || t.startsWith('A')) return { text: t, type: 'noun' };
            return { text: t, type: 'connector' };
        });
    };
    const parseTips = (raw) => raw ? raw.split('\n').filter(Boolean).map(l => ({ icon: '💡', text: l.trim() })) : [];
    const parseExamples = (raw) => {
        if (!raw) return [];
        const lines = raw.split('\n').filter(Boolean);
        const exs = [];
        for (let i = 0; i < lines.length; i += 2) {
            exs.push({ ja: lines[i]?.trim() || '', vi: lines[i + 1]?.trim() || '' });
        }
        return exs;
    };

    // Reverse: convert structured data to raw text for editing
    const toStructureRaw = (arr) => arr ? arr.map(s => s.type === 'highlight' ? `*${s.text}` : s.text).join(' + ') : '';
    const toTipsRaw = (arr) => arr ? arr.map(t => t.text).join('\n') : '';
    const toExamplesRaw = (arr) => arr ? arr.map(e => `${e.ja}\n${e.vi}`).join('\n') : '';

    // Firebase Storage upload helper
    const uploadImageFile = async (file) => {
        try {
            const fileExt = file.name ? file.name.split('.').pop() : 'png';
            const storageRef = ref(storage, `grammar_visuals/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`);
            const snapshot = await uploadBytes(storageRef, file);
            const downloadUrl = await getDownloadURL(snapshot.ref);
            return downloadUrl;
        } catch (error) {
            console.error("Upload error:", error);
            throw error;
        }
    };

    // Paste & drop handler
    const handleImagePasteOrDrop = async (e) => {
        e.preventDefault();
        let file = null;

        if (e.type === 'paste') {
            const items = e.clipboardData?.items;
            if (items) {
                for (let i = 0; i < items.length; i++) {
                    if (items[i].type.indexOf('image') !== -1) {
                        file = items[i].getAsFile();
                        break;
                    }
                }
            }
        } else if (e.type === 'drop') {
            const files = e.dataTransfer?.files;
            if (files && files.length > 0) {
                if (files[0].type.indexOf('image') !== -1) {
                    file = files[0];
                }
            }
        }

        if (file) {
            try {
                setUploadingState(true);
                const url = await uploadImageFile(file);
                setForm(f => ({
                    ...f,
                    visual: {
                        ...f.visual,
                        image: url
                    }
                }));
            } catch (err) {
                alert("Lỗi khi tải ảnh lên: " + err.message);
            } finally {
                setUploadingState(false);
            }
        }
    };

    const handleSave = async () => {
        setSaving(true);
        const data = {
            pattern: form.pattern.trim(),
            meaningShort: form.meaningShort.trim(),
            meaning: form.meaning.trim(),
            meaningFull: form.meaningFull.trim(),
            structure: parseStructure(form.structureRaw),
            tips: parseTips(form.tipsRaw),
            examples: parseExamples(form.examplesRaw),
            visual: {
                active: !!(form.visual.image.trim() || form.visual.sentenceJa.trim()),
                title: form.visual.title.trim() || "Học Ngữ pháp Trực quan Zen",
                imageLabel: form.visual.imageLabel.trim(),
                image: form.visual.image.trim(),
                sentenceJa: form.visual.sentenceJa.trim(),
                sentenceJaUnderline: form.visual.sentenceJaUnderline.trim(),
                descriptionVi: form.visual.descriptionVi.trim()
            }
        };

        if (editId) {
            const original = points.find(p => p.id === editId);
            data.exercises = original?.exercises || [];
            data.quizzes = original?.quizzes || [];
            await updateGrammarPoint(textbookId, lessonId, editId, data);
        } else {
            data.exercises = [];
            data.quizzes = [];
            await addGrammarPoint(textbookId, lessonId, data, 'admin');
        }
        setShowAdd(false);
        setEditId(null);
        setForm(EMPTY_FORM);
        setSaving(false);
    };

    const handleJsonImportSubmit = async () => {
        setSaving(true);
        setImportError('');
        setImportSuccess('');
        try {
            const parsed = JSON.parse(jsonText);
            if (!Array.isArray(parsed)) {
                throw new Error("Dữ liệu JSON phải là một Danh sách các Ngữ pháp (Array).");
            }
            const res = await importGrammarPointsFromJson(textbookId, lessonId, parsed, 'admin');
            if (res.success) {
                setImportSuccess(`Nhập ngữ pháp thành công! Đã thêm ${res.count} cấu trúc.`);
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
        navigator.clipboard.writeText(SAMPLE_POINTS_JSON);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCopyAiPrompt = () => {
        navigator.clipboard.writeText(AI_SYSTEM_PROMPT);
        setPromptCopied(true);
        showToast("Đã sao chép Prompt AI cho Ngữ pháp!", "success");
        setTimeout(() => setPromptCopied(false), 2000);
    };

    const handleAiGenerateJson = async () => {
        if (!rawAiInput.trim()) {
            showToast("Vui lòng dán văn bản ngữ pháp thô vào ô!", "warning");
            return;
        }
        setAiGenerating(true);
        setImportError('');
        try {
            const result = await aiGenerateGrammarPointsJson(rawAiInput);
            if (result && Array.isArray(result) && result.length > 0) {
                setJsonText(JSON.stringify(result, null, 2));
                showToast(`AI đã tạo xong ${result.length} điểm ngữ pháp chuẩn JSON!`, "success");
            } else {
                showToast("AI không thể phân tích văn bản này. Vui lòng kiểm tra lại nội dung.", "error");
            }
        } catch (e) {
            console.error("AI error:", e);
            showToast("Lỗi khi gọi AI: " + e.message, "error");
        } finally {
            setAiGenerating(false);
        }
    };

    const handleEdit = (gp) => {
        setForm({
            pattern: gp.pattern || '',
            meaningShort: gp.meaningShort || '',
            meaning: gp.meaning || '',
            meaningFull: gp.meaningFull || '',
            structureRaw: toStructureRaw(gp.structure),
            tipsRaw: toTipsRaw(gp.tips),
            examplesRaw: toExamplesRaw(gp.examples),
            visual: gp.visual ? {
                title: gp.visual.title || '',
                imageLabel: gp.visual.imageLabel || gp.visual.themeRight || gp.visual.themeLeft || '',
                image: gp.visual.image || gp.visual.rightImage || gp.visual.leftImage || '',
                sentenceJa: gp.visual.sentenceJa || '',
                sentenceJaUnderline: gp.visual.sentenceJaUnderline || '',
                descriptionVi: gp.visual.descriptionVi || ''
            } : EMPTY_FORM.visual
        });
        setEditId(gp.id);
        setShowAdd(true);
        setShowJsonImport(false);
    };

    if (!textbook || !lesson) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="p-8 text-center text-slate-500">Đang tải...</div>
            </div>
        );
    }

    if (lesson.isReview) {
        const exercises = lesson.exercises || [];
        const quizzes = lesson.quizzes || [];

        let pct = 0;
        let completedCount = 0;
        let totalInTab = 0;
        const currentTab = (activeTab === 'translate' && exercises.length === 0 && quizzes.length > 0) ? 'quiz' : activeTab;

        if (currentTab === 'translate') {
            totalInTab = exercises.length;
            completedCount = Object.values(translateResults).filter(r => r === 'correct').length;
            pct = totalInTab > 0 ? Math.round((completedCount / totalInTab) * 100) : 0;
        } else {
            totalInTab = quizzes.length;
            completedCount = quizzes.filter((q, idx) => quizAnswers[idx] === q.answer).length;
            pct = totalInTab > 0 ? Math.round((completedCount / totalInTab) * 100) : 0;
        }

        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="max-w-6xl mx-auto space-y-5 animate-fade-in px-4 sm:px-6 md:px-8 mt-4">
                    {/* Header Banner */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-xs">
                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                            <button
                                onClick={() => navigate(`/grammar/textbook/${textbookId}`)}
                                className="flex items-center justify-center w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 active:translate-y-0.5 active:border-b-2 transition-all shadow-xs shrink-0 mt-0.5 cursor-pointer"
                                title="Quay lại danh sách bài học"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                    {(textbook.levels || []).map(lvl => (
                                        <span key={lvl} className="px-2.5 py-0.5 text-[10px] font-black rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                                            {lvl}
                                        </span>
                                    ))}
                                    {lesson.sectionLabel && (
                                        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                            {lesson.sectionLabel}
                                        </span>
                                    )}
                                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                        📝 Ôn tập tổng hợp
                                    </span>
                                </div>
                                <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                                    {lesson.title}
                                </h1>
                                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                                    {lesson.meaning || 'Bài luyện tập trắc nghiệm & đặt câu'}
                                </p>
                            </div>
                        </div>
                        {isAdmin && (
                            <div className="flex flex-wrap gap-2 shrink-0 sm:self-center">
                                <button onClick={() => { setShowAddQuizPanel(!showAddQuizPanel); setShowReviewImportPanel(false); }}
                                    className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-xl transition-all border border-emerald-200 dark:border-emerald-800/80 shadow-2xs cursor-pointer">
                                    <Plus className="w-3.5 h-3.5" /> Thêm Trắc nghiệm
                                </button>
                                <button onClick={() => { setShowReviewImportPanel(!showReviewImportPanel); setShowAddQuizPanel(false); }}
                                    className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-xl transition-all border border-emerald-200 dark:border-emerald-800/80 shadow-2xs cursor-pointer">
                                    <FileJson className="w-3.5 h-3.5" /> Nhập Đặt câu (JSON)
                                </button>
                            </div>
                        )}
                    </div>

                {/* ADMIN JSON TRANSLATE IMPORT PANEL */}
                {isAdmin && showReviewImportPanel && (
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4 shadow-sm animate-in fade-in slide-in-from-top duration-200">
                        <div>
                            <h3 className="font-extrabold text-slate-800 dark:text-white flex items-center gap-2 text-sm">
                                ⚙️ Nhập và Thêm Đặt câu bằng JSON (Admin)
                            </h3>
                            <p className="text-[11px] text-slate-500 mt-0.5">Dữ liệu dán vào sẽ được thêm nối tiếp vào danh sách câu hỏi hiện tại.</p>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-slate-500 uppercase block">Thêm Đặt câu (JSON)</label>
                                <button onClick={() => {
                                    setJsonInputTranslate(`[\n  {\n    "questionVi": "Câu tiếng Việt ở đây",\n    "hint": "Gợi ý",\n    "answers": ["Đáp án tiếng Nhật"]\n  }\n]`);
                                }} className="text-[10px] text-emerald-600 hover:underline">Copy mẫu</button>
                            </div>
                            <textarea value={jsonInputTranslate} onChange={e => setJsonInputTranslate(e.target.value)} rows={6} placeholder='[{"questionVi": "...", "answers": ["..."]}]'
                                className="w-full font-mono text-[11px] p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white outline-none resize-none focus:ring-2 focus:ring-emerald-500/25" />
                            <button onClick={() => handleReviewImportJson('translate')} disabled={importingReview || !jsonInputTranslate.trim()}
                                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg disabled:opacity-50">
                                Nhập thêm Đặt câu
                            </button>
                        </div>
                    </div>
                )}

                {/* ADMIN ADD QUIZ PANEL (MANUAL & JSON) */}
                {isAdmin && showAddQuizPanel && (
                    <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4 shadow-sm animate-in fade-in slide-in-from-top duration-200">
                        <div className="flex items-center justify-between border-b border-slate-250 dark:border-slate-700 pb-2.5">
                            <h3 className="font-extrabold text-slate-800 dark:text-white flex items-center gap-2 text-sm">
                                ⚙️ Thêm câu hỏi Trắc nghiệm (Admin)
                            </h3>
                            <div className="flex gap-1.5 p-0.5 bg-slate-200 dark:bg-slate-700 rounded-lg">
                                <button onClick={() => setActiveAddQuizTab('manual')}
                                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${activeAddQuizTab === 'manual' ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-750 dark:hover:text-slate-200'}`}>
                                    Nhập thủ công
                                </button>
                                <button onClick={() => setActiveAddQuizTab('json')}
                                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all ${activeAddQuizTab === 'json' ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-750 dark:hover:text-slate-200'}`}>
                                    Nhập bằng JSON
                                </button>
                            </div>
                        </div>

                        {activeAddQuizTab === 'manual' ? (
                            <div className="space-y-3 animate-fade-in">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Câu hỏi (Dùng ______ để điền chỗ trống)</label>
                                    <input value={manualQuizForm.question} onChange={e => setManualQuizForm(f => ({ ...f, question: e.target.value }))} placeholder="Ví dụ: 非常の______、このボタンを押してください。"
                                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/25" />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    {manualQuizForm.options.map((opt, oIdx) => (
                                        <div key={oIdx}>
                                            <label className="text-[10px] font-bold text-slate-400 uppercase">Lựa chọn {String.fromCharCode(65 + oIdx)}</label>
                                            <input value={opt} onChange={e => {
                                                const newOpts = [...manualQuizForm.options];
                                                newOpts[oIdx] = e.target.value;
                                                setManualQuizForm(f => ({ ...f, options: newOpts }));
                                            }} placeholder={`Lựa chọn ${oIdx + 1}`}
                                                className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/25" />
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Đáp án đúng</label>
                                        <select value={manualQuizForm.answer} onChange={e => setManualQuizForm(f => ({ ...f, answer: e.target.value }))}
                                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/25">
                                            <option value="">-- Chọn đáp án đúng --</option>
                                            {manualQuizForm.options.filter(Boolean).map((opt, oIdx) => (
                                                <option key={oIdx} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Giải thích (Explanation)</label>
                                        <input value={manualQuizForm.explanation} onChange={e => setManualQuizForm(f => ({ ...f, explanation: e.target.value }))} placeholder="Ví dụ: Cách dùng trang trọng của 際"
                                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/25" />
                                    </div>
                                </div>
                                <button onClick={handleReviewAddQuizManually} disabled={importingReview}
                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm">
                                    Thêm câu hỏi Trắc nghiệm
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2 animate-fade-in">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Trắc nghiệm JSON</label>
                                    <button onClick={() => {
                                        setJsonInputQuiz(`[\n  {\n    "question": "非常の______、このボタンを押してください。",\n    "options": ["際", "際に", "とき", "こと"],\n    "answer": "際",\n    "explanation": "Giải thích cấu trúc"\n  }\n]`);
                                    }} className="text-[10px] text-emerald-600 hover:underline">Copy mẫu</button>
                                </div>
                                <textarea value={jsonInputQuiz} onChange={e => setJsonInputQuiz(e.target.value)} rows={5} placeholder='[{"question": "...", "options": ["..."], "answer": "..."}]'
                                    className="w-full font-mono text-[11px] p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white outline-none resize-none focus:ring-2 focus:ring-emerald-500/25" />
                                <button onClick={() => { handleReviewImportJson('quiz'); setShowAddQuizPanel(false); }} disabled={importingReview || !jsonInputQuiz.trim()}
                                    className="w-full py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-all shadow-sm">
                                    Nhập câu hỏi từ JSON
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {exercises.length === 0 && quizzes.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-md">
                        <p className="text-slate-500 dark:text-slate-400">Không có bài tập ôn tập cho bài học này. {isAdmin ? 'Sử dụng các nút thêm ở trên để bắt đầu nhập câu hỏi.' : ''}</p>
                    </div>
                ) : (
                    <>
                        {/* TAB SELECTOR */}
                        <div className="flex gap-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-md">
                            {exercises.length > 0 && (
                                <button onClick={() => setActiveTab('translate')}
                                    className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${currentTab === 'translate' ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-850 dark:hover:text-slate-200'}`}>
                                    <ClipboardCheck className="w-4 h-4" /> Đặt câu ({exercises.length})
                                </button>
                            )}
                            {quizzes.length > 0 && (
                                <button onClick={() => setActiveTab('quiz')}
                                    className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${currentTab === 'quiz' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-850 dark:hover:text-slate-200'}`}>
                                    <Award className="w-4 h-4" /> Trắc nghiệm ({quizzes.length})
                                </button>
                            )}
                        </div>

                        {/* ĐẶT CÂU LAYOUT */}
                        {currentTab === 'translate' && exercises.length > 0 && (
                            <div className="space-y-5">
                                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                        Đọc câu tiếng Việt, dịch sang tiếng Nhật bằng cấu trúc ngữ pháp đã học. Nhấp "AI đánh giá" để xem điểm số và phân tích chi tiết.
                                    </p>
                                </div>

                                <div className="space-y-6">
                                    {exercises.map((ex, idx) => {
                                        const id = ex.id || `ex-${idx}`;
                                        const isEditing = editingReviewItem?.type === 'translate' && editingReviewItem?.index === idx;

                                        if (isEditing) {
                                            return (
                                                <div key={id} className="bg-slate-50 dark:bg-slate-900 border-2 border-emerald-400 dark:border-emerald-600 rounded-2xl p-5 space-y-3 animate-fade-in">
                                                    <h4 className="text-xs font-bold text-emerald-600 uppercase">Sửa câu hỏi {idx + 1}</h4>
                                                    <div>
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase">Câu hỏi tiếng Việt</label>
                                                        <input value={editReviewForm.questionVi} onChange={e => setEditReviewForm(f => ({ ...f, questionVi: e.target.value }))}
                                                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase">Gợi ý (Hint)</label>
                                                        <input value={editReviewForm.hint} onChange={e => setEditReviewForm(f => ({ ...f, hint: e.target.value }))}
                                                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Đáp án tiếng Nhật (Mỗi dòng một đáp án)</label>
                                                        <textarea value={editReviewForm.answersRaw} onChange={e => setEditReviewForm(f => ({ ...f, answersRaw: e.target.value }))} rows={3}
                                                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none font-mono text-slate-800 dark:text-white dark:border-slate-700" />
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => saveReviewInlineEdit('translate', idx)} className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1"><Save className="w-3.5 h-3.5" /> Lưu</button>
                                                        <button onClick={cancelReviewInlineEdit} className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs rounded-lg">Huỷ</button>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        const r = translateResults[id];
                                        const ai = aiResults[id];
                                        const isAiLoading = aiLoading[id];
                                        return (
                                            <div key={id} className={`group relative bg-white dark:bg-slate-800 border rounded-2xl p-5 transition-all duration-300 ${r === 'correct' ? 'border-emerald-500 dark:border-emerald-700/50' : r === 'incorrect' ? 'border-red-500 dark:border-red-700/50' : 'border-slate-200 dark:border-slate-700'}`}>
                                                {/* Admin Edit/Delete overlays */}
                                                {isAdmin && (
                                                    <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-90 hover:opacity-100 transition-opacity bg-slate-100/90 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm z-10">
                                                        <button onClick={() => startReviewInlineEdit('translate', idx, ex)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors" title="Chỉnh sửa"><Edit2 className="w-3.5 h-3.5" /></button>
                                                        <button onClick={() => deleteReviewQuestion('translate', idx)} className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-600 dark:text-rose-400 transition-colors" title="Xoá"><Trash2 className="w-3.5 h-3.5" /></button>
                                                    </div>
                                                )}

                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="w-8 h-8 flex items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-sm font-black">{idx + 1}</span>
                                                    {r === 'correct' && <CheckCircle className="w-5 h-5 text-emerald-500 mr-8" />}
                                                    {r === 'incorrect' && <X className="w-5 h-5 text-red-500 mr-8" />}
                                                </div>

                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Tiếng Việt</p>
                                                <p className="text-base font-bold text-slate-800 dark:text-white mb-1">{ex.questionVi}</p>

                                                {ex.hint && (
                                                    <button onClick={() => setShowTranslateHint(p => ({ ...p, [id]: !p[id] }))} className="flex items-center gap-1 text-xs text-amber-600 font-medium hover:underline mb-2">
                                                        <Lightbulb className="w-3.5 h-3.5" /> {showTranslateHint[id] ? 'Ẩn gợi ý' : 'Hiện gợi ý'}
                                                    </button>
                                                )}
                                                {showTranslateHint[id] && <div className="mb-3 px-3 py-2 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-lg text-xs text-amber-700 font-medium">💡 {ex.hint}</div>}

                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">Bản dịch của bạn (日本語)</p>
                                                <input type="text" value={translateAnswers[id] || ''} onChange={e => setTranslateAnswers(p => ({ ...p, [id]: e.target.value }))}
                                                    onKeyDown={e => { if (e.key === 'Enter') handleReviewAiCheck(id); }} placeholder="Gõ bản dịch tiếng Nhật..." disabled={r === 'correct'}
                                                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 font-medium" />

                                                {showTranslateAnswer[id] && (
                                                    <div className="mt-3 px-4 py-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
                                                        <p className="text-[10px] font-bold text-emerald-500 uppercase mb-1">Đáp án mẫu:</p>
                                                        {ex.answers?.map((a, i) => <p key={i} className="text-sm font-bold text-slate-800 dark:text-white">{a}</p>)}
                                                    </div>
                                                )}

                                                {/* AI feedback */}
                                                {ai && (
                                                    <div className={`mt-3 px-4 py-3.5 rounded-xl border transition-all ${ai.isCorrect ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200' : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-200'}`}>
                                                        <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-200/40 dark:border-slate-700/40">
                                                            <Bot className="w-4 h-4 text-emerald-500" />
                                                            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">AI Đánh Giá Chi Tiết</span>
                                                            <span className={`ml-auto text-sm font-black px-2 py-0.5 rounded-full ${ai.score >= 80 ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : ai.score >= 50 ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300' : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'}`}>{ai.score}/100</span>
                                                        </div>

                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">{ai.feedback}</p>

                                                        {ai.errors && ai.errors.length > 0 && (
                                                            <div className="mt-2.5">
                                                                <p className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-wider mb-1">Các lỗi sai phát hiện:</p>
                                                                <ul className="list-disc pl-4 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                                                                    {ai.errors.map((err, i) => <li key={i}>{err}</li>)}
                                                                </ul>
                                                            </div>
                                                        )}

                                                        {ai.correction && (
                                                            <div className="mt-2.5 pt-2 border-t border-slate-200/40 dark:border-slate-700/40">
                                                                <p className="text-[10px] font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider mb-0.5">Bản dịch gợi ý tốt nhất:</p>
                                                                <p className="text-sm font-bold text-slate-800 dark:text-white select-all">{ai.correction}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="flex flex-wrap items-center gap-2.5 mt-4">
                                                    <button onClick={() => handleReviewAiCheck(id)} disabled={!translateAnswers[id]?.trim() || isAiLoading}
                                                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-2 border-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-xl disabled:opacity-40 flex items-center gap-1.5 transition-all cursor-pointer select-none">
                                                        {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                                                        <span>AI đánh giá</span>
                                                        {!isAiLoading && <AiCostTag featureId="grammar_check" darkBg />}
                                                    </button>
                                                    <AiCreditPill featureId="grammar_check" compact />
                                                    <button onClick={() => setShowTranslateAnswer(p => ({ ...p, [id]: true }))}
                                                        className="px-4 py-2 bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-slate-50 dark:hover:bg-slate-750 active:translate-y-0.5 active:border-b-2 flex items-center gap-1.5 transition-all cursor-pointer select-none">
                                                        <Eye className="w-4 h-4" /> Xem đáp án
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TRẮC NGHIỆM LAYOUT */}
                        {currentTab === 'quiz' && quizzes.length > 0 && (
                            <div className="space-y-5">
                                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                        Chọn đáp án chính xác để hoàn thành câu dưới đây.
                                    </p>
                                </div>

                                <div className="space-y-6">
                                    {quizzes.map((quiz, qIdx) => {
                                        const isEditing = editingReviewItem?.type === 'quiz' && editingReviewItem?.index === qIdx;

                                        if (isEditing) {
                                            return (
                                                <div key={qIdx} className="bg-slate-50 dark:bg-slate-900 border-2 border-sky-400 dark:border-sky-600 rounded-2xl p-5 space-y-3 animate-fade-in">
                                                    <h4 className="text-xs font-bold text-sky-600 uppercase">Sửa câu hỏi trắc nghiệm {qIdx + 1}</h4>
                                                    <div>
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase">Câu hỏi (Dùng ______ để điền chỗ trống)</label>
                                                        <input value={editReviewForm.question} onChange={e => setEditReviewForm(f => ({ ...f, question: e.target.value }))}
                                                            className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700" />
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {editReviewForm.options.map((opt, oIdx) => (
                                                            <div key={oIdx}>
                                                                <label className="text-[10px] font-bold text-slate-400 uppercase">Lựa chọn {String.fromCharCode(65 + oIdx)}</label>
                                                                <input value={opt} onChange={e => {
                                                                    const newOpts = [...editReviewForm.options];
                                                                    newOpts[oIdx] = e.target.value;
                                                                    setEditReviewForm(f => ({ ...f, options: newOpts }));
                                                                }} className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Đáp án đúng</label>
                                                            <select value={editReviewForm.answer} onChange={e => setEditReviewForm(f => ({ ...f, answer: e.target.value }))}
                                                                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700">
                                                                <option value="">-- Chọn đáp án đúng --</option>
                                                                {editReviewForm.options.filter(Boolean).map((opt, oIdx) => (
                                                                    <option key={oIdx} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Giải thích (Explanation)</label>
                                                            <input value={editReviewForm.explanation} onChange={e => setEditReviewForm(f => ({ ...f, explanation: e.target.value }))}
                                                                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg text-sm outline-none text-slate-800 dark:text-white dark:border-slate-700" />
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => saveReviewInlineEdit('quiz', qIdx)} className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1"><Save className="w-3.5 h-3.5" /> Lưu</button>
                                                        <button onClick={cancelReviewInlineEdit} className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs rounded-lg">Huỷ</button>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        const selected = quizAnswers[qIdx];
                                        const isAnswered = selected !== undefined;
                                        const isCorrect = selected === quiz.answer;

                                        return (
                                            <div key={qIdx} className={`group relative bg-white dark:bg-slate-800 border rounded-2xl p-5 transition-all duration-300 ${isAnswered ? (isCorrect ? 'border-emerald-500 dark:border-emerald-700/50 shadow-sm' : 'border-red-500 dark:border-red-700/50') : 'border-slate-200 dark:border-slate-700'}`}>
                                                {/* Admin Edit/Delete overlays */}
                                                {isAdmin && (
                                                    <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-90 hover:opacity-100 transition-opacity bg-slate-100/90 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm z-10">
                                                        <button onClick={() => startReviewInlineEdit('quiz', qIdx, quiz)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors" title="Chỉnh sửa"><Edit2 className="w-3.5 h-3.5" /></button>
                                                        <button onClick={() => deleteReviewQuestion('quiz', qIdx)} className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-600 dark:text-rose-400 transition-colors" title="Xoá"><Trash2 className="w-3.5 h-3.5" /></button>
                                                    </div>
                                                )}

                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="w-8 h-8 flex items-center justify-center rounded-full bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 text-sm font-black">{qIdx + 1}</span>
                                                    {isAnswered && (
                                                        isCorrect ? (
                                                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1 rounded-lg mr-8">Chính xác</span>
                                                        ) : (
                                                            <span className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-900/20 px-2.5 py-1 rounded-lg mr-8">Chưa đúng</span>
                                                        )
                                                    )}
                                                </div>

                                                <p className="text-lg font-bold text-slate-800 dark:text-white mb-4 leading-relaxed">{quiz.question}</p>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    {quiz.options.map((opt, optIdx) => {
                                                        const optionLetter = String.fromCharCode(65 + optIdx);
                                                        const isSelectedOpt = selected === opt;
                                                        const isCorrectOpt = quiz.answer === opt;

                                                        let btnClass = "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 cursor-pointer";
                                                        let iconBg = "bg-slate-100 dark:bg-slate-700 text-slate-500";

                                                        if (isAnswered) {
                                                            if (isCorrectOpt) {
                                                                btnClass = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 font-extrabold ring-2 ring-emerald-500/20 cursor-default";
                                                                iconBg = "bg-emerald-500 text-white";
                                                            } else if (isSelectedOpt) {
                                                                btnClass = "border-red-500 bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 font-extrabold ring-2 ring-red-500/20 cursor-default";
                                                                iconBg = "bg-red-500 text-white";
                                                            } else {
                                                                btnClass = "opacity-50 border-slate-200 dark:border-slate-700 text-slate-400 cursor-default";
                                                            }
                                                        }

                                                        return (
                                                            <div key={optIdx} onClick={() => { if (!isAnswered) handleReviewSelectQuiz(qIdx, opt, quiz); }}
                                                                className={`flex items-center gap-3 p-3.5 border rounded-xl text-left text-sm transition-all duration-200 ${btnClass}`}>
                                                                <span className={`w-6 h-6 flex items-center justify-center rounded-lg text-xs font-black shrink-0 select-none ${iconBg}`}>{optionLetter}</span>
                                                                <span className="font-medium">{opt}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {quiz.explanation && isAnswered && (
                                                    <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-400 leading-relaxed animate-fade-in">
                                                        💡 <strong>Giải thích:</strong> {quiz.explanation}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* PROGRESS BAR */}
                        <div className="sticky bottom-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3 shadow-xl flex items-center justify-between z-10 animate-fade-in">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <span className="text-xs font-bold text-slate-500 shrink-0">Tiến độ</span>
                                <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-750 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs font-bold text-emerald-600 shrink-0">{pct}%</span>
                            </div>
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 ml-4">{completedCount} / {totalInTab}</span>
                        </div>
                    </>
                )}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full pb-8">
            <TopTabBar tabs={GRAMMAR_TABS} />
            <div className="max-w-6xl mx-auto space-y-6 animate-fade-in px-4 sm:px-6 md:px-8 mt-4">
                {/* Header Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-xs">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <button
                            onClick={() => navigate(`/grammar/textbook/${textbookId}`)}
                            className="flex items-center justify-center w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 active:translate-y-0.5 active:border-b-2 transition-all shadow-xs shrink-0 mt-0.5 cursor-pointer"
                            title="Quay lại danh sách bài học"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                {(textbook.levels || []).map(lvl => (
                                    <span key={lvl} className="px-2.5 py-0.5 text-[10px] font-black rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                                        {lvl}
                                    </span>
                                ))}
                                {lesson.sectionLabel && (
                                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                        {lesson.sectionLabel}
                                    </span>
                                )}
                            </div>
                            <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                                {lesson.title}
                            </h1>
                            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                                {lesson.meaning ? `${lesson.meaning} • ` : ''}{points.length} mẫu ngữ pháp
                            </p>
                        </div>
                    </div>

                    {isAdmin && (
                        <div className="flex flex-wrap gap-2 shrink-0 sm:self-center">
                            <button
                                onClick={handleBatchStandardizeCurrentLesson}
                                disabled={isStandardizingLesson || points.length === 0}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-500 active:translate-y-0.5 active:border-b-0 border-b-2 border-teal-800 text-white text-xs font-black rounded-xl transition-all cursor-pointer disabled:opacity-50 select-none"
                                title="Dùng AI chuẩn hóa toàn bộ công thức và giải thích cho bài học này"
                            >
                                {isStandardizingLesson ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5 text-amber-300" />}
                                <span>{isStandardizingLesson ? 'Đang chuẩn hóa...' : `AI Chuẩn hóa bài (${points.length})`}</span>
                            </button>
                            <button onClick={openMasterBankModal}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-2 border-emerald-700 text-white text-xs font-black rounded-xl transition-all cursor-pointer select-none">
                                <ListPlus className="w-3.5 h-3.5" /> Kho Ngữ Pháp
                            </button>
                            <button onClick={() => { setShowAdd(true); setShowJsonImport(false); setEditId(null); setForm(EMPTY_FORM); }}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-2 border-sky-700 text-white text-xs font-black rounded-xl transition-all cursor-pointer select-none">
                                <Plus className="w-3.5 h-3.5" /> Thêm mẫu ngữ pháp
                            </button>
                            <button onClick={() => { setShowJsonImport(true); setShowAdd(false); setImportError(''); setImportSuccess(''); }}
                                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer">
                                <FileJson className="w-3.5 h-3.5 text-emerald-500" /> Nhập bằng JSON
                            </button>
                        </div>
                    )}
                </div>

            {showAdd && isAdmin && (
                <div className="bg-white dark:bg-slate-800 border border-slate-250 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm w-full">
                    <h3 className="font-bold text-slate-800 dark:text-white text-lg">{editId ? 'Sửa ngữ pháp' : 'Thêm ngữ pháp'}</h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Mẫu ngữ pháp</label>
                            <input placeholder="Mẫu (VD: 〜際(に))" value={form.pattern} onChange={e => setForm(f => ({ ...f, pattern: e.target.value }))}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Dịch ngữ pháp (Nghĩa ngắn)</label>
                            <input placeholder="Dịch ngữ pháp (VD: Nhân dịp / Khi)" value={form.meaningShort} onChange={e => setForm(f => ({ ...f, meaningShort: e.target.value }))}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Ý nghĩa ngữ pháp</label>
                            <input placeholder="Ý nghĩa ngữ pháp" value={form.meaning} onChange={e => setForm(f => ({ ...f, meaning: e.target.value }))}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold" />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Giải thích chi tiết (GIẢI THÍCH)</label>
                        <textarea placeholder="Giải thích chi tiết..." value={form.meaningFull} onChange={e => setForm(f => ({ ...f, meaningFull: e.target.value }))} rows={2}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none resize-none" />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Cấu trúc (dùng + ngăn cách, *đọc highlight): VD: V-た + *際(ni) + N-no</label>
                        <input value={form.structureRaw} onChange={e => setForm(f => ({ ...f, structureRaw: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-mono" />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Lưu ý (mỗi dòng 1 lưu ý)</label>
                        <textarea value={form.tipsRaw} onChange={e => setForm(f => ({ ...f, tipsRaw: e.target.value }))} rows={3}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none resize-none" />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Ví dụ (dòng lẻ: tiếng Nhật, dòng chẵn: tiếng Việt)</label>
                        <textarea value={form.examplesRaw} onChange={e => setForm(f => ({ ...f, examplesRaw: e.target.value }))} rows={4}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none resize-none font-sans" />
                    </div>

                    {/* Zen Visual Grammar Card integrated directly */}
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-6 mt-6 space-y-4 w-full">
                        <h3 className="text-base font-bold text-slate-855 dark:text-white flex items-center gap-2">
                            <Layers className="w-5 h-5 text-emerald-500" /> Giao diện trực quan (Zen Visual Grammar)
                        </h3>

                        <div className="grid grid-cols-1 gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 w-full">

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Đường dẫn ảnh minh hoạ</label>
                                <input
                                    value={form.visual.image}
                                    onChange={e => setForm(f => ({ ...f, visual: { ...f.visual, image: e.target.value } }))}
                                    placeholder="VD: /images/grammar/ageku_miss.png hoặc URL"
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none text-slate-800 dark:text-white"
                                />
                            </div>

                            {/* Image Paste/Drop zone */}
                            <div
                                onPaste={handleImagePasteOrDrop}
                                onDrop={handleImagePasteOrDrop}
                                onDragOver={e => e.preventDefault()}
                                className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-800/40 transition-colors relative"
                            >
                                {uploadingState ? (
                                    <p className="text-xs text-emerald-500 font-bold animate-pulse py-4">Đang tải ảnh lên...</p>
                                ) : (
                                    <div className="space-y-2">
                                        <p className="text-xs text-slate-500 font-bold">Bấm vào đây rồi dán ảnh (Ctrl+V) hoặc kéo thả file để tải lên</p>
                                        {form.visual.image && (
                                            <img src={form.visual.image} alt="preview" className="max-h-24 mx-auto object-contain rounded border border-slate-200 shadow-sm" />
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Nghĩa tiếng Việt giải thích cho ảnh</label>
                                <textarea
                                    value={form.visual.descriptionVi}
                                    onChange={e => setForm(f => ({ ...f, visual: { ...f.visual, descriptionVi: e.target.value } }))}
                                    placeholder="VD: Sau một hồi chạy thục mạng, cuối cùng tôi lại bị lỡ chuyến xe buýt."
                                    rows={2}
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none resize-none text-slate-800 dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Câu tiếng Nhật minh hoạ</label>
                                <input
                                    value={form.visual.sentenceJa}
                                    onChange={e => setForm(f => ({ ...f, visual: { ...f.visual, sentenceJa: e.target.value } }))}
                                    placeholder="VD: 必死で走ったあげく、バスに乗り遅れてしまった。"
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none font-bold text-slate-800 dark:text-white"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2 shrink-0">
                        <button onClick={handleSave} disabled={saving || !form.pattern} className="px-5 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl disabled:opacity-50 flex items-center gap-1.5 shadow-sm transition-all hover:bg-emerald-700"><Save className="w-4 h-4" /> Lưu ngữ pháp</button>
                        <button onClick={() => setShowAdd(false)} className="px-5 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-bold rounded-xl transition-all hover:bg-slate-200 dark:hover:bg-slate-600">Huỷ</button>
                    </div>
                </div>
            )}

            {/* Admin: JSON Import Panel */}
            {showJsonImport && isAdmin && (
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4 shadow-sm w-full">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <FileJson className="w-5 h-5 text-emerald-500" /> Nhập cấu trúc Ngữ pháp hàng loạt từ JSON
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                            <button onClick={handleCopyAiPrompt} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-xl transition-all border border-amber-200 dark:border-amber-900/40 shadow-sm cursor-pointer">
                                {promptCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-amber-500" />}
                                {promptCopied ? 'Đã copy Prompt!' : 'Copy Prompt AI'}
                            </button>
                            <button onClick={() => handleCopySample()} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-600 dark:text-slate-300 hover:text-emerald-600 text-xs font-bold rounded-xl transition-all border border-slate-200 dark:border-slate-700 shadow-sm">
                                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                                {copied ? 'Đã copy mẫu!' : 'Copy JSON mẫu'}
                            </button>
                        </div>
                    </div>

                    {/* AI Prompt & Symbol Guide Drawer */}
                    <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 text-xs space-y-3">
                        <div className="flex items-center justify-between cursor-pointer select-none" onClick={() => setShowAiPromptGuide(!showAiPromptGuide)}>
                            <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                <Cpu className="w-4 h-4 text-emerald-500 shrink-0" />
                                Hướng dẫn Prompt AI (ChatGPT/Claude/Gemini) & Quy chuẩn ký hiệu ngữ pháp
                            </span>
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0">
                                {showAiPromptGuide ? 'Thu gọn ▲' : 'Xem chi tiết ▼'}
                            </span>
                        </div>

                        {showAiPromptGuide && (
                            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700/50 animate-fade-in">
                                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                                    Sao chép <strong>Prompt AI</strong> bên dưới rồi dán vào AI để AI tự động soạn đúng quy chuẩn ký hiệu (<code>N</code>, <code>いA</code>, <code>なA</code>, <code>V-る</code>, <code>V-て</code>, <code>/</code> tách hàng dọc):
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                    <div><strong>N</strong>: Danh từ</div>
                                    <div><strong>いA</strong>: Tính từ i</div>
                                    <div><strong>なA</strong>: Tính từ na</div>
                                    <div><strong>V-る</strong>: Thể từ điển</div>
                                    <div><strong>V-ます</strong>: Thể Masu</div>
                                    <div><strong>V-て</strong>: Thể Te</div>
                                    <div><strong>V-た</strong>: Thể Ta</div>
                                    <div><strong>V-ない</strong>: Thể Phủ định</div>
                                    <div><strong>V-Pl / Pl</strong>: Thông thường</div>
                                    <div><strong>V-できる</strong>: Khả năng</div>
                                    <div><strong>V-られる</strong>: Bị động</div>
                                    <div><strong>/</strong>: Tách hàng dọc</div>
                                </div>

                                <div className="relative group">
                                    <pre className="font-mono text-[11px] bg-slate-900 text-slate-200 p-3.5 rounded-xl overflow-x-auto max-h-56 whitespace-pre-wrap leading-relaxed border border-slate-800 select-all">
                                        {AI_SYSTEM_PROMPT}
                                    </pre>
                                    <button onClick={handleCopyAiPrompt} className="absolute top-2.5 right-2.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg shadow-md transition-all flex items-center gap-1 cursor-pointer">
                                        {promptCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                        {promptCopied ? 'Đã copy!' : 'Sao chép Prompt'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* AI Raw Text Conversion Box */}
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="font-bold text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                                1. Dán văn bản / ghi chú thô vào đây (AI tích hợp sẵn sẽ tự động chuẩn hóa sang JSON):
                            </label>
                        </div>
                        <textarea
                            placeholder="Dán bất kỳ ghi chú, bài học hoặc văn bản thô nào về ngữ pháp vào đây..."
                            value={rawAiInput}
                            onChange={e => setRawAiInput(e.target.value)}
                            rows={3}
                            className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-emerald-500 font-sans text-slate-800 dark:text-white"
                        />
                        <button
                            onClick={handleAiGenerateJson}
                            disabled={aiGenerating || !rawAiInput.trim()}
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
                            {aiGenerating ? 'AI đang phân tích & tự động tạo JSON chuẩn...' : 'Tự động tạo JSON chuẩn từ văn bản thô (Bằng AI)'}
                        </button>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed font-bold">
                        2. Kiểm tra hoặc chỉnh sửa chuỗi JSON bên dưới rồi nhấn <strong>"Nhập ngữ pháp"</strong>:
                    </p>

                    <textarea placeholder="Chuỗi JSON ngữ pháp chuẩn sẽ xuất hiện ở đây sau khi bấm tạo bằng AI hoặc tự dán..." value={jsonText} onChange={e => setJsonText(e.target.value)} rows={8}
                        className="w-full font-mono text-xs px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white outline-none resize-y" />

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
                            {saving ? 'Đang nhập...' : 'Nhập ngữ pháp'}
                        </button>
                        <button onClick={() => setShowJsonImport(false)} className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600">
                            Huỷ
                        </button>
                    </div>
                </div>
            )}

            {points.length === 0 && <p className="text-center text-slate-400 py-12">{t('grammar.emptyGrammarList', 'Chưa có mẫu ngữ pháp nào.')} {isAdmin ? 'Nhấn "Thêm mẫu ngữ pháp" hoặc "Nhập bằng JSON" để bắt đầu.' : ''}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 w-full">
                {points.map(gp => {
                    const isBookmarked = userGrammarSRS.has(gp.id);
                    return (
                        <div key={gp.id} className="group relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 transition-all duration-200 min-w-0 flex flex-col justify-between">
                            <button onClick={() => navigate(`/grammar/detail/${gp.id}?tb=${textbookId}&ls=${lessonId}`)} className="w-full text-left cursor-pointer">
                                <div className="flex items-start justify-between gap-2 pr-24">
                                    <h3 className="text-lg sm:text-xl font-bold text-[#1d70b8] dark:text-sky-400 font-japanese leading-snug group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors">
                                        {gp.pattern}
                                    </h3>
                                </div>
                                {(gp.meaningShort || gp.meaning) && (
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed line-clamp-2">
                                        {gp.meaningShort || gp.meaning}
                                    </p>
                                )}
                            </button>
                            <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <button onClick={() => navigate(`/grammar/practice/${gp.id}?tb=${textbookId}&ls=${lessonId}`)}
                                        className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1d70b8] dark:bg-blue-950/40 dark:text-sky-300 dark:hover:bg-blue-900/50 rounded-lg transition-colors border border-blue-200/60 dark:border-blue-800/50 cursor-pointer shadow-2xs"
                                        title="Làm bài tập trắc nghiệm & đặt câu">
                                        <PenTool className="w-3 h-3" /> {t('grammar.practice', 'Luyện tập')}
                                    </button>
                                    {isAdmin && (
                                        <>
                                            <button onClick={() => navigate(`/grammar/practice/${gp.id}?tb=${textbookId}&ls=${lessonId}&add=translate`)}
                                                className="flex items-center gap-1 text-[11px] font-bold px-2 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer">
                                                <Plus className="w-3 h-3 text-emerald-500" /> Đặt câu
                                            </button>
                                            <button onClick={() => navigate(`/grammar/practice/${gp.id}?tb=${textbookId}&ls=${lessonId}&add=quiz`)}
                                                className="flex items-center gap-1 text-[11px] font-bold px-2 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer">
                                                <Plus className="w-3 h-3 text-emerald-500" /> Trắc nghiệm
                                            </button>
                                        </>
                                    )}
                                </div>
                                <button onClick={() => navigate(`/grammar/detail/${gp.id}?tb=${textbookId}&ls=${lessonId}`)}
                                    className="w-7 h-7 rounded-full bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-400 hover:text-[#1d70b8] dark:hover:text-sky-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    title={t('grammar.viewDetails', 'Xem chi tiết')}>
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10">
                                <button
                                    onClick={(e) => toggleBookmark(e, gp)}
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer border-2 border-b-3 active:translate-y-0.5 active:border-b-2 ${
                                        isBookmarked
                                            ? 'bg-rose-500 border-rose-700 text-white shadow-xs'
                                            : 'bg-white/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:border-rose-300'
                                    }`}
                                    title={isBookmarked ? "Đã lưu ôn tập SRS (Bấm để xóa)" : "Thêm vào ôn tập SRS"}
                                >
                                    <Heart className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-white text-white' : 'stroke-[2.5]'}`} />
                                </button>
                                {isAdmin && (
                                    <>
                                        <button onClick={() => handleEdit(gp)} className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/40 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all cursor-pointer" title="Chỉnh sửa"><Edit2 className="w-3.5 h-3.5" /></button>
                                        <button onClick={async () => {
                                            const confirmed = window.showConfirm
                                                ? await window.showConfirm(`Bạn có chắc muốn xóa mẫu ngữ pháp "${gp.pattern}"?`, { type: 'danger', confirmText: 'Xóa ngay' })
                                                : window.confirm(`Bạn có chắc muốn xóa mẫu ngữ pháp "${gp.pattern}"?`);
                                            if (confirmed) {
                                                const ok = await deleteGrammarPoint(textbookId, lessonId, gp.id);
                                                if (ok) showToast(`Đã xóa "${gp.pattern}"`, 'success');
                                            }
                                        }} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-all cursor-pointer" title="Xóa ngữ pháp"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Master Grammar Bank Selection Modal (Admin) */}
            {showMasterBankModal && (
                <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-3xl w-full shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 shrink-0">
                            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                                <BookOpen className="w-6 h-6" />
                                <h3 className="text-lg font-black text-slate-800 dark:text-white">
                                    {t('grammar.selectFromMaster', 'Chọn Ngữ Pháp từ Kho Gốc')}
                                </h3>
                            </div>
                            <button onClick={() => setShowMasterBankModal(false)} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Filter & Search Controls */}
                        <div className="flex flex-col md:flex-row items-center gap-3 shrink-0">
                            <div className="relative flex-1 w-full">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={masterSearchQuery}
                                    onChange={(e) => setMasterSearchQuery(e.target.value)}
                                    placeholder={t('grammar.searchMasterPlaceholder', 'Tìm mẫu câu, dịch nghĩa...')}
                                    className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-white"
                                />
                            </div>
                            <div className="flex gap-1">
                                {['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => (
                                    <button
                                        key={lvl}
                                        onClick={() => setMasterLevelFilter(lvl)}
                                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                                            masterLevelFilter === lvl
                                                ? 'bg-emerald-600 text-white shadow-sm'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        {lvl}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* List of Master Grammar Points with Checkboxes */}
                        <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                            {loadingMasterBank ? (
                                <div className="p-12 text-center text-slate-400 text-xs font-bold flex items-center justify-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin" /> Đang tải Kho Ngữ Pháp Gốc...
                                </div>
                            ) : masterPointsList.length > 0 ? (
                                masterPointsList
                                    .filter(mp => {
                                        const lvlMatch = masterLevelFilter === 'ALL' || (mp.level || '').toUpperCase() === masterLevelFilter;
                                        const query = masterSearchQuery.trim().toLowerCase();
                                        const queryMatch = !query || 
                                            (mp.pattern && mp.pattern.toLowerCase().includes(query)) ||
                                            (mp.meaningShort && mp.meaningShort.toLowerCase().includes(query)) ||
                                            (mp.meaning && mp.meaning.toLowerCase().includes(query));
                                        return lvlMatch && queryMatch;
                                    })
                                    .map(mp => {
                                        const isSelected = selectedMasterIds.has(mp.id);
                                        return (
                                            <div
                                                key={mp.id}
                                                onClick={() => {
                                                    setSelectedMasterIds(prev => {
                                                        const next = new Set(prev);
                                                        if (next.has(mp.id)) next.delete(mp.id);
                                                        else next.add(mp.id);
                                                        return next;
                                                    });
                                                }}
                                                className={`p-3.5 border rounded-2xl flex items-center justify-between cursor-pointer transition-all ${
                                                    isSelected
                                                        ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/30'
                                                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all ${
                                                        isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
                                                    }`}>
                                                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-slate-800 dark:text-white text-sm font-japanese">{mp.pattern}</span>
                                                            {mp.level && (
                                                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                                                                    {mp.level}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{mp.meaningShort || mp.meaning}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                            ) : (
                                <div className="p-8 text-center text-slate-400 text-xs font-bold">
                                    Chưa có ngữ pháp nào trong Kho Gốc. Bạn có thể Import JSON ở Màn hình Tra cứu!
                                </div>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 shrink-0">
                            <span className="text-xs text-slate-500 font-bold">
                                Đã chọn <strong className="text-emerald-600 font-mono text-sm">{selectedMasterIds.size}</strong> mục
                            </span>
                            <div className="flex gap-2">
                                <button onClick={() => setShowMasterBankModal(false)} className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl">
                                    Hủy
                                </button>
                                <button
                                    onClick={handleAssignMasterPoints}
                                    disabled={assigningMasterPoints}
                                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl flex items-center gap-2 shadow-md disabled:opacity-50 transition-all cursor-pointer"
                                >
                                    {assigningMasterPoints ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListPlus className="w-4 h-4" />}
                                    <span>{t('grammar.attachToLesson', 'Gắn vào bài học này')}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </div>
    );
};

export default GrammarPointsScreen;

