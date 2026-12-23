import React from 'react';
import EnglishGrammarStudio from '../english/EnglishGrammarStudio';

const EnglishGrammarScreen = ({ userId, allCards = [], handleSaveNewCard, awardXP }) => (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-2 pb-6">
        <EnglishGrammarStudio
            userId={userId}
            allCards={allCards}
            onSaveNewCard={handleSaveNewCard}
            awardXP={awardXP}
        />
    </div>
);

export default EnglishGrammarScreen;
