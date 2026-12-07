import { useState } from 'react';
import { router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

const formatKES = (v) =>
    'KSh ' + Number(v || 0).toLocaleString('en-KE', { minimumFractionDigits: 0 });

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

const statusMeta = {
    paid: {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        label: 'Paid',
    },
    picked_up: {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
        label: 'Ready for Pickup',
    },
    collected: {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500',
        label: 'Collected',
    },
    pending: {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
        label: 'Pending Payment',
    },
    cancelled: {
        badge: 'bg-gray-100 text-gray-600 border-gray-200',
        dot: 'bg-gray-400',
        label: 'Cancelled',
    },
    failed: {
        badge: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-500',
        label: 'Failed',
    },
};

const scheduleMeta = {
    confirmed: {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Date Confirmed',
    },
    rescheduled: {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        label: 'Rescheduled by Depot',
    },
    requested: {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        label: 'Awaiting Confirmation',
    },
};

export default function AdminOrders({ orders = [] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [expandedId, setExpandedId] = useState(null);

    const [scheduleModalOrder, setScheduleModalOrder] = useState(null);
    const [scheduleForm, setScheduleForm] = useState({
        confirmed_pickup_date: '',
        schedule_status: 'confirmed',
        schedule_notes: '',
    });
    const [scheduleSaving, setScheduleSaving] = useState(false);

    const today = new Date().toISOString().split('T')[0];

    const counts = {
        all: orders.length,
        needs_schedule: orders.filter(
            (o) => o.status === 'paid' && (!o.schedule_status || o.schedule_status === 'requested')
        ).length,
        paid: orders.filter((o) => o.status === 'paid' || o.status === 'picked_up').length,
        collected: orders.filter((o) => o.status === 'delivered' || o.status === 'collected').length,
        pending: orders.filter((o) => o.status === 'pending').length,
        failed: orders.filter((o) => o.status === 'failed').length,
    };

    const filtered = orders.filter((order) => {
        if (filter !== 'all') {
            if (filter === 'needs_schedule') {
                if (!(order.status === 'paid' && (!order.schedule_status || order.schedule_status === 'requested'))) {
                    return false;
                }
            } else if (filter === 'paid') {
                if (order.status !== 'paid' && order.status !== 'picked_up') return false;
            } else if (filter === 'collected') {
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

    const settledOrders = orders.filter((o) =>
        ['paid', 'picked_up', 'delivered', 'collected'].includes(o.status)
    );
    const totalRevenue = settledOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const updateStatus = (order, newStatus) => {
        if (newStatus === 'delivered' && !confirm(`Mark order ${order.order_number} as collected?`)) {
            return;
        }

        router.post(
            `/admin/orders/${order.id}/status`,
            { status: newStatus },
            { preserveScroll: true }
        );
    };

    const openScheduleModal = (order) => {
        const requestedDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;
        const confirmedDate = toDateInputValue(order.confirmed_pickup_date) || requestedDate;

        setScheduleModalOrder(order);
        setScheduleForm({
            confirmed_pickup_date: confirmedDate >= today ? confirmedDate : today,
            schedule_status: order.schedule_status === 'rescheduled' ? 'rescheduled' : 'confirmed',
            schedule_notes: order.schedule_notes || '',
        });
    };

    const quickConfirmRequestedDate = (order) => {
        const requestedDate =
            toDateInputValue(order.requested_pickup_date) ||
            toDateInputValue(order.delivery?.pickup_date) ||
            today;

        if (requestedDate < today) {
            openScheduleModal(order);
            return;
        }

        router.post(
            `/admin/orders/${order.id}/schedule`,
            {
                confirmed_pickup_date: requestedDate,
                schedule_status: 'confirmed',
                schedule_notes: order.schedule_notes || '',
            },
            { preserveScroll: true }
        );
    };

    const submitSchedule = (e) => {
        e.preventDefault();
        if (!scheduleModalOrder) return;
        setScheduleSaving(true);

        router.post(
            `/admin/orders/${scheduleModalOrder.id}/schedule`,
            scheduleForm,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setScheduleModalOrder(null);
                    setScheduleSaving(false);
                },
                onError: () => setScheduleSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Orders & Collection Schedule — Nyumba Admin" workspace="shop">
            <div className="mb-8">
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                    Nyumba Shop Admin
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-dark mt-1">
                    Orders &amp; Collection Passes
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Confirm customer pickup dates, reschedule loading slots, and update collection status.
                </p>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Needs Schedule</p>
                    <p className="text-2xl font-extrabold text-amber-600 mt-1.5">{counts.needs_schedule}</p>
                </div>
                <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Paid Orders</p>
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
                            { key: 'needs_schedule', label: 'Needs Schedule' },
                            { key: 'paid', label: 'Paid / Ready' },
                            { key: 'collected', label: 'Collected' },
                            { key: 'pending', label: 'Pending' },
                            { key: 'failed', label: 'Failed' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setFilter(tab.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                                    filter === tab.key
                                        ? 'bg-brand-dark text-white shadow-xs'
                                        : 'text-gray-600 hover:text-brand-dark hover:bg-gray-50'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                        filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                                    }`}
                                >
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
                            const schedStatus = order.schedule_status || 'requested';
                            const sMeta = scheduleMeta[schedStatus] || scheduleMeta.requested;
                            const isExpanded = expandedId === order.id;

                            const requestedDate = order.requested_pickup_date || order.delivery?.pickup_date;
                            const confirmedDate = order.confirmed_pickup_date;
                            const mapsUrl = order.pickup_location?.google_maps_url || order.delivery?.google_maps_url;

                            return (
                                <div key={order.id} className="p-4 sm:p-5 hover:bg-gray-50/50 transition">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-bold text-sm text-brand-dark">
                                                {order.order_number}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badge}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                                {meta.label}
                                            </span>
                                            {['paid', 'picked_up'].includes(order.status) && (
                                                <span
                                                    className={`inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${sMeta.badge}`}
                                                >
                                                    {sMeta.label}
                                                </span>
                                            )}
                                            {order.mpesa_receipt && (
                                                <span className="text-[11px] font-semibold text-brand-dark bg-brand-light border border-brand-border px-2 py-0.5 rounded-md">
                                                    {order.mpesa_receipt}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="text-right mr-1">
                                                <p className="text-base font-extrabold text-brand-dark">
                                                    {formatKES(order.total_amount)}
                                                </p>
                                                <p className="text-[11px] text-gray-400">
                                                    {new Date(order.created_at).toLocaleString('en-KE')}
                                                </p>
                                            </div>

                                            {['paid', 'picked_up'].includes(order.status) && (
                                                <>
                                                    {schedStatus === 'requested' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => quickConfirmRequestedDate(order)}
                                                            className="bg-brand-primary text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-brand-secondary transition cursor-pointer"
                                                        >
                                                            Confirm Date
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openScheduleModal(order)}
                                                        className="bg-white border border-brand-border text-brand-dark px-3 py-1.5 rounded-lg text-xs font-bold hover:border-brand-primary transition cursor-pointer"
                                                    >
                                                        {schedStatus === 'requested' ? 'Adjust Date' : 'Reschedule'}
                                                    </button>
                                                </>
                                            )}

                                            {order.status === 'paid' && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateStatus(order, 'picked_up')}
                                                    className="bg-brand-dark text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-black transition cursor-pointer"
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
                                            {order.delivery?.pickup_location_name || 'Store Pickup'}
                                        </span>
                                        {requestedDate && (
                                            <span>
                                                Requested: <strong className="text-brand-dark">{formatDateShort(requestedDate)}</strong>
                                            </span>
                                        )}
                                        {confirmedDate && (
                                            <span>
                                                Confirmed: <strong className="text-emerald-700">{formatDateShort(confirmedDate)}</strong>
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
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                                                    Customer
                                                </p>
                                                <p className="font-semibold text-brand-dark">{order.customer?.name || '—'}</p>
                                                <p className="text-gray-600 text-xs">{order.customer?.phone || '—'}</p>
                                                {order.customer?.email && (
                                                    <p className="text-gray-500 text-xs">{order.customer.email}</p>
                                                )}

                                                <div className="mt-3">
                                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                                                        Fulfillment Status
                                                    </label>
                                                    <select
                                                        value={order.status}
                                                        onChange={(e) => updateStatus(order, e.target.value)}
                                                        className="bg-brand-input rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-dark"
                                                    >
                                                        <option value="pending">Pending Payment</option>
                                                        <option value="paid">Paid</option>
                                                        <option value="picked_up">Ready for Pickup</option>
                                                        <option value="delivered">Collected</option>
                                                        <option value="cancelled">Cancelled</option>
                                                        <option value="failed">Failed</option>
                                                    </select>
                                                </div>

                                                <div className="mt-3">
                                                    <a
                                                        href={`/receipts/${encodeURIComponent(order.order_number)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline"
                                                    >
                                                        <span>View Customer Receipt PDF</span>
                                                        <span>→</span>
                                                    </a>
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                                                    Collection Depot &amp; Schedule
                                                </p>
                                                <p className="font-bold text-brand-dark">
                                                    {order.delivery?.pickup_location_name || 'Depot Pickup'}
                                                </p>
                                                <p className="text-gray-600 text-xs mt-0.5">
                                                    {order.delivery?.pickup_location_address || 'Factory Depot'}
                                                </p>
                                                {mapsUrl && (
                                                    <a
                                                        href={mapsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-block text-xs font-bold text-brand-primary hover:underline mt-1"
                                                    >
                                                        See location on Google Maps →
                                                    </a>
                                                )}
                                                <div className="mt-2.5 space-y-1 text-xs">
                                                    <p className="text-gray-600">
                                                        Requested Date: <strong className="text-brand-dark">{formatDateShort(requestedDate)}</strong>
                                                    </p>
                                                    <p className="text-gray-600">
                                                        Confirmed Date:{' '}
                                                        <strong className={confirmedDate ? 'text-emerald-700' : 'text-amber-700'}>
                                                            {confirmedDate ? formatDateShort(confirmedDate) : 'Pending Depot Confirmation'}
                                                        </strong>
                                                    </p>
                                                </div>
                                                {order.schedule_notes && (
                                                    <p className="text-xs text-gray-600 mt-1.5">
                                                        Depot Note: {order.schedule_notes}
                                                    </p>
                                                )}
                                                {order.delivery?.pickup_notes && (
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        Customer Note: {order.delivery.pickup_notes}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                                                    Items
                                                </p>
                                                <ul className="space-y-1 text-xs text-gray-700">
                                                    {(order.items || []).map((item, idx) => (
                                                        <li key={idx} className="flex justify-between gap-2">
                                                            <span className="truncate">
                                                                {item.qty} x {item.productName} ({item.unitLabel})
                                                            </span>
                                                            <span className="font-semibold whitespace-nowrap">
                                                                {formatKES(item.lineTotal)}
                                                            </span>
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

            {/* Two-Way Schedule Confirmation Modal */}
            {scheduleModalOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl border border-brand-border p-6 max-w-md w-full shadow-2xl space-y-4">
                        <div className="flex items-start justify-between pb-3 border-b border-brand-border">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                                    Collection Schedule
                                </p>
                                <h3 className="text-lg font-extrabold text-brand-dark">
                                    {scheduleModalOrder.order_number}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Customer requested:{' '}
                                    <strong className="text-brand-dark">
                                        {formatDateShort(
                                            scheduleModalOrder.requested_pickup_date ||
                                                scheduleModalOrder.delivery?.pickup_date
                                        )}
                                    </strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setScheduleModalOrder(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer"
                                aria-label="Close"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submitSchedule} className="space-y-4 text-sm">
                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">
                                    Confirmed Collection Date *
                                </label>
                                <input
                                    type="date"
                                    min={today}
                                    value={scheduleForm.confirmed_pickup_date}
                                    onChange={(e) => {
                                        const newDate = e.target.value;
                                        const requested =
                                            toDateInputValue(scheduleModalOrder.requested_pickup_date) ||
                                            toDateInputValue(scheduleModalOrder.delivery?.pickup_date);
                                        setScheduleForm((prev) => ({
                                            ...prev,
                                            confirmed_pickup_date: newDate,
                                            schedule_status:
                                                requested && newDate !== requested ? 'rescheduled' : 'confirmed',
                                        }));
                                    }}
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">
                                    Decision
                                </label>
                                <select
                                    value={scheduleForm.schedule_status}
                                    onChange={(e) =>
                                        setScheduleForm((prev) => ({ ...prev, schedule_status: e.target.value }))
                                    }
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                >
                                    <option value="confirmed">Confirm Customer Date</option>
                                    <option value="rescheduled">Reschedule to New Date</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-brand-dark mb-1">
                                    Depot Instructions / Note (sent to customer via SMS &amp; Email)
                                </label>
                                <textarea
                                    rows="3"
                                    value={scheduleForm.schedule_notes}
                                    onChange={(e) =>
                                        setScheduleForm((prev) => ({ ...prev, schedule_notes: e.target.value }))
                                    }
                                    placeholder="e.g. Gate 2 loading bay open from 9:00 AM. Ask for Dispatch Officer Peter."
                                    className="w-full bg-brand-input rounded-xl px-4 py-2.5 text-sm"
                                />
                            </div>

                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setScheduleModalOrder(null)}
                                    className="w-1/3 bg-gray-100 text-brand-dark py-3 rounded-xl font-bold text-xs cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={scheduleSaving}
                                    className="w-2/3 bg-brand-primary text-white py-3 rounded-xl font-bold text-xs hover:bg-brand-secondary transition cursor-pointer disabled:opacity-50"
                                >
                                    {scheduleSaving ? 'Saving & Notifying...' : 'Confirm & Notify Customer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}