import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    Film, Search, Filter, Play, Plus, Trash2, Edit3, 
    ArrowLeft, Link as LinkIcon, BookOpen, Layers, CheckCircle2, 
    Bookmark, Zap, ShieldAlert, Award, ChevronDown, HardDrive, Video, Upload
} from 'lucide-react';
import {
    KAIWA_LEVELS,
    KAIWA_CATEGORIES,
    ENGLISH_VIDEO_LEVELS,
    ENGLISH_VIDEO_CATEGORIES,
    SEED_ENGLISH_VIDEOS
} from './videoKaiwaConstants';
import { getKaiwaVideos, getCachedKaiwaVideos, saveKaiwaVideo, deleteKaiwaVideo, extractYoutubeId, parseTextToSubtitles } from '../../services/videoKaiwaService';
import { extractVideoThumbnailAndMetadata } from '../../utils/videoThumbnailHelper';
import { saveVideoBlobToIndexedDb } from '../../utils/indexedDbVideoStorage';
import VideoKaiwaPlayer from './VideoKaiwaPlayer';
import VideoKaiwaTranscript from './VideoKaiwaTranscript';
import VideoKaiwaShadowingModal from './VideoKaiwaShadowingModal';
import VideoKaiwaAdminModal from './VideoKaiwaAdminModal';
import VideoKaiwaMovieCard from './VideoKaiwaMovieCard';
import VideoKaiwaCategoryRow from './VideoKaiwaCategoryRow';
import VideoKaiwaHeroBanner from './VideoKaiwaHeroBanner';
import LoadingIndicator from '../ui/LoadingIndicator';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';

