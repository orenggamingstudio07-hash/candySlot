import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Trophy,
  BookOpen,
  History,
  Gift,
  Zap,
  Flame,
  Bomb,
  Camera,
  LogOut,
  User as UserIcon,
  Crown,
  Play,
  Square,
  Plus,
  Minus,
  Menu,
  X,
  HelpCircle,
  Music,
} from 'lucide-react';
import { api, getToken, setToken } from './api/client';
import { soundFX } from './utils/sound';
import CandySlot3DCanvas from './components/CandySlot3DCanvas';
import CandyHostess from './components/CandyHostess';
import InteractiveCandyBg from './components/InteractiveCandyBg';
import AuthModal from './components/AuthModal';
import BonusPickModal from './components/BonusPickModal';
import PaytableModal from './components/PaytableModal';
import HistoryModal from './components/HistoryModal';
import LeaderboardModal from './components/LeaderboardModal';
import WinCelebrationModal, { getWinHeadline } from './components/WinCelebrationModal';

const WIN_VOICE_BY_HEADLINE = {
  'DIVINE!': 'divine',
  'TASTY!': 'tasty',
};

function getKingdomStage(level = 1) {
  if (level >= 10) return 'Sugar Summit';
  if (level >= 7) return 'Peppermint Palace';
  if (level >= 5) return 'Chocolate Mountains';
  if (level >= 3) return 'Lemonade Lake';
  return 'Candy Town';
}

