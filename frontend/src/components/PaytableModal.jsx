import React, { useState } from 'react';
import { X, Star, Zap, Crown, ShieldCheck, BookOpen, Grid } from 'lucide-react';

function CandyBadgeIcon({ sym }) {
  if (sym.code === 'LEMON_GEM') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-6 h-8 rounded-b-full rounded-t-[55%] border border-white/60 shadow"
          style={{
            background:
              'repeating-linear-gradient(180deg, #facc15 0px, #facc15 5px, #ffffff 5px, #ffffff 8px)',
          }}
        />
      </div>
    );
  }
  if (sym.code === 'APPLE_RING') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-7 h-7 rounded-lg border border-white/60 shadow"
          style={{
            background:
              'repeating-linear-gradient(180deg, #16a34a 0px, #16a34a 5px, #ffffff 5px, #ffffff 8px)',
          }}
        />
      </div>
    );
  }
  if (sym.code === 'BLUEBERRY_ORB') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-7 h-7 rounded-full border border-white/60 shadow"
          style={{
            background:
              'repeating-linear-gradient(180deg, #0284c7 0px, #0284c7 5px, #ffffff 5px, #ffffff 8px)',
          }}
        />
      </div>
    );
  }
  if (sym.code === 'ORANGE_STAR') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-6 h-8 rounded-full border border-white/60 shadow"
          style={{
            background:
              'repeating-linear-gradient(180deg, #f97316 0px, #f97316 5px, #ffffff 5px, #ffffff 8px)',
          }}
        />
      </div>
    );
  }
  if (sym.code === 'GRAPE_BEAR') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-7 h-7 rounded-xl border border-white/60 shadow"
          style={{
            background:
              'repeating-linear-gradient(90deg, #9333ea 0px, #9333ea 5px, #ffffff 5px, #ffffff 8px)',
          }}
        />
      </div>
    );
  }
  if (sym.code === 'STRAWBERRY_HEART') {
    return (
      <div className="w-11 h-11 rounded-xl bg-purple-950/80 border border-white/25 flex items-center justify-center shrink-0">
        <div
          className="w-4 h-7 rounded-full rotate-24 border border-white/60 shadow"
          style={{
            transform: 'rotate(24deg)',
            background:
              'repeating-linear-gradient(180deg, #dc2626 0px, #dc2626 4px, #ffffff 4px, #ffffff 7px)',
          }}
        />
      </div>
    );
  }
  if (sym.wild) {
    return (
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-red-800 border-2 border-pink-200 flex items-center justify-center font-candy font-bold text-xs text-white shadow shrink-0">
        WILD
      </div>
    );
  }
  if (sym.scatter) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#451a03] border-2 border-pink-300 flex items-center justify-center shrink-0 relative">
        <span className="w-2 h-2 rounded-full bg-yellow-300 absolute top-2 left-2" />
        <span className="w-2 h-2 rounded-full bg-pink-400 absolute top-2.5 right-2" />
        <span className="w-2 h-2 rounded-full bg-sky-400 absolute bottom-2 left-3" />
        <span className="w-2 h-2 rounded-full bg-emerald-400 absolute bottom-2.5 right-2.5" />
      </div>
    );
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-300 via-amber-500 to-amber-700 border-2 border-yellow-100 flex items-center justify-center font-candy font-bold text-xs text-amber-950 shadow shrink-0">
      JP
    </div>
  );
}

