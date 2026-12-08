import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Search, Download, Edit2, Trash2, Repeat, Tag } from 'lucide-react';
import { apiFetch, downloadTransactionsCsv } from '../api/client';
import { formatINR, formatDate, MONTH_NAMES } from '../utils/format';
import TransactionModal from '../components/TransactionModal';

const DEFAULT_CATS = ['ALL', 'Food', 'Transportation', 'Education', 'Shopping', 'Entertainment', 'Healthcare', 'Bills', 'Others'];

export default function ExpensesPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const [expenses, setExpenses] = useState([]);
  const [customCats, setCustomCats] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [month, setMonth] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [newCatName, setNewCatName] = useState('');

  const load = () => {
    const params = new URLSearchParams({ type: 'EXPENSE' });
    if (search) params.set('search', search);
    if (category && category !== 'ALL') params.set('category', category);
    if (month) {
      params.set('month', month);
      params.set('year', String(new Date().getFullYear()));
    }
    apiFetch(`/transactions?${params.toString()}`).then(setExpenses).catch(() => {});
    apiFetch('/categories').then((res) => setCustomCats(res.custom?.filter((c) => c.type === 'EXPENSE') || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [refreshTick, search, category, month]);

  const totalFiltered = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await apiFetch('/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName.trim(), type: 'EXPENSE', color: '#8b5cf6' }),
    });
    setNewCatName('');
    load();
  };

  const allCats = [...new Set([...DEFAULT_CATS, ...customCats.map((c) => c.name)])];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Expense Tracker</h1>
          <p className="text-sm text-slate-400">Manage daily spending, recurring bills, and custom categories</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => downloadTransactionsCsv()} className="btn-secondary">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => { setEditing(null); setModalOpen(true); }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        </div>
      </div>

      {/* Filters + Custom Category */}
      <div className="glass-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, payee, method..."
            className="input-field pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          {allCats.map((c) => (
            <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
          ))}
        </select>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="input-field">
          <option value="">All Months</option>
          {MONTH_NAMES.map((m, idx) => (
            <option key={m} value={idx + 1}>{m}</option>
          ))}
        </select>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New custom category..."
            className="input-field"
          />
          <button type="submit" className="btn-secondary shrink-0" title="Add custom category">
            <Tag className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Summary Strip */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4">
        <span className="text-sm text-slate-400">
          Showing <strong className="text-slate-900 dark:text-white">{expenses.length}</strong> expense(s)
        </span>
        <span className="text-base font-bold text-rose-500">
          Total Filtered: {formatINR(totalFiltered)}
        </span>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100/80 dark:bg-navy-950/80 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Payee / Notes</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No expenses match your filters.
                  </td>
                </tr>
              )}
              {expenses.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40 transition">
                  <td className="px-5 py-3.5 whitespace-nowrap">{formatDate(tx.transactionDate)}</td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-violet-500/15 text-violet-400">
                      {tx.category}
                    </span>
                    {tx.recurring && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-amber-400">
                        <Repeat className="w-3 h-3" /> {tx.recurringFrequency}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{tx.source || tx.category}</p>
                    {tx.notes && <p className="text-xs text-slate-400">{tx.notes}</p>}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">{tx.paymentMethod}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-rose-500">-{formatINR(tx.amount)}</td>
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
        defaultType="EXPENSE"
      />
    </div>
  );
}
