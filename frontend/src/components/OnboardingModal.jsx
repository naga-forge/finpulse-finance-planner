import { useState } from 'react';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function OnboardingModal() {
  const { user, refreshUser } = useAuth();
  const [monthlyIncome, setMonthlyIncome] = useState(user?.monthlyIncomeBaseline || 40000);
  const [dailyLimit, setDailyLimit] = useState(user?.dailySpendLimit || 1500);
  const [saving, setSaving] = useState(false);

  if (!user || user.onboardingCompleted) return null;

  const handleComplete = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: user.fullName,
          currency: 'INR',
          monthlyIncomeBaseline: Number(monthlyIncome),
          dailySpendLimit: Number(dailyLimit),
          onboardingCompleted: true,
        }),
      });
      await refreshUser();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="glass-card max-w-md w-full p-6 border-indigo-500/30">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Welcome to FinPulse, {user.fullName.split(' ')[0]}!</h2>
            <p className="text-xs text-slate-400">Quick 20-second setup to personalize your planner</p>
          </div>
        </div>

        <form onSubmit={handleComplete} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Expected Monthly Income / Allowance (₹)
            </label>
            <input
              type="number"
              min="0"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Daily Spending Limit Alert (₹)
            </label>
            <input
              type="number"
              min="100"
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full">
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Personalizing...' : 'Launch My Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
