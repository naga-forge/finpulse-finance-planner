import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, AlertTriangle, CalendarClock, Trophy, Sparkles } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function NotificationsPage() {
  const { refreshTick, triggerRefresh } = useOutletContext();
  const [items, setItems] = useState([]);

  useEffect(() => {
    apiFetch('/notifications').then((res) => setItems(res.items || [])).catch(() => {});
  }, [refreshTick]);

  const markRead = async (id) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    triggerRefresh();
  };

  const markAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'POST' });
    triggerRefresh();
  };

  const remove = async (id) => {
    await apiFetch(`/notifications/${id}`, { method: 'DELETE' });
    triggerRefresh();
  };

  const iconFor = (type) => {
    if (type === 'BUDGET_EXCEEDED' || type === 'BUDGET_WARNING') return <AlertTriangle className="w-5 h-5 text-amber-400" />;
    if (type === 'BILL_REMINDER') return <CalendarClock className="w-5 h-5 text-blue-400" />;
    if (type === 'GOAL_MILESTONE') return <Trophy className="w-5 h-5 text-emerald-400" />;
    return <Sparkles className="w-5 h-5 text-violet-400" />;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-500" /> Notification Center
          </h1>
          <p className="text-sm text-slate-400">Budget warnings, bill reminders, and goal milestones</p>
        </div>
        {items.some((i) => !i.read) && (
          <button onClick={markAllRead} className="btn-secondary">
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="glass-card p-10 text-center text-slate-400">
            You&apos;re all caught up! No notifications right now.
          </div>
        )}
        {items.map((n) => (
          <div
            key={n.id}
            className={`glass-card p-4 flex items-start justify-between gap-4 transition ${
              !n.read ? 'border-indigo-500/40 bg-indigo-500/5' : 'opacity-80'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-100 dark:bg-navy-950 mt-0.5">
                {iconFor(n.type)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm">{n.title}</h3>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-500" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!n.read && (
                <button
                  onClick={() => markRead(n.id)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25"
                >
                  Mark Read
                </button>
              )}
              <button onClick={() => remove(n.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
