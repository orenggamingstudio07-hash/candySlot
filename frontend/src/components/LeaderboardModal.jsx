import React, { useEffect, useState } from 'react';
import { Trophy, X, Crown } from 'lucide-react';
import { api } from '../api/client';

export default function LeaderboardModal({ isOpen, onClose }) {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    api.getLeaderboard().then(setEntries).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="candy-card relative w-full max-w-lg max-h-[90dvh] flex flex-col rounded-3xl p-4 sm:p-6 text-white animate-jelly-pop">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl candy-btn-gold flex items-center justify-center text-amber-950">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-candy text-2xl font-bold text-amber-200">
              Candy Kingdom Champions
            </h2>
            <p className="text-xs text-pink-200/70">Top winners across Sugar Rush 3D</p>
          </div>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
          {entries.map((entry, idx) => (
            <div
              key={entry.username}
              className={`rounded-2xl px-4 py-3 flex items-center justify-between border ${
                idx === 0
                  ? 'bg-amber-400/20 border-amber-300/50'
                  : 'bg-black/35 border-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-pink-500/40 flex items-center justify-center font-candy font-bold">
                  {idx === 0 ? <Crown className="w-4 h-4 text-yellow-300" /> : `#${idx + 1}`}
                </div>
                <div>
                  <div className="font-bold text-white">{entry.username}</div>
                  <div className="text-xs text-pink-200/70">Level {entry.level}</div>
                </div>
              </div>
              <div className="font-candy text-lg font-bold text-yellow-300">
                {Math.round(entry.totalWon).toLocaleString()} Coins
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
