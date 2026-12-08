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

    // Track actionable numbers for executive dashboard
    const metrics = useMemo(() => {
        let todayCount = 0;
        let awaitingCount = 0;
        let rescheduledCount = 0;
        let totalValue = 0;

        scheduleOrders.forEach((o) => {
            const dateStr = o.confirmed_pickup_date || o.requested_pickup_date || o.delivery?.pickup_date;
            if (dateStr && String(dateStr).slice(0, 10) === today) {
                todayCount += 1;
            }
            if (!o.schedule_status || o.schedule_status === 'requested') {
                awaitingCount += 1;
            }
            if (o.schedule_status === 'rescheduled') {
                rescheduledCount += 1;
            }
            totalValue += Number(o.total_amount || 0);
        });

        return { todayCount, awaitingCount, rescheduledCount, totalValue };
    }, [scheduleOrders, today]);

    const counts = {
        all: scheduleOrders.length,
        awaiting: metrics.awaitingCount,
        confirmed: scheduleOrders.filter((o) => o.schedule_status === 'confirmed').length,
        rescheduled: metrics.rescheduledCount,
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
            <div className="mb-5 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                        Depot Logistics
                    </span>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                        Collection Schedule
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Operational queue for factory loading bays and customer collection appointments.
                    </p>
                </div>
            </div>

            {/* Quick-Stat Executive KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Today's Pickups
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
                        {metrics.todayCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Awaiting Confirmation
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1 tabular-nums">
                        {metrics.awaitingCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Rescheduled Slots
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-sky-600 mt-1 tabular-nums">
                        {metrics.rescheduledCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Active Queue Value
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
                        {formatMoney(metrics.totalValue)} <span className="text-xs text-slate-400 font-semibold">KES</span>
                    </p>
                </div>
            </div>

            {/* Filter Pills & Search */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden mb-4">
                <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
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
                            placeholder="Filter depot, customer, order #..."
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {/* High-Contrast Full-Width Operational Data Table */}
                {filtered.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400">
                        No collection appointments match your search.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-100/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3 px-4">Order Ref</th>
                                    <th className="py-3 px-4">Customer</th>
                                    <th className="py-3 px-4">Pickup Depot</th>
                                    <th className="py-3 px-4">Collection Date</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Amount</th>
                                    <th className="py-3 px-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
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
                                            : 'Awaiting';

                                    return (
                                        <tr
                                            key={order.id}
                                            onClick={() => openAction(order)}
                                            className="hover:bg-slate-50/80 transition cursor-pointer group"
                                        >
                                            {/* Order Ref */}
                                            <td className="py-3 px-4 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                                {order.order_number}
                                            </td>

                                            {/* Customer & Phone */}
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <p className="font-bold text-slate-800">{order.customer?.name || 'Walk-in'}</p>
                                                <p className="text-[11px] text-slate-400 tabular-nums">{order.customer?.phone || '—'}</p>
                                            </td>

                                            {/* Depot Location (Bold & prominent for logistics) */}
                                            <td className="py-3 px-4">
                                                <p className="font-extrabold text-slate-900 text-xs truncate max-w-[200px]">
                                                    {order.delivery?.pickup_location_name || 'Athi River Plant'}
                                                </p>
                                                {order.schedule_notes && (
                                                    <p className="text-[10px] text-slate-400 italic truncate max-w-[200px]">
                                                        {order.schedule_notes}
                                                    </p>
                                                )}
                                            </td>

                                            {/* Collection Date (Highlighted key operational metric) */}
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                {confDate ? (
                                                    <div>
                                                        <span className="font-black text-slate-900 text-xs tabular-nums block">
                                                            {formatDateShort(confDate)}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 tabular-nums">
                                                            Req: {formatDateShort(reqDate)}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <span className="font-bold text-amber-700 text-xs tabular-nums block">
                                                            {formatDateShort(reqDate)}
                                                        </span>
                                                        <span className="text-[10px] text-amber-600 font-semibold">
                                                            Awaiting approval
                                                        </span>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Status (Plain color, no AI pill) */}
                                            <td className="py-3 px-4 font-bold whitespace-nowrap">
                                                <span className={statusColor}>
                                                    {statusLabel}
                                                </span>
                                            </td>

                                            {/* Amount */}
                                            <td className="py-3 px-4 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                                                {formatMoney(order.total_amount)}
                                            </td>

                                            {/* Action Button */}
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openAction(order);
                                                    }}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#E05A26] hover:text-[#E05A26] text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer"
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
                )}
            </div>

            {/* Rich Action & Preview Modal (Focused pass feel) */}
            {actionOrder && (
                <div
                    onClick={() => setActionOrder(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-slate-200 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26] block">
                                    Depot Pass Action
                                </span>
                                <h3 className="text-base font-black tracking-tight tabular-nums mt-0.5">
                                    {actionOrder.order_number}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActionOrder(null)}
                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Customer & Depot Overview Cards */}
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Customer</span>
                                    <p className="font-extrabold text-slate-900 mt-0.5">{actionOrder.customer?.name}</p>
                                    <p className="text-slate-500 tabular-nums">{actionOrder.customer?.phone}</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Order Value</span>
                                    <p className="font-black text-slate-900 mt-0.5 tabular-nums">
                                        {formatMoney(actionOrder.total_amount)} KES
                                    </p>
                                    <p className="text-emerald-600 font-bold">Paid &amp; Verified</p>
                                </div>
                            </div>

                            {/* Depot Location Callout */}
                            <div className="border border-slate-200 rounded-2xl p-3.5 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E05A26] block">
                                    Selected Pickup Depot
                                </span>
                                <p className="font-extrabold text-slate-900 text-xs">
                                    {actionOrder.delivery?.pickup_location_name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                    {actionOrder.delivery?.pickup_location_address}
                                </p>
                                {actionOrder.delivery?.google_maps_url && (
                                    <a
                                        href={actionOrder.delivery.google_maps_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05A26] hover:underline pt-1"
                                    >
                                        <span>Directions on Google Maps</span>
                                        <span>↗</span>
                                    </a>
                                )}
                            </div>

                            {/* Items Breakdown Snapshot */}
                            <div className="border border-slate-200 rounded-2xl p-3 bg-slate-50/50 space-y-1">
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Loading Bay Items</span>
                                {(actionOrder.items || []).map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-slate-700 text-xs">
                                        <span>{it.qty} × {it.productName} ({it.unitLabel || 'Standard'})</span>
                                        <span className="font-bold tabular-nums">{formatMoney(it.lineTotal)}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Date Form */}
                            <form onSubmit={submit} className="space-y-3 pt-1 text-xs">
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">
                                        Confirmed Collection Date *
                                    </label>
                                    <input
                                        type="date"
                                        min={today}
                                        value={form.confirmed_pickup_date}
                                        onChange={(e) => setForm((prev) => ({ ...prev, confirmed_pickup_date: e.target.value }))}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 tabular-nums focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Schedule Decision</label>
                                    <select
                                        value={form.schedule_status}
                                        onChange={(e) => setForm((prev) => ({ ...prev, schedule_status: e.target.value }))}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    >
                                        <option value="confirmed">Confirm Customer Slot</option>
                                        <option value="rescheduled">Reschedule Loading Date</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">
                                        Depot Instructions / Driver Notes (Sent via SMS &amp; Email)
                                    </label>
                                    <textarea
                                        rows="2"
                                        value={form.schedule_notes}
                                        onChange={(e) => setForm((prev) => ({ ...prev, schedule_notes: e.target.value }))}
                                        placeholder="e.g. Loading Bay 2 ready from 9:00 AM."
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>

                                <div className="flex gap-2.5 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setActionOrder(null)}
                                        className="w-1/3 bg-slate-100 text-slate-700 py-3 rounded-2xl font-bold cursor-pointer hover:bg-slate-200 transition"
                                    >
                                        Close
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="w-2/3 bg-[#E05A26] text-white py-3 rounded-2xl font-bold hover:bg-[#CF501D] transition cursor-pointer active:scale-95 disabled:opacity-50"
                                    >
                                        {saving ? 'Saving...' : 'Save & Notify Customer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}