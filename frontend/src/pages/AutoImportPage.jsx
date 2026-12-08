import { useState } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Zap, Upload, MessageSquareText, CheckCircle2, Trash2, Sparkles } from 'lucide-react';
import { apiFetch } from '../api/client';
import { formatINR } from '../utils/format';

const CATEGORIES = ['Food', 'Transportation', 'Education', 'Shopping', 'Entertainment', 'Healthcare', 'Bills', 'Salary', 'Freelancing', 'Scholarship', 'Dividends', 'Others'];

const SAMPLE_SMS = `Rs.485.00 debited from A/c XX4321 via UPI to SWIGGY on 08-12-2026
INR 1,299.00 debited on Card XX8821 at NETFLIX on 07-12-2026
Rs.340.00 debited via UPI to UBER INDIA on 06-12-2026
INR 65,000.00 credited to A/c XX4321 by NEFT Salary TechCorp on 01-12-2026`;

export default function AutoImportPage() {
  const { triggerRefresh } = useOutletContext();
  const navigate = useNavigate();
  const [mode, setMode] = useState('sms'); // 'sms' | 'csv'
  const [smsText, setSmsText] = useState('');
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const handleParseSms = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setLoading(true);
    try {
      const items = await apiFetch('/import/parse-sms', {
        method: 'POST',
        body: JSON.stringify({ text: smsText }),
      });
      setPreview(items);
      if (items.length === 0) setError('No valid UPI/Bank amounts found. Include amounts like Rs.450 or ₹450.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleParseCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMsg('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const items = await apiFetch('/import/parse-csv', {
        method: 'POST',
        body: formData,
      });
      setPreview(items);
      if (items.length === 0) setError('No transactions detected in that CSV file.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const updateRow = (idx, field, val) => {
    setPreview((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const removeRow = (idx) => {
    setPreview((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmImport = async () => {
    if (preview.length === 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/import/confirm', {
        method: 'POST',
        body: JSON.stringify(preview),
      });
      setStatusMsg(res.message);
      setPreview([]);
      setSmsText('');
      triggerRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
          <Zap className="w-3.5 h-3.5" /> Zero-Manual-Entry Engine
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">UPI &amp; Net Banking Auto-Analyzer</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Paste bank/UPI SMS alerts or upload any HDFC, SBI, ICICI, GPay, or PhonePe CSV statement to auto-categorize and import in one click.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('sms')}
          className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors ${
            mode === 'sms'
              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
              : 'bg-white/80 dark:bg-navy-900/80 border border-zinc-200 dark:border-white/10 text-zinc-500'
          }`}
        >
          <MessageSquareText className="w-4 h-4" /> Paste UPI / Bank SMS Alerts
        </button>
        <button
          onClick={() => setMode('csv')}
          className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors ${
            mode === 'csv'
              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
              : 'bg-white/80 dark:bg-navy-900/80 border border-zinc-200 dark:border-white/10 text-zinc-500'
          }`}
        >
          <Upload className="w-4 h-4" /> Upload Bank / UPI CSV Statement
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-medium">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {statusMsg}
          </span>
          <button onClick={() => navigate('/dashboard')} className="btn-primary py-1.5 px-3 text-xs">
            View Dashboard →
          </button>
        </div>
      )}

      {mode === 'sms' ? (
        <form onSubmit={handleParseSms} className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Paste one or more UPI / Net Banking SMS alerts (one per line)
            </label>
            <button
              type="button"
              onClick={() => setSmsText(SAMPLE_SMS)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Try Sample Format
            </button>
          </div>
          <textarea
            rows={5}
            required
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            placeholder="e.g. Rs.485.00 debited from A/c XX4321 via UPI to SWIGGY on 08-12-2026"
            className="input-field font-mono text-xs"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="btn-primary">
              <Zap className="w-4 h-4" /> {loading ? 'Analyzing...' : 'Analyze & Auto-Categorize'}
            </button>
          </div>
        </form>
      ) : (
        <div className="glass-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-navy-800 border border-zinc-200 dark:border-white/10 flex items-center justify-center mx-auto">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-base">Upload Bank or UPI Statement CSV</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
              Supports standard exports with Date, Narration/Description, Debit/Credit, or Amount columns.
            </p>
          </div>
          <label className="btn-primary cursor-pointer inline-flex">
            <Upload className="w-4 h-4" /> Select CSV File
            <input type="file" accept=".csv" onChange={handleParseCsv} className="hidden" />
          </label>
        </div>
      )}

      {/* Preview Table */}
      {preview.length > 0 && (
        <div className="glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-sm">Auto-Detected Transactions ({preview.length})</h2>
              <p className="text-xs text-zinc-400">Review or adjust categories before importing to your ledger</p>
            </div>
            <button onClick={handleConfirmImport} disabled={loading} className="btn-primary">
              <CheckCircle2 className="w-4 h-4" /> Import {preview.length} Transaction(s)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-100/80 dark:bg-navy-950/70 uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Merchant / Narration</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {preview.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 whitespace-nowrap">{row.transactionDate}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={row.type}
                        onChange={(e) => updateRow(idx, 'type', e.target.value)}
                        className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-navy-950 border border-zinc-200 dark:border-zinc-700 font-medium"
                      >
                        <option value="EXPENSE">EXPENSE</option>
                        <option value="INCOME">INCOME</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={row.category}
                        onChange={(e) => updateRow(idx, 'category', e.target.value)}
                        className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-navy-950 border border-zinc-200 dark:border-zinc-700"
                      >
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 font-medium">{row.source}</td>
                    <td className="px-4 py-2.5 text-zinc-400">{row.paymentMethod}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                      row.type === 'INCOME' ? 'text-emerald-500' : ''
                    }`}>
                      {row.type === 'INCOME' ? '+' : '-'}{formatINR(row.amount)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => removeRow(idx)} className="p-1 text-zinc-400 hover:text-rose-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
