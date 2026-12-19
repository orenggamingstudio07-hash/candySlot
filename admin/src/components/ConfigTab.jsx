import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminApi } from '../api/adminClient';

export default function ConfigTab({ config, onRefresh, notify }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!config) return;
    setForm({
      ...config,
      betStepsCsv: (config.betSteps || [10, 25, 50, 100, 250, 500]).join(', '),
      cascadeMultipliersCsv: (config.cascadeMultipliers || [1, 2, 3, 5, 8, 10]).join(', '),
    });
  }, [config]);

  if (!form) return null;

  const parseNumCsv = (csv) =>
    csv
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateConfig({
        rtpTargetPercent: Number(form.rtpTargetPercent),
        minBet: Number(form.minBet),
        maxBet: Number(form.maxBet),
        betSteps: parseNumCsv(form.betStepsCsv),
        cascadeEnabled: Boolean(form.cascadeEnabled),
        cascadeMultipliers: parseNumCsv(form.cascadeMultipliersCsv),
        jackpotPool: Number(form.jackpotPool),
        jackpotSeedAmount: Number(form.jackpotSeedAmount),
        jackpotContributionRate: Number(form.jackpotContributionRate),
        freeSpinsFor3Scatter: Number(form.freeSpinsFor3Scatter),
        freeSpinsFor4Scatter: Number(form.freeSpinsFor4Scatter),
        freeSpinsFor5Scatter: Number(form.freeSpinsFor5Scatter),
        dailyBonusCoins: Number(form.dailyBonusCoins),
        maintenanceMode: Boolean(form.maintenanceMode),
        announcementBanner: form.announcementBanner,
      });
      notify('Game configuration saved to MongoDB!', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl">
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Target RTP (%)
          </label>
          <input
            type="number"
            step="0.1"
            value={form.rtpTargetPercent}
            onChange={(e) => setForm({ ...form, rtpTargetPercent: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Daily Bonus Coins
          </label>
          <input
            type="number"
            value={form.dailyBonusCoins}
            onChange={(e) => setForm({ ...form, dailyBonusCoins: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">Min Bet</label>
          <input
            type="number"
            value={form.minBet}
            onChange={(e) => setForm({ ...form, minBet: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">Max Bet</label>
          <input
            type="number"
            value={form.maxBet}
            onChange={(e) => setForm({ ...form, maxBet: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Bet Steps (comma-separated)
          </label>
          <input
            type="text"
            value={form.betStepsCsv}
            onChange={(e) => setForm({ ...form, betStepsCsv: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Current Jackpot Pool
          </label>
          <input
            type="number"
            step="0.01"
            value={form.jackpotPool}
            onChange={(e) => setForm({ ...form, jackpotPool: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-amber-300 font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Jackpot Seed Amount
          </label>
          <input
            type="number"
            value={form.jackpotSeedAmount}
            onChange={(e) => setForm({ ...form, jackpotSeedAmount: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Jackpot Contribution Rate (e.g. 0.03 = 3%)
          </label>
          <input
            type="number"
            step="0.005"
            value={form.jackpotContributionRate}
            onChange={(e) => setForm({ ...form, jackpotContributionRate: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Cascade Multipliers (comma-separated)
          </label>
          <input
            type="text"
            value={form.cascadeMultipliersCsv}
            onChange={(e) => setForm({ ...form, cascadeMultipliersCsv: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 md:col-span-2">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              3-Scatter Spins
            </label>
            <input
              type="number"
              value={form.freeSpinsFor3Scatter}
              onChange={(e) => setForm({ ...form, freeSpinsFor3Scatter: e.target.value })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              4-Scatter Spins
            </label>
            <input
              type="number"
              value={form.freeSpinsFor4Scatter}
              onChange={(e) => setForm({ ...form, freeSpinsFor4Scatter: e.target.value })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              5-Scatter Spins
            </label>
            <input
              type="number"
              value={form.freeSpinsFor5Scatter}
              onChange={(e) => setForm({ ...form, freeSpinsFor5Scatter: e.target.value })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            Frontend Announcement Banner
          </label>
          <input
            type="text"
            value={form.announcementBanner || ''}
            onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-white"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            id="cascadeEnabled"
            type="checkbox"
            checked={Boolean(form.cascadeEnabled)}
            onChange={(e) => setForm({ ...form, cascadeEnabled: e.target.checked })}
            className="w-4 h-4 accent-pink-500"
          />
          <label htmlFor="cascadeEnabled" className="text-sm font-semibold text-slate-200">
            Enable Candy Crush Cascades (Avalanche Reels)
          </label>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            id="maintenanceMode"
            type="checkbox"
            checked={Boolean(form.maintenanceMode)}
            onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            className="w-4 h-4 accent-amber-500"
          />
          <label htmlFor="maintenanceMode" className="text-sm font-semibold text-amber-300">
            Maintenance Mode (Pause Player Spins)
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold shadow-lg disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {saving ? 'Saving Configuration...' : 'Save Game Configuration'}
      </button>
    </form>
  );
}
