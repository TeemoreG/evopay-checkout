import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function WhatsAppIcon({ className = 'w-9 h-9' }) {
    return (
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} flex-shrink-0`}>
            <rect width="40" height="40" rx="9" fill="#25D366" />
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M20 7.5C13.096 7.5 7.5 13.096 7.5 20C7.5 22.457 8.212 24.75 9.444 26.689L8.146 31.458C8.038 31.854 8.397 32.213 8.793 32.105L13.626 30.793C15.519 31.884 17.702 32.5 20 32.5C26.904 32.5 32.5 26.904 32.5 20C32.5 13.096 26.904 7.5 20 7.5ZM10.5 20C10.5 14.753 14.753 10.5 20 10.5C25.247 10.5 29.5 14.753 29.5 20C29.5 25.247 25.247 29.5 20 29.5C18.067 29.5 16.262 28.922 14.753 27.931C14.476 27.75 14.137 27.709 13.825 27.794L11.168 28.518L11.887 25.879C11.972 25.567 11.931 25.228 11.75 24.951C10.957 23.473 10.5 21.785 10.5 20Z"
                fill="#FFFFFF"
            />
            <path
                d="M16.273 14.636C15.932 13.879 15.485 13.896 15.088 13.896C14.925 13.896 14.743 13.901 14.561 13.901C14.198 13.901 13.673 14.041 13.31 14.442C12.946 14.843 12.019 15.748 12.019 17.592C12.019 19.435 13.359 21.218 13.542 21.464C13.723 21.71 16.147 25.589 19.986 27.135C23.149 28.409 23.791 28.156 24.473 28.093C25.155 28.03 26.671 27.189 26.974 26.326C27.277 25.464 27.277 24.726 27.186 24.562C27.095 24.398 26.853 24.296 26.489 24.111C26.126 23.927 24.338 23.045 24.004 22.922C23.671 22.799 23.429 22.738 23.186 23.107C22.944 23.476 22.247 24.296 22.035 24.542C21.823 24.788 21.611 24.829 21.247 24.644C20.883 24.46 19.712 24.077 18.324 22.84C17.243 21.876 16.514 20.686 16.302 20.317C16.09 19.948 16.279 19.749 16.462 19.567C16.626 19.404 16.827 19.141 17.009 18.916C17.191 18.69 17.251 18.526 17.373 18.28C17.494 18.034 17.433 17.829 17.342 17.645C17.251 17.46 16.568 15.291 16.273 14.636Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

export default function MerchantProfile({ merchant, wallet = {}, stats = {} }) {
    const [copied, setCopied] = useState(false);

    const cleanSlug = (merchant.slug || 'account').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const virtualAccountId = `EVP-${cleanSlug}`;

    const profileForm = useForm({
        name: merchant.name || '',
        email: merchant.email || '',
        logo_url: merchant.logo_url || '',
    });

    const securityForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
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

    const submitSecurity = (e) => {
        e.preventDefault();
        securityForm.post('/merchant/profile', {
            preserveScroll: true,
            onSuccess: () => securityForm.reset(),
        });
    };

    return (
        <MerchantLayout title={`Profile & Support — ${merchant.name}`} merchant={merchant}>
            {/* Account Hero Card */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        {merchant.logo_url ? (
                            <img
                                src={merchant.logo_url}
                                alt={merchant.name}
                                className="w-12 h-12 rounded-2xl object-contain border border-gray-200 p-1 bg-white flex-shrink-0"
                            />
                        ) : (
                            <div className="w-12 h-12 rounded-2xl bg-[#E45C25]/15 text-[#E45C25] font-black text-base flex items-center justify-center flex-shrink-0">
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

                    <span className="text-[11px] font-bold uppercase px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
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

            {/* Quick Developer / API Shortcut Banner */}
            <section className="bg-[#14171D] text-white rounded-3xl p-5 sm:p-6 flex items-center justify-between gap-4 shadow-xs">
                <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#E45C25] block">
                        Integration Settings
                    </span>
                    <h2 className="text-base font-extrabold text-white mt-0.5">API Keys & Webhooks</h2>
                    <p className="text-xs text-gray-400 mt-0.5">Manage live keys, secrets, and view webhook logs.</p>
                </div>
                <Link
                    href="/merchant/developers"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="bg-[#E45C25] hover:bg-[#CF501D] text-white font-bold text-xs py-3 px-4 rounded-2xl transition flex-shrink-0 active:scale-95"
                >
                    Developer Console →
                </Link>
            </section>

            {/* Editable Business Profile Form */}
            <form onSubmit={submitProfile} className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-[#E45C25]/15 text-[#E45C25] flex items-center justify-center flex-shrink-0">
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
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                        Profile updated successfully.
                    </div>
                )}

                <div className="space-y-3.5 text-xs">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1.5">Business Name *</label>
                        <input
                            type="text"
                            value={profileForm.data.name}
                            onChange={(e) => profileForm.setData('name', e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            required
                        />
                        {profileForm.errors.name && <p className="text-red-600 mt-1">{profileForm.errors.name}</p>}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1.5">Contact Email</label>
                            <input
                                type="email"
                                value={profileForm.data.email}
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                placeholder="billing@yourbusiness.co.ke"
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                            {profileForm.errors.email && <p className="text-red-600 mt-1">{profileForm.errors.email}</p>}
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-1.5">Brand Logo URL</label>
                            <input
                                type="url"
                                value={profileForm.data.logo_url}
                                onChange={(e) => profileForm.setData('logo_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                            {profileForm.errors.logo_url && <p className="text-red-600 mt-1">{profileForm.errors.logo_url}</p>}
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={profileForm.processing}
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="w-full bg-[#14171D] hover:bg-black text-white py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50 active:scale-95"
                >
                    {profileForm.processing ? 'Saving...' : 'Save Profile Changes'}
                </button>
            </form>

            {/* Security & Password Form */}
            <form onSubmit={submitSecurity} className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-base font-extrabold text-gray-900">Security & Password</h2>
                        <p className="text-xs text-gray-500">Update your account password to keep your portal secure.</p>
                    </div>
                </div>

                {securityForm.recentlySuccessful && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                        Password updated successfully.
                    </div>
                )}

                <div className="space-y-3.5 text-xs">
                    <div>
                        <label className="block font-semibold text-gray-700 mb-1.5">Current Password</label>
                        <input
                            type="password"
                            value={securityForm.data.current_password}
                            onChange={(e) => securityForm.setData('current_password', e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                        />
                        {securityForm.errors.current_password && <p className="text-red-600 mt-1">{securityForm.errors.current_password}</p>}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold text-gray-700 mb-1.5">New Password</label>
                            <input
                                type="password"
                                value={securityForm.data.password}
                                onChange={(e) => securityForm.setData('password', e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                            {securityForm.errors.password && <p className="text-red-600 mt-1">{securityForm.errors.password}</p>}
                        </div>

                        <div>
                            <label className="block font-semibold text-gray-700 mb-1.5">Confirm New Password</label>
                            <input
                                type="password"
                                value={securityForm.data.password_confirmation}
                                onChange={(e) => securityForm.setData('password_confirmation', e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#E45C25]"
                            />
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={securityForm.processing}
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50 active:scale-95"
                >
                    {securityForm.processing ? 'Updating Password...' : 'Update Password'}
                </button>
            </form>

            {/* Support & Contact Us */}
            <section className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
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
                        className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 hover:bg-emerald-50 transition flex items-center gap-3.5"
                    >
                        <WhatsAppIcon className="w-10 h-10" />
                        <div className="min-w-0">
                            <p className="font-bold text-emerald-950 text-xs">WhatsApp Merchant Desk</p>
                            <p className="text-[11px] text-emerald-700 mt-0.5">Live chat · Mon–Sat 8am–8pm</p>
                        </div>
                    </a>

                    <a
                        href={`mailto:support@evopay.africa?subject=${encodeURIComponent(`Merchant Support — ${merchant.name} (${virtualAccountId})`)}`}
                        className="p-4 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition flex items-center gap-3.5"
                    >
                        <div className="w-10 h-10 rounded-2xl bg-[#E45C25] text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-xs">Email Support</p>
                            <p className="text-[11px] text-gray-500 truncate mt-0.5">support@evopay.africa</p>
                        </div>
                    </a>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 text-[11px] text-gray-600 leading-relaxed">
                    <strong>Settlement & Refund SLA:</strong> M-Pesa B2C payouts settle within 1–2 hours during business hours. Bank EFTs settle same-day before 4:00 PM EAT.
                </div>
            </section>

            {/* Sign Out Button */}
            <section>
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-4 rounded-2xl transition cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-xs"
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