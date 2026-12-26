import React from 'react';
import { Navigate, useNavigate, useParams, useLocation, Link } from 'react-router-dom';

// Route configuration - centralized route definitions
// Convention: /<feature>/<action> (e.g. /vocab/list, /kanji/review)
export const ROUTES = {
    // General
    HOME: '/',
    LOGIN: '/login',
    ONBOARDING: '/onboarding',
    ACCOUNT: '/account',
    HELP: '/help',
    PRIVACY: '/privacy',
    TERMS: '/terms',

    // Vocabulary: /vocab/*
    VOCAB_REVIEW: '/vocab/review',       // Ôn tập từ vựng (SRS flashcard)
    VOCAB_LIST: '/vocab/list',           // Danh sách từ vựng
    VOCAB_SET_DETAIL: '/vocab/set/:id',  // Chi tiết sổ tay
    VOCAB_ADD: '/vocab/add',             // Thêm từ vựng mới
    VOCAB_QUICK_ADD: '/vocab/quick-add', // Thêm nhanh từ vựng
    VOCAB_EDIT: '/vocab/edit/:id',       // Chỉnh sửa từ vựng
    VOCAB_EDIT_SET: '/vocab/edit-set/:id',// Chỉnh sửa sổ tay

    // Alphabet & Character Systems & English Exam Pillars
    KANA: '/kana',                       // Bảng chữ cái Hiragana & Katakana
    IPA: '/ipa',                         // Bảng phiên âm quốc tế (IPA / Phonics)
    ENGLISH_HUB: '/english',             // Legacy alias -> Luyện thi TOEIC & IELTS
    ENGLISH_VOCAB: '/english/vocab',     // Kho 20 Chủ đề & 6.5K+ từ TOEIC/IELTS (trong cụm Từ vựng)
    ENGLISH_GRAMMAR: '/english/grammar', // Lộ trình 60 chuyên đề Ngữ pháp Tiếng Anh + SRS
    ENGLISH_EXAM: '/english/exam',       // Luyện thi TOEIC & IELTS (Nghe – Đọc/Part 5 – Viết AI – Thi thử)
    ENGLISH_SPEAKING: '/english/speaking', // Thi thử IELTS Speaking Part 1–3 & Chat AI 1-1
    KANJI_STUDY: '/kanji/study',         // Học Kanji (lộ trình)
    KANJI_LESSON: '/kanji/study/lesson', // Bài học Kanji (flashcard + test)
    KANJI_REVIEW: '/kanji/review',       // Ôn tập Kanji (SRS)
    KANJI_SAVED: '/kanji/saved',         // Danh sách Kanji đã lưu
    KANJI_LIST: '/kanji/list',           // Danh sách Kanji (tra cứu)

    // Study & Test (under vocab/review/*)
    REVIEW: '/vocab/review/quiz',
    FLASHCARD: '/vocab/review/flashcard',
    STUDY: '/vocab/review/study',
    SYNONYM_QUIZ: '/vocab/review/synonym',
    TEST: '/vocab/review/test',

    // JLPT & Kaiwa
    JLPT_TEST: '/jlpt/test',
    JLPT_KAIWA: '/jlpt/kaiwa',
    VIDEO_KAIWA: '/kaiwa/video',
    JAPAN_LIFE: '/japan-life',
    JLPT_ADMIN: '/jlpt/admin',

    // Grammar: /grammar/*
    GRAMMAR: '/grammar',
    GRAMMAR_REVIEW: '/grammar/review',
    GRAMMAR_STUDY: '/grammar/study',
    GRAMMAR_CURRICULUM: '/grammar/curriculum',
    GRAMMAR_TOPIC_DETAIL: '/grammar/curriculum/:topicId',
    GRAMMAR_SAVED: '/grammar/saved',
    GRAMMAR_LIST: '/grammar/list',
    GRAMMAR_CHEATSHEETS: '/grammar/cheatsheets',
    GRAMMAR_CHEATSHEET_DETAIL: '/grammar/cheatsheets/:sheetId',
    GRAMMAR_NUANCES: '/grammar/nuances',
    GRAMMAR_NOTEBOOK: '/grammar/notebook',
    GRAMMAR_NOTEBOOK_CREATE: '/grammar/notebook/create',
    GRAMMAR_NOTEBOOK_EDIT: '/grammar/notebook/:notebookId/edit',
    GRAMMAR_NOTEBOOK_STUDY: '/grammar/notebook/:notebookId',
    GRAMMAR_TEXTBOOK: '/grammar/textbook/:textbookId',
    GRAMMAR_LESSON: '/grammar/textbook/:textbookId/lesson/:lessonId',
    GRAMMAR_DETAIL: '/grammar/detail/:grammarId',
    GRAMMAR_PRACTICE: '/grammar/practice/:grammarId',

    // Social & Data
    HUB: '/hub',
    FORUM: '/forum',
    PROFILE: '/profile/:userId',
    IMPORT: '/import',
    ADMIN: '/admin',
    BOOKS: '/books',
    SETTINGS: '/settings',
    FEEDBACK: '/feedback',
    UPGRADE: '/upgrade',
    AUTH_ACTION: '/auth/action',
    AUTH_ACTION_FIREBASE_DEFAULT: '/__/auth/action',
};

// Helper function to generate edit route with ID
export const getEditRoute = (cardId) => `/vocab/edit/${cardId}`;

// Re-export react-router-dom hooks and components for convenience
export { useNavigate, useParams, useLocation, Navigate, Link };

import LoadingIndicator from '../components/ui/LoadingIndicator';

// Protected Route component - requires authentication only
export const ProtectedRoute = ({ children, isAuthenticated, authReady = true }) => {
    if (!authReady) {
        return <LoadingIndicator fullScreen message="Đang kiểm tra đăng nhập..." />;
    }
    if (!isAuthenticated) {
        return <Navigate to={ROUTES.HOME} replace />;
    }

    return children;
};

// Public Only Route component - redirects to home if already authenticated
export const PublicOnlyRoute = ({ children, isAuthenticated, authReady = true }) => {
    if (!authReady) {
        return <LoadingIndicator fullScreen message="Đang kiểm tra đăng nhập..." />;
    }
    if (isAuthenticated) {
        return <Navigate to={ROUTES.HOME} replace />;
    }

    return children;
};
