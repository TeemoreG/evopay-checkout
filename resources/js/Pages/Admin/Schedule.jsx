import { useState, useMemo } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDateShort = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-KE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

const toDateInputValue = (val) => {
    if (!val) return '';
    return String(val).slice(0, 10);
};

export default function AdminSchedule({ orders = [] }) {
    const today = new Date().toISOString().split('T')[0];
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [actionOrder, setActionOrder] = useState(null);
    const [form, setForm] = useState({
        confirmed_pickup_date: today,
        schedule_status: 'confirmed',
        schedule_notes: '',
    });
    const [saving, setSaving] = useState(false);

    // Active orders requiring collection scheduling
    const scheduleOrders = useMemo(() => {
        return orders.filter((o) => ['paid', 'picked_up'].includes(o.status));
    }, [orders]);

    const counts = {
        all: scheduleOrders.length,
        confirmed: scheduleOrders.filter((o) => o.schedule_status === 'confirmed').length,
        rescheduled: scheduleOrders.filter((o) => o.schedule_status === 'rescheduled').length,
        awaiting: scheduleOrders.filter((o) => !o.schedule_status || o.schedule_status === 'requested').length,
    };

    const filtered = useMemo(() => {
        return scheduleOrders.filter((order) => {
            if (filter === 'confirmed' && order.schedule_status !== 'confirmed') return false;
            if (filter === 'rescheduled' && order.schedule_status !== 'rescheduled') return false;
            if (filter === 'awaiting' && order.schedule_status && order.schedule_status !== 'requested') return false;

            const q = search.trim().toLowerCase();
            if (!q) return true;

            return (
                order.order_number?.toLowerCase().includes(q) ||
                order.customer?.name?.toLowerCase().includes(q) ||
                order.customer?.phone?.toLowerCase().includes(q) ||
                order.delivery?.pickup_location_name?.toLowerCase().includes(q)
            );
        });
    }, [scheduleOrders, filter, search]);

    const openAction = (order) => {
        const reqDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;
        const confDate = toDateInputValue(order.confirmed_pickup_date) || reqDate;

        setActionOrder(order);
        setForm({
            confirmed_pickup_date: confDate >= today ? confDate : today,
            schedule_status: order.schedule_status === 'rescheduled' ? 'rescheduled' : 'confirmed',
            schedule_notes: order.schedule_notes || '',
        });
    };

    const submit = (e) => {
        e.preventDefault();
        if (!actionOrder) return;
        setSaving(true);

        router.post(
            `/admin/orders/${actionOrder.id}/schedule`,
            form,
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
        <AdminLayout title="Collection Schedule — Nyumba Admin" workspace="shop">
            <Head title="Collection Schedule — Nyumba Admin" />

            {/* Header */}
            <div className="mb-6 pb-4 border-b border-gray-200 px-1">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#E05A26]">
                    Depot Logistics
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                    Collection Schedule
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Confirm requested customer collection slots or adjust loading dates.
                </p>
            </div>

            {/* Filter Pills & Search Bar */}
            <div className="space-y-3 mb-5">
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {[
                            { key: 'all', label: 'All Slots' },
                            { key: 'awaiting', label: 'Awaiting' },
                            { key: 'confirmed', label: 'Confirmed' },
                            { key: 'rescheduled', label: 'Rescheduled' },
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
                            placeholder="Search customer, order #, depot..."
                            className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#E05A26] shadow-2xs"
                        />
                    </div>
                </div>
            </div>

            {/* Schedule Cards Feed */}
            {filtered.length === 0 ? (
                <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center text-xs text-gray-500 shadow-xs">
                    No active collection appointments found.
                </div>
            ) : (
                <div className="space-y-2.5">
                    {filtered.map((order) => {
                        const reqDate = order.requested_pickup_date || order.delivery?.pickup_date;
                        const confDate = order.confirmed_pickup_date;
                        const isConfirmed = order.schedule_status === 'confirmed';
                        const isRescheduled = order.schedule_status === 'rescheduled';

                        const statusColor = isConfirmed
                            ? 'text-emerald-600'
                            : isRescheduled
                                ? 'text-sky-600'
                                : 'text-amber-600';

                        const statusLabel = isConfirmed
                            ? 'Confirmed'
                            : isRescheduled
                                ? 'Rescheduled'
                                : 'Awaiting Confirmation';

                        return (
                            <div
                                key={order.id}
                                onClick={() => openAction(order)}
                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                className="bg-white rounded-3xl border border-gray-200 p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-gray-300 transition cursor-pointer shadow-xs active:scale-[0.99]"
                            >
                                <div className="flex items-center gap-3.5 min-w-0">
                                    {/* Depot Pin Icon Badge */}
                                    <div className="w-12 h-12 rounded-2xl bg-[#FFF8F5] border border-[#E05A26]/20 text-[#E05A26] flex items-center justify-center flex-shrink-0 shadow-2xs">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                                        </svg>
                                    </div>

                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-extrabold text-sm text-gray-900 truncate">
                                                {order.customer?.name}
                                            </p>
                                            {/* Clean status font color (no pill, no dot) */}
                                            <span className={`text-xs font-bold ${statusColor}`}>
                                                · {statusLabel}
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-500 truncate mt-0.5">
                                            {order.order_number} · {order.customer?.phone}
                                        </p>

                                        <div className="text-[11px] text-gray-500 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                                            <span>Req: <strong className="text-gray-700">{formatDateShort(reqDate)}</strong></span>
                                            {confDate && (
                                                <span>Confirmed: <strong className="text-emerald-600">{formatDateShort(confDate)}</strong></span>
                                            )}
                                        </div>

                                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                            {order.delivery?.pickup_location_name || 'Pickup Depot'}
                                            {order.schedule_notes ? ` · Note: ${order.schedule_notes}` : ''}
                                        </p>
                                    </div>
                                </div>

                                {/* Price in Green & Action Button */}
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
            )}

            {/* ACTION MODAL (Mobile Bottom-Sheet on mobile, modal on desktop) */}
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
                                <p className="text-xs text-gray-500">
                                    Customer requested: {formatDateShort(actionOrder.requested_pickup_date || actionOrder.delivery?.pickup_date)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActionOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-3.5 text-xs">
                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Confirmed Collection Date *</label>
                                <input
                                    type="date"
                                    min={today}
                                    value={form.confirmed_pickup_date}
                                    onChange={(e) => setForm((prev) => ({ ...prev, confirmed_pickup_date: e.target.value }))}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Decision</label>
                                <select
                                    value={form.schedule_status}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_status: e.target.value }))}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                >
                                    <option value="confirmed">Confirm Date</option>
                                    <option value="rescheduled">Reschedule Loading Date</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-bold text-gray-700 mb-1">Depot Note / Instructions (Sent via SMS &amp; Email)</label>
                                <textarea
                                    rows="2"
                                    value={form.schedule_notes}
                                    onChange={(e) => setForm((prev) => ({ ...prev, schedule_notes: e.target.value }))}
                                    placeholder="e.g. Loading Bay 2 ready from 9:00 AM."
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-hidden focus:border-[#E05A26]"
                                />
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
                                    {saving ? 'Saving...' : 'Save & Notify'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}