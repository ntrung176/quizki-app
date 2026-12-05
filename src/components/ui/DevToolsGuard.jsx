import React from 'react';

/**
 * DevToolsGuard (Blocked Screen)
 * Rendered exclusively when `useDevToolsGuard` detects Developer Tools for a non-admin user.
 * Unmounts the entire QuizKi application tree in App.jsx and shows a clean browser-style
 * connection error screen until Developer Tools is closed and the page is reloaded.
 */
const DevToolsGuard = ({ hostname = '', isDarkMode = true, onReload }) => {
    const displayHost = hostname || (typeof window !== 'undefined' ? window.location.hostname : 'quizki.space');

    const handleReloadClick = () => {
        if (typeof onReload === 'function') {
            onReload();
        } else if (typeof window !== 'undefined') {
            window.location.reload();
        }
    };

    return (
        <div
            className={`min-h-screen w-full flex flex-col justify-between px-6 py-12 sm:px-10 select-none font-sans ${
                isDarkMode ? 'dark bg-[#202124] text-slate-200' : 'bg-slate-50 text-slate-800'
            }`}
        >
            <div className="w-full max-w-lg mx-auto mt-10 sm:mt-16 space-y-5">
                {/* Browser-style sad page icon */}
                <div className="text-slate-400 dark:text-slate-400" aria-hidden="true">
                    <svg
                        width="44"
                        height="52"
                        viewBox="0 0 44 52"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M4 4C4 2.89543 4.89543 2 6 2H28L40 14V48C40 49.1046 39.1046 50 38 50H6C4.89543 50 4 49.1046 4 48V4Z"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M28 2V14H40"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                        />
                        <rect x="14" y="23" width="3.5" height="3.5" fill="currentColor" />
                        <rect x="26.5" y="23" width="3.5" height="3.5" fill="currentColor" />
                        <path
                            d="M15 37C17 34 20 33 22 33C24 33 27 34 29 37"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                    </svg>
                </div>

                <div className="space-y-3">
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                        This site can&apos;t be reached
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        <strong className="font-semibold text-slate-800 dark:text-slate-200">{displayHost}</strong>{' '}
                        unexpectedly closed the connection.
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Developer Tools bị giới hạn cho tài khoản học viên. Vui lòng đóng DevTools rồi nhấn Tải lại để tiếp tục học.
                    </p>
                    <p className="text-[11px] font-mono tracking-wide text-slate-400 dark:text-slate-500 pt-1">
                        ERR_DEVTOOLS_RESTRICTED
                    </p>
                </div>
            </div>

            <div className="w-full max-w-lg mx-auto pb-4 sm:pb-8 pt-10 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={handleReloadClick}
                    className="w-full sm:w-auto sm:min-w-[140px] px-6 py-2.5 rounded-full bg-sky-500 hover:bg-sky-400 active:bg-sky-600 dark:bg-sky-300 dark:hover:bg-sky-200 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
                >
                    Reload
                </button>
            </div>
        </div>
    );
};

export default DevToolsGuard;
