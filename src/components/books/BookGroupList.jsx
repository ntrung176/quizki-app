import React from 'react';
import { BookOpen, Search, Plus, Edit, Trash2, Sparkles, FileText, Wrench, X } from 'lucide-react';
import BookThumbnail from './BookThumbnail';
import { useLanguage } from '../../context/LanguageContext';

const BookGroupList = ({
    t: propT,
    searchQuery,
    setSearchQuery,
    filteredGroups,
    loading,
    getGroupProgress,
    navigateTo,
    isAdmin,
    handleStartEditGroup,
    handleDeleteGroup,
    resetForm,
    setShowAddGroup,
    setShowBlankFillerModal,
    setShowAiPdfModal
}) => {
    const { t: langT } = useLanguage();
    const t = propT || langT;
    return (
        <div className="space-y-3.5 sm:space-y-6">
            {/* Admin Quick Action Toolbar (Symmetrical compact grid on mobile, inline flex on desktop) */}
            {isAdmin && (
                <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3 sm:p-4 rounded-2xl sm:rounded-3xl border sm:border-2 sm:border-b-4 border-slate-200/90 dark:border-slate-800 shadow-xs space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2.5 sm:flex-wrap">
                    <span className="text-[11px] sm:text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5 sm:mr-1">
                        <Wrench className="w-3.5 h-3.5 text-slate-400" />
                        <span>Quản trị kho sách</span>
                    </span>
                    <div className="grid grid-cols-2 sm:contents gap-2">
                        {setShowBlankFillerModal && (
                            <button
                                type="button"
                                onClick={() => setShowBlankFillerModal(true)}
                                className="px-3 py-2 sm:px-3.5 min-h-[40px] bg-teal-500 hover:bg-teal-600 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1.5 border-b-4 border-teal-700 active:translate-y-0.5 active:border-b-2 shadow-xs cursor-pointer"
                            >
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate sm:hidden">AI Lắp ví dụ</span>
                                <span className="hidden sm:inline">AI Lắp từ vào ví dụ</span>
                            </button>
                        )}
                        {setShowAiPdfModal && (
                            <button
                                type="button"
                                onClick={() => setShowAiPdfModal(true)}
                                className="px-3 py-2 sm:px-3.5 min-h-[40px] bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1.5 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-2 shadow-xs cursor-pointer"
                            >
                                <FileText className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">Soạn từ PDF (AI)</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => { resetForm(); setShowAddGroup(true); }}
                            className="col-span-2 sm:col-span-1 px-4 py-2 min-h-[40px] bg-sky-500 hover:bg-sky-600 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1.5 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 shadow-xs cursor-pointer sm:ml-auto"
                        >
                            <Plus className="w-4 h-4 stroke-[2.8] shrink-0" />
                            <span>Thêm nhóm sách</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Header with Search */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-lg sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                        {t('books.vocabBooksTitle', 'Sách từ vựng')}
                    </h1>
                    <p className="hidden sm:block text-slate-500 dark:text-slate-400 text-sm font-semibold max-w-2xl leading-relaxed">
                        {t('books.vocabBooksSub', 'Tuyển tập các bộ sách cho hành trình học tiếng Nhật. Theo dõi tiến độ qua các giáo trình nền tảng và bộ từ vựng chuyên biệt.')}
                    </p>
                </div>
                {/* Search Bar */}
                <div className="relative w-full sm:w-72 shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder={t('books.searchBooks', 'Tìm kiếm sách...')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-9 py-2.5 rounded-2xl text-[15px] sm:text-xs font-semibold sm:font-bold bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 sm:border-b-4 border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-400 shadow-xs"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label="Xóa tìm kiếm"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {filteredGroups.length === 0 && !loading && (
                <div className="text-center py-12 sm:py-16 text-slate-400 dark:text-slate-500 bg-white/95 dark:bg-slate-900/95 rounded-2xl sm:rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 shadow-xs">
                    <BookOpen className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 opacity-30 text-slate-400" />
                    <p className="text-base sm:text-lg font-black text-slate-700 dark:text-slate-200">Không tìm thấy sách nào</p>
                    <p className="text-xs font-bold text-slate-400 mt-1">Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.</p>
                </div>
            )}

            {/* Cards Grid (Sleek compact native app cards on mobile; rich gallery cards on desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                {filteredGroups.map(group => {
                    const progress = getGroupProgress(group);

                    return (
                        <div
                            key={group.id}
                            className="bg-white/95 dark:bg-slate-900/95 rounded-2xl sm:rounded-3xl border sm:border-2 sm:border-b-4 border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden hover:border-sky-400 dark:hover:border-sky-500 sm:hover:-translate-y-1 active:scale-[0.98] sm:active:scale-100 transition-all duration-200 cursor-pointer flex flex-col justify-between group relative"
                            onClick={() => navigateTo({ group: group.id })}
                        >
                            <BookThumbnail
                                item={group}
                                name={group.name}
                                subtitle={group.subtitle}
                                progress={progress}
                                className="h-[132px] sm:h-48"
                            />

                            {isAdmin && (
                                <div className="absolute top-2 right-2 flex items-center gap-1 z-20 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950/65 backdrop-blur-xs p-1 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleStartEditGroup(group); }}
                                        className="w-7 h-7 flex items-center justify-center text-white/90 hover:text-white hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                                        title="Chỉnh sửa nhóm"
                                    >
                                        <Edit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleDeleteGroup(group.id); }}
                                        className="w-7 h-7 flex items-center justify-center text-rose-300 hover:text-rose-200 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                                        title="Xoá nhóm"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
                {/* Admin Add Card */}
                {isAdmin && (
                    <div
                        onClick={() => { resetForm(); setShowAddGroup(true); }}
                        className="bg-white/55 dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 sm:p-6 flex flex-row sm:flex-col items-center justify-center gap-3 sm:gap-0 text-left sm:text-center cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-500 active:scale-[0.98] transition-all min-h-[80px] sm:h-48 group shadow-xs"
                    >
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700 flex items-center justify-center sm:mb-2.5 group-hover:scale-105 transition-transform text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Plus className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-black text-slate-800 dark:text-slate-200 text-sm mb-0.5">{t('books.addBookGroup', 'Thêm nhóm sách mới')}</h3>
                            <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 sm:max-w-[200px] leading-snug">
                                {t('books.addBookGroupSub', 'Tạo bộ sưu tập tùy chỉnh')}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookGroupList;
