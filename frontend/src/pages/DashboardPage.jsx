import { useEffect, useState } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Wallet, TrendingUp, TrendingDown, PiggyBank, Percent, Gauge,
  Flame, CalendarClock, Target, ArrowUpRight, ArrowDownRight, Plus
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatINR, formatDate, CHART_PALETTE } from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const { refreshTick } = useOutletContext();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/dashboard/summary')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshTick]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="glass-card h-28 bg-zinc-200/50 dark:bg-navy-900/50" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const kpis = [
    { label: 'Total Balance', value: formatINR(data.totalBalance), icon: Wallet },
    { label: 'Total Income', value: formatINR(data.totalIncome), icon: TrendingUp },
    { label: 'Total Expenses', value: formatINR(data.totalExpenses), icon: TrendingDown },
    { label: 'Monthly Savings', value: formatINR(data.monthlySavings), icon: PiggyBank },
    { label: 'Savings Rate', value: `${data.savingsPercentage}%`, icon: Percent },
    { label: 'Budget Used', value: `${data.budgetUtilizationPct}%`, icon: Gauge },
  ];

  const healthColor =
    data.financialHealthScore >= 75
      ? 'text-emerald-600 dark:text-emerald-400'
      : data.financialHealthScore >= 50
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-card p-6 lg:col-span-2 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Financial Overview
              </p>
              <h1 className="text-2xl font-semibold tracking-tight mt-1">
                {greeting}, {user?.fullName?.split(' ')[0]}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                This month: <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatINR(data.monthlyIncome)}</span> earned vs{' '}
                <span className="font-medium text-rose-600 dark:text-rose-400">{formatINR(data.monthlyExpenses)}</span> spent.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link to="/auto-import" className="btn-primary py-1.5 px-3 text-xs">
                Auto-Sync UPI / Bank
              </Link>
              <Link to="/expenses" className="btn-secondary py-1.5 px-3 text-xs">
                <Plus className="w-3.5 h-3.5" /> Expenses
              </Link>
              <Link to="/budgets" className="btn-secondary py-1.5 px-3 text-xs">
                Set Budget
              </Link>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100/80 dark:bg-navy-950/70 border border-zinc-200/80 dark:border-white/10 text-xs">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>No-spend streak: <strong>{data.noSpendStreakDays} day(s)</strong></span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100/80 dark:bg-navy-950/70 border border-zinc-200/80 dark:border-white/10 text-xs">
              <span>Today&apos;s spend: <strong>{formatINR(data.todaySpent)}</strong> / {formatINR(data.dailySpendLimit)}</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Financial Health Score
            </p>
            <p className={`text-3xl font-bold mt-2 tabular-nums ${healthColor}`}>
              {data.financialHealthScore} <span className="text-sm font-normal text-zinc-400">/ 100</span>
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              {data.financialHealthScore >= 75
                ? 'Strong savings rate and budget discipline.'
                : data.financialHealthScore >= 50
                ? 'Steady progress. Monitor category limits.'
                : 'Add income & budgets to build your score.'}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="glass-card-interactive p-4">
            <div className="flex items-center justify-between text-zinc-400 mb-2">
              <span className="text-xs font-medium">{k.label}</span>
              <k.icon className="w-4 h-4" />
            </div>
            <p className="text-lg sm:text-xl font-semibold tabular-nums truncate">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Income vs Expense (6 Months)</h2>
            <Link to="/analytics" className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
              View analytics →
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyTrends}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#52525b" opacity={0.2} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip
                  formatter={(v) => formatINR(v)}
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" fill="url(#incGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="expense" name="Expense" stroke="#3b82f6" fill="url(#expGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold text-sm mb-4">Expense Breakdown</h2>
          {data.expenseBreakdown?.length > 0 ? (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {data.expenseBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2 max-h-28 overflow-y-auto">
                {data.expenseBreakdown.map((item, idx) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                      <span className="w-2 h-2 rounded-full" style={{ background: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                      {item.category}
                    </span>
                    <span className="font-medium tabular-nums">{formatINR(item.amount)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-zinc-400 py-16 text-center">No expenses recorded this month.</p>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Recent Transactions</h2>
            <Link to="/transactions" className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white">View all</Link>
          </div>
          <div className="space-y-2.5">
            {data.recentTransactions?.length === 0 && (
              <p className="text-sm text-zinc-400">No transactions yet. Click &ldquo;Add transaction&rdquo; above to begin.</p>
            )}
            {data.recentTransactions?.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50/80 dark:bg-navy-950/70 border border-zinc-200/60 dark:border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    tx.type === 'INCOME' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    {tx.type === 'INCOME' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{tx.source || tx.category}</p>
                    <p className="text-[11px] text-zinc-400">{tx.category} · {formatDate(tx.transactionDate)}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold tabular-nums ${tx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                  {tx.type === 'INCOME' ? '+' : '-'}{formatINR(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-zinc-400" />
              Upcoming Bills
            </h2>
            <Link to="/expenses" className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white">Manage</Link>
          </div>
          <div className="space-y-2.5">
            {data.upcomingBills?.length === 0 && (
              <p className="text-sm text-zinc-400">No recurring bills configured.</p>
            )}
            {data.upcomingBills?.map((bill) => (
              <div key={bill.id} className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50/80 dark:bg-navy-950/70 border border-zinc-200/60 dark:border-white/10">
                <div>
                  <p className="text-xs font-medium">{bill.source || bill.category}</p>
                  <p className="text-[11px] text-zinc-400">
                    {bill.recurringFrequency} · Due {formatDate(bill.nextDueDate || bill.transactionDate)}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums">{formatINR(bill.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-zinc-400" />
              Savings Goals
            </h2>
            <Link to="/goals" className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white">View goals</Link>
          </div>
          <div className="space-y-3.5">
            {data.goalsProgress?.length === 0 && (
              <p className="text-sm text-zinc-400">No savings goals yet. Set a target in Savings Goals.</p>
            )}
            {data.goalsProgress?.slice(0, 4).map((g) => (
              <div key={g.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium truncate pr-2">{g.title}</span>
                  <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">{g.progressPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-zinc-900 dark:bg-white rounded-full transition-all"
                    style={{ width: `${Math.min(100, g.progressPct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">
                  {formatINR(g.currentAmount)} of {formatINR(g.targetAmount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
