import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Volume2, Eye, EyeOff, Check, Plus, ChevronRight, X, Lightbulb, Briefcase, Headphones, Mic, MicOff } from 'lucide-react';
import { CHARACTER_ROLES } from '../../data/japanLife3DData';
import { normalizeJaKey } from '../../services/japanLifeService';
import FuriganaText from '../ui/FuriganaText';
import {
    playGameAiVoice,
    playGameAiVoiceSequence,
    stopGameAiVoice,
    playAcRemoteBeep,
    playSuicaBeep,
    playVendingDropSfx,
    playMailboxDropSfx,
} from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const KANJI_SEQ_RE = /([\u4E00-\u9FAF\u3400-\u4DBF\u3005]+)/g;
const toHira = (s = '') => String(s).replace(/[\u30A1-\u30F6]/g, (m) => String.fromCharCode(m.charCodeAt(0) - 0x60));

/**
 * 0ms Synchronous Sentence Furigana Aligner:
 * Combines `ja` + pre-authored `reading` into `漢字(かんじ)` ruby markup instantly
 * (never waits on CDN Kuroshiro timeout and handles Osaka/Asahi proper nouns 100% accurately!).
 */
const buildSentenceFurigana = (ja = '', reading = '') => {
    const rawJa = String(ja || '').trim();
    if (!rawJa) return '';
    // If already has genuine inline kanji(kana) annotations, preserve them directly!
    if (/[\u4E00-\u9FAF\u3400-\u4DBF\u3005]+[（(][\u3040-\u309F\u30A0-\u30FFー]+[）)]/.test(rawJa)) {
        return rawJa;
    }
    const cleanReading = String(reading || '').replace(/[\s　]+/g, '');
    if (!cleanReading || !/[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/.test(rawJa)) {
        return rawJa;
    }

    // Split ja into alternating plain (non-kanji) and kanji tokens
    const tokens = [];
    let last = 0;
    let m;
    KANJI_SEQ_RE.lastIndex = 0;
    while ((m = KANJI_SEQ_RE.exec(rawJa)) !== null) {
        if (m.index > last) tokens.push({ isKanji: false, text: rawJa.slice(last, m.index) });
        tokens.push({ isKanji: true, text: m[1] });
        last = m.index + m[1].length;
    }
    if (last < rawJa.length) tokens.push({ isKanji: false, text: rawJa.slice(last) });

    const rHira = toHira(cleanReading);
    let rPos = 0;
    let out = '';

    for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        if (!tok.isKanji) {
            out += tok.text;
            const anchor = toHira(tok.text.replace(/[\s　]+/g, ''));
            if (anchor) {
                const found = rHira.indexOf(anchor, rPos);
                if (found !== -1) rPos = found + anchor.length;
            }
        } else {
            // Find the next non-kanji anchor (if any) in rHira after rPos
            const nextTok = tokens[i + 1];
            let endPos = cleanReading.length;
            if (nextTok && !nextTok.isKanji) {
                const nextAnchor = toHira(nextTok.text.replace(/[\s　]+/g, ''));
                // Try matching full anchor first, then shorter prefix (min 1 char) if reading slightly omitted punctuation/ASCII
                let found = -1;
                for (let len = Math.min(nextAnchor.length, 6); len >= 1; len--) {
                    const sub = nextAnchor.slice(0, len);
                    const idx = rHira.indexOf(sub, rPos + 1);
                    if (idx !== -1 && idx - rPos <= Math.max(12, tok.text.length * 5)) {
                        found = idx;
                        break;
                    }
                }
                if (found !== -1) endPos = found;
                else {
                    out += tok.text;
                    continue;
                }
            }
            const kanjiReading = cleanReading.slice(rPos, endPos);
            if (kanjiReading && /^[\u3040-\u309F\u30A0-\u30FFー]+$/.test(kanjiReading)) {
                out += `${tok.text}(${kanjiReading})`;
                rPos = endPos;
            } else {
                out += tok.text;
            }
        }
    }
    return out;
};

/**
 * Collectible Japanese Document Modal (在留カード, Suica IC, Thẻ Arubaito, Bảo hiểm Y tế)
 */
