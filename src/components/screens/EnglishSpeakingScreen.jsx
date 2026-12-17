import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MessageSquare, ArrowRight } from 'lucide-react';
import { ROUTES } from '../../router';
import IeltsSpeakingMockTest from '../english/IeltsSpeakingMockTest';

const EnglishSpeakingScreen = ({
    userId,
    aiCreditsRemaining = null,
    canUserUseAI = true,
    awardXP
}) => {
    const navigate = useNavigate();

    return (
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-2 pb-6 space-y-3.5">
            {/* Slim Mode Switch Strip */}
            <div className="flex items-center justify-between gap-2 flex-wrap bg-white/95 dark:bg-slate-900/95 rounded-2xl border-2 border-slate-200 dark:border-slate-800 px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                    <Mic className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-white truncate">
                        Speaking Studio • Thi thử IELTS Part 1–3 & Luyện phản xạ AI
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => navigate(ROUTES.JLPT_KAIWA)}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-3 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                    <MessageSquare className="w-3.5 h-3.5" /> Chat Speaking AI 1-1 <ArrowRight className="w-3.5 h-3.5" />
                </button>
            </div>

            <IeltsSpeakingMockTest
                userId={userId}
                aiCreditsRemaining={aiCreditsRemaining}
                canUserUseAI={canUserUseAI}
                awardXP={awardXP}
            />
        </div>
    );
};

export default EnglishSpeakingScreen;
