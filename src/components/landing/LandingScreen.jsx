import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight, Flame, Volume2, CheckCircle2, BookOpen, MessageSquare,
    Brain, Gem, Globe, Check, Layers, Languages, FileCheck, Video,
    Search, Sparkles, Smartphone, Cloud, Zap, LogIn, UserPlus, GraduationCap
} from 'lucide-react';
import { FlagIcon } from '../ui/FlagIcon';
import QuizKiLogo from '../ui/QuizKiLogo';
import { ROUTES } from '../../router';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';

const ECOSYSTEM_FEATURES = [
    {
        id: 'srs',
        icon: Brain,
        accent: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
        tag: 'SRS Thông minh',
        title: 'Lặp lại ngắt quãng 3 trụ cột',
        desc: 'Tự động lên lịch ôn Từ vựng, Hán tự Kanji và Ngữ pháp đúng thời điểm sắp quên, kèm biểu đồ dự báo 14 ngày.'
    },
    {
        id: 'books',
        icon: BookOpen,
        accent: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
        tag: 'Giáo trình N5–N1',
        title: 'Kho sách chuẩn & Sổ tay',
        desc: 'Minna no Nihongo, Mimikara Oboeru, Soumatome, Tango, Irodori, Oxford/IELTS — lưu bài vào sổ tay chỉ 1 chạm.'
    },
    {
        id: 'kanji',
        icon: Languages,
        accent: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
        tag: '2.136 Hán tự',
        title: 'Thư viện Kanji chuyên sâu',
        desc: 'Học đầy đủ thứ tự nét viết động, bộ thủ, âm Hán Việt, Onyomi/Kunyomi, từ ghép và bài luyện tập trực quan.'
    },
    {
        id: 'grammar',
        icon: Layers,
        accent: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25',
        tag: 'Ngữ pháp & Mindmap',
        title: 'Sổ tay Ngữ pháp & So sánh sắc thái',
        desc: 'Hệ thống mẫu câu N5–N1 rõ ràng, phân biệt cặp ngữ pháp dễ nhầm lẫn (Nuances) và tự tạo sổ tay cá nhân.'
    },
    {
        id: 'kaiwa',
        icon: MessageSquare,
        accent: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
        tag: 'AI Kaiwa & Shadowing',
        title: 'Đối thoại AI 1-1 & Luyện nói Video',
        desc: 'Luyện phản xạ nói tiếng Nhật thực tế cùng gia sư AI 24/7 và nhại giọng chuẩn bản xứ qua kho Video Shadowing.'
    },
    {
        id: 'jlpt',
        icon: FileCheck,
        accent: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
        tag: 'Thi thử & Tra cứu',
        title: 'Đề thi JLPT bấm giờ & Từ điển Offline',
        desc: 'Làm đề thi sát cấu trúc thật có chấm điểm và giải thích AI; tra cứu siêu tốc bằng gõ phím hoặc vẽ tay Kanji.'
    }
];

