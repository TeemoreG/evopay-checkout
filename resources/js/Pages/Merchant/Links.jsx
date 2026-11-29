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

export default function MerchantLinks({ merchant, paymentLinks = [] }) {
    const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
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

    const submitPaymentLink = async (e) => {
        e.preventDefault();
        setLinkError(null);
        setLinkSaving(true);
        try {
            const res = await axios.post('/merchant/payment-links', linkForm);
            setCreatedLink(res.data.payment_link);
            setLinkForm({
                title: '',
                description: '',
                amount: '',
                customer_name: '',
                customer_phone: '',
                expires_hours: '168',
            });
            router.reload({ only: ['paymentLinks'] });
        } catch (err) {
            const errs = err.response?.data?.errors;
            if (errs) {
                setLinkError(Object.values(errs).flat()[0]);
            } else {
                setLinkError(err.response?.data?.message || 'Could not create payment link.');
            }
        } finally {
            setLinkSaving(false);
        }
    };

    const whatsappShareUrl = (link) => {
        const title = link.metadata?.title || link.title || 'Payment';
        const msg = `Pay ${merchant.name} (${title}): ${formatMoney(link.amount)} KES via Evopay -> ${link.checkout_url}`;
        return `https://wa.me/?text=${encodeURIComponent(msg)}`;
    };

    return (
        <MerchantLayout title={`Payment Links — ${merchant.name}`} merchant={merchant}>
            {/* Header + 3-Stat Summary */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-[#E45C25]/10 text-[#E45C25] flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                            </svg>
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
                        onClick={() => {
                            setCreatedLink(null);
                            setLinkError(null);
                            setIsLinkModalOpen(true);
                        }}
                        className="bg-[#E45C25] hover:bg-[#CF501D] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span>New Link</span>
                    </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-gray-100 text-xs">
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
            <section className="bg-white rounded-3xl border border-gray-200 overflow-hidden">
                {paymentLinks.length === 0 ? (
                    <div className="p-12 text-center space-y-3">
                        <p className="text-sm font-semibold text-gray-700">No payment links created yet</p>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto">
                            Generate a branded Evopay link in seconds and send it to customers via WhatsApp or SMS.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setCreatedLink(null);
                                setLinkError(null);
                                setIsLinkModalOpen(true);
                            }}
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
                                <div key={pl.id} className="p-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                                            isPaid
                                                ? 'bg-emerald-50 text-emerald-600'
                                                : expired
                                                    ? 'bg-gray-100 text-gray-400'
                                                    : 'bg-[#E45C25]/10 text-[#E45C25]'
                                        }`}>
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                                            </svg>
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

                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <p className="font-bold text-xs sm:text-sm text-gray-900 mr-1">
                                            {formatMoney(pl.amount)}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => copyText(`pl-${pl.id}`, pl.checkout_url)}
                                            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                                            title="Copy Payment Link"
                                        >
                                            <CopyIcon copied={copiedKey === `pl-${pl.id}`} />
                                        </button>

                                        {!isPaid && !expired && (
                                            <a
                                                href={whatsappShareUrl(pl)}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100"
                                            >
                                                Share
                                            </a>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* CREATE BRANDED PAYMENT LINK MODAL */}
            {isLinkModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto">
                    <div className="bg-white border border-gray-200 p-6 rounded-2xl max-w-md w-full space-y-4">
                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                            <div>
                                <h4 className="font-bold text-base text-gray-900">Create Payment Link</h4>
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
                                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                                    <span className="text-[10px] font-bold uppercase text-emerald-700">Ready to Share</span>
                                    <p className="font-bold text-sm text-gray-900">{createdLink.metadata?.title}</p>
                                    <p className="font-extrabold text-[#E45C25] text-base">
                                        {formatMoney(createdLink.amount)} {createdLink.currency}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5">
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
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-center"
                                    >
                                        Share WhatsApp
                                    </a>
                                    <a
                                        href={createdLink.checkout_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="bg-gray-900 hover:bg-black text-white py-2.5 rounded-xl font-bold text-center"
                                    >
                                        Open Link →
                                    </a>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setCreatedLink(null)}
                                    className="w-full text-center text-xs font-bold text-gray-500 hover:text-gray-900 py-1 cursor-pointer"
                                >
                                    Create another link
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={submitPaymentLink} className="space-y-3.5 text-xs">
                                {linkError && (
                                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
                                        {linkError}
                                    </div>
                                )}

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1 block">Payment Title *</label>
                                    <input
                                        type="text"
                                        value={linkForm.title}
                                        onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
                                        placeholder="e.g. 20 Bags Cement Deposit"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-hidden focus:border-[#E45C25]"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">Amount (KES) *</label>
                                        <input
                                            type="number"
                                            min="1"
                                            step="0.01"
                                            value={linkForm.amount}
                                            onChange={(e) => setLinkForm({ ...linkForm, amount: e.target.value })}
                                            placeholder="1500"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-hidden focus:border-[#E45C25]"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">Link Expiry</label>
                                        <select
                                            value={linkForm.expires_hours}
                                            onChange={(e) => setLinkForm({ ...linkForm, expires_hours: e.target.value })}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
                                        >
                                            <option value="24">24 Hours</option>
                                            <option value="168">7 Days</option>
                                            <option value="720">30 Days</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="font-semibold text-gray-700 mb-1 block">Description (Optional)</label>
                                    <input
                                        type="text"
                                        value={linkForm.description}
                                        onChange={(e) => setLinkForm({ ...linkForm, description: e.target.value })}
                                        placeholder="Short note shown to customer on checkout"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">Customer Name (Optional)</label>
                                        <input
                                            type="text"
                                            value={linkForm.customer_name}
                                            onChange={(e) => setLinkForm({ ...linkForm, customer_name: e.target.value })}
                                            placeholder="e.g. Jane Doe"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-semibold text-gray-700 mb-1 block">Customer Phone (Optional)</label>
                                        <input
                                            type="tel"
                                            value={linkForm.customer_phone}
                                            onChange={(e) => setLinkForm({ ...linkForm, customer_phone: e.target.value })}
                                            placeholder="0712345678"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-mono"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={linkSaving}
                                    className="w-full bg-[#E45C25] hover:bg-[#CF501D] text-white py-3 rounded-xl font-bold text-sm transition disabled:opacity-50 cursor-pointer"
                                >
                                    {linkSaving ? 'Generating Link...' : 'Generate Branded Link'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </MerchantLayout>
    );
}