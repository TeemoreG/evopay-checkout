import { Link } from '@inertiajs/react';

export const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const PAYMENT_LOGOS = {
    mpesa: {
        src: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png',
        alt: 'M-Pesa',
    },
    card: {
        src: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000459/visa_mx9x3z.jpg',
        alt: 'Visa / Mastercard',
    },
    airtel: {
        src: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000336/Airtel-Money-Logo_zhsldw.png',
        alt: 'Airtel Money',
    },
};

export const resolvePaymentLogo = (method) => {
    const m = (method || '').toLowerCase().trim();
    if (!m) return null;
    if (m.includes('mpesa') || m.includes('m-pesa')) return PAYMENT_LOGOS.mpesa;
    if (m.includes('airtel')) return PAYMENT_LOGOS.airtel;
    if (m.includes('card') || m.includes('visa') || m.includes('mastercard') || m.includes('mpgs')) return PAYMENT_LOGOS.card;
    return null;
};

export function PayLinkIllustration({ className = 'w-11 h-11', gradId = 'evopayDashPayLinkGrad' }) {
    return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <defs>
                <linearGradient id={gradId} x1="7" y1="22" x2="38" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E45C25" />
                    <stop offset="100%" stopColor="#F48356" />
                </linearGradient>
            </defs>
            <circle cx="34" cy="30" r="24" fill="#FFF1EB" />
            <rect x="27" y="10" width="24" height="44" rx="5" fill="#14171D" />
            <rect x="29.5" y="12.5" width="19" height="39" rx="3.2" fill="#F8FAFC" />
            <rect x="35.5" y="14.5" width="7" height="1.8" rx="0.9" fill="#14171D" />
            <rect x="7" y="22" width="31" height="20" rx="3.5" fill={`url(#${gradId})`} />
            <rect x="7" y="26.5" width="31" height="4" fill="#14171D" fillOpacity="0.9" />
            <rect x="10.5" y="34" width="11" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.95" />
            <circle cx="41" cy="39" r="10.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
            <path d="M39.5 36.2h-2.3a2.8 2.8 0 000 5.6h2.3" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M42.5 36.2h2.3a2.8 2.8 0 010 5.6h-2.3" stroke="#14171D" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M38.5 39h5" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
    );
}

export function RevolutSendIcon({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 3L3 10.5l7.5 3L13.5 21L21 3z" />
            <path d="M21 3l-10.5 10.5" />
        </svg>
    );
}

export function RevolutReceiveIcon({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21L21 13.5l-7.5-3L10.5 3L3 21z" />
            <path d="M3 21l10.5-10.5" />
        </svg>
    );
}

