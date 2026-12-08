import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search, Download, Upload, Calendar, List, Flame, Trash2, Edit2 } from 'lucide-react';
import { apiFetch, downloadTransactionsCsv } from '../api/client';
import { formatINR, formatDate } from '../utils/format';
import TransactionModal from '../components/TransactionModal';

export default function TransactionsPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [view, setView] = useState('list'); // 'list' | 'calendar'
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (typeFilter) params.set('type', typeFilter);
    apiFetch(`/transactions?${params.toString()}`).then(setItems).catch(() => {});
  }, [refreshTick, search, typeFilter]);

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await apiFetch('/transactions/import/csv', {
        method: 'POST',
        body: formData,
      });
      setImportMsg(res.message);
      triggerRefresh();
    } catch (err) {
      setImportMsg(err.message);
    }
    e.target.value = '';
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  // Financial Calendar for current month
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyMap = items.reduce((acc, t) => {
    const d = t.transactionDate;
    if (!acc[d]) acc[d] = { income: 0, expense: 0 };
    if (t.type === 'INCOME') acc[d].income += Number(t.amount);
    else acc[d].expense += Number(t.amount);
    return acc;
  }, {});

  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    return { dayNum, iso, ...(dailyMap[iso] || { income: 0, expense: 0 }) };
  });

  const noSpendDaysThisMonth = calendarDays.filter((d) => d.dayNum <= now.getDate() && d.expense === 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Transaction History & Financial Calendar</h1>
          <p className="text-sm text-slate-400">Unified ledger, CSV import/export, and no-spend challenge tracker</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer">
            <Upload className="w-4 h-4" /> Import CSV
            <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
          </label>
          <button onClick={() => downloadTransactionsCsv()} className="btn-secondary">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => setView(view === 'list' ? 'calendar' : 'list')}
            className="btn-primary"
          >
            {view === 'list' ? <Calendar className="w-4 h-4" /> : <List className="w-4 h-4" />}
            {view === 'list' ? 'Calendar View' : 'List View'}
          </button>
        </div>
      </div>

      {importMsg && (
        <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-sm">
          {importMsg}
        </div>
      )}

      {/* No-Spend Challenge Banner */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-amber-500/10 to-emerald-500/10">
        <div className="flex items-center gap-3">
          <Flame className="w-6 h-6 text-amber-500" />
          <div>
            <p className="font-bold text-sm">No-Spend Challenge Tracker</p>
            <p className="text-xs text-slate-400">
              You achieved <strong>{noSpendDaysThisMonth}</strong> no-spend day(s) so far this month!
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by category, source, payment method, or notes..."
            className="input-field pl-9"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field">
          <option value="">All Types (Income + Expense)</option>
          <option value="EXPENSE">Expenses Only</option>
          <option value="INCOME">Income Only</option>
        </select>
      </div>

      {view === 'calendar' ? (
        <div className="glass-card p-5">
          <h2 className="font-bold text-base mb-4">
            {now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })} — Daily Cashflow & No-Spend Days
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {calendarDays.map((d) => (
              <div
                key={d.iso}
                className={`p-3 rounded-xl border text-xs ${
                  d.expense === 0 && d.dayNum <= now.getDate()
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-navy-950/60'
                }`}
              >
                <div className="flex items-center justify-between font-bold mb-1">
                  <span>Day {d.dayNum}</span>
                  {d.expense === 0 && d.dayNum <= now.getDate() && <span className="text-[10px] text-emerald-400">No-Spend</span>}
                </div>
                {d.income > 0 && <p className="text-emerald-500">+{formatINR(d.income)}</p>}
                {d.expense > 0 && <p className="text-rose-500">-{formatINR(d.expense)}</p>}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100/80 dark:bg-navy-950/80 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Details</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="px-5 py-3.5 whitespace-nowrap">{formatDate(tx.transactionDate)}</td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        tx.type === 'INCOME' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium">{tx.category}</td>
                    <td className="px-5 py-3.5">
                      <p>{tx.source || tx.paymentMethod}</p>
                      {tx.notes && <p className="text-xs text-slate-400">{tx.notes}</p>}
                    </td>
                    <td className={`px-5 py-3.5 text-right font-bold ${tx.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {tx.type === 'INCOME' ? '+' : '-'}{formatINR(tx.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => { setEditing(tx); setModalOpen(true); }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 mr-1"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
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
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={triggerRefresh}
        initialData={editing}
      />
    </div>
  );
}