export default function App() {
  const [gameMeta, setGameMeta] = useState(null);
  const [user, setUser] = useState(null);
  const [jackpotPool, setJackpotPool] = useState(25000);
  const [betAmount, setBetAmount] = useState(25);
  const [booster, setBooster] = useState('NONE');
  const [turbo, setTurbo] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('arcade');
  const [menuOpen, setMenuOpen] = useState(false);

  const [isSpinning, setIsSpinning] = useState(false);
  const [spinSequence, setSpinSequence] = useState(null);
  const [autoSpinsLeft, setAutoSpinsLeft] = useState(0);

  const [callout, setCallout] = useState(null);
  const [lastSpinSummary, setLastSpinSummary] = useState(null);
  const [hoveredSymbolCode, setHoveredSymbolCode] = useState(null);
  const [highlightedPaylineIndex, setHighlightedPaylineIndex] = useState(null);
  const [winModalData, setWinModalData] = useState(null);
  const [toast, setToast] = useState(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [bonusOpen, setBonusOpen] = useState(false);
  const [paytableOpen, setPaytableOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const pendingResponseRef = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadConfig = useCallback(async () => {
    try {
      const data = await api.getConfig();
      setGameMeta(data);
      if (data.config?.jackpotPool != null) {
        setJackpotPool(data.config.jackpotPool);
      }
      if (data.config?.betSteps?.length) {
        setBetAmount((prev) =>
          data.config.betSteps.includes(prev) ? prev : data.config.betSteps[1] || data.config.minBet
        );
      }
    } catch {
      // Backend may still be starting
    }
  }, []);

  useEffect(() => {
    loadConfig();
    const token = getToken();
    if (token) {
      api
        .me()
        .then(setUser)
        .catch(() => {
          setToken(null);
          setUser(null);
        });
    }
  }, [loadConfig]);

  useEffect(() => {
    const id = setInterval(() => {
      api
        .getConfig()
        .then((data) => {
          setGameMeta(data);
          if (data.config?.jackpotPool != null) {
            setJackpotPool(data.config.jackpotPool);
          }
        })
        .catch(() => {});
    }, 12000);
    return () => clearInterval(id);
  }, []);

  const symbolMap = useMemo(() => {
    const map = {};
    (gameMeta?.symbols || []).forEach((s) => {
      map[s.code] = s;
    });
    return map;
  }, [gameMeta]);

  const betSteps = gameMeta?.config?.betSteps || [10, 25, 50, 100, 250, 500];

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.setMuted(next);
    if (!next) soundFX.playClick();
  };

  const handleToggleMusic = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    soundFX.setMusicMuted(next);
    soundFX.playClick();
  };

  const handleSpin = useCallback(async () => {
    if (isSpinning) return;
    if (!user) {
      soundFX.stopSpinLoop();
      soundFX.playClick();
      setAuthOpen(true);
      return;
    }

    setIsSpinning(true);
    setCallout(null);
    setLastSpinSummary(null);
    setWinModalData(null);
    setHighlightedPaylineIndex(null);
    soundFX.playLeverPull();

    try {
      const res = await api.spin({ betAmount, booster });
      pendingResponseRef.current = res;
      if (booster !== 'NONE') {
        setBooster('NONE');
      }
      setSpinSequence({
        id: res.spinRecord.id || Date.now(),
        cascades: res.spinRecord.cascades,
        turbo,
      });
    } catch (err) {
      soundFX.stopSpinLoop();
      setIsSpinning(false);
      setAutoSpinsLeft(0);
      showToast(err.message, 'error');
    }
  }, [isSpinning, user, betAmount, booster, turbo, showToast]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.code === 'Space' &&
        !winModalData &&
        !authOpen &&
        !bonusOpen &&
        !paytableOpen &&
        !historyOpen &&
        !leaderboardOpen
      ) {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSpin, winModalData, authOpen, bonusOpen, paytableOpen, historyOpen, leaderboardOpen]);

  const handleStepAnnouncement = useCallback((step) => {
    if (!step || step.stepWin <= 0) return;
    setCallout({
      text: step.callout || 'Sweet!',
      multiplier: step.multiplier,
      stepWin: step.stepWin,
      id: Date.now(),
    });
  }, []);

  const handleSequenceComplete = useCallback(() => {
    const res = pendingResponseRef.current;
    pendingResponseRef.current = null;
    setIsSpinning(false);
    setCallout(null);

    if (!res) return;
    setUser(res.user);
    setJackpotPool(res.jackpotPool);

    const sr = res.spinRecord;
    const step0 = sr.cascades?.[0];
    const summary = {
      totalWin: sr.totalWin,
      betAmount: sr.betAmount,
      triggeredFreeSpins: sr.triggeredFreeSpins,
      triggeredJackpot: sr.triggeredJackpot,
      jackpotWonAmount: sr.jackpotWonAmount,
      leveledUp: res.leveledUp,
      newLevel: res.newLevel,
      levelUpBonus: res.levelUpBonus,
      winningLines: step0?.winningLines || [],
      scatterCount: sr.scatterCount || 0,
    };
    setLastSpinSummary(summary);
    if (sr.totalWin > 0) {
      setWinModalData(summary);
    }

    const winVoice = WIN_VOICE_BY_HEADLINE[getWinHeadline(summary)] || 'sweet';

    if (sr.triggeredJackpot) {
      soundFX.playJackpot();
      confetti({ particleCount: 160, spread: 110, origin: { y: 0.55 } });
      showToast(`CANDY JACKPOT! Won ${sr.jackpotWonAmount.toLocaleString()} Coins!`, 'success');
      setAutoSpinsLeft(0);
    } else if (sr.totalWin >= sr.betAmount * 3 || sr.triggeredFreeSpins > 0) {
      soundFX.playWinFanfare(true, winVoice);
      confetti({
        particleCount: 90,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#ff4d8d', '#fde047', '#38bdf8', '#4ade80'],
      });
    } else if (sr.totalWin > 0) {
      soundFX.playWinFanfare(false, winVoice);
    }

    if (sr.triggeredFreeSpins > 0) {
      showToast(
        `Color Bomb Scatter! +${sr.triggeredFreeSpins} Free Spins & +1 Mystery Box!`,
        'success'
      );
    } else if (res.leveledUp) {
      showToast(
        `Level Up! Reached Level ${res.newLevel} (${getKingdomStage(res.newLevel)}) +${res.levelUpBonus} Coins!`,
        'success'
      );
    }
  }, [showToast]);

  useEffect(() => {
    if (!isSpinning && !winModalData && autoSpinsLeft > 0 && user) {
      const timer = setTimeout(() => {
        setAutoSpinsLeft((n) => Math.max(0, n - 1));
        handleSpin();
      }, turbo ? 350 : 750);
      return () => clearTimeout(timer);
    }
  }, [isSpinning, winModalData, autoSpinsLeft, user, turbo, handleSpin]);

  const handleDailyBonus = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    soundFX.playBonusPop();
    try {
      const res = await api.claimDailyBonus();
      setUser(res.user);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.3 } });
      showToast(`Claimed +${res.coinsAwarded} Coins & +2 Free Spins!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setAutoSpinsLeft(0);
    setBooster('NONE');
    setMenuOpen(false);
    showToast('Signed out cleanly.', 'info');
  };

  const adjustBet = (dir) => {
    soundFX.playClick();
    const idx = betSteps.indexOf(betAmount);
    if (idx === -1) {
      setBetAmount(betSteps[0]);
      return;
    }
    const nextIdx = Math.max(0, Math.min(betSteps.length - 1, idx + dir));
    setBetAmount(betSteps[nextIdx]);
  };

  const hoveredSym = hoveredSymbolCode ? symbolMap[hoveredSymbolCode] : null;
  const sugarPct = user ? user.sugarCharge : 0;

  return (
    <div className="min-h-[100dvh] h-[100dvh] flex flex-col justify-between relative overflow-hidden">
      {/* Interactive Parallax Candy Kingdom World */}
      <InteractiveCandyBg
        isSpinning={isSpinning}
        isWinCelebrate={Boolean(callout) || (!isSpinning && lastSpinSummary?.totalWin > 0)}
        onLuckyBlessing={() => {
          confetti({
            particleCount: 28,
            spread: 55,
            origin: { x: 0.88, y: 0.75 },
            colors: ['#fde047', '#ff4d8d', '#4ade80'],
          });
          showToast('Good Luck! May the Golden Bells align!', 'success');
        }}
      />

      {/* Top HUD matching exact Reference Image Layout */}
      <header className="relative z-30 px-2 sm:px-5 pt-2 flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
        {/* Top-Left: Gold Coin Pill + Green Plus Button + Jackpot/FreeSpin Pill */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
          <div className="candy-purple-pill rounded-full pl-1 pr-1 py-0.5 flex items-center gap-1.5 sm:gap-2">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-600 border-2 border-yellow-100 flex items-center justify-center font-candy font-bold text-xs sm:text-sm text-amber-950 shadow">
              $
            </div>
            <span className="font-candy text-sm sm:text-lg font-bold text-white tracking-wide px-0.5 sm:px-1 min-w-[46px] sm:min-w-[60px] text-center">
              {user
                ? user.balance.toLocaleString(undefined, { maximumFractionDigits: 0 })
                : '5,000'}
            </span>
            <button
              onClick={user ? handleDailyBonus : () => setAuthOpen(true)}
              title={
                user
                  ? user.dailyBonusAvailable
                    ? 'Claim Daily Sugar Bonus!'
                    : 'Daily Bonus claimed'
                  : 'Login to play & claim coins'
              }
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-emerald-300 to-green-600 border-2 border-green-100 flex items-center justify-center text-white shadow hover:brightness-110 active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
            </button>
          </div>

          {/* Compact Jackpot & Free Spins Pill */}
          <div className="flex candy-purple-pill rounded-full px-2 sm:px-3 py-1 items-center gap-1 sm:gap-1.5">
            <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-yellow-300 shrink-0" />
            <span className="hidden sm:inline text-[10px] font-extrabold uppercase text-pink-200">Jackpot</span>
            <span className="font-candy text-[11px] sm:text-xs font-bold text-yellow-300 whitespace-nowrap">
              {Math.round(jackpotPool).toLocaleString()}
            </span>
          </div>

          {user?.freeSpinsRemaining > 0 && (
            <div className="rounded-full bg-gradient-to-r from-pink-500 to-rose-500 border-2 border-pink-100 px-2 sm:px-2.5 py-0.5 font-candy text-[10px] sm:text-[11px] font-bold text-white shadow-lg animate-pulse whitespace-nowrap">
              {user.freeSpinsRemaining} FREE
            </div>
          )}
        </div>

        {/* Top-Right: User Badge + Hamburger Menu Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 relative pointer-events-auto shrink-0">
          {!user ? (
            <button
              onClick={() => {
                soundFX.playClick();
                setAuthOpen(true);
              }}
              className="candy-btn-pink rounded-full px-2.5 sm:px-3.5 py-1 font-candy text-[11px] sm:text-xs font-bold text-white whitespace-nowrap"
            >
              Login
            </button>
          ) : (
            <div className="hidden sm:flex candy-purple-pill rounded-full px-3 py-1 items-center gap-1.5 text-[11px] font-bold">
              <UserIcon className="w-3.5 h-3.5 text-pink-200" />
              <span>{user.username}</span>
              <span className="text-yellow-300">Lv.{user.level}</span>
            </div>
          )}

          <button
            onClick={() => {
              soundFX.playClick();
              setPaytableOpen(true);
            }}
            title="Slot Rules & Paytable"
            className="candy-purple-pill rounded-full w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 flex items-center justify-center gap-1.5 text-xs font-bold text-white hover:brightness-110 active:scale-95 transition"
          >
            <HelpCircle className="w-4 h-4 text-yellow-300" />
            <span className="hidden sm:inline">Rules</span>
          </button>

          <button
            onClick={() => {
              soundFX.playClick();
              setMenuOpen((o) => !o);
            }}
            aria-label="Game Menu"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full candy-purple-pill flex items-center justify-center text-white hover:brightness-110 active:scale-95 transition"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {/* Popover Menu Drawer */}
          {menuOpen && (
            <div className="absolute right-0 top-11 sm:top-14 w-64 max-w-[calc(100vw-1rem)] candy-card rounded-3xl p-4 z-50 space-y-2.5 animate-jelly-pop">
              {user && (
                <div className="rounded-2xl bg-black/30 p-2.5 text-xs">
                  <div className="font-candy text-sm text-yellow-200">{user.username}</div>
                  <div className="text-pink-200/80">
                    Lv.{user.level} • {getKingdomStage(user.level)}
                  </div>
                </div>
              )}

              <button
                onClick={handleToggleMute}
                className="w-full rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold flex items-center justify-between"
              >
                <span>All Sound</span>
                {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
              </button>

              <button
                onClick={handleToggleMusic}
                className="w-full rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-pink-300" /> Background Music
                </span>
                <span className={`text-[11px] font-extrabold ${musicMuted || muted ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {musicMuted || muted ? 'OFF' : 'ON'}
                </span>
              </button>

              <div className="rounded-xl bg-white/10 p-2">
                <div className="text-[11px] font-bold text-pink-200 mb-1.5 flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" /> 3D Camera Angle
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {['arcade', 'closeup', 'dramatic'].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => {
                        soundFX.playClick();
                        setCameraPreset(preset);
                      }}
                      className={`py-1 rounded-lg text-[10px] font-bold capitalize ${
                        cameraPreset === preset
                          ? 'bg-pink-500 text-white'
                          : 'bg-black/30 text-pink-100/75'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  setPaytableOpen(true);
                }}
                className="w-full rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-pink-300" /> Paytable & {gameMeta?.paylines?.length || 50} Lines
              </button>

              {user ? (
                <button
                  onClick={handleLogout}
                  className="w-full rounded-xl bg-rose-500/25 hover:bg-rose-500/40 px-3 py-2 text-xs font-bold flex items-center gap-2 text-rose-200"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setAuthOpen(true);
                  }}
                  className="w-full candy-btn-green rounded-xl py-2 text-xs font-bold text-white"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 z-50 w-max max-w-[92vw] animate-jelly-pop">
          <div
            className={`rounded-2xl px-4 py-2 font-bold text-xs sm:text-sm text-center shadow-2xl border-2 ${
              toast.tone === 'error'
                ? 'bg-rose-600/95 border-rose-200 text-white'
                : toast.tone === 'success'
                ? 'bg-emerald-600/95 border-emerald-200 text-white'
                : 'bg-purple-800/95 border-pink-200 text-white'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Center 3D Candy Slot Stage — maximized vertical space */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center overflow-hidden -my-2 sm:-my-3">
        <div className="w-full h-full max-w-[1440px] mx-auto relative">
          <CandySlot3DCanvas
            spinSequence={spinSequence}
            cameraPreset={cameraPreset}
            highlightedPaylineIndex={highlightedPaylineIndex}
            onSpinRequest={handleSpin}
            onStepAnnouncement={handleStepAnnouncement}
            onSequenceComplete={handleSequenceComplete}
            onHoverSymbol={setHoveredSymbolCode}
            onSelectWinningLine={(lineIdx) =>
              setHighlightedPaylineIndex((prev) => (prev === lineIdx ? null : lineIdx))
            }
            disabled={isSpinning}
          />

          {/* Interactive & Movable Candy Hostess on Left */}
          <CandyHostess
            user={user}
            isSpinning={isSpinning}
            callout={callout}
            lastSpinSummary={lastSpinSummary}
            onQuickSpin={handleSpin}
            onOpenBonus={() => setBonusOpen(true)}
            onOpenAuth={() => setAuthOpen(true)}
          />

          {/* Hovered/Tapped 3D Candy Info Pill — top sky (below HUD on mobile) */}
          {hoveredSym && !isSpinning && !lastSpinSummary?.totalWin && (
            <div className="fixed top-12 sm:top-2.5 left-1/2 -translate-x-1/2 z-30 candy-purple-pill rounded-full px-3 sm:px-4 py-1 text-[11px] sm:text-xs animate-jelly-pop pointer-events-none text-center max-w-[92vw] truncate">
              <span className="font-candy text-xs sm:text-sm font-bold text-yellow-200 mr-1.5 sm:mr-2">
                {hoveredSym.name}
              </span>
              {!hoveredSym.scatter ? (
                <span className="font-bold text-emerald-300">
                  3×: {hoveredSym.payout3}× • 4×: {hoveredSym.payout4}× • 5×:{' '}
                  {hoveredSym.jackpot ? 'JACKPOT!' : `${hoveredSym.payout5}×`}
                </span>
              ) : (
                <span className="font-bold text-pink-200">5+ Coins = 6 Free Spins + Prizes!</span>
              )}
            </div>
          )}

          {/* Sleek Compact Top-Sky Win Plaque (shown after clicking OK on modal) */}
          {!isSpinning && !winModalData && !callout && lastSpinSummary && lastSpinSummary.totalWin > 0 && (
            <div className="pointer-events-auto fixed top-12 sm:top-2 left-1/2 -translate-x-1/2 z-30 animate-jelly-pop max-w-[95vw]">
              <div className="candy-purple-pill rounded-full pl-3 pr-2 py-1 flex items-center gap-1.5 sm:gap-2 border-2 border-yellow-300 shadow-2xl">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-300 shrink-0" />
                <span className="font-candy text-xs sm:text-base font-bold text-yellow-300 whitespace-nowrap">
                  +{lastSpinSummary.totalWin.toFixed(2)} Coins
                </span>

                {lastSpinSummary.winningLines?.length > 0 && (
                  <div className="flex items-center gap-1 border-l border-white/20 pl-1.5 sm:pl-2 overflow-x-auto no-scrollbar max-w-[46vw] md:max-w-none">
                    {lastSpinSummary.winningLines.slice(0, 4).map((wl, i) => {
                      const active = highlightedPaylineIndex === wl.paylineIndex;
                      return (
                        <button
                          key={i}
                          type="button"
                          onMouseEnter={() => setHighlightedPaylineIndex(wl.paylineIndex)}
                          onMouseLeave={() => setHighlightedPaylineIndex(null)}
                          onClick={() => {
                            soundFX.playClick();
                            setHighlightedPaylineIndex((prev) =>
                              prev === wl.paylineIndex ? null : wl.paylineIndex
                            );
                          }}
                          title={`Line #${wl.paylineIndex + 1}: ${wl.matchCount}× ${symbolMap[wl.symbolCode]?.name || wl.symbolCode} (+${wl.payout.toFixed(2)})`}
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold transition cursor-pointer ${
                            active
                              ? 'bg-yellow-300 text-purple-950 scale-105'
                              : 'bg-purple-950/75 text-pink-100 hover:bg-pink-500/50'
                          }`}
                        >
                          L{wl.paylineIndex + 1} +{wl.payout.toFixed(0)}
                        </button>
                      );
                    })}
                    {lastSpinSummary.winningLines.length > 4 && (
                      <span className="shrink-0 text-[10px] font-bold text-pink-200 px-1">
                        +{lastSpinSummary.winningLines.length - 4}
                      </span>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setLastSpinSummary(null);
                    setHighlightedPaylineIndex(null);
                  }}
                  className="shrink-0 w-5 h-5 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white/80 ml-0.5"
                  title="Dismiss"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Glossy Candy Arcade Console Dock (symmetrical across mobile 4x2, tablet, & 1-row desktop) */}
      <footer className="relative z-30">
        <div className="candy-console-dock relative px-2.5 sm:px-4 xl:px-6 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] sm:py-3">
          {/* Decorative Peppermint Candy-Cane Strip Peeking Under Center Spin Bay */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 sm:h-3 opacity-85 peppermint-arc rounded-t-full mx-6 sm:mx-auto sm:max-w-[520px] -z-0" />

          <div className="relative z-10 max-w-[1440px] mx-auto flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 xl:gap-3">
            {/* Symmetrical 4+4 Grid on Mobile, 1 Centered Strip on Tablet, Left + Right 1-Row Columns on Desktop */}
            <div className="order-1 lg:contents w-full flex flex-col md:flex-row items-stretch md:items-center justify-center gap-1.5 md:gap-2">
              {/* Left Cluster: Sugar Meter & Color-Coded Power-Ups */}
              <div className="lg:order-1 grid grid-cols-4 md:flex md:flex-nowrap items-center gap-1.5 xl:gap-2 w-full md:w-auto lg:justify-end">
                {/* Sugar Meter Jewel */}
                <div className="candy-gloss rounded-full px-2 xl:px-3 py-1.5 flex items-center justify-center gap-1.5 w-full md:w-auto min-w-0 bg-gradient-to-b from-fuchsia-600 via-purple-700 to-purple-950 border-[1.5px] border-pink-200/85 shadow-[0_3.5px_0_#3b0764,0_6px_12px_rgba(30,5,60,0.5)]">
                  <div className="w-4 h-4 rounded-full bg-gradient-to-b from-pink-400 to-rose-600 border border-pink-100/80 flex items-center justify-center shrink-0 shadow">
                    <Flame className="w-2.5 h-2.5 text-yellow-100" />
                  </div>
                  <div className="flex-1 md:w-14 xl:w-20 md:flex-none min-w-0">
                    <div className="flex justify-between text-[8px] xl:text-[9px] font-extrabold text-pink-100 leading-none mb-0.5 gap-0.5 drop-shadow">
                      <span>SUGAR</span>
                      <span className="text-yellow-300">{sugarPct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-purple-950/90 overflow-hidden border border-pink-200/30 shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-pink-400 via-amber-300 to-yellow-200 transition-all duration-500"
                        style={{ width: `${sugarPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2X Boost Jewel */}
                <button
                  onClick={() => {
                    soundFX.playClick();
                    setBooster((b) => (b === 'SUGAR_2X' ? 'NONE' : 'SUGAR_2X'));
                  }}
                  disabled={!user || user.sugarCharge < 60 || isSpinning}
                  title="2X Win Boost (Costs 60% Sugar)"
                  className={`candy-gloss w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-extrabold flex items-center gap-1 transition whitespace-nowrap active:translate-y-0.5 ${
                    booster === 'SUGAR_2X'
                      ? 'bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-600 text-amber-950 border-2 border-white shadow-[0_3.5px_0_#78350f,0_0_18px_rgba(251,191,36,0.75)] scale-105'
                      : user && user.sugarCharge >= 60
                      ? 'candy-pill-violet text-amber-200 ring-1 ring-amber-300/60'
                      : 'rounded-full bg-purple-950/70 border border-white/15 text-white/45 cursor-not-allowed shadow-inner'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-amber-400/25 border border-amber-300/50 flex items-center justify-center shrink-0">
                    <Zap className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                  </span>
                  2X
                </button>

                {/* Color Bomb Jewel */}
                <button
                  onClick={() => {
                    soundFX.playClick();
                    setBooster((b) => (b === 'COLOR_BOMB' ? 'NONE' : 'COLOR_BOMB'));
                  }}
                  disabled={!user || user.sugarCharge < 100 || isSpinning}
                  title="Color Bomb (Costs 100% Sugar)"
                  className={`candy-gloss w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-extrabold flex items-center gap-1 transition whitespace-nowrap active:translate-y-0.5 ${
                    booster === 'COLOR_BOMB'
                      ? 'candy-btn-pink text-white border-2 border-yellow-200 scale-105 shadow-[0_0_18px_rgba(244,114,182,0.85)]'
                      : user && user.sugarCharge >= 100
                      ? 'candy-pill-berry text-white ring-2 ring-pink-300/75'
                      : 'rounded-full bg-purple-950/70 border border-white/15 text-white/45 cursor-not-allowed shadow-inner'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-pink-400/25 border border-pink-300/50 flex items-center justify-center shrink-0">
                    <Bomb className="w-2.5 h-2.5 text-pink-200" />
                  </span>
                  Bomb
                </button>

                {/* Golden Mystery Box Button */}
                <button
                  onClick={() => {
                    if (!user) return setAuthOpen(true);
                    soundFX.playBonusPop();
                    setBonusOpen(true);
                  }}
                  className={`candy-gloss candy-btn-gold w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3.5 py-1.5 rounded-full font-candy text-[11px] xl:text-xs font-bold text-amber-950 flex items-center gap-1 transition whitespace-nowrap ${
                    user?.bonusPicksAvailable > 0 ? 'animate-pulse ring-2 ring-yellow-200' : ''
                  }`}
                >
                  <Gift className="w-3.5 h-3.5 text-amber-900 shrink-0" />
                  Box ({user?.bonusPicksAvailable || 0})
                </button>
              </div>

              {/* Right Cluster: Color-Coded Arcade Utility Jewels */}
              <div className="lg:order-3 grid grid-cols-4 md:flex md:flex-nowrap items-center gap-1.5 xl:gap-2 w-full md:w-auto lg:justify-start">
                {autoSpinsLeft > 0 ? (
                  <button
                    onClick={() => setAutoSpinsLeft(0)}
                    className="candy-gloss w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full bg-gradient-to-b from-rose-400 to-rose-700 border-[1.5px] border-rose-100 text-white font-bold text-[11px] xl:text-xs flex items-center gap-1 shadow-[0_3.5px_0_#4c0519] whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current shrink-0" />
                    Stop ({autoSpinsLeft})
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!user) return setAuthOpen(true);
                      soundFX.playClick();
                      setAutoSpinsLeft(10);
                    }}
                    disabled={isSpinning}
                    className="candy-gloss candy-pill-violet w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold text-white flex items-center gap-1 whitespace-nowrap active:translate-y-0.5"
                  >
                    <Sparkles className="w-3 h-3 xl:w-3.5 xl:h-3.5 text-yellow-200 shrink-0" />
                    Auto
                  </button>
                )}

                <button
                  onClick={() => {
                    soundFX.playClick();
                    setTurbo((t) => !t);
                  }}
                  className={`candy-gloss w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold flex items-center gap-1 transition whitespace-nowrap active:translate-y-0.5 ${
                    turbo
                      ? 'candy-pill-sky text-white ring-2 ring-sky-200/80'
                      : 'candy-pill-indigo text-sky-100'
                  }`}
                >
                  <Zap className={`w-3 h-3 xl:w-3.5 xl:h-3.5 shrink-0 ${turbo ? 'text-yellow-200 fill-yellow-200' : 'text-sky-300'}`} />
                  Turbo
                </button>

                <button
                  onClick={() => {
                    if (!user) return setAuthOpen(true);
                    soundFX.playClick();
                    setHistoryOpen(true);
                  }}
                  className="candy-gloss candy-pill-indigo w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold text-white flex items-center gap-1 whitespace-nowrap active:translate-y-0.5"
                >
                  <History className="w-3 h-3 xl:w-3.5 xl:h-3.5 text-cyan-300 shrink-0" />
                  History
                </button>

                <button
                  onClick={() => {
                    soundFX.playClick();
                    setLeaderboardOpen(true);
                  }}
                  className="candy-gloss candy-pill-berry w-full md:w-auto justify-center px-2 lg:px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold text-white flex items-center gap-1 whitespace-nowrap active:translate-y-0.5"
                >
                  <Trophy className="w-3 h-3 xl:w-3.5 xl:h-3.5 text-yellow-300 shrink-0" />
                  Ranks
                </button>
              </div>
            </div>

            {/* Dead-Center Primary Thumb Row: Beveled BET + Glossy Jelly SPIN + Gold MAX */}
            <div className="order-2 lg:order-2 w-full lg:w-auto flex items-center justify-center gap-2 xl:gap-2.5 shrink-0">
              <div className="candy-gloss candy-purple-pill rounded-full px-1.5 py-1 flex items-center gap-1 xl:gap-1.5 shrink-0">
                <button
                  onClick={() => adjustBet(-1)}
                  disabled={isSpinning}
                  className="w-7 h-7 rounded-full bg-gradient-to-b from-purple-900 to-purple-950 border border-pink-300/40 hover:from-pink-500 hover:to-rose-600 flex items-center justify-center transition shadow-inner active:scale-90"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="px-1.5 text-center leading-none min-w-[38px]">
                  <div className="text-[8px] xl:text-[9px] uppercase font-extrabold text-pink-200 tracking-wider">BET</div>
                  <div className="font-candy text-xs xl:text-sm font-bold text-yellow-300 drop-shadow">
                    {betAmount}
                  </div>
                </div>
                <button
                  onClick={() => adjustBet(1)}
                  disabled={isSpinning}
                  className="w-7 h-7 rounded-full bg-gradient-to-b from-purple-900 to-purple-950 border border-pink-300/40 hover:from-pink-500 hover:to-rose-600 flex items-center justify-center transition shadow-inner active:scale-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={handleSpin}
                disabled={isSpinning}
                className={`candy-gloss flex-1 max-w-[190px] sm:flex-none sm:min-w-[155px] xl:min-w-[175px] px-4 xl:px-7 py-2 rounded-full font-candy text-lg xl:text-2xl font-bold tracking-wide text-white flex items-center justify-center gap-1.5 xl:gap-2 drop-shadow ${
                  user?.freeSpinsRemaining > 0 ? 'candy-btn-pink' : 'candy-btn-green'
                } ${isSpinning ? 'opacity-75 cursor-wait' : ''}`}
              >
                <Play className="w-4 h-4 xl:w-5 xl:h-5 fill-current shrink-0 drop-shadow" />
                <span className="drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
                  {isSpinning
                    ? 'SPINNING'
                    : user?.freeSpinsRemaining > 0
                    ? `FREE (${user.freeSpinsRemaining})`
                    : 'SPIN'}
                </span>
              </button>

              <button
                onClick={() => {
                  soundFX.playClick();
                  setBetAmount(betSteps[betSteps.length - 1]);
                }}
                disabled={isSpinning}
                className="candy-gloss shrink-0 candy-btn-gold text-amber-950 font-candy text-xs font-extrabold px-3 xl:px-3.5 py-2 rounded-full tracking-wide"
              >
                MAX
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <WinCelebrationModal
        winData={winModalData}
        symbolMap={symbolMap}
        autoMode={autoSpinsLeft > 0}
        onClose={() => setWinModalData(null)}
      />
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          showToast(`Welcome to Sugar Rush 3D, ${u.username}!`, 'success');
        }}
      />
      <BonusPickModal
        isOpen={bonusOpen}
        onClose={() => setBonusOpen(false)}
        bonusPicksAvailable={user?.bonusPicksAvailable || 0}
        onUserUpdate={setUser}
      />
      <PaytableModal
        isOpen={paytableOpen}
        onClose={() => setPaytableOpen(false)}
        symbols={gameMeta?.symbols || []}
        paylines={gameMeta?.paylines || []}
        config={gameMeta?.config}
        betAmount={betAmount}
      />
      <HistoryModal isOpen={historyOpen} onClose={() => setHistoryOpen(false)} />
      <LeaderboardModal isOpen={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} />
    </div>
  );
}
