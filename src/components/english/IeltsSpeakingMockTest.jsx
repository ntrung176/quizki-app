import React, { useState, useEffect, useRef } from 'react';
import {
    Mic, MicOff, Volume2, Clock, Loader2, ChevronLeft,
    ChevronRight, CheckCircle2, FileText
} from 'lucide-react';
import { IELTS_SPEAKING_SETS } from '../../data/english/englishSpeakingData';
import { evaluateIeltsSpeakingMock } from '../../services/ai/englishSpeakingAiService';
import { ENGLISH_ACCENTS, getEnglishAccent, setEnglishAccent, speakEnglishWithAccent } from '../../utils/audio';
import { useExplanationLanguage } from '../../hooks/useExplanationLanguage';
import { callWhisperSTT } from '../../utils/aiProvider';
import { AiCreditPill } from '../ui/AiCreditBadge';
import { showToast } from '../../utils/toast';
import IeltsSpeakingScorecard from './IeltsSpeakingScorecard';

const formatTimer = (sec) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
};

const IeltsSpeakingMockTest = ({ aiCreditsRemaining = null, canUserUseAI = true, awardXP }) => {
    const { explanationLanguage, setExplanationLanguage } = useExplanationLanguage();
    const [selectedSetId, setSelectedSetId] = useState(IELTS_SPEAKING_SETS[0].id);
    const [accent, setAccentState] = useState(() => getEnglishAccent());
    const [stage, setStage] = useState('lobby'); // 'lobby' | 'part1' | 'part2_prep' | 'part2_speak' | 'part3' | 'result'

    const [qIndex, setQIndex] = useState(0);
    const [responses, setResponses] = useState([]); // { part, question, answer }
    const [currentAnswer, setCurrentAnswer] = useState('');
    const [cueNotes, setCueNotes] = useState('');
    const [secondsLeft, setSecondsLeft] = useState(60);

    // Speech recording states
    const [isListening, setIsListening] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const recognitionRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const micStreamRef = useRef(null);
    const gotWebSpeechRef = useRef(false);

    // Grading states
    const [isGrading, setIsGrading] = useState(false);
    const [report, setReport] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const activeSet = IELTS_SPEAKING_SETS.find(s => s.id === selectedSetId) || IELTS_SPEAKING_SETS[0];

    const cleanupMic = () => {
        if (recognitionRef.current) {
            try { recognitionRef.current.abort(); } catch (_) {}
            recognitionRef.current = null;
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try { mediaRecorderRef.current.stop(); } catch (_) {}
            mediaRecorderRef.current = null;
        }
        if (micStreamRef.current) {
            try { micStreamRef.current.getTracks().forEach(t => t.stop()); } catch (_) {}
            micStreamRef.current = null;
        }
        setIsListening(false);
    };

    useEffect(() => () => cleanupMic(), []);

    // Part 2 Prep (60s) & Speaking (120s) Countdown Timer
    useEffect(() => {
        if (stage !== 'part2_prep' && stage !== 'part2_speak') return;
        const timer = setInterval(() => {
            setSecondsLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    if (stage === 'part2_prep') {
                        setStage('part2_speak');
                        setSecondsLeft(120);
                        speakEnglishWithAccent('Your preparation time is over. Please begin speaking now.', accent);
                    } else {
                        cleanupMic();
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [stage, accent]);

    const currentQuestionText = () => {
        if (stage === 'part1') return activeSet.part1[qIndex] || '';
        if (stage === 'part2_prep' || stage === 'part2_speak') return activeSet.part2.prompt;
        if (stage === 'part3') return activeSet.part3[qIndex] || '';
        return '';
    };

    const startMockExam = () => {
        cleanupMic();
        setResponses([]);
        setCurrentAnswer('');
        setCueNotes('');
        setReport(null);
        setErrorMsg('');
        setQIndex(0);
        setStage('part1');
        speakEnglishWithAccent(activeSet.part1[0], accent);
    };

    const handleToggleMic = async () => {
        if (isListening) {
            cleanupMic();
            return;
        }

        try {
            gotWebSpeechRef.current = false;
            audioChunksRef.current = [];

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            micStreamRef.current = stream;
            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            recorder.onstop = async () => {
                if (gotWebSpeechRef.current) return;
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                if (blob.size > 1200) {
                    setIsTranscribing(true);
                    try {
                        const text = await callWhisperSTT(blob, 'en');
                        if (text && text.trim()) {
                            setCurrentAnswer(prev => (prev ? `${prev} ${text.trim()}` : text.trim()));
                        }
                    } catch (err) {
                        showToast(err?.message || 'Không thể nhận diện giọng nói. Bạn có thể gõ câu trả lời trực tiếp.', 'warning');
                    } finally {
                        setIsTranscribing(false);
                    }
                }
            };

            recorder.start();
            setIsListening(true);

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const rec = new SpeechRecognition();
                recognitionRef.current = rec;
                rec.lang = accent === 'random' ? 'en-US' : accent;
                rec.continuous = true;
                rec.interimResults = false;
                rec.onresult = (event) => {
                    let appended = '';
                    for (let i = event.resultIndex; i < event.results.length; i++) {
                        if (event.results[i].isFinal) {
                            appended += event.results[i][0].transcript + ' ';
                        }
                    }
                    if (appended.trim()) {
                        gotWebSpeechRef.current = true;
                        setCurrentAnswer(prev => (prev ? `${prev} ${appended.trim()}` : appended.trim()));
                    }
                };
                rec.onerror = () => {};
                rec.start();
            }
        } catch (_) {
            showToast('Không truy cập được micro — bạn vẫn có thể nhập câu trả lời bằng bàn phím.', 'warning');
        }
    };

    const handleNextStep = () => {
        cleanupMic();
        const qText = currentQuestionText();
        const partLabel = stage === 'part1' ? 'Part 1' : stage === 'part3' ? 'Part 3' : 'Part 2 (Cue Card)';
        const updatedResponses = [...responses, { part: partLabel, question: qText, answer: currentAnswer.trim() }];
        setResponses(updatedResponses);
        setCurrentAnswer('');

        if (stage === 'part1') {
            if (qIndex + 1 < activeSet.part1.length) {
                const nextIdx = qIndex + 1;
                setQIndex(nextIdx);
                speakEnglishWithAccent(activeSet.part1[nextIdx], accent);
            } else {
                setStage('part2_prep');
                setSecondsLeft(60);
                speakEnglishWithAccent('Now let us move to Part 2. You have one minute to prepare your cue card.', accent);
            }
        } else if (stage === 'part2_speak') {
            setStage('part3');
            setQIndex(0);
            speakEnglishWithAccent(activeSet.part3[0], accent);
        } else if (stage === 'part3') {
            if (qIndex + 1 < activeSet.part3.length) {
                const nextIdx = qIndex + 1;
                setQIndex(nextIdx);
                speakEnglishWithAccent(activeSet.part3[nextIdx], accent);
            } else {
                setStage('result');
            }
        }
    };

    const handleEvaluateWithAi = async () => {
        if (!canUserUseAI) {
            setErrorMsg('Vui lòng đăng nhập để sử dụng Giám khảo AI chấm Band Speaking.');
            return;
        }
        const hasAnyAnswer = responses.some(r => r.answer && r.answer.length >= 5);
        if (!hasAnyAnswer) {
            setErrorMsg('Bạn chưa ghi lại câu trả lời nào để AI đánh giá.');
            return;
        }
        setIsGrading(true);
        setErrorMsg('');
        try {
            const res = await evaluateIeltsSpeakingMock({
                setTopic: activeSet.topic,
                responses
            });
            setReport(res);
            if (awardXP) awardXP(35);
            showToast('Giám khảo AI đã hoàn tất chấm Band IELTS Speaking!', 'success');
        } catch (err) {
            setErrorMsg(err?.message || 'Không thể chấm điểm Speaking lúc này.');
        } finally {
            setIsGrading(false);
        }
    };

    // LOBBY VIEW
    if (stage === 'lobby') {
        return (
            <div className="space-y-4 animate-fade-in">
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span className="px-2.5 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-black">
                                IELTS Speaking Full Mock Test
                            </span>
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                                Phòng Thi Thử IELTS Speaking (Part 1 → 2 → 3)
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                Giám khảo đọc câu hỏi giọng bản xứ • Cue Card bấm giờ 1 phút chuẩn bị + 2 phút nói • AI chấm Band 0–9.0 theo 4 tiêu chí.
                            </p>
                        </div>
                        <AiCreditPill credits={aiCreditsRemaining} />
                    </div>

                    {/* Examiner Accent Selector (Fixed a.id bug) + Feedback Language Toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-extrabold text-slate-500 mr-0.5">Giọng giám khảo:</span>
                            {[...ENGLISH_ACCENTS, { id: 'random', short: '4 giọng', flag: '🎲' }].map(a => (
                                <button
                                    key={a.id}
                                    type="button"
                                    onClick={() => { setEnglishAccent(a.id); setAccentState(a.id); }}
                                    className={`px-2.5 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
                                        accent === a.id
                                            ? 'bg-sky-500 text-white border-b-2 border-sky-700'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    {a.flag} {a.short}
                                </button>
                            ))}
                        </div>
                        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700" title="Ngôn ngữ nhận xét Band AI">
                            <span className="text-[10px] font-bold text-slate-500 px-1.5">Nhận xét:</span>
                            {[
                                { id: 'vi', label: '🇻🇳 VI' },
                                { id: 'en', label: '🇬🇧 EN' }
                            ].map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setExplanationLanguage(opt.id)}
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                                        explanationLanguage === opt.id
                                            ? (opt.id === 'en' ? 'bg-sky-500 text-white' : 'bg-emerald-500 text-white')
                                            : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Topic Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {IELTS_SPEAKING_SETS.map(s => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={() => setSelectedSetId(s.id)}
                                className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1.5 ${
                                    selectedSetId === s.id
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-xs'
                                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                                }`}
                            >
                                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">{s.badge}</span>
                                <p className="text-sm font-black text-slate-900 dark:text-white">{s.title}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{s.part2.prompt}</p>
                            </button>
                        ))}
                    </div>

                    {/* Band 8.0 Vocab Preview for selected topic */}
                    <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                        <p className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300">
                            Gợi ý từ vựng Band 8.0 cho chủ đề &ldquo;{activeSet.topic}&rdquo;:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {activeSet.vocabHints.map((v, i) => (
                                <span key={i} className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200">
                                    {v}
                                </span>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={startMockExam}
                        className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <Mic className="w-4 h-4" /> Bắt đầu thi thử Speaking ngay
                    </button>
                </div>
            </div>
        );
    }

    // RESULT & AI SCORECARD VIEW
    if (stage === 'result') {
        return (
            <IeltsSpeakingScorecard
                responses={responses}
                report={report}
                isGrading={isGrading}
                errorMsg={errorMsg}
                accent={accent}
                onEvaluate={handleEvaluateWithAi}
                onBackToLobby={() => setStage('lobby')}
            />
        );
    }

    // ACTIVE EXAM STAGE (Part 1, Part 2 Prep, Part 2 Speak, Part 3)
    const isPart2Prep = stage === 'part2_prep';
    const isPart2Speak = stage === 'part2_speak';

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-xs">
                {/* Progress & Part Pill */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => { cleanupMic(); setStage('lobby'); }}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-extrabold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" /> Thoát
                        </button>
                        <span className="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                            {stage === 'part1' && `Part 1 • Câu ${qIndex + 1}/${activeSet.part1.length}`}
                            {isPart2Prep && 'Part 2 • Chuẩn bị Cue Card (1 phút)'}
                            {isPart2Speak && 'Part 2 • Nói liên tục (2 phút)'}
                            {stage === 'part3' && `Part 3 • Thảo luận ${qIndex + 1}/${activeSet.part3.length}`}
                        </span>
                    </div>

                    {(isPart2Prep || isPart2Speak) && (
                        <span className={`px-3 py-1 rounded-xl text-xs font-mono font-black inline-flex items-center gap-1.5 ${
                            secondsLeft <= 15
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 animate-pulse'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}>
                            <Clock className="w-3.5 h-3.5" /> {formatTimer(secondsLeft)}
                        </span>
                    )}
                </div>

                {/* Examiner Prompt Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border-2 border-sky-200 dark:border-sky-800 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <span className="text-[11px] font-black uppercase text-sky-600 dark:text-sky-400">
                                Câu hỏi Giám khảo
                            </span>
                            <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                                {currentQuestionText()}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => speakEnglishWithAccent(currentQuestionText(), accent)}
                            className="w-10 h-10 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                            title="Nghe lại câu hỏi"
                        >
                            <Volume2 className="w-5 h-5" />
                        </button>
                    </div>

                    {(isPart2Prep || isPart2Speak) && (
                        <div className="pt-2 border-t border-sky-200/70 dark:border-sky-800/70 space-y-1">
                            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">You should say:</p>
                            <ul className="list-disc pl-5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 space-y-1">
                                {activeSet.part2.bullets.map((b, i) => <li key={i}>{b}</li>)}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Part 2 Prep Scratchpad OR Recording Area */}
                {isPart2Prep ? (
                    <div className="space-y-3">
                        <label className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-amber-500" /> Giấy nháp chuẩn bị dàn ý (từ khóa ngắn):
                        </label>
                        <textarea
                            rows={4}
                            value={cueNotes}
                            onChange={(e) => setCueNotes(e.target.value)}
                            placeholder="- What: ...&#10;- When/Where: ...&#10;- Challenge: ...&#10;- Why valuable: ..."
                            className="w-full p-3.5 rounded-2xl bg-amber-50/50 dark:bg-slate-800 border-2 border-amber-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-400"
                        />
                        <button
                            type="button"
                            onClick={() => {
                                setStage('part2_speak');
                                setSecondsLeft(120);
                                speakEnglishWithAccent('Please start your two-minute talk now.', accent);
                            }}
                            className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black text-sm inline-flex items-center gap-2 cursor-pointer"
                        >
                            <Mic className="w-4 h-4" /> Bắt đầu nói Part 2 luôn
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {isPart2Speak && cueNotes.trim() && (
                            <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 whitespace-pre-line">
                                <strong>Ghi chú dàn ý của bạn:</strong>{'\n'}{cueNotes}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={handleToggleMic}
                                disabled={isTranscribing}
                                className={`px-5 py-3 rounded-2xl border-b-4 active:translate-y-0.5 active:border-b-2 font-black text-sm inline-flex items-center gap-2 cursor-pointer transition-all ${
                                    isListening
                                        ? 'bg-rose-500 hover:bg-rose-400 border-rose-700 text-white animate-pulse'
                                        : 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white'
                                }`}
                            >
                                {isTranscribing ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" /> Đang chuyển giọng nói thành chữ...</>
                                ) : isListening ? (
                                    <><MicOff className="w-4 h-4" /> Dừng ghi âm</>
                                ) : (
                                    <><Mic className="w-4 h-4" /> Bấm để nói (Tiếng Anh)</>
                                )}
                            </button>
                            <span className="text-xs font-bold text-slate-400">
                                {isListening ? 'Đang nghe bạn nói... nói xong bấm Dừng ghi âm' : 'Hoặc gõ/chỉnh sửa câu trả lời ở ô bên dưới'}
                            </span>
                        </div>

                        <textarea
                            rows={isPart2Speak ? 6 : 3}
                            value={currentAnswer}
                            onChange={(e) => setCurrentAnswer(e.target.value)}
                            placeholder="Nội dung bạn nói sẽ tự động hiện tại đây (bạn cũng có thể nhập hoặc sửa chính tả trực tiếp)..."
                            className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border-2 border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-400"
                        />

                        <div className="flex items-center justify-end">
                            <button
                                type="button"
                                onClick={handleNextStep}
                                className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center gap-1.5 cursor-pointer"
                            >
                                {stage === 'part3' && qIndex + 1 === activeSet.part3.length ? (
                                    <><CheckCircle2 className="w-4 h-4" /> Kết thúc & Chấm điểm</>
                                ) : (
                                    <>Câu tiếp theo <ChevronRight className="w-4 h-4" /></>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IeltsSpeakingMockTest;
