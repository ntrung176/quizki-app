import React from 'react';
import { TopTabBar } from '../ui';
import { VOCAB_TABS } from '../../config/tabs';
import EnglishVocabDeckBrowser from '../english/EnglishVocabDeckBrowser';

const EnglishVocabLibraryScreen = ({
    userId,
    allCards = [],
    onAddFolder,
    handleSaveNewCard,
    awardXP
}) => (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-2 pb-6 space-y-4">
        <TopTabBar tabs={VOCAB_TABS} />
        <EnglishVocabDeckBrowser
            userId={userId}
            allCards={allCards}
            onAddFolder={onAddFolder}
            onSaveNewCard={handleSaveNewCard}
            awardXP={awardXP}
        />
    </div>
);

export default EnglishVocabLibraryScreen;
