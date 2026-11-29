import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MerchantProfile({ merchant, wallet = {}, stats = {} }) {
    const [copied, setCopied] = useState(false);

    const cleanSlug = (merchant.slug || 'account').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const virtualAccountId = `EVP-${cleanSlug}`;

    const profileForm = useForm({
        name: merchant.name || '',
        email: merchant.email || '',
        logo_url: merchant.logo_url || '',
    });

    const copyVirtualId = () => {
        navigator.clipboard?.writeText(virtualAccountId);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    const submitProfile = (e) => {
        e.preventDefault();
        profileForm.post('/merchant/profile', { preserveScroll: true });
    };

    return (
        <MerchantLayout title={`Profile & Support — ${merchant.name}`} merchant={merchant}>
            {/* Account Header Card */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        {merchant.logo_url ? (
                            <img
                                src={merchant.logo_url}
                                alt={merchant.name}
                                className="w-12 h-12 rounded-2xl object-contain border border-gray-200 p-1 bg-white flex-shrink-0"
                            />
                        ) : (
                            <div className="w-12 h-12 rounded-2xl bg-[#E45C25]/10 text-[#E45C25] font-black text-base flex items-center justify-center flex-shrink-0">
                                {(merchant.name || 'M').slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <h1 className="text-lg font-extrabold text-gray-900 truncate">{merchant.name}</h1>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-xs font-mono text-gray-500 truncate">{virtualAccountId}</span>
                                <button
                                    type="button"
                                    onClick={copyVirtualId}
                                    className="p-1 text-gray-400 hover:text-[#E45C25] cursor-pointer flex-shrink-0"
                                    title="Copy Virtual Account ID"
                                >
                                    {copied ? (
                                        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                        </svg>
                                    ) : (
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                        Active
                    </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Balance</span>
                        <span className="font-extrabold text-gray-900 mt-0.5 block truncate">
                            {formatMoney(wallet.available_balance || 0)} KES
                        </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Fee Rate</span>
                        <span className="font-extrabold text-gray-900 mt-0.5 block">{merchant.fee_percent}%</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase text-gray-400 block">Paid Txns</span>
                        <span className="font-extrabold text-gray-900 mt-0.5 block">
                            {stats.paid_count || 0}/{stats.total_count || 0}
                        </span>
                    </div>
                </div>
            </section>

            {/* Editable Business Profile Form */}
            <form onSubmit={submitProfile} className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#E45C25]/10 text-[#E45C25] flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-base font-extrabold text-gray-900">Edit Business Profile</h2>
                        <p className="text-xs text-gray-500">Shown on your hosted checkout pages and payment links.</p>
                    </div>
                </div>

                {profileForm.recentlySuccessful && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                        Profile updated successfully.
                    </div>
                )}

                <div className="space-y-3.5 text-xs">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1">Business Name *</label>
                        <input
                            type="text"
                            value={profileForm.data.name}
                            onChange={(e) => profileForm.setData('name', e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            required
                        />
                        {profileForm.errors.name && <p className="text-red-600 mt-1">{profileForm.errors.name}</p>}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">Contact Email</label>
                            <input
                                type="email"
                                value={profileForm.data.email}
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                placeholder="billing@yourbusiness.co.ke"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                            {profileForm.errors.email && <p className="text-red-600 mt-1">{profileForm.errors.email}</p>}
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-1">Brand Logo URL</label>
                            <input
                                type="url"
                                value={profileForm.data.logo_url}
                                onChange={(e) => profileForm.setData('logo_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                            {profileForm.errors.logo_url && <p className="text-red-600 mt-1">{profileForm.errors.logo_url}</p>}
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={profileForm.processing}
                    className="w-full bg-gray-900 hover:bg-black text-white py-3 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50"
                >
                    {profileForm.processing ? 'Saving...' : 'Save Profile Changes'}
                </button>
            </form>

            {/* Support & Contact Us */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-base font-extrabold text-gray-900">Support & Contact Us</h2>
                        <p className="text-xs text-gray-500">Need help with settlements, refunds, or API setup?</p>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <a
                        href={`https://wa.me/254700000000?text=${encodeURIComponent(`Hello Evopay Support, I need help with merchant account ${merchant.name} (${virtualAccountId}).`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 hover:bg-emerald-50 transition flex items-center gap-3"
                    >
                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H3.75A2.25 2.25 0 001.5 4.5v2.25z" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <p className="font-bold text-emerald-950">WhatsApp Merchant Desk</p>
                            <p className="text-[11px] text-emerald-700 mt-0.5">Live chat · Mon–Sat 8am–8pm</p>
                        </div>
                    </a>

                    <a
                        href={`mailto:support@evopay.africa?subject=${encodeURIComponent(`Merchant Support — ${merchant.name} (${virtualAccountId})`)}`}
                        className="p-4 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition flex items-center gap-3"
                    >
                        <div className="w-9 h-9 rounded-xl bg-[#E45C25] text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <p className="font-bold text-gray-900">Email Support</p>
                            <p className="text-[11px] text-gray-500 truncate mt-0.5">support@evopay.africa</p>
                        </div>
                    </a>
                </div>

                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-[11px] text-gray-600 leading-relaxed">
                    <strong>Settlement & Refund SLA:</strong> M-Pesa B2C payouts settle within 1–2 hours during business hours. Bank EFTs settle same-day before 4:00 PM EAT.
                </div>
            </section>

            {/* Account Actions + Sign Out */}
            <section className="flex flex-col sm:flex-row gap-3">
                <Link
                    href="/merchant/developers"
                    className="flex-1 text-center border border-gray-200 bg-white hover:bg-gray-50 text-gray-900 font-bold text-xs py-3.5 rounded-2xl transition"
                >
                    API Keys & Webhooks
                </Link>

                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-3.5 rounded-2xl transition cursor-pointer flex items-center justify-center gap-2"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                    </svg>
                    <span>Sign Out</span>
                </button>
            </section>
        </MerchantLayout>
    );
}