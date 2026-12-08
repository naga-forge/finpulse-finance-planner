import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../api/client';

const DEFAULT_EXPENSE = ['Food', 'Transportation', 'Education', 'Shopping', 'Entertainment', 'Healthcare', 'Bills', 'Others'];
const DEFAULT_INCOME = ['Salary', 'Part-Time Job', 'Freelancing', 'Scholarship', 'Allowance', 'Dividends', 'Others'];

export default function TransactionModal({ isOpen, onClose, onSaved, initialData = null, defaultType = 'EXPENSE' }) {
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [source, setSource] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState('MONTHLY');
  const [customCategories, setCustomCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    apiFetch('/categories')
      .then((res) => setCustomCategories(res.custom || []))
      .catch(() => {});

    if (initialData) {
      setType(initialData.type);
      setAmount(String(initialData.amount));
      setCategory(initialData.category);
      setSource(initialData.source || '');
      setPaymentMethod(initialData.paymentMethod || 'UPI');
      setTransactionDate(initialData.transactionDate || new Date().toISOString().slice(0, 10));
      setNotes(initialData.notes || '');
      setRecurring(Boolean(initialData.recurring));
      setRecurringFrequency(initialData.recurringFrequency || 'MONTHLY');
    } else {
      setType(defaultType);
      setAmount('');
      setCategory(defaultType === 'INCOME' ? 'Salary' : 'Food');
      setSource('');
      setPaymentMethod('UPI');
      setTransactionDate(new Date().toISOString().slice(0, 10));
      setNotes('');
      setRecurring(false);
      setRecurringFrequency('MONTHLY');
    }
    setError('');
  }, [isOpen, initialData, defaultType]);

  if (!isOpen) return null;

  const customForType = customCategories.filter((c) => c.type === type).map((c) => c.name);
  const categoryOptions = [...new Set([...(type === 'INCOME' ? DEFAULT_INCOME : DEFAULT_EXPENSE), ...customForType])];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!amount || Number(amount) <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        type,
        amount: Number(amount),
        category,
        source,
        paymentMethod,
        transactionDate,
        notes,
        recurring,
        recurringFrequency: recurring ? recurringFrequency : 'NONE',
      };
      if (initialData?.id) {
        await apiFetch(`/transactions/${initialData.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/transactions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-card w-full max-w-lg p-6 relative animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-bold mb-4">
          {initialData ? 'Edit Transaction' : 'Add Transaction'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950">
            {['EXPENSE', 'INCOME'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategory(t === 'INCOME' ? 'Salary' : 'Food');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  type === t
                    ? t === 'EXPENSE'
                      ? 'bg-rose-500 text-white shadow'
                      : 'bg-emerald-500 text-white shadow'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {t === 'EXPENSE' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 1250"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Date</label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-field">
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
                <option value="NET_BANKING">Net Banking</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              {type === 'INCOME' ? 'Income Source' : 'Merchant / Payee'}
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder={type === 'INCOME' ? 'e.g. TechCorp Salary, Upwork Client' : 'e.g. Swiggy, Metro, Amazon'}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional description..."
              className="input-field"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100/70 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              Recurring {type === 'INCOME' ? 'income' : 'bill / expense'}
            </label>
            {recurring && (
              <select
                value={recurringFrequency}
                onChange={(e) => setRecurringFrequency(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-navy-900 border border-slate-300 dark:border-slate-700"
              >
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : initialData ? 'Update' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
