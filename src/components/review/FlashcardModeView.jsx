import React from 'react';
import { Lightbulb, Volume2, Settings } from 'lucide-react';
import Flashcard from '../ui/Flashcard';
import { speakJapanese } from '../../utils/audio';

const FlashcardModeView = ({
    currentCard,
    cardSettings,
    isFlipped,
    setIsFlipped,
    setIsAnimatingFlip,
    slideDirection,
    swipeOffset,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    showNuancePopup,
    setShowNuancePopup,
    setShowSettingsMenu,
    onSaveCardAudio,
    onSaveMnemonic
}) => {
    if (!currentCard) return null;

    return (
        <div className="w-full max-w-[600px] mx-auto relative space-y-2">
            {/* Compact Toolbar above Square Card (never overlaps back Mnemonic button) */}
            <div className="flex items-center justify-end gap-1.5 z-30">
                {currentCard.nuance && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowNuancePopup(prev => !prev);
                        }}
                        className="w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-2xs border cursor-pointer bg-amber-100/90 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/70"
                        title="Sắc thái từ vựng"
                    >
                        <Lightbulb className="w-4 h-4" />
                    </button>
                )}
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setShowSettingsMenu(true); }}
                    className="w-9 h-9 bg-white/90 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-2xs border border-slate-200/80 dark:border-slate-700/80 cursor-pointer"
                    title="Cấu hình hiển thị"
                >
                    <Settings className="w-4 h-4" />
                </button>
            </div>

            <div
                className={`relative ${slideDirection === 'left' ? 'slide-out-left' : slideDirection === 'right' ? 'slide-out-right' : ''}`}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                style={{
                    width: '100%',
                    transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
                    transition: swipeOffset ? 'none' : (slideDirection ? 'transform 0.16s cubic-bezier(0.4, 0.0, 0.2, 1), opacity 0.16s ease' : undefined),
                    touchAction: 'pan-y',
                }}
            >
                <Flashcard
                    key={currentCard.id}
                    card={currentCard}
                    cardSettings={{ ...cardSettings, reviewType: 'flashcard' }}
                    isFlipped={isFlipped}
                    onFlip={() => {
                        setIsAnimatingFlip(true);
                        const newFlippedState = !isFlipped;
                        setIsFlipped(newFlippedState);
                        if (newFlippedState && currentCard && cardSettings?.autoPlayAudio !== false && cardSettings?.audioEnabled !== false) {
                            speakJapanese(currentCard, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(currentCard.id, b64, vid) : null);
                        }
                    }}
                    onSaveCardAudio={onSaveCardAudio}
                    onSaveMnemonic={onSaveMnemonic}
                    variant="review"
                    transitionEnabled={true}
                />
            </div>

            {/* Nuance Text Box */}
            {showNuancePopup && (
                <div 
                    onClick={(e) => e.stopPropagation()} 
                    className="absolute top-16 right-4 left-4 z-40 bg-amber-50/95 dark:bg-amber-950/95 border-2 border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 shadow-xl animate-fade-in text-slate-850 dark:text-slate-200"
                >
                    <div className="flex items-center justify-between border-b border-amber-200/50 dark:border-amber-900/40 pb-2 mb-2">
                        <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-extrabold text-sm">
                            <Lightbulb className="w-4 h-4 fill-amber-300 animate-pulse" />
                            <span>Sắc thái từ vựng</span>
                        </div>
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowNuancePopup(false); }}
                            className="text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-305 text-xs font-bold px-2 py-1 hover:bg-amber-100/50 dark:hover:bg-amber-900/30 rounded-lg transition-colors cursor-pointer"
                        >
                            Đóng
                        </button>
                    </div>
                    <p className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap font-semibold">
                        {currentCard.nuance || "Chưa có thông tin sắc thái cho từ vựng này."}
                    </p>
                </div>
            )}
        </div>
    );
};

export default FlashcardModeView;
