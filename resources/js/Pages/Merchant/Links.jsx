import { useState } from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const isSessionExpired = (session) => {
    if (session.status !== 'pending') return false;
    if (session.expires_at) {
        return Date.now() > new Date(session.expires_at).getTime();
    }
    const createdAt = new Date(session.created_at).getTime();
    return Date.now() - createdAt > 30 * 60 * 1000;
};

function PayLinkNavIcon({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-11 h-11">
                            <defs>
                                <linearGradient id="evopayDashPayLinkGrad" x1="7" y1="22" x2="38" y2="42" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="#E45C25" />
                                    <stop offset="100%" stopColor="#F48356" />
                                </linearGradient>
                            </defs>
                            <circle cx="34" cy="30" r="24" fill="#FFF1EB" />
                            <rect x="27" y="10" width="24" height="44" rx="5" fill="#14171D" />
                            <rect x="29.5" y="12.5" width="19" height="39" rx="3.2" fill="#F8FAFC" />
                            <rect x="35.5" y="14.5" width="7" height="1.8" rx="0.9" fill="#14171D" />
                            <rect x="7" y="22" width="31" height="20" rx="3.5" fill="url(#evopayDashPayLinkGrad)" />
                            <rect x="7" y="26.5" width="31" height="4" fill="#14171D" fillOpacity="0.9" />
                            <rect x="10.5" y="34" width="11" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.95" />
                            <circle cx="41" cy="39" r="10.5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
                            <path d="M39.5 36.2h-2.3a2.8 2.8 0 000 5.6h2.3" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
                            <path d="M42.5 36.2h2.3a2.8 2.8 0 010 5.6h-2.3" stroke="#14171D" strokeWidth="2.5" strokeLinecap="round" />
                            <path d="M38.5 39h5" stroke="#E45C25" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
    );
}

function ShareBoxIcon({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v13" />
            <path d="M16 7l-4-4-4 4" />
            <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
        </svg>
    );
}

function QrCodeIcon({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3h7v7H3z" />
            <path d="M14 3h7v7h-7z" />
            <path d="M3 14h7v7H3z" />
            <path d="M14 14h3v3h-3z" />
            <path d="M21 14v3" />
            <path d="M17 21h4" />
        </svg>
    );
}

