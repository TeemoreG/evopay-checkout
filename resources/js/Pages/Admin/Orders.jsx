import { useState } from 'react';
import { router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

const statusConfig = {
    paid: {
        label: 'Paid',
        pill: 'text-emerald-700 bg-emerald-50/70 border-emerald-200/80',
        dot: 'bg-emerald-500',
    },
    picked_up: {
        label: 'Ready for Pickup',
        pill: 'text-amber-800 bg-amber-50/70 border-amber-200/80',
        dot: 'bg-amber-500',
    },
    delivered: {
        label: 'Collected',
        pill: 'text-sky-700 bg-sky-50/70 border-sky-200/80',
        dot: 'bg-sky-500',
    },
    pending: {
        label: 'Pending',
        pill: 'text-gray-700 bg-gray-50 border-gray-200',
        dot: 'bg-gray-400',
    },
    cancelled: {
        label: 'Cancelled',
        pill: 'text-rose-700 bg-rose-50/60 border-rose-200/60',
        dot: 'bg-rose-400',
    },
    failed: {
        label: 'Failed',
        pill: 'text-rose-700 bg-rose-50/60 border-rose-200/60',
        dot: 'bg-rose-500',
    },
};

export default function AdminOrders({ orders = [] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [editingOrder, setEditingOrder] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [saving, setSaving] = useState(false);

    const counts = {
        all: orders.length,
        paid: orders.filter((o) => o.status === 'paid' || o.status === 'picked_up').length,
        collected: orders.filter((o) => o.status === 'delivered').length,
        pending: orders.filter((o) => o.status === 'pending').length,
    };

    const filtered = orders.filter((order) => {
        if (filter === 'paid' && order.status !== 'paid' && order.status !== 'picked_up') return false;
        if (filter === 'collected' && order.status !== 'delivered') return false;
        if (filter === 'pending' && order.status !== 'pending') return false;

        const q = search.trim().toLowerCase();
        if (!q) return true;

        return (
            order.order_number?.toLowerCase().includes(q) ||
            order.mpesa_receipt?.toLowerCase().includes(q) ||
            order.customer?.name?.toLowerCase().includes(q) ||
            order.customer?.phone?.toLowerCase().includes(q)
        );
    });

    const openEdit = (order) => {
        setEditingOrder(order);
        setNewStatus(order.status);
    };

    const handleSaveStatus = (e) => {
        e.preventDefault();
        if (!editingOrder) return;
        setSaving(true);

        router.post(
            `/admin/orders/${editingOrder.id}/status`,
            { status: newStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingOrder(null);
                    setSaving(false);
                },
                onError: () => setSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Shop Orders — Nyumba Admin" workspace="shop">
            {/* Header */}
            <div className="mb-6 pb-4 border-b border-gray-200 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                        Nyumba Shop
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                        Orders Directory
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        Overview of customer orders, payments, and fulfillment.
                    </p>
                </div>
            </div>

            {/* Filter Tabs with subtle professional fintech color tints */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5 p-1 bg-gray-50/80 rounded-xl border border-gray-200/70">
                        {[
                            { key: 'all', label: 'All Orders', countColor: 'text-gray-500' },
                            { key: 'paid', label: 'Active Paid', countColor: 'text-emerald-700' },
                            { key: 'collected', label: 'Collected', countColor: 'text-sky-700' },
                            { key: 'pending', label: 'Pending', countColor: 'text-amber-700' },
                        ].map((t) => {
                            const isSelected = filter === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setFilter(t.key)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                                        isSelected
                                            ? 'bg-white text-gray-900 shadow-xs border border-gray-200'
                                            : 'text-gray-500 hover:text-gray-900'
                                    }`}
                                >
                                    <span>{t.label}</span>
                                    <span className={`text-[10px] font-bold ${t.countColor}`}>
                                        {counts[t.key] ?? 0}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full sm:w-64">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search orders..."
                            className="w-full bg-white border border-gray-200 rounded-lg pl-3 pr-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {/* Table */}
                {filtered.length === 0 ? (
                    <div className="p-10 text-center text-xs text-gray-400">No matching orders found.</div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((order) => {
                            const meta = statusConfig[order.status] || statusConfig.pending;

                            return (
                                <div key={order.id} className="p-3.5 sm:p-4 hover:bg-gray-50/60 transition flex flex-wrap items-center justify-between gap-3">
                                    {/* Order Info */}
                                    <div className="space-y-1 min-w-[200px]">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-gray-900">
                                                {order.order_number}
                                            </span>

                                            {/* Refined subtle status pill */}
                                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${meta.pill}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                                <span>{meta.label}</span>
                                            </span>

                                            {order.mpesa_receipt && (
                                                <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50/60 px-1.5 py-0.5 rounded border border-emerald-100">
                                                    {order.mpesa_receipt}
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            <strong className="text-gray-800 font-semibold">{order.customer?.name || 'Customer'}</strong>
                                            {order.customer?.phone ? ` · ${order.customer.phone}` : ''}
                                            <span className="text-gray-400"> · {order.delivery?.pickup_location_name || 'Depot'}</span>
                                        </p>
                                    </div>

                                    {/* Amount & Quiet Edit Button */}
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="text-sm font-extrabold text-gray-900">
                                                {formatKES(order.total_amount)}
                                            </p>
                                            <p className="text-[10px] text-gray-400">
                                                {new Date(order.created_at).toLocaleDateString('en-KE')}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <a
                                                href={`/receipts/${encodeURIComponent(order.order_number)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-1.5 text-gray-500 hover:text-[#E05A26] hover:bg-[#E05A26]/10 rounded-lg transition"
                                                title="View Receipt"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                    <polyline points="14 2 14 8 20 8" />
                                                </svg>
                                            </a>

                                            <button
                                                type="button"
                                                onClick={() => openEdit(order)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-semibold transition cursor-pointer"
                                                title="Edit Order"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                                </svg>
                                                <span>Edit</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Quiet Edit Modal */}
            {editingOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-5 max-w-sm w-full shadow-xl space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="font-extrabold text-sm text-gray-900">{editingOrder.order_number}</h3>
                                <p className="text-xs text-gray-500">{editingOrder.customer?.name} · {formatKES(editingOrder.total_amount)}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer text-xs"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveStatus} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-semibold text-gray-700 mb-1">Update Status</label>
                                <select
                                    value={newStatus}
                                    onChange={(e) => setNewStatus(e.target.value)}
                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                >
                                    <option value="pending">Pending Payment</option>
                                    <option value="paid">Paid</option>
                                    <option value="picked_up">Ready for Pickup</option>
                                    <option value="delivered">Collected</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                            {/* Order Items Snapshot */}
                            <div className="border border-gray-100 rounded-lg p-2.5 bg-gray-50/50 space-y-1">
                                <p className="text-[10px] font-bold uppercase text-gray-400">Order Items</p>
                                {(editingOrder.items || []).map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-gray-700 text-[11px]">
                                        <span>{it.qty} × {it.productName}</span>
                                        <span className="font-semibold">{formatKES(it.lineTotal)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingOrder(null)}
                                    className="w-1/3 bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-2/3 bg-[#E05A26] text-white py-2 rounded-lg font-semibold hover:bg-[#c94d1d] transition cursor-pointer disabled:opacity-50"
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