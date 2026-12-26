import React, { useState, useEffect, useMemo } from 'react';
import {
    ArrowLeft, Volume2, Eye, EyeOff, Heart, Sparkles, Check, Plus,
    ChevronRight, Award, BookOpen, Repeat2, Lightbulb, Star
} from 'lucide-react';
import JapanSceneArtwork from './JapanSceneArtwork';
import { JAPAN_NPCS } from '../../data/japanLifeWorld';
import { JAPAN_LIFE_SCENARIOS } from '../../data/japanLifeScenarios';
import { normalizeJaKey } from '../../services/japanLifeService';
import { speakJapanese } from '../../utils/audio';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const JapanLifeDialogueView = ({
    location,
    timeOfDay,
    currentBond = 0,
    soundEnabled = true,
    existingFrontSet,
    dueSrsCount = 0,
    onBack,
    onSaveSingleVocab,
    onSaveChapterToSrs,
    onCompleteChapter,
    onStartSrsQuest,
}) => {
    const scenario = JAPAN_LIFE_SCENARIOS[location.id];
    const npc = JAPAN_NPCS[location.npcId];
    const turns = scenario?.turns || [];
    const vocabList = scenario?.vocab || [];

    const [turnIndex, setTurnIndex] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [showReading, setShowReading] = useState(true);
    const [showMeaning, setShowMeaning] = useState(true);
    const [inspectVocab, setInspectVocab] = useState(null);
    const [savingWord, setSavingWord] = useState(null);
    const [importingAll, setImportingAll] = useState(false);

    const [sessionYen, setSessionYen] = useState(0);
    const [sessionBond, setSessionBond] = useState(0);
    const [bestCount, setBestCount] = useState(0);
    const [isFinished, setIsFinished] = useState(false);

    const currentTurn = turns[turnIndex];

    const shuffledChoices = useMemo(() => {
        if (!currentTurn?.choices) return [];
        return [...currentTurn.choices].sort(() => Math.random() - 0.5);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.id, turnIndex]);

    const turnVocabChips = useMemo(() => {
        if (!currentTurn?.focusWords?.length) return [];
        return currentTurn.focusWords
            .map((fw) => vocabList.find((v) => v.front === fw))
            .filter(Boolean);
    }, [currentTurn, vocabList]);

    useEffect(() => {
        if (!isFinished && currentTurn?.ja && soundEnabled) {
            speakJapanese(currentTurn.ja, npc?.voice || 'female');
        }
    }, [turnIndex, isFinished, currentTurn?.ja, npc?.voice, soundEnabled]);

    if (!scenario || !npc) return null;

    const handlePickChoice = (choice) => {
        if (selectedChoice) return;
        setSelectedChoice(choice);
        setSessionYen((y) => y + (choice.yenDelta || 0));
        setSessionBond((b) => b + (choice.bondDelta || 0));
        if (choice.quality === 'best') {
            setBestCount((c) => c + 1);
            if (soundEnabled) sfxComboHit(turnIndex + 2);
        } else if (choice.quality === 'ok') {
            if (soundEnabled) sfxGoldClink();
        } else {
            if (soundEnabled) sfxFailThud();
        }
        if (choice.replyJa && soundEnabled) {
            setTimeout(() => speakJapanese(choice.replyJa, npc.voice || 'female'), 240);
        }
    };

    const handleNextTurn = () => {
        setInspectVocab(null);
        if (turnIndex + 1 < turns.length) {
            setTurnIndex((i) => i + 1);
            setSelectedChoice(null);
        } else {
            const totalYen = sessionYen + (location.rewardYen || 400);
            const stars = bestCount >= turns.length ? 3 : bestCount >= Math.ceil(turns.length / 2) ? 2 : 1;
            setIsFinished(true);
            if (soundEnabled) sfxVictoryFanfare();
            onCompleteChapter({
                location,
                npcId: npc.id,
                earnedYen: totalYen,
                earnedBond: sessionBond,
                stars,
                discoveredFronts: vocabList.map((v) => v.front),
            });
        }
    };

    const handleQuickSave = async (vocabItem) => {
        setSavingWord(vocabItem.front);
        try {
            await onSaveSingleVocab(vocabItem, location.title);
        } finally {
            setSavingWord(null);
        }
    };

    const handleBulkSave = async () => {
        setImportingAll(true);
        try {
            await onSaveChapterToSrs(location, vocabList);
        } finally {
            setImportingAll(false);
        }
    };

    const savedInChapter = vocabList.filter((v) => existingFrontSet.has(normalizeJaKey(v.front))).length;
    const progressPct = isFinished ? 100 : Math.round(((turnIndex + (selectedChoice ? 1 : 0)) / Math.max(1, turns.length)) * 100);

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:translate-y-0.5 active:border-b-2 transition-all"
                >
                    <ArrowLeft className="w-4 h-4" /> Bản đồ Tokyo
                </button>

                <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setShowReading((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition-all ${
                            showReading
                                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        あ Furigana
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowMeaning((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition-all ${
                            showMeaning
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        {showMeaning ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        Dịch nghĩa
                    </button>
                </div>
            </div>

            {/* Atmospheric Scene Container */}
            <div className="rounded-3xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
                <div className="relative">
                    <JapanSceneArtwork
                        sceneType={location.sceneType}
                        timeOfDay={location.recommendedTime || timeOfDay}
                        className="w-full h-40 sm:h-48"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                    {/* Scene Overlay Header */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[11px] font-black backdrop-blur-xs border border-white/15">
                            {location.level} • {location.title}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="px-2.5 py-1 rounded-full bg-amber-500/90 text-slate-950 text-[11px] font-black shadow-xs">
                                +¥{sessionYen}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/90 text-white text-[11px] font-black shadow-xs">
                                <Heart className="w-3 h-3 fill-current" /> {currentBond + sessionBond}
                            </span>
                        </div>
                    </div>

                    {/* NPC Portrait Bar */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400 shadow-lg flex items-center justify-center text-3xl shrink-0">
                                {npc.avatar}
                            </div>
                            <div className="text-white drop-shadow-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-black text-sm sm:text-base">{npc.name}</span>
                                    <span className="text-xs font-japanese text-amber-300 font-bold">{npc.jaName}</span>
                                </div>
                                <p className="text-[11px] text-slate-200 font-semibold">{npc.role}</p>
                            </div>
                        </div>

                        <div className="text-right text-white">
                            <span className="text-[11px] font-black font-mono bg-slate-950/65 px-2.5 py-1 rounded-lg border border-white/15">
                                {isFinished ? 'HOÀN THÀNH' : `Hội thoại ${turnIndex + 1}/${turns.length}`}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 bg-slate-200 dark:bg-slate-800 w-full">
                    <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                    />
                </div>

                {/* Main Body */}
                <div className="p-4 sm:p-5 space-y-4">
                    {!isFinished && currentTurn ? (
                        <>
                            {turnIndex === 0 && !selectedChoice && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/60">
                                    📖 {scenario.intro}
                                </p>
                            )}

                            {/* NPC Speech Bubble */}
                            <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-slate-800/90 border-2 border-sky-200 dark:border-slate-700 space-y-2">
                                <div className="flex items-start justify-between gap-2.5">
                                    <p className="text-base sm:text-lg font-japanese font-black text-slate-900 dark:text-white leading-relaxed">
                                        {currentTurn.ja}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => speakJapanese(currentTurn.ja, npc.voice || 'female')}
                                        className="w-9 h-9 rounded-xl bg-sky-500 hover:bg-sky-400 text-white border-b-3 border-sky-700 active:translate-y-0.5 flex items-center justify-center shrink-0 cursor-pointer transition-all"
                                        title="Nghe lại câu thoại"
                                    >
                                        <Volume2 className="w-4 h-4" />
                                    </button>
                                </div>
                                {showReading && (
                                    <p className="text-xs sm:text-sm font-japanese font-bold text-sky-700 dark:text-sky-300">
                                        {currentTurn.reading}
                                    </p>
                                )}
                                {showMeaning && (
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold pt-1 border-t border-sky-200/60 dark:border-slate-700">
                                        🇻🇳 {currentTurn.vi}
                                    </p>
                                )}
                            </div>

                            {/* Interactive Vocab Chips (1-Tap Inspect & Save to QuizKi SRS) */}
                            {turnVocabChips.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-[11px] font-black text-slate-500 dark:text-slate-400 mr-1">
                                            🏷️ Từ khóa trong câu:
                                        </span>
                                        {turnVocabChips.map((v) => {
                                            const isSaved = existingFrontSet.has(normalizeJaKey(v.front));
                                            const isInspected = inspectVocab?.front === v.front;
                                            return (
                                                <button
                                                    key={v.front}
                                                    type="button"
                                                    onClick={() => {
                                                        setInspectVocab(isInspected ? null : v);
                                                        speakJapanese(v.front);
                                                    }}
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                                                        isInspected
                                                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                                                            : isSaved
                                                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                                                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                                                    }`}
                                                >
                                                    <span className="font-japanese">{v.front}</span>
                                                    {isSaved && <Check className="w-3 h-3" />}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {inspectVocab && (
                                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border-2 border-emerald-300 dark:border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                                            <div className="space-y-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-base font-japanese font-black text-slate-900 dark:text-white">
                                                        {inspectVocab.front}
                                                    </span>
                                                    <span className="text-xs font-japanese font-bold text-sky-600 dark:text-sky-400">
                                                        ({inspectVocab.hiragana})
                                                    </span>
                                                    {inspectVocab.sinoVietnamese && (
                                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                                                            {inspectVocab.sinoVietnamese}
                                                        </span>
                                                    )}
                                                    <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-black">
                                                        {inspectVocab.level}
                                                    </span>
                                                </div>
                                                <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                                                    {inspectVocab.back}
                                                </p>
                                                {inspectVocab.example && (
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        💬 {inspectVocab.example} — {inspectVocab.exampleMeaning}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => speakJapanese(inspectVocab.front)}
                                                    className="p-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer"
                                                    title="Phát âm"
                                                >
                                                    <Volume2 className="w-4 h-4" />
                                                </button>
                                                {existingFrontSet.has(normalizeJaKey(inspectVocab.front)) ? (
                                                    <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                                                        <Check className="w-3.5 h-3.5" /> Đã có SRS
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={savingWord === inspectVocab.front}
                                                        onClick={() => handleQuickSave(inspectVocab)}
                                                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                                                    >
                                                        <Plus className="w-3.5 h-3.5" /> Lưu vào SRS
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Dialogue Choices OR Feedback Reaction */}
                            {!selectedChoice ? (
                                <div className="space-y-2.5">
                                    <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Bạn sẽ đáp lại thế nào?
                                    </p>
                                    {shuffledChoices.map((ch, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-stretch gap-2"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => handlePickChoice(ch)}
                                                className="flex-1 text-left p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 hover:bg-emerald-50/70 dark:hover:bg-slate-700/80 border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer space-y-1"
                                            >
                                                <div className="flex items-start gap-2.5">
                                                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                                                        {idx + 1}
                                                    </span>
                                                    <div className="min-w-0 space-y-0.5">
                                                        <p className="text-sm sm:text-base font-japanese font-bold text-slate-900 dark:text-white leading-snug">
                                                            {ch.ja}
                                                        </p>
                                                        {showReading && (
                                                            <p className="text-[11px] font-japanese text-slate-500 dark:text-slate-400">
                                                                {ch.reading}
                                                            </p>
                                                        )}
                                                        {showMeaning && (
                                                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                                                                {ch.vi}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => speakJapanese(ch.ja)}
                                                className="px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer flex items-center justify-center shrink-0"
                                                title="Nghe thử câu này"
                                            >
                                                <Volume2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="space-y-3 animate-fade-in">
                                    {/* NPC Reaction Box */}
                                    <div className={`p-4 rounded-2xl border-2 space-y-2 ${
                                        selectedChoice.quality === 'best'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                                            : selectedChoice.quality === 'ok'
                                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700'
                                                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700'
                                    }`}>
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <span className={`text-xs font-black uppercase tracking-wider ${
                                                selectedChoice.quality === 'best'
                                                    ? 'text-emerald-700 dark:text-emerald-300'
                                                    : selectedChoice.quality === 'ok'
                                                        ? 'text-amber-700 dark:text-amber-300'
                                                        : 'text-rose-700 dark:text-rose-300'
                                            }`}>
                                                {selectedChoice.quality === 'best'
                                                    ? '✨ Quá chuẩn bản xứ!'
                                                    : selectedChoice.quality === 'ok'
                                                        ? '👍 Giao tiếp ổn!'
                                                        : '😅 Chưa tự nhiên lắm'}
                                            </span>
                                            <div className="flex items-center gap-2 text-xs font-black">
                                                <span className="text-amber-600 dark:text-amber-400">+¥{selectedChoice.yenDelta}</span>
                                                {selectedChoice.bondDelta > 0 && (
                                                    <span className="text-rose-500 dark:text-rose-400">+♥{selectedChoice.bondDelta}</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="text-sm sm:text-base font-japanese font-black text-slate-900 dark:text-white">
                                                    {npc.avatar} {selectedChoice.replyJa}
                                                </p>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-0.5">
                                                    {selectedChoice.replyVi}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => speakJapanese(selectedChoice.replyJa, npc.voice || 'female')}
                                                className="p-2 rounded-xl bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer shrink-0"
                                            >
                                                <Volume2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Cultural / Kaiwa Nuance Tip */}
                                    <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 flex items-start gap-2.5">
                                        <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                        <p className="text-xs text-slate-700 dark:text-slate-200 font-semibold leading-relaxed">
                                            <span className="font-black text-sky-700 dark:text-sky-300">Mẹo sống tại Nhật: </span>
                                            {selectedChoice.tip}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleNextTurn}
                                        className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm"
                                    >
                                        <span>{turnIndex + 1 < turns.length ? 'Tiếp tục hội thoại' : 'Hoàn thành trải nghiệm'}</span>
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        /* Chapter Complete Summary + 1-Tap QuizKi SRS Import */
                        <div className="space-y-4 text-center py-2 animate-fade-in">
                            <div className="flex items-center justify-center gap-1.5">
                                {[1, 2, 3].map((s) => {
                                    const earned = (bestCount >= turns.length ? 3 : bestCount >= Math.ceil(turns.length / 2) ? 2 : 1) >= s;
                                    return (
                                        <Star
                                            key={s}
                                            className={`w-9 h-9 ${earned ? 'text-amber-400 fill-amber-400 drop-shadow-xs' : 'text-slate-300 dark:text-slate-700'}`}
                                        />
                                    );
                                })}
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                    おつかれさま！Hoàn thành {location.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                    Bạn đã mở khóa {vocabList.length} từ vựng thực chiến tại {location.title}.
                                </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                                    <p className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">Tiền Yên</p>
                                    <p className="text-lg font-black text-amber-700 dark:text-amber-300">+¥{sessionYen + (location.rewardYen || 400)}</p>
                                </div>
                                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                                    <p className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-400">Thân mật</p>
                                    <p className="text-lg font-black text-rose-600 dark:text-rose-300">+♥{sessionBond}</p>
                                </div>
                                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                                    <p className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">Kinh nghiệm</p>
                                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-300">+{location.rewardXp || 15} XP</p>
                                </div>
                            </div>

                            {/* Vocab Checklist & 1-Tap Save to QuizKi SRS */}
                            <div className="text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                                        <BookOpen className="w-4 h-4 text-emerald-500" />
                                        Từ vựng thu thập ({savedInChapter}/{vocabList.length} trong SRS)
                                    </span>
                                    <button
                                        type="button"
                                        disabled={importingAll || savedInChapter >= vocabList.length}
                                        onClick={handleBulkSave}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 border-b-3 border-emerald-700 text-white text-xs font-black cursor-pointer active:translate-y-0.5"
                                    >
                                        {savedInChapter >= vocabList.length ? (
                                            <><Check className="w-3.5 h-3.5" /> Đã lưu tất cả</>
                                        ) : (
                                            <><Plus className="w-3.5 h-3.5" /> {importingAll ? 'Đang lưu...' : 'Lưu cả bài vào Sổ tay SRS'}</>
                                        )}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {vocabList.map((v) => {
                                        const isSaved = existingFrontSet.has(normalizeJaKey(v.front));
                                        return (
                                            <div
                                                key={v.front}
                                                className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => speakJapanese(v.front)}
                                                    className="text-left min-w-0 flex-1 cursor-pointer"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-japanese font-black text-sm text-slate-900 dark:text-white truncate">{v.front}</span>
                                                        <span className="font-japanese text-[11px] text-sky-600 dark:text-sky-400 truncate">{v.hiragana}</span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{v.back}</p>
                                                </button>
                                                {isSaved ? (
                                                    <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black shrink-0">
                                                        ✓ SRS
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={savingWord === v.front}
                                                        onClick={() => handleQuickSave(v)}
                                                        className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[11px] font-black cursor-pointer shrink-0"
                                                    >
                                                        + Lưu
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={onStartSrsQuest}
                                    className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Repeat2 className="w-4 h-4" />
                                    <span>
                                        {dueSrsCount > 0
                                            ? `Nhận ca Săn Từ SRS (${dueSrsCount} thẻ đến hạn)`
                                            : 'Chơi Ca Làm Thêm SRS với thẻ của bạn'}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-black cursor-pointer"
                                >
                                    Quay lại Bản đồ Tokyo
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JapanLifeDialogueView;
