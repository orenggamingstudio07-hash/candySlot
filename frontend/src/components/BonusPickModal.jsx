import React, { useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../api/client';
import { soundFX } from '../utils/sound';

const BOX_THEMES = [
  'from-pink-400 to-rose-600 border-pink-200',
  'from-sky-400 to-blue-600 border-sky-200',
  'from-amber-300 to-orange-500 border-amber-100',
  'from-emerald-400 to-green-600 border-emerald-200',
  'from-purple-400 to-violet-700 border-purple-200',
  'from-yellow-300 to-amber-500 border-yellow-100',
];

export default function BonusPickModal({ isOpen, onClose, bonusPicksAvailable, onUserUpdate }) {
  const [picking, setPicking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handlePick = async (idx) => {
    if (picking || result) return;
    setError('');
    setPicking(true);
    try {
      const res = await api.pickBonusBox(idx);
      setResult(res);
      onUserUpdate(res.user);
      soundFX.playWinFanfare(res.prizeCoins >= 750);
      confetti({
        particleCount: 80,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#ff4d8d', '#fde047', '#38bdf8', '#4ade80'],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setPicking(false);
    }
  };

  const resetAndClose = () => {
    setResult(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="candy-card relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl p-4 sm:p-6 text-white animate-jelly-pop">
        <button
          onClick={resetAndClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/40 px-4 py-1 text-amber-200 text-xs font-bold mb-2">
            <Sparkles className="w-4 h-4" />
            CANDY MYSTERY CHESTS ({bonusPicksAvailable} LEFT)
          </div>
          <h2 className="font-candy text-3xl font-bold text-pink-200 text-candy-stroke">
            Pick a Sugar Gift Box!
          </h2>
          <p className="text-sm text-pink-100/80 mt-1">
            Win up to 2,500 Coins + Extra Free Spins hidden inside!
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/25 border border-rose-400/50 px-3 py-2 text-sm text-rose-100 text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mb-5">
          {BOX_THEMES.map((theme, idx) => {
            const isChosen = result?.chosenIndex === idx;
            const revealedPrize = result?.allBoxPrizes?.[idx];
            return (
              <button
                key={idx}
                disabled={picking || Boolean(result) || bonusPicksAvailable <= 0}
                onClick={() => handlePick(idx)}
                className={`relative h-28 rounded-2xl border-2 bg-gradient-to-b ${theme} flex flex-col items-center justify-center shadow-lg transition-all ${
                  !result
                    ? 'hover:scale-105 active:scale-95 cursor-pointer'
                    : isChosen
                    ? 'scale-105 ring-4 ring-yellow-300'
                    : 'opacity-65 scale-95'
                }`}
              >
                {!result ? (
                  <>
                    <Gift className="w-10 h-10 text-white drop-shadow mb-1 animate-float-slow" />
                    <span className="font-candy text-xs font-bold uppercase tracking-wider text-white/95">
                      Box #{idx + 1}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-candy text-xl font-bold text-white drop-shadow">
                      +{revealedPrize}
                    </span>
                    <span className="text-[11px] font-extrabold uppercase text-white/90">
                      {isChosen ? 'YOUR WIN!' : 'Coins'}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {result && (
          <div className="rounded-2xl bg-emerald-500/20 border border-emerald-300/40 p-4 text-center">
            <p className="font-candy text-2xl font-bold text-emerald-200">
              Sweet! You won +{result.prizeCoins} Coins
              {result.bonusFreeSpins > 0 ? ` & +${result.bonusFreeSpins} Free Spins!` : '!'}
            </p>
            <div className="mt-3 flex justify-center gap-3">
              {result.user.bonusPicksAvailable > 0 && (
                <button
                  onClick={() => setResult(null)}
                  className="candy-btn-gold text-amber-950 font-candy font-bold px-5 py-2 rounded-xl"
                >
                  Pick Another ({result.user.bonusPicksAvailable} left)
                </button>
              )}
              <button
                onClick={resetAndClose}
                className="candy-btn-pink text-white font-candy font-bold px-5 py-2 rounded-xl"
              >
                Back to 3D Reels
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
