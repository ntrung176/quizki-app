import React, { useState, useEffect, useMemo } from 'react';
import {
    ArrowLeft, Volume2, Repeat2, Flame, CheckCircle2, XCircle,
    Sparkles, Headphones, Eye, RotateCw, Award
} from 'lucide-react';
import JapanSceneArtwork from './JapanSceneArtwork';
import { JAPAN_NPCS } from '../../data/japanLifeWorld';
import { buildSrsQuestOptions } from '../../services/japanLifeService';
import { getCardPreviewIntervals } from '../../utils/srs';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const SHIFT_CUSTOMERS = [
    { npc: JAPAN_NPCS.sato, scene: 'konbini', prompt: 'Khách hỏi ý nghĩa từ trên kệ hàng Konbini!' },
    { npc: JAPAN_NPCS.kenji, scene: 'izakaya', prompt: 'Master Kenji đố bạn đọc thực đơn đêm Shinjuku!' },
    { npc: JAPAN_NPCS.haruka, scene: 'cafe', prompt: 'Haruka kiểm tra nhanh từ vựng trong ca làm thêm!' },
    { npc: JAPAN_NPCS.station_staff, scene: 'station', prompt: 'Biển báo điện tử ở Ga Shinjuku vừa nhấp nháy!' },
    { npc: JAPAN_NPCS.tanaka, scene: 'sharehouse', prompt: 'Cô Tanaka hỏi bạn từ mới ghi trong sổ tay!' },
];

const SRS_RATING_BUTTONS = [
    {
        id: 'again',
        label: 'Quên',
        color: 'bg-rose-500 hover:bg-rose-400 border-rose-700 text-white',
    },
    {
        id: 'hard',
        label: 'Khó',
        color: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-white',
    },
    {
        id: 'good',
        label: 'Tốt',
        color: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white',
    },
    {
        id: 'easy',
        label: 'Dễ',
        color: 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white',
    },
];

