import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const MPESA_LOGO = 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
    const [selectedSettlement, setSelectedSettlement] = useState(null);

    const availableBalance = Number(wallet.available_balance || 0);

    const withdrawForm = useForm({
        amount: '',
        channel: 'mpesa',
        phone: '',
        bank_name: '',
        account_number: '',
    });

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
                withdrawForm.reset();
                setIsWithdrawOpen(false);
            },
        });
    };

    return (
        <MerchantLayout title={`Payouts — ${merchant.name}`} merchant={merchant}>
            {/* Balance & Action Hero Card */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            Available for Payout
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-0.5">
                            {formatMoney(availableBalance)} <span className="text-sm font-bold text-[#E45C25]">KES</span>
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsWithdrawOpen(true)}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="bg-[#E45C25] hover:bg-[#CF501D] text-white font-bold text-xs sm:text-sm py-3.5 px-6 rounded-2xl transition cursor-pointer inline-flex items-center justify-center gap-2 active:scale-95 shadow-sm"
                    >
                        <RevolutSendIcon className="w-4 h-4" />
                        <span>Withdraw Funds</span>
                    </button>
                </div>

                {/* 3-Column Payout Metrics */}
                <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-gray-100 text-xs">
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Gross Paid</span>
                        <span className="font-bold text-gray-900 mt-0.5 block truncate">{formatMoney(wallet.gross_volume || 0)}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Settled Out</span>
                        <span className="font-bold text-gray-900 mt-0.5 block truncate">{formatMoney(wallet.total_withdrawn || 0)}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Fees ({merchant.fee_percent}%)</span>
                        <span className="font-bold text-gray-900 mt-0.5 block truncate">{formatMoney(wallet.total_fees || 0)}</span>
                    </div>
                </div>
            </section>

            {/* Settlement Channels Info Strip */}
            <section className="grid sm:grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3.5">
                    <div className="w-11 h-10 rounded-2xl bg-gray-50 border border-gray-100 p-1.5 flex items-center justify-center flex-shrink-0">
                        <img src={MPESA_LOGO} alt="M-Pesa" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div>
                        <p className="text-xs font-extrabold text-gray-900">M-Pesa B2C Payouts</p>
                        <p className="text-[11px] text-gray-500">Direct mobile money settlement · Min 100 KES</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3.5">
                    <div className="w-11 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-xs font-extrabold text-gray-900">Bank Transfer (EFT / PesaLink)</p>
                        <p className="text-[11px] text-gray-500">Settle directly into your business bank account</p>
                    </div>
                </div>
            </section>

            {/* Settlement History Feed */}
            <section className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
                <div className="p-4 sm:px-6 border-b border-gray-100 flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-gray-900 tracking-tight">Payout History</h2>
                    <span className="text-xs font-semibold text-gray-400">{settlements.length} requests</span>
                </div>

                {settlements.length === 0 ? (
                    <div className="p-12 text-center text-xs text-gray-500">
                        No withdrawal requests placed yet.
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {settlements.map((set) => {
                            const dest = typeof set.destination === 'string'
                                ? JSON.parse(set.destination)
                                : (set.destination || {});
                            const isBank = set.channel === 'bank';

                            return (
                                <div
                                    key={set.id}
                                    onClick={() => setSelectedSettlement(set)}
                                    className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition cursor-pointer"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        {isBank ? (
                                            <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                                </svg>
                                            </div>
                                        ) : (
                                            <div className="w-11 h-11 rounded-full bg-gray-50 border border-gray-100 p-2 flex items-center justify-center flex-shrink-0">
                                                <img src={MPESA_LOGO} alt="M-Pesa" className="max-h-full max-w-full object-contain" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                                                {set.reference}
                                            </p>
                                            <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                <span className="uppercase">{set.channel}</span> · {dest.phone || dest.account_number} ·{' '}
                                                {new Date(set.created_at).toLocaleDateString('en-KE', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right flex-shrink-0">
                                        <p className="font-bold text-xs sm:text-sm text-red-600">
                                            − {formatMoney(set.amount)} {set.currency || 'KES'}
                                        </p>
                                        <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full inline-block mt-0.5">
                                            {set.status}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* WITHDRAW MODAL */}
            {isWithdrawOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl">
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
                                        className={`w-full rounded-2xl px-4 py-3 text-sm font-mono border focus:outline-hidden ${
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
                                    {withdrawForm.errors.amount && (
                                        <p className="text-red-600 text-[11px] mt-1">{withdrawForm.errors.amount}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1.5 block">Payout Channel</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => withdrawForm.setData('channel', 'mpesa')}
                                            className={`p-3 rounded-2xl font-bold border transition cursor-pointer flex items-center justify-center gap-2 ${
                                                withdrawForm.data.channel === 'mpesa'
                                                    ? 'border-[#E45C25] bg-[#E45C25]/15 text-[#E45C25]'
                                                    : 'border-gray-200 bg-white text-gray-600'
                                            }`}
                                        >
                                            <img src={MPESA_LOGO} alt="M-Pesa" className="h-4 w-auto object-contain" />
                                            <span>B2C</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => withdrawForm.setData('channel', 'bank')}
                                            className={`p-3 rounded-2xl font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                                                withdrawForm.data.channel === 'bank'
                                                    ? 'border-[#E45C25] bg-[#E45C25]/15 text-[#E45C25]'
                                                    : 'border-gray-200 bg-white text-gray-600'
                                            }`}
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                            </svg>
                                            <span>Bank</span>
                                        </button>
                                    </div>
                                </div>

                                {withdrawForm.data.channel === 'mpesa' ? (
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">M-Pesa Phone</label>
                                        <input
                                            type="tel"
                                            value={withdrawForm.data.phone}
                                            onChange={(e) => withdrawForm.setData('phone', e.target.value)}
                                            placeholder="0712345678"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm font-mono focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <input
                                            type="text"
                                            value={withdrawForm.data.bank_name}
                                            onChange={(e) => withdrawForm.setData('bank_name', e.target.value)}
                                            placeholder="Bank Name (e.g. Equity Bank)"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                        <input
                                            type="text"
                                            value={withdrawForm.data.account_number}
                                            onChange={(e) => withdrawForm.setData('account_number', e.target.value)}
                                            placeholder="Account Number"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm font-mono focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={!canWithdraw || withdrawForm.processing}
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                    className="w-full bg-[#E45C25] text-white py-3.5 rounded-2xl font-bold text-sm hover:bg-[#CF501D] transition disabled:opacity-40 cursor-pointer active:scale-95"
                                >
                                    {withdrawForm.processing ? 'Submitting...' : 'Confirm Withdrawal'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* SETTLEMENT DETAIL RECEIPT MODAL */}
            {selectedSettlement && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl">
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
                                <span className="font-extrabold text-red-600">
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