const VideoKaiwaHub = ({ profile, isAdmin, awardXP }) => {
    const { t } = useLanguage();
    const { isEnglishMode, targetLanguage } = useTargetLanguage();
    const activeLevels = isEnglishMode ? ENGLISH_VIDEO_LEVELS : KAIWA_LEVELS;
    const activeCategories = isEnglishMode ? ENGLISH_VIDEO_CATEGORIES : KAIWA_CATEGORIES;
    const [videos, setVideos] = useState(() => getCachedKaiwaVideos() || []);
    const [loading, setLoading] = useState(() => {
        const cached = getCachedKaiwaVideos();
        return !(Array.isArray(cached) && cached.length > 0);
    });
    const [selectedLevel, setSelectedLevel] = useState('all');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    
    // Quick Player State (Admin/Custom Practice)
    const [quickSourceTab, setQuickSourceTab] = useState('youtube'); // 'youtube' | 'file'
    const [customUrl, setCustomUrl] = useState('');
    const [quickVideoFile, setQuickVideoFile] = useState(null);
    const [quickSubFile, setQuickSubFile] = useState(null);
    const [isProcessingQuickFile, setIsProcessingQuickFile] = useState(false);
    
    // Active Playing Video State
    const [currentVideo, setCurrentVideo] = useState(null);
    const [activeSubIndex, setActiveSubIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoopingSentence, setIsLoopingSentence] = useState(false);
    const [showFurigana, setShowFurigana] = useState(true);
    const [showVietnamese, setShowVietnamese] = useState(true);
    
    // Modals
    const [shadowingSub, setShadowingSub] = useState(null);
    const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
    const [editingVideo, setEditingVideo] = useState(null);
    const [notification, setNotification] = useState('');

    const seekHandlerRef = useRef(null);
    const quickVideoInputRef = useRef(null);
    const quickSubInputRef = useRef(null);
    const userIsAdmin = isAdmin || (profile?.email && ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'].includes(profile.email));

    // Fetch Videos on Mount (SWR Cache-First pattern)
    const loadVideos = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const list = await getKaiwaVideos(silent);
            if (list && Array.isArray(list) && list.length > 0) {
                setVideos(list);
            }
        } catch (e) {
            console.error('Error loading kaiwa videos:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const cached = getCachedKaiwaVideos();
        const hasCached = Array.isArray(cached) && cached.length > 0;
        // If we already have cached videos in memory/localStorage, load silently in background (SWR pattern)
        loadVideos(hasCached);
    }, []);

    // Reset category/level filters & active player when user switches target language
    useEffect(() => {
        setSelectedLevel('all');
        setSelectedCategory('all');
        setSearchQuery('');
        setCurrentVideo(null);
        setIsPlaying(false);
    }, [targetLanguage]);

    // Language-scoped Video Library (Japanese vs English strictly separated)
    const languageVideos = useMemo(() => {
        if (isEnglishMode) {
            const firestoreEn = videos.filter(v => v?.targetLanguage === 'en');
            const existingIds = new Set(firestoreEn.map(v => v.id));
            const fallbackSeeds = SEED_ENGLISH_VIDEOS.filter(s => !existingIds.has(s.id));
            return [...firestoreEn, ...fallbackSeeds];
        }
        return videos.filter(v => !v?.targetLanguage || v.targetLanguage === 'ja');
    }, [videos, isEnglishMode]);

    // Filter Videos
    const filteredVideos = languageVideos.filter(v => {
        const matchesLevel = selectedLevel === 'all' || v.level === selectedLevel;
        const matchesCat = selectedCategory === 'all' || v.category === selectedCategory;
        const matchesSearch = !searchQuery.trim() || 
            v.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.titleVi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.description?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesLevel && matchesCat && matchesSearch;
    });

    // Handle Custom YouTube Link Submission
    const handleStartCustomYoutube = () => {
        if (!userIsAdmin) return;
        const yId = extractYoutubeId(customUrl);
        if (!yId) {
            alert(t('videoKaiwa.pasteYoutubePlaceholder', 'Vui lòng nhập Link YouTube hợp lệ (ví dụ: https://www.youtube.com/watch?v=...)'));
            return;
        }

        const customVideoObj = {
            id: `custom_${yId}`,
            youtubeId: yId,
            videoType: 'youtube',
            title: t('videoKaiwa.selfStudyVideo', 'Video YouTube Tự Do'),
            channelTitle: 'YouTube',
            level: isEnglishMode ? 'B2' : 'N3',
            targetLanguage: isEnglishMode ? 'en' : 'ja',
            category: 'daily',
            duration: 300,
            thumbnail: `https://img.youtube.com/vi/${yId}/hqdefault.jpg`,
            subtitles: [
                {
                    id: 1,
                    start: 0,
                    end: 300,
                    ja: 'YouTube Video Player',
                    furigana: 'YouTube Video Player',
                    vi: t('videoKaiwa.syncSubHint', 'Bạn có thể xem video và luyện nghe theo phụ đề trên video.'),
                    keywords: []
                }
            ]
        };

        setCurrentVideo(customVideoObj);
        setActiveSubIndex(0);
    };

    // Handle Quick Local Video File Playback
    const handleStartCustomVideoFile = async (videoFile, subFile = null) => {
        if (!videoFile) return;

        setIsProcessingQuickFile(true);
        try {
            const localId = `local_${Date.now()}`;
            const cleanTitle = videoFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

            // Cache in IndexedDB for smooth persistent retrieval
            await saveVideoBlobToIndexedDb(localId, videoFile, { title: cleanTitle });

            let meta = { duration: 300, thumbnail: '' };
            try {
                meta = await extractVideoThumbnailAndMetadata(videoFile);
            } catch (err) {
                console.warn('Metadata extraction error:', err);
            }

            let parsedSubtitles = [];
            if (subFile) {
                const subText = await subFile.text();
                parsedSubtitles = parseTextToSubtitles(subText);
            }

            if (parsedSubtitles.length === 0) {
                const dur = meta.duration ? Math.ceil(meta.duration) : 300;
                parsedSubtitles = [
                    {
                        id: 1,
                        start: 0,
                        end: dur,
                        ja: 'Video Player',
                        furigana: 'Video Player',
                        vi: t('videoKaiwa.syncSubHint', 'Bạn có thể xem video và luyện nghe theo phụ đề trên video.'),
                        keywords: []
                    }
                ];
            }

            const customVideoObj = {
                id: localId,
                videoType: 'file',
                sourceType: 'file',
                title: cleanTitle,
                channelTitle: t('videoKaiwa.localFile', 'Video máy tính'),
                level: isEnglishMode ? 'B2' : 'N3',
                targetLanguage: isEnglishMode ? 'en' : 'ja',
                category: 'daily',
                duration: meta.duration ? Math.ceil(meta.duration) : 300,
                thumbnail: meta.thumbnail || '',
                subtitles: parsedSubtitles
            };

            setCurrentVideo(customVideoObj);
            setActiveSubIndex(0);
        } catch (e) {
            console.error(e);
            alert((t('common.error', 'Lỗi: ') + ' ') + e.message);
        } finally {
            setIsProcessingQuickFile(false);
        }
    };

    // Handle Delete Video (Admin)
    const handleDeleteVideo = async (e, videoId) => {
        e.stopPropagation();
        if (window.confirm(t('videoKaiwa.confirmDeleteVideo', 'Bạn có chắc chắn muốn xóa video này khỏi hệ thống?'))) {
            try {
                await deleteKaiwaVideo(videoId);
                setVideos(prev => prev.filter(v => v.id !== videoId));
                if (currentVideo?.id === videoId) setCurrentVideo(null);
                setNotification(t('videoKaiwa.videoDeletedSuccess', 'Đã xóa video thành công!'));
                setTimeout(() => setNotification(''), 3000);
            } catch (err) {
                alert((t('common.error', 'Lỗi: ') + ' ') + err.message);
            }
        }
    };

    // Save word to flashcard handler
    const handleSaveToFlashcard = (kw) => {
        setNotification(t('videoKaiwa.vocabSavedSuccess', 'Đã lưu từ vựng "{word}" vào sổ tay ôn tập!').replace('{word}', kw.word));
        setTimeout(() => setNotification(''), 3000);
    };

    // Update single or all subtitles in current video (Admin inline editing)
    const handleUpdateSubtitles = async (updatedSubtitles) => {
        if (!currentVideo) return;
        const updatedVideo = {
            ...currentVideo,
            subtitles: updatedSubtitles
        };
        setCurrentVideo(updatedVideo);
        setVideos(prev => prev.map(v => v.id === currentVideo.id ? updatedVideo : v));
        try {
            await saveKaiwaVideo(updatedVideo);
            setNotification(t('videoKaiwa.subtitleUpdatedSuccess', 'Đã cập nhật câu thoại thành công!'));
            setTimeout(() => setNotification(''), 3000);
        } catch (e) {
            console.error('Lỗi khi lưu câu thoại:', e);
            setNotification(t('videoKaiwa.subtitleUpdateError', 'Lỗi khi lưu câu thoại: ') + (e.message || ''));
            setTimeout(() => setNotification(''), 3000);
        }
    };

    // Format seconds to mm:ss
    const formatDuration = (sec) => {
        if (!sec) return '00:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
    };

    // Compute all unique keywords and grammar across the active video
    const { allVideoKeywords, allVideoGrammar } = useMemo(() => {
        if (!currentVideo?.subtitles) return { allVideoKeywords: [], allVideoGrammar: [] };
        const keywords = [];
        const grammar = [];
        const seenWords = new Set();
        const seenGrammar = new Set();
        currentVideo.subtitles.forEach(sub => {
            (sub.keywords || []).forEach(kw => {
                if (kw && kw.word && !seenWords.has(kw.word)) {
                    seenWords.add(kw.word);
                    keywords.push(kw);
                }
            });
            (sub.grammar || []).forEach(g => {
                if (!g) return;
                const key = typeof g === 'object' ? (g.point || g.structure || g.grammar || g.title || g.meaning || JSON.stringify(g)) : String(g);
                if (!seenGrammar.has(key)) {
                    seenGrammar.add(key);
                    grammar.push(g);
                }
            });
        });
        return { allVideoKeywords: keywords, allVideoGrammar: grammar };
    }, [currentVideo]);

    // Automatically pause video whenever Shadowing modal is opened
    useEffect(() => {
        if (shadowingSub) {
            setIsPlaying(false);
        }
    }, [shadowingSub]);

    if (loading) {
        return <LoadingIndicator text={t('videoKaiwa.loadingHub', 'Đang tải thư viện Video Kaiwa...')} />;
    }

    return (
        <div className={`w-full ${currentVideo ? 'max-w-none h-full max-h-full flex-1 flex flex-col p-0 overflow-hidden' : 'max-w-7xl mx-auto px-3 sm:px-4 space-y-4 sm:space-y-6 pb-2'} font-sans animate-fade-in`}>
            {/* Notification Toast */}
            {notification && (
                <div className="fixed top-6 right-6 z-50 p-4 bg-slate-900 text-white border border-emerald-500 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-bounce">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{notification}</span>
                </div>
            )}

            {/* ========================================================================= */}
            {/* CASE A: VIDEO PLAYER & PRACTICE VIEW (WHEN A VIDEO IS SELECTED)           */}
            {/* ========================================================================= */}
            {currentVideo ? (
                <div className="w-full h-full max-h-full flex-1 flex flex-col min-h-0 overflow-hidden px-2 pt-1.5 pb-1 lg:p-0">
                    {/* Main Video & Transcript Layout */}
                    <div className="flex-1 min-h-0 h-full max-h-full flex flex-col lg:grid lg:grid-cols-12 gap-2 lg:gap-2.5 items-stretch w-full overflow-hidden">
                        {/* Left / Top: Video Player with Web App Controls */}
                        <div className="w-full lg:col-span-8 xl:col-span-8 flex flex-col shrink-0 lg:shrink min-h-0 h-auto lg:h-full lg:max-h-full">
                            <VideoKaiwaPlayer
                                video={currentVideo}
                                activeSubIndex={activeSubIndex}
                                setActiveSubIndex={setActiveSubIndex}
                                isPlaying={isPlaying}
                                setIsPlaying={setIsPlaying}
                                onSeekTo={seekHandlerRef}
                                isLoopingSentence={isLoopingSentence}
                                setIsLoopingSentence={setIsLoopingSentence}
                                allKeywords={allVideoKeywords}
                                allGrammar={allVideoGrammar}
                                onOpenShadowingModal={() => {
                                    setIsPlaying(false);
                                    if (currentVideo.subtitles?.[activeSubIndex]) {
                                        setShadowingSub(currentVideo.subtitles[activeSubIndex]);
                                    }
                                }}
                                showFurigana={isEnglishMode ? false : showFurigana}
                                setShowFurigana={setShowFurigana}
                                showVietnamese={showVietnamese}
                                setShowVietnamese={setShowVietnamese}
                                isEnglishVideo={isEnglishMode || currentVideo?.targetLanguage === 'en'}
                                onWordLookup={(kanji, reading) => {
                                    setNotification(`Từ: ${kanji} (${reading})`);
                                    setTimeout(() => setNotification(''), 2500);
                                }}
                                onBack={() => {
                                    setCurrentVideo(null);
                                    setIsPlaying(false);
                                }}
                                isAdmin={userIsAdmin}
                                onEditVideo={() => {
                                    setEditingVideo(currentVideo);
                                    setIsAdminModalOpen(true);
                                }}
                            />
                        </div>

                        {/* Right / Bottom: Sidebar Transcript with Admin Inline Editing */}
                        <div className="w-full lg:col-span-4 xl:col-span-4 flex flex-col min-h-0 flex-1 h-auto lg:h-full lg:max-h-full overflow-hidden">
                            <VideoKaiwaTranscript
                                video={currentVideo}
                                allVideos={languageVideos}
                                activeSubIndex={activeSubIndex}
                                isAdmin={userIsAdmin}
                                onUpdateSubtitles={handleUpdateSubtitles}
                                onSeekToSub={(startSec) => {
                                    seekHandlerRef.current?.(startSec, true);
                                }}
                                onSelectVideo={(newVid) => {
                                    setCurrentVideo(newVid);
                                    setActiveSubIndex(0);
                                }}
                                onOpenShadowing={(sub) => {
                                    setIsPlaying(false);
                                    setShadowingSub(sub);
                                }}
                                showFurigana={isEnglishMode ? false : showFurigana}
                                showVietnamese={showVietnamese}
                                onSaveToFlashcard={handleSaveToFlashcard}
                            />
                        </div>
                    </div>
                </div>
            ) : (
                /* ========================================================================= */
                /* CASE B: VIDEO HUB LIBRARY (CINEMA / MOVIE STREAMING LAYOUT)                */
                /* ========================================================================= */
                <div className="space-y-3.5 sm:space-y-4 pb-2">
                    {/* 1. Netflix Spotlight Hero Banner (Featured Top Video) */}
                    {languageVideos.length > 0 && (
                        <VideoKaiwaHeroBanner
                            video={languageVideos[0]}
                            onSelectVideo={(v) => {
                                setCurrentVideo(v);
                                setActiveSubIndex(0);
                            }}
                            formatDuration={formatDuration}
                        />
                    )}

                    {/* 2. Quick Video Player & Admin Add Action Box */}
                    {userIsAdmin && (
                        <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                        <Film className="w-3.5 h-3.5 text-amber-500" />
                                        <span>{t('videoKaiwa.selfStudyVideo', 'Tự học video riêng')}</span>
                                    </span>

                                    {/* Tab Toggle: YouTube vs File */}
                                    <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-bold">
                                        <button
                                            type="button"
                                            onClick={() => setQuickSourceTab('youtube')}
                                            className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                                                quickSourceTab === 'youtube'
                                                    ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                                                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            YouTube
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setQuickSourceTab('file')}
                                            className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                                                quickSourceTab === 'file'
                                                    ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                                                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            {t('videoKaiwa.localFile', 'File Máy Tính (.mp4)')}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    onClick={() => {
                                        setEditingVideo(null);
                                        setIsAdminModalOpen(true);
                                    }}
                                    className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-black rounded-lg flex items-center gap-1 shadow-xs transition cursor-pointer"
                                >
                                    <Plus className="w-3.5 h-3.5" /> {t('videoKaiwa.addVideoAdmin', 'Thêm Video Mới (Admin)')}
                                </button>
                            </div>

                            {/* Quick YouTube Input */}
                            {quickSourceTab === 'youtube' && (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder={t('videoKaiwa.pasteYoutubePlaceholder', 'Dán đường dẫn YouTube tại đây (ví dụ: https://www.youtube.com/watch?v=...)')}
                                        value={customUrl}
                                        onChange={(e) => setCustomUrl(e.target.value)}
                                        className="flex-1 p-2 sm:p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                                    />
                                    <button
                                        onClick={handleStartCustomYoutube}
                                        className="px-4 py-2 sm:py-2.5 bg-[#f494bc] hover:bg-[#f6a0c5] text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                                    >
                                        <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                                        <span>{t('videoKaiwa.openVideo', 'Mở Video')}</span>
                                    </button>
                                </div>
                            )}

                            {/* Quick File Video Input */}
                            {quickSourceTab === 'file' && (
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    {/* Video File Trigger */}
                                    <input
                                        ref={quickVideoInputRef}
                                        type="file"
                                        accept="video/*,.mp4,.webm,.mov,.m4v,.mkv,.avi,.ogg"
                                        onChange={(e) => setQuickVideoFile(e.target.files?.[0] || null)}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => quickVideoInputRef.current?.click()}
                                        className="flex-1 p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50/50 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-left font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2 cursor-pointer transition"
                                    >
                                        <div className="flex items-center gap-2 truncate">
                                            <HardDrive className="w-4 h-4 text-amber-500 shrink-0" />
                                            <span className="truncate">
                                                {quickVideoFile ? `📹 ${quickVideoFile.name} (${(quickVideoFile.size / (1024 * 1024)).toFixed(1)} MB)` : t('videoKaiwa.selectVideoFilePlaceholder', 'Chọn file video (.mp4, .webm, .mov)...')}
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 shrink-0">{t('videoKaiwa.chooseFile', 'Chọn file')}</span>
                                    </button>

                                    {/* Subtitle File Optional Trigger */}
                                    <input
                                        ref={quickSubInputRef}
                                        type="file"
                                        accept=".srt,.vtt,.txt"
                                        onChange={(e) => setQuickSubFile(e.target.files?.[0] || null)}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => quickSubInputRef.current?.click()}
                                        className="px-3 py-2.5 sm:py-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer shrink-0"
                                        title={t('videoKaiwa.attachSrtTooltip', 'Đính kèm file phụ đề .srt hoặc .vtt (tùy chọn)')}
                                    >
                                        <Upload className="w-3.5 h-3.5 text-slate-400" />
                                        <span className="text-[11px] truncate max-w-[120px]">
                                            {quickSubFile ? `${t('videoKaiwa.subPrefix', 'Phụ đề:')} ${quickSubFile.name}` : t('videoKaiwa.srtOptional', '+ File SRT (Tùy chọn)')}
                                        </span>
                                    </button>

                                    {/* Start Play Button */}
                                    <button
                                        disabled={!quickVideoFile || isProcessingQuickFile}
                                        onClick={() => handleStartCustomVideoFile(quickVideoFile, quickSubFile)}
                                        className="px-6 py-2.5 sm:py-3 bg-[#f494bc] hover:bg-[#f6a0c5] text-slate-950 font-black text-xs rounded-full flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(244,148,188,0.4)] hover:shadow-[0_10px_25px_rgba(244,148,188,0.7)] transition-all cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        <Play className="w-4 h-4 fill-slate-950 text-slate-950" />
                                        <span>{isProcessingQuickFile ? t('videoKaiwa.opening', 'Đang mở...') : t('videoKaiwa.playNow', 'Phát Ngay')}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* 3. Search & Filter Controls (Category & Level Dropdowns) */}
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 sm:gap-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        {/* Search Input */}
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder={t('videoKaiwa.searchPlaceholder', 'Tìm kiếm phim, video bài học, chủ đề...')}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700/60 text-[15px] sm:text-xs font-medium text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center justify-center text-[10px] cursor-pointer font-bold"
                                    title={t('videoKaiwa.clearSearch', 'Xóa tìm kiếm')}
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* Filter Dropdowns Container */}
                        <div className="grid grid-cols-2 sm:flex items-center gap-2">
                            {/* Category Filter Dropdown */}
                            <div className="relative w-full sm:w-60">
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    className="w-full appearance-none pl-3 sm:pl-3.5 pr-7 sm:pr-8 py-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700/60 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer transition truncate"
                                >
                                    {activeCategories.map(cat => (
                                        <option key={cat.id} value={cat.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold py-1">
                                            {cat.title || cat.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            {/* Level Filter Dropdown */}
                            <div className="relative w-full sm:w-44">
                                <select
                                    value={selectedLevel}
                                    onChange={(e) => setSelectedLevel(e.target.value)}
                                    className="w-full appearance-none pl-3 sm:pl-3.5 pr-7 sm:pr-8 py-2 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700/60 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer transition"
                                >
                                    {activeLevels.map(lvl => (
                                        <option key={lvl.id} value={lvl.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold py-1">
                                            {lvl.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                    </div>

                    {/* ========================================================================= */}
                    {/* VIEW 1: FILTERED / SEARCH GRID VIEW (WHEN SEARCH OR SPECIFIC FILTER ACTIVE) */}
                    {/* ========================================================================= */}
                    {(searchQuery || selectedCategory !== 'all' || selectedLevel !== 'all') ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-200 dark:border-slate-800 pb-3">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight bg-gradient-to-r from-[#00d2ff] via-[#70bbfd] to-[#bfdbfe] bg-clip-text text-transparent select-none">
                                        {selectedCategory !== 'all' 
                                            ? (activeCategories.find(c => c.id === selectedCategory)?.title || t('videoKaiwa.selectedTopic', 'Chủ đề đã chọn'))
                                            : (searchQuery ? t('videoKaiwa.searchResultsFor', 'Kết quả tìm kiếm: "{query}"').replace('{query}', searchQuery) : t('videoKaiwa.allVideos', 'Tất cả video'))}
                                    </h2>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                                        {filteredVideos.length} video
                                    </span>
                                </div>

                                <button
                                    onClick={() => {
                                        setSelectedCategory('all');
                                        setSelectedLevel('all');
                                        setSearchQuery('');
                                    }}
                                    className="text-xs font-bold text-slate-400 hover:text-white transition cursor-pointer flex items-center gap-1"
                                >
                                    <span>{t('videoKaiwa.backToFull', '← Quay lại rạp phim đầy đủ')}</span>
                                </button>
                            </div>

                            {filteredVideos.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                                    {filteredVideos.map(video => (
                                        <VideoKaiwaMovieCard
                                            key={video.id}
                                            video={video}
                                            onSelectVideo={(v) => {
                                                setCurrentVideo(v);
                                                setActiveSubIndex(0);
                                            }}
                                            userIsAdmin={userIsAdmin}
                                            onEditVideo={(v) => {
                                                setEditingVideo(v);
                                                setIsAdminModalOpen(true);
                                            }}
                                            onDeleteVideo={handleDeleteVideo}
                                            formatDuration={formatDuration}
                                            cardWidthClass="w-full"
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                                    <Film className="w-12 h-12 text-slate-400 mx-auto opacity-40" />
                                    <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
                                        {t('videoKaiwa.noVideosFound', 'Không tìm thấy video nào phù hợp với bộ lọc hiện tại.')}
                                    </p>
                                    <button
                                        onClick={() => {
                                            setSelectedCategory('all');
                                            setSelectedLevel('all');
                                            setSearchQuery('');
                                        }}
                                        className="px-5 py-2.5 rounded-full bg-[#f494bc] hover:bg-[#f6a0c5] text-slate-950 font-black text-xs cursor-pointer shadow-[0_6px_18px_rgba(244,148,188,0.4)] hover:shadow-[0_10px_25px_rgba(244,148,188,0.7)] transition-all"
                                    >
                                        {t('videoKaiwa.clearAllFilters', 'Xóa tất cả bộ lọc')}
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* ========================================================================= */
                        /* VIEW 2: STREAMING THEMED CATEGORY ROWS (NETFLIX / MOVIE THEATER STYLE)     */
                        /* ========================================================================= */
                        <div className="space-y-6 sm:space-y-8">
                            {/* Row 1: Mới cập nhật & Nổi bật */}
                            {languageVideos.length > 0 && (
                                <VideoKaiwaCategoryRow
                                    title={isEnglishMode ? 'Video Shadowing Tiếng Anh (TOEIC & IELTS)' : t('videoKaiwa.trendingTitle', 'Mới Cập Nhật & Thịnh Hành')}
                                    titleGradient="from-[#00d2ff] via-[#70bbfd] to-[#bfdbfe]"
                                    videos={languageVideos}
                                    onSelectVideo={(v) => {
                                        setCurrentVideo(v);
                                        setActiveSubIndex(0);
                                    }}
                                    onViewAll={() => setSelectedCategory('all')}
                                    userIsAdmin={userIsAdmin}
                                    onEditVideo={(v) => {
                                        setEditingVideo(v);
                                        setIsAdminModalOpen(true);
                                    }}
                                    onDeleteVideo={handleDeleteVideo}
                                    formatDuration={formatDuration}
                                />
                            )}

                            {/* Rows 2+: Themed Categories */}
                            {activeCategories.filter(c => c.id !== 'all').map(cat => {
                                const catVideos = languageVideos.filter(v => v.category === cat.id);

                                return (
                                    <VideoKaiwaCategoryRow
                                        key={cat.id}
                                        title={cat.title || cat.label}
                                        titleGradient={cat.titleGradient}
                                        videos={catVideos}
                                        onSelectVideo={(v) => {
                                            setCurrentVideo(v);
                                            setActiveSubIndex(0);
                                        }}
                                        onViewAll={() => setSelectedCategory(cat.id)}
                                        userIsAdmin={userIsAdmin}
                                        onEditVideo={(v) => {
                                            setEditingVideo(v);
                                            setIsAdminModalOpen(true);
                                        }}
                                        onDeleteVideo={handleDeleteVideo}
                                        onAddNewVideo={() => {
                                            setEditingVideo({
                                                category: cat.id,
                                                level: isEnglishMode ? 'B2' : 'N3',
                                                targetLanguage: isEnglishMode ? 'en' : 'ja'
                                            });
                                            setIsAdminModalOpen(true);
                                        }}
                                        formatDuration={formatDuration}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Shadowing Practice Modal */}
            <VideoKaiwaShadowingModal
                isOpen={!!shadowingSub}
                onClose={() => setShadowingSub(null)}
                subtitle={shadowingSub}
                isEnglishVideo={isEnglishMode || currentVideo?.targetLanguage === 'en'}
                allKeywords={allVideoKeywords}
                allGrammar={allVideoGrammar}
                onReplayAudio={() => {
                    if (shadowingSub) {
                        seekHandlerRef.current?.(shadowingSub.start, true, shadowingSub.end);
                    }
                }}
                awardXP={awardXP}
            />

            {/* Admin Add/Edit Video Modal */}
            <VideoKaiwaAdminModal
                isOpen={isAdminModalOpen}
                onClose={() => {
                    setIsAdminModalOpen(false);
                    setEditingVideo(null);
                }}
                editingVideo={editingVideo}
                defaultLanguage={isEnglishMode ? 'en' : 'ja'}
                onSaveSuccess={(savedVid) => {
                    setNotification(t('videoKaiwa.videoPublishedSuccess', 'Đã xuất bản video thành công!'));
                    loadVideos();
                    setTimeout(() => setNotification(''), 3000);
                }}
            />
        </div>
    );
};

export default VideoKaiwaHub;
