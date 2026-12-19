import React from 'react';
import {
  Users,
  Dices,
  Coins,
  TrendingUp,
  Percent,
  Crown,
  AlertTriangle,
} from 'lucide-react';

export default function OverviewTab({ metrics }) {
  if (!metrics) {
    return <div className="text-slate-400 py-12 text-center">Loading analytics...</div>;
  }

  const cards = [
    {
      label: 'Total Players',
      value: metrics.totalPlayers,
      sub: `${metrics.activePlayers} active`,
      icon: Users,
      accent: 'from-pink-500/20 to-rose-500/10 border-pink-500/30 text-pink-300',
    },
    {
      label: 'Total Spins',
      value: Number(metrics.totalSpins || 0).toLocaleString(),
      sub: 'Persisted in MongoDB',
      icon: Dices,
      accent: 'from-sky-500/20 to-blue-500/10 border-sky-500/30 text-sky-300',
    },
    {
      label: 'Total Wagered',
      value: Number(metrics.totalWagered || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }),
      sub: `Paid Out: ${Number(metrics.totalPaidOut || 0).toLocaleString()}`,
      icon: Coins,
      accent: 'from-violet-500/20 to-purple-500/10 border-violet-500/30 text-violet-300',
    },
    {
      label: 'Gross Gaming Revenue',
      value: Number(metrics.grossGamingRevenue || 0).toLocaleString(undefined, { maximumFractionDigits: 2 }),
      sub: 'Wagered - Paid Out',
      icon: TrendingUp,
      accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
    },
    {
      label: 'Actual / Target RTP',
      value: `${metrics.actualRtpPercent}%`,
      sub: `Target: ${metrics.targetRtpPercent}%`,
      icon: Percent,
      accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
    },
    {
      label: 'Jackpot Pool',
      value: Number(metrics.jackpotPool || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }),
      sub: metrics.maintenanceMode ? 'Maintenance ON' : 'Live & Growing',
      icon: Crown,
      accent: 'from-yellow-500/25 to-amber-500/10 border-yellow-400/40 text-yellow-300',
    },
  ];

  const series = metrics.spinSeries || [];
  const maxVal = Math.max(100, ...series.map((s) => Math.max(s.bet || 0, s.win || 0)));
  const symbolHits = Object.entries(metrics.symbolHits || {}).sort((a, b) => b[1] - a[1]);
  const maxHits = Math.max(1, ...symbolHits.map(([, count]) => count));

  return (
    <div className="space-y-6">
      {metrics.maintenanceMode && (
        <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex items-center gap-3 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            <strong>Maintenance Mode is ACTIVE.</strong> Players cannot spin until you disable it in Game Config.
          </span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`rounded-2xl bg-gradient-to-br ${c.accent} border p-5 flex items-center justify-between`}
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-300/80">
                  {c.label}
                </div>
                <div className="font-display text-3xl font-bold text-white mt-1">
                  {c.value}
                </div>
                <div className="text-xs text-slate-300/75 mt-1">{c.sub}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-black/30 flex items-center justify-center">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Recent Spins: Wager vs Payout
              </h3>
              <p className="text-xs text-slate-400">Last {series.length} spins (live telemetry)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-sky-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" /> Bet
              </span>
              <span className="flex items-center gap-1.5 text-pink-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-pink-400" /> Win
              </span>
            </div>
          </div>

          {series.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-slate-500 text-sm">
              Spin on the 3D frontend to generate live telemetry!
            </div>
          ) : (
            <div className="h-52 flex items-end gap-1.5 pt-4 border-b border-slate-800 pb-1 overflow-x-auto">
              {series.map((item) => {
                const betH = Math.max(6, Math.round((item.bet / maxVal) * 165));
                const winH = Math.max(item.win > 0 ? 6 : 2, Math.round((item.win / maxVal) * 165));
                return (
                  <div
                    key={item.index}
                    className="flex-1 min-w-[14px] flex items-end justify-center gap-0.5 group relative"
                    title={`${item.username} • Bet: ${item.bet} • Win: ${item.win} (${item.cascades} cascades)`}
                  >
                    <div
                      className="w-2 rounded-t bg-sky-400/80 transition-all"
                      style={{ height: `${betH}px` }}
                    />
                    <div
                      className="w-2 rounded-t bg-pink-400 transition-all"
                      style={{ height: `${winH}px` }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <h3 className="font-display text-lg font-bold text-white mb-1">
            Candy Symbol Hit Share
          </h3>
          <p className="text-xs text-slate-400 mb-4">Winning paylines across recent spins</p>
          {symbolHits.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-slate-500 text-sm">
              No winning paylines recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {symbolHits.map(([code, count]) => (
                <div key={code}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">{code}</span>
                    <span className="text-pink-300 font-bold">{count} hits</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 to-amber-400"
                      style={{ width: `${Math.round((count / maxHits) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Biggest Wins Table */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
        <h3 className="font-display text-lg font-bold text-white mb-3">
          Hall of Fame: Biggest Wins
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3">Bet</th>
                <th className="py-2.5 px-3">Total Win</th>
                <th className="py-2.5 px-3">Cascades</th>
                <th className="py-2.5 px-3">Jackpot</th>
                <th className="py-2.5 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(metrics.biggestWins || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No winning spins recorded yet.
                  </td>
                </tr>
              ) : (
                metrics.biggestWins.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-white">{w.username}</td>
                    <td className="py-2.5 px-3 text-slate-300">{w.betAmount}</td>
                    <td className="py-2.5 px-3 font-bold text-emerald-400">
                      +{w.totalWin.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-pink-300">{w.cascades?.length || 1}</td>
                    <td className="py-2.5 px-3">
                      {w.triggeredJackpot ? (
                        <span className="px-2 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 text-xs font-bold">
                          JACKPOT
                        </span>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 text-xs">
                      {new Date(w.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
