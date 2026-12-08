import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatINR } from '../utils/format';

const TABS = [
  { id: 'sip', label: 'SIP Calculator' },
  { id: 'compound', label: 'Compound Interest' },
  { id: 'simple', label: 'Simple Interest' },
  { id: 'emi', label: 'Loan EMI' },
  { id: 'budget', label: '50/30/20 Budget' },
  { id: 'savings', label: 'Savings Goal' },
  { id: 'emergency', label: 'Emergency Fund' },
  { id: 'inflation', label: 'Inflation' },
];

export default function CalculatorsPage() {
  const [tab, setTab] = useState('sip');

  // SIP
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(10);

  // Compound & Simple
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(5);

  // EMI
  const [loanAmt, setLoanAmt] = useState(500000);
  const [loanRate, setLoanRate] = useState(9.5);
  const [loanMonths, setLoanMonths] = useState(36);

  // Budget
  const [monthlyInc, setMonthlyInc] = useState(60000);

  // Savings Goal
  const [goalTarget, setGoalTarget] = useState(150000);
  const [goalMonths, setGoalMonths] = useState(12);

  // Emergency Fund
  const [monthlyExp, setMonthlyExp] = useState(25000);
  const [coverMonths, setCoverMonths] = useState(6);

  // Inflation
  const [infAmt, setInfAmt] = useState(100000);
  const [infRate, setInfRate] = useState(6);
  const [infYears, setInfYears] = useState(10);

  // Calculations
  const rSip = sipRate / 12 / 100;
  const nSip = sipYears * 12;
  const sipFuture = rSip > 0 ? sipMonthly * ((Math.pow(1 + rSip, nSip) - 1) / rSip) * (1 + rSip) : sipMonthly * nSip;
  const sipInvested = sipMonthly * nSip;

  const ciTotal = principal * Math.pow(1 + rate / 100, years);
  const siTotal = principal + (principal * rate * years) / 100;

  const rEmi = loanRate / 12 / 100;
  const emi = rEmi > 0
    ? (loanAmt * rEmi * Math.pow(1 + rEmi, loanMonths)) / (Math.pow(1 + rEmi, loanMonths) - 1)
    : loanAmt / loanMonths;
  const totalPayable = emi * loanMonths;

  const infFutureCost = infAmt * Math.pow(1 + infRate / 100, infYears);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Calculator className="w-6 h-6 text-indigo-500" /> Financial Calculators (₹)
        </h1>
        <p className="text-sm text-slate-400">Plan investments, loans, budgets, emergency funds, and inflation impact</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                : 'bg-white/80 dark:bg-navy-900/80 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="glass-card p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {tab === 'sip' && (
          <>
            <div className="space-y-4">
              <Field label="Monthly SIP Amount (₹)" value={sipMonthly} onChange={setSipMonthly} />
              <Field label="Expected Annual Return (%)" value={sipRate} onChange={setSipRate} step="0.5" />
              <Field label="Investment Duration (Years)" value={sipYears} onChange={setSipYears} />
            </div>
            <ResultBox
              title="SIP Wealth Projection"
              rows={[
                ['Total Invested', formatINR(sipInvested)],
                ['Estimated Returns', formatINR(sipFuture - sipInvested)],
                ['Maturity Value', formatINR(sipFuture)],
              ]}
            />
          </>
        )}

        {tab === 'compound' && (
          <>
            <div className="space-y-4">
              <Field label="Principal Amount (₹)" value={principal} onChange={setPrincipal} />
              <Field label="Annual Interest Rate (%)" value={rate} onChange={setRate} step="0.5" />
              <Field label="Time Period (Years)" value={years} onChange={setYears} />
            </div>
            <ResultBox
              title="Compound Interest Result"
              rows={[
                ['Principal', formatINR(principal)],
                ['Compound Interest', formatINR(ciTotal - principal)],
                ['Total Maturity Value', formatINR(ciTotal)],
              ]}
            />
          </>
        )}

        {tab === 'simple' && (
          <>
            <div className="space-y-4">
              <Field label="Principal Amount (₹)" value={principal} onChange={setPrincipal} />
              <Field label="Annual Interest Rate (%)" value={rate} onChange={setRate} step="0.5" />
              <Field label="Time Period (Years)" value={years} onChange={setYears} />
            </div>
            <ResultBox
              title="Simple Interest Result"
              rows={[
                ['Principal', formatINR(principal)],
                ['Interest Earned', formatINR(siTotal - principal)],
                ['Total Amount', formatINR(siTotal)],
              ]}
            />
          </>
        )}

        {tab === 'emi' && (
          <>
            <div className="space-y-4">
              <Field label="Loan Amount (₹)" value={loanAmt} onChange={setLoanAmt} />
              <Field label="Interest Rate (% p.a.)" value={loanRate} onChange={setLoanRate} step="0.1" />
              <Field label="Tenure (Months)" value={loanMonths} onChange={setLoanMonths} />
            </div>
            <ResultBox
              title="Loan EMI Breakdown"
              rows={[
                ['Monthly EMI', formatINR(emi)],
                ['Total Interest', formatINR(totalPayable - loanAmt)],
                ['Total Payable', formatINR(totalPayable)],
              ]}
            />
          </>
        )}

        {tab === 'budget' && (
          <>
            <div className="space-y-4">
              <Field label="Monthly Net Income (₹)" value={monthlyInc} onChange={setMonthlyInc} />
            </div>
            <ResultBox
              title="Recommended 50 / 30 / 20 Split"
              rows={[
                ['Needs (50% — Rent, Food, Bills)', formatINR(monthlyInc * 0.5)],
                ['Wants (30% — Dining, Shopping)', formatINR(monthlyInc * 0.3)],
                ['Savings & Investments (20%)', formatINR(monthlyInc * 0.2)],
              ]}
            />
          </>
        )}

        {tab === 'savings' && (
          <>
            <div className="space-y-4">
              <Field label="Target Goal Amount (₹)" value={goalTarget} onChange={setGoalTarget} />
              <Field label="Months to Goal" value={goalMonths} onChange={setGoalMonths} />
            </div>
            <ResultBox
              title="Monthly Savings Plan"
              rows={[
                ['Target Amount', formatINR(goalTarget)],
                ['Required Monthly Saving', formatINR(goalTarget / Math.max(1, goalMonths))],
                ['Required Weekly Saving', formatINR(goalTarget / Math.max(1, goalMonths * 4.33))],
              ]}
            />
          </>
        )}

        {tab === 'emergency' && (
          <>
            <div className="space-y-4">
              <Field label="Monthly Essential Expenses (₹)" value={monthlyExp} onChange={setMonthlyExp} />
              <Field label="Months of Coverage (3–12)" value={coverMonths} onChange={setCoverMonths} />
            </div>
            <ResultBox
              title="Emergency Fund Target"
              rows={[
                ['Monthly Essentials', formatINR(monthlyExp)],
                ['Coverage', `${coverMonths} Months`],
                ['Recommended Emergency Fund', formatINR(monthlyExp * coverMonths)],
              ]}
            />
          </>
        )}

        {tab === 'inflation' && (
          <>
            <div className="space-y-4">
              <Field label="Current Cost / Value (₹)" value={infAmt} onChange={setInfAmt} />
              <Field label="Expected Annual Inflation (%)" value={infRate} onChange={setInfRate} step="0.5" />
              <Field label="Years Ahead" value={infYears} onChange={setInfYears} />
            </div>
            <ResultBox
              title="Inflation Impact"
              rows={[
                ['Today’s Cost', formatINR(infAmt)],
                ['Future Equivalent Cost', formatINR(infFutureCost)],
                ['Purchasing Power Loss', formatINR(infFutureCost - infAmt)],
              ]}
            />
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, step = '1' }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1">{label}</label>
      <input
        type="number"
        step={step}
        min="0"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input-field"
      />
    </div>
  );
}

function ResultBox({ title, rows }) {
  return (
    <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-600/15 via-violet-600/10 to-emerald-500/10 border border-indigo-500/20 space-y-4">
      <h3 className="font-bold text-base">{title}</h3>
      <div className="space-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-sm border-b border-slate-200/40 dark:border-slate-800 pb-2 last:border-0">
            <span className="text-slate-400">{k}</span>
            <span className="font-extrabold text-base">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
