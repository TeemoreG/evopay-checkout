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
                        {/* Real Green WhatsApp Icon */}
                        <div className="w-9 h-9 rounded-xl bg-[#25D366] text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.125 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.141-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.047-2.484.266-.297.594-.375.797-.375.203 0 .391.016.563.016.188.016.438-.063.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.109.203-.156.328-.313.5-.156.172-.328.391-.469.531-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.781-.906.984-1.219.203-.313.422-.266.703-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z" />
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