import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../../config/firebase';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../router';
import { XpTestingPanelModal } from '../ui';
import { showToast } from '../../utils/toast';
import { useLanguage } from '../../context/LanguageContext';

const AccountScreen = ({ profile, awardXP, onUpdateProfileName, onChangePassword, onBack, publicStatsPath, currentUserId, isAdmin = false }) => {
    const { t } = useLanguage();
    const [showXpTestModal, setShowXpTestModal] = useState(false);
    const navigate = useNavigate();
    const isPremiumUser = (profile?.unlockedSpecializedPackages && (
        profile.unlockedSpecializedPackages.includes('premium') ||
        profile.unlockedSpecializedPackages.includes('premium_1m') ||
        profile.unlockedSpecializedPackages.includes('premium_1y') ||
        profile.unlockedSpecializedPackages.includes('premium_3y') ||
        profile.unlockedSpecializedPackages.includes('vocab_zen') ||
        profile.unlockedSpecializedPackages.includes('grammar_zen') ||
        profile.unlockedSpecializedPackages.includes('kanji_zen') ||
        profile.unlockedSpecializedPackages.includes('jlpt_prep')
    )) || false;

    const getActivePackageName = () => {
        if (!profile?.isPremiumUnlocked) return t('account.freeMember', 'Free Member');
        const packages = profile.unlockedSpecializedPackages || [];
        if (packages.includes('premium_3y')) return t('account.premium3y', 'Premium 3 Năm');
        if (packages.includes('premium_1y')) return t('account.premium1y', 'Premium 1 Năm');
        if (packages.includes('premium_1m')) return t('account.premium1m', 'Premium 1 Tháng');
        if (packages.includes('premium')) return 'Premium';
        
        const zenPkgs = [];
        if (packages.includes('vocab_zen')) zenPkgs.push(t('account.vocabZen', 'Từ vựng Zen'));
        if (packages.includes('grammar_zen')) zenPkgs.push(t('account.grammarZen', 'Ngữ pháp Zen'));
        if (packages.includes('kanji_zen')) zenPkgs.push(t('account.kanjiZen', 'Kanji Zen'));
        if (packages.includes('jlpt_prep')) zenPkgs.push(t('account.jlptPrep', 'Luyện thi JLPT'));
        if (zenPkgs.length > 0) return `Zen (${zenPkgs.join(', ')})`;
        return 'Premium';
    };

    const [newDisplayName, setNewDisplayName] = useState(profile.displayName || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirmNew, setShowConfirmNew] = useState(false);
    const [message, setMessageState] = useState('');
    const [error, setErrorState] = useState('');

    const setError = (msg) => {
        setErrorState(msg);
        if (msg) showToast(msg, 'error');
    };
    const setMessage = (msg) => {
        setMessageState(msg);
        if (msg) showToast(msg, 'success');
    };

    // Referral States
    const [refStats, setRefStats] = useState({ totalInvited: 0, premiumInvited: 0, friends: [] });
    const [loadingStats, setLoadingStats] = useState(true);
    const [enteredCode, setEnteredCode] = useState('');
    const [submitLoading, setSubmitLoading] = useState(false);
    const [successMsg, setSuccessMsgState] = useState('');
    const [errorMsg, setErrorMsgState] = useState('');
    const setSuccessMsg = (msg) => {
        setSuccessMsgState(msg);
        if (msg) showToast(msg, 'success');
    };
    const setErrorMsg = (msg) => {
        setErrorMsgState(msg);
        if (msg) showToast(msg, 'error');
    };
    const [copied, setCopied] = useState(false);

    // Fetch Referral Stats
    useEffect(() => {
        if (!currentUserId) return;
        const fetchStats = async () => {
            try {
                const { getReferralStats } = await import('../../utils/referralService');
                const stats = await getReferralStats(currentUserId);
                setRefStats(stats);
            } catch (e) {
                console.error('Lỗi tải thống kê giới thiệu:', e);
            } finally {
                setLoadingStats(false);
            }
        };
        fetchStats();
    }, [currentUserId]);

    const handleSaveProfile = async () => {
        setError('');
        setMessage('');
        if (!newDisplayName.trim()) {
            setError(t('account.nameEmpty', 'Tên hiển thị không được để trống.'));
            return;
        }
        try {
            // Kiểm tra trùng tên hiển thị
            if (db && publicStatsPath) {
                try {
                    const q = query(
                        collection(db, publicStatsPath),
                        where('displayName', '==', newDisplayName.trim())
                    );
                    const snap = await getDocs(q);
                    if (!snap.empty) {
                        const conflict = snap.docs.find(d => d.id !== currentUserId);
                        if (conflict) {
                            setError(t('account.nameTaken', 'Tên hiển thị này đã được sử dụng. Vui lòng chọn tên khác.'));
                            return;
                        }
                    }
                } catch (checkErr) {
                    console.error('Lỗi kiểm tra trùng tên hiển thị:', checkErr);
                }
            }

            await onUpdateProfileName(newDisplayName.trim());
            setMessage(t('account.nameUpdated', 'Đã cập nhật tên hiển thị.'));
        } catch (e) {
            console.error('Lỗi cập nhật tên:', e);
            setError(t('account.nameUpdateFailed', 'Không thể cập nhật tên hiển thị. Vui lòng thử lại.'));
        }
    };

    const handleChangePassword = async () => {
        setError('');
        setMessage('');
        if (!newPassword || newPassword.length < 6) {
            setError(t('account.passwordMin6', 'Mật khẩu mới phải có ít nhất 6 ký tự.'));
            return;
        }
        if (newPassword !== confirmNewPassword) {
            setError(t('account.passwordMismatch', 'Mật khẩu xác nhận không khớp.'));
            return;
        }
        try {
            await onChangePassword(currentPassword, newPassword);
            setMessage(t('account.passwordUpdated', 'Đã cập nhật mật khẩu. Lần sau hãy dùng mật khẩu mới để đăng nhập.'));
            setCurrentPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
        } catch (e) {
            console.error('Lỗi đổi mật khẩu:', e);
            if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
                setError(t('account.passwordIncorrect', 'Mật khẩu hiện tại không đúng.'));
            } else if (e.code === 'auth/requires-recent-login') {
                setError(t('account.passwordReauthRequired', 'Vì lý do bảo mật, bạn cần đăng xuất và đăng nhập lại trước khi tạo/đổi mật khẩu.'));
            } else {
                setError(t('account.passwordUpdateFailed', 'Could not change password: ') + (e.message || ''));
            }
        }
    };

    const handleCopyCode = () => {
        if (!profile?.referralCode) return;
        const refLink = `${window.location.origin}/?ref=${profile.referralCode}`;
        navigator.clipboard.writeText(refLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleApplyReferral = async () => {
        setErrorMsg('');
        setSuccessMsg('');
        if (!enteredCode.trim()) return;
        setSubmitLoading(true);
        try {
            const { submitReferralCode } = await import('../../utils/referralService');
            const res = await submitReferralCode(currentUserId, profile?.displayName, enteredCode);
            if (res.success) {
                setSuccessMsg(t('account.referralSuccess', 'Nhập mã giới thiệu thành công! Bạn đã được nhận ngay 1 tháng Premium miễn phí.'));
                setEnteredCode('');
                // Fetch stats again
                const { getReferralStats } = await import('../../utils/referralService');
                const stats = await getReferralStats(currentUserId);
                setRefStats(stats);
            } else {
                setErrorMsg(res.error || t('common.error', 'Error'));
            }
        } catch (e) {
            setErrorMsg(e.message || t('common.error', 'Error'));
        } finally {
            setSubmitLoading(false);
        }
    };

    return (
        <div className="space-y-8 pb-12">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{t('account.title', 'Tài khoản của bạn')}</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">{t('account.subtitle', 'Quản lý thông tin cá nhân và bảo mật')}</p>
                </div>
                <div className="flex items-center gap-2">
                    {isAdmin && (
                        <button
                            onClick={() => setShowXpTestModal(true)}
                            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer"
                        >
                            {t('account.xpTestPanel', '🧪 Bảng Test XP')}
                        </button>
                    )}
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                </div>
            </div>

            {isAdmin && (
                <XpTestingPanelModal
                    isOpen={showXpTestModal}
                    onClose={() => setShowXpTestModal(false)}
                    profile={profile}
                    awardXP={awardXP}
                    userId={currentUserId}
                    isAdmin={isAdmin}
                />
            )}

            {/* Subscription Box */}
            <div className="bg-gradient-to-r from-slate-50 to-emerald-50/30 dark:from-slate-900/40 dark:to-slate-800/20 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-3">
                        <div>
                            <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">{t('account.packageInfo', 'Thông tin gói học tập')}</h3>
                            <div className="flex items-center gap-2 mt-1.5">
                                {profile?.isPremiumUnlocked ? (
                                    <>
                                        <span className="bg-gradient-to-r from-amber-500 to-yellow-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider flex items-center gap-1 shadow-sm">
                                            <Crown className="w-3 h-3 fill-white text-white" /> PREMIUM
                                        </span>
                                        <span className="font-extrabold text-lg text-gray-800 dark:text-white">
                                            {getActivePackageName()}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                            FREE
                                        </span>
                                        <span className="font-extrabold text-lg text-gray-800 dark:text-white">
                                            {t('account.freeMember', 'Free Member')}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            {profile?.isPremiumUnlocked ? (
                                <>
                                    <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        <span>{t('account.status', 'Trạng thái:')} <strong className="text-emerald-600 dark:text-emerald-450">{t('account.active', 'Đang hoạt động')}</strong></span>
                                    </div>
                                    <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        <span>{t('account.expiry', 'Hạn dùng:')} <strong className="text-emerald-600 dark:text-emerald-400">
                                            {profile.premiumExpiresAt ? (
                                                (() => {
                                                    const date = profile.premiumExpiresAt.toDate ? profile.premiumExpiresAt.toDate() : new Date(profile.premiumExpiresAt);
                                                    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
                                                })()
                                            ) : t('account.lifetime', 'Vĩnh viễn')}
                                        </strong></span>
                                    </div>
                                </>
                            ) : (
                                <div className="text-gray-500 dark:text-gray-400">
                                    {t('account.upgradeHint', 'Nâng cấp Premium để mở khóa không giới hạn AI, Từ vựng, Ngữ pháp và Kanji Zen.')}
                                </div>
                            )}
                        </div>
                    </div>

                    {!profile?.isPremiumUnlocked ? (
                        <button
                            onClick={() => navigate(ROUTES.UPGRADE)}
                            className="w-full md:w-auto px-6 py-3 text-xs font-black uppercase tracking-wider bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white rounded-2xl shadow-xs transition-all cursor-pointer"
                        >
                            {t('account.upgradeNow', 'Nâng cấp Premium ngay')}
                        </button>
                    ) : (
                        <button
                            onClick={() => navigate(ROUTES.UPGRADE)}
                            className="w-full md:w-auto px-5 py-2.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-all cursor-pointer"
                        >
                            {t('account.renewPackage', 'Gia hạn / Mua thêm gói')}
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">{t('account.personalInfo', 'Thông tin cá nhân')}</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Email</label>
                            <input
                                type="email"
                                value={auth?.currentUser?.email || ''}
                                readOnly
                                className="w-full px-4 py-2.5 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('account.displayName', 'Tên hiển thị')}</label>
                            <input
                                type="text"
                                value={newDisplayName}
                                onChange={(e) => setNewDisplayName(e.target.value)}
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 focus:border-emerald-500 dark:focus:border-emerald-500 text-sm outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                                placeholder={t('account.displayNamePlaceholder', 'Tên sẽ hiển thị trong app')}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleSaveProfile}
                            className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 dark:bg-emerald-50 text-white hover:bg-emerald-700 dark:hover:bg-emerald-600 shadow-sm transition-colors"
                        >
                            <Save className="w-4 h-4 mr-1" /> {t('account.saveChanges', 'Lưu thay đổi')}
                        </button>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-rose-500 dark:text-rose-400" /> {t('account.securityPassword', 'Bảo mật & mật khẩu')}
                    </h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('account.currentPassword', 'Mật khẩu hiện tại')}</label>
                            <div className="relative">
                                <input
                                    type={showCurrent ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 focus:border-emerald-500 dark:focus:border-emerald-500 text-sm outline-none text-gray-900 dark:text-gray-100"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrent(!showCurrent)}
                                    className="absolute inset-y-0 right-2 px-2 flex items-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                                    tabIndex={-1}
                                >
                                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('account.newPassword', 'Mật khẩu mới')}</label>
                            <div className="relative">
                                <input
                                    type={showNew ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 focus:border-emerald-500 dark:focus:border-emerald-500 text-sm outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                                    placeholder={t('account.newPasswordPlaceholder', 'Tối thiểu 6 ký tự')}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNew(!showNew)}
                                    className="absolute inset-y-0 right-2 px-2 flex items-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                                    tabIndex={-1}
                                >
                                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('account.confirmNewPassword', 'Xác nhận mật khẩu mới')}</label>
                            <div className="relative">
                                <input
                                    type={showConfirmNew ? 'text' : 'password'}
                                    value={confirmNewPassword}
                                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 focus:border-emerald-500 dark:focus:border-emerald-500 text-sm outline-none text-gray-900 dark:text-gray-100"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmNew(!showConfirmNew)}
                                    className="absolute inset-y-0 right-2 px-2 flex items-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                                    tabIndex={-1}
                                >
                                    {showConfirmNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleChangePassword}
                            className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-xl bg-rose-500 dark:bg-rose-600 text-white hover:bg-rose-600 dark:hover:bg-rose-700 shadow-sm transition-colors"
                        >
                            <Save className="w-4 h-4 mr-1" /> {t('account.changePassword', 'Đổi mật khẩu')}
                        </button>
                    </div>
                </div>
            </div>

            {/* ==================== REFERRAL SECTION ==================== */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-150/50 dark:border-gray-700">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-100 dark:shadow-none">
                        <Gift className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
                            {t('account.referralProgram', 'Giới thiệu bạn bè & Nhận quà lũy tiến')}
                            <span className="bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                hot
                            </span>
                        </h3>
                        <p className="text-gray-500 dark:text-slate-400 text-xs mt-0.5">
                            {t('account.referralSub', 'Chia sẻ link giới thiệu của bạn cho bạn bè...')}
                        </p>
                    </div>
                </div>

                {!isPremiumUser && (
                    <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-100 dark:shadow-none flex-shrink-0">
                                <Crown className="w-6 h-6 text-white fill-white/10" />
                            </div>
                            <div>
                                <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">{t('account.notPremiumYet', 'Tài khoản của bạn chưa nâng cấp Premium')}</h4>
                                <p className="text-gray-500 dark:text-slate-450 text-xs mt-0.5 leading-relaxed">
                                    {t('account.notPremiumSub', 'Nâng cấp gói Premium ngay hôm nay...')}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.UPGRADE)}
                            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-bold rounded-xl hover:shadow-md hover:scale-[1.02] transition-all flex items-center gap-1.5 shadow-sm shadow-amber-100 dark:shadow-none whitespace-nowrap cursor-pointer"
                        >
                            <Crown className="w-3.5 h-3.5" /> {t('account.upgradeNow', 'Nâng cấp Premium')}
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Panel 1: Share Link */}
                    <div className="bg-gradient-to-r from-emerald-50 to-sky-50 dark:from-slate-900/40 dark:to-slate-800/40 p-5 rounded-2xl border border-emerald-100/40 dark:border-slate-800 flex flex-col justify-between space-y-4 font-sans">
                        <div>
                            <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-2">{t('account.yourReferralLink', 'Link giới thiệu của bạn')}</h4>
                            <p className="text-gray-500 dark:text-slate-450 text-[11px] leading-relaxed">
                                {t('account.copyReferralLinkDesc', 'Sao chép link này gửi cho bạn bè...')}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <div className="w-full flex items-center justify-between bg-white dark:bg-slate-850 px-3 py-2 rounded-xl border border-emerald-100/40 dark:border-slate-700 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 shadow-sm relative overflow-hidden break-all select-all">
                                <span>{profile?.referralCode ? `${window.location.origin}/?ref=${profile.referralCode}` : t('account.initializing', 'ĐANG KHỞI TẠO...')}</span>
                                <button
                                    type="button"
                                    onClick={handleCopyCode}
                                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-gray-500 hover:text-emerald-600 transition-colors flex-shrink-0 ml-1"
                                    title={t('settings.referral.copyCode', 'Copy link')}
                                >
                                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                                </button>
                            </div>
                            {copied && <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 text-center">{t('account.linkCopied', '✓ Đã copy link vào Clipboard!')}</p>}
                        </div>
                    </div>

                    {/* Panel 2: Enter code */}
                    <div className="p-5 rounded-2xl border border-gray-150/50 dark:border-gray-700 bg-gray-50/20 dark:bg-slate-900/10 flex flex-col justify-between space-y-4">
                        <div>
                            <h4 className="text-xs font-bold text-gray-700 dark:text-slate-350 uppercase tracking-wider mb-2">{t('account.enterFriendCode', 'Nhập mã giới thiệu của bạn bè')}</h4>
                            <p className="text-gray-500 dark:text-slate-450 text-[11px] leading-relaxed">
                                {t('account.enterFriendCodeDesc', 'Nếu link giới thiệu không tự động nhận diện...')}
                            </p>
                        </div>

                        {profile?.referredBy ? (
                            <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/40 px-4 py-3 rounded-xl flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                                    <Check className="w-4 h-4" />
                                </div>
                                <div className="text-xs">
                                    <p className="font-semibold text-emerald-800 dark:text-emerald-450">{t('account.codeEntered', 'Đã nhập mã giới thiệu')}</p>
                                    <p className="text-gray-500 dark:text-slate-400 text-[10px]">{t('account.referredBy', 'Bởi: {name}').replace('{name}', profile.referredBy.name)}</p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder={t('account.codePlaceholder', 'Nhập mã ví dụ: QKXXXXXX')}
                                        value={enteredCode}
                                        onChange={(e) => setEnteredCode(e.target.value.toUpperCase())}
                                        className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-650 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-900/40 text-gray-900 dark:text-white font-mono uppercase"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleApplyReferral}
                                        disabled={submitLoading || !enteredCode.trim()}
                                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all flex items-center justify-center"
                                    >
                                        {submitLoading ? '...' : t('account.submit', 'Gửi')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Panel 3: Stats Summary */}
                    <div className="p-5 rounded-2xl border border-gray-150/50 dark:border-gray-700 bg-gray-50/20 dark:bg-slate-900/10 flex flex-col justify-between">
                        <div>
                            <h4 className="text-xs font-bold text-gray-700 dark:text-slate-350 uppercase tracking-wider mb-2.5">{t('account.referralStats', 'Thống kê giới thiệu của bạn')}</h4>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-gray-100 dark:border-slate-700 text-center">
                                    <span className="text-[10px] text-gray-400 uppercase font-bold block mb-0.5">{t('account.invitedCount', 'Số lượt mời')}</span>
                                    <span className="text-xl font-extrabold text-gray-800 dark:text-white">{loadingStats ? '...' : refStats.totalInvited}</span>
                                </div>
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-gray-100 dark:border-slate-700 text-center">
                                    <span className="text-[10px] text-amber-500 uppercase font-bold block mb-0.5">{t('account.premiumUpgraded', 'Lên Premium')}</span>
                                    <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5">
                                        <Crown className="w-4 h-4 fill-amber-500/20 text-amber-500" />
                                        {loadingStats ? '...' : refStats.premiumInvited}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-750 text-[10px] text-gray-500 dark:text-slate-400 flex items-center justify-between">
                            <span>{t('account.freeFriendsCount', 'Free members invited: {count}').replace('{count}', loadingStats ? '...' : (refStats.totalInvited - refStats.premiumInvited))}</span>
                        </div>
                    </div>
                </div>

                {/* Progressive Reward Map */}
                <div className="border border-emerald-50/80 dark:border-slate-750 bg-emerald-50/10 dark:bg-slate-900/10 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-sky-600" />
                        <h4 className="text-xs font-bold text-gray-800 dark:text-slate-200">
                            {t('account.rewardsMap', 'Bản đồ phần thưởng Premium lũy tiến')}
                        </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 relative z-10">
                        {[
                            { step: 1, label: t('account.step1', 'Bạn thứ 1'), bonus: t('account.step1Bonus', '+15 ngày') },
                            { step: 2, label: t('account.step2', 'Bạn thứ 2'), bonus: t('account.step2Bonus', '+30 ngày') },
                            { step: 3, label: t('account.step3', 'Bạn thứ 3'), bonus: t('account.step3Bonus', '+45 ngày') },
                            { step: 4, label: t('account.step4', 'Bạn thứ 4+'), bonus: t('account.step4Bonus', '+60 ngày/bạn') }
                        ].map((milestone) => {
                            const isAchieved = refStats.premiumInvited >= milestone.step || (milestone.step === 4 && refStats.premiumInvited >= 4);
                            const isActiveNext = refStats.premiumInvited === milestone.step - 1;
                            
                            return (
                                <div
                                    key={milestone.step}
                                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-between text-center relative overflow-hidden transition-all ${
                                        isAchieved
                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-400'
                                            : isActiveNext
                                            ? 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-400 shadow-sm shadow-sky-100 dark:shadow-none animate-pulse'
                                            : 'bg-white dark:bg-slate-800 border-gray-150/40 dark:border-slate-700 text-gray-400'
                                    }`}
                                >
                                    <div className="absolute top-1.5 right-2 text-[8px] font-black uppercase tracking-wider">
                                        {isAchieved ? (
                                            <span className="text-emerald-600 dark:text-emerald-450 flex items-center gap-0.5">{t('account.claimed', '✓ ĐÃ CỘNG')}</span>
                                        ) : isActiveNext ? (
                                            <span className="text-sky-600 dark:text-sky-400 flex items-center gap-0.5 animate-bounce">{t('account.nextUp', 'TỚI LƯỢT')}</span>
                                        ) : (
                                            <span>{t('account.locked', 'CHƯA ĐẠT')}</span>
                                        )}
                                    </div>
                                    <span className="text-[10px] font-extrabold block mb-1 uppercase tracking-wider">{milestone.label}</span>
                                    <span className={`text-sm font-black mt-1 ${isAchieved ? 'text-emerald-700 dark:text-emerald-300' : isActiveNext ? 'text-sky-700 dark:text-sky-300' : 'text-gray-700 dark:text-slate-350'}`}>
                                        {milestone.bonus}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Referred Friends History */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-gray-700 dark:text-slate-350 uppercase tracking-wider">{t('account.referralHistory', 'Lịch sử giới thiệu bạn bè')}</h4>
                        <span className="text-[10px] text-gray-400">{t('account.latestUpdated', 'Đã cập nhật mới nhất')}</span>
                    </div>

                    {loadingStats ? (
                        <div className="text-center py-6 text-xs text-gray-400">{t('account.loadingHistory', 'Đang tải lịch sử giới thiệu...')}</div>
                    ) : refStats.friends.length === 0 ? (
                        <div className="text-center py-8 border border-dashed border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-400">
                            {t('account.emptyHistory', 'Chưa có bạn bè nào nhập mã giới thiệu của bạn...')}
                        </div>
                    ) : (
                        <div className="overflow-hidden border border-gray-150/40 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-100 dark:divide-slate-750 text-xs">
                                    <thead className="bg-gray-50 dark:bg-slate-900/50 text-[10px] font-bold uppercase text-gray-400">
                                        <tr>
                                            <th scope="col" className="px-4 py-2.5 text-left">{t('account.thFriend', 'Tên bạn bè')}</th>
                                            <th scope="col" className="px-4 py-2.5 text-center">{t('account.thStatus', 'Trạng thái')}</th>
                                            <th scope="col" className="px-4 py-2.5 className text-center">{t('account.thMilestone', 'Mốc quà tặng')}</th>
                                            <th scope="col" className="px-4 py-2.5 text-right">{t('account.thTime', 'Thời gian')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-slate-750 text-gray-700 dark:text-slate-300 font-medium">
                                        {refStats.friends.map((friend, idx) => (
                                            <tr key={friend.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-750/30 transition-colors">
                                                <td className="px-4 py-3 text-left font-bold text-gray-900 dark:text-white">
                                                    {friend.name}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {friend.status === 'premium' ? (
                                                        <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 font-black px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider">
                                                            <Crown className="w-2.5 h-2.5 fill-amber-500/20 text-amber-500" />
                                                            PREMIUM
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex bg-gray-100 dark:bg-gray-700/50 text-gray-500 dark:text-slate-400 px-2 py-0.5 rounded-full text-[9px] uppercase font-bold tracking-wider">
                                                            FREE
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {friend.status === 'premium' ? (
                                                        <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center gap-1">
                                                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                            {t('account.rewardClaimed', 'Đã nhận quà Premium')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400 dark:text-slate-500 font-normal">
                                                            {t('account.pendingUpgrade', 'Đang đợi nâng cấp Premium')}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right text-gray-400 text-[10px]">
                                                    {new Date(friend.createdAt).toLocaleDateString('vi-VN')} {new Date(friend.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AccountScreen;