const STUDY_MODES = [
    { name: 'Flashcard 3D', desc: 'Lật thẻ + âm thanh bản xứ', color: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25' },
    { name: 'Trắc nghiệm', desc: 'Phản xạ nhanh 4 đáp án', color: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25' },
    { name: 'Gõ tự luận', desc: 'Nhớ mặt chữ & cách đọc', color: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25' },
    { name: 'Nghe chép', desc: 'Rèn tai nghe & chính tả', color: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border-teal-500/25' },
    { name: 'Đồng nghĩa', desc: 'Mở rộng vốn từ N3–N1', color: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 border-cyan-500/25' },
    { name: 'Bài kiểm tra', desc: 'Tổng hợp chấm điểm tức thì', color: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25' },
];

const LandingScreen = () => {
    const navigate = useNavigate();
    const { t, language, setLanguage } = useLanguage();
    const { targetLanguage, setTargetLanguage } = useTargetLanguage();
    const [audioPlaying, setAudioPlaying] = useState(false);

    const goToRegister = () => navigate(`${ROUTES.LOGIN}?mode=register`);
    const goToLogin = () => navigate(`${ROUTES.LOGIN}?mode=login`);

    const handlePlayDemoAudio = () => {
        setAudioPlaying(true);
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance('猫、ねこ');
            utterance.lang = 'ja-JP';
            utterance.rate = 0.9;
            utterance.onend = () => setAudioPlaying(false);
            utterance.onerror = () => setAudioPlaying(false);
            window.speechSynthesis.speak(utterance);
        } else {
            setTimeout(() => setAudioPlaying(false), 1200);
        }
    };

    return (
        <div className="min-h-screen bg-transparent text-slate-900 dark:text-slate-100 font-sans selection:bg-emerald-500/20 selection:text-emerald-700 relative overflow-x-clip">
            {/* Sticky Top Navigation Bar (Mobile-first crisp proportions) */}
            <header className="sticky top-0 z-50 bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 px-3.5 sm:px-8 py-2.5 sm:py-3.5 transition-colors">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
                    <div className="cursor-pointer group shrink-0" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        <QuizKiLogo size="sm" showSubtitle={true} subtitleText="LEARNING PLATFORM" />
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        {/* Target Language Toggle (Desktop) */}
                        <div className="hidden lg:flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/80 dark:border-slate-800">
                            {[
                                { id: 'ja', code: 'jp', label: '日本語' },
                                { id: 'en', code: 'gb', label: 'English' },
                                { id: 'ko', code: 'kr', label: '한국어' }
                            ].map((lang) => (
                                <button
                                    key={lang.id}
                                    type="button"
                                    onClick={() => setTargetLanguage(lang.id)}
                                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                        targetLanguage === lang.id
                                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <FlagIcon countryCode={lang.code} className="w-3.5 h-2.5 rounded-xs object-cover" />
                                    <span>{lang.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* UI Language Switcher */}
                        <button
                            type="button"
                            onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
                            className="flex items-center gap-1 px-2.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                            title="Switch Language"
                        >
                            <Globe className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{language === 'vi' ? 'VI' : 'EN'}</span>
                        </button>

                        {/* Login Button */}
                        <button
                            type="button"
                            onClick={goToLogin}
                            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 sm:border-2 hover:border-slate-300 dark:hover:border-slate-600 bg-white/80 dark:bg-slate-900/80 rounded-xl transition-all cursor-pointer active:scale-95"
                        >
                            <LogIn className="w-3.5 h-3.5 hidden sm:block" />
                            <span>{t('landing.signIn', 'Đăng nhập')}</span>
                        </button>

                        {/* Register Button */}
                        <button
                            type="button"
                            onClick={goToRegister}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-black text-white bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 rounded-xl shadow-xs transition-all tracking-wide uppercase cursor-pointer"
                        >
                            <UserPlus className="w-3.5 h-3.5 hidden sm:block stroke-[2.5]" />
                            <span>{t('landing.registerShort', 'Đăng ký')}</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* HERO SECTION */}
            <section className="relative pt-8 pb-12 sm:pt-14 sm:pb-20 md:pt-20 md:pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    {/* Hero Text & Auth CTAs */}
                    <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] sm:text-xs font-black uppercase tracking-wider">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            {t('landing.heroBadge', 'NỀN TẢNG HỌC TIẾNG NHẬT · ANH · HÀN TOÀN DIỆN')}
                        </div>

                        <h1 className="text-[28px] sm:text-5xl lg:text-[54px] font-black text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                            {t('landing.heroTitle', 'Học ngoại ngữ thông minh, nhớ sâu trọn đời cùng QuizKi.')}
                        </h1>

                        <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-300 font-medium max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                            {t(
                                'landing.heroSub',
                                'Tích hợp trọn bộ thuật toán lặp lại ngắt quãng SRS, kho giáo trình N5–N1, 2.136 Hán tự Kanji, luyện đề thi thử JLPT, Video Shadowing và gia sư AI Kaiwa 1-1 trên cùng một ứng dụng.'
                            )}
                        </p>

                        {/* Clean Auth-Only CTA Buttons (No Survey) */}
                        <div className="pt-1 flex flex-col sm:flex-row items-center gap-3 justify-center lg:justify-start">
                            <button
                                type="button"
                                onClick={goToRegister}
                                className="w-full sm:w-auto px-7 py-3.5 sm:py-4 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-sm sm:text-base rounded-2xl shadow-lg shadow-emerald-500/25 transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <span>{t('landing.registerFree', 'Đăng ký miễn phí')}</span>
                                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                            </button>

                            <button
                                type="button"
                                onClick={goToLogin}
                                className="w-full sm:w-auto px-7 py-3.5 border-2 border-slate-300 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 bg-white/85 dark:bg-slate-900/85 text-slate-800 dark:text-slate-100 font-black text-sm sm:text-base rounded-2xl transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                            >
                                <LogIn className="w-4 h-4 text-emerald-500 stroke-[2.5]" />
                                <span>{t('landing.haveAccount', 'Đăng nhập tài khoản')}</span>
                            </button>
                        </div>

                        {/* Quick Trust Highlights */}
                        <div className="pt-2 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-5 text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center justify-center lg:justify-start gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                Miễn phí tạo tài khoản
                            </span>
                            <span className="inline-flex items-center justify-center lg:justify-start gap-1.5">
                                <Cloud className="w-4 h-4 text-sky-500 shrink-0" />
                                Đồng bộ Cloud đa thiết bị
                            </span>
                            <span className="inline-flex items-center justify-center lg:justify-start gap-1.5 col-span-2 sm:col-span-1">
                                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                                Tặng sẵn Credit AI trải nghiệm
                            </span>
                        </div>
                    </div>

                    {/* Interactive Flashcard Preview */}
                    <div className="lg:col-span-5 flex justify-center">
                        <div className="relative w-full max-w-sm sm:max-w-md">
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 to-sky-400/20 rounded-3xl blur-2xl transform -rotate-2 scale-95 pointer-events-none" />

                            <div className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl">
                                <div className="flex items-center justify-between gap-2 mb-5">
                                    <span className="px-2.5 py-1 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 text-[11px] font-bold rounded-xl border border-cyan-200 dark:border-cyan-800 flex items-center gap-1.5">
                                        <Gem className="w-3.5 h-3.5 text-cyan-500 fill-cyan-400/20" />
                                        SRS Stage 5 · Đã thuộc
                                    </span>
                                    <span className="text-xs font-mono font-black text-slate-400">
                                        JLPT N5
                                    </span>
                                </div>

                                <div className="text-center py-3 sm:py-4">
                                    <div className="text-6xl sm:text-7xl font-japanese font-black text-slate-900 dark:text-white tracking-tight mb-2 select-none">
                                        猫
                                    </div>
                                    <div className="text-base sm:text-lg font-bold text-slate-500 dark:text-slate-400 font-japanese">
                                        ねこ • neko • MIÊU
                                    </div>
                                    <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">
                                        Con mèo
                                    </div>
                                    <div className="mt-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-xs text-slate-600 dark:text-slate-300 font-japanese">
                                        可愛い猫が窓のそばで寝ています。
                                        <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400 mt-0.5">
                                            Chú mèo dễ thương đang ngủ bên cửa sổ.
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={handlePlayDemoAudio}
                                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                                            audioPlaying
                                                ? 'bg-emerald-500 text-white animate-pulse'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        <Volume2 className="w-4 h-4" />
                                        <span>{audioPlaying ? 'Đang phát...' : 'Nghe giọng bản xứ'}</span>
                                    </button>

                                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-500 tabular-nums">
                                        <Flame className="w-4 h-4 fill-current" />
                                        <span>+15 XP</span>
                                    </div>
                                </div>
                            </div>

                            {/* Floating Streak Badge */}
                            <div className="hidden sm:flex absolute -bottom-4 -right-4 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-3.5 py-2 rounded-2xl shadow-xl items-center gap-2.5 border border-slate-700 dark:border-slate-200">
                                <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
                                <div className="text-left">
                                    <div className="text-xs font-black leading-tight">Chuỗi 14 ngày!</div>
                                    <div className="text-[10px] opacity-75 font-medium leading-none mt-0.5">Duy trì trí nhớ bền vững</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* KEY NUMBERS / STATS BAR */}
            <section className="border-y border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md py-6 px-4 sm:px-8">
                <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                    {[
                        { value: '2.136+', label: 'Hán tự Kanji Jouyou', sub: 'Nét viết động · Bộ thủ · Hán Việt', color: 'text-amber-500' },
                        { value: '10.000+', label: 'Từ vựng & Giáo trình', sub: 'Minna, Mimikara, Tango, IELTS...', color: 'text-sky-500' },
                        { value: '6 chế độ', label: 'Luyện phản xạ đa chiều', sub: 'Flashcard, Tự luận, Nghe chép...', color: 'text-emerald-500' },
                        { value: '24/7 AI', label: 'Gia sư Kaiwa & OCR', sub: 'Quét ảnh tạo thẻ · Sửa phát âm', color: 'text-teal-500' }
                    ].map((stat, idx) => (
                        <div key={idx} className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 text-center sm:text-left">
                            <div className={`text-xl sm:text-3xl font-black font-mono tabular-nums tracking-tight ${stat.color}`}>
                                {stat.value}
                            </div>
                            <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5">
                                {stat.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 hidden sm:block">
                                {stat.sub}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* COMPLETE 6-PILLAR ECOSYSTEM OVERVIEW */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-8 sm:space-y-12">
                <div className="text-center max-w-2xl mx-auto space-y-2.5">
                    <span className="inline-block text-[11px] font-black tracking-widest uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                        HỆ SINH THÁI QUIZKI
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                        Mọi công cụ học ngoại ngữ trong một ứng dụng duy nhất
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium">
                        Không cần chuyển đổi qua lại hàng chục app rời rạc — QuizKi gom gọn toàn bộ kho học liệu, ôn tập SRS và trợ lý AI để bạn tập trung tuyệt đối.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                    {ECOSYSTEM_FEATURES.map((feat) => {
                        const Icon = feat.icon;
                        return (
                            <div
                                key={feat.id}
                                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs hover:border-emerald-400/70 dark:hover:border-emerald-600/60 transition-all flex flex-col gap-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${feat.accent}`}>
                                        <Icon className="w-5 h-5 stroke-[2.3]" />
                                    </div>
                                    <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        {feat.tag}
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                        {feat.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 font-medium">
                                        {feat.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* DEEP-DIVE FEATURE SHOWCASES */}
            <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-14 sm:pb-20 space-y-16 sm:space-y-24">
                {/* 1. SRS + 6 Study Modes */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                        <span className="inline-block text-xs font-black tracking-widest uppercase text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-800">
                            KHOA HỌC TRÍ NHỚ SRS
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                            Ghi nhớ bền vững & 6 chế độ luyện tập linh hoạt
                        </h2>
                        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
                            Thuật toán lặp lại ngắt quãng tự động tính chu kỳ cho từng thẻ từ vựng, Kanji và ngữ pháp. Các thẻ cũ đến hạn luôn được ưu tiên ôn liền mạch trước khi chuyển sang thẻ mới thêm.
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                            {STUDY_MODES.map((m) => (
                                <div key={m.name} className={`p-3 rounded-2xl border ${m.color}`}>
                                    <div className="text-xs font-black">{m.name}</div>
                                    <div className="text-[10.5px] opacity-80 font-semibold mt-0.5">{m.desc}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-6 flex justify-center">
                        <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-lg space-y-3.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                                    Chu kỳ ghi nhớ SRS thông minh
                                </span>
                                <span className="text-[11px] font-mono font-black text-emerald-500">10 phút/ngày</span>
                            </div>
                            <div className="space-y-2.5">
                                {[
                                    { time: 'Sau 4 giờ', title: 'Tiếp nhận mới', color: 'bg-rose-500' },
                                    { time: 'Sau 1 ngày', title: 'Ghi nhớ sơ cấp', color: 'bg-amber-500' },
                                    { time: 'Sau 3 ngày', title: 'Củng cố phản xạ', color: 'bg-sky-500' },
                                    { time: 'Sau 1 tuần', title: 'Ghi nhớ dài hạn', color: 'bg-teal-500' },
                                    { time: 'Vĩnh viễn', title: 'Thành thạo (Mastered)', color: 'bg-emerald-500' }
                                ].map((step, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                                        <div className="flex items-center gap-3">
                                            <span className={`w-2.5 h-2.5 rounded-full ${step.color}`} />
                                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{step.title}</span>
                                        </div>
                                        <span className="text-xs font-mono font-bold text-slate-400">{step.time}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. AI Kaiwa + Video Shadowing + AI Tools */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
                        <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-lg space-y-3.5">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-xs">
                                        AI
                                    </div>
                                    <div>
                                        <div className="text-xs font-black text-slate-900 dark:text-white">Trợ lý Kaiwa AI & OCR</div>
                                        <div className="text-[10px] text-emerald-500 font-bold">● Sẵn sàng hỗ trợ 24/7</div>
                                    </div>
                                </div>
                                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                                    Voice 1-1
                                </span>
                            </div>

                            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 rounded-2xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-japanese border border-slate-200/70 dark:border-slate-700/70">
                                こんにちは！今日はどんな話題で日本語を練習しましょうか？
                            </div>

                            <div className="p-3.5 bg-emerald-50/90 dark:bg-emerald-950/40 rounded-2xl text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 font-japanese flex items-center justify-between border border-emerald-200/70 dark:border-emerald-800/60">
                                <span>面接の自己紹介を練習したいです！</span>
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 ml-2" />
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                                    <Video className="w-4 h-4 text-rose-500 shrink-0" />
                                    <span>Video Shadowing</span>
                                </div>
                                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                                    <Search className="w-4 h-4 text-sky-500 shrink-0" />
                                    <span>Quét ảnh OCR tạo thẻ</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-6 space-y-4 sm:space-y-5 order-1 lg:order-2">
                        <span className="inline-block text-xs font-black tracking-widest uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                            TRỢ LÝ AI THỰC CHIẾN
                        </span>
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                            Luyện nói Kaiwa, Shadowing & Tạo thẻ tự động bằng AI
                        </h2>
                        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
                            Thực hành hội thoại mọi lúc không sợ sai, luyện nhại giọng tự nhiên qua video có phụ đề từng câu, chụp ảnh sách giáo trình để AI tự trích xuất từ vựng kèm ví dụ và âm Hán Việt chỉ trong vài giây.
                        </p>
                        <ul className="space-y-2.5 pt-1">
                            {[
                                'Đối thoại giọng nói 1-1 chấm điểm phát âm & gợi ý diễn đạt tự nhiên',
                                'Video Shadowing tương tác từng câu giúp bật phản xạ nghe – nói',
                                'Chụp ảnh / nhập danh sách từ để AI tự tạo Flashcard hàng loạt'
                            ].map((bullet, idx) => (
                                <li key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                                    <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 flex items-center justify-center shrink-0">
                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </div>
                                    <span>{bullet}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* 3. Multi-Device & 3-Step Quick Start */}
                <div className="bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-8 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <span className="text-[11px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                                ĐƠN GIẢN & NHANH CHÓNG
                            </span>
                            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                                Bắt đầu học chỉ trong 30 giây
                            </h2>
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 self-start sm:self-auto">
                            <Smartphone className="w-4 h-4 text-emerald-500" />
                            <span>Mượt mà trên Điện thoại, Tablet & Laptop</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
                        {[
                            {
                                step: '01',
                                icon: UserPlus,
                                title: 'Đăng ký miễn phí',
                                desc: 'Tạo tài khoản nhanh bằng Email hoặc Google để mở khóa ngay toàn bộ kho học liệu và đồng bộ tiến trình.'
                            },
                            {
                                step: '02',
                                icon: GraduationCap,
                                title: 'Chọn giáo trình hoặc tự tạo thẻ',
                                desc: 'Chọn sách Minna, Mimikara, Tango, thư viện 2.136 Kanji hoặc dùng AI tạo sổ tay theo mục tiêu riêng.'
                            },
                            {
                                step: '03',
                                icon: Zap,
                                title: 'Ôn tập SRS 10 phút mỗi ngày',
                                desc: 'Giữ chuỗi Streak, hoàn thành nhiệm vụ hàng ngày và theo dõi vốn từ vựng tăng trưởng bền vững.'
                            }
                        ].map((item) => {
                            const StepIcon = item.icon;
                            return (
                                <div key={item.step} className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center">
                                            <StepIcon className="w-4 h-4 stroke-[2.4]" />
                                        </div>
                                        <span className="text-xs font-mono font-black text-slate-400">BƯỚC {item.step}</span>
                                    </div>
                                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">{item.title}</h3>
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                        {item.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* FINAL CALL TO ACTION BANNER */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-14 sm:pb-20">
                <div className="relative bg-slate-900 dark:bg-slate-900 border-2 border-slate-800 text-white rounded-3xl p-6 sm:p-12 text-center overflow-hidden shadow-2xl">
                    <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
                            {t('landing.ctaBannerTitle', 'Sẵn sàng bứt phá ngoại ngữ cùng QuizKi?')}
                        </h2>
                        <p className="text-slate-300 text-sm sm:text-base font-medium">
                            {t('landing.ctaBannerSub', 'Đăng ký miễn phí ngay hôm nay để đồng bộ kho từ vựng, 2.136 Kanji, đề JLPT và trải nghiệm gia sư AI Kaiwa.')}
                        </p>
                        <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={goToRegister}
                                className="w-full sm:w-auto px-8 py-3.5 sm:py-4 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl transition-all uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <span>{t('landing.registerFree', 'Đăng ký miễn phí')}</span>
                                <ArrowRight className="w-5 h-5" />
                            </button>
                            <button
                                type="button"
                                onClick={goToLogin}
                                className="w-full sm:w-auto px-8 py-3.5 border-2 border-slate-700 hover:border-emerald-400 text-slate-100 font-black text-sm sm:text-base rounded-2xl transition-all uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <LogIn className="w-4 h-4 text-emerald-400" />
                                <span>{t('landing.signIn', 'Đăng nhập')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-4 sm:px-8 bg-slate-50/90 dark:bg-slate-950/90 text-xs text-slate-500 dark:text-slate-400">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left">
                        {t('landing.footerCopyright', '© 2026 QuizKi AI. Nền tảng học ngoại ngữ thông minh.')}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-5 font-bold">
                        <button type="button" onClick={() => navigate(ROUTES.TERMS)} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                            {t('landing.footerTerms', 'Điều khoản dịch vụ')}
                        </button>
                        <button type="button" onClick={() => navigate(ROUTES.PRIVACY)} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                            {t('landing.footerPrivacy', 'Chính sách quyền riêng tư')}
                        </button>
                        <button type="button" onClick={() => navigate(ROUTES.HELP)} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                            {t('landing.footerHelp', 'Trợ giúp & Hỗ trợ')}
                        </button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingScreen;
