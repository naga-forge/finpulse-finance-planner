import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Printer, Download, TrendingUp, TrendingDown } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { apiFetch, downloadTransactionsCsv } from '../api/client';
import { formatINR, CHART_PALETTE } from '../utils/format';

export default function AnalyticsPage() {
  const { refreshTick } = useOutletContext();
  const [report, setReport] = useState(null);

  useEffect(() => {
    apiFetch('/analytics').then(setReport).catch(() => {});
  }, [refreshTick]);

  if (!report) {
    return <div className="glass-card p-8 text-center text-slate-400">Loading analytics...</div>;
  }

  const { weeklySpending, monthlyTrends, savingsGrowth, categoryDistribution, highestSpendingCategories, monthOverMonth, annualSummary } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Financial Analytics & Reports</h1>
          <p className="text-sm text-slate-400">Weekly, monthly, and annual insights computed from your live transactions</p>
        </div>
        <div className="flex gap-2.5 no-print">
          <button onClick={() => downloadTransactionsCsv()} className="btn-secondary">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={() => window.print()} className="btn-primary">
            <Printer className="w-4 h-4" /> Export PDF Report
          </button>
        </div>
      </div>

      {/* Annual Summary + Month-over-Month */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">{annualSummary.year} Annual Income</p>
          <p className="text-2xl font-bold text-emerald-500 mt-1">{formatINR(annualSummary.totalIncome)}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">{annualSummary.year} Annual Expenses</p>
          <p className="text-2xl font-bold text-rose-500 mt-1">{formatINR(annualSummary.totalExpenses)}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">MoM Expense Change</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-2xl font-bold">{monthOverMonth.expenseChangePct}%</p>
            {monthOverMonth.expenseChangePct <= 0
              ? <TrendingDown className="w-5 h-5 text-emerald-500" />
              : <TrendingUp className="w-5 h-5 text-rose-500" />}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Prev: {formatINR(monthOverMonth.previousMonthExpense)} → Now: {formatINR(monthOverMonth.currentMonthExpense)}
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-slate-400">Annual Net Savings</p>
          <p className="text-2xl font-bold text-indigo-500 mt-1">{formatINR(annualSummary.netSavings)}</p>
          <p className="text-[11px] text-slate-400 mt-1">{annualSummary.transactionCount} total transactions</p>
        </div>
      </div>

      {/* Weekly + Savings Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">Weekly Spending (Last 7 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySpending}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }} />
                <Bar dataKey="expense" name="Spent" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">Cumulative Savings Growth</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={savingsGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }} />
                <Area type="monotone" dataKey="cumulativeSavings" name="Cumulative Savings" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Distribution + Highest Spending Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">Annual Expense Category Distribution</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDistribution} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {categoryDistribution.map((_, i) => (
                    <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">Highest Spending Categories</h2>
          <div className="space-y-4">
            {highestSpendingCategories.map((c, idx) => {
              const max = highestSpendingCategories[0]?.amount || 1;
              const pct = Math.round((Number(c.amount) / Number(max)) * 100);
              return (
                <div key={c.category}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold">{idx + 1}. {c.category}</span>
                    <span className="font-bold">{formatINR(c.amount)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly Income vs Expense */}
      <div className="glass-card p-5">
        <h2 className="font-bold text-base mb-4">Monthly Income vs Expense Comparison</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }} />
              <Legend />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
