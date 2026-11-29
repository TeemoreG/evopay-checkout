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
                <svg className="w-4 h-4 lg:w-4 lg:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
                </svg>
            ),
        },
        {
            name: 'Payment Links',
            mobileLabel: 'Links',
            href: '/merchant/links',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                </svg>
            ),
        },
        {
            name: 'Payout History',
            mobileLabel: 'Payouts',
            href: '/merchant/payouts',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                </svg>
            ),
        },
        {
            name: 'API Keys & Webhooks',
            mobileLabel: 'API',
            href: '/merchant/developers',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                </svg>
            ),
        },
        {
            name: 'Profile & Account',
            mobileLabel: 'Profile',
            href: '/merchant/profile',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
            ),
        },
    ];

    return (
        <div className="min-h-screen bg-[#F6F7F9] text-gray-900 flex">
            <Head title={title} />

            {/* Desktop Full-Height Sidebar */}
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
                        <div className="px-3 py-2 text-xs text-gray-500">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Gateway Fee Rate
                            </span>
                            <span className="font-bold text-gray-900">{merchant.fee_percent}% per checkout</span>
                        </div>
                    </div>
                )}
            </aside>

            {/* Main Content Workspace */}
            <main className="flex-1 lg:pl-72 min-w-0 pb-24 lg:pb-12">
                <div className="max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-5">
                    {/* Mobile Centered Logo */}
                    <div className="lg:hidden flex items-center justify-center py-1">
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                            alt="Evopay"
                            className="h-8 w-auto object-contain"
                        />
                    </div>

                    {children}
                </div>
            </main>

            {/* Mobile Bottom App Navigation */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 h-15 bg-white border-t border-gray-200 px-1 grid grid-cols-5 items-center z-40">
                {navItems.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center justify-center gap-0.5 ${
                                active ? 'text-[#E45C25]' : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                            {item.icon}
                            <span className="text-[10px] font-bold">{item.mobileLabel}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}