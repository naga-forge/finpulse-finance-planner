import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Target, Plus, Trash2, ArrowUpRight, Calendar } from 'lucide-react';
import { apiFetch } from '../api/client';
import { formatINR, formatDate } from '../utils/format';

const GOAL_CATEGORIES = ['Laptop / Tech', 'Emergency Fund', 'College Fees', 'Higher Education', 'Travel', 'New Gadgets', 'Other'];

export default function GoalsPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Emergency Fund');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [contribModal, setContribModal] = useState(null);
  const [contribAmt, setContribAmt] = useState('');

  useEffect(() => {
    apiFetch('/goals').then(setGoals).catch(() => {});
  }, [refreshTick]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await apiFetch('/goals', {
      method: 'POST',
      body: JSON.stringify({
        title,
        category,
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount || 0),
        monthlyContribution: Number(monthlyContribution || 0),
        targetDate,
      }),
    });
    setTitle('');
    setTargetAmount('');
    setCurrentAmount('');
    setMonthlyContribution('');
    setTargetDate('');
    triggerRefresh();
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribModal || !contribAmt) return;
    await apiFetch(`/goals/${contribModal.id}/contribute`, {
      method: 'POST',
      body: JSON.stringify({ amount: Number(contribAmt) }),
    });
    setContribModal(null);
    setContribAmt('');
    triggerRefresh();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this savings goal?')) return;
    await apiFetch(`/goals/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Savings Goals</h1>
        <p className="text-sm text-slate-400">Plan milestones with monthly contribution calculator & estimated completion dates</p>
      </div>

      {/* Create Goal Form */}
      <form onSubmit={handleCreate} className="glass-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Goal Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Buy MacBook, Emergency Fund"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            {GOAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Target (₹)</label>
          <input
            type="number"
            min="1"
            required
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            placeholder="100000"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Target Date</label>
          <input
            type="date"
            required
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="input-field"
          />
        </div>
        <button type="submit" className="btn-primary">
          <Plus className="w-4 h-4" /> Add Goal
        </button>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Initial Saved (₹)</label>
          <input
            type="number"
            min="0"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
            placeholder="0"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Monthly Plan (₹)</label>
          <input
            type="number"
            min="0"
            value={monthlyContribution}
            onChange={(e) => setMonthlyContribution(e.target.value)}
            placeholder="5000"
            className="input-field"
          />
        </div>
      </form>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {goals.map((g) => (
          <div key={g.id} className="glass-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{g.title}</h3>
                  <span className="text-xs text-slate-400">{g.category}</span>
                </div>
              </div>
              <button onClick={() => handleDelete(g.id)} className="text-slate-400 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-semibold">{formatINR(g.currentAmount)} saved</span>
                <span className="text-slate-400">Target: {formatINR(g.targetAmount)} ({g.progressPct}%)</span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-500 rounded-full transition-all"
                  style={{ width: `${Math.min(100, g.progressPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs p-3 rounded-xl bg-slate-100/70 dark:bg-navy-950/60">
              <div>
                <p className="text-slate-400">Required / Month</p>
                <p className="font-bold text-indigo-400 mt-0.5">{formatINR(g.requiredMonthlyContribution)}</p>
              </div>
              <div>
                <p className="text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Est. Completion</p>
                <p className="font-bold mt-0.5">{formatDate(g.estimatedCompletionDate)}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-400">Target Date: {formatDate(g.targetDate)}</span>
              <button
                onClick={() => setContribModal(g)}
                className="btn-primary py-2 px-3.5 text-xs"
              >
                <ArrowUpRight className="w-3.5 h-3.5" /> Contribute Funds
              </button>
            </div>
          </div>
        ))}
      </div>

      {contribModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form onSubmit={handleContribute} className="glass-card w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-bold">Contribute to {contribModal.title}</h2>
            <input
              type="number"
              min="1"
              required
              value={contribAmt}
              onChange={(e) => setContribAmt(e.target.value)}
              placeholder="Amount in ₹"
              className="input-field"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setContribModal(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Add Contribution</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
