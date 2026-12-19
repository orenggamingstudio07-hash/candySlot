import React, { useState } from 'react';

export default function LogsTab({ spins, transactions, auditLogs }) {
  const [subTab, setSubTab] = useState('spins');

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[
          { id: 'spins', label: `Spins (${spins.length})` },
          { id: 'tx', label: `Transactions (${transactions.length})` },
          { id: 'audit', label: `Admin Audit (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              subTab === t.id
                ? 'bg-pink-600 text-white'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'spins' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/40">
              <tr>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Bet</th>
                <th className="py-3 px-4">Total Win</th>
                <th className="py-3 px-4">Booster / Free</th>
                <th className="py-3 px-4">Cascades</th>
                <th className="py-3 px-4">Balance After</th>
                <th className="py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {spins.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 font-semibold text-white">{s.username}</td>
                  <td className="py-2.5 px-4 text-slate-300">{s.betAmount}</td>
                  <td
                    className={`py-2.5 px-4 font-bold ${
                      s.totalWin > 0 ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {s.totalWin > 0 ? `+${s.totalWin.toFixed(2)}` : '0.00'}
                  </td>
                  <td className="py-2.5 px-4 text-xs">
                    {s.freeSpinUsed ? 'FREE ' : ''}
                    {s.boosterUsed !== 'NONE' ? s.boosterUsed : !s.freeSpinUsed ? 'STANDARD' : ''}
                  </td>
                  <td className="py-2.5 px-4 text-pink-300 font-semibold">
                    {s.cascades?.length || 1}
                  </td>
                  <td className="py-2.5 px-4 text-amber-300">{s.balanceAfter?.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-400">
                    {new Date(s.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'tx' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/40">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Balance After</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 font-semibold text-white">{t.username}</td>
                  <td className="py-2.5 px-4 text-xs font-mono text-sky-300">{t.type}</td>
                  <td
                    className={`py-2.5 px-4 font-bold ${
                      t.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {t.amount >= 0 ? `+${t.amount.toFixed(2)}` : t.amount.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-amber-300">{t.balanceAfter?.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-300">{t.description}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-400">
                    {new Date(t.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'audit' && (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/40">
              <tr>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {auditLogs.map((a) => (
                <tr key={a.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 font-semibold text-pink-300">{a.adminUsername}</td>
                  <td className="py-2.5 px-4 text-xs font-mono text-amber-300">{a.action}</td>
                  <td className="py-2.5 px-4 text-white">{a.target}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-300">{a.details}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-400">
                    {new Date(a.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
