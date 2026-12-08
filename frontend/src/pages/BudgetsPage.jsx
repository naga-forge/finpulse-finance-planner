import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiFetch } from '../api/client';
import { formatINR, MONTH_NAMES } from '../utils/format';

const CATEGORIES = ['Food', 'Transportation', 'Education', 'Shopping', 'Entertainment', 'Healthcare', 'Bills', 'Others'];

export default function BudgetsPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState('Food');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch(`/budgets?month=${month}&year=${year}`).then(setBudgets).catch(() => {});
  }, [month, year, refreshTick]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!monthlyLimit || Number(monthlyLimit) <= 0) return;
    setSaving(true);
    try {
      await apiFetch('/budgets', {
        method: 'POST',
        body: JSON.stringify({ category, monthlyLimit: Number(monthlyLimit), month, year }),
      });
      setMonthlyLimit('');
      triggerRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await apiFetch(`/budgets/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Smart Budget Planner</h1>
          <p className="text-sm text-slate-400">Set monthly category limits with automatic 80% warnings & overspend alerts</p>
        </div>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="input-field w-auto">
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>{m}</option>
            ))}
          </select>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input-field w-24"
          />
        </div>
      </div>

      {/* Add / Update Budget Form */}
      <form onSubmit={handleSave} className="glass-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Monthly Budget Limit (₹)</label>
          <input
            type="number"
            min="1"
            required
            value={monthlyLimit}
            onChange={(e) => setMonthlyLimit(e.target.value)}
            placeholder="e.g. 6000"
            className="input-field"
          />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Plus className="w-4 h-4" /> {saving ? 'Saving...' : 'Set Budget'}
        </button>
      </form>

      {/* Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {budgets.length === 0 && (
          <div className="glass-card p-8 col-span-full text-center text-slate-400">
            No budgets set for {MONTH_NAMES[month - 1]} {year}. Add one above!
          </div>
        )}
        {budgets.map((b) => {
          const isExceeded = b.status === 'EXCEEDED';
          const isWarning = b.status === 'WARNING';
          const barColor = isExceeded ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500';
          return (
            <div key={b.id} className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">{b.category}</h3>
                <button onClick={() => handleDelete(b.id)} className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-xl font-extrabold">{formatINR(b.spent)}</span>
                <span className="text-xs text-slate-400">of {formatINR(b.monthlyLimit)}</span>
              </div>

              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div
                  className={`h-full ${barColor} rounded-full transition-all`}
                  style={{ width: `${Math.min(100, b.utilizationPct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className={b.remaining < 0 ? 'text-rose-500 font-semibold' : 'text-slate-400'}>
                  {b.remaining >= 0 ? `${formatINR(b.remaining)} remaining` : `${formatINR(Math.abs(b.remaining))} over`}
                </span>
                <span className="font-bold">{b.utilizationPct}%</span>
              </div>

              {isExceeded && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> Budget exceeded!
                </div>
              )}
              {isWarning && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> Warning: Reached 80%+ of limit
                </div>
              )}
              {b.status === 'SAFE' && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> On track
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Planned vs Actual Chart */}
      {budgets.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">Planned vs Actual Spending</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  formatter={(v) => formatINR(v)}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
                />
                <Legend />
                <Bar dataKey="monthlyLimit" name="Planned Budget" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spent" name="Actual Spent" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