export const JapanDocumentModal = ({ itemType = 'zairyu_card', character, documents = [], onClose }) => {
    if (!itemType) return null;
    const role = CHARACTER_ROLES.find((r) => r.id === character?.roleId) || CHARACTER_ROLES[0];
    const upperName = String(character?.name || 'QUIZKI LEARNER').toUpperCase();
    const isSuica = itemType === 'suica_card';
    const isAsahiStaff = itemType === 'asahi_staff_card';
    const isArubaito = itemType === 'arubaito_badge';
    const isInsurance = itemType === 'health_insurance';
    const isMeishi = itemType === 'meishi_card';
    const isOmamori = itemType === 'matsuri_omamori';
    const hasRegisteredAddress = documents.includes('health_insurance');

    const titleEl = isSuica ? (
        <><span className="font-japanese">ICOCA</span> • Thẻ tàu điện ICOCA Kansai</>
    ) : isAsahiStaff ? (
        <><span className="font-japanese">朝日新聞奨学生証</span> • Thẻ Nhân viên Báo ASAHI Osaka (ASA)</>
    ) : isArubaito ? (
        <><span className="font-japanese">スタバカード</span> • Thẻ Thành viên Starbucks Namba</>
    ) : isInsurance ? (
        <><span className="font-japanese">国民健康保険証</span> • Thẻ Bảo hiểm Y tế Osaka</>
    ) : isMeishi ? (
        <><span className="font-japanese">名刺</span> • Danh thiếp Công ty Kansai Shoji (Umeda)</>
    ) : isOmamori ? (
        <><span className="font-japanese">大阪天満宮 合格お守り</span> • Bùa Đỗ JLPT Đền Osaka Tenmangu</>
    ) : (
        <><span className="font-japanese">在留カード</span> • Thẻ cư trú Nhật Bản</>
    );

    return (
        <div className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-md rounded-3xl bg-amber-50/95 dark:bg-slate-900 border-2 border-emerald-700 dark:border-emerald-600 p-5 sm:p-6 shadow-2xl space-y-4">
                <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                        🎴 BẠN VỪA NHẬN ĐƯỢC
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                        {titleEl}
                    </h3>
                </div>

                {isSuica ? (
                    <div className="rounded-2xl bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500 p-4 text-white shadow-lg border-2 border-sky-300 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xl font-black tracking-tight">ICOCA</span>
                            <span className="text-2xl">🦆</span>
                        </div>
                        <div className="text-xs font-mono opacity-90">
                            <p>OWNER: {upperName}</p>
                            <p className="mt-0.5">BALANCE: ¥2,000 • JR WEST OSAKA / KANSAI</p>
                        </div>
                        <div className="text-[10px] font-bold bg-white/20 rounded-lg px-2.5 py-1 inline-block">
                            Chạm thẻ tại cổng 改札 Ga Osaka, tàu Kyoto/Kobe & Konbini 24h!
                        </div>
                    </div>
                ) : isAsahiStaff ? (
                    <div className="rounded-2xl bg-gradient-to-br from-sky-700 via-sky-600 to-cyan-600 p-4 text-white shadow-lg border-2 border-sky-300 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-white/25 pb-2">
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-white text-sky-800 text-xs font-black">ASA</span>
                                <span className="font-japanese font-black text-base">朝日新聞販売所 大阪天王寺</span>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-black">奨学生</span>
                        </div>
                        <div className="text-xs font-bold space-y-0.5">
                            <p>NAME: {upperName}</p>
                            <p>AREA: 大阪市天王寺区 1丁目〜3丁目 (Ca sáng 02:15 – 05:00)</p>
                            <p>VEHICLE: Honda Super Cub 50cc • Học bổng toàn phần</p>
                        </div>
                        <div className="text-[10px] font-bold bg-white/20 rounded-lg px-2.5 py-1 inline-block">
                            Đã thành thạo 順路帳, 折り込みチラシ & bọc túi nilong chống mưa!
                        </div>
                    </div>
                ) : isArubaito ? (
                    <div className="rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 p-4 text-white shadow-lg border-2 border-emerald-400 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-lg font-black tracking-tight">STARBUCKS NAMBA ☕</span>
                            <span className="px-2 py-0.5 rounded-md bg-white/25 text-[10px] font-black">OSAKA</span>
                        </div>
                        <div className="text-xs font-bold space-y-0.5">
                            <p>NAME: {upperName}</p>
                            <p>CUSTOM: 抹茶フラペチーノ • Tall • 豆乳変更 • 氷少なめ</p>
                        </div>
                        <div className="text-[10px] font-bold bg-white/20 rounded-lg px-2.5 py-1 inline-block">
                            Đã thành thạo gọi size Starbucks Nhật & tiếng Kansai thân mật!
                        </div>
                    </div>
                ) : isInsurance ? (
                    <div className="rounded-2xl bg-gradient-to-br from-cyan-50 via-teal-50 to-emerald-50 dark:from-slate-800 dark:to-slate-900 border-2 border-teal-400 dark:border-teal-700 p-4 shadow-md text-slate-900 dark:text-slate-100 space-y-2">
                        <div className="flex items-center justify-between border-b border-teal-200 dark:border-slate-700 pb-1.5">
                            <span className="font-japanese font-black text-sm text-teal-800 dark:text-teal-300">国民健康保険被保険者証 (大阪市)</span>
                            <span className="text-lg">🏥</span>
                        </div>
                        <div className="text-[11px] space-y-1">
                            <p><span className="text-slate-400 mr-1.5">氏名</span><b>{upperName}</b></p>
                            <p><span className="text-slate-400 mr-1.5">住所</span><b>大阪府大阪市天王寺区 1-2-3</b></p>
                            <p><span className="text-slate-400 mr-1.5">負担割合</span><b className="text-emerald-600 dark:text-emerald-400">3割 (Nhà nước chi trả 70% viện phí!)</b></p>
                        </div>
                    </div>
                ) : isMeishi ? (
                    <div className="rounded-2xl bg-gradient-to-br from-slate-50 via-white to-sky-50 dark:from-slate-800 dark:to-slate-900 border-2 border-slate-300 dark:border-slate-700 p-5 shadow-md text-slate-900 dark:text-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                            <div>
                                <p className="font-japanese font-black text-xs text-sky-700 dark:text-sky-400">株式会社 関西商事 • UMEDA OSAKA</p>
                                <p className="text-lg font-black tracking-wide mt-0.5">{upperName}</p>
                            </div>
                            <span className="text-2xl">💼</span>
                        </div>
                        <div className="text-[11px] space-y-0.5 text-slate-600 dark:text-slate-300">
                            <p>部署: グローバル事業部 (Global Business Dept.)</p>
                            <p>〒530-0001 大阪府大阪市北区梅田 1-1-1</p>
                        </div>
                    </div>
                ) : isOmamori ? (
                    <div className="rounded-2xl bg-gradient-to-br from-rose-600 via-red-600 to-amber-500 p-5 text-white shadow-lg border-2 border-amber-300 text-center space-y-2">
                        <div className="text-4xl">🧧</div>
                        <p className="font-japanese font-black text-xl tracking-widest text-amber-200">合格祈願 • 大吉</p>
                        <p className="text-xs font-bold text-amber-50">
                            大阪天満宮 (Osaka Tenmangu) — Dành riêng cho {upperName}
                        </p>
                    </div>
                ) : (
                    /* Authentic-style Japanese Zairyu Card */
                    <div className="rounded-2xl bg-gradient-to-br from-white via-sky-50 to-emerald-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border-2 border-sky-200 dark:border-slate-700 p-4 shadow-md text-slate-900 dark:text-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-sky-200/80 dark:border-slate-700 pb-1.5">
                            <div className="flex items-baseline gap-1.5">
                                <span className="font-japanese font-black text-base text-slate-900 dark:text-white">在留カード</span>
                                <span className="text-[9px] font-black text-sky-700 dark:text-sky-400 tracking-wider">RESIDENCE CARD</span>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">番号 QZ10526249JP</span>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1 text-[11px] flex-1 min-w-0">
                                <p><span className="text-[9px] text-slate-400 mr-1.5">氏名</span><b className="text-sm tracking-wide">{upperName}</b></p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">国籍</span><b>ベトナム (Việt Nam)</b> • {character?.gender === 'female' ? '女 F.' : '男 M.'}</p>
                                <p>
                                    <span className="text-[9px] text-slate-400 mr-1.5">住居地</span>
                                    {hasRegisteredAddress ? (
                                        <b className="text-emerald-600 dark:text-emerald-400">大阪府大阪市天王寺区 1-2-3 ✓</b>
                                    ) : (
                                        <span className="text-rose-600 dark:text-rose-400 font-semibold">(まだ空いています • chưa ghi địa chỉ)</span>
                                    )}
                                </p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">在留資格</span><b>{role.visaLabel}</b></p>
                                <p><span className="text-[9px] text-slate-400 mr-1.5">在留期間</span><b>1年 (2027年04月03日)</b></p>
                            </div>
                            <div className="w-16 h-20 rounded-xl bg-sky-100 dark:bg-slate-700 border border-sky-200 dark:border-slate-600 flex items-center justify-center text-3xl shrink-0">
                                {character?.gender === 'female' ? '👩' : '🧑'}
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-sky-200/70 dark:border-slate-700 text-[9px] text-slate-500 dark:text-slate-400">
                            <span>上陸許可 (関西空港支局 KIX)</span>
                            <span className="px-1.5 py-0.5 border border-rose-500 text-rose-600 dark:text-rose-400 font-japanese font-black">法務大臣</span>
                        </div>
                    </div>
                )}

                <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    {isSuica ? (
                        <>
                            <li>• Dùng để đi tàu điện Osaka Loop Line / JR West, xe buýt và thanh toán ở Konbini chỉ với 1 chạm.</li>
                            <li>• Hết tiền chỉ cần ra máy <b className="font-japanese">券売機</b> bấm nút <b className="font-japanese">チャージ</b> để nạp thêm.</li>
                        </>
                    ) : isAsahiStaff ? (
                        <>
                            <li>• Chế độ <b className="font-japanese">朝日新聞奨学生</b> (Học bổng Báo Asahi) hỗ trợ học phí, phòng ký túc xá và lương hàng tháng cho du học sinh tại Nhật!</li>
                            <li>• Quy tắc vàng khi đi phát báo: xem kỹ <b className="font-japanese">順路帳</b>, không bỏ sót nhà <b className="font-japanese">止め</b> và ngày mưa luôn bọc kín <b className="font-japanese">ビニール袋</b>!</li>
                        </>
                    ) : isArubaito ? (
                        <>
                            <li>• Nhớ 4 cỡ Starbucks Nhật: <b>Short (S) → Tall (M) → Grande (L) → Venti (XL)</b>!</li>
                            <li>• Tùy chỉnh miễn phí siêu ngon: <b className="font-japanese">氷少なめ</b> (ít đá), <b className="font-japanese">ホイップ増量</b> (thêm kem), <b className="font-japanese">マグカップで</b> (ly sứ uống tại quán)!</li>
                        </>
                    ) : isInsurance ? (
                        <>
                            <li>• Địa chỉ Osaka của bạn đã được cập nhật lên mặt sau <b className="font-japanese">在留カード</b>!</li>
                            <li>• Mang theo thẻ bảo hiểm này khi đi khám bệnh giúp bạn chỉ phải trả <b>30%</b> chi phí y tế & thuốc.</li>
                        </>
                    ) : isMeishi ? (
                        <>
                            <li>• Khi trao nhận <b className="font-japanese">名刺</b> luôn dùng <b>hai tay</b>, hướng chữ về phía đối tác và nói <b className="font-japanese">頂戴いたします</b>.</li>
                            <li>• Trong buổi họp, hãy xếp danh thiếp đối tác ngay ngắn trên bàn theo vị trí ngồi chứ đừng cất vội vào túi!</li>
                        </>
                    ) : isOmamori ? (
                        <>
                            <li>• Bạn đã rút trúng quẻ <b className="font-japanese">大吉</b> (Đại Cát) tại Đền Osaka Tenmangu!</li>
                            <li>• Chúc bạn học chắc từ vựng SRS mỗi ngày và chinh phục kỳ thi JLPT rực rỡ!</li>
                        </>
                    ) : (
                        <>
                            <li>• <b>Luôn mang theo người</b> — cảnh sát kiểm tra mà không có thẻ có thể bị phạt tới 20 man Yên.</li>
                            <li>• Ô <b className="font-japanese">住居地</b>: hãy tới khu <b>🏥 Tòa thị chính & Phòng khám</b> nộp <b className="font-japanese">転入届</b> để in địa chỉ & nhận Bảo hiểm Y tế!</li>
                        </>
                    )}
                </ul>

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 active:translate-y-0.5 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                    <Briefcase className="w-4 h-4" /> Cất vào túi
                </button>
            </div>
        </div>
    );
};