export default function PaytableModal({
  isOpen,
  onClose,
  symbols = [],
  paylines = [],
  config,
  betAmount = 25,
}) {
  const [tab, setTab] = useState('paytable');

  if (!isOpen) return null;

  const lineCount = paylines.length || 50;
  const lineBet = betAmount / lineCount;
  const formatCoins = (mult) =>
    (lineBet * mult).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="candy-card relative w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-3xl p-4 sm:p-6 text-white animate-jelly-pop">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header + Tabs */}
        <div className="mb-4 pr-10">
          <h2 className="font-candy text-2xl sm:text-3xl font-bold text-pink-200 text-candy-stroke">
            Official Casino Slot Rules & Paytable
          </h2>
          <p className="text-xs sm:text-sm text-pink-100/80 mt-0.5">
            5×3 Video Slot • <strong>{lineCount} Fixed Paylines</strong> • Current Bet:{' '}
            <strong className="text-yellow-300">{betAmount} Coins</strong> (Line Bet:{' '}
            <strong className="text-emerald-300">{lineBet.toFixed(2)}</strong>)
          </p>

          <div className="flex flex-wrap gap-2 mt-3">
            {[
              { id: 'paytable', label: 'Paytable & Payouts', icon: Crown },
              { id: 'paylines', label: `${lineCount} Active Paylines`, icon: Grid },
              { id: 'rules', label: 'Game Rules & RTP', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                    tab === t.id
                      ? 'bg-pink-500 text-white shadow'
                      : 'bg-black/30 text-pink-200/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pr-1 space-y-4">
          {tab === 'paytable' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-rose-500/15 border border-rose-300/30 p-3">
                  <div className="flex items-center gap-1.5 font-candy text-rose-200 font-bold text-sm mb-1">
                    <Zap className="w-4 h-4 text-yellow-300" />
                    Red Wrapped Candy
                  </div>
                  <p className="text-xs text-pink-100/80">
                    High-value Ruby Wrapped Candy! Match 3, 4, or 5 identical Ruby Wrapped Candies left-to-right for huge payouts.
                  </p>
                </div>

                <div className="rounded-2xl bg-sky-500/15 border border-sky-300/30 p-3">
                  <div className="flex items-center gap-1.5 font-candy text-sky-200 font-bold text-sm mb-1">
                    <Star className="w-4 h-4 text-pink-300" />
                    SCATTER (Color Bomb)
                  </div>
                  <p className="text-xs text-pink-100/80">
                    3 / 4 / 5 anywhere award{' '}
                    <strong className="text-sky-200">
                      {config?.freeSpinsFor3Scatter || 8} / {config?.freeSpinsFor4Scatter || 12} /{' '}
                      {config?.freeSpinsFor5Scatter || 20} Free Spins
                    </strong>{' '}
                    + <strong>2× / 10× / 50× Total Bet</strong> + Mystery Box!
                  </p>
                </div>

                <div className="rounded-2xl bg-amber-500/15 border border-amber-300/30 p-3">
                  <div className="flex items-center gap-1.5 font-candy text-amber-200 font-bold text-sm mb-1">
                    <Crown className="w-4 h-4 text-amber-300" />
                    PROGRESSIVE JACKPOT
                  </div>
                  <p className="text-xs text-pink-100/80">
                    5 Gold Wrapped Candies on any active payline win{' '}
                    <strong className="text-amber-300">
                      {Math.round(config?.jackpotPool || 25000).toLocaleString()} Coins
                    </strong>
                    !
                  </p>
                </div>
              </div>

              {/* Symbol Payout Grid with Live Coin Values */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {symbols.map((sym) => (
                  <div
                    key={sym.code}
                    className="rounded-2xl bg-black/35 border border-white/15 p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <CandyBadgeIcon sym={sym} />
                      <div>
                        <div className="font-candy font-bold text-base text-white">{sym.name}</div>
                        <div className="text-[10px] uppercase tracking-wider text-pink-200/75 font-bold">
                          {sym.wild
                            ? 'High-Tier Ruby Candy'
                            : sym.scatter
                            ? 'Scatter Bonus (Anywhere)'
                            : sym.jackpot
                            ? 'Progressive Jackpot'
                            : `${sym.tier} Tier Candy`}
                        </div>
                      </div>
                    </div>

                    {!sym.scatter ? (
                      <div className="grid grid-cols-3 gap-1.5 text-center text-xs bg-white/5 rounded-xl p-2">
                        {[
                          { label: '3 Match', mult: sym.payout3, isJp: false },
                          { label: '4 Match', mult: sym.payout4, isJp: false },
                          { label: '5 Match', mult: sym.payout5, isJp: sym.jackpot },
                        ].map((row) => (
                          <div key={row.label} className="rounded-lg bg-black/25 py-1 px-1">
                            <div className="text-[10px] text-pink-200/70">{row.label}</div>
                            {row.isJp ? (
                              <div className="font-candy font-bold text-amber-300 text-xs mt-0.5">
                                JACKPOT
                              </div>
                            ) : (
                              <>
                                <div className="font-candy font-bold text-yellow-300 text-sm">
                                  {formatCoins(row.mult)}
                                </div>
                                <div className="text-[10px] text-emerald-300/80">
                                  ({row.mult}× line)
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs bg-pink-500/20 border border-pink-400/30 rounded-xl p-2 text-center">
                        <div className="font-bold text-pink-100">
                          3 = {(betAmount * 2).toLocaleString()} • 4 ={' '}
                          {(betAmount * 10).toLocaleString()} • 5 ={' '}
                          {(betAmount * 50).toLocaleString()} Coins
                        </div>
                        <div className="text-[10px] text-sky-200 mt-0.5">
                          + {config?.freeSpinsFor3Scatter || 8}/{config?.freeSpinsFor4Scatter || 12}/
                          {config?.freeSpinsFor5Scatter || 20} Free Spins & Mystery Pick
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'paylines' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-black/35 border border-pink-300/25 p-4 text-xs text-pink-100/90 space-y-1.5">
                <div className="font-candy text-sm text-yellow-300">How Paylines Pay</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    All <strong>{lineCount} paylines</strong> are always active. Your{' '}
                    <strong>Line Bet = Total Bet ÷ {lineCount}</strong> ({lineBet.toFixed(2)} Coins at current bet).
                  </li>
                  <li>
                    Only <strong>identical matching candies</strong> form a winning line (no mixed-candy matches).
                  </li>
                  <li>
                    Line wins must start on the <strong>leftmost reel (Reel 1)</strong> and run continuously across adjacent reels (max 1 row step up or down).
                  </li>
                  <li>
                    Only the <strong>highest win per payline</strong> is awarded; wins across different paylines are added together.
                  </li>
                  <li>
                    Scatter (<strong>Color Bomb</strong>) wins pay anywhere on the 5×3 grid regardless of paylines.
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-2">
                {paylines.map((line, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-black/40 border border-white/10 p-2 text-center"
                  >
                    <div className="text-[10px] text-yellow-200 font-bold mb-1">Line #{idx + 1}</div>
                    <div className="grid grid-cols-5 gap-0.5">
                      {[0, 1, 2].map((r) =>
                        [0, 1, 2, 3, 4].map((c) => (
                          <div
                            key={`${r}-${c}`}
                            className={`h-2 rounded-sm ${
                              line[c] === r ? 'bg-pink-400 shadow-sm shadow-pink-400' : 'bg-white/10'
                            }`}
                          />
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'rules' && (
            <div className="space-y-3 text-xs sm:text-sm text-pink-100/90">
              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-2">
                <h3 className="font-candy text-base text-yellow-300">1. Wagering & Free Spins</h3>
                <p>
                  Select your Total Bet between <strong>{config?.minBet || 10}</strong> and{' '}
                  <strong>{config?.maxBet || 500} Coins</strong> across <strong>{lineCount} fixed paylines</strong>.
                  When Free Spins are available, each spin plays at your selected bet without deducting coins from your wallet.
                </p>
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-2">
                <h3 className="font-candy text-base text-yellow-300">2. Exact Match & Scatter Rules</h3>
                <p>
                  Line wins require <strong>3, 4, or 5 identical candies</strong> starting on Reel 1 along any of the {lineCount} continuous paylines.{' '}
                  <strong>Scatter (Color Bomb)</strong> does not need to align on a payline—landing 3, 4, or 5 anywhere awards instant Total Bet multipliers, Free Spins, and 1 Mystery Box Pick.
                </p>
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-2">
                <h3 className="font-candy text-base text-yellow-300">3. Progressive Candy Jackpot</h3>
                <p>
                  <strong>{((config?.jackpotContributionRate || 0.03) * 100).toFixed(1)}%</strong> of every paid wager is added to the Progressive Jackpot Pool.
                  Landing <strong>5 Gold Wrapped Candies</strong> on any active payline awards 100% of the Jackpot Pool and resets it to{' '}
                  <strong>{Math.round(config?.jackpotSeedAmount || 25000).toLocaleString()} Coins</strong>.
                </p>
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-2">
                <h3 className="font-candy text-base text-yellow-300">4. Sugar Meter & Boosters</h3>
                <p>
                  Every spin charges the Sugar Meter (+15%). At <strong>60%</strong> you can activate <strong>2X Boost</strong> (doubles line payouts for 1 spin). At <strong>100%</strong> you can activate <strong>Color Bomb</strong> (injects 2 Wilds + 1 Scatter for 1 spin).
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-300/30 p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-candy text-sm text-emerald-200">
                    Fairness, RTP & Casino Disclaimer
                  </div>
                  <p className="text-xs text-emerald-100/80 mt-0.5">
                    Every spin outcome is generated server-side in Spring Boot using cryptographic <code>SecureRandom</code> and audited in MongoDB. Theoretical Target RTP: <strong>{config?.rtpTargetPercent || 96.2}%</strong>. Malfunction voids all pays and plays.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
