import { Head, Link, usePage } from '@inertiajs/react';

export default function MerchantLayout({ children, title = 'Evopay Wallet', merchant = {} }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    const isActive = (href) => {
        if (href === '/merchant') return path === '/merchant';
        return path.startsWith(href);
    };

    const navItems = [
        {
            name: 'Wallet & Transactions',
            mobileLabel: 'Wallet',
            href: '/merchant',
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
                </svg>
            ),
        },
        {
            name: 'Payment Links',
            mobileLabel: 'Links',
            href: '/merchant/links',
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                </svg>
            ),
        },
        {
            name: 'Payout History',
            mobileLabel: 'Payouts',
            href: '/merchant/payouts',
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                </svg>
            ),
        },
        {
            name: 'API Keys & Webhooks',
            mobileLabel: 'API',
            href: '/merchant/developers',
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                </svg>
            ),
        },
        {
            name: 'Profile & Support',
            mobileLabel: 'Profile',
            href: '/merchant/profile',
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
            ),
        },
    ];

    return (
        <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-[#F6F7F9] text-gray-900 flex flex-col lg:flex-row">
            <Head title={title} />

            {/* Desktop Full-Height Fixed Sidebar */}
            <aside className="hidden lg:flex w-72 fixed inset-y-0 left-0 bg-white border-r border-gray-200 flex-col justify-between z-30">
                <div>
                    <div className="h-20 px-6 border-b border-gray-200 flex items-center justify-center">
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                            alt="Evopay"
                            className="h-9 w-auto object-contain"
                        />
                    </div>

                    <nav className="p-4 space-y-1">
                        {navItems.map((item) => {
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs transition ${
                                        active
                                            ? 'bg-[#E45C25] text-white font-bold'
                                            : 'text-gray-600 font-semibold hover:text-gray-900 hover:bg-gray-100'
                                    }`}
                                >
                                    <span className={active ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {merchant?.fee_percent !== undefined && (
                    <div className="p-4 border-t border-gray-200">
                        <div className="px-3 py-2 text-xs text-gray-500 flex items-center justify-between">
                            <div>
                                <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                    Gateway Fee
                                </span>
                                <span className="font-bold text-gray-900">{merchant.fee_percent}% / txn</span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                Active
                            </span>
                        </div>
                    </div>
                )}
            </aside>

            {/* Mobile Sticky Top Header */}
            <header className="lg:hidden sticky top-0 z-30 w-full bg-white/95 backdrop-blur-xs border-b border-gray-200 h-14 px-4 flex items-center justify-center">
                <img
                    src="/images/logo.png"
                    onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                    alt="Evopay"
                    className="h-7 w-auto object-contain"
                />
            </header>

            {/* Main Content Workspace */}
            <main className="flex-1 w-full min-w-0 overflow-x-hidden lg:pl-72 pb-24 lg:pb-12">
                <div className="w-full max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-7 space-y-5">
                    {children}
                </div>
            </main>

            {/* Fixed Always-Visible Mobile Bottom Navigation */}
            <nav
                className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 grid grid-cols-5 items-center h-16 px-1 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                {navItems.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg transition ${
                                active ? 'text-[#E45C25]' : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                            {item.icon}
                            <span className="text-[10px] font-bold leading-none">{item.mobileLabel}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}