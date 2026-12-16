import React from 'react';
import EnglishGrammarStudio from '../english/EnglishGrammarStudio';

const EnglishGrammarScreen = ({ awardXP }) => (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-2 pb-6">
        <EnglishGrammarStudio awardXP={awardXP} />
    </div>
);

export default EnglishGrammarScreen;
