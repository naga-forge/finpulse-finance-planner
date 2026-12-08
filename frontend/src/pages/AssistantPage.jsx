import { useEffect, useState } from 'react';
import { Bot, Send, Sparkles, Info } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function AssistantPage() {
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggested, setSuggested] = useState([]);

  useEffect(() => {
    setLoading(true);
    apiFetch('/assistant/summary')
      .then((res) => {
        setMessages([{ role: 'assistant', text: res.reply, highlights: res.highlights }]);
        setSuggested(res.suggestedPrompts || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sendPrompt = async (text) => {
    const q = (text ?? prompt).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!text) setPrompt('');
    setLoading(true);
    try {
      const res = await apiFetch('/assistant/ask', {
        method: 'POST',
        body: JSON.stringify({ prompt: q }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, highlights: res.highlights }]);
      if (res.suggestedPrompts) setSuggested(res.suggestedPrompts);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Bot className="w-6 h-6 text-violet-500" /> AI Financial Assistant
          </h1>
          <p className="text-sm text-slate-400">
            Powered by FinPulse&apos;s local rule-based & data-driven financial engine using your live transactions
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Info className="w-3.5 h-3.5" /> Zero-cost local rule engine
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {suggested.map((s) => (
          <button
            key={s}
            onClick={() => sendPrompt(s)}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-navy-900/80 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-500" />
            {s}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="glass-card p-5 min-h-[420px] max-h-[540px] overflow-y-auto space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-navy-950/90 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {m.text}
              {m.highlights?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                  {m.highlights.map((h, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg text-[11px] bg-indigo-500/15 text-indigo-400 font-medium">
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <p className="text-xs text-slate-400 animate-pulse">Analyzing your financial data...</p>}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about your spending, 50/30/20 budget, SIPs, or savings goals..."
          className="input-field"
        />
        <button type="submit" disabled={loading} className="btn-primary px-5">
          <Send className="w-4 h-4" /> Ask
        </button>
      </form>
    </div>
  );
}
