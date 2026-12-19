import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Candy,
  Sliders,
  ScrollText,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { adminApi, getAdminToken, setAdminToken } from './api/adminClient';
import OverviewTab from './components/OverviewTab';
import PlayersTab from './components/PlayersTab';
import SymbolsTab from './components/SymbolsTab';
import ConfigTab from './components/ConfigTab';
import LogsTab from './components/LogsTab';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview & RTP', icon: LayoutDashboard },
  { id: 'players', label: 'Players & Wallets', icon: Users },
  { id: 'symbols', label: 'Candy Symbols', icon: Candy },
  { id: 'config', label: 'Machine & Jackpot', icon: Sliders },
  { id: 'logs', label: 'Spins & Audit Logs', icon: ScrollText },
];

export default function App() {
  const [adminUser, setAdminUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [metrics, setMetrics] = useState(null);
  const [players, setPlayers] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [config, setConfig] = useState(null);
  const [spins, setSpins] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [m, p, s, c, sp, tx, al] = await Promise.all([
        adminApi.dashboard(),
        adminApi.players(),
        adminApi.symbols(),
        adminApi.getConfig(),
        adminApi.spins(),
        adminApi.transactions(),
        adminApi.auditLogs(),
      ]);
      setMetrics(m);
      setPlayers(p);
      setSymbols(s);
      setConfig(c);
      setSpins(sp);
      setTransactions(tx);
      setAuditLogs(al);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (getAdminToken()) {
      adminApi
        .me()
        .then((u) => {
          if (u.role !== 'ADMIN') {
            setAdminToken(null);
            return;
          }
          setAdminUser(u);
        })
        .catch(() => setAdminToken(null));
    }
  }, []);

  useEffect(() => {
    if (adminUser) {
      loadAllData();
    }
  }, [adminUser, loadAllData]);

  const doLogin = async (u, p) => {
    setAuthError('');
    setLoading(true);
    try {
      const res = await adminApi.login({ username: u, password: p });
      if (res.user.role !== 'ADMIN') {
        throw new Error('This account does not have ADMIN privileges.');
      }
      setAdminToken(res.token);
      setAdminUser(res.user);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-purple-950/30 to-slate-950 p-4">
        <div className="w-full max-w-md rounded-3xl bg-slate-900/90 border border-slate-800 p-7 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Sugar Rush 3D Admin
              </h1>
              <p className="text-xs text-slate-400">Casino Operations & RTP Console</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => doLogin('admin', 'Admin@123')}
            disabled={loading}
            className="w-full mb-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold py-2.5 px-4 text-sm flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            1-Click Demo Admin Login (admin)
          </button>

          {authError && (
            <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              doLogin(username, password);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              placeholder="Admin Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
            />
            <input
              type="password"
              required
              placeholder="Admin Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold py-2.5 text-sm transition"
            >
              {loading ? 'Signing in...' : 'Sign In to Admin Ops'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-slate-900/75 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 px-2 pb-5 border-b border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
              <Candy className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display font-bold text-white leading-tight">Sugar Rush 3D</div>
              <div className="text-[11px] text-pink-400 font-semibold">Admin Operations</div>
            </div>
          </div>

          <nav className="mt-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    active
                      ? 'bg-pink-600 text-white shadow-lg shadow-pink-600/20'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
          <div>
            <div className="font-semibold text-white">{adminUser.username}</div>
            <div className="text-slate-400">ROLE_ADMIN</div>
          </div>
          <button
            onClick={() => {
              setAdminToken(null);
              setAdminUser(null);
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-300"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 lg:p-8 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </h2>
            <p className="text-xs text-slate-400">
              Connected to Spring Boot + MongoDB (`candyslot`)
            </p>
          </div>
          <button
            onClick={loadAllData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-pink-500 text-xs font-semibold text-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>

        {toast && (
          <div
            className={`mb-5 rounded-xl px-4 py-2.5 text-sm font-semibold border ${
              toast.tone === 'error'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {toast.message}
          </div>
        )}

        {tab === 'overview' && <OverviewTab metrics={metrics} />}
        {tab === 'players' && (
          <PlayersTab players={players} onRefresh={loadAllData} notify={notify} />
        )}
        {tab === 'symbols' && (
          <SymbolsTab symbols={symbols} onRefresh={loadAllData} notify={notify} />
        )}
        {tab === 'config' && (
          <ConfigTab config={config} onRefresh={loadAllData} notify={notify} />
        )}
        {tab === 'logs' && (
          <LogsTab spins={spins} transactions={transactions} auditLogs={auditLogs} />
        )}
      </main>
    </div>
  );
}
