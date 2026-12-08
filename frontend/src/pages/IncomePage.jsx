import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Edit2, Trash2, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiFetch } from '../api/client';
import { formatINR, formatDate } from '../utils/format';
import TransactionModal from '../components/TransactionModal';

export default function IncomePage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const [incomes, setIncomes] = useState([]);
  const [trends, setTrends] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    apiFetch('/transactions?type=INCOME').then(setIncomes).catch(() => {});
    apiFetch('/dashboard/summary').then((res) => setTrends(res.monthlyTrends || [])).catch(() => {});
  }, [refreshTick]);

  const totalIncome = incomes.reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const bySource = incomes.reduce((acc, i) => {
    acc[i.category] = (acc[i.category] || 0) + Number(i.amount || 0);
    return acc;
  }, {});

  const handleDelete = async (id) => {
    if (!confirm('Delete this income entry?')) return;
    await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Income Management</h1>
          <p className="text-sm text-slate-400">Track salary, part-time jobs, freelancing, scholarships & allowances</p>
        </div>
        <button
          onClick={() => { setEditing(null); setModalOpen(true); }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Add Income
        </button>
      </div>

      {/* Top KPI + Source Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 bg-gradient-to-br from-emerald-500/15 to-transparent">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <TrendingUp className="w-4 h-4" /> Total Recorded Income
          </div>
          <p className="text-2xl font-extrabold mt-2 text-emerald-500">{formatINR(totalIncome)}</p>
        </div>
        {Object.entries(bySource).slice(0, 3).map(([cat, amt]) => (
          <div key={cat} className="glass-card p-5">
            <p className="text-xs text-slate-400">{cat}</p>
            <p className="text-xl font-bold mt-2">{formatINR(amt)}</p>
          </div>
        ))}
      </div>

      {/* Income vs Expense Comparison Chart */}
      <div className="glass-card p-5">
        <h2 className="font-bold text-base mb-4">Income vs Expenses (Last 6 Months)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                formatter={(v) => formatINR(v)}
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
              />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Income History Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100/80 dark:bg-navy-950/80 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Source / Notes</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {incomes.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                  <td className="px-5 py-3.5">{formatDate(tx.transactionDate)}</td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400">
                      {tx.category}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{tx.source || tx.category}</p>
                    {tx.notes && <p className="text-xs text-slate-400">{tx.notes}</p>}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{tx.paymentMethod}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-emerald-500">+{formatINR(tx.amount)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => { setEditing(tx); setModalOpen(true); }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 mr-1"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(tx.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={triggerRefresh}
        initialData={editing}
        defaultType="INCOME"
      />
    </div>
  );
}
