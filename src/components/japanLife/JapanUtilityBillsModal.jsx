import React, { useState } from 'react';
import { X, Receipt, CheckCircle2, Check, Plus, ScanLine, Wallet } from 'lucide-react';
import { UTILITY_BILLS_CATALOG, UTILITY_VOCAB, isBillPaidForCycle, getBillingCycle } from '../../data/japanLifeEconomyData';
import { normalizeJaKey } from '../../services/japanLifeService';
import { playGameAiVoice, playCashRegisterSfx } from '../../services/japanLifeAudioEngine';
import { sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';
import FuriganaText from '../ui/FuriganaText';

/**
 * Interactive Konbini 24h Utility Bill Payment Modal (公共料金支払い — 電気・水道・ガス・携帯)
 * Scans barcode slip, deducts real Yen from player wallet, stamps 領収済, & syncs vocab to QuizKi SRS.
 * Strictly zero purple/violet/indigo palette.
 */
const JapanUtilityBillsModal = ({
    day = 1,
    yen = 0,
    paidMap = {},
    soundEnabled = true,
    existingFrontSet = new Set(),
    onPayBill,
    onSaveSingleVocab,
    onClose,
}) => {
    const [scanningId, setScanningId] = useState(null);
    const [lastReceipt, setLastReceipt] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const billingCycle = getBillingCycle(day);
    const paidCount = UTILITY_BILLS_CATALOG.filter((b) => isBillPaidForCycle(paidMap, b.id, day)).length;

    const handlePay = (bill) => {
        if (isBillPaidForCycle(paidMap, bill.id, day) || scanningId) return;
        if (yen < bill.amountYen) {
            setErrorMsg(`Không đủ tiền mặt (cần ¥${bill.amountYen.toLocaleString()}, ví hiện có ¥${yen.toLocaleString()})! Đi làm ca báo kiếm thêm lương nhé!`);
            if (soundEnabled) sfxFailThud();
            return;
        }
        setErrorMsg('');
        setScanningId(bill.id);
        if (soundEnabled) playCashRegisterSfx();

        setTimeout(() => {
            setScanningId(null);
            setLastReceipt(bill);
            onPayBill?.(bill);
            if (soundEnabled) {
                if (paidCount + 1 >= UTILITY_BILLS_CATALOG.length) sfxVictoryFanfare();
                playGameAiVoice(`${bill.ja.split('（')[0]}のお支払い、${bill.amountYen}円お預かりしました！領収書をお渡ししますね！`, 'male');
            }
        }, 420);
    };

    return (
        <div className="fixed inset-0 z-[108] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-500 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]">
                {/* Header */}
                <div className="bg-gradient-to-r from-sky-700 via-cyan-600 to-emerald-600 px-5 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
                    <div>
                        <h3 className="text-base font-black flex items-center gap-2">
                            <Receipt className="w-5 h-5 text-amber-300" />
                            <span>Đóng Hóa Đơn Sinh Hoạt (公共料金)</span>
                        </h3>
                        <p className="text-[11px] text-sky-100 font-semibold">
                            Quầy Konbini 24h Namba • Kỳ #{billingCycle} (Chu kỳ 7 ngày) • Thanh toán bằng tiền mặt (現金)
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
                    {/* Wallet & Progress Bar */}
                    <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-amber-50 dark:bg-slate-800/90 border border-amber-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                                Ví tiền mặt: <span className="font-mono text-amber-700 dark:text-amber-300">¥{yen.toLocaleString()}</span>
                            </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                            Đã đóng {paidCount}/{UTILITY_BILLS_CATALOG.length}
                        </span>
                    </div>

                    {errorMsg && (
                        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200">
                            ⚠️ {errorMsg}
                        </div>
                    )}

                    {lastReceipt && (
                        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-700 space-y-1 animate-fade-in">
                            <p className="text-xs font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                Đã đóng dấu 領収済 cho {lastReceipt.icon} {lastReceipt.label} (-¥{lastReceipt.amountYen.toLocaleString()})!
                            </p>
                            <p className="text-[11px] font-japanese text-emerald-700 dark:text-emerald-300">
                                <FuriganaText text="領収書(りょうしゅうしょ)をお渡(わた)しします！お支払(しはら)いありがとうございます！" compact />
                            </p>
                        </div>
                    )}

                    {/* Japanese Barcode Payment Slips (Điện, Nước, Gas, SIM 5G, Tiền phòng trọ 家賃) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {UTILITY_BILLS_CATALOG.map((bill) => {
                            const isPaid = isBillPaidForCycle(paidMap, bill.id, day);
                            const isScanning = scanningId === bill.id;
                            return (
                                <div
                                    key={bill.id}
                                    className={`p-3.5 rounded-2xl border-2 flex flex-col justify-between gap-2.5 transition-all ${
                                        isPaid
                                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-800'
                                            : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="text-2xl">{bill.icon}</span>
                                            {isPaid ? (
                                                <span className="px-2 py-0.5 rounded-md border-2 border-rose-500 text-rose-600 dark:text-rose-400 text-[10px] font-japanese font-black rotate-[-4deg]">
                                                    領収済 ✓
                                                </span>
                                            ) : (
                                                <span className="text-base font-mono font-black text-amber-600 dark:text-amber-300">
                                                    ¥{bill.amountYen.toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm font-black text-slate-900 dark:text-white">{bill.label}</p>
                                        <p className="text-[11px] font-japanese font-bold text-sky-700 dark:text-sky-300">{bill.ja}</p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{bill.descVi}</p>
                                        {/* Authentic Barcode Strip */}
                                        <div className="pt-1">
                                            <div className="h-5 rounded bg-white border border-slate-200 px-2 flex items-center justify-between overflow-hidden">
                                                <span className="font-mono text-[9px] tracking-[0.18em] text-slate-900 font-black">
                                                    |||| ||| || |||| | |||
                                                </span>
                                                <span className="font-mono text-[8px] text-slate-500">{bill.barcode.slice(-6)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={isPaid || Boolean(scanningId)}
                                        onClick={() => handlePay(bill)}
                                        className={`w-full py-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                                            isPaid
                                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-default'
                                                : 'bg-emerald-500 hover:bg-emerald-400 border-b-3 border-emerald-700 active:translate-y-0.5 text-white cursor-pointer'
                                        }`}
                                    >
                                        {isPaid ? (
                                            <><Check className="w-3.5 h-3.5" /> Đã thanh toán</>
                                        ) : isScanning ? (
                                            <><ScanLine className="w-3.5 h-3.5 animate-pulse" /> Đang quét mã vạch...</>
                                        ) : (
                                            <><ScanLine className="w-3.5 h-3.5" /> Quét & Trả ¥{bill.amountYen.toLocaleString()}</>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {/* 1-Tap QuizKi SRS Vocab Chips */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] font-black uppercase text-slate-400">📚 Từ vựng Hóa đơn Nhật (Bấm để lưu vào SRS QuizKi):</p>
                        <div className="flex flex-wrap gap-1.5">
                            {UTILITY_VOCAB.map((v) => {
                                const saved = existingFrontSet.has(normalizeJaKey(v.front));
                                return (
                                    <button
                                        key={v.front}
                                        type="button"
                                        onClick={() => {
                                            if (soundEnabled) playGameAiVoice(v.front, 'female');
                                            if (!saved) onSaveSingleVocab?.(v, 'Đóng Hóa Đơn Nhật');
                                        }}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border cursor-pointer ${
                                            saved
                                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                                : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                        }`}
                                    >
                                        <span className="font-japanese">{v.front}</span>
                                        <span className="text-[10px] opacity-80">({v.back.split('(')[0].trim()})</span>
                                        {saved ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JapanUtilityBillsModal;
