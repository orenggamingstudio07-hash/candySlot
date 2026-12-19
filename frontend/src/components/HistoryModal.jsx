import React, { useEffect, useState } from 'react';
import { X, History, Wallet } from 'lucide-react';
import { api } from '../api/client';

export default function HistoryModal({ isOpen, onClose }) {
  const [tab, setTab] = useState('spins');
  const [spins, setSpins] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    Promise.all([api.getHistory(), api.getTransactions()])
      .then(([s, t]) => {
        setSpins(s);
        setTransactions(t);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="candy-card relative w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-3xl p-4 sm:p-6 text-white animate-jelly-pop">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-candy text-2xl font-bold text-pink-200 mb-4">
          My Sugar Spin Log & Wallet
        </h2>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab('spins')}
            className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 ${
              tab === 'spins' ? 'bg-pink-500 text-white' : 'bg-black/30 text-pink-200/70'
            }`}
          >
            <History className="w-4 h-4" /> Recent Spins
          </button>
          <button
            onClick={() => setTab('wallet')}
            className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 ${
              tab === 'wallet' ? 'bg-pink-500 text-white' : 'bg-black/30 text-pink-200/70'
            }`}
          >
            <Wallet className="w-4 h-4" /> Wallet Ledger
          </button>
        </div>

        <div className="overflow-y-auto flex-1 space-y-2 pr-1">
          {loading && <p className="text-center text-pink-200/70 py-8">Loading records...</p>}

          {!loading && tab === 'spins' && spins.length === 0 && (
            <p className="text-center text-pink-200/70 py-8">No spins yet. Pull the 3D lever!</p>
          )}

          {!loading &&
            tab === 'spins' &&
            spins.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-black/35 border border-white/10 px-4 py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>Bet: {s.betAmount}</span>
                    {s.freeSpinUsed && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/30 text-sky-200">
                        FREE SPIN
                      </span>
                    )}
                    {s.boosterUsed !== 'NONE' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-200">
                        {s.boosterUsed}
                      </span>
                    )}
                    <span className="text-xs text-pink-200/60">
                      ({s.cascades?.length || 1} cascade{(s.cascades?.length || 1) > 1 ? 's' : ''})
                    </span>
                  </div>
                  <div className="text-xs text-pink-200/50">
                    {new Date(s.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`font-candy text-lg font-bold ${
                      s.totalWin > 0 ? 'text-emerald-300' : 'text-pink-200/50'
                    }`}
                  >
                    {s.totalWin > 0 ? `+${s.totalWin.toFixed(2)}` : '0.00'}
                  </div>
                  <div className="text-[11px] text-pink-200/60">
                    Bal: {s.balanceAfter?.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}

          {!loading &&
            tab === 'wallet' &&
            transactions.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl bg-black/35 border border-white/10 px-4 py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <div className="font-bold text-white">{t.description}</div>
                  <div className="text-xs text-pink-200/60">
                    {t.type} • {new Date(t.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`font-candy font-bold ${
                      t.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {t.amount >= 0 ? `+${t.amount.toFixed(2)}` : t.amount.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-pink-200/60">
                    Bal: {t.balanceAfter?.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