const JapanSrsEncounterModal = ({
    queueCards = [],
    allJaCards = [],
    isDueQueue = true,
    soundEnabled = true,
    onRateCardSrs,
    onBack,
    onCompleteShift,
}) => {
    const sessionCards = useMemo(() => queueCards.slice(0, 12), [queueCards]);

    const [index, setIndex] = useState(0);
    const [playStyle, setPlayStyle] = useState('quiz'); // 'quiz' | 'flashcard'
    const [listeningMode, setListeningMode] = useState(false);
    const [quizDirection, setQuizDirection] = useState('jp_to_vi'); // 'jp_to_vi' | 'vi_to_jp'
    const [answered, setAnswered] = useState(false);
    const [wasCorrect, setWasCorrect] = useState(null);
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [isRatingSaving, setIsRatingSaving] = useState(false);

    const [combo, setCombo] = useState(0);
    const [bestCombo, setBestCombo] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [earnedYen, setEarnedYen] = useState(0);
    const [reviewedCount, setReviewedCount] = useState(0);
    const [finished, setFinished] = useState(false);

    const currentCard = sessionCards[index];
    const customer = SHIFT_CUSTOMERS[index % SHIFT_CUSTOMERS.length];

    const options = useMemo(() => {
        if (!currentCard) return [];
        return buildSrsQuestOptions(currentCard, allJaCards, quizDirection);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentCard?.id, index, quizDirection]);

    const previewIntervals = useMemo(() => {
        if (!currentCard) return { again: '1p', hard: '10p', good: '1 ngày', easy: '4 ngày' };
        try {
            return getCardPreviewIntervals(currentCard) || {};
        } catch {
            return { again: '1p', hard: '10p', good: '1 ngày', easy: '4 ngày' };
        }
    }, [currentCard]);

    useEffect(() => {
        if (!finished && currentCard?.front && soundEnabled && (listeningMode || quizDirection === 'jp_to_vi')) {
            playGameAiVoice(currentCard, 'female');
        }
        return () => { stopGameAiVoice(); };
    }, [index, finished, currentCard, listeningMode, quizDirection, soundEnabled]);

    if (sessionCards.length === 0) {
        return (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-center space-y-4">
                <div className="text-5xl">🎴</div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Chưa có thẻ từ vựng tiếng Nhật nào trong Sổ tay!
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Hãy ghé thăm một địa điểm trên Bản đồ Tokyo (như Nhà trọ Asagaya hoặc Konbini 24h) và bấm <b>"Lưu vào SRS"</b> để bắt đầu Ca Làm Thêm Săn Từ SRS nhé!
                </p>
                <button
                    type="button"
                    onClick={onBack}
                    className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                    Về Bản đồ Tokyo khám phá ngay
                </button>
            </div>
        );
    }

    const handleQuizPick = (opt, idx) => {
        if (answered) return;
        setSelectedIdx(idx);
        setAnswered(true);
        const ok = Boolean(opt.isCorrect);
        setWasCorrect(ok);
        if (ok) {
            const nextCombo = combo + 1;
            setCombo(nextCombo);
            setBestCombo((b) => Math.max(b, nextCombo));
            setCorrectCount((c) => c + 1);
            setEarnedYen((y) => y + 120 + Math.min(80, nextCombo * 15));
            if (soundEnabled) sfxComboHit(nextCombo);
        } else {
            setCombo(0);
            setEarnedYen((y) => y + 30);
            if (soundEnabled) sfxFailThud();
        }
        if (currentCard?.front && soundEnabled && quizDirection === 'vi_to_jp') {
            playGameAiVoice(currentCard, 'female');
        }
    };

    const handleFlashcardReveal = () => {
        if (answered) return;
        setAnswered(true);
        setWasCorrect(null);
        if (soundEnabled) sfxGoldClink();
        if (currentCard?.front && soundEnabled) playGameAiVoice(currentCard, 'female');
    };

    const handleCommitSrsRating = async (rating) => {
        if (!currentCard || isRatingSaving) return;
        setIsRatingSaving(true);
        try {
            if (playStyle === 'flashcard') {
                const ok = rating === 'good' || rating === 'easy';
                if (ok) {
                    const nextCombo = combo + 1;
                    setCombo(nextCombo);
                    setBestCombo((b) => Math.max(b, nextCombo));
                    setCorrectCount((c) => c + 1);
                    setEarnedYen((y) => y + 120 + Math.min(60, nextCombo * 15));
                } else {
                    setCombo(0);
                    setEarnedYen((y) => y + 30);
                }
            }

            // REAL QuizKi Anki SRS update (persists to Firestore + dailyActivity + XP)
            if (onRateCardSrs) {
                await onRateCardSrs(currentCard.id, rating);
            }

            const nextReviewed = reviewedCount + 1;
            setReviewedCount(nextReviewed);

            if (index + 1 < sessionCards.length) {
                setIndex((i) => i + 1);
                setAnswered(false);
                setWasCorrect(null);
                setSelectedIdx(null);
            } else {
                setFinished(true);
                if (soundEnabled) sfxVictoryFanfare();
                if (onCompleteShift) {
                    onCompleteShift({
                        reviewedCount: nextReviewed,
                        correctCount: correctCount + (playStyle === 'flashcard' && (rating === 'good' || rating === 'easy') ? 1 : 0),
                        bestCombo,
                        earnedYen: earnedYen + (playStyle === 'flashcard' ? 120 : 0),
                    });
                }
            }
        } finally {
            setIsRatingSaving(false);
        }
    };

    const recommendedRating = wasCorrect === true ? 'good' : wasCorrect === false ? 'again' : null;
    const progressPct = finished ? 100 : Math.round(((index + (answered ? 0.5 : 0)) / sessionCards.length) * 100);

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:translate-y-0.5 active:border-b-2"
                >
                    <ArrowLeft className="w-4 h-4" /> Thoát ca SRS
                </button>

                <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                        type="button"
                        onClick={() => {
                            setPlayStyle((s) => (s === 'quiz' ? 'flashcard' : 'quiz'));
                            setAnswered(false);
                            setSelectedIdx(null);
                            setWasCorrect(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                        {playStyle === 'quiz' ? 'Chế độ: Trắc nghiệm' : 'Chế độ: Lật thẻ'}
                    </button>
                    {playStyle === 'quiz' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setListeningMode((v) => !v)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                                    listeningMode
                                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                <Headphones className="w-3.5 h-3.5" /> Nghe đoán
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setQuizDirection((d) => (d === 'jp_to_vi' ? 'vi_to_jp' : 'jp_to_vi'));
                                    setAnswered(false);
                                    setSelectedIdx(null);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 text-[11px] font-black text-sky-700 dark:text-sky-300 cursor-pointer"
                            >
                                {quizDirection === 'jp_to_vi' ? 'JP → VN' : 'VN → JP'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Encounter Card */}
            <div className="rounded-3xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
                <div className="relative">
                    <JapanSceneArtwork sceneType={customer.scene} timeOfDay="night" className="w-full h-32 sm:h-36" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-black shadow-xs">
                            <Repeat2 className="w-3.5 h-3.5" />
                            {isDueQueue ? 'ĐỒNG BỘ SRS THỰC TẾ' : 'LUYỆN THẺ SỔ TAY'}
                        </span>
                        <div className="flex items-center gap-1.5">
                            {combo > 0 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500 text-white text-[11px] font-black">
                                    <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
                                </span>
                            )}
                            <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">
                                +¥{earnedYen}
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-10 h-10 rounded-xl bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400 flex items-center justify-center text-2xl shrink-0">
                                {customer.npc.avatar}
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs font-black truncate">{customer.npc.name} ({customer.npc.jaName})</p>
                                <p className="text-[11px] text-slate-200 truncate">{customer.prompt}</p>
                            </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-950/70 text-[11px] font-mono font-black shrink-0">
                            {Math.min(index + 1, sessionCards.length)}/{sessionCards.length}
                        </span>
                    </div>
                </div>

                <div className="h-1.5 bg-slate-200 dark:bg-slate-800">
                    <div
                        className="h-full bg-gradient-to-r from-amber-400 via-emerald-500 to-sky-500 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                    />
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                    {!finished && currentCard ? (
                        <>
                            {/* Question Prompt Box */}
                            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700 text-center space-y-2">
                                {playStyle === 'quiz' && quizDirection === 'vi_to_jp' ? (
                                    <>
                                        <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                                            Chọn từ tiếng Nhật đúng
                                        </span>
                                        <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                                            {currentCard.back}
                                        </p>
                                    </>
                                ) : listeningMode && !answered ? (
                                    <div className="space-y-3 py-2">
                                        <button
                                            type="button"
                                            onClick={() => playGameAiVoice(currentCard, 'female')}
                                            className="w-16 h-16 mx-auto rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white flex items-center justify-center cursor-pointer active:translate-y-0.5 shadow-md"
                                        >
                                            <Volume2 className="w-8 h-8" />
                                        </button>
                                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                            Bấm loa để nghe phát âm & chọn nghĩa đúng
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-center gap-2.5">
                                            <span className="text-3xl sm:text-4xl font-japanese font-black text-slate-900 dark:text-white">
                                                {currentCard.front}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => playGameAiVoice(currentCard, 'female')}
                                                className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 dark:hover:bg-sky-900/60 text-sky-600 dark:text-sky-400 flex items-center justify-center cursor-pointer"
                                            >
                                                <Volume2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                        {currentCard.hiragana && currentCard.hiragana !== currentCard.front && (answered || playStyle === 'quiz') && (
                                            <p className="text-sm font-japanese font-bold text-sky-600 dark:text-sky-400">
                                                {currentCard.hiragana}
                                            </p>
                                        )}
                                        {currentCard.sinoVietnamese && answered && (
                                            <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-black">
                                                {currentCard.sinoVietnamese}
                                            </span>
                                        )}
                                    </div>
                                )}

                                {answered && (
                                    <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 animate-fade-in">
                                        <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
                                            {currentCard.front} — {currentCard.back}
                                        </p>
                                        {currentCard.example && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                💬 {currentCard.example}
                                                {currentCard.exampleMeaning ? ` (${currentCard.exampleMeaning})` : ''}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Quiz Choices OR Flashcard Reveal */}
                            {playStyle === 'quiz' ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {options.map((opt, idx) => {
                                        let cls = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-100';
                                        if (answered) {
                                            if (opt.isCorrect) {
                                                cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                                            } else if (selectedIdx === idx) {
                                                cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-300';
                                            } else {
                                                cls = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 opacity-55';
                                            }
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                disabled={answered}
                                                onClick={() => handleQuizPick(opt, idx)}
                                                className={`p-3.5 rounded-2xl border-2 border-b-4 text-left font-bold text-sm transition-all cursor-pointer active:translate-y-0.5 active:border-b-2 flex items-center justify-between gap-2 ${cls}`}
                                            >
                                                <div className="min-w-0">
                                                    <span className={`${quizDirection === 'vi_to_jp' ? 'font-japanese text-base' : ''} font-black block`}>
                                                        {opt.label}
                                                    </span>
                                                    {opt.sub && answered && (
                                                        <span className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 block">
                                                            {opt.sub}
                                                        </span>
                                                    )}
                                                </div>
                                                {answered && opt.isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                                                {answered && selectedIdx === idx && !opt.isCorrect && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : !answered ? (
                                <button
                                    type="button"
                                    onClick={handleFlashcardReveal}
                                    className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Eye className="w-4 h-4" /> Hiện đáp án & Đánh giá SRS
                                </button>
                            ) : null}

                            {/* REAL Anki SRS 4-Level Rating Bar (Commits straight into QuizKi SRS!) */}
                            {answered && (
                                <div className="space-y-2 pt-1 animate-fade-in">
                                    <p className="text-[11px] font-black text-center text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        Chấm mức nhớ để cập nhật lịch SRS QuizKi của bạn
                                    </p>
                                    <div className="grid grid-cols-4 gap-2">
                                        {SRS_RATING_BUTTONS.map((btn) => {
                                            const isRecommended = recommendedRating === btn.id;
                                            return (
                                                <button
                                                    key={btn.id}
                                                    type="button"
                                                    disabled={isRatingSaving}
                                                    onClick={() => handleCommitSrsRating(btn.id)}
                                                    className={`py-2.5 px-2 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 font-black text-xs transition-all cursor-pointer flex flex-col items-center gap-0.5 disabled:opacity-50 ${btn.color} ${
                                                        isRecommended ? 'ring-2 ring-offset-2 ring-amber-400 dark:ring-offset-slate-900 scale-[1.03]' : ''
                                                    }`}
                                                >
                                                    <span>{btn.label}</span>
                                                    <span className="text-[10px] opacity-90 font-mono font-bold">
                                                        {previewIntervals?.[btn.id] || ''}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        /* Shift Complete Summary */
                        <div className="text-center py-3 space-y-4 animate-fade-in">
                            <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700 flex items-center justify-center">
                                <Award className="w-9 h-9 text-amber-500" />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                    Hoàn thành Ca Làm Thêm SRS!
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                    Toàn bộ {reviewedCount} thẻ đã được cập nhật lịch ôn tập Anki SRS & cộng XP trực tiếp vào hồ sơ QuizKi.
                                </p>
                            </div>
                            <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                                    <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">Thẻ SRS</p>
                                    <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">{reviewedCount}</p>
                                </div>
                                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                                    <p className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase">Lương ca</p>
                                    <p className="text-lg font-black text-amber-700 dark:text-amber-300">+¥{earnedYen}</p>
                                </div>
                                <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                                    <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase">Max Combo</p>
                                    <p className="text-lg font-black text-orange-600 dark:text-orange-300">x{bestCombo}</p>
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-sm font-black cursor-pointer inline-flex items-center justify-center gap-2"
                                >
                                    <Sparkles className="w-4 h-4" /> Quay lại Bản đồ Tokyo
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JapanSrsEncounterModal;
