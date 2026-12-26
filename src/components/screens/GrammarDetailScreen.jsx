import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft, Play, Lightbulb, PenTool, Layers, Settings, Save, Trash2, Plus, X,
    Volume2, HelpCircle, AlertCircle, Bookmark, ChevronLeft, ChevronRight, Wand2, MessageSquare, Clock, CheckCircle, BookOpen, Heart
} from 'lucide-react';
import { fetchGrammarPointById, updateGrammarPoint, subscribeGrammarPoints, deleteGrammarPoint, updateCachedUserGrammarSrs, subscribeGrammarSrs } from '../../utils/grammarService';
import { mergeSavedGrammarOverride } from '../../utils/grammarNotebookService';
import { speakExampleSentence } from '../../utils/audio';
import { showToast } from '../../utils/toast';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, db, appId } from '../../config/firebase';
import { doc, setDoc, deleteDoc, increment } from 'firebase/firestore';
import { getSafeLocalDateString } from '../../utils/streakHelper';
import { getAuth } from 'firebase/auth';
import { recordRecentGrammar } from '../../utils/grammarHistory';
import { TopTabBar } from '../ui';
import { GRAMMAR_TABS } from '../../config/tabs';
import MaziiStructureCard from '../grammar/MaziiStructureCard';
import MaziiExampleItem from '../grammar/MaziiExampleItem';
import MaziiSectionRow from '../grammar/MaziiSectionRow';
import MentalModelCard from '../grammar/MentalModelCard';
import NuanceComparisonCard from '../grammar/NuanceComparisonCard';
import CultureNoteCard from '../grammar/CultureNoteCard';
import RealDialogueCard from '../grammar/RealDialogueCard';
import InteractiveDrillCard from '../grammar/InteractiveDrillCard';
import QuickSummaryTable from '../grammar/QuickSummaryTable';
import GrammarNuanceMindmapCard from '../grammar/GrammarNuanceMindmapCard';
import { findDeepGrammarForPattern, parseDeepSections, findNuancesForPattern } from '../../utils/deepGrammarHelper';
import { aiStandardizeGrammarStructure } from '../../services/ai/grammarAiService';
import { useLanguage } from '../../context/LanguageContext';

// Fallback illustration data for ~あげく
const FALLBACK_VISUAL = {
    active: true,
    title: "Học Ngữ pháp Trực quan Zen",
    imageLabel: "KẾT QUẢ ĐÁNG TIẾC",
    image: "/images/grammar/ageku_miss.png",
    descriptionVi: "Sau một hồi chạy thục mạng, cuối cùng tôi lại bị lỡ chuyến xe buýt.",
    sentenceJa: "必死で走ったあげく、バスに乗り遅れてしまった。",
    sentenceJaUnderline: "あげく"
};

const FALLBACK_TIPS = [
    { text: "Thường đi kèm với kết quả tiêu cực, đáng tiếc. Không dùng cho những kết quả tốt hoặc hành động trung tính bình thường." }
];

const FALLBACK_EXAMPLES = [
    { ja: "けんかのあげく、私たちは口をきかなくなりました。", vi: "Sau nhiều lần cãi vã, chúng tôi đã không còn nói chuyện với nhau nữa." },
    { ja: "散々迷ったあげく、何も買わずに店を出た。", vi: "Sau một hồi phân vân mãi, cuối cùng tôi đã rời cửa hàng mà không mua gì cả." }
];

