import { useState, useMemo } from 'react';
import { Link, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PAYMENT_LOGOS = {
    mpesa: {
        src: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000028/1_q6VZ_q0WIism6TgZ9kBIWQ_km524l.png',
        alt: 'M-Pesa',
    },
    card: {
        src: 'https://res.cloudinary.com/dvqjgbdhp/image/upload/v1795000459/visa_mx9x3z.jpg',
        alt: 'Card',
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

const formatDateTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-KE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const getStatusColor = (status) => {
    switch (status) {
        case 'paid':
            return 'text-emerald-600';
        case 'picked_up':
            return 'text-amber-600';
        case 'delivered':
            return 'text-sky-600';
        case 'cancelled':
        case 'failed':
            return 'text-rose-600';
        default:
            return 'text-slate-500';
    }
};

const formatStatusText = (status) => {
    switch (status) {
        case 'paid':
            return 'Paid';
        case 'picked_up':
            return 'Ready for Pickup';
        case 'delivered':
            return 'Collected';
        case 'cancelled':
            return 'Cancelled';
        default:
            return status;
    }
};

const getEffectivePickupDate = (order) => {
    const raw = order.confirmed_pickup_date || order.requested_pickup_date || order.delivery?.pickup_date;
    return raw ? String(raw).slice(0, 10) : null;
};

export default function AdminOrders({ orders = [] }) {
    const today = new Date().toISOString().split('T')[0];
    const [filter, setFilter] = useState('active');
    const [search, setSearch] = useState('');
    const [actionOrder, setActionOrder] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [saving, setSaving] = useState(false);

    const metrics = useMemo(() => {
        let activePaidCount = 0;
        let overdueCount = 0;
        let collectedCount = 0;
        let settledRevenue = 0;

        orders.forEach((o) => {
            if (o.status === 'paid' || o.status === 'picked_up') {
                activePaidCount += 1;
                const pDate = getEffectivePickupDate(o);
                if (pDate && pDate <= today) overdueCount += 1;
            }
            if (o.status === 'delivered') collectedCount += 1;
            if (['paid', 'picked_up', 'delivered'].includes(o.status)) {
                settledRevenue += Number(o.total_amount || 0);
            }
        });

        return { activePaidCount, overdueCount, collectedCount, settledRevenue };
    }, [orders, today]);

    const counts = {
        active: metrics.activePaidCount,
        delivered: metrics.collectedCount,
        cancelled: orders.filter((o) => o.status === 'cancelled').length,
        all: orders.length,
    };

    const filtered = useMemo(() => {
        return orders.filter((order) => {
            if (filter === 'active' && order.status !== 'paid' && order.status !== 'picked_up') return false;
            if (filter === 'delivered' && order.status !== 'delivered') return false;
            if (filter === 'cancelled' && order.status !== 'cancelled') return false;

            const q = search.trim().toLowerCase();
            if (!q) return true;

            return (
                order.order_number?.toLowerCase().includes(q) ||
                order.mpesa_receipt?.toLowerCase().includes(q) ||
                order.customer?.name?.toLowerCase().includes(q) ||
                order.customer?.phone?.toLowerCase().includes(q) ||
                order.delivery?.pickup_location_name?.toLowerCase().includes(q)
            );
        });
    }, [orders, filter, search]);

    const openAction = (order) => {
        setActionOrder(order);
        if (order.status === 'paid') {
            setNewStatus('picked_up');
        } else if (order.status === 'picked_up') {
            setNewStatus('delivered');
        } else {
            setNewStatus('');
        }
    };

    const handleSaveStatus = (e) => {
        e.preventDefault();
        if (!actionOrder || !newStatus || newStatus === actionOrder.status) return;
        setSaving(true);

        router.post(
            `/admin/orders/${actionOrder.id}/status`,
            { status: newStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setActionOrder(null);
                    setSaving(false);
                },
                onError: () => setSaving(false),
            }
        );
    };

    const currentStage =
        actionOrder?.status === 'delivered'
            ? 3
            : actionOrder?.status === 'picked_up'
                ? 2
                : 1;

    return (
        <AdminLayout title="Shop Orders — Nyumba Admin" workspace="shop">
            {/* Header */}
            <div className="mb-4 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                        Nyumba Store
                    </span>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
                        Orders Directory
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Verified customer payments and depot fulfillment tracking.
                    </p>
                </div>

                <Link
                    href="/admin/schedule"
                    className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:border-[#E05A26] text-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-2xs active:scale-95"
                >
                    <svg className="w-3.5 h-3.5 text-[#E05A26]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Collection Schedule →</span>
                </Link>
            </div>

            {/* Quick-Stat Executive KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Active Paid
                    </span>
                    <p className="text-lg sm:text-xl font-black text-emerald-600 mt-0.5 tabular-nums">
                        {metrics.activePaidCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Uncollected Due
                    </span>
                    <p className="text-lg sm:text-xl font-black text-rose-600 mt-0.5 tabular-nums">
                        {metrics.overdueCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Collected
                    </span>
                    <p className="text-lg sm:text-xl font-black text-sky-600 mt-0.5 tabular-nums">
                        {metrics.collectedCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Settled Revenue
                    </span>
                    <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                        {formatMoney(metrics.settledRevenue)} <span className="text-[11px] text-slate-400 font-semibold">KES</span>
                    </p>
                </div>
            </div>

            {/* Filter & Content Container */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
                <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/50">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {[
                            { key: 'active', label: 'Active Paid' },
                            { key: 'delivered', label: 'Collected' },
                            { key: 'cancelled', label: 'Cancelled' },
                            { key: 'all', label: 'All Settled' },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setFilter(t.key)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                                    filter === t.key
                                        ? 'bg-slate-900 text-white shadow-2xs'
                                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className={`ml-1 text-[10px] tabular-nums ${filter === t.key ? 'text-white/70' : 'text-slate-400'}`}>
                                    ({counts[t.key] ?? 0})
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="w-full sm:w-64">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search order #, receipt, customer..."
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400">
                        No matching orders found.
                    </div>
                ) : (
                    <>
                        {/* MOBILE VIEW: App-Style Touch Rows (Zero horizontal scroll) */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {filtered.map((order) => {
                                const paymentLogo = resolvePaymentLogo(order.payment_method);
                                const statusColor = getStatusColor(order.status);
                                const statusLabel = formatStatusText(order.status);
                                const pDate = getEffectivePickupDate(order);
                                const isDueOrOverdue = ['paid', 'picked_up'].includes(order.status) && pDate && pDate <= today;

                                return (
                                    <div
                                        key={order.id}
                                        onClick={() => openAction(order)}
                                        className="p-3.5 flex items-center justify-between gap-3 active:bg-slate-50 transition cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            {paymentLogo ? (
                                                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center flex-shrink-0">
                                                    <img src={paymentLogo.src} alt={paymentLogo.alt} className="w-full h-full object-contain" />
                                                </div>
                                            ) : (
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0 text-xs font-bold">
                                                    EV
                                                </div>
                                            )}

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-extrabold text-xs text-slate-900 truncate">
                                                        {order.customer?.name || 'Customer'}
                                                    </span>
                                                    <span className={`text-[11px] font-bold ${statusColor}`}>
                                                        · {statusLabel}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-500 tabular-nums truncate mt-0.5">
                                                    {order.order_number}
                                                    {order.mpesa_receipt ? ` · ${order.mpesa_receipt}` : ''}
                                                </p>
                                                <p className="text-[11px] text-slate-400 truncate">
                                                    {order.delivery?.pickup_location_name || 'Pickup Depot'}
                                                    {isDueOrOverdue && (
                                                        <span className="text-rose-600 font-bold ml-1.5">
                                                            · {pDate < today ? 'Overdue' : 'Due Today'}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p className="text-xs font-extrabold text-emerald-600 tabular-nums">
                                                + {formatMoney(order.total_amount)}
                                            </p>
                                            <span className="text-[10px] font-bold text-slate-400">
                                                Action →
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* DESKTOP VIEW: Crisp Compact Executive Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-100/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-2.5 px-3.5">Order Ref</th>
                                        <th className="py-2.5 px-3.5">Customer</th>
                                        <th className="py-2.5 px-3.5">Pickup Depot</th>
                                        <th className="py-2.5 px-3.5">Channel</th>
                                        <th className="py-2.5 px-3.5">Status</th>
                                        <th className="py-2.5 px-3.5 text-right">Amount</th>
                                        <th className="py-2.5 px-3.5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filtered.map((order) => {
                                        const paymentLogo = resolvePaymentLogo(order.payment_method);
                                        const statusColor = getStatusColor(order.status);
                                        const statusLabel = formatStatusText(order.status);
                                        const pDate = getEffectivePickupDate(order);
                                        const isDueOrOverdue = ['paid', 'picked_up'].includes(order.status) && pDate && pDate <= today;

                                        return (
                                            <tr
                                                key={order.id}
                                                onClick={() => openAction(order)}
                                                className="hover:bg-slate-50/80 transition cursor-pointer group"
                                            >
                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <span className="font-bold text-slate-900 tabular-nums block">
                                                        {order.order_number}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 tabular-nums">
                                                        {new Date(order.created_at).toLocaleDateString('en-KE', { day: '2-digit', month: 'short' })}
                                                    </span>
                                                </td>

                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <p className="font-bold text-slate-800">{order.customer?.name || 'Customer'}</p>
                                                    <p className="text-[11px] text-slate-400 tabular-nums">{order.customer?.phone || '—'}</p>
                                                </td>

                                                <td className="py-2.5 px-3.5">
                                                    <p className="font-bold text-slate-800 truncate max-w-[190px]">
                                                        {order.delivery?.pickup_location_name || 'Pickup Depot'}
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">
                                                        {(order.items || []).length} item{(order.items || []).length === 1 ? '' : 's'}
                                                        {isDueOrOverdue && (
                                                            <span className="text-rose-600 font-bold ml-1.5">
                                                                · {pDate < today ? 'Overdue Uncollected' : 'Due Today'}
                                                            </span>
                                                        )}
                                                    </p>
                                                </td>

                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        {paymentLogo ? (
                                                            <div className="w-6 h-6 rounded-md bg-white border border-slate-200 p-0.5 flex items-center justify-center flex-shrink-0">
                                                                <img src={paymentLogo.src} alt={paymentLogo.alt} className="w-full h-full object-contain" />
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] font-semibold uppercase text-slate-600">
                                                                {order.payment_method || 'Evopay'}
                                                            </span>
                                                        )}
                                                        {order.mpesa_receipt && (
                                                            <span className="text-[11px] text-slate-500 tabular-nums">
                                                                {order.mpesa_receipt}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3.5 font-bold whitespace-nowrap">
                                                    <span className={statusColor}>{statusLabel}</span>
                                                </td>

                                                <td className="py-2.5 px-3.5 text-right font-extrabold text-emerald-600 tabular-nums whitespace-nowrap">
                                                    + {formatMoney(order.total_amount)} <span className="text-[10px] text-emerald-700">KES</span>
                                                </td>

                                                <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openAction(order);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-bold transition shadow-2xs cursor-pointer"
                                                    >
                                                        <span>Action</span>
                                                        <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#E05A26]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* LIGHT CLEAN SLIDE-OVER ORDER INSPECTOR */}
            {actionOrder && (
                <div
                    onClick={() => setActionOrder(null)}
                    className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-lg h-full flex flex-col border-l border-slate-200 shadow-2xl"
                    >
                        {/* Clean Light Header */}
                        <div className="px-5 py-3.5 border-b border-slate-200 bg-white text-slate-900 flex items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => setActionOrder(null)}
                                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition"
                                    title="Back to Orders"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                    </svg>
                                </button>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                                        Order Verification &amp; Dispatch
                                    </p>
                                    <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900 tabular-nums truncate">
                                        {actionOrder.order_number}
                                    </h3>
                                </div>
                            </div>

                            <a
                                href={`/receipts/${encodeURIComponent(actionOrder.order_number)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 border border-slate-200 bg-slate-50 hover:border-[#E05A26] hover:text-[#E05A26] text-slate-800 px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0"
                            >
                                <span>Receipt</span>
                                <span>↗</span>
                            </a>
                        </div>

                        {/* Scrollable Sub-Page Body */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC]">
                            {/* Verified Payment Summary Card */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                            Verified Settlement
                                        </span>
                                        <p className="text-xl font-black text-emerald-600 tabular-nums mt-0.5">
                                            + {formatMoney(actionOrder.total_amount)} KES
                                        </p>
                                    </div>
                                    {resolvePaymentLogo(actionOrder.payment_method) && (
                                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center">
                                            <img
                                                src={resolvePaymentLogo(actionOrder.payment_method).src}
                                                alt="Payment"
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                                    <div>
                                        <span className="text-[10px] text-slate-400 block">Receipt Ref</span>
                                        <span className="font-bold text-slate-900 tabular-nums">
                                            {actionOrder.mpesa_receipt || 'Gateway Verified'}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] text-slate-400 block">Paid On</span>
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                            {formatDateTime(actionOrder.created_at)}
                                        </span>
                                    </div>
                                </div>

                                {/* Fulfillment Progress Bar */}
                                <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-[10px] font-bold">
                                    {[
                                        { step: 1, label: 'Paid' },
                                        { step: 2, label: 'Ready at Bay' },
                                        { step: 3, label: 'Collected' },
                                    ].map((s) => (
                                        <div key={s.step} className="space-y-1">
                                            <div className={`h-1.5 rounded-full ${currentStage >= s.step ? 'bg-[#E05A26]' : 'bg-slate-200'}`} />
                                            <span className={currentStage >= s.step ? 'text-slate-900' : 'text-slate-400'}>
                                                {s.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Customer & Depot Split */}
                            <div className="grid sm:grid-cols-2 gap-3">
                                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1 text-xs">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                        Customer
                                    </span>
                                    <p className="font-extrabold text-slate-900 text-sm">{actionOrder.customer?.name || '—'}</p>
                                    <p className="text-slate-600 tabular-nums">{actionOrder.customer?.phone || '—'}</p>
                                    {actionOrder.customer?.email && (
                                        <p className="text-slate-400 truncate">{actionOrder.customer.email}</p>
                                    )}
                                </div>

                                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1 text-xs">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#E05A26] block">
                                        Pickup Depot
                                    </span>
                                    <p className="font-extrabold text-slate-900">
                                        {actionOrder.delivery?.pickup_location_name || 'Pickup Depot'}
                                    </p>
                                    <p className="text-slate-500 text-[11px]">
                                        {actionOrder.delivery?.pickup_location_address || '—'}
                                    </p>
                                    {(actionOrder.pickup_location?.google_maps_url || actionOrder.delivery?.google_maps_url) && (
                                        <a
                                            href={actionOrder.pickup_location?.google_maps_url || actionOrder.delivery?.google_maps_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05A26] hover:underline pt-1"
                                        >
                                            <span>Open Google Maps</span>
                                            <span>↗</span>
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Materials Table */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">
                                    Materials Breakdown
                                </span>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400 text-left">
                                            <th className="pb-2">Product</th>
                                            <th className="pb-2 text-center">Qty</th>
                                            <th className="pb-2 text-right">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {(actionOrder.items || []).map((it, idx) => (
                                            <tr key={idx}>
                                                <td className="py-2 pr-2">
                                                    <p className="font-bold text-slate-900">{it.productName}</p>
                                                    {it.unitLabel && <p className="text-[11px] text-slate-400">{it.unitLabel}</p>}
                                                </td>
                                                <td className="py-2 text-center font-bold text-slate-700 tabular-nums">
                                                    {it.qty}
                                                </td>
                                                <td className="py-2 text-right font-extrabold text-slate-900 tabular-nums">
                                                    {formatMoney(it.lineTotal)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Fulfillment Controls */}
                            <form id="order-fulfillment-form" onSubmit={handleSaveStatus} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="font-extrabold text-slate-900">Fulfillment Update</span>
                                    <span className={`font-bold ${getStatusColor(actionOrder.status)}`}>
                                        Current: {formatStatusText(actionOrder.status)}
                                    </span>
                                </div>

                                <select
                                    value={newStatus}
                                    onChange={(e) => setNewStatus(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                >
                                    <option value="" disabled>Select fulfillment milestone...</option>
                                    <option value="picked_up">Ready for Pickup (Notify Customer via SMS)</option>
                                    <option value="delivered">Collected / Delivered</option>
                                    <option value="cancelled">Cancel Order</option>
                                </select>

                                <Link
                                    href="/admin/schedule"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#E05A26] hover:underline pt-1"
                                >
                                    <span>Manage pickup date in Collection Schedule</span>
                                    <span>→</span>
                                </Link>
                            </form>
                        </div>

                        {/* Sticky Sub-Page Footer */}
                        <div className="p-4 border-t border-slate-200 bg-white flex gap-3 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setActionOrder(null)}
                                className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-bold text-xs cursor-pointer transition"
                            >
                                Back
                            </button>
                            <button
                                type="submit"
                                form="order-fulfillment-form"
                                disabled={saving || !newStatus || newStatus === actionOrder.status}
                                className="w-2/3 bg-[#E05A26] hover:bg-[#CF501D] text-white py-3 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-45"
                            >
                                {saving ? 'Updating...' : 'Update Fulfillment'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}