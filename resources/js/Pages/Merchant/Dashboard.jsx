import { useMemo, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const isSessionExpired = (session) => {
    if (session.status !== 'pending') return false;
    if (session.expires_at) {
        return Date.now() > new Date(session.expires_at).getTime();
    }
    const createdAt = new Date(session.created_at).getTime();
    return Date.now() - createdAt > 30 * 60 * 1000;
};

export default function MerchantDashboard({ merchant, stats, wallet = {}, sessions = [] }) {
    const [transactionsOpen, setTransactionsOpen] = useState(true);
    const [statusFilter, setStatusFilter] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [search, setSearch] = useState('');
    const [showBalance, setShowBalance] = useState(true);
    const [selectedSession, setSelectedSession] = useState(null);
    const [refundTarget, setRefundTarget] = useState(null);
    const [refundReason, setRefundReason] = useState('');
    const [copiedId, setCopiedId] = useState(false);

    const availableBalance = Number(wallet.available_balance || 0);
    const cleanSlug = (merchant.slug || 'account').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const virtualAccountId = `EVP-${cleanSlug}`;

    const copyVirtualId = () => {
        navigator.clipboard?.writeText(virtualAccountId);
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 1800);
    };

    const sparklinePoints = useMemo(() => {
        const paid = sessions
            .filter((s) => s.status === 'paid')
            .slice(0, 8)
            .reverse()
            .map((s) => Number(s.amount || 0));

        if (paid.length < 2) {
            return { line: 'M0 38 L240 38', area: 'M0 38 L240 38 L240 48 L0 48 Z' };
        }

        const max = Math.max(...paid, 1);
        const min = Math.min(...paid, 0);
        const span = max - min || 1;
        const stepX = 240 / (paid.length - 1);

        const coords = paid.map((val, idx) => {
            const x = +(idx * stepX).toFixed(1);
            const y = +(40 - ((val - min) / span) * 30).toFixed(1);
            return [x, y];
        });

        let line = `M${coords[0][0]} ${coords[0][1]}`;
        for (let i = 1; i < coords.length; i++) {
            const prev = coords[i - 1];
            const curr = coords[i];
            const midX = +((prev[0] + curr[0]) / 2).toFixed(1);
            line += ` C${midX} ${prev[1]}, ${midX} ${curr[1]}, ${curr[0]} ${curr[1]}`;
        }

        const area = `${line} L240 48 L0 48 Z`;
        return { line, area };
    }, [sessions]);

    const filteredSessions = sessions.filter((s) => {
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;

        const q = search.trim().toLowerCase();
        if (!q) return true;

        return (
            s.merchant_reference?.toLowerCase().includes(q) ||
            s.token?.toLowerCase().includes(q) ||
            s.mpesa_receipt?.toLowerCase().includes(q) ||
            s.customer?.name?.toLowerCase().includes(q) ||
            s.customer?.phone?.toLowerCase().includes(q)
        );
    });

    const confirmRefund = (e) => {
        e.preventDefault();
        if (!refundTarget) return;

        router.post(
            `/merchant/sessions/${refundTarget.id}/refund`,
            { reason: refundReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRefundTarget(null);
                    setSelectedSession(null);
                    setRefundReason('');
                },
            }
        );
    };

    const exportCsv = () => {
        const rows = [
            ['Reference', 'Token', 'Customer', 'Phone', 'Amount', 'Currency', 'Method', 'Receipt', 'Status', 'Date'],
            ...filteredSessions.map((s) => [
                s.merchant_reference || '',
                s.token || '',
                s.customer?.name || '',
                s.customer?.phone || '',
                s.amount,
                s.currency || 'KES',
                s.payment_method || '',
                s.mpesa_receipt || '',
                isSessionExpired(s) ? 'expired' : s.status,
                s.created_at,
            ]),
        ];

        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${cleanSlug.toLowerCase()}-transactions.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <MerchantLayout title={`${merchant.name} — Evopay Wallet`} merchant={merchant}>
            {/* VIRTUAL CARD + LEDGER SUMMARY */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Evopay Virtual Card with Transparent Logo */}
                <div className="lg:col-span-7 bg-[#14171D] text-white rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden border border-gray-800">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <span className="text-[11px] font-medium text-gray-400 block">
                                Virtual Account
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-gray-200 truncate">
                                    {virtualAccountId}
                                </span>
                                <button
                                    type="button"
                                    onClick={copyVirtualId}
                                    className="p-1 rounded-md text-gray-400 hover:text-[#E45C25] hover:bg-white/10 transition cursor-pointer flex-shrink-0"
                                    title="Copy Virtual Account ID"
                                    aria-label="Copy Virtual Account ID"
                                >
                                    {copiedId ? (
                                        <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                        </svg>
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

                    {/* Real Activity Sparkline */}
                    <div className="my-3 h-12 w-full">
                        <svg viewBox="0 0 240 48" preserveAspectRatio="none" className="w-full h-full">
                            <defs>
                                <linearGradient id="evopayCardChart" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
                                </linearGradient>
                            </defs>
                            <path d={sparklinePoints.area} fill="url(#evopayCardChart)" />
                            <path d={sparklinePoints.line} fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.6" />
                        </svg>
                    </div>

                    {/* Available Balance + Eye Toggle */}
                    <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <span className="text-[11px] text-gray-400 block">
                                Available Balance
                            </span>
                            <div className="flex items-center gap-2.5 mt-0.5">
                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
                                    {showBalance ? `${formatMoney(availableBalance)} KES` : '•••••• KES'}
                                </h1>

                                <button
                                    type="button"
                                    onClick={() => setShowBalance((v) => !v)}
                                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 transition cursor-pointer flex-shrink-0"
                                    title={showBalance ? 'Hide balance' : 'Check balance'}
                                    aria-label={showBalance ? 'Hide balance' : 'Check balance'}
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

                        <span className="bg-white text-gray-900 text-[10px] font-bold px-3 py-1 rounded-full flex-shrink-0">
                            Primary
                        </span>
                    </div>
                </div>

                {/* Banking Ledger Summary */}
                <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                <svg className="w-3.5 h-3.5 text-[#E45C25]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                                </svg>
                                <span>Wallet Ledger</span>
                            </span>
                            <span className="text-[11px] font-semibold text-gray-500">
                                {stats.paid_count || 0} paid txns
                            </span>
                        </div>

                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Gross Collected</span>
                            <span className="font-bold text-gray-900">
                                {showBalance ? `${formatMoney(wallet.gross_volume || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Fees ({merchant.fee_percent}%)</span>
                            <span className="font-semibold text-gray-700">
                                {showBalance ? `− ${formatMoney(wallet.total_fees || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-gray-100">
                            <span className="text-gray-500">Withdrawn</span>
                            <span className="font-semibold text-gray-700">
                                {showBalance ? `− ${formatMoney(wallet.total_withdrawn || 0)} KES` : '••••••'}
                            </span>
                        </div>
                        <div className="flex justify-between py-1">
                            <span className="text-gray-500">Refunded</span>
                            <span className="font-semibold text-purple-700">
                                {showBalance ? `− ${formatMoney(wallet.total_refunded || 0)} KES` : '••••••'}
                            </span>
                        </div>
                    </div>

                    <Link
                        href="/merchant/payouts"
                        className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white font-bold text-xs py-3 px-4 rounded-2xl transition flex items-center justify-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                        </svg>
                        <span>Withdraw to M-Pesa / Bank</span>
                    </Link>
                </div>
            </section>

            {/* 3-BUTTON FINTECH ACTION TILES (Withdraw, Pay Link, Support) */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <Link
                    href="/merchant/payouts"
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-[#E45C25]/10 text-[#E45C25] flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                        </svg>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Withdraw</span>
                </Link>

                <Link
                    href="/merchant/links"
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                        </svg>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Pay Link</span>
                </Link>

                <Link
                    href="/merchant/profile"
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
                        </svg>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Support</span>
                </Link>
            </section>

            {/* COLLAPSIBLE TRANSACTIONS FEED */}
            <section className="bg-white rounded-3xl border border-gray-200 overflow-hidden">
                <div className="p-4 sm:px-6 border-b border-gray-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => setTransactionsOpen((v) => !v)}
                            className="flex items-center gap-2 text-left cursor-pointer"
                        >
                            <h2 className="text-base font-extrabold text-gray-900">Transactions</h2>
                            <span className="text-xs font-semibold text-gray-400">
                                ({filteredSessions.length})
                            </span>
                            <svg
                                className={`w-4 h-4 text-gray-500 transition-transform ${transactionsOpen ? 'rotate-180' : ''}`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                            </svg>
                        </button>

                        {transactionsOpen && (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={exportCsv}
                                    disabled={filteredSessions.length === 0}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 transition cursor-pointer"
                                >
                                    <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                    </svg>
                                    <span>CSV</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowFilters((v) => !v)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                                        showFilters || statusFilter !== 'all' || search
                                            ? 'border-[#E45C25] text-[#E45C25] bg-[#E45C25]/5'
                                            : 'border-gray-200 text-gray-700 bg-white hover:bg-gray-50'
                                    }`}
                                >
                                    <span>Filters</span>
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4.5h18M6 12h12m-9 7.5h6" />
                                    </svg>
                                </button>
                            </div>
                        )}
                    </div>

                    {transactionsOpen && showFilters && (
                        <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex flex-wrap gap-1.5">
                                {['all', 'paid', 'pending', 'refunded', 'failed'].map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setStatusFilter(tab)}
                                        className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize transition cursor-pointer ${
                                            statusFilter === tab
                                                ? 'bg-gray-900 text-white'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search receipt, ref, phone..."
                                className="w-full sm:w-60 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E45C25]"
                            />
                        </div>
                    )}
                </div>

                {transactionsOpen && (
                    filteredSessions.length === 0 ? (
                        <div className="p-10 text-center text-xs text-gray-500">
                            No transactions match your filter.
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filteredSessions.map((s) => {
                                const isPaid = s.status === 'paid';
                                const isRefunded = s.status === 'refunded';
                                const isMpesa = s.payment_method === 'mpesa';
                                const expired = isSessionExpired(s);

                                return (
                                    <div
                                        key={s.id}
                                        onClick={() => setSelectedSession(s)}
                                        className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                                                isPaid
                                                    ? 'bg-emerald-50 text-emerald-600'
                                                    : isRefunded
                                                        ? 'bg-purple-50 text-purple-600'
                                                        : expired
                                                            ? 'bg-gray-100 text-gray-400'
                                                            : 'bg-amber-50 text-amber-600'
                                            }`}>
                                                {isRefunded ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
                                                    </svg>
                                                ) : isPaid && isMpesa ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
                                                    </svg>
                                                ) : isPaid ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <p className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                                                    {s.customer?.name || s.metadata?.title || s.merchant_reference}
                                                </p>
                                                <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                    {new Date(s.created_at).toLocaleDateString('en-KE', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                    })}{' '}
                                                    |{' '}
                                                    {new Date(s.created_at).toLocaleTimeString('en-KE', {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                    {s.mpesa_receipt ? ` · ${s.mpesa_receipt}` : ''}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p
                                                className={`font-bold text-xs sm:text-sm ${
                                                    isPaid
                                                        ? 'text-emerald-600'
                                                        : isRefunded
                                                            ? 'text-purple-600'
                                                            : expired
                                                                ? 'text-gray-400'
                                                                : 'text-gray-900'
                                                }`}
                                            >
                                                {isPaid ? `+ ${formatMoney(s.amount)}` : isRefunded ? `− ${formatMoney(s.amount)}` : formatMoney(s.amount)} {s.currency || 'KES'}
                                            </p>

                                            <div className="flex items-center justify-end gap-2 mt-0.5">
                                                <span className="text-[10px] font-medium text-gray-400 capitalize">
                                                    {expired ? 'Expired' : s.status}
                                                </span>
                                                {isPaid && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setRefundTarget(s);
                                                        }}
                                                        className="text-[11px] font-semibold text-[#E45C25] hover:underline cursor-pointer"
                                                    >
                                                        Refund
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}
            </section>

            {/* TRANSACTION DETAIL MODAL */}
            {selectedSession && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-2xl max-w-sm w-full space-y-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-bold text-base text-gray-900">Transaction Receipt</h4>
                                <p className="text-xs font-mono text-gray-500">{selectedSession.merchant_reference}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSession(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Amount</span>
                                <span className="font-extrabold text-gray-900">
                                    {formatMoney(selectedSession.amount)} {selectedSession.currency || 'KES'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Status</span>
                                <span className="font-bold uppercase text-gray-900">
                                    {isSessionExpired(selectedSession) ? 'expired' : selectedSession.status}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Customer</span>
                                <span className="font-semibold text-gray-900">{selectedSession.customer?.name || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Phone / Email</span>
                                <span className="font-medium text-gray-900">
                                    {selectedSession.customer?.phone || selectedSession.customer?.email || '—'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Channel</span>
                                <span className="font-semibold uppercase text-gray-900">{selectedSession.payment_method || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Receipt</span>
                                <span className="font-mono font-semibold text-emerald-700">{selectedSession.mpesa_receipt || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 gap-3">
                                <span className="text-gray-500 flex-shrink-0">Session Token</span>
                                <span className="font-mono text-gray-600 truncate">{selectedSession.token}</span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                            {selectedSession.status === 'paid' && (
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(selectedSession)}
                                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl font-bold text-xs transition cursor-pointer"
                                >
                                    Issue Refund
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedSession(null)}
                                className="flex-1 bg-gray-100 text-gray-800 py-2.5 rounded-xl font-bold text-xs cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* REFUND MODAL */}
            {refundTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-2xl max-w-sm w-full space-y-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-bold text-base text-gray-900">Issue Refund</h4>
                                <p className="text-xs text-gray-500">Ref: {refundTarget.merchant_reference}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRefundTarget(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={confirmRefund} className="space-y-4 text-xs">
                            <p className="text-gray-600 leading-relaxed">
                                You are about to refund{' '}
                                <strong className="text-gray-900">{formatMoney(refundTarget.amount)} KES</strong>. This will deduct from your available balance and dispatch a signed webhook.
                            </p>

                            <input
                                type="text"
                                value={refundReason}
                                onChange={(e) => setRefundReason(e.target.value)}
                                placeholder="Reason (e.g. Order cancellation)"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                            />

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-bold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="w-2/3 bg-purple-600 text-white py-2.5 rounded-xl font-bold hover:bg-purple-700 transition cursor-pointer"
                                >
                                    Process Refund
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </MerchantLayout>
    );
}