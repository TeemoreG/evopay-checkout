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

    const scheduleOrders = useMemo(() => {
        return orders.filter((o) => ['paid', 'picked_up'].includes(o.status));
    }, [orders]);

    const metrics = useMemo(() => {
        let overdueCount = 0;
        let awaitingCount = 0;
        let confirmedCount = 0;
        let totalValue = 0;

        scheduleOrders.forEach((o) => {
            const rawDate = o.confirmed_pickup_date || o.requested_pickup_date || o.delivery?.pickup_date;
            const dateStr = rawDate ? String(rawDate).slice(0, 10) : null;

            if (dateStr && dateStr <= today) {
                overdueCount += 1;
            }
            if (!o.schedule_status || o.schedule_status === 'requested' || o.schedule_status === 'rescheduled_by_customer') {
                awaitingCount += 1;
            }
            if (o.schedule_status === 'confirmed') {
                confirmedCount += 1;
            }
            totalValue += Number(o.total_amount || 0);
        });

        return { overdueCount, awaitingCount, confirmedCount, totalValue };
    }, [scheduleOrders, today]);

    const counts = {
        all: scheduleOrders.length,
        overdue: metrics.overdueCount,
        awaiting: metrics.awaitingCount,
        confirmed: metrics.confirmedCount,
        rescheduled: scheduleOrders.filter((o) => o.schedule_status === 'rescheduled').length,
    };

    const filtered = useMemo(() => {
        return scheduleOrders.filter((order) => {
            const rawDate = order.confirmed_pickup_date || order.requested_pickup_date || order.delivery?.pickup_date;
            const dateStr = rawDate ? String(rawDate).slice(0, 10) : null;

            if (filter === 'overdue' && !(dateStr && dateStr <= today)) return false;
            if (filter === 'confirmed' && order.schedule_status !== 'confirmed') return false;
            if (filter === 'rescheduled' && order.schedule_status !== 'rescheduled') return false;
            if (
                filter === 'awaiting' &&
                order.schedule_status &&
                !['requested', 'rescheduled_by_customer'].includes(order.schedule_status)
            ) {
                return false;
            }

            const q = search.trim().toLowerCase();
            if (!q) return true;

            return (
                order.order_number?.toLowerCase().includes(q) ||
                order.customer?.name?.toLowerCase().includes(q) ||
                order.customer?.phone?.toLowerCase().includes(q) ||
                order.delivery?.pickup_location_name?.toLowerCase().includes(q)
            );
        });
    }, [scheduleOrders, filter, search, today]);

    const openAction = (order) => {
        const reqDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;
        const confDate =
            order.schedule_status === 'rescheduled_by_customer'
                ? reqDate
                : toDateInputValue(order.confirmed_pickup_date) || reqDate;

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
            `/shop-admin/orders/${actionOrder.id}/schedule`,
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

    const getScheduleBadge = (order) => {
        if (order.schedule_status === 'confirmed') {
            return { color: 'text-emerald-600', label: 'Confirmed' };
        }
        if (order.schedule_status === 'rescheduled') {
            return { color: 'text-sky-600', label: 'Rescheduled' };
        }
        if (order.schedule_status === 'rescheduled_by_customer') {
            return { color: 'text-[#E05A26]', label: 'Customer Requested' };
        }
        return { color: 'text-amber-600', label: 'Awaiting' };
    };

    return (
        <AdminLayout title="Collection Schedule — Nyumba Cement" workspace="shop">
            <Head title="Collection Schedule — Nyumba Cement" />

            {/* Header */}
            <div className="mb-4 flex flex-wrap justify-between items-end gap-3">
                <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                        Depot Logistics
                    </span>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
                        Collection Schedule
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Operational queue for factory loading bays, overdue alerts, and collection appointments.
                    </p>
                </div>
            </div>

            {/* Quick-Stat Executive KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Due / Overdue Uncollected
                    </span>
                    <p className="text-lg sm:text-xl font-black text-rose-600 mt-0.5 tabular-nums">
                        {metrics.overdueCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Awaiting Confirmation
                    </span>
                    <p className="text-lg sm:text-xl font-black text-amber-600 mt-0.5 tabular-nums">
                        {metrics.awaitingCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Confirmed Slots
                    </span>
                    <p className="text-lg sm:text-xl font-black text-emerald-600 mt-0.5 tabular-nums">
                        {metrics.confirmedCount}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Active Queue Value
                    </span>
                    <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                        {formatMoney(metrics.totalValue)} <span className="text-[11px] text-slate-400 font-semibold">KES</span>
                    </p>
                </div>
            </div>

            {/* Filter Pills & Data View */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
                <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/50">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {[
                            { key: 'all', label: 'All Slots' },
                            { key: 'overdue', label: 'Due / Overdue' },
                            { key: 'awaiting', label: 'Awaiting' },
                            { key: 'confirmed', label: 'Confirmed' },
                            { key: 'rescheduled', label: 'Rescheduled' },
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
                            placeholder="Filter depot, customer, order #..."
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-[#E05A26]"
                        />
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400">
                        No collection appointments match your search.
                    </div>
                ) : (
                    <>
                        {/* MOBILE VIEW */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {filtered.map((order) => {
                                const reqDate = order.requested_pickup_date || order.delivery?.pickup_date;
                                const confDate = order.confirmed_pickup_date;
                                const effDate = toDateInputValue(
                                    order.schedule_status === 'rescheduled_by_customer' ? reqDate : (confDate || reqDate)
                                );
                                const isOverdue = effDate && effDate < today;
                                const isDueToday = effDate && effDate === today;
                                const badge = getScheduleBadge(order);

                                return (
                                    <div
                                        key={order.id}
                                        onClick={() => openAction(order)}
                                        className="p-3.5 flex items-center justify-between gap-3 active:bg-slate-50 transition cursor-pointer"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-extrabold text-xs text-slate-900 truncate">
                                                    {order.customer?.name || 'Customer'}
                                                </span>
                                                <span className={`text-[11px] font-bold ${badge.color}`}>
                                                    · {badge.label}
                                                </span>
                                            </div>

                                            <p className="text-[11px] font-bold text-slate-700 truncate">
                                                {order.delivery?.pickup_location_name || 'Athi River Plant'}
                                            </p>

                                            <p className="text-[11px] text-slate-500 tabular-nums">
                                                {order.order_number} · {formatDateShort(order.schedule_status === 'rescheduled_by_customer' ? reqDate : (confDate || reqDate))}
                                                {isOverdue && <span className="text-rose-600 font-bold ml-1.5">· Overdue</span>}
                                                {isDueToday && <span className="text-amber-600 font-bold ml-1.5">· Due Today</span>}
                                            </p>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p className="text-xs font-extrabold text-slate-900 tabular-nums">
                                                {formatMoney(order.total_amount)}
                                            </p>
                                            <span className="text-[10px] font-bold text-[#E05A26]">
                                                Action →
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* DESKTOP VIEW */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-100/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        <th className="py-2.5 px-3.5">Order Ref</th>
                                        <th className="py-2.5 px-3.5">Customer</th>
                                        <th className="py-2.5 px-3.5">Pickup Depot</th>
                                        <th className="py-2.5 px-3.5">Collection Date</th>
                                        <th className="py-2.5 px-3.5">Status</th>
                                        <th className="py-2.5 px-3.5 text-right">Amount</th>
                                        <th className="py-2.5 px-3.5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filtered.map((order) => {
                                        const reqDate = order.requested_pickup_date || order.delivery?.pickup_date;
                                        const confDate = order.confirmed_pickup_date;
                                        const shownDate = order.schedule_status === 'rescheduled_by_customer' ? reqDate : (confDate || reqDate);
                                        const effDate = toDateInputValue(shownDate);
                                        const isOverdue = effDate && effDate < today;
                                        const isDueToday = effDate && effDate === today;
                                        const badge = getScheduleBadge(order);

                                        return (
                                            <tr
                                                key={order.id}
                                                onClick={() => openAction(order)}
                                                className="hover:bg-slate-50/80 transition cursor-pointer group"
                                            >
                                                <td className="py-2.5 px-3.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                                    {order.order_number}
                                                </td>

                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <p className="font-bold text-slate-800">{order.customer?.name || 'Walk-in'}</p>
                                                    <p className="text-[11px] text-slate-400 tabular-nums">{order.customer?.phone || '—'}</p>
                                                </td>

                                                <td className="py-2.5 px-3.5">
                                                    <p className="font-extrabold text-slate-900 truncate max-w-[200px]">
                                                        {order.delivery?.pickup_location_name || 'Athi River Plant'}
                                                    </p>
                                                    {(order.delivery?.reschedule_reason || order.schedule_notes) && (
                                                        <p className="text-[10px] text-slate-400 truncate max-w-[200px]">
                                                            {order.schedule_status === 'rescheduled_by_customer'
                                                                ? order.delivery?.reschedule_reason
                                                                : order.schedule_notes}
                                                        </p>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                                    <div>
                                                        <span className={`font-black text-xs tabular-nums block ${
                                                            isOverdue ? 'text-rose-600' : confDate && order.schedule_status !== 'rescheduled_by_customer' ? 'text-slate-900' : 'text-amber-700'
                                                        }`}>
                                                            {formatDateShort(shownDate)}
                                                            {isOverdue && <span className="ml-1.5 text-[10px] font-bold text-rose-600">(Overdue)</span>}
                                                            {isDueToday && <span className="ml-1.5 text-[10px] font-bold text-amber-600">(Today)</span>}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 tabular-nums">
                                                            {order.schedule_status === 'rescheduled_by_customer'
                                                                ? 'New date requested by buyer'
                                                                : confDate
                                                                    ? `Req: ${formatDateShort(reqDate)}`
                                                                    : 'Awaiting approval'}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="py-2.5 px-3.5 font-bold whitespace-nowrap">
                                                    <span className={badge.color}>{badge.label}</span>
                                                </td>

                                                <td className="py-2.5 px-3.5 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                                                    {formatMoney(order.total_amount)}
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

            {/* LIGHT CLEAN SLIDE-OVER SCHEDULE INSPECTOR */}
            {actionOrder && (
                <div
                    onClick={() => setActionOrder(null)}
                    className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-lg h-full flex flex-col border-l border-slate-200 shadow-2xl"
                    >
                        <div className="px-5 py-3.5 border-b border-slate-200 bg-white text-slate-900 flex items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => setActionOrder(null)}
                                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition"
                                    title="Back to Schedule"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                    </svg>
                                </button>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#E05A26]">
                                        Depot Pass &amp; Slot Confirmation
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

                        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFC]">
                            {actionOrder.schedule_status === 'rescheduled_by_customer' && (
                                <div className="bg-orange-50 border border-[#E05A26]/30 rounded-2xl p-3.5 text-xs space-y-1">
                                    <p className="font-extrabold text-[#E05A26]">Customer Requested Date Change</p>
                                    <p className="text-slate-700">
                                        Requested Date: <strong>{formatDateShort(actionOrder.requested_pickup_date)}</strong>
                                    </p>
                                    {actionOrder.delivery?.reschedule_reason && (
                                        <p className="text-slate-600">Reason: {actionOrder.delivery.reschedule_reason}</p>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Customer</span>
                                    <p className="font-extrabold text-slate-900 mt-0.5">{actionOrder.customer?.name}</p>
                                    <p className="text-slate-500 tabular-nums">{actionOrder.customer?.phone}</p>
                                </div>
                                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Order Value</span>
                                    <p className="font-black text-emerald-600 mt-0.5 tabular-nums">
                                        + {formatMoney(actionOrder.total_amount)} KES
                                    </p>
                                    <p className="text-slate-500 font-semibold">
                                        Requested: {formatDateShort(actionOrder.requested_pickup_date || actionOrder.delivery?.pickup_date)}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E05A26] block">
                                    Selected Pickup Depot
                                </span>
                                <p className="font-extrabold text-slate-900 text-xs">
                                    {actionOrder.delivery?.pickup_location_name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                    {actionOrder.delivery?.pickup_location_address}
                                </p>
                                {(actionOrder.pickup_location?.google_maps_url || actionOrder.delivery?.google_maps_url) && (
                                    <a
                                        href={actionOrder.pickup_location?.google_maps_url || actionOrder.delivery?.google_maps_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05A26] hover:underline pt-1"
                                    >
                                        <span>Directions on Google Maps</span>
                                        <span>↗</span>
                                    </a>
                                )}
                            </div>

                            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-1.5">
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">Loading Bay Items</span>
                                {(actionOrder.items || []).map((it, idx) => (
                                    <div key={idx} className="flex justify-between text-slate-700 text-xs py-1 border-b border-slate-50 last:border-0">
                                        <span>{it.qty} × {it.productName} ({it.unitLabel || 'Standard'})</span>
                                        <span className="font-bold text-slate-900 tabular-nums">{formatMoney(it.lineTotal)}</span>
                                    </div>
                                ))}
                            </div>

                            <form id="schedule-confirm-form" onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3.5 text-xs">
                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">
                                        Confirmed Collection Date *
                                    </label>
                                    <input
                                        type="date"
                                        min={today}
                                        value={form.confirmed_pickup_date}
                                        onChange={(e) => setForm((prev) => ({ ...prev, confirmed_pickup_date: e.target.value }))}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 tabular-nums focus:outline-hidden focus:border-[#E05A26]"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block font-bold text-slate-700 mb-1">Schedule Decision</label>
                                    <select
                                        value={form.schedule_status}
                                        onChange={(e) => setForm((prev) => ({ ...prev, schedule_status: e.target.value }))}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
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
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:border-[#E05A26]"
                                    />
                                </div>
                            </form>
                        </div>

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
                                form="schedule-confirm-form"
                                disabled={saving}
                                className="w-2/3 bg-[#E05A26] hover:bg-[#CF501D] text-white py-3 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save & Notify Customer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}