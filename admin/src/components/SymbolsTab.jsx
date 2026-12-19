import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminApi } from '../api/adminClient';

export default function SymbolsTab({ symbols, onRefresh, notify }) {
  const [drafts, setDrafts] = useState([]);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    setDrafts(symbols.map((s) => ({ ...s })));
  }, [symbols]);

  const totalWeight = drafts
    .filter((s) => s.active)
    .reduce((acc, s) => acc + Math.max(1, Number(s.weight) || 1), 0);

  const updateField = (id, field, value) => {
    setDrafts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleSave = async (sym) => {
    setSavingId(sym.id);
    try {
      await adminApi.updateSymbol(sym.id, {
        name: sym.name,
        description: sym.description,
        weight: Number(sym.weight),
        payout3: Number(sym.payout3),
        payout4: Number(sym.payout4),
        payout5: Number(sym.payout5),
        active: Boolean(sym.active),
      });
      notify(`Updated ${sym.name} (${sym.code})`, 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-pink-500/10 border border-pink-500/25 px-4 py-3 text-xs text-pink-200">
        Adjust symbol RNG weights and payline multipliers live in MongoDB. Changes immediately take effect on the 3D Slot Machine!
      </div>

      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/40">
            <tr>
              <th className="py-3 px-4">Candy Symbol</th>
              <th className="py-3 px-4">Tier</th>
              <th className="py-3 px-4">Weight</th>
              <th className="py-3 px-4">Drop %</th>
              <th className="py-3 px-4">3x Mult</th>
              <th className="py-3 px-4">4x Mult</th>
              <th className="py-3 px-4">5x Mult</th>
              <th className="py-3 px-4">Active</th>
              <th className="py-3 px-4 text-right">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {drafts.map((s) => {
              const prob =
                s.active && totalWeight > 0
                  ? ((Math.max(1, Number(s.weight) || 1) / totalWeight) * 100).toFixed(1)
                  : '0.0';
              return (
                <tr key={s.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: s.colorHex }}
                      />
                      <div>
                        <input
                          type="text"
                          value={s.name}
                          onChange={(e) => updateField(s.id, 'name', e.target.value)}
                          className="bg-transparent font-semibold text-white border-b border-transparent focus:border-pink-400 focus:outline-none"
                        />
                        <div className="text-[11px] text-slate-400">{s.code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-semibold">
                      {s.wild ? 'WILD' : s.scatter ? 'SCATTER' : s.jackpot ? 'JACKPOT' : s.tier}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      min="1"
                      value={s.weight}
                      onChange={(e) => updateField(s.id, 'weight', e.target.value)}
                      className="w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-white"
                    />
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-sky-300">{prob}%</td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={s.scatter}
                      value={s.payout3}
                      onChange={(e) => updateField(s.id, 'payout3', e.target.value)}
                      className="w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-white disabled:opacity-40"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={s.scatter}
                      value={s.payout4}
                      onChange={(e) => updateField(s.id, 'payout4', e.target.value)}
                      className="w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-white disabled:opacity-40"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={s.scatter}
                      value={s.payout5}
                      onChange={(e) => updateField(s.id, 'payout5', e.target.value)}
                      className="w-20 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-white disabled:opacity-40"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      checked={s.active}
                      onChange={(e) => updateField(s.id, 'active', e.target.checked)}
                      className="w-4 h-4 accent-pink-500 cursor-pointer"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleSave(s)}
                      disabled={savingId === s.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingId === s.id ? 'Saving...' : 'Save'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
