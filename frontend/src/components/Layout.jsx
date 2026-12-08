import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ArrowDownCircle, ArrowUpCircle, PieChart, Target,
  BarChart3, Bot, Calculator, History, Bell, Settings, LogOut,
  Menu, X, Sun, Moon, Plus, ChevronLeft, ChevronRight, Wallet, Shield, Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../api/client';
import TransactionModal from './TransactionModal';
import OnboardingModal from './OnboardingModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: ArrowDownCircle },
  { to: '/income', label: 'Income', icon: ArrowUpCircle },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/goals', label: 'Savings Goals', icon: Target },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/assistant', label: 'Assistant', icon: Bot },
  { to: '/calculators', label: 'Calculators', icon: Calculator },
  { to: '/transactions', label: 'History & Calendar', icon: History },
  { to: '/auto-import', label: 'UPI / Bank Auto-Sync', icon: Zap },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadUnread = () => {
    apiFetch('/notifications')
      .then((res) => setUnreadCount(res.unreadCount || 0))
      .catch(() => {});
  };

  useEffect(() => {
    loadUnread();
  }, [refreshTick]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const items = user?.role === 'ADMIN'
    ? [...NAV_ITEMS, { to: '/admin', label: 'Admin Console', icon: Shield }]
    : NAV_ITEMS;

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-navy-950 mesh-bg text-zinc-900 dark:text-zinc-100">
      <OnboardingModal />

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col bg-white/85 dark:bg-navy-900/90 backdrop-blur-xl border-r border-zinc-200/80 dark:border-white/10 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-60'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-zinc-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-950 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            {!collapsed && (
              <span className="font-semibold text-base tracking-tight">FinPulse</span>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-navy-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/80 dark:hover:bg-navy-800/70 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
              {!collapsed && to === '/notifications' && unreadCount > 0 && (
                <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-rose-500 text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-2.5 border-t border-zinc-200/80 dark:border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-navy-800 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center justify-between bg-white/75 dark:bg-navy-950/75 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold">{user?.fullName || 'Account'}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {user?.email} {user?.role === 'ADMIN' ? '· Admin' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTxModalOpen(true)}
              className="btn-primary py-2 px-3 text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add transaction</span>
            </button>

            <button
              onClick={toggleTheme}
              title="Toggle Dark / Light Mode"
              className="p-2 rounded-xl border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-navy-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-zinc-300" /> : <Moon className="w-4 h-4 text-zinc-700" />}
            </button>

            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-navy-800 transition-colors"
            >
              <Bell className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet context={{ refreshTick, triggerRefresh: () => setRefreshTick((t) => t + 1) }} />
        </main>
      </div>

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
}
