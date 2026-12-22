import * as React from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Bot,
  Calculator,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Settings,
  ShieldAlert,
  Tag,
  WalletCards,
  X,
} from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { FloatingAssistant } from '@/components/FloatingAssistant'
import { Badge } from '@/components/ui/badge'
import { useWallet } from '@/context/WalletContext'
import { cn, formatDateShort } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/refund-guardian', label: 'Refund Guardian', icon: ShieldAlert, highlight: true },
  { to: '/spending', label: 'Spending Tracker', icon: PieChart },
  { to: '/pockets', label: 'Smart Pockets', icon: WalletCards },
  { to: '/safe-to-spend', label: 'Safe-to-Spend', icon: Calculator },
  { to: '/offers', label: 'Merchant Offers', icon: Tag },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Layout() {
  const { state, toggleHideBalance, markAllNotificationsRead, logout } = useWallet()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const notifRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    setMobileOpen(false)
    setNotifOpen(false)
  }, [location.pathname])

  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const unreadCount = state.notifications.filter((n) => !n.read).length
  const activeRefundAlerts = state.refundCases.filter(
    (r) => r.status === 'Needs Review' || r.status === 'Refund Initiated',
  ).length

  const currentNav = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === '/' : location.pathname.startsWith(item.to),
  )

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, highlight }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all',
                isActive
                  ? 'bg-[#EBF4FC] text-[#0058B3]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      'h-[18px] w-[18px] transition-colors',
                      isActive
                        ? 'text-[#0070E0]'
                        : highlight
                          ? 'text-[#0070E0]/80'
                          : 'text-slate-400 group-hover:text-slate-600',
                    )}
                  />
                  {label}
                </span>
                {highlight && activeRefundAlerts > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1.5 text-[10px] font-bold text-white">
                    {activeRefundAlerts}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 rounded-xl border border-sky-200/80 bg-[#F4F8FC] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0058B3]">
              Demo Mode
            </span>
            <Badge variant="sky" className="px-2 py-0 text-[10px]">
              Simulated
            </Badge>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            Independent hackathon prototype. No real money, UPI, or bank links.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#002970] text-xs font-bold text-white">
              {state.user.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#0B1F3A]">{state.user.name}</p>
              <p className="truncate text-[11px] text-slate-500">{state.user.persona}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
            aria-label="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F4F8FC]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-slate-200/80 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#061426]/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[272px] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/75 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-display text-base font-bold text-[#0B1F3A] sm:text-lg">
                {currentNav?.label ?? 'WalletWise'}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Your money. Your control. Your AI companion.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Badge
              variant="warning"
              className="border border-amber-200/80 px-2.5 py-1 text-[10px] font-bold tracking-wider"
            >
              DEMO DATA
            </Badge>

            <button
              type="button"
              onClick={toggleHideBalance}
              title={state.settings.hideBalance ? 'Show balances' : 'Hide balances'}
              aria-label={state.settings.hideBalance ? 'Show balances' : 'Hide balances'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0070E0]"
            >
              {state.settings.hideBalance ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Open notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0070E0]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-fade-in">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-bold text-[#0B1F3A]">
                      Smart Alerts ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-[#0070E0] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {state.notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        You&apos;re all caught up!
                      </p>
                    ) : (
                      state.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (n.link) navigate(n.link)
                            setNotifOpen(false)
                          }}
                          className={cn(
                            'flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-[#F4F8FC]',
                            !n.read && 'bg-sky-50/50',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0B1F3A]">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatDateShort(n.date)}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-slate-500">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200/70 bg-white/70 px-4 py-4 pb-20 text-center text-xs text-slate-500 sm:px-6 sm:pb-5 sm:pr-52 lg:px-8 lg:pr-56">
          Paytm WalletWise is an independent hackathon prototype using simulated INR demo data.
          Real wallet features require authorized Paytm integrations, RBI authorization, and regulated partner approvals.
        </footer>
      </div>

      <FloatingAssistant />
    </div>
  )
}
