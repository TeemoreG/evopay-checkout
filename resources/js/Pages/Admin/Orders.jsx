import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import MainLayout from '../../Layouts/MainLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const statusMeta = {
    paid: {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    collected: {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500',
    },
    pending: {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
    },
    cancelled: {
        badge: 'bg-gray-100 text-gray-600 border-gray-200',
        dot: 'bg-gray-400',
    },
    failed: {
        badge: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-500',
    },
};

export default function AdminOrders({ orders = [] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [expandedId, setExpandedId] = useState(null);

    const counts = {
        all: orders.length,
        paid: orders.filter((o) => o.status === 'paid').length,
        collected: orders.filter((o) => o.status === 'delivered' || o.status === 'collected').length,
        pending: orders.filter((o) => o.status === 'pending').length,
        failed: orders.filter((o) => o.status === 'failed').length,
    };

    const filtered = orders.filter((order) => {
        if (filter !== 'all') {
            if (filter === 'collected') {
                if (order.status !== 'delivered' && order.status !== 'collected') return false;
            } else if (order.status !== filter) {
                return false;
            }
        }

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

    const settledOrders = orders.filter((o) => o.status === 'paid' || o.status === 'delivered' || o.status === 'collected');
    const totalRevenue = settledOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const updateStatus = (order, newStatus) => {
        if (newStatus === 'delivered' && !confirm(`Mark order ${order.order_number} as collected/delivered?`)) {
            return;
        }

        router.post(
            `/admin/orders/${order.id}/status`,
            { status: newStatus },
            { preserveScroll: true }
        );
    };

    return (
        <MainLayout minimal homeHref="/admin/demo-shop">
            <Head title="Demo Shop Orders — Evopay Admin" />

            {/* Top Header & Sub-Nav */}
            <div className="mb-8 flex flex-wrap justify-between items-end gap-4 pb-6 border-b border-brand-border">
                <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                        Demo Shop Admin
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-dark mt-1">
                        Orders & Collection Passes
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Track customer orders, scheduled collection dates, and mark orders as collected.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/admin/demo-shop"
                        className="bg-white border border-brand-border text-brand-dark px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm hover:bg-gray-50 transition"
                    >
                        Inventory
                    </Link>
                    <Link
                        href="/admin/orders"
                        className="bg-brand-dark text-white px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm"
                    >
                        Orders
                    </Link>
                    <Link
                        href="/admin/settings"
                        className="bg-white border border-brand-border text-brand-dark px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm hover:bg-gray-50 transition"
                    >
                        Settings
                    </Link>
                    <Link
                        href="/admin"
                        className="bg-white border border-brand-border text-gray-600 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm hover:bg-gray-50 transition"
                    >
                        Platform Admin
                    </Link>
                </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Orders</p>
                    <p className="text-2xl font-extrabold text-brand-dark mt-1.5">{orders.length}</p>
                </div>
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Paid (Awaiting Pickup)</p>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">{counts.paid}</p>
                </div>
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Collected</p>
                    <p className="text-2xl font-extrabold text-blue-600 mt-1.5">{counts.collected}</p>
                </div>
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Settled Revenue</p>
                    <p className="text-2xl font-extrabold text-brand-primary mt-1.5">{formatKES(totalRevenue)}</p>
                </div>
            </div>

            {/* Main Table Card */}
            <div className="bg-white rounded-2xl border border-brand-border shadow-xs overflow-hidden">
                <div className="p-4 border-b border-brand-border bg-brand-light/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-brand-border">
                        {[
                            { key: 'all', label: 'All' },
                            { key: 'paid', label: 'Paid' },
                            { key: 'collected', label: 'Collected' },
                            { key: 'pending', label: 'Pending' },
                            { key: 'failed', label: 'Failed' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setFilter(tab.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer flex items-center gap-1.5 ${
                                    filter === tab.key
                                        ? 'bg-brand-dark text-white shadow-xs'
                                        : 'text-gray-600 hover:text-brand-dark hover:bg-gray-50'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                    {counts[tab.key] ?? 0}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full sm:w-80">
                        <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search order #, receipt, customer..."
                            className="w-full bg-white border border-brand-border rounded-xl pl-9 pr-4 py-2 text-sm"
                        />
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <div className="p-12 text-center text-gray-500 text-sm">No matching orders found.</div>
                ) : (
                    <div className="divide-y divide-brand-border">
                        {filtered.map((order) => {
                            const rawStatus = order.status === 'delivered' ? 'collected' : order.status;
                            const meta = statusMeta[rawStatus] || statusMeta.cancelled;
                            const isExpanded = expandedId === order.id;

                            return (
                                <div key={order.id} className="p-4 sm:p-5 hover:bg-gray-50/50 transition">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="font-mono font-bold text-sm text-brand-dark">
                                                {order.order_number}
                                            </span>
                                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold capitalize px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                                {order.status === 'delivered' ? 'collected' : order.status}
                                            </span>
                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 bg-brand-light border border-brand-border px-2 py-0.5 rounded-md">
                                                {order.payment_method || 'unselected'}
                                            </span>
                                            {order.mpesa_receipt && (
                                                <span className="text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                                    {order.mpesa_receipt}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <div className="text-right mr-1">
                                                <p className="text-base font-extrabold text-brand-dark">
                                                    {formatKES(order.total_amount)}
                                                </p>
                                                <p className="text-[11px] text-gray-400">
                                                    {new Date(order.created_at).toLocaleString('en-KE')}
                                                </p>
                                            </div>

                                            {order.status === 'paid' && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateStatus(order, 'delivered')}
                                                    className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition cursor-pointer inline-flex items-center gap-1"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                                    </svg>
                                                    <span>Mark Collected</span>
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                                                className="text-xs font-semibold text-gray-500 hover:text-brand-primary border border-brand-border bg-white px-2.5 py-1.5 rounded-lg cursor-pointer"
                                            >
                                                {isExpanded ? 'Hide' : 'Details'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Compact Summary Line */}
                                    <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500">
                                        <span>
                                            <strong className="text-brand-dark">{order.customer?.name || '—'}</strong>
                                            {order.customer?.phone ? ` · ${order.customer.phone}` : ''}
                                        </span>
                                        <span className="font-medium text-brand-primary">
                                            📍 {order.delivery?.pickup_location_name || 'Store Pickup'}
                                        </span>
                                        {order.delivery?.pickup_date && (
                                            <span>
                                                Pickup Date: <strong>{new Date(order.delivery.pickup_date).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                                            </span>
                                        )}
                                        <span>
                                            {(order.items || []).length} item{(order.items || []).length === 1 ? '' : 's'}
                                        </span>
                                    </div>

                                    {/* Expandable Breakdown */}
                                    {isExpanded && (
                                        <div className="mt-4 pt-4 border-t border-brand-border grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                            <div>
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">Customer</p>
                                                <p className="font-semibold text-brand-dark">{order.customer?.name || '—'}</p>
                                                <p className="text-gray-600 text-xs">{order.customer?.phone || '—'}</p>
                                                {order.customer?.email && <p className="text-gray-500 text-xs">{order.customer.email}</p>}

                                                <div className="mt-3">
                                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Change Status</label>
                                                    <select
                                                        value={order.status}
                                                        onChange={(e) => updateStatus(order, e.target.value)}
                                                        className="bg-brand-input rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-dark"
                                                    >
                                                        <option value="pending">Pending</option>
                                                        <option value="paid">Paid (Awaiting Pickup)</option>
                                                        <option value="delivered">Collected / Delivered</option>
                                                        <option value="cancelled">Cancelled</option>
                                                        <option value="failed">Failed</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">Collection Depot</p>
                                                <p className="font-bold text-brand-dark">{order.delivery?.pickup_location_name || 'Depot Pickup'}</p>
                                                <p className="text-gray-600 text-xs mt-0.5">{order.delivery?.pickup_location_address || 'Factory Depot'}</p>
                                                <p className="text-xs text-brand-primary font-semibold mt-2">
                                                    Scheduled: {order.delivery?.pickup_date ? new Date(order.delivery.pickup_date).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                                </p>
                                                {order.delivery?.pickup_notes && (
                                                    <p className="text-[11px] text-gray-500 italic mt-1">Notes: {order.delivery.pickup_notes}</p>
                                                )}
                                            </div>

                                            <div>
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">Items</p>
                                                <ul className="space-y-1 text-xs text-gray-700">
                                                    {(order.items || []).map((item, idx) => (
                                                        <li key={idx} className="flex justify-between gap-2">
                                                            <span className="truncate">{item.qty} × {item.productName} ({item.unitLabel})</span>
                                                            <span className="font-semibold whitespace-nowrap">{formatKES(item.lineTotal)}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    )}

                                    {order.status === 'failed' && order.failure_reason && (
                                        <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700">
                                            <strong>Failure reason:</strong> {order.failure_reason}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </MainLayout>
    );
}