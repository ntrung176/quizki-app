import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Zap, Star, Crown, Gift, Check, CreditCard, CheckCircle, Loader2, QrCode, Copy, Ticket, X, ArrowLeft, ChevronRight, Settings, BookOpen, Languages, Trophy, AlertTriangle, Trash2, Plus, Lightbulb, Sparkles } from 'lucide-react'
import { submitCreditRequest, createPendingAutoPayment, DEFAULT_AI_PACKAGES, DEFAULT_SPECIALIZED_PACKAGES, validateVoucher, calculateDiscountedPrice, redeemVoucher, updateAdminConfig } from '../../utils/adminSettings';
import { generateOrderCode, generateVietQR, checkPaymentStatus, getSepayToken } from '../../utils/sepayPayment';
import { sendAIPurchaseSuccessEmail, sendAIPendingConfirmationEmail } from '../../utils/email';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db, appId } from '../../config/firebase';
import AiCreditPacksSection from './AiCreditPacksSection';
import { getPremiumBonusCredits } from '../../utils/aiCreditManager';
import { useAiCredits } from '../../hooks/useAiCredits';

const ICONS = {
    premium_1m: Crown,
    premium_1y: Crown,
    premium_3y: Crown,
    premium: Crown,
    credit_starter: Zap,
    credit_popular: Sparkles,
    credit_pro: Crown,
    credit_max: Gift,
    starter: Zap,
    popular: Star,
    best_value: Crown,
    ultimate: Gift,
    vocab_zen: BookOpen,
    grammar_zen: Lightbulb,
    kanji_zen: Languages,
    jlpt_prep: Trophy
};

const COLORS = {
    premium_1m: 'from-amber-500 to-orange-500',
    premium_1y: 'from-amber-500 to-orange-500',
    premium_3y: 'from-amber-500 to-orange-600',
    premium: 'from-amber-500 to-orange-600',
    credit_starter: 'from-sky-500 to-cyan-500',
    credit_popular: 'from-emerald-500 to-teal-500',
    credit_pro: 'from-amber-500 to-orange-500',
    credit_max: 'from-teal-500 to-emerald-600',
    starter: 'from-blue-500 to-cyan-500',
    popular: 'from-emerald-500 to-sky-500',
    best_value: 'from-amber-500 to-orange-600',
    ultimate: 'from-rose-500 to-pink-600',
    vocab_zen: 'from-sky-500 to-emerald-600',
    grammar_zen: 'from-teal-400 to-emerald-600',
    kanji_zen: 'from-amber-500 to-orange-500',
    jlpt_prep: 'from-rose-500 to-pink-500'
};

const BG_LIGHT = {
    premium_1m: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    premium_1y: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    premium_3y: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    premium: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    credit_starter: 'from-sky-50 to-cyan-50 dark:from-sky-950/20 dark:to-cyan-950/20',
    credit_popular: 'from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20',
    credit_pro: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    credit_max: 'from-teal-50 to-emerald-50 dark:from-teal-950/20 dark:to-emerald-950/20',
    starter: 'from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20',
    popular: 'from-emerald-50 to-sky-50 dark:from-emerald-950/20 dark:to-sky-950/20',
    best_value: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    ultimate: 'from-rose-50 to-pink-50 dark:from-rose-950/20 dark:to-pink-950/20',
    vocab_zen: 'from-sky-50 to-emerald-50 dark:from-sky-950/20 dark:to-emerald-950/20',
    grammar_zen: 'from-teal-50 to-emerald-50 dark:from-teal-950/20 dark:to-emerald-950/20',
    kanji_zen: 'from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20',
    jlpt_prep: 'from-rose-50 to-pink-50 dark:from-rose-950/20 dark:to-pink-950/20'
};

const formatVND = (amount) => new Intl.NumberFormat('vi-VN').format(amount) + 'đ';

/**
 * UpgradeScreen - Trang nâng cấp tài khoản
 * Hỗ trợ mua gói thẻ AI và các gói tính năng chuyên sâu Zen
 * Tích hợp chế độ Admin chỉnh sửa trực tiếp cấu hình
 */
