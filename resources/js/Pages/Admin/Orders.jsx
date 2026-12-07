import { useState } from 'react';
import { router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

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
            return 'text-gray-500';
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
        case 'failed':
            return 'Failed';
        default:
            return 'Pending';
    }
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

            {/* Filter Tabs */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="p-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
                        {[
                            { key: 'all', label: 'All Orders', countColor: 'text-gray-500' },
                            { key: 'paid', label: 'Active Paid', countColor: 'text-emerald-600' },
                            { key: 'collected', label: 'Collected', countColor: 'text-sky-600' },
                            { key: 'pending', label: 'Pending', countColor: 'text-amber-600' },
                        ].map((t) => {
                            const isSelected = filter === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setFilter(t.key)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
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
                            className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {/* Orders List */}
                {filtered.length === 0 ? (
                    <div className="p-10 text-center text-xs text-gray-400">No matching orders found.</div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((order) => {
                            const statusColor = getStatusColor(order.status);
                            const statusText = formatStatusText(order.status);

                            return (
                                <div key={order.id} className="p-3.5 sm:p-4 hover:bg-gray-50/60 transition flex flex-wrap items-center justify-between gap-3">
                                    {/* Order Info with clean text colors (NO pill backgrounds, NO dots) */}
                                    <div className="space-y-1 min-w-[200px]">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-gray-900">
                                                {order.order_number}
                                            </span>

                                            {/* Plain text color status (No highlight badge, no AI pill) */}
                                            <span className={`text-xs font-bold ${statusColor}`}>
                                                {statusText}
                                            </span>

                                            {/* Plain muted receipt reference */}
                                            {order.mpesa_receipt && (
                                                <span className="text-xs text-gray-400">
                                                    · {order.mpesa_receipt}
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            <strong className="text-gray-800 font-semibold">{order.customer?.name || 'Customer'}</strong>
                                            {order.customer?.phone ? ` · ${order.customer.phone}` : ''}
                                            <span className="text-gray-400"> · {order.delivery?.pickup_location_name || 'Pickup Depot'}</span>
                                        </p>
                                    </div>

                                    {/* Amount & Actions */}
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
                                                title="View Online Receipt"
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

            {/* Edit Modal */}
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

                            {/* Order Items */}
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