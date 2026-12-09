import { useEffect, useMemo, useState } from 'react';
import MerchantLayout from '../../Layouts/MerchantLayout';
import WalletOverview, {
    PayLinkIllustration,
    RevolutReceiveIcon,
    RevolutSendIcon,
    formatMoney,
    resolvePaymentLogo,
} from '../../Components/Merchant/WalletOverview';
import TransactionDetailModal from '../../Components/Merchant/TransactionDetailModal';

const toLocalYmd = (input) => {
    if (!input) return '';
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

const isSessionExpired = (session) => {
    if (!session || session.status !== 'pending') return false;
    if (session.expires_at) {
        return Date.now() > new Date(session.expires_at).getTime();
    }
    const createdAt = new Date(session.created_at).getTime();
    return Date.now() - createdAt > 30 * 60 * 1000;
};

const getDateGroupLabel = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const itemDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((todayStart - itemDay) / 86400000);

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatRevolutDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const itemDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((todayStart - itemDay) / 86400000);
    const timeStr = d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });

    if (diffDays === 0) return `Today · ${timeStr}`;
    if (diffDays === 1) return `Yesterday · ${timeStr}`;
    return `${d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })} · ${timeStr}`;
};

export default function MerchantDashboard({ merchant, stats, wallet = {}, sessions = [], settlements = [] }) {
    const [transactionsOpen, setTransactionsOpen] = useState(true);
    const [statusFilter, setStatusFilter] = useState('settled');
    const [showFilters, setShowFilters] = useState(false);
    const [search, setSearch] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [showBalance, setShowBalance] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);
    const [copiedId, setCopiedId] = useState(false);
    const [copiedLinkUid, setCopiedLinkUid] = useState(null);

    const cleanSlug = (merchant.slug || 'account').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const virtualAccountId = `EVP-${cleanSlug}`;

    const welcomeStorageKey = `evopay_welcome_seen_${cleanSlug}`;
    const [showWelcome, setShowWelcome] = useState(() => {
        try {
            return sessionStorage.getItem(welcomeStorageKey) !== '1';
        } catch {
            return true;
        }
    });
    const [welcomeVisible, setWelcomeVisible] = useState(true);

    useEffect(() => {
        if (!showWelcome) return;

        const fadeTimer = setTimeout(() => {
            setWelcomeVisible(false);
            try {
                sessionStorage.setItem(welcomeStorageKey, '1');
            } catch {}
        }, 10000);

        const removeTimer = setTimeout(() => {
            setShowWelcome(false);
        }, 10550);

        return () => {
            clearTimeout(fadeTimer);
            clearTimeout(removeTimer);
        };
    }, [showWelcome, welcomeStorageKey]);

    const copyVirtualId = () => {
        navigator.clipboard?.writeText(virtualAccountId);
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 1800);
    };

    const copyCheckoutLink = (uid, url) => {
        if (!url) return;
        navigator.clipboard?.writeText(url);
        setCopiedLinkUid(uid);
        setTimeout(() => setCopiedLinkUid(null), 1800);
    };

    const applyDatePreset = (preset) => {
        const now = new Date();
        const today = toLocalYmd(now);

        if (preset === 'today') {
            setDateFrom(today);
            setDateTo(today);
        } else if (preset === '7d') {
            const start = new Date(now);
            start.setDate(start.getDate() - 6);
            setDateFrom(toLocalYmd(start));
            setDateTo(today);
        } else if (preset === 'month') {
            const start = new Date(now.getFullYear(), now.getMonth(), 1);
            setDateFrom(toLocalYmd(start));
            setDateTo(today);
        } else {
            setDateFrom('');
            setDateTo('');
            setSearch('');
        }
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

    const unifiedFeed = useMemo(() => {
        const sessionItems = sessions.map((s) => {
            const expired = isSessionExpired(s);
            const effectiveStatus = expired ? 'expired' : s.status;
            const isPaymentLink = s.metadata?.source === 'payment_link';
            const kind = s.status === 'paid' ? 'money_in' : effectiveStatus;

            return {
                uid: `ses-${s.id}`,
                recordType: 'session',
                isPaymentLink,
                kind,
                id: s.id,
                title: s.customer?.name || s.metadata?.title || s.merchant_reference,
                reference: s.merchant_reference,
                amount: Number(s.amount || 0),
                currency: s.currency || 'KES',
                status: effectiveStatus,
                mpesa_receipt: s.mpesa_receipt,
                payment_method: s.payment_method,
                checkout_url: s.checkout_url,
                created_at: s.created_at,
                ymd: toLocalYmd(s.created_at),
                raw: s,
            };
        });

        const settlementItems = settlements.map((st) => {
            const dest = st.destination || {};
            const target = dest.phone || dest.account_number || '';
            const channelLabel = st.channel === 'bank' ? 'Bank Transfer' : 'M-Pesa B2C';

            return {
                uid: `set-${st.id}`,
                recordType: 'withdrawal',
                isPaymentLink: false,
                kind: 'withdraw',
                id: st.id,
                title: `Withdraw · ${channelLabel}`,
                reference: st.reference,
                amount: Number(st.amount || 0),
                currency: st.currency || 'KES',
                status: st.status,
                destinationLabel: target,
                channel: st.channel,
                created_at: st.created_at,
                ymd: toLocalYmd(st.created_at),
                raw: st,
            };
        });

        return [...sessionItems, ...settlementItems].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }, [sessions, settlements]);

    const pulseMetrics = useMemo(() => {
        let todayTotal = 0;
        let pendingTotal = 0;

        unifiedFeed.forEach((item) => {
            if (item.kind === 'money_in' && getDateGroupLabel(item.created_at) === 'Today') {
                todayTotal += item.amount;
            }
            if (item.recordType === 'session' && item.status === 'pending') {
                pendingTotal += item.amount;
            }
        });

        const totalCount = Number(stats.total_count || 0);
        const paidCount = Number(stats.paid_count || 0);
        const successRate = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

        return { todayTotal, pendingTotal, successRate };
    }, [unifiedFeed, stats]);

    const filteredFeed = unifiedFeed.filter((item) => {
        if (statusFilter === 'settled') {
            if (!['money_in', 'withdraw', 'refunded'].includes(item.kind)) return false;
        } else if (statusFilter === 'withdraw' && item.kind !== 'withdraw') {
            return false;
        } else if (statusFilter === 'refunded' && item.kind !== 'refunded') {
            return false;
        } else if (statusFilter === 'failed' && item.kind !== 'failed') {
            return false;
        } else if (statusFilter === 'pending' && !['pending', 'expired'].includes(item.status)) {
            return false;
        }

        if (dateFrom && item.ymd && item.ymd < dateFrom) return false;
        if (dateTo && item.ymd && item.ymd > dateTo) return false;

        const q = search.trim().toLowerCase();
        if (!q) return true;

        return (
            item.title?.toLowerCase().includes(q) ||
            item.reference?.toLowerCase().includes(q) ||
            item.mpesa_receipt?.toLowerCase().includes(q) ||
            item.destinationLabel?.toLowerCase().includes(q) ||
            item.raw?.token?.toLowerCase().includes(q) ||
            item.raw?.customer?.phone?.toLowerCase().includes(q)
        );
    });

    const groupedFeed = useMemo(() => {
        const groups = [];
        filteredFeed.forEach((item) => {
            const label = getDateGroupLabel(item.created_at);
            const last = groups[groups.length - 1];
            if (!last || last.label !== label) {
                groups.push({ label, items: [item] });
            } else {
                last.items.push(item);
            }
        });
        return groups;
    }, [filteredFeed]);

    const exportCsv = () => {
        const rows = [
            ['Type', 'Title', 'Reference', 'Amount', 'Currency', 'Channel / Method', 'Receipt / Destination', 'Status', 'Date'],
            ...filteredFeed.map((item) => [
                item.kind === 'money_in' ? 'Money In' : item.kind === 'withdraw' ? 'Withdraw' : item.kind,
                item.title || '',
                item.reference || '',
                item.amount,
                item.currency,
                item.payment_method || item.channel || '',
                item.mpesa_receipt || item.destinationLabel || '',
                item.status,
                item.created_at,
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

    const hasActiveFilter = Boolean(search || dateFrom || dateTo);

    return (
        <MerchantLayout title={`${merchant.name} — Evopay Wallet`} merchant={merchant}>
            {/* CLEAN MOBILE GREETING HEADER (auto-hides smoothly after login) */}
            {showWelcome && (
                <section
                    className={`px-1 overflow-hidden transition-all duration-500 ease-out ${
                        welcomeVisible
                            ? 'max-h-20 opacity-100 translate-y-0 mb-0'
                            : 'max-h-0 opacity-0 -translate-y-2 -mb-5 sm:-mb-6 pointer-events-none'
                    }`}
                >
                    <p className="text-[11px] font-semibold text-gray-500">Welcome back</p>
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 truncate tracking-tight">
                        {merchant.name}
                    </h2>
                </section>
            )}

            <WalletOverview
                merchant={merchant}
                stats={stats}
                wallet={wallet}
                virtualAccountId={virtualAccountId}
                copiedId={copiedId}
                onCopyVirtualId={copyVirtualId}
                sparklinePoints={sparklinePoints}
                showBalance={showBalance}
                onToggleBalance={() => setShowBalance((v) => !v)}
                pulseMetrics={pulseMetrics}
            />

            {/* TRANSACTIONS FEED */}
            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-3">
                        <h2 className="text-base sm:text-lg font-extrabold text-gray-900 tracking-tight">
                            Transactions
                        </h2>

                        {/* Mobile-App Pill Toggle Switch */}
                        <button
                            type="button"
                            role="switch"
                            aria-checked={transactionsOpen}
                            onClick={() => setTransactionsOpen((v) => !v)}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="inline-flex items-center gap-2 cursor-pointer select-none group"
                            title={transactionsOpen ? 'Hide transactions' : 'Show transactions'}
                        >
                            <span
                                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ${
                                    transactionsOpen
                                        ? 'bg-[#E45C25] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
                                        : 'bg-gray-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-200 ease-in-out ${
                                        transactionsOpen ? 'translate-x-[22px]' : 'translate-x-[2px]'
                                    }`}
                                />
                            </span>
                            <span className="text-[11px] font-bold text-gray-500 group-hover:text-gray-800 transition">
                                {transactionsOpen ? 'On' : 'Off'}
                            </span>
                        </button>
                    </div>

                    {transactionsOpen && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={exportCsv}
                                disabled={filteredFeed.length === 0}
                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-gray-200 text-xs font-bold text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 transition cursor-pointer shadow-2xs active:scale-95"
                                title="Export CSV"
                            >
                                <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                </svg>
                                <span>CSV</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowFilters((v) => !v)}
                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer shadow-2xs active:scale-95 ${
                                    showFilters || hasActiveFilter
                                        ? 'border-[#14171D] bg-[#14171D] text-white'
                                        : 'border-gray-200 text-gray-800 bg-white hover:bg-gray-50'
                                }`}
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                </svg>
                                <span>Filter{hasActiveFilter ? ' •' : ''}</span>
                            </button>
                        </div>
                    )}
                </div>

                {!transactionsOpen && (
                    <div className="bg-white rounded-3xl border border-dashed border-gray-200 px-5 py-6 text-center text-xs text-gray-400">
                        Transaction feed is hidden. Flip the switch above to view activity.
                    </div>
                )}

                {transactionsOpen && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 px-0.5">
                        {[
                            { key: 'settled', label: 'Successful' },
                            { key: 'withdraw', label: 'Withdraw' },
                            { key: 'refunded', label: 'Refunded' },
                            { key: 'failed', label: 'Failed' },
                            { key: 'pending', label: 'Pending / Expired' },
                            { key: 'all', label: 'All' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setStatusFilter(tab.key)}
                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer active:scale-95 ${
                                    statusFilter === tab.key
                                        ? 'bg-[#14171D] text-white shadow-xs'
                                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* SEARCH & DATE FILTER PANEL */}
                {transactionsOpen && showFilters && (
                    <div className="bg-white rounded-3xl border border-gray-200 p-4 shadow-xs space-y-3">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search customer, M-Pesa receipt, ref..."
                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E45C25]"
                        />

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 px-1">
                                    From Date
                                </label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    max={dateTo || undefined}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 px-1">
                                    To Date
                                </label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    min={dateFrom || undefined}
                                    onChange={(e) => setDateTo(e.target.value)}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E45C25]"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                    { key: 'today', label: 'Today' },
                                    { key: '7d', label: '7 Days' },
                                    { key: 'month', label: 'This Month' },
                                ].map((preset) => (
                                    <button
                                        key={preset.key}
                                        type="button"
                                        onClick={() => applyDatePreset(preset.key)}
                                        className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold transition cursor-pointer"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>

                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={() => applyDatePreset('clear')}
                                    className="text-[11px] font-bold text-[#E45C25] hover:underline cursor-pointer px-1"
                                >
                                    Clear Filters
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* SINGLE UNIFIED TRANSACTIONS CARD */}
                {transactionsOpen && (
                    groupedFeed.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center text-xs text-gray-500 shadow-xs">
                            No transactions match this filter.
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden divide-y divide-gray-100">
                            {groupedFeed.map((group) => (
                                <div key={group.label}>
                                    <div className="bg-gray-50/90 px-4 sm:px-5 py-2 border-b border-gray-100">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                            {group.label}
                                        </p>
                                    </div>

                                    <div className="divide-y divide-gray-100">
                                        {group.items.map((item) => {
                                            const isMoneyIn = item.kind === 'money_in';
                                            const isWithdraw = item.kind === 'withdraw';
                                            const isRefunded = item.kind === 'refunded';
                                            const isExpired = item.kind === 'expired';
                                            const isFailed = item.kind === 'failed';
                                            const isPendingPayLink = item.isPaymentLink && item.status === 'pending';

                                            const paymentLogo = resolvePaymentLogo(
                                                item.payment_method || item.channel || item.raw?.metadata?.payment_method
                                            );

                                            const subtitleLabel = isMoneyIn
                                                ? 'Money In'
                                                : isWithdraw
                                                    ? `Withdraw (${item.status})`
                                                    : isRefunded
                                                        ? 'Refunded'
                                                        : isFailed
                                                            ? 'Failed'
                                                            : item.isPaymentLink
                                                                ? `Pay Link · ${isExpired ? 'Expired' : 'Pending'}`
                                                                : isExpired
                                                                    ? 'Expired'
                                                                    : 'Pending';

                                            return (
                                                <div
                                                    key={item.uid}
                                                    onClick={() => setSelectedItem(item)}
                                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                                    className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50 active:bg-gray-100 transition cursor-pointer group ${
                                                        isExpired ? 'opacity-70' : ''
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        {paymentLogo ? (
                                                            <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 p-1.5 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                                                <img
                                                                    src={paymentLogo.src}
                                                                    alt={paymentLogo.alt}
                                                                    className={`w-full h-full object-contain ${isExpired ? 'opacity-65' : ''}`}
                                                                />
                                                            </div>
                                                        ) : item.isPaymentLink ? (
                                                            <div className="w-10 h-10 rounded-xl bg-[#FFF8F5] border border-[#E45C25]/20 p-1 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                                                <PayLinkIllustration
                                                                    className={`w-full h-full ${isExpired ? 'opacity-60' : ''}`}
                                                                    gradId={`evopayTxnPayLink-${item.id}`}
                                                                />
                                                            </div>
                                                        ) : isWithdraw && item.channel === 'bank' ? (
                                                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.85" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                                                                </svg>
                                                            </div>
                                                        ) : (
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                                                isMoneyIn
                                                                    ? 'bg-emerald-50 text-emerald-600'
                                                                    : isWithdraw || isFailed
                                                                        ? 'bg-red-50 text-red-600'
                                                                        : isRefunded
                                                                            ? 'bg-purple-50 text-purple-600'
                                                                            : isExpired
                                                                                ? 'bg-gray-100 text-gray-400'
                                                                                : 'bg-amber-50 text-amber-600'
                                                            }`}>
                                                                {isMoneyIn ? (
                                                                    <RevolutReceiveIcon className="w-5 h-5" />
                                                                ) : isWithdraw || isRefunded ? (
                                                                    <RevolutSendIcon className="w-5 h-5" />
                                                                ) : (
                                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.85" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                )}
                                                            </div>
                                                        )}

                                                        <div className="min-w-0">
                                                            <p className="font-bold text-[13px] text-gray-900 truncate">
                                                                {item.title}
                                                            </p>
                                                            <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                                {subtitleLabel} · {formatRevolutDate(item.created_at)}
                                                                {item.mpesa_receipt ? ` · ${item.mpesa_receipt}` : ''}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                        <div className="text-right">
                                                            <p
                                                                className={`font-extrabold text-[13px] sm:text-sm tabular-nums ${
                                                                    isMoneyIn
                                                                        ? 'text-emerald-600'
                                                                        : isWithdraw || isFailed
                                                                            ? 'text-red-600'
                                                                            : isRefunded
                                                                                ? 'text-purple-600'
                                                                                : isExpired
                                                                                    ? 'text-gray-400'
                                                                                    : 'text-gray-900'
                                                                }`}
                                                            >
                                                                {isMoneyIn
                                                                    ? `+ ${formatMoney(item.amount)}`
                                                                    : isWithdraw || isRefunded
                                                                        ? `− ${formatMoney(item.amount)}`
                                                                        : formatMoney(item.amount)}{' '}
                                                                {item.currency}
                                                            </p>

                                                            {isPendingPayLink && item.checkout_url && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        copyCheckoutLink(item.uid, item.checkout_url);
                                                                    }}
                                                                    className="text-[11px] font-bold text-[#E45C25] hover:underline cursor-pointer mt-0.5 inline-block"
                                                                >
                                                                    {copiedLinkUid === item.uid ? 'Copied!' : 'Copy Link'}
                                                                </button>
                                                            )}
                                                        </div>

                                                        <svg
                                                            className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition flex-shrink-0"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                                        </svg>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </section>

            <TransactionDetailModal
                selectedItem={selectedItem}
                onClose={() => setSelectedItem(null)}
                copiedLinkUid={copiedLinkUid}
                onCopyCheckoutLink={copyCheckoutLink}
            />
        </MerchantLayout>
    );
}