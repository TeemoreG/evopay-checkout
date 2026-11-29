import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import MerchantLayout from '../../Layouts/MerchantLayout';

const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MerchantProfile({ merchant, wallet = {}, stats = {} }) {
    const [copied, setCopied] = useState(false);

    const cleanSlug = (merchant.slug || 'account').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const virtualAccountId = `EVP-${cleanSlug}`;

    const copyVirtualId = () => {
        navigator.clipboard?.writeText(virtualAccountId);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    return (
        <MerchantLayout title={`Profile — ${merchant.name}`} merchant={merchant}>
            <section className="bg-white rounded-3xl border border-gray-200 p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-[#E45C25]/10 text-[#E45C25] font-black text-base flex items-center justify-center">
                            {(merchant.name || 'M').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <h1 className="text-lg font-extrabold text-gray-900">{merchant.name}</h1>
                            <p className="text-xs font-mono text-gray-500">{virtualAccountId}</p>
                        </div>
                    </div>

                    <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active
                    </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Virtual Account ID
                        </span>
                        <div className="flex items-center justify-between mt-1">
                            <span className="font-mono font-bold text-gray-900">{virtualAccountId}</span>
                            <button
                                type="button"
                                onClick={copyVirtualId}
                                className="p-1 text-gray-500 hover:text-[#E45C25] cursor-pointer"
                                title="Copy Virtual Account ID"
                            >
                                {copied ? (
                                    <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                    </svg>
                                ) : (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Gateway Fee Rate
                        </span>
                        <span className="font-bold text-gray-900 mt-1 block">{merchant.fee_percent}% per paid checkout</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Successful Payments
                        </span>
                        <span className="font-bold text-gray-900 mt-1 block">{stats.paid_count || 0} of {stats.total_count || 0} sessions</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Available Wallet Balance
                        </span>
                        <span className="font-bold text-gray-900 mt-1 block">{formatMoney(wallet.available_balance || 0)} KES</span>
                    </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-3">
                    <Link
                        href="/merchant/developers"
                        className="flex-1 text-center border border-gray-200 bg-white hover:bg-gray-50 text-gray-900 font-bold text-xs py-3 rounded-xl transition"
                    >
                        Manage API Keys & Webhooks
                    </Link>

                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                        </svg>
                        <span>Sign Out</span>
                    </button>
                </div>
            </section>
        </MerchantLayout>
    );
}