/**
 * Clean Tadaima-Style Bottom Dialogue & Choice Card overlaid onto the Live 3D Scene
 */
const Japan3DDialogueOverlay = ({
    hotspot,
    zoneName = '',
    playerGender = 'male',
    soundEnabled = true,
    existingFrontSet,
    onSaveSingleVocab,
    onClose,
    onComplete,
}) => {
    const steps = hotspot?.steps || [];
    const [stepIdx, setStepIdx] = useState(0);
    const [picked, setPicked] = useState(null);
    const [showVi, setShowVi] = useState(false); // Default OFF Vietnamese translation for authentic immersion!
    const [listeningMode, setListeningMode] = useState(false); // 🎧 Listening Challenge: blur prompt text until peeked!
    const [revealedPrompt, setRevealedPrompt] = useState(false);
    const [isSpeakingChoice, setIsSpeakingChoice] = useState(false);
    const [spokenTranscript, setSpokenTranscript] = useState('');
    const recognitionRef = useRef(null);
    const [savingFront, setSavingFront] = useState(null);
    const [bestHits, setBestHits] = useState(0);

    const step = steps[stepIdx];

    const shuffledChoices = useMemo(() => {
        if (!step?.choices) return [];
        return [...step.choices].sort(() => Math.random() - 0.5);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hotspot?.id, stepIdx]);

    useEffect(() => {
        setRevealedPrompt(false);
        setSpokenTranscript('');
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch { /* ignore */ }
            recognitionRef.current = null;
            setIsSpeakingChoice(false);
        }
        if (step?.ja && soundEnabled) {
            playGameAiVoice(step.ja, hotspot?.npcVoice || 'female');
        }
        return () => {
            stopGameAiVoice();
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch { /* ignore */ }
                recognitionRef.current = null;
            }
        };
    }, [stepIdx, step?.ja, hotspot?.npcVoice, soundEnabled]);

    const handleVoiceSpeakAnswer = () => {
        if (picked) return;
        const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
        if (!SR) {
            setSpokenTranscript('Trình duyệt chưa hỗ trợ nhận diện giọng nói tiếng Nhật (hãy dùng Chrome/Edge).');
            return;
        }
        if (isSpeakingChoice && recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch { /* ignore */ }
            setIsSpeakingChoice(false);
            return;
        }
        stopGameAiVoice();
        const rec = new SR();
        rec.lang = 'ja-JP';
        rec.interimResults = false;
        rec.maxAlternatives = 3;
        recognitionRef.current = rec;
        setIsSpeakingChoice(true);
        setSpokenTranscript('🎙️ Đang nghe bạn nói tiếng Nhật...');

        const cleanJp = (s = '') => toHira(String(s).replace(/[\s　。、！？!?（）()「」・〜ー\-,.]/g, '')).toLowerCase();
        const scoreOverlap = (spoken, target) => {
            if (!spoken || !target) return 0;
            let hits = 0;
            for (const ch of spoken) {
                if (target.includes(ch)) hits++;
            }
            return hits / Math.max(spoken.length, Math.min(target.length, spoken.length + 4));
        };

        rec.onresult = (ev) => {
            const spokenRaw = ev.results?.[0]?.[0]?.transcript || '';
            setIsSpeakingChoice(false);
            const normSpoken = cleanJp(spokenRaw);
            if (!normSpoken) return;

            let bestChoice = null;
            let bestScore = 0;
            shuffledChoices.forEach((ch) => {
                const sJa = scoreOverlap(normSpoken, cleanJp(ch.ja));
                const sRead = scoreOverlap(normSpoken, cleanJp(ch.reading || ''));
                const sc = Math.max(sJa, sRead);
                if (sc > bestScore) {
                    bestScore = sc;
                    bestChoice = ch;
                }
            });

            if (bestChoice && bestScore >= 0.34) {
                setSpokenTranscript(`✨ Khớp ${Math.min(100, Math.round(bestScore * 100))}% — "${spokenRaw}"`);
                handlePick(bestChoice);
            } else {
                setSpokenTranscript(`🎙️ Nghe được: "${spokenRaw}" — thử đọc chậm rõ 1 trong 3 câu bên dưới nhé!`);
            }
        };
        rec.onerror = () => {
            setIsSpeakingChoice(false);
            setSpokenTranscript('⚠️ Không nghe rõ giọng nói. Kiểm tra quyền Micro và thử lại nhé!');
        };
        rec.onend = () => { setIsSpeakingChoice(false); };
        try { rec.start(); } catch { setIsSpeakingChoice(false); }
    };

    if (!hotspot || !step) return null;

    const handlePick = (ch) => {
        if (picked) return;
        setPicked(ch);
        if (ch.quality === 'best') {
            setBestHits((c) => c + 1);
            if (soundEnabled) {
                if (hotspot.id === 'apt_remote') playAcRemoteBeep();
                else if (hotspot.id === 'st_ticket_machine' || hotspot.id === 'kb_register') playSuicaBeep();
                else if (hotspot.id === 'str_vending') playVendingDropSfx();
                else if (hotspot.id.startsWith('route_')) playMailboxDropSfx();
                else sfxComboHit(stepIdx + 2);
            }
        } else if (ch.quality === 'ok') {
            if (soundEnabled) sfxGoldClink();
        } else {
            if (soundEnabled) sfxFailThud();
        }
        if (soundEnabled) {
            // Read the player's chosen Japanese line FIRST, then play the NPC's reply seamlessly!
            const seq = [];
            if (ch.ja) seq.push({ text: ch.ja, gender: playerGender === 'female' ? 'female' : 'male' });
            if (ch.replyJa) seq.push({ text: ch.replyJa, gender: hotspot.npcVoice || 'female' });
            if (seq.length > 0) {
                setTimeout(() => playGameAiVoiceSequence(seq), 160);
            }
        }
    };

    const handleContinue = () => {
        if (stepIdx + 1 < steps.length) {
            setStepIdx((i) => i + 1);
            setPicked(null);
        } else {
            if (soundEnabled) sfxVictoryFanfare();
            onComplete({
                hotspot,
                earnedYen: 0, // Realistic economy: money is earned via Daily Wage Timecard, NOT mission handouts!
                earnedXp: hotspot.rewardXp || 15,
                stars: bestHits >= steps.length ? 3 : 2,
            });
        }
    };

    const handleSaveWord = async (vocabItem) => {
        setSavingFront(vocabItem.front);
        try {
            await onSaveSingleVocab(vocabItem, zoneName || hotspot.title);
        } finally {
            setSavingFront(null);
        }
    };

    return (
        <div className="absolute bottom-3 left-3 right-3 z-30 flex justify-center pointer-events-none">
            <div className="w-full max-w-2xl rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-emerald-700/70 dark:border-emerald-600 shadow-2xl p-3.5 sm:p-4 space-y-2.5 pointer-events-auto animate-fade-in">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                            Bước {stepIdx + 1}/{steps.length} • {hotspot.jaTitle || hotspot.title}
                        </span>
                        <p className="text-[11px] font-japanese font-bold text-slate-500 dark:text-slate-400">
                            {hotspot.npcJa} ({hotspot.npcReading})
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => playGameAiVoice(step.ja, hotspot.npcVoice || 'female')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black cursor-pointer"
                        >
                            <Volume2 className="w-3.5 h-3.5 text-sky-500" /> Nghe
                        </button>
                        <button
                            type="button"
                            onClick={() => { setListeningMode((m) => !m); setRevealedPrompt(false); }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-black cursor-pointer ${
                                listeningMode
                                    ? 'bg-amber-500 border-amber-600 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                            title="Chế độ Luyện Nghe: Ẩn chữ Nhật để tập nghe phản xạ trước"
                        >
                            <Headphones className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{listeningMode ? 'Đang ẩn chữ' : 'Luyện nghe'}</span>
                        </button>
                        {!picked && (
                            <button
                                type="button"
                                onClick={handleVoiceSpeakAnswer}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-black cursor-pointer ${
                                    isSpeakingChoice
                                        ? 'bg-rose-500 border-rose-600 text-white animate-pulse'
                                        : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white'
                                }`}
                                title="Bật Micro đọc to câu trả lời tiếng Nhật!"
                            >
                                {isSpeakingChoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                                <span className="hidden sm:inline">{isSpeakingChoice ? 'Đang nghe...' : 'Nói'}</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setShowVi((v) => !v)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black cursor-pointer"
                        >
                            {showVi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span className="hidden sm:inline">{showVi ? 'Ẩn dịch' : 'Dịch'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-500 dark:text-slate-300 cursor-pointer"
                            title="Đóng hội thoại"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Japanese Prompt with Clean Top Furigana Ruby + Optional Listening Blur Challenge */}
                <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-200/80 dark:border-slate-700 space-y-1">
                    {listeningMode && !revealedPrompt && !picked ? (
                        <button
                            type="button"
                            onClick={() => setRevealedPrompt(true)}
                            className="w-full py-2 px-3 rounded-lg bg-slate-900/10 dark:bg-slate-950/60 text-xs font-black text-amber-800 dark:text-amber-300 flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <Headphones className="w-4 h-4" />
                            <span>Chế độ Luyện Nghe đang bật • Nghe NPC nói hoặc chạm vào đây để hiện chữ</span>
                        </button>
                    ) : (
                        <p className="text-sm sm:text-base font-japanese font-black text-slate-900 dark:text-white leading-loose">
                            <FuriganaText text={buildSentenceFurigana(step.ja, step.reading)} />
                        </p>
                    )}
                    {showVi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold pt-0.5 border-t border-amber-200/60 dark:border-slate-700/70">
                            {step.vi}
                        </p>
                    )}
                    {spokenTranscript && (
                        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 pt-0.5 border-t border-amber-200/60 dark:border-slate-700/70">
                            {spokenTranscript}
                        </p>
                    )}
                </div>

                {/* 1-Tap QuizKi SRS Vocab Chips */}
                {step.vocab?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Từ mới:</span>
                        {step.vocab.map((v) => {
                            const saved = existingFrontSet.has(normalizeJaKey(v.front));
                            return (
                                <button
                                    key={v.front}
                                    type="button"
                                    disabled={savingFront === v.front}
                                    onClick={() => {
                                        playGameAiVoice(v.front, 'female');
                                        if (!saved) handleSaveWord(v);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black border cursor-pointer transition-all ${
                                        saved
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                            : 'bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                    }`}
                                    title={saved ? `${v.front}: ${v.back} (Đã có SRS)` : `Bấm để nghe & lưu "${v.front}" vào SRS QuizKi`}
                                >
                                    <span className="font-japanese">{v.front}</span>
                                    <span className="text-[10px] opacity-80 font-semibold">({v.back.split('(')[0].trim()})</span>
                                    {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Choices OR NPC Reaction */}
                {!picked ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {shuffledChoices.map((ch, idx) => (
                            <div
                                key={idx}
                                role="button"
                                tabIndex={0}
                                onClick={() => handlePick(ch)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePick(ch); } }}
                                className="relative p-2.5 pr-8 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border-2 border-b-3 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 text-left cursor-pointer active:translate-y-0.5 transition-all"
                            >
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        playGameAiVoice(ch.ja, playerGender === 'female' ? 'female' : 'male');
                                    }}
                                    className="absolute top-2 right-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-sky-100 dark:hover:bg-sky-900 text-sky-600 dark:text-sky-300 cursor-pointer"
                                    title="Nghe thử câu thoại này"
                                >
                                    <Volume2 className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs sm:text-sm font-japanese font-black text-slate-900 dark:text-white block leading-loose">
                                    <FuriganaText text={buildSentenceFurigana(ch.ja, ch.reading)} compact />
                                </span>
                                {showVi && (
                                    <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium block mt-1">
                                        {ch.vi}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-2 animate-fade-in">
                        <div className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-2">
                            <p className="text-xs font-japanese font-bold text-sky-900 dark:text-sky-200 leading-loose">
                                🗣️ Bạn: <FuriganaText text={buildSentenceFurigana(picked.ja, picked.reading)} compact />
                            </p>
                            <button
                                type="button"
                                onClick={() => playGameAiVoice(picked.ja, playerGender === 'female' ? 'female' : 'male')}
                                className="p-1 rounded-lg bg-white/80 dark:bg-slate-800 text-sky-600 dark:text-sky-300 cursor-pointer shrink-0"
                                title="Nghe lại câu bạn vừa nói"
                            >
                                <Volume2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <div className={`p-2.5 rounded-xl border ${
                            picked.quality === 'best'
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700'
                                : picked.quality === 'ok'
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700'
                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700'
                        }`}>
                            <p className="text-xs sm:text-sm font-japanese font-black text-slate-900 dark:text-white leading-loose">
                                {picked.quality === 'best' ? '✨ ' : picked.quality === 'ok' ? '👍 ' : '😅 '}
                                <FuriganaText text={picked.replyJa} compact />
                            </p>
                            {showVi && (
                                <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-0.5">{picked.replyVi}</p>
                            )}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold flex items-start gap-1.5">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <span>{picked.tip}</span>
                            </p>
                            <button
                                type="button"
                                onClick={handleContinue}
                                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                            >
                                <span>{stepIdx + 1 < steps.length ? 'Câu tiếp theo' : 'Hoàn thành'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Japan3DDialogueOverlay;