export default function WalletOverview({
    merchant,
    stats,
    wallet = {},
    virtualAccountId,
    copiedId,
    onCopyVirtualId,
    sparklinePoints,
    showBalance,
    onToggleBalance,
    pulseMetrics,
}) {
    const availableBalance = Number(wallet.available_balance || 0);

    return (
        <>
            {/* VIRTUAL CARD + LEDGER SUMMARY */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-7 bg-gradient-to-br from-[#1B1F27] via-[#14171D] to-[#0D1015] text-white rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden border border-gray-800 shadow-[0_14px_34px_-12px_rgba(20,23,29,0.55)]">
                    <div className="pointer-events-none absolute -top-24 -right-16 w-60 h-60 rounded-full bg-[#E45C25]/20 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-24 -left-16 w-52 h-52 rounded-full bg-emerald-500/10 blur-3xl" />

                    <div className="relative flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex w-7 h-5 rounded-md bg-gradient-to-br from-amber-200/80 to-amber-400/50 border border-amber-100/30 items-center justify-center">
                                    <span className="w-3.5 h-2.5 border border-amber-900/40 rounded-[2px]" />
                                </span>
                                <span className="text-[11px] font-medium text-gray-400">
                                    Virtual Account
                                </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1.5">
                                <span className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-gray-100 truncate">
                                    {virtualAccountId}
                                </span>
                                <button
                                    type="button"
                                    onClick={onCopyVirtualId}
                                    className="p-1 rounded-md text-gray-400 hover:text-[#E45C25] hover:bg-white/10 transition cursor-pointer flex-shrink-0"
                                    title="Copy Virtual Account ID"
                                >
                                    {copiedId ? (
                                        <span className="text-[10px] font-bold text-emerald-400 px-1">Copied</span>
                                    ) : (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>

                        <img
                            src="/images/Transparent%20logo.png"
                            alt="Evopay"
                            className="h-7 sm:h-8 w-auto object-contain flex-shrink-0"
                        />
                    </div>

                    <div className="relative my-3 h-12 w-full">
                        <svg viewBox="0 0 240 48" preserveAspectRatio="none" className="w-full h-full">
                            <defs>
                                <linearGradient id="evopayCardChart" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
                                </linearGradient>
                            </defs>
                            <path d={sparklinePoints.area} fill="url(#evopayCardChart)" />
                            <path d={sparklinePoints.line} fill="none" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.7" />
                        </svg>
                    </div>

                    <div className="relative flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <span className="text-[11px] text-gray-400 block">
                                Available Balance
                            </span>
                            <div className="flex items-center gap-2.5 mt-0.5">
                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate tabular-nums">
                                    {showBalance ? `${formatMoney(availableBalance)} KES` : '•••••• KES'}
                                </h1>

                                <button
                                    type="button"
                                    onClick={onToggleBalance}
                                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 transition cursor-pointer flex-shrink-0"
                                    title={showBalance ? 'Hide balance' : 'Check balance'}
                                >
                                    {showBalance ? (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                                        </svg>
                                    ) : (
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 bg-white/95 text-gray-900 text-[10px] font-bold px-3 py-1 rounded-full flex-shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Primary
                        </span>
                    </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200/90 p-5 flex flex-col justify-between gap-4 shadow-xs">
                    <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                <svg className="w-3.5 h-3.5 text-[#E45C25]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                                </svg>
                                <span>Wallet Ledger</span>
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                                {stats.paid_count || 0} paid txns
                            </span>
                        </div>

                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Gross Collected</span>
                            <span className="font-bold text-gray-900 tabular-nums">
                                {showBalance ? `${formatMoney(wallet.gross_volume || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Fees ({merchant.fee_percent}%)</span>
                            <span className="font-semibold text-gray-700 tabular-nums">
                                {showBalance ? `− ${formatMoney(wallet.total_fees || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Withdrawn</span>
                            <span className="font-semibold text-gray-700 tabular-nums">
                                {showBalance ? `− ${formatMoney(wallet.total_withdrawn || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1">
                            <span className="text-gray-500">Refunded</span>
                            <span className="font-semibold text-purple-700 tabular-nums">
                                {showBalance ? `− ${formatMoney(wallet.total_refunded || 0)} KES` : '••••••'}
                            </span>
                        </div>
                    </div>

                    <Link
                        href="/merchant/payouts"
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="w-full bg-gradient-to-r from-[#E45C25] to-[#D44E18] hover:brightness-105 text-white font-bold text-xs py-3.5 px-4 rounded-2xl transition flex items-center justify-center gap-2 active:scale-95 shadow-[0_6px_16px_-4px_rgba(228,92,37,0.45)]"
                    >
                        <RevolutSendIcon className="w-4 h-4" />
                        <span>Withdraw to M-Pesa / Bank</span>
                    </Link>
                </div>
            </section>

            {/* ACTION TILES */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <Link
                    href="/merchant/payouts"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2.5 transition active:scale-95 shadow-xs group"
                >
                    <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#E45C25] group-hover:bg-[#E45C25] group-hover:text-white flex items-center justify-center transition">
                        <RevolutSendIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Withdraw</span>
                </Link>

                <Link
                    href="/merchant/links"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2.5 transition active:scale-95 shadow-xs"
                >
                    <div className="w-11 h-11 flex items-center justify-center">
                        <PayLinkIllustration className="w-11 h-11" gradId="evopayDashPayLinkGrad" />
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Pay Link</span>
                </Link>

                <Link
                    href="/merchant/profile"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2.5 transition active:scale-95 shadow-xs group"
                >
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white flex items-center justify-center transition">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
                        </svg>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Support</span>
                </Link>
            </section>

            {/* BUSINESS PULSE STRIP */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500/80" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mt-0.5">
                        Collected Today
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-emerald-600 mt-1 truncate tabular-nums">
                        {showBalance ? `+ ${formatMoney(pulseMetrics.todayTotal)}` : '••••••'}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-amber-400/80" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mt-0.5">
                        Pending Inflow
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-amber-600 mt-1 truncate tabular-nums">
                        {showBalance ? `${formatMoney(pulseMetrics.pendingTotal)}` : '••••••'}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1 bg-slate-800/80" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mt-0.5">
                        Conversion
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-gray-900 mt-1 tabular-nums">
                        {pulseMetrics.successRate}%
                        <span className="text-[10px] font-medium text-gray-400 ml-1">paid</span>
                    </p>
                </div>
            </section>
        </>
    );
}