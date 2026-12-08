import { useEffect, useState } from 'react';
import {
  Shield, Users, Receipt, PiggyBank, Target, Trash2, UserCog,
  Cpu, Send, Activity, ExternalLink, RefreshCw
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { formatINR, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [audit, setAudit] = useState([]);
  const [tab, setTab] = useState('overview'); // 'overview' | 'users' | 'devtools'
  const [error, setError] = useState('');

  // Broadcast form
  const [bTitle, setBTitle] = useState('');
  const [bMessage, setBMessage] = useState('');
  const [bStatus, setBStatus] = useState('');

  const load = () => {
    setError('');
    Promise.all([
      apiFetch('/admin/overview'),
      apiFetch('/admin/users'),
      apiFetch('/admin/audit'),
    ])
      .then(([ov, us, au]) => {
        setOverview(ov);
        setUsers(us);
        setAudit(au);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRole = async (u) => {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Change ${u.fullName}'s role to ${nextRole}?`)) return;
    try {
      await apiFetch(`/admin/users/${u.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteUser = async (u) => {
    if (!confirm(`Permanently delete ${u.fullName} (${u.email}) and all their financial records?`)) return;
    try {
      await apiFetch(`/admin/users/${u.id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setBStatus('');
    try {
      const res = await apiFetch('/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({ title: bTitle, message: bMessage }),
      });
      setBStatus(res.message);
      setBTitle('');
      setBMessage('');
    } catch (err) {
      setBStatus(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
            <Shield className="w-3.5 h-3.5" /> Developer Services &amp; Admin Console
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">System Control Center</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Signed in as <span className="font-medium text-zinc-900 dark:text-white">{currentUser?.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-secondary py-2 px-3 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <a
            href={`${(import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/api\/?$/, '')}/swagger-ui.html`}
            target="_blank"
            rel="noreferrer"
            className="btn-primary py-2 px-3 text-xs"
          >
            Swagger API Docs <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-sm">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Platform & JVM Health' },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'devtools', label: 'Broadcast & Audit Log' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
              tab === t.id
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                : 'bg-white/80 dark:bg-navy-900/80 border border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Registered Users', value: overview.totalUsers, icon: Users },
              { label: 'Total Transactions', value: overview.totalTransactions, icon: Receipt },
              { label: 'Tracked Volume', value: formatINR(overview.totalVolume), icon: PiggyBank },
              { label: 'Active Budgets', value: overview.totalBudgets, icon: Shield },
              { label: 'Savings Goals', value: overview.totalGoals, icon: Target },
            ].map((stat) => (
              <div key={stat.label} className="glass-card-interactive p-4">
                <div className="flex items-center justify-between text-zinc-400 mb-2">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <stat.icon className="w-4 h-4" />
                </div>
                <p className="text-xl font-semibold tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          {overview.systemHealth && (
            <div className="glass-card p-6">
              <h2 className="font-semibold text-sm flex items-center gap-2 mb-4">
                <Cpu className="w-4 h-4 text-emerald-500" /> Live JVM &amp; Runtime Health
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">Java Version</p>
                  <p className="font-semibold mt-1">{overview.systemHealth.javaVersion}</p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">OS</p>
                  <p className="font-semibold mt-1">{overview.systemHealth.osName}</p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">CPU Cores</p>
                  <p className="font-semibold mt-1">{overview.systemHealth.processors}</p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">Heap Used</p>
                  <p className="font-semibold mt-1 tabular-nums">{overview.systemHealth.usedMemoryMb} MB</p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">Heap Max</p>
                  <p className="font-semibold mt-1 tabular-nums">{overview.systemHealth.maxMemoryMb} MB</p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
                  <p className="text-zinc-400">Uptime</p>
                  <p className="font-semibold mt-1 tabular-nums">{overview.systemHealth.uptimeSeconds}s</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-100/80 dark:bg-navy-950/70 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Onboarding</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-zinc-50 dark:hover:bg-navy-800/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium">{u.fullName} {isSelf && <span className="text-xs text-zinc-400">(You)</span>}</p>
                        <p className="text-xs text-zinc-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                          u.role === 'ADMIN'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-500">
                        {u.onboardingCompleted ? 'Completed' : 'Pending'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {!isSelf && (
                          <>
                            <button
                              onClick={() => toggleRole(u)}
                              title="Toggle USER / ADMIN role"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-navy-800 mr-1"
                            >
                              <UserCog className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteUser(u)}
                              title="Delete user"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'devtools' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleBroadcast} className="glass-card p-6 space-y-4">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-500" /> Broadcast Notification
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Send an announcement directly to every registered user&apos;s Notification Center.
            </p>
            {bStatus && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs">
                {bStatus}
              </div>
            )}
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Announcement title"
              className="input-field"
            />
            <textarea
              rows={3}
              required
              value={bMessage}
              onChange={(e) => setBMessage(e.target.value)}
              placeholder="Message to all users..."
              className="input-field"
            />
            <button type="submit" className="btn-primary w-full">
              Send Broadcast
            </button>
          </form>

          <div className="glass-card p-6 lg:col-span-2 overflow-hidden">
            <h2 className="font-semibold text-sm flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-blue-500" /> Recent Platform Transaction Audit (Latest 20)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">User</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3 text-right">Amount</th>
                    <th className="py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
                  {audit.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-400">
                        No transactions recorded on the platform yet.
                      </td>
                    </tr>
                  )}
                  {audit.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 font-mono text-zinc-400">#{row.id}</td>
                      <td className="py-2.5 pr-3">{row.userEmail}</td>
                      <td className="py-2.5 pr-3">{row.type}</td>
                      <td className="py-2.5 pr-3">{row.category}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{formatINR(row.amount)}</td>
                      <td className="py-2.5 text-right text-zinc-400">{formatDate(row.transactionDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
