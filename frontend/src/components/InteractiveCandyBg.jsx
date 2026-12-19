import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { soundFX } from '../utils/sound';

const INITIAL_FLOATERS = [
  { id: 1, x: 8, y: 14, color: 'from-pink-300 to-rose-500', shape: 'orb', size: 34, speed: 3.6, label: 'Sweet!' },
  { id: 2, x: 18, y: 22, color: 'from-yellow-200 to-amber-500', shape: 'star', size: 30, speed: 4.2, label: 'Yum!' },
  { id: 3, x: 82, y: 12, color: 'from-sky-300 to-blue-500', shape: 'orb', size: 32, speed: 3.9, label: 'Fizz!' },
  { id: 4, x: 91, y: 26, color: 'from-emerald-300 to-green-500', shape: 'ring', size: 34, speed: 4.5, label: 'Sour!' },
  { id: 5, x: 12, y: 40, color: 'from-purple-300 to-violet-600', shape: 'orb', size: 28, speed: 3.3, label: 'Sugar!' },
  { id: 6, x: 88, y: 48, color: 'from-orange-300 to-orange-500', shape: 'star', size: 30, speed: 4.0, label: 'Tasty!' },
];

export default function InteractiveCandyBg({ isSpinning, isWinCelebrate, onLuckyBlessing }) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [floaters, setFloaters] = useState(INITIAL_FLOATERS);
  const [popBursts, setPopBursts] = useState([]);
  const [castleGlow, setCastleGlow] = useState(false);
  const [signBounce, setSignBounce] = useState(false);
  const [lollipopSpin, setLollipopSpin] = useState(false);
  const rafRef = useRef(0);
  const targetRef = useRef({ x: 0, y: 0 });

  // Smooth mouse/pointer parallax for the entire Candy Kingdom
  useEffect(() => {
    const onMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetRef.current = { x: -nx * 14, y: -ny * 9 };
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      setParallax((prev) => ({
        x: prev.x + (targetRef.current.x - prev.x) * 0.08,
        y: prev.y + (targetRef.current.y - prev.y) * 0.08,
      }));
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  // Celebrate with castle sparkles on wins
  useEffect(() => {
    if (!isWinCelebrate) return;
    setCastleGlow(true);
    const t = setTimeout(() => setCastleGlow(false), 1600);
    return () => clearTimeout(t);
  }, [isWinCelebrate]);

  const addBurst = (xPct, yPct, text, colorClass = 'text-yellow-200') => {
    const id = `${Date.now()}-${Math.random()}`;
    setPopBursts((prev) => [...prev.slice(-10), { id, x: xPct, y: yPct, text, colorClass }]);
    setTimeout(() => {
      setPopBursts((prev) => prev.filter((b) => b.id !== id));
    }, 950);
  };

  const handlePopFloater = (item) => {
    soundFX.playClick();
    addBurst(item.x, item.y, item.label, 'text-pink-100');
    // Respawn floater at a fresh spot after brief delay
    setFloaters((prev) => prev.map((f) => (f.id === item.id ? { ...f, hidden: true } : f)));
    setTimeout(() => {
      setFloaters((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? {
                ...f,
                hidden: false,
                x: f.x < 50 ? 5 + Math.random() * 14 : 80 + Math.random() * 14,
                y: 10 + Math.random() * 38,
              }
            : f
        )
      );
    }, 1100);
  };

  const handleCastleClick = () => {
    soundFX.playBonusPop();
    setCastleGlow(true);
    addBurst(87, 22, 'Castle Magic!', 'text-pink-200');
    setTimeout(() => setCastleGlow(false), 1400);
  };

  const handleGoodLuckSign = () => {
    soundFX.playBonusPop();
    setSignBounce(true);
    addBurst(88, 72, 'Good Luck! 🍀', 'text-yellow-200');
    onLuckyBlessing?.();
    setTimeout(() => setSignBounce(false), 800);
  };

  const handleLollipopClick = () => {
    soundFX.playClick();
    setLollipopSpin(true);
    addBurst(8, 62, 'Sugar Spin!', 'text-pink-200');
    setTimeout(() => setLollipopSpin(false), 900);
  };

  return (
    <>
      {/* Parallax Candy Kingdom Backdrop Layer */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.05)`,
          }}
          className="w-full h-full transition-transform duration-75 ease-out will-change-transform"
        >
          <img
            src="/assets/candy-bg.webp"
            alt="Candy Kingdom World"
            fetchpriority="high"
            decoding="async"
            className={`w-full h-full object-cover object-center saturate-[1.15] transition-all duration-500 ${
              isWinCelebrate ? 'brightness-110' : isSpinning ? 'brightness-105' : 'brightness-[1.03]'
            }`}
          />
        </div>

        {/* Soft Drifting Ambient Clouds in Upper Sky */}
        <div className="absolute top-[6%] left-[14%] w-36 h-10 rounded-full bg-white/30 blur-md animate-pulse" />
        <div className="absolute top-[11%] right-[24%] w-44 h-11 rounded-full bg-white/25 blur-md animate-pulse" />

        {/* Dynamic Win / Spin Sky Glow */}
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            isWinCelebrate
              ? 'opacity-100 bg-radial from-yellow-300/20 via-pink-400/10 to-transparent'
              : 'opacity-0'
          }`}
        />

        {/* Castle Fireworks Aura */}
        {castleGlow && (
          <div className="absolute right-[4%] top-[8%] w-48 h-48 rounded-full bg-gradient-to-tr from-pink-400/35 via-yellow-300/40 to-sky-300/35 blur-2xl animate-ping" />
        )}
      </div>

      {/* Interactive Sky Candies & Landmark Hotspots (outer edges, never blocking cabinet) */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {/* Poppable Floating Sky Candies */}
        {floaters.map((item) =>
          item.hidden ? null : (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePopFloater(item)}
              title="Pop Candy!"
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                width: `${item.size}px`,
                height: `${item.size}px`,
                animationDuration: `${item.speed}s`,
              }}
              className={`pointer-events-auto absolute rounded-full bg-gradient-to-br ${item.color} border-2 border-white/80 shadow-lg flex items-center justify-center animate-float-slow hover:scale-125 active:scale-75 transition-transform cursor-pointer opacity-90 hover:opacity-100`}
            >
              {item.shape === 'star' ? (
                <Star className="w-4 h-4 text-white fill-white/80" />
              ) : item.shape === 'ring' ? (
                <div className="w-3.5 h-3.5 rounded-full bg-sky-200/70 border-2 border-white" />
              ) : (
                <div className="w-2.5 h-1.5 rounded-full bg-white/80 -translate-y-1.5 -translate-x-1 rotate-[-25deg]" />
              )}
            </button>
          )
        )}

        {/* Right Candy Castle Interactive Hotspot */}
        <button
          type="button"
          onClick={handleCastleClick}
          title="Tap the Candy Castle for Magic Sparkles!"
          className="hidden md:flex pointer-events-auto absolute right-[2%] top-[10%] w-[16%] h-[34%] rounded-3xl items-start justify-center pt-2 opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <span className="rounded-full bg-purple-950/80 border border-pink-300/60 px-2.5 py-0.5 text-[10px] font-bold text-pink-100 shadow">
            ✨ Candy Castle
          </span>
        </button>

        {/* Bottom-Right "GOOD LUCK!" Sign Interactive Hotspot */}
        <button
          type="button"
          onClick={handleGoodLuckSign}
          title="Tap the Good Luck Sign!"
          className={`hidden md:flex pointer-events-auto absolute right-[2%] bottom-[14%] w-[13%] h-[16%] rounded-2xl items-start justify-center cursor-pointer transition-transform ${
            signBounce ? 'scale-110 -rotate-3' : 'hover:scale-105'
          }`}
        >
          <span className="sr-only">Good Luck Sign</span>
        </button>

        {/* Left Lollipop Hills Interactive Hotspot */}
        <button
          type="button"
          onClick={handleLollipopClick}
          title="Tap Lollipops for Sugar Swirl!"
          className={`hidden md:flex pointer-events-auto absolute left-[1%] bottom-[26%] w-[11%] h-[20%] rounded-full items-center justify-center cursor-pointer transition-transform ${
            lollipopSpin ? 'rotate-180 scale-110' : 'hover:scale-105'
          }`}
        >
          <span className="sr-only">Pink Lollipops</span>
        </button>

        {/* Floating Pop Text Bursts */}
        {popBursts.map((b) => (
          <div
            key={b.id}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-candy text-base sm:text-lg font-bold ${b.colorClass} drop-shadow-[0_2px_4px_rgba(30,5,55,0.9)] animate-jelly-pop flex items-center gap-1`}
          >
            <Sparkles className="w-4 h-4 text-yellow-300" />
            {b.text}
          </div>
        ))}
      </div>
    </>
  );
}
