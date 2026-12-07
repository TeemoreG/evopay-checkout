import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const statusMeta = {
    paid: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Paid' },
    picked_up: { badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500', label: 'Ready for Pickup' },
    delivered: { badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500', label: 'Collected' },
    pending: { badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500', label: 'Pending Payment' },
    cancelled: { badge: 'bg-gray-100 text-gray-600 border-gray-200', dot: 'bg-gray-400', label: 'Cancelled' },
    failed: { badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', label: 'Failed' },
};

export default function AdminOrders({ orders = [] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [expandedId, setExpandedId] = useState(null);

    const counts = {
        all: orders.length,
        paid: orders.filter((o) => o.status === 'paid' || o.status === 'picked_up').length,
        collected: orders.filter((o) => o.status === 'delivered').length,
        pending: orders.filter((o) => o.status === 'pending').length,
    };

    const filtered = orders.filter((order) => {
        if (filter !== 'all') {
            if (filter === 'paid') {
                if (order.status !== 'paid' && order.status !== 'picked_up') return false;
            } else if (filter === 'collected') {
                if (order.status !== 'delivered') return false;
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
            order.customer?.phone?.toLowerCase().includes(q)
        );
    });

    const updateStatus = (order, newStatus) => {
        if (newStatus === 'delivered' && !confirm(`Mark ${order.order_number} as collected?`)) {
            return;
        }

        router.post(`/admin/orders/${order.id}/status`, { status: newStatus }, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Shop Orders — Nyumba Admin" workspace="shop">
            <div className="mb-6 flex flex-wrap justify-between items-end gap-4 pb-4 border-b border-gray-200">
                <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                        Nyumba Shop Admin
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
                        Orders Directory
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Track customer orders, payments, receipts, and order completion.
                    </p>
                </div>

                <Link
                    href="/admin/schedule"
                    className="inline-flex items-center gap-2 bg-[#E05A26] text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold hover:bg-[#c94d1d] transition shadow-xs"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5" />
                    </svg>
                    <span>Manage Collection Schedule →</span>
                </Link>
            </div>

            {/* Filter Tabs & Search */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-gray-200">
                        {[
                            { key: 'all', label: 'All Orders' },
                            { key: 'paid', label: 'Active Paid' },
                            { key: 'collected', label: 'Collected' },
                            { key: 'pending', label: 'Pending' },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setFilter(t.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                                    filter === t.key
                                        ? 'bg-gray-900 text-white'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${filter === t.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                    {counts[t.key] ?? 0}
                                </span>
                            </button>
                        ))}
                    </div>

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search order #, customer, receipt..."
                        className="w-full sm:w-72 bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-sm"
                    />
                </div>

                {filtered.length === 0 ? (
                    <div className="p-12 text-center text-gray-500 text-sm">No matching orders found.</div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((order) => {
                            const meta = statusMeta[order.status] || statusMeta.cancelled;
                            const isExpanded = expandedId === order.id;

                            return (
                                <div key={order.id} className="p-4 sm:p-5 hover:bg-gray-50/50 transition">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-bold text-sm text-gray-900">
                                                {order.order_number}
                                            </span>
                                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                                {meta.label}
                                            </span>
                                            {order.mpesa_receipt && (
                                                <span className="text-[11px] font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-md">
                                                    {order.mpesa_receipt}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <div className="text-right mr-2">
                                                <p className="text-base font-extrabold text-gray-900">
                                                    {formatKES(order.total_amount)}
                                                </p>
                                                <p className="text-[11px] text-gray-400">
                                                    {new Date(order.created_at).toLocaleDateString('en-KE')}
                                                </p>
                                            </div>

                                            {order.status === 'paid' && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateStatus(order, 'picked_up')}
                                                    className="bg-gray-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-black transition cursor-pointer"
                                                >
                                                    Mark Ready
                                                </button>
                                            )}

                                            {['paid', 'picked_up'].includes(order.status) && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateStatus(order, 'delivered')}
                                                    className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                                                >
                                                    Mark Collected
                                                </button>
                                            )}

                                            <a
                                                href={`/receipts/${encodeURIComponent(order.order_number)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="border border-gray-200 bg-white text-gray-700 hover:text-[#E05A26] px-2.5 py-1.5 rounded-lg text-xs font-bold transition"
                                                title="View 100mm PDF Receipt"
                                            >
                                                PDF
                                            </a>

                                            <button
                                                type="button"
                                                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                                                className="text-xs font-semibold text-gray-500 hover:text-gray-900 border border-gray-200 bg-white px-2.5 py-1.5 rounded-lg cursor-pointer"
                                            >
                                                {isExpanded ? 'Hide' : 'Items'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Order Line Summary */}
                                    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500">
                                        <span>
                                            <strong className="text-gray-800">{order.customer?.name || 'Walk-in'}</strong>
                                            {order.customer?.phone ? ` · ${order.customer.phone}` : ''}
                                        </span>
                                        <span className="text-[#E05A26] font-medium">
                                            {order.delivery?.pickup_location_name || 'Factory Depot'}
                                        </span>
                                        <span>
                                            {(order.items || []).length} item{(order.items || []).length === 1 ? '' : 's'}
                                        </span>
                                    </div>

                                    {/* Expandable items */}
                                    {isExpanded && (
                                        <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap justify-between gap-4 text-xs">
                                            <div className="space-y-1 flex-1 min-w-[200px]">
                                                <p className="font-bold uppercase tracking-wider text-[10px] text-gray-400">Items Ordered</p>
                                                {(order.items || []).map((it, idx) => (
                                                    <div key={idx} className="flex justify-between text-gray-700">
                                                        <span>{it.qty} × {it.productName} ({it.unitLabel || 'Standard'})</span>
                                                        <span className="font-semibold">{formatKES(it.lineTotal)}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="text-right flex flex-col justify-end">
                                                <Link
                                                    href="/admin/schedule"
                                                    className="text-xs font-bold text-[#E05A26] hover:underline"
                                                >
                                                    View / Adjust Collection Schedule →
                                                </Link>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}