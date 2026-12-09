import { useEffect, useMemo, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

const PAYMENT_LOGOS = {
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

const resolvePaymentLogo = (method) => {
    const m = (method || '').toLowerCase().trim();
    if (!m) return null;
    if (m.includes('mpesa') || m.includes('m-pesa')) return PAYMENT_LOGOS.mpesa;
    if (m.includes('airtel')) return PAYMENT_LOGOS.airtel;
    if (m.includes('card') || m.includes('visa') || m.includes('mastercard') || m.includes('mpgs')) return PAYMENT_LOGOS.card;
    return null;
};

function PayLinkIllustration({ className = 'w-11 h-11', gradId = 'evopayDashPayLinkGrad' }) {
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

function RevolutSendIcon({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 3L3 10.5l7.5 3L13.5 21L21 3z" />
            <path d="M21 3l-10.5 10.5" />
        </svg>
    );
}

function RevolutReceiveIcon({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21L21 13.5l-7.5-3L10.5 3L3 21z" />
            <path d="M3 21l10.5-10.5" />
        </svg>
    );
}

export default function MerchantDashboard({ merchant, stats, wallet = {}, sessions = [], settlements = [] }) {
    const [transactionsOpen, setTransactionsOpen] = useState(true);
    const [statusFilter, setStatusFilter] = useState('settled');
    const [showFilters, setShowFilters] = useState(false);
    const [search, setSearch] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [showBalance, setShowBalance] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);
    const [refundTarget, setRefundTarget] = useState(null);
    const [refundReason, setRefundReason] = useState('');
    const [copiedId, setCopiedId] = useState(false);
    const [copiedLinkUid, setCopiedLinkUid] = useState(null);

    const availableBalance = Number(wallet.available_balance || 0);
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
                    setSelectedItem(null);
                    setRefundReason('');
                },
            }
        );
    };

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

    const selectedLogo = selectedItem
        ? resolvePaymentLogo(selectedItem.payment_method || selectedItem.channel || selectedItem.raw?.metadata?.payment_method)
        : null;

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

            {/* VIRTUAL CARD + LEDGER SUMMARY */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-7 bg-[#14171D] text-white rounded-3xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden border border-gray-800 shadow-sm">
                    <div className="pointer-events-none absolute -top-20 -right-20 w-52 h-52 rounded-full bg-[#E45C25]/15 blur-2xl" />

                    <div className="relative flex items-start justify-between gap-3">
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
                            <path d={sparklinePoints.line} fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.6" />
                        </svg>
                    </div>

                    <div className="relative flex items-end justify-between gap-3">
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

                <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 flex flex-col justify-between gap-4 shadow-xs">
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
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white font-bold text-xs py-3.5 px-4 rounded-2xl transition flex items-center justify-center gap-2 active:scale-95 shadow-sm"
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
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2 transition active:scale-95 shadow-xs"
                >
                    <div className="w-11 h-11 rounded-full bg-gray-100 text-gray-900 flex items-center justify-center">
                        <RevolutSendIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Withdraw</span>
                </Link>

                <Link
                    href="/merchant/links"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2 transition active:scale-95 shadow-xs"
                >
                    <div className="w-11 h-11 flex items-center justify-center">
                        <PayLinkIllustration className="w-11 h-11" gradId="evopayDashPayLinkGrad" />
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Pay Link</span>
                </Link>

                <Link
                    href="/merchant/profile"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-white border border-gray-200 hover:border-[#E45C25] rounded-3xl p-4 flex flex-col items-center justify-between text-center gap-2 transition active:scale-95 shadow-xs"
                >
                    <div className="w-11 h-11 rounded-full bg-gray-100 text-gray-900 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
                        </svg>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight">Support</span>
                </Link>
            </section>

            {/* BUSINESS PULSE STRIP */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                        Collected Today
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-emerald-600 mt-1 truncate">
                        {showBalance ? `+ ${formatMoney(pulseMetrics.todayTotal)}` : '••••••'}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                        Pending Inflow
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-amber-600 mt-1 truncate">
                        {showBalance ? `${formatMoney(pulseMetrics.pendingTotal)}` : '••••••'}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                        Conversion
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-gray-900 mt-1">
                        {pulseMetrics.successRate}%
                        <span className="text-[10px] font-medium text-gray-400 ml-1">paid</span>
                    </p>
                </div>
            </section>

            {/* TRANSACTIONS FEED */}
            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <button
                        type="button"
                        onClick={() => setTransactionsOpen((v) => !v)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                    >
                        <h2 className="text-base sm:text-lg font-extrabold text-gray-900 tracking-tight">Transactions</h2>
                        <svg
                            className={`w-4 h-4 text-gray-400 transition-transform ${transactionsOpen ? 'rotate-180' : ''}`}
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
                                        ? 'bg-[#14171D] text-white shadow-2xs'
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
                                    <div className="bg-gray-50/80 px-4 sm:px-5 py-2 border-b border-gray-100 flex items-center justify-between">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                            {group.label}
                                        </p>
                                        <span className="text-[10px] font-semibold text-gray-400 tabular-nums">
                                            {group.items.length}
                                        </span>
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
                                                    className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50 active:bg-gray-100 transition cursor-pointer ${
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

                                                    <div className="text-right flex-shrink-0">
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

            {/* TRANSACTION DETAIL MOBILE BOTTOM-SHEET / MODAL */}
            {selectedItem && (
                <div
                    onClick={() => setSelectedItem(null)}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-t-3xl sm:rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-1 mb-1 sm:hidden" />

                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div className="flex items-center gap-3 min-w-0">
                                {selectedLogo ? (
                                    <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 p-1.5 flex items-center justify-center flex-shrink-0">
                                        <img src={selectedLogo.src} alt={selectedLogo.alt} className="w-full h-full object-contain" />
                                    </div>
                                ) : selectedItem.isPaymentLink ? (
                                    <div className="w-10 h-10 rounded-xl bg-[#FFF8F5] border border-[#E45C25]/20 p-1 flex items-center justify-center flex-shrink-0">
                                        <PayLinkIllustration className="w-full h-full" gradId="evopayModalPayLinkGrad" />
                                    </div>
                                ) : null}

                                <div className="min-w-0">
                                    <h4 className="font-extrabold text-base text-gray-900 truncate">Transaction Receipt</h4>
                                    <p className="text-xs font-mono text-gray-500 truncate">{selectedItem.reference}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer flex-shrink-0"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Amount</span>
                                <span className="font-extrabold text-gray-900">
                                    {formatMoney(selectedItem.amount)} {selectedItem.currency || 'KES'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Status</span>
                                <span className="font-bold uppercase text-gray-900">
                                    {isSessionExpired(selectedItem.raw) ? 'expired' : selectedItem.status}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Customer</span>
                                <span className="font-semibold text-gray-900">{selectedItem.raw?.customer?.name || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Phone / Email</span>
                                <span className="font-medium text-gray-900">
                                    {selectedItem.raw?.customer?.phone || selectedItem.raw?.customer?.email || '—'}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Channel</span>
                                <span className="font-semibold uppercase text-gray-900">
                                    {selectedItem.payment_method || selectedItem.channel || (selectedItem.isPaymentLink ? 'Payment Link' : '—')}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Receipt</span>
                                <span className="font-mono font-semibold text-emerald-700">{selectedItem.mpesa_receipt || '—'}</span>
                            </div>
                            <div className="flex justify-between py-1.5 gap-3">
                                <span className="text-gray-500 flex-shrink-0">Session Token</span>
                                <span className="font-mono text-gray-600 truncate">{selectedItem.raw?.token || selectedItem.reference}</span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                            {selectedItem.isPaymentLink && selectedItem.status === 'pending' && selectedItem.checkout_url && (
                                <button
                                    type="button"
                                    onClick={() => copyCheckoutLink(selectedItem.uid, selectedItem.checkout_url)}
                                    className="flex-1 bg-[#E45C25] hover:bg-[#CF501D] text-white py-3 rounded-2xl font-bold text-xs transition cursor-pointer active:scale-95"
                                >
                                    {copiedLinkUid === selectedItem.uid ? 'Copied Link!' : 'Copy Pay Link'}
                                </button>
                            )}
                            {selectedItem.recordType === 'session' && selectedItem.status === 'paid' && (
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(selectedItem.raw)}
                                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-2xl font-bold text-xs transition cursor-pointer active:scale-95"
                                >
                                    Issue Refund
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="flex-1 bg-gray-100 text-gray-800 py-3 rounded-2xl font-bold text-xs cursor-pointer hover:bg-gray-200 transition active:scale-95"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* REFUND MOBILE BOTTOM-SHEET / MODAL */}
            {refundTarget && (
                <div
                    onClick={() => setRefundTarget(null)}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-t-3xl sm:rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-1 mb-1 sm:hidden" />

                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900">Issue Refund</h4>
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
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRefundTarget(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold cursor-pointer hover:bg-gray-200 transition active:scale-95"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="w-2/3 bg-purple-600 text-white py-3 rounded-2xl font-bold hover:bg-purple-700 transition cursor-pointer active:scale-95"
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