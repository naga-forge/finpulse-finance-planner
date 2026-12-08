import { useState } from 'react';
import { User, Lock, Sun, Moon, Save, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiFetch, downloadTransactionsCsv } from '../api/client';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [monthlyIncomeBaseline, setMonthlyIncomeBaseline] = useState(user?.monthlyIncomeBaseline || 0);
  const [dailySpendLimit, setDailySpendLimit] = useState(user?.dailySpendLimit || 1500);
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await apiFetch('/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          currency,
          monthlyIncomeBaseline: Number(monthlyIncomeBaseline),
          dailySpendLimit: Number(dailySpendLimit),
        }),
      });
      await refreshUser();
      setProfileMsg('Profile updated successfully!');
    } catch (err) {
      setProfileMsg(err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    try {
      const res = await apiFetch('/users/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwdMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwdMsg(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">User Profile & Settings</h1>
        <p className="text-sm text-slate-400">Manage your account preferences, daily spending limit, and security</p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleProfileSave} className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-base">
          <User className="w-5 h-5 text-indigo-500" /> Profile & Financial Preferences
        </div>

        {profileMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs">
            {profileMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email (Read-only)</label>
            <input type="email" disabled value={user?.email || ''} className="input-field opacity-60" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Monthly Income Baseline (₹)</label>
            <input
              type="number"
              min="0"
              value={monthlyIncomeBaseline}
              onChange={(e) => setMonthlyIncomeBaseline(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Daily Spending Limit (₹)</label>
            <input
              type="number"
              min="1"
              value={dailySpendLimit}
              onChange={(e) => setDailySpendLimit(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary">
            <Save className="w-4 h-4" /> Save Preferences
          </button>
        </div>
      </form>

      {/* Appearance & Export */}
      <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-base">Appearance & Data Backup</h2>
          <p className="text-xs text-slate-400">Switch between Dark / Light themes or download your transaction ledger</p>
        </div>
        <div className="flex gap-3">
          <button onClick={toggleTheme} className="btn-secondary">
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
          <button onClick={() => downloadTransactionsCsv()} className="btn-secondary">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Password Change */}
      <form onSubmit={handlePasswordChange} className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-base">
          <Lock className="w-5 h-5 text-violet-500" /> Change Password
        </div>
        {pwdMsg && (
          <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs">
            {pwdMsg}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="input-field"
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary">Update Password</button>
        </div>
      </form>
    </div>
  );
}
