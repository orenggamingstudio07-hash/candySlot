import React, { useState } from 'react';
import { Search, PlusCircle, MinusCircle, Sparkles, Ban, CheckCircle } from 'lucide-react';
import { adminApi } from '../api/adminClient';

export default function PlayersTab({ players, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [modalPlayer, setModalPlayer] = useState(null);
  const [adjustType, setAdjustType] = useState('CREDIT');
  const [amount, setAmount] = useState('500');
  const [reason, setReason] = useState('VIP Sugar Gift');
  const [busy, setBusy] = useState(false);

  const filtered = players.filter(
    (p) =>
      p.username.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleBalanceSubmit = async (e) => {
    e.preventDefault();
    if (!modalPlayer) return;
    setBusy(true);
    try {
      await adminApi.adjustBalance(modalPlayer.id, {
        amount: Number(amount),
        type: adjustType,
        reason,
      });
      notify(`${adjustType}ed ${amount} coins for ${modalPlayer.username}`, 'success');
      setModalPlayer(null);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (p) => {
    try {
      await adminApi.togglePlayerStatus(p.id, !p.active);
      notify(`${p.username} is now ${!p.active ? 'Active' : 'Suspended'}`, 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleGrantFreeSpins = async (p, count) => {
    try {
      await adminApi.grantFreeSpins(p.id, count);
      notify(`Granted +${count} Free Spins to ${p.username}`, 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search username or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-pink-500"
          />
        </div>
        <div className="text-xs text-slate-400">
          Showing <strong className="text-white">{filtered.length}</strong> of {players.length} players
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/40">
            <tr>
              <th className="py-3 px-4">Player</th>
              <th className="py-3 px-4">Level / Sugar</th>
              <th className="py-3 px-4">Balance</th>
              <th className="py-3 px-4">Wagered / Won</th>
              <th className="py-3 px-4">Free Spins</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-800/35">
                <td className="py-3 px-4">
                  <div className="font-semibold text-white">{p.username}</div>
                  <div className="text-xs text-slate-400">{p.email}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="text-pink-300 font-semibold">Lv.{p.level}</div>
                  <div className="text-xs text-slate-400">Sugar: {p.sugarCharge}%</div>
                </td>
                <td className="py-3 px-4 font-bold text-amber-300">
                  {p.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-4 text-xs">
                  <div className="text-slate-300">In: {p.totalWagered.toLocaleString()}</div>
                  <div className="text-emerald-400">Out: {p.totalWon.toLocaleString()}</div>
                </td>
                <td className="py-3 px-4">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 text-xs font-bold">
                    {p.freeSpinsRemaining}
                  </span>
                </td>
                <td className="py-3 px-4">
                  {p.active ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold">
                      <CheckCircle className="w-3.5 h-3.5" /> Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 text-xs font-semibold">
                      <Ban className="w-3.5 h-3.5" /> Suspended
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    onClick={() => {
                      setModalPlayer(p);
                      setAdjustType('CREDIT');
                      setAmount('1000');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 text-xs font-semibold"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Coins
                  </button>
                  <button
                    onClick={() => handleGrantFreeSpins(p, 5)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> +5 Spins
                  </button>
                  <button
                    onClick={() => handleToggleStatus(p)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                      p.active
                        ? 'bg-rose-500/20 hover:bg-rose-500/35 text-rose-300'
                        : 'bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300'
                    }`}
                  >
                    {p.active ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Adjust Balance Modal */}
      {modalPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleBalanceSubmit}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-white">
              Adjust Balance: {modalPlayer.username}
            </h3>
            <p className="text-xs text-slate-400">
              Current Balance: <strong className="text-amber-300">{modalPlayer.balance}</strong> coins
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustType('CREDIT')}
                className={`py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 ${
                  adjustType === 'CREDIT'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                <PlusCircle className="w-4 h-4" /> Credit
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('DEBIT')}
                className={`py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 ${
                  adjustType === 'DEBIT'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                <MinusCircle className="w-4 h-4" /> Debit
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Amount (Coins)</label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Audit Reason</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalPlayer(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-sm font-bold"
              >
                {busy ? 'Saving...' : 'Apply Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
