import { Head, Link, usePage } from '@inertiajs/react';

export default function MerchantLayout({ children, title = 'Evopay Wallet', merchant = {} }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    const isActive = (matchPaths) => {
        return matchPaths.some((p) => {
            if (p === '/merchant') return path === '/merchant';
            return path.startsWith(p);
        });
    };

    const navItems = [
        {
            name: 'Wallet',
            mobileLabel: 'Wallet',
            href: '/merchant',
            matchPaths: ['/merchant', '/merchant/links'],
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
            ),
        },
        {
            name: 'Payouts',
            mobileLabel: 'Payouts',
            href: '/merchant/payouts',
            matchPaths: ['/merchant/payouts'],
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4.5" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M6 12h.01" />
                    <path d="M18 14v7" />
                    <path d="m15 17 3-3 3 3" />
                </svg>
            ),
        },
        {
            name: 'Profile',
            mobileLabel: 'Profile',
            href: '/merchant/profile',
            matchPaths: ['/merchant/profile', '/merchant/developers'],
            icon: (
                <svg className="w-5 h-5 lg:w-4 lg:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="10" r="3" />
                    <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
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
                            const active = isActive(item.matchPaths);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition ${
                                        active
                                            ? 'bg-[#14171D] text-white font-bold'
                                            : 'text-gray-600 font-semibold hover:text-gray-900 hover:bg-gray-100'
                                    }`}
                                >
                                    <span className={active ? 'text-[#E45C25]' : 'text-gray-400'}>{item.icon}</span>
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

            {/* Fixed Always-Visible 3-Button Mobile Fintech Bottom Navigation */}
            <nav
                className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-200 grid grid-cols-3 items-center gap-1.5 h-16 px-3 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                {navItems.map((item) => {
                    const active = isActive(item.matchPaths);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl transition ${
                                active
                                    ? 'bg-[#14171D] text-white'
                                    : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                            <span className={active ? 'text-[#E45C25]' : ''}>{item.icon}</span>
                            <span className="text-[11px] font-bold leading-none">{item.mobileLabel}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}