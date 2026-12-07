import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';

const formatTimeAgo = (iso) => {
    if (!iso) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' });
};

export default function AdminLayout({ children, title = 'Admin', workspace = null }) {
    const { url, props } = usePage();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    const notifications = props.notifications || { unread_count: 0, items: [] };
    const unreadCount = Number(notifications.unread_count || 0);
    const notifItems = notifications.items || [];

    const isShopWorkspace =
        workspace === 'shop' ||
        url.startsWith('/admin/demo-shop') ||
        url.startsWith('/admin/orders') ||
        url.startsWith('/admin/settings');

    const isRouteActive = (pattern) => {
        if (pattern === '/admin') return url === '/admin' || url === '/admin/merchants';
        return url.startsWith(pattern);
    };

    const gatewayNav = [
        {
            name: 'Merchants Directory',
            href: '/admin',
            activePattern: '/admin',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.614A2.993 2.993 0 009 9.35c.832 0 1.612-.34 2.18-.914A3.002 3.002 0 0015 9.35c.832 0 1.612-.34 2.18-.914a3.002 3.002 0 003.57.614M3.75 9.35l7.5-6.5a1.125 1.125 0 011.5 0l7.5 6.5" />
                </svg>
            ),
        },
        {
            name: 'Global Transactions',
            href: '/admin/transactions',
            activePattern: '/admin/transactions',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                </svg>
            ),
        },
    ];

    const shopNav = [
        {
            name: 'Inventory & Products',
            href: '/admin/demo-shop',
            activePattern: '/admin/demo-shop',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                </svg>
            ),
        },
        {
            name: 'Orders & Schedule',
            href: '/admin/orders',
            activePattern: '/admin/orders',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                </svg>
            ),
        },
        {
            name: 'Depots & Settings',
            href: '/admin/settings',
            activePattern: '/admin/settings',
            icon: (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
            ),
        },
    ];

    const activeNav = isShopWorkspace ? shopNav : gatewayNav;

    const handleNotificationClick = (n) => {
        if (!n.read_at) {
            router.post(`/admin/notifications/${n.id}/read`, {}, { preserveScroll: true });
        }
        setNotifOpen(false);
        if (n.action_url) {
            router.visit(n.action_url);
        }
    };

    const markAllRead = () => {
        router.post('/admin/notifications/read-all', {}, { preserveScroll: true });
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full justify-between bg-white">
            <div>
                {/* Brand Header */}
                <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between gap-2">
                    <div>
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            alt="Evopay"
                            className="h-7 w-auto object-contain mb-2"
                        />
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#E05A26]">
                            {isShopWorkspace ? 'Nyumba Cement Admin' : 'Evopay Platform Admin'}
                        </p>
                        <p className="text-sm font-bold text-gray-900">
                            {isShopWorkspace ? 'Store & Collection Ops' : 'Payment Gateway'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center cursor-pointer flex-shrink-0"
                        title="Notifications"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E05A26] text-white text-[10px] font-bold flex items-center justify-center">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Single-Workspace Nav Links */}
                <div className="p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-3 mb-2">
                        {isShopWorkspace ? 'Store Management' : 'Gateway Management'}
                    </p>
                    {activeNav.map((item) => {
                        const active = isRouteActive(item.activePattern);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                                    active
                                        ? 'bg-[#E05A26] text-white'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                                }`}
                            >
                                <span className={active ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Bottom Actions: Clean Workspace Switcher */}
            <div className="p-4 border-t border-gray-200 space-y-1.5">
                {isShopWorkspace ? (
                    <>
                        <Link
                            href="/shop"
                            target="_blank"
                            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition"
                        >
                            <span>View Nyumba Storefront</span>
                            <span className="text-gray-400">↗</span>
                        </Link>
                        <Link
                            href="/admin"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold text-[#E05A26] bg-[#E05A26]/10 hover:bg-[#E05A26]/20 transition"
                        >
                            <span>Evopay Gateway Admin</span>
                            <span>→</span>
                        </Link>
                    </>
                ) : (
                    <Link
                        href="/admin/orders"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold text-[#E05A26] bg-[#E05A26]/10 hover:bg-[#E05A26]/20 transition"
                    >
                        <span>Nyumba Cement Admin</span>
                        <span>→</span>
                    </Link>
                )}

                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                    </svg>
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F6F7F9] flex">
            <Head title={title} />

            {/* Desktop Full-Height Left Sidebar */}
            <aside className="hidden lg:flex w-64 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-30 flex-col">
                <SidebarContent />
            </aside>

            {/* Mobile Top Header */}
            <div className="lg:hidden fixed top-0 inset-x-0 h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between z-30">
                <span className="font-bold text-sm text-gray-900">
                    {isShopWorkspace ? 'Nyumba Admin' : 'Evopay Admin'}
                </span>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        className="relative p-2 text-gray-600 hover:text-gray-900 cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E05A26] text-white text-[9px] font-bold flex items-center justify-center">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="p-2 text-gray-600 hover:text-gray-900 cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setMobileOpen(false)}>
                    <div className="w-64 bg-white h-full border-r border-gray-200" onClick={(e) => e.stopPropagation()}>
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Notification Drawer Modal */}
            {notifOpen && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-end p-4" onClick={() => setNotifOpen(false)}>
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-sm mt-12 lg:mt-4 overflow-hidden"
                    >
                        <div className="px-4 py-3.5 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-extrabold text-gray-900">Notifications</h3>
                                <p className="text-[11px] text-gray-500">{unreadCount} unread</p>
                            </div>
                            <div className="flex items-center gap-3">
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={markAllRead}
                                        className="text-xs font-bold text-[#E05A26] hover:underline cursor-pointer"
                                    >
                                        Mark all read
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen(false)}
                                    className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs font-bold cursor-pointer"
                                >
                                    ×
                                </button>
                            </div>
                        </div>

                        <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                            {notifItems.length === 0 ? (
                                <div className="p-8 text-center text-xs text-gray-500">
                                    No notifications yet.
                                </div>
                            ) : (
                                notifItems.map((n) => (
                                    <button
                                        key={n.id}
                                        type="button"
                                        onClick={() => handleNotificationClick(n)}
                                        className={`w-full text-left p-4 hover:bg-gray-50 transition flex items-start gap-3 cursor-pointer ${
                                            !n.read_at ? 'bg-[#FFFBF9]' : 'bg-white'
                                        }`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                                                !n.read_at ? 'bg-[#E05A26]' : 'bg-transparent'
                                            }`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-baseline justify-between gap-2">
                                                <p className="text-xs font-bold text-gray-900 truncate">{n.title}</p>
                                                <span className="text-[10px] text-gray-400 flex-shrink-0">
                                                    {formatTimeAgo(n.created_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{n.body}</p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 lg:pl-64 pt-14 lg:pt-0 min-w-0">
                <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}