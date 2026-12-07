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

const formatOrderTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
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
            return 'text-gray-400';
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

export default function AdminOrders({ orders = [] }) {
    // Default to 'active' paid orders awaiting pickup
    const [filter, setFilter] = useState('active');
    const [search, setSearch] = useState('');
    const [actionOrder, setActionOrder] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [saving, setSaving] = useState(false);

    const counts = {
        active: orders.filter((o) => o.status === 'paid' || o.status === 'picked_up').length,
        delivered: orders.filter((o) => o.status === 'delivered').length,
        all: orders.length,
    };

    const filtered = useMemo(() => {
        return orders.filter((order) => {
            if (filter === 'active' && order.status !== 'paid' && order.status !== 'picked_up') return false;
            if (filter === 'delivered' && order.status !== 'delivered') return false;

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

    const groupedOrders = useMemo(() => {
        const groups = [];
        filtered.forEach((order) => {
            const label = getDateGroupLabel(order.created_at);
            const last = groups[groups.length - 1];
            if (!last || last.label !== label) {
                groups.push({ label, items: [order] });
            } else {
                last.items.push(order);
            }
        });
        return groups;
    }, [filtered]);

    const openAction = (order) => {
        setActionOrder(order);
        setNewStatus(order.status);
    };

    const handleSaveStatus = (e) => {
        e.preventDefault();
        if (!actionOrder) return;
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

    return (
        <AdminLayout title="Shop Orders — Nyumba Admin" workspace="shop">
            {/* Header */}
            <div className="mb-6 flex flex-wrap justify-between items-end gap-3 px-1">
                <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                        Nyumba Store
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                        Orders Directory
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        Confirmed customer payments verified automatically by Evopay Gateway.
                    </p>
                </div>

                <Link
                    href="/admin/schedule"
                    className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-2.5 rounded-2xl text-xs font-bold transition shadow-xs active:scale-95"
                >
                    <svg className="w-4 h-4 text-[#E05A26]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Collection Schedule →</span>
                </Link>
            </div>

            {/* Filter Pills & Search */}
            <div className="space-y-3 mb-5">
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {[
                            { key: 'active', label: 'Active Paid' },
                            { key: 'delivered', label: 'Collected' },
                            { key: 'all', label: 'All Settled' },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setFilter(t.key)}
                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer active:scale-95 ${
                                    filter === t.key
                                        ? 'bg-[#14171D] text-white shadow-2xs'
                                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className={`ml-1.5 text-[10px] ${filter === t.key ? 'text-white/70' : 'text-gray-400'}`}>
                                    ({counts[t.key] ?? 0})
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="w-full sm:w-72">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search customer, order #, ref..."
                            className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E05A26] shadow-2xs"
                        />
                    </div>
                </div>
            </div>

            {/* Orders Feed */}
            {groupedOrders.length === 0 ? (
                <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center text-xs text-gray-500 shadow-xs">
                    No matching paid orders found.
                </div>
            ) : (
                <div className="space-y-5">
                    {groupedOrders.map((group) => (
                        <div key={group.label} className="space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-2">
                                {group.label}
                            </p>

                            <div className="space-y-2.5">
                                {group.items.map((order) => {
                                    const paymentLogo = resolvePaymentLogo(order.payment_method);
                                    const statusColor = getStatusColor(order.status);
                                    const statusLabel = formatStatusText(order.status);

                                    return (
                                        <div
                                            key={order.id}
                                            onClick={() => openAction(order)}
                                            style={{ WebkitTapHighlightColor: 'transparent' }}
                                            className="bg-white rounded-3xl border border-gray-200 p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-gray-300 transition cursor-pointer shadow-xs active:scale-[0.99]"
                                        >
                                            {/* Payment Logo & Customer Info */}
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                {paymentLogo ? (
                                                    <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 p-1.5 flex items-center justify-center flex-shrink-0 overflow-hidden shadow-2xs">
                                                        <img
                                                            src={paymentLogo.src}
                                                            alt={paymentLogo.alt}
                                                            className="w-full h-full object-contain"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="w-12 h-12 rounded-2xl bg-[#FFF8F5] border border-[#E05A26]/20 text-[#E05A26] flex items-center justify-center flex-shrink-0">
                                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                                                        </svg>
                                                    </div>
                                                )}

                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-extrabold text-sm text-gray-900 truncate">
                                                            {order.customer?.name || 'Customer'}
                                                        </p>
                                                        {/* Plain font color status (no pill, no dot) */}
                                                        <span className={`text-xs font-bold ${statusColor}`}>
                                                            · {statusLabel}
                                                        </span>
                                                    </div>

                                                    <p className="text-xs text-gray-500 truncate mt-0.5">
                                                        {order.order_number}
                                                        {order.mpesa_receipt ? ` · ${order.mpesa_receipt}` : ''}
                                                        <span className="text-gray-400"> · {formatOrderTime(order.created_at)}</span>
                                                    </p>

                                                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                                        {order.delivery?.pickup_location_name || 'Pickup Depot'}
                                                        <span> · {(order.items || []).length} item{(order.items || []).length === 1 ? '' : 's'}</span>
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Price in Green with + Prefix & Action Button */}
                                            <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
                                                <div className="text-right">
                                                    <p className="text-sm sm:text-base font-extrabold text-emerald-600">
                                                        + {formatMoney(order.total_amount)} <span className="text-xs text-emerald-700">KES</span>
                                                    </p>
                                                    <p className="text-[11px] text-gray-400 mt-0.5">
                                                        {new Date(order.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })}
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openAction(order);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-gray-200 bg-white hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-bold text-gray-700 transition cursor-pointer shadow-2xs active:scale-95"
                                                >
                                                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                                        <circle cx="12" cy="12" r="1" />
                                                        <circle cx="19" cy="12" r="1" />
                                                        <circle cx="5" cy="12" r="1" />
                                                    </svg>
                                                    <span>Action</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ACTION MODAL (Fulfillment Transitions Only — No Manual Mark-As-Paid) */}
            {actionOrder && (
                <div
                    onClick={() => setActionOrder(null)}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 p-6 rounded-t-3xl sm:rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-1 mb-1 sm:hidden" />

                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-extrabold text-base text-gray-900">{actionOrder.order_number}</h3>
                                <p className="text-xs text-gray-500">{actionOrder.customer?.name} · {actionOrder.customer?.phone}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActionOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Verified Payment Badge */}
                        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between text-xs">
                            <div>
                                <span className="font-bold text-emerald-900 block">Verified Payment</span>
                                <span className="text-emerald-700 font-medium">
                                    {actionOrder.mpesa_receipt ? `M-Pesa: ${actionOrder.mpesa_receipt}` : 'Automated Gateway Confirmation'}
                                </span>
                            </div>
                            <span className="text-base font-extrabold text-emerald-600">
                                + {formatMoney(actionOrder.total_amount)} KES
                            </span>
                        </div>

                        <form onSubmit={handleSaveStatus} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Update Fulfillment Milestone</label>
                                <select
                                    value={newStatus}
                                    onChange={(e) => setNewStatus(e.target.value)}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                >
                                    <option value="paid">Paid (Awaiting Plant Prep)</option>
                                    <option value="picked_up">Ready for Pickup (At Bay)</option>
                                    <option value="delivered">Collected / Delivered</option>
                                    <option value="cancelled">Cancel Order</option>
                                </select>
                            </div>

                            {/* Items Breakdown */}
                            <div className="border border-gray-100 rounded-2xl p-3 bg-gray-50/50 space-y-1.5">
                                <p className="text-[10px] font-bold uppercase text-gray-400">Items Ordered</p>
                                {(actionOrder.items || []).map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-gray-700 text-xs">
                                        <span>{it.qty} × {it.productName}</span>
                                        <span className="font-semibold text-gray-900">{formatMoney(it.lineTotal)}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Links */}
                            <div className="pt-1 flex flex-col gap-2">
                                <a
                                    href={`/receipts/${encodeURIComponent(actionOrder.order_number)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full text-center py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition"
                                >
                                    Open Official Receipt →
                                </a>

                                <Link
                                    href="/admin/schedule"
                                    className="w-full text-center py-2 text-xs font-semibold text-[#E05A26] hover:underline"
                                >
                                    Adjust Collection Date in Schedule →
                                </Link>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setActionOrder(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold cursor-pointer hover:bg-gray-200 transition active:scale-95"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-2/3 bg-[#E05A26] text-white py-3 rounded-2xl font-bold hover:bg-[#CF501D] transition cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                    {saving ? 'Updating...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}