export default function MerchantLinks({ merchant, paymentLinks = [] }) {
    const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
    const [editingLink, setEditingLink] = useState(null);
    const [inspectLink, setInspectLink] = useState(null);
    const [qrModalLink, setQrModalLink] = useState(null);
    const [createdLink, setCreatedLink] = useState(null);
    const [copiedKey, setCopiedKey] = useState(null);
    const [linkSaving, setLinkSaving] = useState(false);
    const [linkError, setLinkError] = useState(null);

    const [linkForm, setLinkForm] = useState({
        title: '',
        description: '',
        amount: '',
        customer_name: '',
        customer_phone: '',
        expires_hours: '168',
    });

    const paidCount = paymentLinks.filter((pl) => pl.status === 'paid').length;
    const activeCount = paymentLinks.filter((pl) => pl.status === 'pending' && !isSessionExpired(pl)).length;

    const copyText = (key, value) => {
        if (!value) return;
        navigator.clipboard?.writeText(value);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 1800);
    };

    const CopyIcon = ({ copied }) =>
        copied ? (
            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
        ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
            </svg>
        );

    const openCreateModal = () => {
        setEditingLink(null);
        setCreatedLink(null);
        setLinkError(null);
        setLinkForm({
            title: '',
            description: '',
            amount: '',
            customer_name: '',
            customer_phone: '',
            expires_hours: '168',
        });
        setIsLinkModalOpen(true);
    };

    const openEditModal = (pl) => {
        setEditingLink(pl);
        setCreatedLink(null);
        setLinkError(null);
        setLinkForm({
            title: pl.metadata?.title || '',
            description: pl.metadata?.description || '',
            amount: String(pl.amount || ''),
            customer_name: pl.customer?.name || '',
            customer_phone: pl.customer?.phone || '',
            expires_hours: '168',
        });
        setIsLinkModalOpen(true);
    };

    const submitPaymentLink = async (e) => {
        e.preventDefault();
        setLinkError(null);
        setLinkSaving(true);

        try {
            if (editingLink) {
                const res = await axios.put(`/merchant/payment-links/${editingLink.id}`, linkForm);
                setCreatedLink(res.data.payment_link);
                setEditingLink(null);
            } else {
                const res = await axios.post('/merchant/payment-links', linkForm);
                setCreatedLink(res.data.payment_link);
            }
            router.reload({ only: ['paymentLinks'] });
        } catch (err) {
            const errs = err.response?.data?.errors;
            if (errs) {
                setLinkError(Object.values(errs).flat()[0]);
            } else {
                setLinkError(err.response?.data?.message || 'Could not save payment link.');
            }
        } finally {
            setLinkSaving(false);
        }
    };

    const deleteLink = (pl) => {
        if (confirm(`Delete payment link "${pl.metadata?.title || pl.merchant_reference}"?`)) {
            router.delete(`/merchant/payment-links/${pl.id}`, { preserveScroll: true });
        }
    };

    const whatsappShareUrl = (link) => {
        const title = link.metadata?.title || link.title || 'Payment';
        const msg = `Pay ${merchant.name} (${title}): ${formatMoney(link.amount)} KES via Evopay -> ${link.checkout_url}`;
        return `https://wa.me/?text=${encodeURIComponent(msg)}`;
    };

    const getQrCodeUrl = (url) => {
        return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`;
    };

    return (
        <MerchantLayout title={`Payment Links — ${merchant.name}`} merchant={merchant}>
            {/* Header + Stat Summary */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-[#E45C25]/15 text-[#E45C25] flex items-center justify-center flex-shrink-0 p-2">
                            <PayLinkNavIcon className="w-full h-full" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight truncate">
                                Payment Links
                            </h1>
                            <p className="text-xs text-gray-500 truncate">
                                Share branded checkout links for M-Pesa & Card.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="bg-[#E45C25] hover:bg-[#CF501D] text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-2xl transition cursor-pointer inline-flex items-center gap-1.5 active:scale-95 shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span>New Link</span>
                    </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-gray-100 text-xs">
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Total</span>
                        <span className="font-extrabold text-gray-900 mt-0.5 block">{paymentLinks.length}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Active</span>
                        <span className="font-extrabold text-[#E45C25] mt-0.5 block">{activeCount}</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Paid</span>
                        <span className="font-extrabold text-emerald-600 mt-0.5 block">{paidCount}</span>
                    </div>
                </div>
            </section>

            {/* Links List */}
            <section className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
                {paymentLinks.length === 0 ? (
                    <div className="p-12 text-center space-y-3">
                        <p className="text-sm font-semibold text-gray-700">No payment links created yet</p>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto">
                            Generate a branded Evopay link in seconds and send it to customers via WhatsApp or SMS.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="bg-[#E45C25] text-white text-xs font-bold px-5 py-2.5 rounded-2xl cursor-pointer"
                        >
                            Create First Payment Link
                        </button>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {paymentLinks.map((pl) => {
                            const isPaid = pl.status === 'paid';
                            const expired = isSessionExpired(pl);

                            return (
                                <div
                                    key={pl.id}
                                    onClick={() => setInspectLink(pl)}
                                    className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition cursor-pointer"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 p-2.5 ${
                                            isPaid
                                                ? 'bg-emerald-50 text-emerald-600'
                                                : expired
                                                    ? 'bg-gray-100 text-gray-400'
                                                    : 'bg-[#E45C25]/15 text-[#E45C25]'
                                        }`}>
                                            <PayLinkNavIcon className="w-full h-full" />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                                                {pl.metadata?.title || pl.merchant_reference}
                                            </p>
                                            <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                <span className="font-mono">{pl.merchant_reference}</span>
                                                {pl.customer?.name ? ` · ${pl.customer.name}` : ''}
                                                {' · '}
                                                <span className={isPaid ? 'text-emerald-600 font-semibold' : expired ? 'text-gray-400' : 'text-[#E45C25] font-semibold'}>
                                                    {isPaid ? 'Paid' : expired ? 'Expired' : 'Active'}
                                                </span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                                        <p className="font-bold text-xs sm:text-sm text-gray-900">
                                            {formatMoney(pl.amount)}
                                        </p>

                                        {/* QR Code Action Button */}
                                        <button
                                            type="button"
                                            onClick={() => setQrModalLink(pl)}
                                            className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer transition"
                                            title="Generate QR Code"
                                        >
                                            <QrCodeIcon className="w-4 h-4" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => copyText(`pl-${pl.id}`, pl.checkout_url)}
                                            className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer transition"
                                            title="Copy Payment Link"
                                        >
                                            <CopyIcon copied={copiedKey === `pl-${pl.id}`} />
                                        </button>

                                        {!isPaid && !expired && (
                                            <a
                                                href={whatsappShareUrl(pl)}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{ WebkitTapHighlightColor: 'transparent' }}
                                                className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition flex items-center justify-center"
                                                title="Share via WhatsApp"
                                            >
                                                <ShareBoxIcon className="w-4 h-4" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* QR CODE PREVIEW MODAL */}
            {qrModalLink && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-3xl max-w-xs w-full space-y-4 text-center shadow-2xl">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <h4 className="font-extrabold text-sm text-gray-900 truncate max-w-[200px]">
                                {qrModalLink.metadata?.title || 'Scan to Pay'}
                            </h4>
                            <button
                                type="button"
                                onClick={() => setQrModalLink(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="py-2 flex justify-center">
                            <div className="p-3 bg-white border border-gray-200 rounded-2xl shadow-xs">
                                <img
                                    src={getQrCodeUrl(qrModalLink.checkout_url)}
                                    alt="Payment Link QR Code"
                                    className="w-48 h-48 object-contain"
                                />
                            </div>
                        </div>

                        <p className="text-[11px] text-gray-500 font-mono break-all px-2">
                            {qrModalLink.checkout_url}
                        </p>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => copyText('qr-url', qrModalLink.checkout_url)}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-900 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer"
                            >
                                {copiedKey === 'qr-url' ? 'Copied URL!' : 'Copy Link'}
                            </button>
                            <a
                                href={getQrCodeUrl(qrModalLink.checkout_url)}
                                target="_blank"
                                rel="noreferrer"
                                download="evopay-qrcode.png"
                                className="bg-[#E45C25] hover:bg-[#CF501D] text-white py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center"
                            >
                                Download QR
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {/* INSPECT / DETAILS MODAL */}
            {inspectLink && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
                    <div className="bg-white border border-gray-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900 truncate max-w-[220px]">
                                    {inspectLink.metadata?.title || 'Payment Link'}
                                </h4>
                                <p className="text-xs font-mono text-gray-500">{inspectLink.merchant_reference}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectLink(null)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Amount</span>
                                <span className="font-extrabold text-gray-900">
                                    {formatMoney(inspectLink.amount)} {inspectLink.currency}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-gray-100">
                                <span className="text-gray-500">Status</span>
                                <span className="font-bold uppercase text-gray-900">
                                    {isSessionExpired(inspectLink) ? 'expired' : inspectLink.status}
                                </span>
                            </div>
                            {inspectLink.metadata?.description && (
                                <div className="flex justify-between py-1.5 border-b border-gray-100 gap-3">
                                    <span className="text-gray-500 flex-shrink-0">Description</span>
                                    <span className="text-gray-800 text-right">{inspectLink.metadata.description}</span>
                                </div>
                            )}
                            {inspectLink.customer?.name && (
                                <div className="flex justify-between py-1.5 border-b border-gray-100">
                                    <span className="text-gray-500">Customer</span>
                                    <span className="font-semibold text-gray-900">{inspectLink.customer.name}</span>
                                </div>
                            )}
                            {inspectLink.customer?.phone && (
                                <div className="flex justify-between py-1.5 border-b border-gray-100">
                                    <span className="text-gray-500">Phone</span>
                                    <span className="font-mono text-gray-900">{inspectLink.customer.phone}</span>
                                </div>
                            )}
                            <div className="flex justify-between py-1.5 gap-3">
                                <span className="text-gray-500 flex-shrink-0">Checkout URL</span>
                                <span className="font-mono text-gray-600 truncate">{inspectLink.checkout_url}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => {
                                    const l = inspectLink;
                                    setInspectLink(null);
                                    setQrModalLink(l);
                                }}
                                className="bg-[#E45C25]/15 text-[#E45C25] hover:bg-[#E45C25]/25 py-3 rounded-2xl font-bold text-xs transition cursor-pointer"
                            >
                                Show QR Code
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const l = inspectLink;
                                    setInspectLink(null);
                                    openEditModal(l);
                                }}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-900 py-3 rounded-2xl font-bold text-xs transition cursor-pointer"
                            >
                                Edit / Reuse
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                const l = inspectLink;
                                setInspectLink(null);
                                deleteLink(l);
                            }}
                            className="w-full bg-red-50 hover:bg-red-100 text-red-600 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer"
                        >
                            Delete Link
                        </button>
                    </div>
                </div>
            )}

            {/* CREATE / EDIT BRANDED PAYMENT LINK MODAL */}
            {isLinkModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 overflow-y-auto">
                    <div className="bg-white border border-gray-200 p-6 rounded-3xl max-w-md w-full space-y-4 shadow-2xl">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-extrabold text-base text-gray-900">
                                    {editingLink ? 'Edit Payment Link' : 'Create Payment Link'}
                                </h4>
                                <p className="text-xs text-gray-500">Branded checkout for {merchant.name}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsLinkModalOpen(false)}
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {createdLink ? (
                            <div className="space-y-4 text-xs">
                                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                                    <span className="text-[10px] font-bold uppercase text-emerald-700">Link Ready</span>
                                    <p className="font-bold text-sm text-gray-900">{createdLink.metadata?.title}</p>
                                    <p className="font-extrabold text-[#E45C25] text-base">
                                        {formatMoney(createdLink.amount)} {createdLink.currency}
                                    </p>
                                </div>

                                <div className="flex justify-center py-2">
                                    <div className="p-2.5 bg-white border border-gray-200 rounded-2xl shadow-xs">
                                        <img src={getQrCodeUrl(createdLink.checkout_url)} alt="QR Code" className="w-36 h-36 object-contain" />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3">
                                    <span className="font-mono text-xs text-gray-800 truncate">{createdLink.checkout_url}</span>
                                    <button
                                        type="button"
                                        onClick={() => copyText('created-link', createdLink.checkout_url)}
                                        className="text-gray-500 hover:text-[#E45C25] cursor-pointer flex-shrink-0"
                                        title="Copy link"
                                    >
                                        <CopyIcon copied={copiedKey === 'created-link'} />
                                    </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <a
                                        href={whatsappShareUrl(createdLink)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-2xl font-bold text-center transition"
                                    >
                                        Share WhatsApp
                                    </a>
                                    <a
                                        href={createdLink.checkout_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="bg-gray-900 hover:bg-black text-white py-3 rounded-2xl font-bold text-center transition"
                                    >
                                        Open Link →
                                    </a>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setCreatedLink(null)}
                                    className="w-full text-center text-xs font-bold text-gray-500 hover:text-gray-900 py-1 cursor-pointer"
                                >
                                    Done
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={submitPaymentLink} className="space-y-4 text-xs">
                                {linkError && (
                                    <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-medium">
                                        {linkError}
                                    </div>
                                )}

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1.5 block">Payment Title *</label>
                                    <input
                                        type="text"
                                        value={linkForm.title}
                                        onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
                                        placeholder="e.g. 20 Bags Cement Deposit"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1.5 block">Amount (KES) *</label>
                                        <input
                                            type="number"
                                            min="1"
                                            step="0.01"
                                            value={linkForm.amount}
                                            onChange={(e) => setLinkForm({ ...linkForm, amount: e.target.value })}
                                            placeholder="1500"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm font-mono focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>

                                    {!editingLink && (
                                        <div>
                                            <label className="font-semibold text-gray-700 mb-1.5 block">Link Expiry</label>
                                            <select
                                                value={linkForm.expires_hours}
                                                onChange={(e) => setLinkForm({ ...linkForm, expires_hours: e.target.value })}
                                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3.5 py-3 text-sm"
                                            >
                                                <option value="24">24 Hours</option>
                                                <option value="168">7 Days</option>
                                                <option value="720">30 Days</option>
                                            </select>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1.5 block">Description (Optional)</label>
                                    <input
                                        type="text"
                                        value={linkForm.description}
                                        onChange={(e) => setLinkForm({ ...linkForm, description: e.target.value })}
                                        placeholder="Short note shown to customer on checkout"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1.5 block">Customer Name (Optional)</label>
                                        <input
                                            type="text"
                                            value={linkForm.customer_name}
                                            onChange={(e) => setLinkForm({ ...linkForm, customer_name: e.target.value })}
                                            placeholder="e.g. Jane Doe"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1.5 block">Customer Phone (Optional)</label>
                                        <input
                                            type="tel"
                                            value={linkForm.customer_phone}
                                            onChange={(e) => setLinkForm({ ...linkForm, customer_phone: e.target.value })}
                                            placeholder="0712345678"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm font-mono focus:outline-hidden focus:border-[#E45C25]"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={linkSaving}
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                    className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white py-3.5 rounded-2xl font-bold text-sm transition disabled:opacity-50 cursor-pointer active:scale-95"
                                >
                                    {linkSaving ? 'Saving Link...' : editingLink ? 'Update Payment Link' : 'Generate Branded Link'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </MerchantLayout>
    );
}