const UpgradeScreen = ({ creditsRemaining = 0, adminConfig, userId, userName, userEmail, profile, isAdmin }) => {
    const { t, language } = useLanguage();
    const { remaining: liveCredits, isUnlimited: storeUnlimited, initialized: creditsInitialized } = useAiCredits();
    const effectiveUnlimited = isAdmin && !profile?.trialPricingTier && storeUnlimited;
    const effectiveCreditsRemaining = creditsInitialized ? liveCredits : Number(creditsRemaining || 0);
    // Step: 'packages' | 'info' | 'payment'
    const [step, setStep] = useState('packages');
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [orderCode, setOrderCode] = useState('');
    const [checking, setChecking] = useState(false);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [copied, setCopied] = useState('');
    const pollingRef = useRef(null);
    const countdownRef = useRef(null);

    const clearPolling = () => {
        if (pollingRef.current) {
            if (typeof pollingRef.current === 'function') {
                pollingRef.current();
            } else {
                clearInterval(pollingRef.current);
            }
            pollingRef.current = null;
        }
    };

    // Voucher
    const [voucherCode, setVoucherCode] = useState('');
    const [voucherLoading, setVoucherLoading] = useState(false);
    const [appliedVoucher, setAppliedVoucher] = useState(null);
    const [voucherError, setVoucherError] = useState('');

    // Admin Edit Mode
    const [adminEditMode, setAdminEditMode] = useState(false);
    const [saveLoading, setSaveLoading] = useState(false);
    const [editedConfig, setEditedConfig] = useState(null);
    const [adminTab, setAdminTab] = useState('specialized'); // 'specialized' | 'general' | 'simulation'

    const packagesReady = adminConfig !== null && adminConfig._fromCache === false;
    const packages = (adminConfig?.aiCreditPackages && adminConfig.aiCreditPackages.length > 0)
        ? adminConfig.aiCreditPackages
        : DEFAULT_AI_PACKAGES;
    const normalizeSpecializedPackages = (list) => {
        return (list || DEFAULT_SPECIALIZED_PACKAGES)
            .filter(pkg => pkg.id !== 'premium')
            .map(pkg => {
                const defaultMatch = DEFAULT_SPECIALIZED_PACKAGES.find(d => d.id === pkg.id);
                if (!defaultMatch) return pkg;
                const hasOutdatedUnlimitedCopy = Array.isArray(pkg.unlockedFeatures) &&
                    pkg.unlockedFeatures.some(f => /không giới hạn đàm thoại|Hạn mức AI Kitsu VIP|Giọng đọc bản xứ không giới hạn|400 Credit AI|1\.000 Credit AI/i.test(f));
                const isLegacy = !pkg.unlockedFeatures || pkg.unlockedFeatures.length <= 5 || hasOutdatedUnlimitedCopy;
                return {
                    ...pkg,
                    includedCredits: defaultMatch.includedCredits,
                    description: isLegacy ? defaultMatch.description : (pkg.description || defaultMatch.description),
                    unlockedFeatures: isLegacy ? defaultMatch.unlockedFeatures : pkg.unlockedFeatures
                };
            });
    };

    const specializedPackages = useMemo(() => {
        return normalizeSpecializedPackages(adminConfig?.specializedPackages);
    }, [adminConfig?.specializedPackages]);

    // User's unlocked specialized packages
    const unlockedPackages = profile?.unlockedSpecializedPackages || [];

    const bankId = adminConfig?.bankId || 'MB';
    const bankAccountNo = adminConfig?.bankAccountNo || '';
    const bankAccountName = adminConfig?.bankAccountName || '';

    // Support channels
    const supportChannels = {
        zalo: adminConfig?.supportZalo || '',
        messenger: adminConfig?.supportMessenger || '',
        email: adminConfig?.supportEmail || '',
    };

    // Initialize/sync Admin editing state
    useEffect(() => {
        if (adminConfig) {
            const rawSpecialized = normalizeSpecializedPackages(adminConfig.specializedPackages);

            setEditedConfig({
                aiCreditPackages: (adminConfig.aiCreditPackages && adminConfig.aiCreditPackages.length > 0) ? adminConfig.aiCreditPackages : DEFAULT_AI_PACKAGES,
                specializedPackages: rawSpecialized,
                bankId: adminConfig.bankId || 'MB',
                bankAccountNo: adminConfig.bankAccountNo || '',
                bankAccountName: adminConfig.bankAccountName || '',
                supportZalo: adminConfig.supportZalo || '',
                supportMessenger: adminConfig.supportMessenger || '',
                supportEmail: adminConfig.supportEmail || '',
                flashSaleEnd: adminConfig.flashSaleEnd || (Date.now() + 8 * 3600 * 1000), // Default 8 hours
                flashSaleText: adminConfig.flashSaleText || 'FLASH SALE – GIẢM ĐẾN 65%'
            });
        }
    }, [adminConfig]);

    // Timer countdown for Flash Sale (8-hour continuous repeating cycle)
    const [countdownText, setCountdownText] = useState('08:00:00');
    useEffect(() => {
        const updateCountdown = () => {
            const EIGHT_HOURS_MS = 8 * 3600 * 1000;
            const target = adminConfig?.flashSaleEnd;
            let diff = target ? target - Date.now() : 0;

            // If no custom target or target expired, calculate remaining time in continuous 8-hour cycle
            if (!target || diff <= 0) {
                diff = EIGHT_HOURS_MS - (Date.now() % EIGHT_HOURS_MS);
            }

            const h = Math.floor(diff / (3600 * 1000)).toString().padStart(2, '0');
            const m = Math.floor((diff % (3600 * 1000)) / (60 * 1000)).toString().padStart(2, '0');
            const s = Math.floor((diff % (60 * 1000)) / 1000).toString().padStart(2, '0');
            setCountdownText(`${h}:${m}:${s}`);
        };

        updateCountdown();
        const interval = setInterval(updateCountdown, 1000);
        return () => clearInterval(interval);
    }, [adminConfig?.flashSaleEnd]);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            clearPolling();
            if (countdownRef.current) clearInterval(countdownRef.current);
        };
    }, []);

    // Countdown state for step 3 payment checkout
    const [paymentCountdown, setPaymentCountdown] = useState(0);

    // Add & Delete Packages functions for Admin
    const addCreditPackage = () => {
        if (!editedConfig) return;
        const newId = 'custom_' + Date.now();
        const newPkg = {
            id: newId,
            name: 'Gói Mới',
            cards: 100,
            originalPrice: 19000,
            salePrice: 19000
        };
        setEditedConfig({
            ...editedConfig,
            aiCreditPackages: [...editedConfig.aiCreditPackages, newPkg]
        });
    };

    const deleteCreditPackage = (idx) => {
        if (!editedConfig) return;
        const updated = editedConfig.aiCreditPackages.filter((_, i) => i !== idx);
        setEditedConfig({
            ...editedConfig,
            aiCreditPackages: updated
        });
    };

    const addSpecializedPackage = () => {
        if (!editedConfig) return;
        const newId = 'specialized_' + Date.now();
        const newPkg = {
            id: newId,
            name: 'Gói Chuyên Sâu Mới',
            description: 'Mô tả ngắn của gói tính năng mới',
            originalPrice: 99000,
            salePrice: 49000,
            unlockedFeatures: [
                'Tính năng mới 1',
                'Tính năng mới 2'
            ]
        };
        setEditedConfig({
            ...editedConfig,
            specializedPackages: [...editedConfig.specializedPackages, newPkg]
        });
    };

    const deleteSpecializedPackage = (idx) => {
        if (!editedConfig) return;
        const updated = editedConfig.specializedPackages.filter((_, i) => i !== idx);
        setEditedConfig({
            ...editedConfig,
            specializedPackages: updated
        });
    };

    // Save Admin Configuration
    const handleSaveAdminConfig = async () => {
        if (!editedConfig) return;
        setSaveLoading(true);
        try {
            const ok = await updateAdminConfig(editedConfig, userId);
            if (ok) {
                alert('Đã lưu cấu hình nâng cấp thành công!');
                setAdminEditMode(false);
            } else {
                alert('Có lỗi xảy ra khi cập nhật cấu hình.');
            }
        } catch (e) {
            console.error(e);
            alert('Lỗi: ' + e.message);
        }
        setSaveLoading(false);
    };

    // Admin function to simulate/toggle unlocked status of specialized package for current user profile
    const handleToggleSimulateUnlock = async (packageId) => {
        if (!profile) return;
        let newList = [...unlockedPackages];
        if (newList.includes(packageId)) {
            newList = newList.filter(id => id !== packageId);
        } else {
            newList.push(packageId);
        }
        try {
            const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
            await updateDoc(profileRef, { unlockedSpecializedPackages: newList });
        } catch (e) {
            console.error('Lỗi mô phỏng mở khóa:', e);
            alert('Lỗi cập nhật profile: ' + e.message);
        }
    };

    const handleUpdateTrialTier = async (tier) => {
        if (!profile) return;
        try {
            const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
            await updateDoc(profileRef, {
                trialPricingTier: tier || null
            });
            alert(`Đã đổi gói giả lập thành công sang: ${tier || 'Thực tế'}`);
        } catch (e) {
            console.error('Lỗi cập nhật trial tier:', e);
            alert('Lỗi cập nhật: ' + e.message);
        }
    };

    // Voucher handling
    const handleApplyVoucher = async () => {
        if (!voucherCode.trim()) return;
        setVoucherLoading(true);
        setVoucherError('');
        const result = await validateVoucher(voucherCode, userId);
        if (result.valid) {
            setAppliedVoucher(result.voucher);
        } else {
            setAppliedVoucher(null);
            setVoucherError(result.error);
        }
        setVoucherLoading(false);
    };

    const handleRemoveVoucher = () => {
        setAppliedVoucher(null);
        setVoucherCode('');
        setVoucherError('');
    };

    const getFinalPrice = (pkg) => {
        if (!appliedVoucher) return pkg.salePrice;
        return calculateDiscountedPrice(pkg.salePrice, appliedVoucher);
    };

    const handleSelectPackage = (pkg) => {
        setSelectedPackage(pkg);
        setStep('info');
    };

    // Proceed to payment
    const handleProceedToPayment = async () => {
        if (!selectedPackage) return;
        clearPolling();
        if (countdownRef.current) clearInterval(countdownRef.current);
        setPaymentSuccess(false);
        setSubmitted(false);
        setChecking(false);

        const code = generateOrderCode(userId);
        setOrderCode(code);
        setStep('payment');

        const finalPrice = getFinalPrice(selectedPackage);

        setChecking(true);
        // Register the pending auto payment request as the foundation for the Webhook to verify
        const ok = await createPendingAutoPayment(code, userId, userName, userEmail, { ...selectedPackage, salePrice: finalPrice });
        if (ok) {
            startWebhookListening(code, selectedPackage, finalPrice);
        } else {
            setChecking(false);
            alert("Có lỗi xảy ra khi tạo đơn hàng thanh toán tự động. Vui lòng thử lại!");
        }
    };

    const startWebhookListening = (code, pkg, finalPrice) => {
        setChecking(true);
        setPaymentCountdown(600); // 10 minutes

        const docRef = doc(db, `artifacts/${appId}/creditRequests`, code);
        
        // Listen to the specific creditRequest document whose ID matches the orderCode
        const unsubscribe = onSnapshot(docRef, async (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.data();
                if (data.status === 'approved') {
                    clearPolling();
                    if (countdownRef.current) clearInterval(countdownRef.current);
                    setChecking(false);
                    setPaymentSuccess(true);

                    if (appliedVoucher) {
                        try { await redeemVoucher(appliedVoucher.code, userId); } catch (e) { console.warn(e); }
                    }
                    
                    try {
                        const packageDisplayName = pkg.cards !== undefined 
                            ? `Gói ${pkg.name} (${pkg.cards.toLocaleString()} thẻ AI)`
                            : `Gói tính năng ${pkg.name}`;
                        await sendAIPurchaseSuccessEmail(userEmail, userName, packageDisplayName, finalPrice, pkg.cards || 0);
                    } catch (e) {
                        console.warn('Failed to send success email:', e);
                    }
                }
            }
        }, (error) => {
            console.error("Error listening to payment status:", error);
        });

        pollingRef.current = unsubscribe;

        countdownRef.current = setInterval(() => {
            setPaymentCountdown(prev => {
                if (prev <= 1) { 
                    clearPolling();
                    clearInterval(countdownRef.current); 
                    setChecking(false); 
                    return 0; 
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleManualConfirm = async () => {
        if (!selectedPackage) return;
        const manualFinalPrice = getFinalPrice(selectedPackage);
        const ok = await submitCreditRequest(userId, userName, userEmail, { ...selectedPackage, cards: selectedPackage.cards ?? null, salePrice: manualFinalPrice });
        if (ok) {
            if (appliedVoucher) { try { await redeemVoucher(appliedVoucher.code, userId); } catch (e) { console.warn(e); } }
            if (userEmail) {
                try {
                    const packageDisplayName = selectedPackage.cards !== undefined 
                        ? `Gói ${selectedPackage.name} (${selectedPackage.cards.toLocaleString()} thẻ AI)`
                        : `Gói tính năng ${selectedPackage.name}`;
                    await sendAIPendingConfirmationEmail(userEmail, userName, packageDisplayName, manualFinalPrice);
                    console.log('✅ Email chờ duyệt đã gửi tới:', userEmail);
                } catch (e) {
                    console.warn('⚠️ Gửi email báo cáo giao dịch thất bại:', e);
                }
            }
            setSubmitted(true);
        }
    };

    const copyToClipboard = (text, label) => {
        navigator.clipboard.writeText(text);
        setCopied(label);
        setTimeout(() => setCopied(''), 2000);
    };

    const finalPrice = selectedPackage ? getFinalPrice(selectedPackage) : 0;
    const discountAmount = selectedPackage && appliedVoucher ? selectedPackage.salePrice - finalPrice : 0;
    const qrUrl = selectedPackage ? generateVietQR(bankId, bankAccountNo, bankAccountName, finalPrice, orderCode) : '';

    // ==================== ADMIN EDITING PANEL ====================
    const renderAdminEditor = () => {
        if (!adminEditMode || !editedConfig) return null;
        return (
            <div className="bg-white dark:bg-slate-800 border-2 border-emerald-400 rounded-3xl p-6 mb-8 shadow-2xl">
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-700 pb-4 mb-4">
                    <div className="flex items-center gap-2">
                        <Settings className="w-5 h-5 text-emerald-600 animate-spin" />
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Bảng Quản Trị Cấu Hình Trực Tiếp</h2>
                    </div>
                    <button 
                        onClick={() => setAdminEditMode(false)}
                        className="p-1 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap border-b border-gray-100 dark:border-slate-700 mb-6 gap-2">
                    {[
                        { id: 'specialized', label: 'Quản lý Gói Premium' },
                        { id: 'credits', label: 'Quản lý Gói Credit AI' },
                        { id: 'general', label: 'Cấu hình Chung & SePay' },
                        { id: 'simulation', label: 'Thử Nghiệm Mở Khóa' },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setAdminTab(tab.id)}
                            className={`px-4 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-all ${
                                adminTab === tab.id 
                                    ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 dark:text-emerald-400' 
                                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Tab: Quản lý Gói Credit AI */}
                {adminTab === 'credits' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(editedConfig.aiCreditPackages || []).map((pkg, idx) => (
                                <div key={pkg.id || idx} className="relative border border-gray-200 dark:border-slate-700 rounded-2xl p-4 bg-gray-50/50 dark:bg-slate-900/30 space-y-2.5">
                                    <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
                                        <p className="text-xs font-bold text-emerald-600 uppercase">Gói Credit: {pkg.name}</p>
                                        <button
                                            type="button"
                                            onClick={() => deleteCreditPackage(idx)}
                                            className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                                            title="Xóa gói Credit"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Tên gói</label>
                                            <input
                                                type="text"
                                                value={pkg.name}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.aiCreditPackages];
                                                    updated[idx] = { ...updated[idx], name: e.target.value };
                                                    setEditedConfig({ ...editedConfig, aiCreditPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Số lượng Credit AI</label>
                                            <input
                                                type="number"
                                                value={pkg.cards || 0}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.aiCreditPackages];
                                                    updated[idx] = { ...updated[idx], cards: Number(e.target.value) };
                                                    setEditedConfig({ ...editedConfig, aiCreditPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Giá gốc (VND)</label>
                                            <input
                                                type="number"
                                                value={pkg.originalPrice || 0}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.aiCreditPackages];
                                                    updated[idx] = { ...updated[idx], originalPrice: Number(e.target.value) };
                                                    setEditedConfig({ ...editedConfig, aiCreditPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Giá bán (VND)</label>
                                            <input
                                                type="number"
                                                value={pkg.salePrice || 0}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.aiCreditPackages];
                                                    updated[idx] = { ...updated[idx], salePrice: Number(e.target.value) };
                                                    setEditedConfig({ ...editedConfig, aiCreditPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500">Mô tả</label>
                                        <input
                                            type="text"
                                            value={pkg.description || ''}
                                            onChange={(e) => {
                                                const updated = [...editedConfig.aiCreditPackages];
                                                updated[idx] = { ...updated[idx], description: e.target.value };
                                                setEditedConfig({ ...editedConfig, aiCreditPackages: updated });
                                            }}
                                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                type="button"
                                onClick={addCreditPackage}
                                className="flex-1 flex items-center justify-center p-3.5 border-2 border-dashed border-gray-300 dark:border-slate-700 hover:border-sky-500 rounded-2xl text-xs font-bold text-gray-500 hover:text-sky-600 gap-2 cursor-pointer"
                            >
                                <Plus className="w-4 h-4" /> Thêm gói Credit AI mới
                            </button>
                            <button
                                type="button"
                                onClick={() => setEditedConfig({ ...editedConfig, aiCreditPackages: DEFAULT_AI_PACKAGES })}
                                className="flex-1 flex items-center justify-center p-3.5 border-2 border-dashed border-emerald-300 dark:border-emerald-700 hover:border-emerald-500 rounded-2xl text-xs font-bold text-emerald-600 gap-2 cursor-pointer"
                            >
                                <Zap className="w-4 h-4" /> Khôi phục 4 gói Credit AI mặc định
                            </button>
                        </div>
                    </div>
                )}

                {/* Tab: Quản lý Gói Premium */}
                {adminTab === 'specialized' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-4">
                            {editedConfig.specializedPackages.map((pkg, idx) => (
                                <div key={pkg.id || idx} className="relative border border-gray-200 dark:border-slate-700 rounded-2xl p-4 bg-gray-50/50 dark:bg-slate-900/30">
                                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-150/40 dark:border-slate-800">
                                        <p className="text-xs font-bold text-sky-600 uppercase">Gói: {pkg.name}</p>
                                        <button
                                            type="button"
                                            onClick={() => deleteSpecializedPackage(idx)}
                                            className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 hover:text-red-700 transition-colors"
                                            title="Xóa gói"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-2">
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Mã gói (ID)</label>
                                            <input
                                                type="text"
                                                value={pkg.id}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.specializedPackages];
                                                    updated[idx].id = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                                                    setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Tên gói</label>
                                            <input
                                                type="text"
                                                value={pkg.name}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.specializedPackages];
                                                    updated[idx].name = e.target.value;
                                                    setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Mô tả ngắn</label>
                                            <input
                                                type="text"
                                                value={pkg.description}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.specializedPackages];
                                                    updated[idx].description = e.target.value;
                                                    setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Giá gốc (VND)</label>
                                            <input
                                                type="number"
                                                value={pkg.originalPrice}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.specializedPackages];
                                                    updated[idx].originalPrice = Number(e.target.value);
                                                    setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500">Giá Sale (VND)</label>
                                            <input
                                                type="number"
                                                value={pkg.salePrice}
                                                onChange={(e) => {
                                                    const updated = [...editedConfig.specializedPackages];
                                                    updated[idx].salePrice = Number(e.target.value);
                                                    setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                                }}
                                                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500">Danh sách tính năng mở khóa (mỗi dòng 1 tính năng)</label>
                                        <textarea
                                            value={pkg.unlockedFeatures?.join('\n') || ''}
                                            onChange={(e) => {
                                                const updated = [...editedConfig.specializedPackages];
                                                updated[idx].unlockedFeatures = e.target.value.split('\n').filter(Boolean);
                                                setEditedConfig({ ...editedConfig, specializedPackages: updated });
                                            }}
                                            rows={8}
                                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg dark:text-white font-mono"
                                        />
                                    </div>
                                </div>
                            ))}

                            {/* Add button block */}
                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={addSpecializedPackage}
                                    className="flex-1 flex items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-400 rounded-2xl bg-gray-50/20 dark:bg-slate-900/10 hover:bg-sky-50/10 dark:hover:bg-sky-950/30 transition-all group gap-2"
                                >
                                    <Plus className="w-5 h-5 text-gray-400 group-hover:text-sky-500 transition-colors" />
                                    <span className="text-xs font-bold text-gray-500 group-hover:text-sky-600 dark:group-hover:text-sky-400">Thêm gói tính năng chuyên sâu mới</span>
                                </button>
                                
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (await window.showConfirm("Bạn có chắc chắn muốn nhập 2 gói Premium mặc định (1 năm & 3 năm)? Thao tác này sẽ ghi đè danh sách đang hiển thị.", { type: 'warning' })) {
                                            setEditedConfig({
                                                ...editedConfig,
                                                specializedPackages: DEFAULT_SPECIALIZED_PACKAGES.filter(p => p.id === 'premium_1y' || p.id === 'premium_3y')
                                            });
                                        }
                                    }}
                                    className="flex-1 flex items-center justify-center p-4 border-2 border-dashed border-emerald-300 dark:border-emerald-700 hover:border-emerald-500 rounded-2xl bg-emerald-50/10 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 transition-all group gap-2"
                                >
                                    <Crown className="w-5 h-5 text-emerald-400 group-hover:text-emerald-500 transition-colors" />
                                    <span className="text-xs font-bold text-emerald-500 group-hover:text-emerald-600">Nhập 2 gói Premium mặc định</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab: Chung & SePay */}
                {adminTab === 'general' && (
                    <div className="space-y-4">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Thông tin tài khoản nhận chuyển khoản</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Mã ngân hàng (VietQR)</label>
                                <input
                                    type="text"
                                    value={editedConfig.bankId}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, bankId: e.target.value })}
                                    placeholder="MB, VCB, TCB,..."
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Số tài khoản ngân hàng</label>
                                <input
                                    type="text"
                                    value={editedConfig.bankAccountNo}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, bankAccountNo: e.target.value })}
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Tên chủ tài khoản</label>
                                <input
                                    type="text"
                                    value={editedConfig.bankAccountName}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, bankAccountName: e.target.value.toUpperCase() })}
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                        </div>

                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-4 mb-2">Thông tin liên hệ & hỗ trợ</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Link liên hệ Zalo</label>
                                <input
                                    type="text"
                                    value={editedConfig.supportZalo}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, supportZalo: e.target.value })}
                                    placeholder="https://zalo.me/..."
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Link Facebook Messenger</label>
                                <input
                                    type="text"
                                    value={editedConfig.supportMessenger}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, supportMessenger: e.target.value })}
                                    placeholder="https://m.me/..."
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Email hỗ trợ</label>
                                <input
                                    type="email"
                                    value={editedConfig.supportEmail}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, supportEmail: e.target.value })}
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                        </div>

                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-4 mb-2">Banner Flash Sale</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Nội dung text flash sale</label>
                                <input
                                    type="text"
                                    value={editedConfig.flashSaleText}
                                    onChange={(e) => setEditedConfig({ ...editedConfig, flashSaleText: e.target.value })}
                                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-slate-400">Đặt lại thời lượng kết thúc (Phút kể từ bây giờ)</label>
                                <div className="flex gap-2">
                                    <input
                                        type="number"
                                        defaultValue={480}
                                        id="flashSaleDurationInput"
                                        className="w-24 px-3 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-xl text-sm text-gray-900 dark:text-white"
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const mins = Number(document.getElementById('flashSaleDurationInput')?.value) || 480;
                                            const targetTime = Date.now() + mins * 60 * 1000;
                                            setEditedConfig({ ...editedConfig, flashSaleEnd: targetTime });
                                            alert(`Đã đặt thời hạn flash sale mới: ${mins} phút nữa.`);
                                        }}
                                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold rounded-xl"
                                    >
                                        Cập nhật
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab: Thử Nghiệm Mở Khóa */}
                {adminTab === 'simulation' && (
                    <div className="space-y-6">
                        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl p-4 flex gap-3 text-xs text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-500" />
                            <div>
                                <p className="font-bold mb-1">CHẾ ĐỘ GIẢ LẬP GÓI CƯỚC (DÀNH CHO ADMIN):</p>
                                <p>Admin có thể tự chuyển đổi tài khoản của mình sang các gói cước khác nhau để kiểm tra giới hạn tạo sổ tay (tối đa 3), từ vựng (tối đa 20/sổ tay) và lượt AI tương ứng. Các tài khoản người dùng khác hoàn toàn không bị ảnh hưởng.</p>
                            </div>
                        </div>

                        {/* Phần 1: Giả lập gói cước chính */}
                        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/50 dark:bg-slate-900/30">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-1.5 font-bold">
                                <Crown className="w-4 h-4 text-emerald-500" />
                                1. Giả lập Gói cước chính
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-gray-600 dark:text-slate-400 block mb-2">Chọn gói cước muốn test</label>
                                    <select
                                        value={profile?.trialPricingTier || ''}
                                        onChange={(e) => handleUpdateTrialTier(e.target.value)}
                                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-xl dark:text-white font-semibold focus:ring-2 focus:ring-emerald-500"
                                    >
                                        <option value="" className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">Không giả lập (Dùng gói thực tế)</option>
                                        <option value="free" className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">Gói MIỄN PHÍ (Giới hạn 3 sổ tay, tối đa 20 từ/sổ tay)</option>
                                        <option value="premium_1m" className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">Gói Premium 1 Tháng (Mở khóa toàn bộ tính năng, không giới hạn AI)</option>
                                        <option value="premium_1y" className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">Gói Premium 1 Năm (Mở khóa toàn bộ tính năng, không giới hạn AI)</option>
                                        <option value="premium_3y" className="bg-white dark:bg-slate-800 text-gray-900 dark:text-white">Gói Premium 3 Năm (Mở khóa toàn bộ tính năng, không giới hạn AI)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Phần 2: Giả lập các gói chuyên sâu Zen */}
                        <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/50 dark:bg-slate-900/30">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-1.5 font-bold">
                                <Zap className="w-4 h-4 text-sky-500" />
                                2. Mở khóa Gói tính năng chuyên sâu Zen
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {specializedPackages.map(pkg => {
                                    const isUnlocked = unlockedPackages.includes(pkg.id);
                                    return (
                                        <div 
                                            key={pkg.id} 
                                            onClick={() => handleToggleSimulateUnlock(pkg.id)}
                                            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                                                isUnlocked 
                                                    ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/10' 
                                                    : 'border-gray-200 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/40'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold">
                                                    {isUnlocked ? '✓' : '🔒'}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-xs text-gray-900 dark:text-white">{pkg.name}</p>
                                                    <p className="text-[10px] text-gray-500">ID: {pkg.id}</p>
                                                </div>
                                            </div>
                                            <input 
                                                type="checkbox" 
                                                checked={isUnlocked} 
                                                onChange={() => {}} // handled by div click
                                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* Save Changes button */}
                <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 dark:border-slate-700 pt-4">
                    <button
                        onClick={() => setAdminEditMode(false)}
                        className="px-5 py-2.5 text-xs font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSaveAdminConfig}
                        disabled={saveLoading}
                        className="px-6 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-100"
                    >
                        {saveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        Lưu Cấu Hình
                    </button>
                </div>
            </div>
        );
    };

    // ==================== STEP 1: PACKAGES VIEW ====================
    if (step === 'packages') {
        return (
            <div className="max-w-6xl mx-auto px-4 py-8 select-none">
                {/* Header Section */}
                <div className="relative mb-6 text-center">
                    {/* Admin config edit trigger */}
                    {isAdmin && (
                        <div className="absolute top-0 right-0 z-10">
                            <button
                                onClick={() => setAdminEditMode(!adminEditMode)}
                                className={`px-4 py-2 text-xs font-bold rounded-full shadow-lg border transition-all flex items-center gap-1.5 ${
                                    adminEditMode 
                                        ? 'bg-red-500 border-red-500 text-white hover:bg-red-600' 
                                        : 'bg-white hover:bg-gray-50 border-emerald-200 text-emerald-600 dark:bg-slate-800 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-slate-700'
                                }`}
                            >
                                <Settings className={`w-4 h-4 ${adminEditMode ? 'animate-spin' : ''}`} />
                                {adminEditMode ? 'Đóng Bảng Sửa' : 'Cấu Hình Trực Tiếp'}
                            </button>
                        </div>
                    )}

                    <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 px-4 py-1.5 rounded-full text-xs font-black mb-3 tracking-wider uppercase border-2 border-b-3 border-emerald-200 dark:border-emerald-800 shadow-xs">
                        👑 {t('upgrade.title', 'Nâng cấp tài khoản')}
                    </div>

                    <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-2.5 leading-tight tracking-tight">
                        {t('upgrade.heroTitle', 'Mở khóa tài khoản Premium Quizki')}
                    </h1>

                    <p className="max-w-3xl mx-auto text-sm sm:text-base text-gray-500 dark:text-gray-400 leading-relaxed mb-5 font-medium">
                        {t('upgrade.heroSubtitle', 'Mở khóa toàn diện tất cả tính năng: Trọn bộ giáo trình N5 - N1, 2.136 Kanji nét viết, Spaced Repetition (SRS), luyện đề JLPT thực chiến & Tặng kèm Credit AI trải nghiệm (nạp thêm Credit AI riêng bất cứ lúc nào).')}
                    </p>

                    {/* Current AI Credit Balance Pill */}
                    <div className="inline-flex flex-wrap items-center justify-center gap-3 bg-white dark:bg-slate-900 border-2 border-b-4 border-sky-200 dark:border-sky-800 rounded-2xl px-4 py-2.5 shadow-sm mb-2">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                            <Zap className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                            <span>Số dư Credit AI hiện tại:</span>
                            <span className="text-sky-600 dark:text-sky-400 tabular-nums">
                                {effectiveUnlimited ? '∞ (Admin)' : `${effectiveCreditsRemaining.toLocaleString()} Credit`}
                            </span>
                        </div>
                        <a
                            href="#ai-credit-packs"
                            className="text-xs font-black text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                        >
                            Nạp thêm Credit AI <ChevronRight className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </div>

                {/* Admin Live Config Form */}
                {renderAdminEditor()}

                {/* Flash Sale Countdown Banner */}
                <div className="relative overflow-hidden bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 rounded-2xl py-3.5 px-6 text-white text-center mb-8 shadow-lg shadow-orange-500/15 border-2 border-b-4 border-orange-600 flex items-center justify-center gap-3">
                    <span className="animate-bounce text-lg">🔥</span>
                    <span className="font-black text-sm sm:text-base uppercase tracking-wider">
                        {adminConfig?.flashSaleText || t('upgrade.flashSale', 'FLASH SALE – GIẢM ĐẾN 65%')}
                    </span>
                    <div className="bg-black/30 backdrop-blur-xs text-white font-mono px-3.5 py-1 rounded-xl text-sm font-black shadow-inner flex items-center gap-1 border border-white/20">
                        <span>{countdownText}</span>
                    </div>
                </div>

                {/* Packages Grid */}
                {!packagesReady ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl lg:max-w-6xl mx-auto mb-12 items-stretch">
                        {[1, 2].map(i => (
                            <div key={i} className="rounded-3xl border-2 border-b-6 border-slate-200 dark:border-slate-800 p-8 animate-pulse bg-white dark:bg-slate-900 shadow-md min-h-[420px]">
                                <div className="w-14 h-14 rounded-2xl bg-gray-200 dark:bg-slate-800 mb-5" />
                                <div className="h-7 bg-gray-200 dark:bg-slate-800 rounded-xl w-2/3 mb-3" />
                                <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-3/4 mb-5" />
                                <div className="h-32 bg-gray-100 dark:bg-slate-800/60 rounded-2xl w-full mb-6" />
                                <div className="h-12 bg-gray-200 dark:bg-slate-800 rounded-2xl w-full" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl lg:max-w-6xl mx-auto mb-12 items-stretch">
                        {specializedPackages.map(pkg => {
                            const isUnlocked = unlockedPackages.includes(pkg.id);
                            const Icon = ICONS[pkg.id] || Crown;
                            const color = COLORS[pkg.id] || 'from-amber-500 to-orange-500';
                            const is3Y = pkg.id === 'premium_3y';

                            return (
                                <div
                                    key={pkg.id}
                                    onClick={() => {
                                        if (!isUnlocked) {
                                            handleSelectPackage(pkg);
                                        }
                                    }}
                                    className={`relative rounded-3xl border-2 p-7 sm:p-9 flex flex-col justify-between transition-all duration-300 shadow-xl overflow-hidden ${
                                        isUnlocked 
                                            ? 'bg-white dark:bg-slate-900 border-emerald-400 dark:border-emerald-500 border-b-[6px] opacity-95 cursor-default' 
                                            : is3Y 
                                                ? 'bg-gradient-to-b from-amber-50/90 via-orange-50/30 to-white dark:from-slate-900 dark:via-amber-950/20 dark:to-slate-900 border-amber-400 dark:border-amber-500 border-b-[8px] border-b-amber-600 hover:border-amber-500 hover:scale-[1.01] hover:shadow-2xl cursor-pointer ring-4 ring-amber-400/10' 
                                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 border-b-[8px] border-b-slate-300 dark:border-b-slate-950 hover:border-amber-400 hover:scale-[1.01] hover:shadow-2xl cursor-pointer'
                                    }`}
                                >
                                    {/* Duolingo Ribbon Badges */}
                                    {is3Y && (
                                        <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-[11px] font-black tracking-wider px-5 py-2 rounded-bl-3xl border-b-2 border-l-2 border-amber-600 shadow-md uppercase">
                                            {t('upgrade.bestValue', '★ TIẾT KIỆM NHẤT')}
                                        </div>
                                    )}
                                    {!is3Y && (
                                        <div className="absolute top-0 right-0 bg-slate-600 text-white text-[11px] font-black tracking-wider px-5 py-2 rounded-bl-3xl border-b-2 border-l-2 border-slate-700 shadow-sm uppercase">
                                            {t('upgrade.popular', 'Phổ biến')}
                                        </div>
                                    )}

                                    {isUnlocked && (
                                        <div className="absolute top-5 left-5 flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-950/50 border-2 border-emerald-400 text-emerald-700 dark:text-emerald-400 text-xs font-black px-3.5 py-1.5 rounded-full shadow-sm">
                                            {t('upgrade.owned', 'Đã sở hữu')} <Check className="w-4 h-4" />
                                        </div>
                                    )}

                                    <div>
                                        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-6 border-2 border-b-4 border-amber-600 shadow-lg shadow-amber-500/20`}>
                                            <Icon className="w-9 h-9 text-white drop-shadow-sm" />
                                        </div>
                                        <h3 className="font-black text-gray-900 dark:text-white text-2xl mb-1.5 flex items-center gap-2">
                                            {pkg.name}
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed font-semibold">
                                            {pkg.description}
                                        </p>

                                        {/* Unlocked Features list */}
                                        <div className="border-t-2 border-slate-100 dark:border-slate-800 pt-5 mt-2 space-y-3 mb-8">
                                            <div className="flex items-center justify-between mb-1.5">
                                                <p className="text-xs font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider">{t('upgrade.exclusivePrivileges', 'Quyền lợi Premium:')}</p>
                                                <span className="text-xs font-extrabold text-slate-400 dark:text-slate-500">{pkg.unlockedFeatures?.length || 0} {t('upgrade.vipPerks', 'đặc quyền VIP')}</span>
                                            </div>
                                            {pkg.unlockedFeatures?.map((feature, fIdx) => {
                                                const cleanFeature = feature.replace('[Premium]', '').trim();
                                                const isHeaderPerk = cleanFeature.startsWith('👑');
                                                const colonIdx = cleanFeature.indexOf(': ');
                                                const hasColon = colonIdx > 0 && colonIdx < 50;

                                                return (
                                                    <div 
                                                        key={fIdx} 
                                                        className={`flex gap-3 items-start ${isHeaderPerk ? 'bg-amber-500/10 dark:bg-amber-400/10 p-2.5 rounded-2xl border-2 border-amber-500/20 -mx-1' : ''}`}
                                                    >
                                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border-b-2 ${
                                                            is3Y 
                                                                ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white border-amber-700 shadow-xs' 
                                                                : 'bg-emerald-500 text-white border-emerald-700 shadow-xs'
                                                        }`}>
                                                            <Check className="w-3 h-3 text-white stroke-[3]" />
                                                        </div>
                                                        <div className="text-sm leading-relaxed">
                                                            {hasColon ? (
                                                                <>
                                                                    <span className="font-extrabold text-gray-900 dark:text-slate-100">
                                                                        {cleanFeature.slice(0, colonIdx)}:
                                                                    </span>{' '}
                                                                    <span className="text-gray-600 dark:text-slate-300 font-medium">
                                                                        {cleanFeature.slice(colonIdx + 2)}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <span className={`font-semibold ${isHeaderPerk ? 'text-amber-900 dark:text-amber-200 font-black' : 'text-gray-700 dark:text-slate-300'}`}>
                                                                    {cleanFeature}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="mt-auto pt-5 border-t-2 border-slate-100 dark:border-slate-800">
                                        {(pkg.includedCredits || getPremiumBonusCredits(pkg.id) > 0) && (
                                            <div className="mb-3.5 px-3.5 py-2 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border-2 border-sky-200 dark:border-sky-800/80 flex items-center justify-between gap-2 text-xs">
                                                <span className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                                                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                                                    Tặng kèm cố định khi kích hoạt:
                                                </span>
                                                <span className="font-black text-sky-800 dark:text-sky-200 tabular-nums shrink-0">
                                                    +{(pkg.includedCredits || getPremiumBonusCredits(pkg.id)).toLocaleString()} Credit AI
                                                </span>
                                            </div>
                                        )}
                                        {!isUnlocked ? (
                                            <>
                                                <div className="flex items-baseline justify-between gap-2 mb-4">
                                                    <div className="flex items-baseline gap-2.5">
                                                        <span className="text-gray-900 dark:text-white font-black text-3xl sm:text-4xl">
                                                            {formatVND(pkg.salePrice)}
                                                        </span>
                                                        {pkg.originalPrice && pkg.originalPrice > pkg.salePrice && (
                                                            <span className="text-gray-400 dark:text-slate-500 line-through text-sm font-bold">
                                                                {formatVND(pkg.originalPrice)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {pkg.id === 'premium_1y' && (
                                                        <span className="text-xs font-black text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-3 py-1 rounded-xl border-2 border-b-3 border-amber-300 dark:border-amber-800">
                                                            ~21.500đ / {t('upgrade.month', 'tháng')}
                                                        </span>
                                                    )}
                                                    {pkg.id === 'premium_3y' && (
                                                        <span className="text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 rounded-xl border-2 border-b-3 border-emerald-300 dark:border-emerald-800">
                                                            ~15.500đ / {t('upgrade.month', 'tháng')}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className={`w-full py-4 rounded-2xl text-white font-black text-base uppercase tracking-wider bg-gradient-to-r ${color} border-2 border-amber-600 border-b-[5px] active:border-b-2 active:translate-y-[3px] flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:brightness-105 transition-all`}>
                                                    {t('upgrade.subscribeNow', 'Đăng ký ngay')} <ChevronRight className="w-5 h-5" />
                                                </div>
                                            </>
                                        ) : (
                                            <div className="w-full py-4 rounded-2xl bg-emerald-100 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-800 border-b-[5px] border-b-emerald-400 text-emerald-700 dark:text-emerald-400 font-black text-base flex items-center justify-center gap-2">
                                                <Check className="w-5 h-5" /> {t('upgrade.activated', 'Đã kích hoạt')}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* AI Credit Add-on Top-up Packs & Cost Transparency */}
                <AiCreditPacksSection
                    packages={packages}
                    onSelectPackage={handleSelectPackage}
                />
            </div>
        );
    }

    // ==================== STEP 2: PACKAGE INFO + VOUCHER ====================
    if (step === 'info' && selectedPackage) {
        const color = COLORS[selectedPackage.id] || COLORS.starter;
        const Icon = ICONS[selectedPackage.id] || Zap;
        const displayPkgName = selectedPackage.name.startsWith('Gói') 
            ? selectedPackage.name 
            : `Gói ${selectedPackage.name}`;

        return (
            <div className="max-w-5xl mx-auto px-4 py-8 select-none">
                {/* Back Link Button with Duolingo 3D styling */}
                <button 
                    onClick={() => { 
                        setStep('packages'); 
                        setAppliedVoucher(null); 
                        setVoucherCode(''); 
                        setVoucherError(''); 
                    }} 
                    className="inline-flex items-center gap-2 text-sm font-black text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-emerald-300 active:border-b-2 active:translate-y-0.5 transition-all mb-6 shadow-sm"
                >
                    <ArrowLeft className="w-4 h-4" /> {t('upgrade.backToPackages', 'Quay lại chọn gói')}
                </button>

                {/* Section Title Banner */}
                <div className="flex items-center gap-3.5 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 border-2 border-b-4 border-amber-600 flex items-center justify-center text-white shadow-md">
                        <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white leading-tight">
                            {t('upgrade.paymentConfig', 'Cấu hình thanh toán')}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mt-0.5">
                            Xác nhận thông tin gói và nhập ưu đãi trước khi tạo mã QR VietQR
                        </p>
                    </div>
                </div>

                {/* Two-Column Responsive Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Selected Package Preview & Perks */}
                    <div className="lg:col-span-5 rounded-3xl border-2 border-b-[6px] border-amber-300 dark:border-amber-700/60 bg-gradient-to-b from-amber-50/90 via-white to-orange-50/30 dark:from-slate-900 dark:to-slate-900 p-6 sm:p-7 shadow-lg space-y-6">
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center border-2 border-b-4 border-amber-600 shadow-md`}>
                                <Icon className="w-8 h-8 text-white drop-shadow-sm" />
                            </div>
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-800">
                                    Gói đang chọn
                                </span>
                                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight mt-1">
                                    {displayPkgName}
                                </h2>
                            </div>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                            {selectedPackage.description}
                        </p>

                        {/* Unlocked Highlights preview */}
                        {selectedPackage.unlockedFeatures && (
                            <div className="space-y-2.5 pt-4 border-t-2 border-amber-200/50 dark:border-slate-800">
                                <p className="text-xs font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-2">
                                    Quyền lợi nổi bật:
                                </p>
                                {selectedPackage.unlockedFeatures.slice(0, 5).map((feat, idx) => {
                                    const cleanFeat = feat.replace('[Premium]', '').trim();
                                    return (
                                        <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">
                                            <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 mt-0.5 border-b border-emerald-700">
                                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                                            </div>
                                            <span>{cleanFeat}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Reassurance Guarantees */}
                        <div className="pt-4 border-t-2 border-amber-200/50 dark:border-slate-800 space-y-3">
                            <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300">
                                <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black text-sm">⚡</span>
                                <span>Kích hoạt tự động tức thì ngay khi thanh toán</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300">
                                <span className="w-7 h-7 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center font-black text-sm">🛡️</span>
                                <span>Bảo mật chuẩn VietQR 24/7 của Napas & Ngân hàng</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300">
                                <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-black text-sm">👑</span>
                                <span>Hỗ trợ ưu tiên 1-1 riêng biệt trong suốt thời hạn</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Invoice Details & Action */}
                    <div className="lg:col-span-7 rounded-3xl border-2 border-b-[6px] border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl space-y-6">
                        <div className="flex items-center justify-between border-b-2 border-slate-100 dark:border-slate-800 pb-4">
                            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                                <Ticket className="w-5 h-5 text-amber-500" />
                                Chi tiết đơn hàng
                            </h2>
                            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 uppercase tracking-wide">
                                Đơn hàng an toàn
                            </span>
                        </div>

                        {/* Bill Breakdown rows */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800">
                                <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{t('upgrade.packageName', 'Tên gói')}</span>
                                <span className="text-base font-black text-gray-900 dark:text-white">{displayPkgName}</span>
                            </div>

                            {selectedPackage.cards && (
                                <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800">
                                    <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{t('upgrade.creditAmount', 'Số lượng Credit')}</span>
                                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">{selectedPackage.cards.toLocaleString()} credit</span>
                                </div>
                            )}

                            {selectedPackage.originalPrice && selectedPackage.originalPrice > selectedPackage.salePrice && (
                                <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800">
                                    <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{t('upgrade.originalPrice', 'Giá gốc')}</span>
                                    <span className="text-sm font-bold text-gray-400 line-through">{formatVND(selectedPackage.originalPrice)}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800">
                                <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{t('upgrade.salePrice', 'Đơn giá ưu đãi')}</span>
                                <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                                    {formatVND(selectedPackage.salePrice)}
                                </span>
                            </div>

                            {/* Voucher Coupon Section */}
                            <div className="bg-slate-50 dark:bg-slate-950/40 rounded-2xl p-4 border-2 border-b-4 border-slate-200 dark:border-slate-800">
                                <p className="text-xs font-black uppercase tracking-wider text-gray-700 dark:text-slate-300 mb-2.5 flex items-center gap-1.5">
                                    <Ticket className="w-4 h-4 text-emerald-500" /> {t('upgrade.voucherPrompt', 'Nhập mã giảm giá (Voucher)')}
                                </p>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={voucherCode}
                                        onChange={(e) => { 
                                            setVoucherCode(e.target.value.toUpperCase()); 
                                            setVoucherError(''); 
                                        }}
                                        placeholder="GIAM65, QUIZKIMAY,..."
                                        disabled={!!appliedVoucher}
                                        className="flex-1 px-4 py-3 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus:border-emerald-500 rounded-xl text-sm font-mono font-bold uppercase tracking-wider outline-none text-slate-900 dark:text-white"
                                    />
                                    {appliedVoucher ? (
                                        <button 
                                            onClick={handleRemoveVoucher} 
                                            className="px-5 py-3 bg-red-50 dark:bg-red-950/50 text-red-500 dark:text-red-300 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-red-100 dark:hover:bg-red-900/60 flex items-center gap-1 border-2 border-b-4 border-red-200 dark:border-red-800 active:border-b-2 active:translate-y-0.5 transition-all"
                                        >
                                            <X className="w-4 h-4" /> {t('upgrade.cancel', 'Hủy')}
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={handleApplyVoucher} 
                                            disabled={voucherLoading || !voucherCode.trim()} 
                                            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider border-2 border-emerald-600 border-b-4 active:border-b-2 active:translate-y-0.5 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
                                        >
                                            {voucherLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                            {t('upgrade.apply', 'Áp dụng')}
                                        </button>
                                    )}
                                </div>
                                {voucherError && <p className="mt-2 text-xs text-red-500 font-bold">{voucherError}</p>}
                                {appliedVoucher && (
                                    <div className="mt-3 flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-900 rounded-xl px-3.5 py-2">
                                        <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                                            {t('upgrade.voucherSuccess', 'Áp dụng thành công voucher: {code} (Giảm {discount})').replace('{code}', appliedVoucher.code).replace('{discount}', appliedVoucher.discountType === 'percent' ? `${appliedVoucher.discountValue}%` : formatVND(appliedVoucher.discountValue))}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Voucher Discount Row */}
                            {appliedVoucher && discountAmount > 0 && (
                                <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-800">
                                    <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{t('upgrade.voucherDiscount', 'Voucher giảm giá')}</span>
                                    <span className="text-base font-black text-red-500">-{formatVND(discountAmount)}</span>
                                </div>
                            )}

                            {/* Total Amount Banner */}
                            <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border-2 border-b-4 border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 flex items-center justify-between mt-4">
                                <span className="text-base font-black text-slate-800 dark:text-slate-200">{t('upgrade.totalAmount', 'Tổng cộng thanh toán')}</span>
                                <span className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">{formatVND(finalPrice)}</span>
                            </div>
                        </div>

                        {/* Continue Button */}
                        <button
                            onClick={handleProceedToPayment}
                            className="w-full py-4 rounded-2xl text-white font-black text-base uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 border-2 border-amber-600 border-b-[6px] active:border-b-2 active:translate-y-[4px] shadow-lg shadow-orange-500/20 hover:brightness-105 transition-all flex items-center justify-center gap-2"
                        >
                            {t('upgrade.proceedPayment', 'Tiếp tục thanh toán')} <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ==================== STEP 3: PAYMENT SCREEN ====================
    if (step === 'payment' && selectedPackage) {
        const displayPkgName = selectedPackage.name.startsWith('Gói') 
            ? selectedPackage.name 
            : `Gói ${selectedPackage.name}`;

        if (paymentSuccess) {
            return (
                <div className="max-w-2xl mx-auto px-4 py-16 text-center select-none">
                    <div className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center mx-auto mb-6 animate-bounce border-2 border-emerald-300">
                        <CheckCircle className="w-12 h-12 text-emerald-500" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400 mb-2">{t('upgrade.paymentSuccess', 'Thanh toán thành công! 🎉')}</h2>
                    <p className="text-base text-gray-600 dark:text-slate-350 mb-4 leading-relaxed font-semibold">
                        <span>Đã kích hoạt thành công {displayPkgName}.</span>
                    </p>
                    {appliedVoucher && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mb-6 bg-emerald-50 dark:bg-emerald-950/20 py-2 px-5 rounded-xl inline-block font-black border border-emerald-200">
                            🎟️ {t('upgrade.voucherApplied', 'Voucher đã áp dụng: {code}').replace('{code}', appliedVoucher.code)}
                        </p>
                    )}
                    <button 
                        onClick={() => { 
                            setStep('packages'); 
                            setSelectedPackage(null); 
                            setPaymentSuccess(false); 
                        }} 
                        className="w-full max-w-md mx-auto py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-base uppercase tracking-wider border-2 border-emerald-600 border-b-[5px] active:border-b-2 active:translate-y-[3px] shadow-lg shadow-emerald-500/20 hover:brightness-105 transition-all"
                    >
                        {t('upgrade.exploreNow', 'Bắt đầu khám phá ngay! 🚀')}
                    </button>
                </div>
            );
        }

        if (submitted) {
            return (
                <div className="max-w-2xl mx-auto px-4 py-16 text-center select-none">
                    <div className="w-24 h-24 rounded-full bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center mx-auto mb-6 border-2 border-emerald-300">
                        <CheckCircle className="w-12 h-12 text-emerald-500 animate-pulse" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">{t('upgrade.requestReceived', 'Đã nhận yêu cầu kích hoạt!')}</h2>
                    <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-6 leading-relaxed font-medium">
                        Yêu cầu kích hoạt {displayPkgName} đã được ghi nhận vào hệ thống. Chúng tôi sẽ duyệt thủ công trong vòng 5-15 phút.
                    </p>
                    <button 
                        onClick={() => { 
                            setStep('packages'); 
                            setSelectedPackage(null); 
                            setSubmitted(false); 
                        }} 
                        className="w-full max-w-md mx-auto py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 text-white font-black text-base uppercase tracking-wider border-2 border-emerald-600 border-b-[5px] active:border-b-2 active:translate-y-[3px] shadow-lg shadow-emerald-500/20 hover:brightness-105 transition-all"
                    >
                        {t('upgrade.backToHome', 'Quay lại trang chủ')}
                    </button>
                </div>
            );
        }

        const color = COLORS[selectedPackage.id] || COLORS.starter;
        const Icon = ICONS[selectedPackage.id] || Zap;

        return (
            <div className="max-w-5xl mx-auto px-4 py-8 select-none">
                {/* Back Button with Duolingo styling */}
                <button 
                    onClick={() => { 
                        setStep('info'); 
                        clearPolling(); 
                        if (countdownRef.current) clearInterval(countdownRef.current); 
                        setChecking(false); 
                    }} 
                    className="inline-flex items-center gap-2 text-sm font-black text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-800 hover:border-emerald-300 active:border-b-2 active:translate-y-0.5 transition-all mb-6 shadow-sm"
                >
                    <ArrowLeft className="w-4 h-4" /> {t('upgrade.backToSummary', 'Quay lại xem cấu hình')}
                </button>

                {/* Bill Summary Banner */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-[5px] border-slate-200 dark:border-slate-800 p-6 mb-8 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center border-2 border-b-4 border-amber-600 shadow-md`}>
                            <Icon className="w-8 h-8 text-white drop-shadow-sm" />
                        </div>
                        <div>
                            <h3 className="font-black text-gray-900 dark:text-white text-xl leading-snug">{displayPkgName}</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mt-0.5">
                                {t('upgrade.unlockAllFeatures', 'Mở khóa toàn bộ tính năng cao cấp Premium')}
                            </p>
                        </div>
                    </div>
                    <div className="text-left sm:text-right">
                        {appliedVoucher && discountAmount > 0 && (
                            <p className="text-xs text-gray-400 line-through mb-0.5 font-bold">{formatVND(selectedPackage.salePrice)}</p>
                        )}
                        <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">{formatVND(finalPrice)}</p>
                        {appliedVoucher && <p className="text-xs text-emerald-500 font-bold mt-0.5">🎟️ Voucher: {appliedVoucher.code}</p>}
                    </div>
                </div>

                {/* QR Code and Bank Details */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-[6px] border-slate-200 dark:border-slate-800 p-6 sm:p-9 mb-8 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                    {/* Left Column: QR Code */}
                    <div className="md:col-span-5 flex flex-col items-center">
                        <div className="bg-emerald-500 text-white font-black text-xs px-4 py-1.5 rounded-full border-b-2 border-emerald-700 uppercase tracking-wide inline-flex items-center gap-1.5 mb-4 shadow-sm">
                            <QrCode className="w-4 h-4" /> {t('upgrade.scanQr', 'Quét QR bằng App Ngân Hàng')}
                        </div>
                        <div className="p-4 bg-white border-2 border-slate-200 dark:border-slate-700 rounded-3xl shadow-inner flex items-center justify-center">
                            <img 
                                src={qrUrl} 
                                alt="VietQR VietNam" 
                                className="w-60 h-60 sm:w-68 sm:h-68 object-contain rounded-2xl" 
                                onError={(e) => { e.target.style.display = 'none'; }} 
                            />
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center mt-3 max-w-xs leading-relaxed">
                            Mở ứng dụng Ngân hàng hoặc Ví MoMo/ZaloPay hỗ trợ VietQR để quét mã và thanh toán trong 5 giây
                        </p>
                    </div>

                    {/* Right Column: Bank Details */}
                    <div className="md:col-span-7 space-y-4">
                        <h4 className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider border-b-2 border-gray-100 dark:border-slate-800 pb-2.5">
                            {t('upgrade.transferDetails', 'Chi tiết chuyển khoản')}
                        </h4>
                        <div className="bg-[#FFFBEB] dark:bg-amber-950/20 border-2 border-b-4 border-[#FEF3C7] dark:border-amber-900/50 rounded-2xl p-5 space-y-3.5 shadow-sm">
                            {[
                                { label: t('upgrade.bankName', 'Tên Ngân hàng'), value: bankId, key: null },
                                { label: t('upgrade.accountNumber', 'Số tài khoản'), value: bankAccountNo, key: 'stk' },
                                { label: t('upgrade.accountHolder', 'Chủ tài khoản'), value: bankAccountName, key: null },
                                { label: t('upgrade.amount', 'Số tiền chuyển'), value: formatVND(finalPrice), key: 'amount', rawValue: String(finalPrice), highlight: true },
                                { label: t('upgrade.transferNote', 'Nội dung (Bắt buộc)'), value: orderCode, key: 'nd', highlight: true },
                            ].map(row => (
                                <div key={row.label} className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                                    <span className="text-amber-800 dark:text-amber-300">{row.label}</span>
                                    <div className="flex items-center gap-2">
                                        <span className={`font-black ${row.highlight ? 'text-emerald-600 dark:text-emerald-400 text-base' : 'text-amber-950 dark:text-slate-200'}`}>
                                            {row.value}
                                        </span>
                                        {row.key && (
                                            <button 
                                                onClick={() => copyToClipboard(row.rawValue || row.value, row.key)} 
                                                className="text-emerald-600 hover:text-emerald-700 p-1.5 bg-white dark:bg-slate-800 rounded-xl border-2 border-b-3 border-slate-200 dark:border-slate-700 active:border-b active:translate-y-0.5 shadow-xs transition-all flex items-center gap-1"
                                                title="Sao chép"
                                            >
                                                {copied === row.key ? (
                                                    <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600">
                                                        <Check className="w-3.5 h-3.5" /> Đã chép
                                                    </span>
                                                ) : (
                                                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Auto check loading status */}
                {checking && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 border-2 border-b-4 border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 text-center mb-6 shadow-sm">
                        <div className="flex items-center justify-center gap-2.5 mb-1.5">
                            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
                            <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-wide">
                                {t('upgrade.checkingTransaction', 'Đang tự động kiểm tra giao dịch...')}
                            </span>
                        </div>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                            {t('upgrade.checkingSub', 'Hệ thống sẽ hoàn tất và cộng gói ngay lập tức khi nhận được thông báo biến động số dư ({seconds}s)...').replace('{seconds}', `${Math.floor(paymentCountdown / 60)}:${(paymentCountdown % 60).toString().padStart(2, '0')}`)}
                        </p>
                    </div>
                )}

                {/* Manual action triggers */}
                <div className="flex gap-4">
                    {!checking && (
                        <button 
                            onClick={handleManualConfirm} 
                            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-base uppercase tracking-wider border-2 border-emerald-600 border-b-[5px] active:border-b-2 active:translate-y-[3px] shadow-lg shadow-emerald-500/20 hover:brightness-105 transition-all"
                        >
                            {t('upgrade.transferredBtn', 'Tôi đã chuyển khoản thành công ✓')}
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return null;
};

export default UpgradeScreen;
