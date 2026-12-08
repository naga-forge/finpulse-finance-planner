import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet, ShieldCheck, PieChart, Bot, Target, Calculator,
  ArrowRight, TrendingUp, Sun, Moon, Lock, Layers, BellRing
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatINR } from '../utils/format';

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mousePos, setMousePos] = useState({ x: 50, y: 20 });
  const [sampleIncome, setSampleIncome] = useState(65000);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen bg-zinc-50 dark:bg-navy-950 text-zinc-900 dark:text-zinc-100 relative overflow-x-hidden grid-pattern"
      style={{
        backgroundImage: `radial-gradient(600px circle at ${mousePos.x}% ${mousePos.y}%, rgba(59, 130, 246, 0.08), transparent 45%)`,
      }}
    >
      {/* Sticky Glass Navbar */}
      <header className="border-b border-zinc-200/80 dark:border-white/10 bg-white/75 dark:bg-navy-950/75 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-950">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="font-semibold text-base tracking-tight">FinPulse</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              <a href="#features" className="hover:text-zinc-900 dark:hover:text-white transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-zinc-900 dark:hover:text-white transition-colors">How it Works</a>
              <a href="#security" className="hover:text-zinc-900 dark:hover:text-white transition-colors">Security</a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-navy-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-zinc-300" /> : <Moon className="w-4 h-4 text-zinc-700" />}
            </button>
            {user ? (
              <Link to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} className="btn-primary">
                Open Workspace
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-navy-900/80 border border-zinc-200 dark:border-white/10 text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Built for Indian Rupee (₹) Cashflow &amp; Goal Planning
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white leading-[1.08]">
            A calmer, smarter way to plan your money.
          </h1>
          <p className="mt-5 text-base text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
            Organize expenses, track multiple income streams, enforce category budgets with
            automatic 80% alerts, and monitor your Financial Health Score in one private workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3">
              Sign in to Account
            </Link>
          </div>

          <div className="mt-10 pt-6 border-t border-zinc-200/80 dark:border-white/10 flex flex-wrap items-center gap-6 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Private Per-User Isolation</span>
            <span className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-blue-500" /> Live Analytics &amp; PDF Reports</span>
            <span className="flex items-center gap-1.5"><BellRing className="w-4 h-4 text-amber-500" /> Automated Budget Alerts</span>
          </div>
        </div>

        {/* Interactive Glassmorphic 50/30/20 Planner Widget */}
        <div className="lg:col-span-6 glass-card p-6 sm:p-7">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-200/80 dark:border-white/10">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Interactive Planner</p>
              <h2 className="text-base font-semibold mt-0.5">50 / 30 / 20 Monthly Allocator</h2>
            </div>
            <span className="text-lg font-bold tabular-nums">{formatINR(sampleIncome)}</span>
          </div>

          <div className="my-5">
            <label className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-2">
              <span>Slide to test your monthly income</span>
              <span className="tabular-nums">₹15,000 – ₹3,00,000</span>
            </label>
            <input
              type="range"
              min={15000}
              max={300000}
              step={5000}
              value={sampleIncome}
              onChange={(e) => setSampleIncome(Number(e.target.value))}
              className="w-full accent-zinc-900 dark:accent-white cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-zinc-100/80 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Needs (50%)</p>
              <p className="text-base font-semibold mt-1 tabular-nums">{formatINR(sampleIncome * 0.5)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">Rent, Bills, Food</p>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-100/80 dark:bg-navy-950/70 border border-zinc-200/70 dark:border-white/10">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Wants (30%)</p>
              <p className="text-base font-semibold mt-1 tabular-nums">{formatINR(sampleIncome * 0.3)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">Travel, Shopping</p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Save (20%)</p>
              <p className="text-base font-semibold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{formatINR(sampleIncome * 0.2)}</p>
              <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 mt-0.5">Goals &amp; SIPs</p>
            </div>
          </div>
        </div>
      </section>

      {/* Organized Bento Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Capabilities</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">Everything required to manage personal wealth</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: PieChart, title: 'Smart Category Budgets', desc: 'Set monthly limits per category and receive real-time warnings at 80% and alerts at 100%.' },
            { icon: Target, title: 'Goal Pacing & Contributions', desc: 'Track target dates, contribute funds incrementally, and see your required monthly pace.' },
            { icon: Layers, title: 'Unified Ledger & Calendar', desc: 'Search, filter, import/export CSV statements, and track daily No-Spend Challenge streaks.' },
            { icon: Calculator, title: '8 FinTech Calculators (₹)', desc: 'SIP, Compound Interest, Simple Interest, Loan EMI, 50/30/20 Budget, Emergency Fund & Inflation.' },
            { icon: Bot, title: 'Data-Driven Financial Assistant', desc: 'Actionable spending insights and budget recommendations computed directly from your ledger.' },
            { icon: TrendingUp, title: 'Weekly, Monthly & Annual Reports', desc: 'Interactive Recharts visualizations with month-over-month comparisons and PDF print export.' },
          ].map((f) => (
            <div key={f.title} className="glass-card-interactive p-6">
              <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-navy-800 border border-zinc-200 dark:border-white/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-zinc-800 dark:text-zinc-200" />
              </div>
              <h3 className="font-semibold text-base mb-1.5">{f.title}</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-16">
        <div className="glass-card p-8 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Workflow</p>
          <h2 className="text-2xl font-bold tracking-tight mt-1 mb-8">Start in under 60 seconds</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Create your private account', desc: 'Sign up and set your monthly income baseline and daily spending limit in the onboarding wizard.' },
              { step: '02', title: 'Log or import transactions', desc: 'Add expenses and income in seconds, mark recurring bills, or bulk-import bank CSV files.' },
              { step: '03', title: 'Track budgets & health score', desc: 'Watch your Financial Health Score, category utilization, and goal completion dates update live.' },
            ].map((item) => (
              <div key={item.step}>
                <span className="text-xs font-mono font-bold text-zinc-400">{item.step}</span>
                <h3 className="font-semibold text-base mt-2 mb-1.5">{item.title}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        <div className="glass-card p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Security &amp; Data Isolation by Design</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl leading-relaxed">
                Passwords are salted and hashed with BCrypt. API requests are authenticated with stateless HS256 JWT tokens,
                and every database query is strictly scoped to the authenticated user&apos;s ID.
              </p>
            </div>
          </div>
          <Link to="/register" className="btn-primary shrink-0">
            Create Account
          </Link>
        </div>
      </section>

      <footer className="border-t border-zinc-200/80 dark:border-white/10 py-8 px-6 text-center text-xs text-zinc-500">
        FinPulse Personal Finance Planner · Built with Spring Boot, MySQL &amp; React
      </footer>
    </div>
  );
}
