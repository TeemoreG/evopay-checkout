import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { usePwaInstall } from '../Hooks/usePwaInstall';
import { useWebPush } from '../Hooks/useWebPush';

const formatTimeAgo = (iso) => {
    if (!iso) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' });
};

export default function MerchantLayout({ children, title = 'Evopay Wallet', merchant = {} }) {
    const { url, props } = usePage();
    const path = url.split('?')[0];
    const [notifOpen, setNotifOpen] = useState(false);
    const [liveToast, setLiveToast] = useState(null);
    const { canInstall, promptInstall } = usePwaInstall();

    const notifications = props.notifications || { unread_count: 0, items: [] };
    const unreadCount = Number(notifications.unread_count || 0);
    const notifItems = notifications.items || [];
    const latestIdRef = useRef(Number(notifItems[0]?.id || 0));

    const {
        supported: pushSupported,
        permission: pushPermission,
        isSubscribed: pushSubscribed,
        busy: pushBusy,
        error: pushError,
        enablePush,
        disablePush,
    } = useWebPush(props.vapid_public_key);

    useEffect(() => {
        const topId = Number(notifItems[0]?.id || 0);
        if (topId > latestIdRef.current) {
            latestIdRef.current = topId;
        }
    }, [notifItems]);

    useEffect(() => {
        const timer = setInterval(async () => {
            if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
                return;
            }

            try {
                const res = await axios.get(`/notifications/poll?since_id=${latestIdRef.current}`);
                const data = res.data || {};
                const newestList = data.new_items || [];

                if (newestList.length > 0) {
                    const top = newestList[0];
                    latestIdRef.current = Math.max(latestIdRef.current, Number(data.latest_id || top.id || 0));

                    setLiveToast({
                        title: top.title || 'New Activity',
                        body: top.body || 'Your merchant wallet has an update.',
                        action_url: top.action_url || '/merchant',
                    });

                    router.reload({
                        only: ['notifications', 'wallet', 'sessions', 'settlements'],
                        preserveScroll: true,
                    });

                    setTimeout(() => setLiveToast(null), 6000);
                } else if (Number(data.latest_id || 0) > latestIdRef.current) {
                    latestIdRef.current = Number(data.latest_id);
                }
            } catch {
                // Silent fallback
            }
        }, 12000);

        return () => clearInterval(timer);
    }, []);

    const isActive = (matchPaths) => {
        return matchPaths.some((p) => {
            if (p === '/merchant') return path === '/merchant';
            return path.startsWith(p);
        });
    };

    const handleNotificationClick = (n) => {
        if (!n.read_at) {
            router.post(`/merchant/notifications/${n.id}/read`, {}, { preserveScroll: true });
        }
        setNotifOpen(false);
        if (n.action_url) {
            router.visit(n.action_url);
        }
    };

    const markAllRead = () => {
        router.post('/merchant/notifications/read-all', {}, { preserveScroll: true });
    };

    const navItems = [
        {
            name: 'Wallet',
            mobileLabel: 'Wallet',
            href: '/merchant',
            matchPaths: ['/merchant'],
            renderIcon: (active) => (
                <img
                    src="/images/favicon.png"
                    alt="Wallet"
                    className={`w-5 h-5 lg:w-4 lg:h-4 object-contain transition-all duration-150 ${
                        active ? 'opacity-100 scale-105' : 'grayscale opacity-55'
                    }`}
                />
            ),
        },
        {
            name: 'Pay Links',
            mobileLabel: 'Pay Link',
            href: '/merchant/links',
            matchPaths: ['/merchant/links'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
            ),
        },
        {
            name: 'Payouts',
            mobileLabel: 'Payouts',
            href: '/merchant/payouts',
            matchPaths: ['/merchant/payouts'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M12 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4.5" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M6 12h.01" />
                    <path d="M18 14v7" />
                    <path d="m15 17 3-3 3 3" />
                </svg>
            ),
        },
        {
            name: 'Profile & API',
            mobileLabel: 'Profile',
            href: '/merchant/profile',
            matchPaths: ['/merchant/profile', '/merchant/developers'],
            renderIcon: (active) => (
                <svg
                    className="w-5 h-5 lg:w-4 lg:h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={active ? '2.15' : '1.85'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="10" r="3" />
                    <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
                </svg>
            ),
        },
    ];

    const merchantInitial = (merchant.name || 'M').slice(0, 2).toUpperCase();

    return (
        <div className="min-h-screen w-full bg-[#F6F7F9] text-gray-900 flex flex-col lg:flex-row antialiased">
            <Head title={title} />

            {/* Live Toast Popup */}
            {liveToast && (
                <div
                    onClick={() => {
                        if (liveToast.action_url) {
                            router.visit(liveToast.action_url);
                            setLiveToast(null);
                        }
                    }}
                    className="fixed top-5 right-4 left-4 sm:left-auto sm:right-5 z-[999] bg-[#14171D] text-white border border-gray-800 rounded-2xl p-4 shadow-2xl sm:max-w-sm cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#E05A26] mt-1 flex-shrink-0 animate-pulse" />
                            <div>
                                <h4 className="text-xs font-extrabold text-white">{liveToast.title}</h4>
                                <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">{liveToast.body}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLiveToast(null);
                            }}
                            className="text-gray-400 hover:text-white text-xs font-bold"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex w-72 fixed inset-y-0 left-0 bg-white border-r border-gray-200 flex-col justify-between z-30 select-none">
                <div>
                    <div className="h-20 px-6 border-b border-gray-200 flex items-center justify-between gap-3">
                        <img
                            src="/images/logo.png"
                            onError={(e) => { e.currentTarget.src = '/assets/logo.png'; }}
                            alt="Evopay"
                            className="h-9 w-auto object-contain"
                        />

                        <button
                            type="button"
                            onClick={() => setNotifOpen((v) => !v)}
                            className="relative w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center transition cursor-pointer flex-shrink-0"
                            title="Notifications"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                            </svg>
                            {unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E05A26] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <nav className="p-4 space-y-1">
                        {navItems.map((item) => {
                            const active = isActive(item.matchPaths);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition select-none ${
                                        active
                                            ? 'bg-[#E05A26]/10 text-[#E05A26] font-bold border border-[#E05A26]/20'
                                            : 'text-gray-600 font-semibold hover:text-gray-900 hover:bg-gray-100 border border-transparent'
                                    }`}
                                >
                                    <span className={active ? 'text-[#E05A26]' : 'text-gray-400'}>
                                        {item.renderIcon(active)}
                                    </span>
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="p-4 space-y-2 border-t border-gray-200">
                    {canInstall && (
                        <button
                            type="button"
                            onClick={promptInstall}
                            className="w-full flex items-center justify-center gap-2 bg-[#E05A26] hover:bg-[#c94d1d] text-white text-xs font-bold py-2.5 px-3 rounded-xl transition cursor-pointer shadow-xs active:scale-98"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12L12 16.5m0 0L16.5 12M12 16.5V3" />
                            </svg>
                            <span>Install App</span>
                        </button>
                    )}

                    {merchant?.fee_percent !== undefined && (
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
                    )}
                </div>
            </aside>

            {/* Native Mobile App Header in Evopay Orange */}
            <header
                className="lg:hidden sticky top-0 z-30 w-full bg-[#E05A26] text-white h-14 px-4 flex items-center justify-between flex-shrink-0 shadow-[0_2px_8px_rgba(224,90,38,0.2)]"
                style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
                <Link
                    href="/merchant/profile"
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-[#E05A26] font-black text-xs border border-white/40 overflow-hidden flex-shrink-0 active:scale-95 transition-transform"
                >
                    {merchant.logo_url ? (
                        <img src={merchant.logo_url} alt={merchant.name} className="w-full h-full object-cover" />
                    ) : (
                        merchantInitial
                    )}
                </Link>

                <div className="flex items-center justify-center flex-1 px-2">
                    <img
                        src="/images/Transparent%20logo.png"
                        onError={(e) => { e.currentTarget.src = '/images/logo.png'; }}
                        alt="Evopay"
                        className="h-6 w-auto object-contain brightness-0 invert"
                    />
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {canInstall && (
                        <button
                            type="button"
                            onClick={promptInstall}
                            className="inline-flex items-center gap-1 bg-white text-[#E05A26] text-[11px] font-extrabold px-2.5 py-1 rounded-xl shadow-xs transition active:scale-95 cursor-pointer"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12L12 16.5m0 0L16.5 12M12 16.5V3" />
                            </svg>
                            <span>Install</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setNotifOpen((v) => !v)}
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="relative w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition active:scale-95 cursor-pointer"
                        title="Notifications"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-white text-[#E05A26] text-[9px] font-black flex items-center justify-center">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>
            </header>

            {/* Main Content Workspace */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-72 pb-24 lg:pb-12">
                <main className="flex-1 w-full max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-5 sm:space-y-6">
                    {children}
                </main>
            </div>

            {/* Notification Drawer / Bottom Sheet */}
            {notifOpen && (
                <div
                    onClick={() => setNotifOpen(false)}
                    className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-start sm:justify-end p-0 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white border border-gray-200 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm shadow-2xl overflow-hidden"
                    >
                        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mt-3 sm:hidden" />
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-extrabold text-gray-900">Activity &amp; Alerts</h3>
                                <p className="text-[11px] text-gray-500">{unreadCount} unread notifications</p>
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
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Push Notification Toggle inside Merchant Drawer */}
                        {pushSupported && (
                            <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between gap-2">
                                {pushSubscribed ? (
                                    <>
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                            Device push alerts enabled
                                        </span>
                                        <button
                                            type="button"
                                            disabled={pushBusy}
                                            onClick={disablePush}
                                            className="text-[11px] font-bold text-gray-500 hover:text-red-600 cursor-pointer"
                                        >
                                            {pushBusy ? '...' : 'Turn off'}
                                        </button>
                                    </>
                                ) : pushPermission === 'denied' ? (
                                    <span className="text-[11px] text-red-600 font-semibold">
                                        Notifications are blocked in your browser/app settings.
                                    </span>
                                ) : (
                                    <>
                                        <span className="text-[11px] font-semibold text-gray-600">
                                            Receive instant payment push alerts
                                        </span>
                                        <button
                                            type="button"
                                            disabled={pushBusy}
                                            onClick={enablePush}
                                            className="bg-[#E05A26] hover:bg-[#c94d1d] text-white text-[11px] font-bold px-3 py-1.5 rounded-xl transition cursor-pointer flex-shrink-0"
                                        >
                                            {pushBusy ? 'Enabling...' : 'Enable Push'}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                        {pushError && (
                            <div className="px-5 py-2 bg-red-50 text-[11px] font-semibold text-red-700 border-b border-red-100">
                                {pushError}
                            </div>
                        )}

                        <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-100">
                            {notifItems.length === 0 ? (
                                <div className="p-8 text-center text-xs text-gray-500">
                                    No notifications yet. Payments, payouts, and webhook alerts will appear here.
                                </div>
                            ) : (
                                notifItems.map((n) => (
                                    <button
                                        key={n.id}
                                        type="button"
                                        onClick={() => handleNotificationClick(n)}
                                        className={`w-full text-left px-5 py-4 hover:bg-gray-50 transition flex items-start gap-3 cursor-pointer ${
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

            {/* Mobile Bottom Navigation Bar */}
            <nav
                className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-100 grid grid-cols-4 items-center h-[68px] px-2 shadow-[0_-6px_24px_rgba(0,0,0,0.06)] select-none"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                {navItems.map((item) => {
                    const active = isActive(item.matchPaths);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            style={{ WebkitTapHighlightColor: 'transparent' }}
                            className="flex flex-col items-center justify-center gap-1 py-1 active:scale-95 transition-transform duration-150 focus:outline-hidden"
                        >
                            <div
                                className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                                    active
                                        ? 'bg-[#E05A26]/15 text-[#E05A26]'
                                        : 'bg-transparent text-gray-400'
                                }`}
                            >
                                {item.renderIcon(active)}
                            </div>

                            <span
                                className={`text-[11px] leading-none tracking-tight transition-colors duration-150 ${
                                    active
                                        ? 'font-bold text-[#E05A26]'
                                        : 'font-medium text-gray-500'
                                }`}
                            >
                                {item.mobileLabel}
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}