const GrammarDetailScreen = ({ isAdmin, profile = null }) => {
    const { t } = useLanguage();
    const { grammarId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [rawGp, setGp] = useState(null);
    const [userSrsOverride, setUserSrsOverride] = useState(null);
    const gp = useMemo(() => {
        if (rawGp) return mergeSavedGrammarOverride(rawGp, userSrsOverride);
        if (userSrsOverride?.pattern) return mergeSavedGrammarOverride(null, { ...userSrsOverride, id: grammarId });
        return null;
    }, [rawGp, userSrsOverride, grammarId]);
    const [points, setPoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCompletionModal, setShowCompletionModal] = useState(false);
    const tb = searchParams.get('tb');
    const ls = searchParams.get('ls');

    // Image uploading state for single visual
    const [uploadingState, setUploadingState] = useState(false);

    // Admin editing states
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({
        pattern: '',
        meaningShort: '',
        meaning: '',
        meaningFull: '',
        structureRaw: '',
        tips: [],
        examples: [],
        visual: {
            title: '',
            imageLabel: '',
            image: '',
            sentenceJa: '',
            sentenceJaUnderline: '',
            descriptionVi: ''
        }
    });
    const [saving, setSaving] = useState(false);
    const [isStandardizing, setIsStandardizing] = useState(false);
    const [deepSections, setDeepSections] = useState(null);
    const [nuanceNodes, setNuanceNodes] = useState([]);

    const auth = getAuth();
    const userId = auth?.currentUser?.uid;
    const [isBookmarked, setIsBookmarked] = useState(false);

    useEffect(() => {
        if (!userId || !grammarId) {
            setIsBookmarked(false);
            setUserSrsOverride(null);
            return;
        }
        const unsub = subscribeGrammarSrs(userId, (freshSrs) => {
            const srsEntry = freshSrs?.[grammarId] || null;
            setIsBookmarked(Boolean(srsEntry));
            setUserSrsOverride(srsEntry);
        });
        return () => unsub?.();
    }, [userId, grammarId]);

    const handleToggleBookmark = async () => {
        if (!userId) {
            showToast('Vui lòng đăng nhập để lưu cấu trúc ngữ pháp', 'error');
            return;
        }
        if (!gp) return;

        const nextState = !isBookmarked;
        setIsBookmarked(nextState);
        showToast(
            nextState
                ? `Đã thêm "${gp.pattern}" vào danh sách ôn tập SRS`
                : `Đã xóa "${gp.pattern}" khỏi danh sách ôn tập SRS`,
            nextState ? 'success' : 'info'
        );

        try {
            const srsDocRef = doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, gp.id);
            if (nextState) {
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
                await setDoc(srsDocRef, newSrs, { merge: true });
                updateCachedUserGrammarSrs(userId, gp.id, newSrs);

                const today = getSafeLocalDateString();
                await setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, today), {
                    newGrammarAdded: increment(1)
                }, { merge: true }).catch(() => {});
            } else {
                await deleteDoc(srsDocRef);
                updateCachedUserGrammarSrs(userId, gp.id, null);
            }
        } catch (err) {
            console.error('Error toggling grammar SRS bookmark:', err);
            setIsBookmarked(!nextState);
            showToast('Lỗi khi lưu vào SRS', 'error');
        }
    };

    useEffect(() => {
        let isMounted = true;
        setGp(null);
        setLoading(true);

        const safetyTimer = setTimeout(() => {
            if (isMounted) {
                setLoading(false);
            }
        }, 2500);

        (async () => {
            try {
                const data = await fetchGrammarPointById(grammarId, tb, ls);
                if (!isMounted) return;
                setGp(data);
                setLoading(false);
                clearTimeout(safetyTimer);

                if (data?.id) {
                    const uid = getAuth().currentUser?.uid;
                    if (uid) {
                        recordRecentGrammar(uid, data.id);
                    }
                }

                // Load deep grammar breakdown & mindmap nuances if pattern exists
                if (data?.pattern) {
                    const deepObj = await findDeepGrammarForPattern(data.pattern);
                    if (!isMounted) return;
                    if (deepObj) {
                        setDeepSections(parseDeepSections(deepObj));
                    } else {
                        setDeepSections(null);
                    }

                    const nuances = await findNuancesForPattern(data.pattern);
                    if (!isMounted) return;
                    setNuanceNodes(nuances || []);
                } else {
                    if (isMounted) {
                        setDeepSections(null);
                        setNuanceNodes([]);
                    }
                }
            } catch (err) {
                console.error("Error loading grammar detail:", err);
                if (isMounted) setLoading(false);
            } finally {
                clearTimeout(safetyTimer);
            }
        })();

        return () => {
            isMounted = false;
            clearTimeout(safetyTimer);
        };
    }, [grammarId, tb, ls]);


    // Fetch sibling points to calculate indexes and next/prev
    useEffect(() => {
        if (tb && ls) {
            const unsub = subscribeGrammarPoints(tb, ls, setPoints, isAdmin || true);
            return () => unsub?.();
        }
    }, [tb, ls, isAdmin]);

    const from = searchParams.get('from');
    let backUrl = '/grammar';
    if (from === 'list') {
        const listParams = new URLSearchParams();
        searchParams.forEach((value, key) => {
            if (key !== 'tb' && key !== 'ls' && key !== 'from') {
                listParams.set(key, value);
            }
        });
        const queryStr = listParams.toString();
        backUrl = `/grammar/list${queryStr ? `?${queryStr}` : ''}`;
    } else if (from === 'saved') {
        backUrl = '/grammar/saved';
    } else if (tb && ls) {
        backUrl = `/grammar/textbook/${tb}/lesson/${ls}`;
    }

    useEffect(() => {
        if (gp && profile) {
            const userIsAdmin = profile?.email && ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'].includes(profile.email);
            const isLocked = gp.lesson?.isPremium && !userIsAdmin && !profile?.isPremiumUnlocked && !(profile?.unlockedSpecializedPackages || []).includes('grammar_zen');
            if (isLocked) {
                navigate(backUrl);
            }
        }
    }, [gp, profile, backUrl, navigate]);

    // Populate edit form when edit mode is toggled or gp changes
    useEffect(() => {
        if (gp) {
            setEditForm({
                pattern: gp.pattern || '',
                meaningShort: gp.meaningShort || '',
                meaning: gp.meaning || '',
                meaningFull: gp.meaningFull || '',
                structureRaw: gp.structureRaw || (gp.connection ? gp.connection.join('\n') : (gp.structure ? (Array.isArray(gp.structure) ? gp.structure.map(s => s.text || s).join(' + ') : gp.structure) : '')),
                tips: gp.tips ? [...gp.tips] : [],
                examples: gp.examples ? [...gp.examples] : [],
                visual: gp.visual ? {
                    title: gp.visual.title || '',
                    imageLabel: gp.visual.imageLabel || '',
                    image: gp.visual.image || gp.visual.leftImage || '',
                    sentenceJa: gp.visual.sentenceJa || '',
                    sentenceJaUnderline: gp.visual.sentenceJaUnderline || '',
                    descriptionVi: gp.visual.descriptionVi || ''
                } : {
                    title: '',
                    imageLabel: '',
                    image: '',
                    sentenceJa: '',
                    sentenceJaUnderline: '',
                    descriptionVi: ''
                }
            });
        }
    }, [gp, isEditing]);

    // Reconstruct the structure formula lines cleanly for Mazii display
    const structureLines = useMemo(() => {
        if (!gp) return [];
        const cleanLines = (arrOrStr) => {
            if (!arrOrStr) return [];
            if (Array.isArray(arrOrStr)) {
                return arrOrStr
                    .map(item => typeof item === 'string' ? item : item?.text || '')
                    .map(s => s.trim())
                    .filter(Boolean);
            }
            if (typeof arrOrStr === 'string') {
                return arrOrStr.split(/\n+/).map(s => s.trim()).filter(Boolean);
            }
            return [];
        };

        if (Array.isArray(gp.connection) && gp.connection.length > 0) {
            const lines = cleanLines(gp.connection);
            if (lines.length > 0) return lines;
        }
        if (gp.structureRaw && typeof gp.structureRaw === 'string') {
            const lines = cleanLines(gp.structureRaw);
            if (lines.length > 0) return lines;
        }
        if (gp.structure) {
            if (Array.isArray(gp.structure)) {
                const tokens = gp.structure.map(s => typeof s === 'string' ? s : s?.text || '').filter(Boolean);
                if (tokens.length > 0) {
                    return [tokens.join(' + ')];
                }
            } else if (typeof gp.structure === 'string') {
                return cleanLines(gp.structure);
            }
        }
        return [];
    }, [gp]);

    if (loading) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="animate-fade-in text-center p-8 text-slate-500">{t('grammar.loading', 'Đang tải...')}</div>
            </div>
        );
    }
    if (!gp) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={GRAMMAR_TABS} />
                <div className="animate-fade-in text-center p-8 text-slate-500">{t('grammar.notFound', 'Không tìm thấy ngữ pháp.')}</div>
            </div>
        );
    }

    const totalExercises = (gp.exercises?.length || 0) + (gp.quizzes?.length || 0);

    const parseStructure = (raw) => {
        if (!raw) return [];
        return raw.split('\n').map(s => s.trim()).filter(Boolean).map(line => ({ text: line, type: 'connector' }));
    };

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
                setEditForm(f => ({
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

    const handleSaveDetail = async () => {
        setSaving(true);
        const updatedData = {
            ...gp,
            pattern: editForm.pattern.trim(),
            meaningShort: editForm.meaningShort.trim(),
            meaning: editForm.meaning.trim(),
            meaningFull: editForm.meaningFull.trim(),
            structureRaw: editForm.structureRaw.trim(),
            connection: editForm.structureRaw.split('\n').map(s => s.trim()).filter(Boolean),
            structure: parseStructure(editForm.structureRaw),
            tips: editForm.tips.map(t => ({ ...t, text: t.text.trim() })).filter(t => t.text),
            examples: editForm.examples.map(ex => ({ ja: ex.ja.trim(), vi: ex.vi.trim() })).filter(ex => ex.ja || ex.vi),
            visual: {
                active: !!(editForm.visual.image.trim() || editForm.visual.sentenceJa.trim()),
                title: editForm.visual.title.trim() || "Học Ngữ pháp Trực quan Zen",
                imageLabel: editForm.visual.imageLabel.trim(),
                image: editForm.visual.image.trim(),
                sentenceJa: editForm.visual.sentenceJa.trim(),
                sentenceJaUnderline: editForm.visual.sentenceJaUnderline.trim(),
                descriptionVi: editForm.visual.descriptionVi.trim()
            }
        };

        const success = await updateGrammarPoint(gp.textbookId, gp.lessonId, grammarId, updatedData);
        if (success) {
            setGp(updatedData);
            setIsEditing(false);
            showToast("Lưu ngữ pháp thành công", "success");
        } else {
            alert("Lỗi khi lưu ngữ pháp vào Firestore.");
        }
        setSaving(false);
    };

    const handleDeleteDetail = async () => {
        const confirmed = window.showConfirm
            ? await window.showConfirm(`Bạn có chắc chắn muốn xóa mẫu ngữ pháp "${gp.pattern}" không? Hành động này không thể hoàn tác.`, { type: 'danger', confirmText: 'Xóa vĩnh viễn' })
            : window.confirm(`Bạn có chắc chắn muốn xóa mẫu ngữ pháp "${gp.pattern}" không?`);
        if (confirmed) {
            setSaving(true);
            const targetTb = gp.textbookId || tb;
            const targetLs = gp.lessonId || ls;
            const ok = await deleteGrammarPoint(targetTb, targetLs, grammarId);
            if (ok) {
                showToast(`Đã xóa ngữ pháp "${gp.pattern}"`, 'success');
                navigate(backUrl);
            } else {
                showToast('Xóa ngữ pháp thất bại', 'error');
                setSaving(false);
            }
        }
    };

    const handleAddExample = () => {
        setEditForm(f => ({
            ...f,
            examples: [...f.examples, { ja: '', vi: '' }]
        }));
    };

    const handleRemoveExample = (idx) => {
        setEditForm(f => ({
            ...f,
            examples: f.examples.filter((_, i) => i !== idx)
        }));
    };

    const handleSingleAiStandardize = async () => {
        if (!gp) return;
        setIsStandardizing(true);
        try {
            const result = await aiStandardizeGrammarStructure(gp);
            if (result && result.structureRaw) {
                const updatedData = {
                    ...gp,
                    structureRaw: result.structureRaw,
                    connection: result.connection,
                    structure: result.connection.map(c => ({ text: c, type: 'connector' })),
                    meaningShort: result.meaningShort || gp.meaningShort || '',
                    meaning: result.meaning || gp.meaning || '',
                    meaningFull: result.meaningFull || gp.meaningFull || '',
                    tips: (result.tips && result.tips.length > 0) ? result.tips : (gp.tips || [])
                };
                const targetTb = gp.textbookId || tb;
                const targetLs = gp.lessonId || ls;
                if (targetTb && targetLs) {
                    await updateGrammarPoint(targetTb, targetLs, grammarId, updatedData);
                }
                setGp(updatedData);
                showToast('Đã chuẩn hóa cấu trúc & giải thích theo sách giáo khoa!', 'success');
            }
        } catch (err) {
            console.error('Error standardizing grammar point:', err);
            showToast('Lỗi khi chuẩn hóa cấu trúc: ' + err.message, 'error');
        } finally {
            setIsStandardizing(false);
        }
    };

    const handleEditAiStandardize = async () => {
        setIsStandardizing(true);
        try {
            const tempGp = {
                ...gp,
                pattern: editForm.pattern || gp?.pattern,
                meaning: editForm.meaning || gp?.meaning,
                meaningShort: editForm.meaningShort || gp?.meaningShort,
                meaningFull: editForm.meaningFull || gp?.meaningFull,
                structureRaw: editForm.structureRaw || gp?.structureRaw,
                examples: editForm.examples || gp?.examples
            };
            const result = await aiStandardizeGrammarStructure(tempGp);
            if (result && result.structureRaw) {
                setEditForm(f => ({
                    ...f,
                    structureRaw: result.structureRaw,
                    meaningShort: result.meaningShort || f.meaningShort,
                    meaning: result.meaning || f.meaning,
                    meaningFull: result.meaningFull || f.meaningFull,
                    tips: (result.tips && result.tips.length > 0) ? result.tips : f.tips
                }));
                showToast('Đã chuẩn hóa cấu trúc & giải thích vào khung soạn thảo!', 'success');
            }
        } catch (err) {
            showToast('Lỗi: ' + err.message, 'error');
        } finally {
            setIsStandardizing(false);
        }
    };

    // Calculate progression details
    const currentIndex = points.findIndex(p => p.id === grammarId);
    const hasProgress = points.length > 0 && currentIndex !== -1;
    const nextGp = hasProgress && currentIndex < points.length - 1 ? points[currentIndex + 1] : null;

    const handleNextClick = () => {
        if (nextGp) {
            navigate(`/grammar/detail/${nextGp.id}?tb=${tb}&ls=${ls}`);
        } else {
            setShowCompletionModal(true);
        }
    };

    // Text to Speech
    const speakText = (text) => {
        if (text) {
            speakExampleSentence(text);
        }
    };

    // Get the visual illustration details
    const hasVisualData = gp.visual && (gp.visual.active || gp.visual.image || gp.visual.leftImage || gp.visual.sentenceJa);
    const visualData = hasVisualData
        ? {
            title: gp.visual.title,
            imageLabel: gp.visual.imageLabel || gp.visual.themeRight || gp.visual.themeLeft || '',
            image: gp.visual.image || gp.visual.rightImage || gp.visual.leftImage || '',
            descriptionVi: gp.visual.descriptionVi,
            sentenceJa: gp.visual.sentenceJa,
            sentenceJaUnderline: gp.visual.sentenceJaUnderline
        }
        : ((gp.pattern?.includes('あげく') || gp.pattern?.includes('あげk')) ? FALLBACK_VISUAL : null);

    const rawTips = gp.tips?.length > 0
        ? gp.tips
        : ((gp.pattern?.includes('あげk') || gp.pattern?.includes('あげく')) ? FALLBACK_TIPS : []);

    const validTips = rawTips
        .map(tip => {
            if (!tip) return null;
            const text = typeof tip === 'string' ? tip : (tip.text || '');
            const cleanText = text.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{1F600}-\u{1F64F}💡]\s*/u, '').trim();
            if (!cleanText) return null;
            return {
                icon: (typeof tip === 'object' && tip.icon) ? tip.icon : '💡',
                text: cleanText
            };
        })
        .filter(Boolean);

    const displayExamples = gp.examples?.length > 0
        ? gp.examples
        : ((gp.pattern?.includes('あげk') || gp.pattern?.includes('あげく')) ? FALLBACK_EXAMPLES : []);

    const isJapanese = (t) => {
        if (!t) return false;
        return /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/.test(t);
    };

    const normalizedExamples = (() => {
        if (!displayExamples || displayExamples.length === 0) return [];
        const result = [];
        for (let i = 0; i < displayExamples.length; i++) {
            const item = displayExamples[i];
            if (typeof item === 'string') {
                const lines = item.split('\n').map(l => l.trim()).filter(Boolean);
                if (lines.length >= 2) {
                    result.push({ ja: lines[0], vi: lines[1] });
                } else if (lines.length === 1) {
                    if (i + 1 < displayExamples.length && typeof displayExamples[i + 1] === 'string' && !isJapanese(displayExamples[i + 1])) {
                        result.push({ ja: lines[0], vi: displayExamples[i + 1].trim() });
                        i++;
                    } else {
                        result.push({ ja: lines[0], vi: '' });
                    }
                }
            } else if (item && typeof item === 'object') {
                const jaText = (item.ja || '').trim();
                const viText = (item.vi || '').trim();
                const furigana = (item.furigana || '').trim();

                if (jaText && !viText && isJapanese(jaText) && i + 1 < displayExamples.length) {
                    const nextItem = displayExamples[i + 1];
                    const nextJa = (typeof nextItem === 'object' ? (nextItem?.ja || '') : String(nextItem || '')).trim();
                    const nextVi = (nextItem?.vi || '').trim();

                    if (nextJa && !isJapanese(nextJa) && !nextVi) {
                        result.push({ ja: jaText, vi: nextJa, furigana });
                        i++;
                        continue;
                    }
                }
                if (jaText || viText) {
                    result.push({ ja: jaText, vi: viText, furigana });
                }
            }
        }
        return result;
    })();

    let jpText = '';
    let viText = '';
    if (visualData) {
        const text1 = visualData.descriptionVi || '';
        const text2 = visualData.sentenceJa || '';
        if (isJapanese(text1)) {
            jpText = text1;
            viText = text2;
        } else if (isJapanese(text2)) {
            jpText = text2;
            viText = text1;
        } else {
            jpText = text2 || text1;
            viText = text2 ? text1 : '';
        }
    }

    return (
        <div className="w-full pb-2">
            <TopTabBar tabs={GRAMMAR_TABS} />
            <div className="max-w-6xl mx-auto pb-2 animate-fade-in space-y-4 sm:space-y-6 w-full px-3 sm:px-6 md:px-8 mt-2.5 sm:mt-6">

            {/* Header controls when editing */}
            {isEditing && (
                <div className="flex items-center justify-between w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm">
                    <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Chế độ chỉnh sửa</div>
                    <div className="flex gap-2 shrink-0">
                        <button onClick={handleSaveDetail} disabled={saving}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-all">
                            <Save className="w-3.5 h-3.5" /> Lưu ngữ pháp
                        </button>
                        <button onClick={() => setIsEditing(false)}
                            className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl flex items-center gap-1 transition-all">
                            <X className="w-3.5 h-3.5" /> Huỷ
                        </button>
                    </div>
                </div>
            )}

            {/* Editing mode layout */}
            {isEditing ? (
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 shadow-sm w-full">
                    <h3 className="font-bold text-slate-800 dark:text-white text-lg">Chỉnh sửa thông tin</h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Mẫu ngữ pháp</label>
                            <input value={editForm.pattern} onChange={e => setEditForm(f => ({ ...f, pattern: e.target.value }))}
                                placeholder="Mẫu (VD: 〜際(に))"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold font-japanese" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Dịch ngữ pháp (Nghĩa ngắn)</label>
                            <input value={editForm.meaningShort} onChange={e => setEditForm(f => ({ ...f, meaningShort: e.target.value }))}
                                placeholder="Dịch ngữ pháp (VD: Nhân dịp / Khi)"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Ý nghĩa ngữ pháp</label>
                            <input value={editForm.meaning} onChange={e => setEditForm(f => ({ ...f, meaning: e.target.value }))}
                                placeholder="Ý nghĩa ngữ pháp"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Câu ví dụ đại diện (Tiếng Nhật)</label>
                            <input value={editForm.visual.sentenceJa} onChange={e => setEditForm(f => ({ ...f, visual: { ...f.visual, sentenceJa: e.target.value } }))}
                                placeholder="Câu ví dụ đại diện (VD: 必死で走ったあげく、バスに乗り遅れてしまった。)"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold font-japanese" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Ý nghĩa ngữ pháp / Dịch câu ví dụ (Tiếng Việt)</label>
                            <input value={editForm.visual.descriptionVi} onChange={e => setEditForm(f => ({ ...f, visual: { ...f.visual, descriptionVi: e.target.value } }))}
                                placeholder="Ý nghĩa / Bản dịch của ví dụ đại diện"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-bold" />
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-500 block">Cấu trúc công thức (Mỗi dòng 1 công thức)</label>
                            <button
                                type="button"
                                onClick={handleEditAiStandardize}
                                disabled={isStandardizing}
                                className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                                <Wand2 className={`w-3.5 h-3.5 ${isStandardizing ? 'animate-spin' : ''}`} />
                                {isStandardizing ? 'Đang chuẩn hóa...' : 'AI Chuẩn hóa cấu trúc sách'}
                            </button>
                        </div>
                        <textarea value={editForm.structureRaw} onChange={e => setEditForm(f => ({ ...f, structureRaw: e.target.value }))} rows={3}
                            placeholder={"[ 普通形 (Naだ→な / Nだ→である) ] + わけではない\n* Chú ý: Dùng để..."}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none font-mono font-bold text-emerald-900 dark:text-emerald-200" />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-500 mb-1 block">Giải thích chi tiết (GIẢI THÍCH)</label>
                        <textarea value={editForm.meaningFull} onChange={e => setEditForm(f => ({ ...f, meaningFull: e.target.value }))} rows={4}
                            placeholder="Ý nghĩa chi tiết..."
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-255 dark:border-slate-700 rounded-xl text-sm dark:text-white outline-none" />
                    </div>

                    {/* Examples Editor */}
                    <div className="space-y-2 w-full">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-500">Các ví dụ</label>
                            <button onClick={handleAddExample} className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1">
                                <Plus className="w-3.5 h-3.5" /> Thêm ví dụ
                            </button>
                        </div>
                        {editForm.examples.map((ex, idx) => (
                            <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl relative border border-slate-200 dark:border-slate-800 space-y-2 w-full">
                                <button onClick={() => handleRemoveExample(idx)} className="absolute top-2 right-2 text-slate-450 hover:text-red-500">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <div>
                                    <label className="text-[9px] font-bold text-slate-400 uppercase">Tiếng Nhật</label>
                                    <input value={ex.ja} onChange={e => {
                                        const newExs = [...editForm.examples];
                                        newExs[idx].ja = e.target.value;
                                        setEditForm(f => ({ ...f, examples: newExs }));
                                    }} placeholder="Câu tiếng Nhật..."
                                        className="w-full px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-sm font-bold font-japanese text-slate-800 dark:text-white" />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold text-slate-400 uppercase">Tiếng Việt</label>
                                    <input value={ex.vi} onChange={e => {
                                        const newExs = [...editForm.examples];
                                        newExs[idx].vi = e.target.value;
                                        setEditForm(f => ({ ...f, examples: newExs }));
                                    }} placeholder="Bản dịch tiếng Việt..."
                                        className="w-full px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-white" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (

                /* Mazii Form Reading/Study Layout */
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-b-3 sm:border-b-4 border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 shadow-xs space-y-4 sm:space-y-6 w-full">
                    {/* Header: Back button, Pattern Title, Meaning in corner brackets, JLPT badge, Audio button, Admin actions */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 w-full">
                        <div className="flex items-start gap-2.5 sm:gap-3.5 flex-1 min-w-0">
                            {/* Back Button */}
                            <button
                                onClick={() => navigate(backUrl)}
                                className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800 border sm:border-2 border-b-3 sm:border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400 active:translate-y-0.5 active:border-b-2 transition-all shadow-xs shrink-0 mt-0.5 cursor-pointer"
                                title="Quay lại"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            {/* Main Title & Description */}
                            <div className="flex flex-col gap-1 sm:gap-1.5 flex-1 min-w-0">
                                {/* Pattern Title in Mazii Blue */}
                                <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#1d70b8] dark:text-sky-400 font-japanese tracking-normal break-words">
                                        {gp.pattern}
                                    </h1>

                                    {/* Audio button for the pattern */}
                                    <button
                                        type="button"
                                        onClick={() => speakText(gp.pattern)}
                                        className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-2 border-b-3 border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0 transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer shadow-xs"
                                        title="Nghe phát âm mẫu câu"
                                    >
                                        <Volume2 className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Short Meaning enclosed in Japanese brackets 「...」 */}
                                {(gp.meaningShort || gp.meaning) && (
                                    <p className="text-sm md:text-base text-slate-700 dark:text-slate-300 font-normal font-japanese leading-relaxed">
                                        <span className="text-slate-400 dark:text-slate-500 select-none font-light mr-0.5">「</span>
                                        <span>{gp.meaningShort || gp.meaning}</span>
                                        <span className="text-slate-400 dark:text-slate-500 select-none font-light ml-0.5">」</span>
                                    </p>
                                )}

                                {/* JLPT Level Badge (Duolingo 3D style) */}
                                <div className="pt-0.5 flex items-center gap-2">
                                    <span className="bg-amber-500 border-b-2 border-amber-600 text-white px-2.5 py-0.5 rounded-lg text-[11px] font-black tracking-wider uppercase inline-block select-none shadow-xs">
                                        JLPT {gp.level || 'N3'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="shrink-0 pt-0.5 flex items-center gap-2">
                            {/* Kanji-style Bookmark Button for SRS */}
                            <button
                                onClick={handleToggleBookmark}
                                className={`py-2 px-4 rounded-full font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs select-none active:translate-y-0.5 active:border-b-2 ${
                                    isBookmarked
                                        ? 'bg-rose-500 border-b-4 border-rose-700 text-white shadow-sm uppercase tracking-wider'
                                        : 'bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                }`}
                                title={isBookmarked ? "Bỏ lưu ôn tập SRS" : "Thêm vào danh sách ôn tập SRS"}
                            >
                                <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-white text-white' : 'text-slate-600 dark:text-slate-300 stroke-[2.2]'}`} />
                                <span>{isBookmarked ? 'ĐÃ LƯU' : 'Lưu ôn tập'}</span>
                            </button>

                            {isAdmin && (
                                <>
                                    <button onClick={() => setIsEditing(true)}
                                        className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-2xl flex items-center gap-1.5 border-2 border-b-4 border-emerald-200 dark:border-emerald-800 shadow-xs active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer">
                                        <Settings className="w-3.5 h-3.5" /> Sửa
                                    </button>
                                    <button onClick={handleDeleteDetail} disabled={saving}
                                        className="px-3 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-2xl flex items-center gap-1.5 border-2 border-b-4 border-rose-200 dark:border-rose-800 shadow-xs disabled:opacity-50 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer">
                                        <Trash2 className="w-3.5 h-3.5 text-rose-500" /> Xóa
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="border-b border-slate-100 dark:border-slate-800/80 my-2"></div>

                    {/* Visual Illustration Card (if exists) */}
                    {visualData && visualData.image && (
                        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-3xl p-4 shadow-sm w-fit mx-auto flex justify-center my-4">
                            <img
                                src={visualData.image}
                                alt={visualData.imageLabel || "Visual illustration"}
                                className="max-h-[420px] max-w-full object-contain rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 shadow-sm p-2"
                            />
                        </div>
                    )}

                    {/* Standard Mazii Structured Form Sections */}
                    <div className="w-full space-y-7">
                        {/* 1. CẤU TRÚC */}
                        {structureLines.length > 0 && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 flex items-center justify-center shrink-0 shadow-2xs">
                                            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                        </span>
                                        <span>{t('grammar.structure', 'Cấu trúc')}</span>
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={handleSingleAiStandardize}
                                        disabled={isStandardizing}
                                        className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                                        title="Sử dụng AI để chuẩn hóa cấu trúc thành công thức sách giáo khoa [ ]"
                                    >
                                        <Wand2 className={`w-3.5 h-3.5 ${isStandardizing ? 'animate-spin' : ''}`} />
                                        {isStandardizing ? 'Đang chuẩn hóa...' : 'AI Chuẩn hóa sách'}
                                    </button>
                                </div>
                                <div className="space-y-1.5 pl-0.5">
                                    {structureLines.map((line, idx) => (
                                        <MaziiStructureCard key={idx} formula={line} pattern={gp.pattern} isFirst={idx === 0} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 2. GIẢI THÍCH */}
                        {gp.meaningFull && (
                            <div className="space-y-3">
                                <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <span className="w-7 h-7 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 flex items-center justify-center shrink-0 shadow-2xs">
                                        <BookOpen className="w-3.5 h-3.5 text-[#1d70b8] dark:text-sky-400" />
                                    </span>
                                    <span>{t('grammar.explanation', 'Giải thích')}</span>
                                </h2>
                                <div className="space-y-3 pl-0.5 text-slate-700 dark:text-slate-200 text-sm md:text-[15px] leading-relaxed">
                                    {gp.meaningFull.split(/\n\s*\n/).filter(Boolean).map((para, pIdx) => {
                                        const lines = para.split('\n');
                                        return (
                                            <p key={pIdx} className="leading-relaxed break-words font-normal">
                                                {lines.map((l, lIdx) => (
                                                    <React.Fragment key={lIdx}>
                                                        {l}
                                                        {lIdx < lines.length - 1 && <br />}
                                                    </React.Fragment>
                                                ))}
                                            </p>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* 3. CHÚ Ý (if any) */}
                        {validTips.length > 0 && (
                            <div className="space-y-3">
                                <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <span className="w-7 h-7 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/70 flex items-center justify-center shrink-0 shadow-2xs">
                                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                    </span>
                                    <span>{t('grammar.notes', 'Chú ý')}</span>
                                </h2>
                                <div className="space-y-2.5 w-full pl-0.5">
                                    {validTips.map((tip, idx) => (
                                        <div key={idx} className="flex items-start gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed bg-amber-500/10 dark:bg-amber-950/20 border border-amber-500/30 dark:border-amber-900/40 px-4 py-3 rounded-2xl shadow-2xs">
                                            <span className="shrink-0 text-base">{tip.icon || '💡'}</span>
                                            <p className="break-words w-full">{tip.text}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 4. VÍ DỤ */}
                        {normalizedExamples.length > 0 && (
                            <div className="space-y-3">
                                <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <span className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 flex items-center justify-center shrink-0 shadow-2xs">
                                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    </span>
                                    <span>{t('grammar.examples', 'Ví dụ')}</span>
                                </h2>
                                <div className="space-y-2.5 w-full">
                                    {normalizedExamples.map((ex, i) => (
                                        <MaziiExampleItem
                                            key={i}
                                            example={ex}
                                            pattern={gp.pattern}
                                            index={i}
                                            onPlayAudio={speakText}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 5. BẢN ĐỒ TƯ DUY & SẮC THÁI NUANCE */}
                        {nuanceNodes && nuanceNodes.length > 0 && (
                            <div className="pt-2">
                                <GrammarNuanceMindmapCard nuances={nuanceNodes} pattern={gp.pattern} />
                            </div>
                        )}

                        {/* 6. KHỐI GIẢNG DẠY CHUYÊN SÂU (Deep Pedagogical Blocks) */}
                        {deepSections && (
                            <div className="pt-4 space-y-6 border-t border-slate-100 dark:border-slate-800/80">
                                {/* 6.1 Công thức tâm lý & Ý nghĩa chuyên sâu */}
                                <MentalModelCard
                                    mentalModel={deepSections.mentalModel}
                                    meaning={deepSections.explanation?.slice(0, 140)}
                                    speechType={deepSections.speechType}
                                    formality={deepSections.formality}
                                    explanation={deepSections.explanation}
                                />


                                {/* 5.2 Phân biệt sắc thái với mẫu câu tương tự */}
                                {deepSections.nuanceComparisons?.length > 0 && (
                                    <NuanceComparisonCard comparisons={deepSections.nuanceComparisons} />
                                )}

                                {/* 5.3 Lưu ý văn hóa & Bẫy thực tế */}
                                {(deepSections.cultureNotes?.length > 0 || deepSections.cultureExamples?.length > 0) && (
                                    <CultureNoteCard
                                        cultureNotes={deepSections.cultureNotes}
                                        examples={deepSections.cultureExamples}
                                    />
                                )}

                                {/* 5.4 Hội thoại thực tế 2 nhân vật */}
                                {deepSections.dialogues?.length > 0 && (
                                    <RealDialogueCard dialogues={deepSections.dialogues} />
                                )}

                                {/* 5.5 Luyện tập tương tác tại chỗ */}
                                {deepSections.exercises?.length > 0 && (
                                    <InteractiveDrillCard exercises={deepSections.exercises} />
                                )}

                                {/* 5.6 Bảng tổng kết 1 phút */}
                                {(deepSections.summaryTable?.rows?.length > 0 || deepSections.summaryTable?.keySentence) && (
                                    <QuickSummaryTable
                                        headers={deepSections.summaryTable.headers}
                                        rows={deepSections.summaryTable.rows}
                                        keySentence={deepSections.summaryTable.keySentence}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                    {/* Bottom Progress Bar & Completed/Next Action */}
                    {hasProgress && (
                        <div className="flex flex-col items-center gap-5 pt-8 w-full border-t border-slate-100 dark:border-slate-800">
                            <button
                                onClick={handleNextClick}
                                className="bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-2 border-2 border-b-4 border-emerald-700 text-white font-black rounded-2xl px-10 py-3.5 shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all text-sm tracking-wide select-none"
                            >
                                {nextGp ? t('grammar.finishAndContinue', 'HOÀN THÀNH & TIẾP TỤC') : t('grammar.finishLesson', 'HOÀN THÀNH BÀI HỌC')}
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>

            )}

            {/* Lesson Completed Overlay Modal */}
            {showCompletionModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl text-center space-y-6 animate-scale-up">
                        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-455 shadow-sm">
                            <CheckCircle className="w-12 h-12" />
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t('grammar.awesome', 'Tuyệt vời! 🎉')}</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('grammar.completedAllLessonPatterns', 'Bạn đã hoàn thành việc học toàn bộ mẫu câu ngữ pháp trong bài học này!')}
                            </p>
                        </div>

                        {gp.lesson && (
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-left">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{gp.lesson.sectionLabel}</p>
                                <p className="text-base font-bold text-slate-800 dark:text-white mt-0.5">{gp.lesson.title}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-450 mt-0.5">{gp.lesson.meaning}</p>
                            </div>
                        )}

                        <div className="flex flex-col gap-3 pt-2">
                            {totalExercises > 0 ? (
                                <button
                                    onClick={() => {
                                        setShowCompletionModal(false);
                                        navigate(`/grammar/practice/${grammarId}?tb=${tb || gp.textbookId}&ls=${ls || gp.lessonId}`);
                                    }}
                                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm text-sm"
                                >
                                    <PenTool className="w-4 h-4" /> {t('grammar.practiceExercisesCount', 'Luyện tập bài tập ({count} câu)').replace('{count}', totalExercises)}
                                </button>
                            ) : (
                                <button
                                    onClick={() => {
                                        setShowCompletionModal(false);
                                        navigate(`/grammar/practice/${grammarId}?tb=${tb || gp.textbookId}&ls=${ls || gp.lessonId}`);
                                    }}
                                    className="w-full py-3 bg-emerald-655 hover:bg-emerald-755 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm text-sm"
                                >
                                    <PenTool className="w-4 h-4" /> {t('grammar.practiceExercisesNow', 'Luyện tập bài tập ngay')}
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    setShowCompletionModal(false);
                                    navigate(backUrl);
                                }}
                                className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-colors cursor-pointer text-sm"
                            >
                                Quay lại danh sách bài học
                            </button>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </div>
    );
};

export default GrammarDetailScreen;
