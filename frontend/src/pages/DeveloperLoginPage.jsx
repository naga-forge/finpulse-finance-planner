import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal, ArrowRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DeveloperLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role !== 'ADMIN') {
        logout();
        setError('Access denied: this portal is restricted to authorized developers/admins.');
        return;
      }
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-zinc-50 dark:bg-navy-950 mesh-bg grid-pattern px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="inline-flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
            <Terminal className="w-4 h-4" />
          </div>
          <span className="font-semibold text-base tracking-tight text-zinc-900 dark:text-white">
            FinPulse Developer Services
          </span>
        </div>

        <div className="glass-card p-7 sm:p-8 border-emerald-500/20">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Developer &amp; Admin Sign In
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Restricted access. Requires an account with <code className="font-mono">ADMIN</code> privileges.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Developer Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@domain.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="input-field"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-2">
              {loading ? 'Authenticating...' : 'Access Developer Console'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
