import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';
import { formatMoney } from '../../Components/Merchant/WalletOverview';

const MPESA_LOGO = 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png';
const AIRTEL_LOGO = 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000336/Airtel-Money-Logo_zhsldw.png';

function RevolutSendIcon({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 3L3 10.5l7.5 3L13.5 21L21 3z" />
            <path d="M21 3l-10.5 10.5" />
        </svg>
    );
}

export default function MerchantPayouts({ merchant, wallet = {}, settlements = [] }) {
    const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
    const [isMethodsOpen, setIsMethodsOpen] = useState(false);
    const [selectedSettlement, setSelectedSettlement] = useState(null);

    const availableBalance = Number(wallet.available_balance || 0);
    const savedDetails = merchant.settlement_details || {};

    // Payout methods configuration form
    const methodsForm = useForm({
        default_channel: savedDetails.default_channel || 'mpesa',
        mpesa_phone: savedDetails.mpesa_phone || savedDetails.phone || '',
        airtel_phone: savedDetails.airtel_phone || '',
        bank_name: savedDetails.bank_name || '',
        bank_account_number: savedDetails.bank_account_number || savedDetails.account_number || '',
        bank_account_name: savedDetails.bank_account_name || '',
    });

    // Withdrawal form (auto-filled with saved defaults)
    const withdrawForm = useForm({
        amount: '',
        channel: savedDetails.default_channel || 'mpesa',
        phone: savedDetails.default_channel === 'airtel'
            ? (savedDetails.airtel_phone || '')
            : (savedDetails.mpesa_phone || savedDetails.phone || ''),
        bank_name: savedDetails.bank_name || '',
        account_number: savedDetails.bank_account_number || savedDetails.account_number || '',
    });

    const switchWithdrawChannel = (ch) => {
        let phoneVal = '';
        if (ch === 'mpesa') {
            phoneVal = savedDetails.mpesa_phone || savedDetails.phone || '';
        } else if (ch === 'airtel') {
            phoneVal = savedDetails.airtel_phone || '';
        }

        withdrawForm.setData({
            ...withdrawForm.data,
            channel: ch,
            phone: phoneVal,
            bank_name: ch === 'bank' ? (savedDetails.bank_name || '') : '',
            account_number: ch === 'bank' ? (savedDetails.bank_account_number || savedDetails.account_number || '') : '',
        });
    };

    const requestedAmount = Number(withdrawForm.data.amount || 0);
    const isExceedingBalance = requestedAmount > availableBalance;
    const canWithdraw = availableBalance >= 100 && requestedAmount >= 100 && !isExceedingBalance;

    const setPresetAmount = (fraction) => {
        const val = Math.floor(availableBalance * fraction * 100) / 100;
        withdrawForm.setData('amount', String(val));
    };

    const submitWithdrawal = (e) => {
        e.preventDefault();
        if (!canWithdraw) return;

        withdrawForm.post('/merchant/withdraw', {
            preserveScroll: true,
            onSuccess: () => {
                withdrawForm.reset('amount');
                setIsWithdrawOpen(false);
            },
        });
    };

    const submitMethods = (e) => {
        e.preventDefault();
        methodsForm.post('/merchant/payout-methods', {
            preserveScroll: true,
            onSuccess: () => {
                setIsMethodsOpen(false);
            },
        });
    };

    const hasMpesa = Boolean(savedDetails.mpesa_phone || savedDetails.phone);
    const hasAirtel = Boolean(savedDetails.airtel_phone);
    const hasBank = Boolean(savedDetails.bank_account_number || savedDetails.account_number);

    return (
        <MerchantLayout title={`Payouts & Withdrawals — ${merchant.name}`} merchant={merchant}>
            <Head title="Payouts & Settlements" />

            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                            Payouts &amp; Settlements
                        </h1>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Manage your destination accounts and withdraw your wallet earnings in real time.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsMethodsOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border border-gray-200 hover:border-[#E05A26] text-xs font-bold text-gray-800 transition shadow-2xs active:scale-95 cursor-pointer"
                    >
                        <svg className="w-4 h-4 text-[#E05A26]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span>Manage Payout Accounts</span>
                    </button>
                </div>

                {/* HERO CARD: Available Balance & Action */}
                <section className="bg-white rounded-[28px] border border-gray-200/90 p-6 space-y-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                Available for Payout
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-0.5 tabular-nums">
                                {formatMoney(availableBalance)} <span className="text-sm font-bold text-[#E05A26]">KES</span>
                            </h1>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsWithdrawOpen(true)}
                            disabled={availableBalance < 100}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="bg-[#E05A26] hover:bg-[#CF501D] disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm py-3.5 px-6 rounded-2xl transition cursor-pointer inline-flex items-center justify-center gap-2 active:scale-95 shadow-[0_8px_20px_-6px_rgba(224,90,38,0.4)]"
                        >
                            <RevolutSendIcon className="w-4 h-4" />
                            <span>Withdraw Funds</span>
                        </button>
                    </div>

                    {/* 4-Column Financial Ledger Strip */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-gray-100 text-xs">
                        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100">
                            <span className="text-[10px] font-bold uppercase text-gray-400 block">Gross Volume</span>
                            <span className="font-extrabold text-gray-900 mt-1 block truncate tabular-nums">
                                {formatMoney(wallet.gross_volume || 0)} KES
                            </span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100">
                            <span className="text-[10px] font-bold uppercase text-gray-400 block">Gateway Fees ({merchant.fee_percent}%)</span>
                            <span className="font-semibold text-gray-700 mt-1 block truncate tabular-nums">
                                − {formatMoney(wallet.total_fees || 0)} KES
                            </span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100">
                            <span className="text-[10px] font-bold uppercase text-gray-400 block">Total Withdrawn</span>
                            <span className="font-semibold text-gray-700 mt-1 block truncate tabular-nums">
                                − {formatMoney(wallet.total_withdrawn || 0)} KES
                            </span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100">
                            <span className="text-[10px] font-bold uppercase text-gray-400 block">Refunds</span>
                            <span className="font-semibold text-purple-700 mt-1 block truncate tabular-nums">
                                − {formatMoney(wallet.total_refunded || 0)} KES
                            </span>
                        </div>
                    </div>
                </section>

                {/* SAVED PAYOUT ACCOUNTS STRIP */}
                <section className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                        <h2 className="text-sm font-extrabold text-gray-900">Configured Payout Methods</h2>
                        <button
                            type="button"
                            onClick={() => setIsMethodsOpen(true)}
                            className="text-xs font-bold text-[#E05A26] hover:underline cursor-pointer"
                        >
                            {hasMpesa || hasAirtel || hasBank ? 'Edit details' : '+ Add payout details'}
                        </button>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                        {/* M-Pesa */}
                        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 flex items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 p-1.5 flex items-center justify-center flex-shrink-0">
                                    <img src={MPESA_LOGO} alt="M-Pesa" className="max-h-full max-w-full object-contain" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-gray-900">M-Pesa B2C</p>
                                    <p className="text-[11px] text-gray-500 font-mono truncate">
                                        {savedDetails.mpesa_phone || savedDetails.phone || 'Not configured'}
                                    </p>
                                </div>
                            </div>
                            {savedDetails.default_channel === 'mpesa' && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex-shrink-0">
                                    Default
                                </span>
                            )}
                        </div>

                        {/* Airtel Money */}
                        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 flex items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 p-1.5 flex items-center justify-center flex-shrink-0">
                                    <img src={AIRTEL_LOGO} alt="Airtel" className="max-h-full max-w-full object-contain" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-gray-900">Airtel Money</p>
                                    <p className="text-[11px] text-gray-500 font-mono truncate">
                                        {savedDetails.airtel_phone || 'Not configured'}
                                    </p>
                                </div>
                            </div>
                            {savedDetails.default_channel === 'airtel' && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex-shrink-0">
                                    Default
                                </span>
                            )}
                        </div>

                        {/* Bank */}
                        <div className="bg-white rounded-2xl border border-gray-200/90 p-4 flex items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                    </svg>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-gray-900 truncate">
                                        {savedDetails.bank_name || 'Bank Transfer'}
                                    </p>
                                    <p className="text-[11px] text-gray-500 font-mono truncate">
                                        {savedDetails.bank_account_number || savedDetails.account_number || 'Not configured'}
                                    </p>
                                </div>
                            </div>
                            {savedDetails.default_channel === 'bank' && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex-shrink-0">
                                    Default
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                {/* SETTLEMENT HISTORY FEED */}
                <section className="bg-white rounded-[28px] border border-gray-200/90 overflow-hidden shadow-xs">
                    <div className="p-4 sm:px-6 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="text-base font-extrabold text-gray-900 tracking-tight">Payout History</h2>
                        <span className="text-xs font-semibold text-gray-400 tabular-nums">{settlements.length} requests</span>
                    </div>

                    {settlements.length === 0 ? (
                        <div className="p-12 text-center text-xs text-gray-400">
                            No withdrawal requests placed yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {settlements.map((set) => {
                                const dest = typeof set.destination === 'string'
                                    ? JSON.parse(set.destination)
                                    : (set.destination || {});
                                const isBank = set.channel === 'bank';
                                const isAirtel = set.channel === 'airtel';

                                return (
                                    <div
                                        key={set.id}
                                        onClick={() => setSelectedSettlement(set)}
                                        className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {isBank ? (
                                                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                                    </svg>
                                                </div>
                                            ) : (
                                                <div className="w-11 h-11 rounded-2xl bg-gray-50 border border-gray-100 p-2 flex items-center justify-center flex-shrink-0">
                                                    <img
                                                        src={isAirtel ? AIRTEL_LOGO : MPESA_LOGO}
                                                        alt={set.channel}
                                                        className="max-h-full max-w-full object-contain"
                                                    />
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                                                    {set.reference}
                                                </p>
                                                <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                    <span className="uppercase font-semibold">{set.channel}</span> · {dest.phone || dest.account_number} ·{' '}
                                                    {new Date(set.created_at).toLocaleDateString('en-KE', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    })}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p className="font-black text-xs sm:text-sm text-red-600 tabular-nums">
                                                − {formatMoney(set.amount)} {set.currency || 'KES'}
                                            </p>
                                            <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full inline-block mt-0.5 ${
                                                set.status === 'completed'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : set.status === 'processing'
                                                        ? 'bg-blue-50 text-blue-700'
                                                        : 'bg-amber-50 text-amber-800'
                                            }`}>
                                                {set.status}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>

            {/* WITHDRAW MODAL */}
            {isWithdrawOpen && (
                <div
                    onClick={() => setIsWithdrawOpen(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900">Withdraw Funds</h4>
                                <p className="text-xs text-gray-500">Available: {formatMoney(availableBalance)} KES</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsWithdrawOpen(false)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {availableBalance < 100 ? (
                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                                Minimum withdrawal is 100.00 KES. Your available balance is {formatMoney(availableBalance)} KES.
                            </div>
                        ) : (
                            <form onSubmit={submitWithdrawal} className="space-y-4 text-xs">
                                <div>
                                    <div className="flex justify-between items-center mb-1.5">
                                        <label className="font-semibold text-gray-700">Amount (KES)</label>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setPresetAmount(0.25)}
                                                className="px-2 py-0.5 rounded-lg bg-gray-100 hover:bg-gray-200 font-semibold text-gray-700 cursor-pointer"
                                            >
                                                25%
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPresetAmount(0.5)}
                                                className="px-2 py-0.5 rounded-lg bg-gray-100 hover:bg-gray-200 font-semibold text-gray-700 cursor-pointer"
                                            >
                                                50%
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPresetAmount(1)}
                                                className="px-2.5 py-0.5 rounded-lg bg-[#E45C25]/15 text-[#E45C25] font-bold cursor-pointer"
                                            >
                                                Max
                                            </button>
                                        </div>
                                    </div>
                                    <input
                                        type="number"
                                        min="100"
                                        max={availableBalance}
                                        step="0.01"
                                        value={withdrawForm.data.amount}
                                        onChange={(e) => withdrawForm.setData('amount', e.target.value)}
                                        placeholder={`100 - ${availableBalance}`}
                                        className={`w-full rounded-2xl px-4 py-3 text-sm font-bold border focus:outline-hidden ${
                                            isExceedingBalance
                                                ? 'border-red-500 bg-red-50 text-red-900'
                                                : 'bg-gray-50 border-gray-200 focus:border-[#E45C25]'
                                        }`}
                                        required
                                    />
                                    {isExceedingBalance && (
                                        <p className="text-red-600 text-[11px] mt-1 font-medium">
                                            Amount exceeds available balance of {formatMoney(availableBalance)} KES.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1.5 block">Payout Channel</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => switchWithdrawChannel('mpesa')}
                                            className={`p-2.5 rounded-2xl font-bold border transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                                                withdrawForm.data.channel === 'mpesa'
                                                    ? 'border-[#E45C25] bg-[#E45C25]/15 text-[#E45C25]'
                                                    : 'border-gray-200 bg-white text-gray-600'
                                            }`}
                                        >
                                            <img src={MPESA_LOGO} alt="M-Pesa" className="h-4 w-auto object-contain" />
                                            <span className="text-[10px]">M-Pesa</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => switchWithdrawChannel('airtel')}
                                            className={`p-2.5 rounded-2xl font-bold border transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                                                withdrawForm.data.channel === 'airtel'
                                                    ? 'border-[#E45C25] bg-[#E45C25]/15 text-[#E45C25]'
                                                    : 'border-gray-200 bg-white text-gray-600'
                                            }`}
                                        >
                                            <img src={AIRTEL_LOGO} alt="Airtel" className="h-4 w-auto object-contain" />
                                            <span className="text-[10px]">Airtel</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => switchWithdrawChannel('bank')}
                                            className={`p-2.5 rounded-2xl font-bold border transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                                                withdrawForm.data.channel === 'bank'
                                                    ? 'border-[#E45C25] bg-[#E45C25]/15 text-[#E45C25]'
                                                    : 'border-gray-200 bg-white text-gray-600'
                                            }`}
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                            </svg>
                                            <span className="text-[10px]">Bank</span>
                                        </button>
                                    </div>
                                </div>

                                {withdrawForm.data.channel === 'mpesa' || withdrawForm.data.channel === 'airtel' ? (
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">
                                            {withdrawForm.data.channel === 'airtel' ? 'Airtel Money Phone' : 'M-Pesa Phone'}
                                        </label>
                                        <input
                                            type="tel"
                                            value={withdrawForm.data.phone}
                                            onChange={(e) => withdrawForm.setData('phone', e.target.value)}
                                            placeholder="07XX XXX XXX or 254..."
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <input
                                            type="text"
                                            value={withdrawForm.data.bank_name}
                                            onChange={(e) => withdrawForm.setData('bank_name', e.target.value)}
                                            placeholder="Bank Name (e.g. Equity Bank, KCB)"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                        <input
                                            type="text"
                                            value={withdrawForm.data.account_number}
                                            onChange={(e) => withdrawForm.setData('account_number', e.target.value)}
                                            placeholder="Bank Account Number"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={!canWithdraw || withdrawForm.processing}
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                    className="w-full bg-[#E45C25] text-white py-3.5 rounded-2xl font-extrabold text-sm hover:bg-[#CF501D] transition disabled:opacity-40 cursor-pointer active:scale-95 shadow-xs"
                                >
                                    {withdrawForm.processing ? 'Submitting...' : 'Confirm Withdrawal'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* MANAGE PAYOUT METHODS MODAL (EXCLUSIVE PER-METHOD VIEW) */}
            {isMethodsOpen && (
                <div
                    onClick={() => setIsMethodsOpen(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-3xl max-w-md w-full space-y-4 shadow-2xl"
                    >
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900">Manage Payout Accounts</h4>
                                <p className="text-xs text-gray-500">Configure your destination account for one-tap withdrawals.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsMethodsOpen(false)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={submitMethods} className="space-y-4 text-xs">
                            {/* Visual 3-Tab Method Selector */}
                            <div>
                                <label className="font-bold text-gray-700 block mb-2">Select Payout Method to Configure</label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => methodsForm.setData('default_channel', 'mpesa')}
                                        className={`p-3 rounded-2xl border font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                            methodsForm.data.default_channel === 'mpesa'
                                                ? 'border-[#E45C25] bg-[#E45C25]/10 text-[#E45C25]'
                                                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        <img src={MPESA_LOGO} alt="M-Pesa" className="h-4 w-auto object-contain" />
                                        <span className="text-[11px]">Safaricom M-Pesa</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => methodsForm.setData('default_channel', 'airtel')}
                                        className={`p-3 rounded-2xl border font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                            methodsForm.data.default_channel === 'airtel'
                                                ? 'border-[#E45C25] bg-[#E45C25]/10 text-[#E45C25]'
                                                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        <img src={AIRTEL_LOGO} alt="Airtel" className="h-4 w-auto object-contain" />
                                        <span className="text-[11px]">Airtel Money</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => methodsForm.setData('default_channel', 'bank')}
                                        className={`p-3 rounded-2xl border font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                            methodsForm.data.default_channel === 'bank'
                                                ? 'border-[#E45C25] bg-[#E45C25]/10 text-[#E45C25]'
                                                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                        </svg>
                                        <span className="text-[11px]">Bank Transfer</span>
                                    </button>
                                </div>
                            </div>

                            {/* EXCLUSIVE CONDITIONAL FORM SECTION */}
                            {methodsForm.data.default_channel === 'mpesa' && (
                                <div className="space-y-3 pt-2 border-t border-gray-100">
                                    <div className="flex items-center gap-2">
                                        <img src={MPESA_LOGO} alt="M-Pesa" className="h-4 w-auto object-contain" />
                                        <span className="font-extrabold text-gray-900 text-xs">M-Pesa Details</span>
                                    </div>
                                    <div>
                                        <label className="font-bold text-gray-700 block mb-1">M-Pesa Phone Number</label>
                                        <input
                                            type="tel"
                                            value={methodsForm.data.mpesa_phone}
                                            onChange={(e) => methodsForm.setData('mpesa_phone', e.target.value)}
                                            placeholder="07XX XXX XXX or 254..."
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                        <p className="text-[10px] text-gray-400 mt-1">Instant B2C payouts will disburse to this phone number.</p>
                                    </div>
                                </div>
                            )}

                            {methodsForm.data.default_channel === 'airtel' && (
                                <div className="space-y-3 pt-2 border-t border-gray-100">
                                    <div className="flex items-center gap-2">
                                        <img src={AIRTEL_LOGO} alt="Airtel" className="h-4 w-auto object-contain" />
                                        <span className="font-extrabold text-gray-900 text-xs">Airtel Money Details</span>
                                    </div>
                                    <div>
                                        <label className="font-bold text-gray-700 block mb-1">Airtel Money Phone Number</label>
                                        <input
                                            type="tel"
                                            value={methodsForm.data.airtel_phone}
                                            onChange={(e) => methodsForm.setData('airtel_phone', e.target.value)}
                                            placeholder="07XX XXX XXX or 254..."
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                        <p className="text-[10px] text-gray-400 mt-1">Direct Airtel Money B2C payouts will disburse to this phone number.</p>
                                    </div>
                                </div>
                            )}

                            {methodsForm.data.default_channel === 'bank' && (
                                <div className="space-y-3 pt-2 border-t border-gray-100">
                                    <div className="flex items-center gap-2 text-blue-600">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                        </svg>
                                        <span className="font-extrabold text-gray-900 text-xs">Bank Account Details</span>
                                    </div>
                                    <div>
                                        <label className="font-bold text-gray-700 block mb-1">Bank Name</label>
                                        <input
                                            type="text"
                                            value={methodsForm.data.bank_name}
                                            onChange={(e) => methodsForm.setData('bank_name', e.target.value)}
                                            placeholder="e.g. Equity Bank, KCB, NCBA, Stanbic"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="font-bold text-gray-700 block mb-1">Account Number</label>
                                        <input
                                            type="text"
                                            value={methodsForm.data.bank_account_number}
                                            onChange={(e) => methodsForm.setData('bank_account_number', e.target.value)}
                                            placeholder="Bank Account Number"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="font-bold text-gray-700 block mb-1">Account Name (Beneficiary)</label>
                                        <input
                                            type="text"
                                            value={methodsForm.data.bank_account_name}
                                            onChange={(e) => methodsForm.setData('bank_account_name', e.target.value)}
                                            placeholder="e.g. Nyumba Cement Limited / John Doe"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                        />
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={methodsForm.processing}
                                className="w-full bg-[#E45C25] text-white py-3.5 rounded-2xl font-extrabold text-xs hover:bg-[#CF501D] transition cursor-pointer active:scale-95 shadow-xs"
                            >
                                {methodsForm.processing ? 'Saving...' : 'Save Default Payout Account'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* SETTLEMENT DETAIL RECEIPT MODAL */}
            {selectedSettlement && (
                <div
                    onClick={() => setSelectedSettlement(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
                                    <RevolutSendIcon className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="font-bold text-sm text-gray-900 truncate">Withdrawal Receipt</h4>
                                    <p className="text-xs font-mono text-gray-500 truncate">{selectedSettlement.reference}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSettlement(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer flex-shrink-0"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Amount</span>
                                <span className="font-extrabold text-red-600 tabular-nums">
                                    − {formatMoney(selectedSettlement.amount)} {selectedSettlement.currency || 'KES'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Status</span>
                                <span className="font-bold uppercase text-gray-900">{selectedSettlement.status}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Channel</span>
                                <span className="font-semibold uppercase text-gray-900">{selectedSettlement.channel}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Destination</span>
                                <span className="font-mono font-semibold text-gray-900">
                                    {(() => {
                                        const d = typeof selectedSettlement.destination === 'string'
                                            ? JSON.parse(selectedSettlement.destination)
                                            : (selectedSettlement.destination || {});
                                        return d.phone || d.account_number || '—';
                                    })()}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-gray-500">Date</span>
                                <span className="font-medium text-gray-900">
                                    {new Date(selectedSettlement.created_at).toLocaleString('en-KE')}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setSelectedSettlement(null)}
                            className="w-full bg-gray-100 text-gray-800 py-3 rounded-2xl font-bold text-xs cursor-pointer hover:bg-gray-200 transition"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </MerchantLayout>
    );
}