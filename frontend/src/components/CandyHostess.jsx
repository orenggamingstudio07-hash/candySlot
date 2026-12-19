import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, MessageCircle, RotateCcw, Move, ChevronRight, X, Heart } from 'lucide-react';
import { soundFX } from '../utils/sound';

const TIPS = [
  'Grab & pull the red 3D lever on the right — or tap SPIN — to play!',
  'Tap me anytime to wave & blow sparkles, or drag me anywhere on screen!',
  'Match 3+ candies across 50 paylines + Wild x2 multipliers for big wins!',
  'Fill the Sugar Meter to 60% for 2X Boost, or 100% for a Color Bomb!',
  'Land 5+ Bonus Coins to trigger 6 Free Spins + Cash-on-Reels prizes!',
  'Tap or hover any 3D candy on the reels to inspect its symbol payouts!',
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function AnimatedHostessCanvas({ pose, hovered, onClickTrigger }) {
  const canvasWrapRef = useRef(null);
  const poseRef = useRef(pose);
  poseRef.current = pose;
  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;

  const boostRef = useRef(0);
  useEffect(() => {
    boostRef.current = 1.0;
  }, [pose, onClickTrigger]);

  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const width = container.clientWidth || 280;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const textures = {};
    const loadTex = (key, url) => {
      const tex = loader.load(url, (loaded) => {
        if (poseRef.current === key && loaded.image) {
          const aspect = loaded.image.width / Math.max(1, loaded.image.height);
          mesh.scale.set(aspect * 2.05, 2.05, 1);
        }
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      textures[key] = tex;
    };

    loadTex('point', '/assets/hostess-point.webp');
    loadTex('wave', '/assets/hostess-wave.webp');
    loadTex('cheer', '/assets/hostess-cheer.webp');

    // Subdivided quad for smooth 60fps vertex animation of hair, hands, and breathing
    const segX = 28;
    const segY = 36;
    const geo = new THREE.PlaneGeometry(1, 1, segX, segY);
    const basePos = new Float32Array(geo.attributes.position.array);
    const uvs = geo.attributes.uv.array;

    const mat = new THREE.MeshBasicMaterial({
      map: textures.point,
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(1.52, 2.05, 1);
    scene.add(mesh);

    let pointerNormX = 0;
    let pointerNormY = 0;
    const onGlobalPointerMove = (e) => {
      pointerNormX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerNormY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });

    let activePose = poseRef.current;
    let rafId = 0;
    let lastTime = performance.now();

    const onHostessResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onHostessResize);
    resizeObserver.observe(container);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (poseRef.current !== activePose) {
        activePose = poseRef.current;
        const nextTex = textures[activePose] || textures.point;
        mat.map = nextTex;
        mat.needsUpdate = true;
        if (nextTex?.image) {
          const aspect = nextTex.image.width / Math.max(1, nextTex.image.height);
          mesh.scale.set(aspect * 2.05, 2.05, 1);
        }
      }

      boostRef.current = Math.max(0, boostRef.current - dt * 1.4);
      const energy = (hoveredRef.current ? 1.45 : 1.0) + boostRef.current * 0.9;

      // Interactive pointer follow + lively bounce
      const targetRotY = pointerNormX * 0.16;
      const targetRotX = -pointerNormY * 0.07;
      mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.08;
      mesh.rotation.x += (targetRotX - mesh.rotation.x) * 0.08;
      mesh.position.y = Math.sin(t * 2.2) * 0.025 + Math.sin(boostRef.current * Math.PI) * 0.08;

      const posAttr = geo.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < posAttr.count; i++) {
        const i3 = i * 3;
        const i2 = i * 2;
        const bx = basePos[i3];
        const by = basePos[i3 + 1];
        const u = uvs[i2];
        const v = uvs[i2 + 1];

        let dx = 0;
        let dy = 0;
        let dz = 0;

        // 1. Subtle breathing & torso life
        const torsoMask = smoothstep(0.32, 0.56, v) * smoothstep(0.85, 0.6, v);
        dy += Math.sin(t * 2.3) * 0.009 * torsoMask;
        dx += Math.sin(t * 1.5) * 0.011 * smoothstep(0.25, 0.95, v);

        if (activePose === 'point') {
          // Flowing wavy brown curls on left side & shoulder
          const hairLeft =
            smoothstep(0.45, 0.1, u) *
            smoothstep(0.34, 0.55, v) *
            smoothstep(0.96, 0.72, v);
          dx += Math.sin(t * 2.8 - v * 9.5) * 0.03 * hairLeft * energy;
          dy += Math.cos(t * 2.3 - u * 7.0) * 0.014 * hairLeft * energy;
          dz += Math.sin(t * 2.6 - v * 8.0) * 0.025 * hairLeft;

          // Pointing right arm & hand beckoning gesture
          const pointHand =
            smoothstep(0.64, 0.88, u) *
            smoothstep(0.38, 0.5, v) *
            smoothstep(0.75, 0.56, v);
          dy += Math.sin(t * 3.8) * 0.036 * pointHand * energy;
          dx += Math.cos(t * 3.8) * 0.018 * pointHand * energy;
        } else if (activePose === 'wave') {
          // Flowing curls on both sides + playful waving hand + hair-touch hand!
          const hairSides =
            (smoothstep(0.38, 0.08, u) + smoothstep(0.64, 0.92, u)) *
            smoothstep(0.35, 0.58, v) *
            smoothstep(0.95, 0.72, v);
          dx += Math.sin(t * 3.0 - v * 9.0) * 0.028 * hairSides * energy;
          dy += Math.cos(t * 2.5 - u * 6.0) * 0.012 * hairSides * energy;

          // Waving hand on right
          const waveHand =
            smoothstep(0.68, 0.92, u) *
            smoothstep(0.44, 0.58, v) *
            smoothstep(0.82, 0.65, v);
          dx += Math.sin(t * 8.0) * 0.042 * waveHand * energy;
          dy += Math.cos(t * 8.0) * 0.018 * waveHand * energy;

          // Hair-touching left hand gentle motion
          const hairHand =
            smoothstep(0.35, 0.14, u) *
            smoothstep(0.48, 0.62, v) *
            smoothstep(0.82, 0.68, v);
          dy += Math.sin(t * 3.2) * 0.018 * hairHand;
        } else if (activePose === 'cheer') {
          // Excited raised hands pumping + flowing hair bounce
          const raisedHands =
            (smoothstep(0.36, 0.1, u) + smoothstep(0.64, 0.9, u)) *
            smoothstep(0.6, 0.88, v);
          dy += Math.abs(Math.sin(t * 7.5)) * 0.048 * raisedHands;
          dx += Math.sin(t * 6.0) * 0.018 * raisedHands;

          const hairMid =
            (smoothstep(0.4, 0.15, u) + smoothstep(0.6, 0.85, u)) *
            smoothstep(0.42, 0.65, v) *
            smoothstep(0.82, 0.66, v);
          dx += Math.sin(t * 4.5 - v * 10.0) * 0.026 * hairMid;
        }

        arr[i3] = bx + dx;
        arr[i3 + 1] = by + dy;
        arr[i3 + 2] = dz;
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onGlobalPointerMove);
      Object.values(textures).forEach((tx) => tx.dispose());
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={canvasWrapRef}
      className="w-[116px] h-[152px] sm:w-[250px] sm:h-[330px] lg:w-[300px] lg:h-[395px] pointer-events-none drop-shadow-[0_12px_22px_rgba(30,5,55,0.55)]"
    />
  );
}

export default function CandyHostess({
  user,
  isSpinning,
  callout,
  lastSpinSummary,
  onQuickSpin,
  onOpenBonus,
  onOpenAuth,
}) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [waveOverride, setWaveOverride] = useState(false);
  const [hearts, setHearts] = useState([]);
  const [clickPulse, setClickPulse] = useState(0);

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const isCheering =
    Boolean(callout) ||
    (!isSpinning && lastSpinSummary && (lastSpinSummary.totalWin > 0 || lastSpinSummary.leveledUp));

  const activePose = isCheering ? 'cheer' : waveOverride || isSpinning ? 'wave' : 'point';

  const spawnHearts = () => {
    const id = Date.now();
    const batch = Array.from({ length: 5 }, (_, idx) => ({
      id: `${id}-${idx}`,
      left: 35 + Math.random() * 55,
      delay: idx * 70,
    }));
    setHearts((prev) => [...prev.slice(-8), ...batch]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => !h.id.startsWith(`${id}-`)));
    }, 1100);
  };

  useEffect(() => {
    if (isCheering) {
      spawnHearts();
    }
  }, [isCheering]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragRef.current.moved = true;
      }
      const isMobile = window.innerWidth < 640;
      const maxRight = Math.max(80, window.innerWidth - (isMobile ? 120 : 260));
      const nextX = Math.max(isMobile ? -12 : -40, Math.min(maxRight, dragRef.current.origX + dx));
      const nextY = Math.max(isMobile ? -260 : -220, Math.min(isMobile ? 70 : 110, dragRef.current.origY + dy));
      setPos({ x: nextX, y: nextY });
    };

    const onUp = () => {
      if (!dragRef.current.active) return;
      const wasClick = !dragRef.current.moved;
      dragRef.current.active = false;
      setDragging(false);

      if (wasClick) {
        soundFX.playBonusPop();
        setBubbleOpen(true);
        setTipIndex((i) => (i + 1) % TIPS.length);
        setWaveOverride(true);
        setClickPulse((p) => p + 1);
        spawnHearts();
        setTimeout(() => setWaveOverride(false), 2800);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handlePointerDown = (e) => {
    if (e.target.closest('[data-bubble-ui="true"]')) return;
    e.preventDefault();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    setDragging(true);
  };

  let speechText = TIPS[tipIndex];
  let actionBtn = null;

  if (callout) {
    speechText = `${callout.text} ${callout.multiplier}x Combo! +${callout.stepWin.toFixed(1)} Coins!`;
  } else if (isSpinning) {
    speechText = 'Fingers crossed! Watch those glossy candies cascade!';
  } else if (!user) {
    speechText = 'Hey Sugar! Tap me to wave, drag me anywhere, or log in for 5,000 coins!';
    actionBtn = { label: 'Play Now', onClick: onOpenAuth };
  } else if (lastSpinSummary?.triggeredJackpot) {
    speechText = `OH MY SUGAR! YOU WON THE ${Math.round(lastSpinSummary.jackpotWonAmount).toLocaleString()} JACKPOT!`;
  } else if (user.bonusPicksAvailable > 0) {
    speechText = `Yay! You have ${user.bonusPicksAvailable} Mystery Box pick waiting! Open it now!`;
    actionBtn = { label: 'Open Box', onClick: onOpenBonus };
  } else if (user.sugarCharge >= 100) {
    speechText = 'Sugar Meter is 100%! Activate Color Bomb below for Wilds + Scatters!';
  } else if (lastSpinSummary?.totalWin > 0) {
    speechText = `Sweet win of +${lastSpinSummary.totalWin.toFixed(1)} Coins! Tap me or spin again!`;
    actionBtn = { label: 'Spin Again', onClick: onQuickSpin };
  }

  const bubbleOnLeft =
    typeof window !== 'undefined' &&
    pos.x > window.innerWidth * (window.innerWidth < 640 ? 0.36 : 0.45);
  const hasMoved = Math.abs(pos.x) > 4 || Math.abs(pos.y) > 4;

  return (
    <div
      onPointerDown={handlePointerDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      className={`fixed left-0.5 sm:left-2 bottom-[142px] sm:bottom-12 z-30 select-none touch-none transition-transform duration-150 ${
        dragging ? 'cursor-grabbing scale-[1.04]' : 'cursor-grab hover:scale-[1.02]'
      }`}
    >
      <div className="relative flex items-end">
        {/* Floating Interactive Heart Sparkles on Tap / Win */}
        {hearts.map((h) => (
          <Heart
            key={h.id}
            style={{ left: `${h.left}%`, animationDelay: `${h.delay}ms` }}
            className="pointer-events-none absolute bottom-28 sm:bottom-52 w-4 h-4 sm:w-5 sm:h-5 text-pink-400 fill-pink-400 animate-bounce z-40 drop-shadow"
          />
        ))}

        {/* 60fps Animated Hostess Canvas (Moving Hair + Moving Hands + Breathing) */}
        <div
          className="relative group"
          title="Tap me to wave & get tips • Drag me anywhere!"
        >
          <AnimatedHostessCanvas
            pose={activePose}
            hovered={hovered}
            onClickTrigger={clickPulse}
          />

          {/* Tiny Interactive Controls Pill (always subtle on mobile touch, hover-reveal on desktop) */}
          <div
            data-bubble-ui="true"
            className="absolute bottom-0.5 sm:bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-purple-950/90 border border-pink-300/60 px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-pink-100 shadow-lg opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity whitespace-nowrap"
          >
            <Move className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-pink-300" />
            <span className="hidden sm:inline">Drag / Tap</span>
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                setBubbleOpen((v) => !v);
              }}
              className="sm:ml-1 rounded-full bg-pink-500/30 px-1.5 py-0.5 hover:bg-pink-500/60"
              title="Toggle Speech Bubble"
            >
              <MessageCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 inline" />
            </button>
            {hasMoved && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setPos({ x: 0, y: 0 });
                }}
                className="rounded-full bg-amber-400/30 px-1.5 py-0.5 hover:bg-amber-400/60 text-yellow-200"
                title="Reset Position"
              >
                <RotateCcw className="w-2.5 h-2.5 sm:w-3 sm:h-3 inline" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Instruction Speech Bubble */}
        {bubbleOpen && (
          <div
            data-bubble-ui="true"
            className={`absolute bottom-24 sm:bottom-56 ${
              bubbleOnLeft ? 'right-full mr-1 sm:mr-2' : 'left-[78%] sm:left-[72%]'
            } w-44 sm:w-56 max-w-[calc(100vw-8.5rem)] rounded-2xl bg-gradient-to-b from-white to-pink-50 text-purple-950 border-2 border-pink-400 p-2 sm:p-2.5 shadow-2xl animate-jelly-pop`}
          >
            <div className="flex items-center justify-between gap-1 mb-0.5 sm:mb-1">
              <span className="inline-flex items-center gap-1 font-candy text-[10px] sm:text-xs font-bold text-pink-600">
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500" />
                CANDY GUIDE
              </span>
              <button
                type="button"
                onClick={() => setBubbleOpen(false)}
                className="rounded-full p-0.5 text-purple-400 hover:bg-pink-100 hover:text-purple-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[11px] sm:text-xs font-bold leading-snug text-purple-900">{speechText}</p>

            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setWaveOverride(true);
                  setTipIndex((i) => (i + 1) % TIPS.length);
                  setTimeout(() => setWaveOverride(false), 2200);
                }}
                className="text-[11px] font-extrabold text-pink-600 hover:text-pink-700 inline-flex items-center gap-0.5"
              >
                Next Tip <ChevronRight className="w-3 h-3" />
              </button>

              {actionBtn && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    actionBtn.onClick?.();
                  }}
                  className="rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow"
                >
                  {actionBtn.label}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
