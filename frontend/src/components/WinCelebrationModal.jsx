import React, { useEffect, useState } from 'react';
import { Sparkles, Crown, Star, Gift, Check } from 'lucide-react';
import { soundFX } from '../utils/sound';

/**
 * Determine the celebration headline tier for a win summary.
 */
export function getWinHeadline(winData) {
  if (!winData) return 'SWEET!';
  if (winData.triggeredJackpot) return 'JACKPOT!';
  const bet = winData.betAmount || 25;
  if (winData.totalWin >= bet * 5) return 'DIVINE!';
  if (winData.totalWin >= bet * 2) return 'TASTY!';
  return 'SWEET!';
}

export default function WinCelebrationModal({
  winData,
  symbolMap = {},
  autoMode = false,
  onClose,
}) {
  const [phase, setPhase] = useState('sweet'); // 'sweet' -> 'amount'
  const [displayAmount, setDisplayAmount] = useState(0);

  useEffect(() => {
    if (!winData) return;
    setPhase('sweet');
    setDisplayAmount(0);

    const t1 = setTimeout(() => {
      setPhase('amount');
    }, 850);

    return () => clearTimeout(t1);
  }, [winData]);

  // Smooth rolling coin counter once phase === 'amount'
  useEffect(() => {
    if (!winData || phase !== 'amount') return;
    const target = Number(winData.totalWin || 0);
    const start = performance.now();
    const duration = 680;
    let raf = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      setDisplayAmount(target * ease);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [winData, phase]);

  // Auto-continue in Auto-Spin mode after showing the win card
  useEffect(() => {
    if (!winData || !autoMode || phase !== 'amount') return;
    const t = setTimeout(() => {
      onClose?.();
    }, 1800);
    return () => clearTimeout(t);
  }, [winData, autoMode, phase, onClose]);

  // Keyboard Enter/Space to press OK quickly
  useEffect(() => {
    if (!winData || phase !== 'amount') return;
    const onKey = (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        soundFX.playClick();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [winData, phase, onClose]);

  if (!winData) return null;

  const headline = getWinHeadline(winData);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
      {/* Stage 1: Giant "SWEET!" Burst in Center of Screen */}
      {phase === 'sweet' && (
        <div className="relative flex flex-col items-center justify-center animate-jelly-pop select-none">
          <div className="absolute w-72 h-72 rounded-full bg-gradient-to-r from-pink-500/45 via-yellow-300/45 to-sky-400/45 blur-3xl animate-pulse" />
          <div className="relative flex items-center gap-3 mb-1">
            <Star className="w-9 h-9 text-yellow-300 fill-yellow-300 animate-spin" />
            <Sparkles className="w-10 h-10 text-pink-200 animate-bounce" />
            <Star className="w-9 h-9 text-yellow-300 fill-yellow-300 animate-spin" />
          </div>
          <div className="relative font-candy text-6xl sm:text-8xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-pink-300 to-rose-500 drop-shadow-[0_8px_0_rgba(88,16,62,0.95)]">
            {headline}
          </div>
        </div>
      )}

      {/* Stage 2: Attractive Candy Victory Card with Coin Count-Up & OK Button */}
      {phase === 'amount' && (
        <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar pt-6 pb-2 animate-jelly-pop">
          <div className="relative">
            {/* Glowing Sunburst Aura */}
            <div className="pointer-events-none absolute inset-0 rounded-[2.5rem] bg-gradient-to-r from-pink-500/35 via-yellow-300/35 to-emerald-400/35 blur-2xl" />

            <div className="candy-card relative overflow-visible rounded-[2rem] border-[3px] border-yellow-300 px-4 sm:px-6 pt-7 sm:pt-8 pb-5 sm:pb-6 text-center shadow-2xl">
            {/* Top Ribbon Banner */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-500 border-2 border-yellow-200 px-6 py-1.5 shadow-xl flex items-center gap-2 whitespace-nowrap">
              {winData.triggeredJackpot ? (
                <Crown className="w-5 h-5 text-yellow-200" />
              ) : (
                <Sparkles className="w-4 h-4 text-yellow-200" />
              )}
              <span className="font-candy text-xl font-bold text-white tracking-wide drop-shadow">
                {headline} WIN!
              </span>
            </div>

            {/* Coin Reward Display */}
            <div className="mt-2 rounded-2xl bg-purple-950/75 border border-yellow-300/40 py-4 px-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-pink-200/80">
                You Won
              </div>
              <div className="font-candy text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 drop-shadow-[0_3px_0_rgba(120,53,15,0.9)] mt-1">
                +{displayAmount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="font-candy text-sm font-bold text-emerald-300 tracking-wider mt-0.5">
                COINS
              </div>
            </div>

            {/* Winning Paylines / Bonus Badges */}
            {(winData.winningLines?.length > 0 ||
              winData.triggeredFreeSpins > 0 ||
              winData.leveledUp) && (
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {winData.winningLines?.slice(0, 4).map((wl, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-black/35 border border-pink-300/40 px-2.5 py-0.5 text-[11px] font-bold text-pink-100"
                  >
                    Line #{wl.paylineIndex + 1}: {wl.matchCount}×{' '}
                    {symbolMap[wl.symbolCode]?.name || wl.symbolCode} (+{wl.payout.toFixed(0)})
                  </span>
                ))}
                {winData.triggeredFreeSpins > 0 && (
                  <span className="rounded-full bg-sky-500/30 border border-sky-300 px-3 py-0.5 text-[11px] font-bold text-sky-100 flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5" /> +{winData.triggeredFreeSpins} Free Spins!
                  </span>
                )}
                {winData.leveledUp && (
                  <span className="rounded-full bg-amber-400/25 border border-yellow-300 px-3 py-0.5 text-[11px] font-bold text-yellow-200">
                    Level {winData.newLevel} (+{winData.levelUpBonus} Coins!)
                  </span>
                )}
              </div>
            )}

            {/* Big Glossy OK Button */}
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                onClose?.();
              }}
              className="mt-5 w-full candy-btn-green rounded-full py-3 font-candy text-2xl font-bold text-white flex items-center justify-center gap-2 tracking-wide"
            >
              <Check className="w-6 h-6 stroke-[3]" />
              OK
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
