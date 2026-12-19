import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createCandyMesh, makeCandyMaterial } from '../three/candyMeshes';
import { soundFX } from '../utils/sound';

const COLS = 5;
const ROWS = 3;
const COL_SPACING = 1.46;
const DRUM_CENTER_Z = -4.35;
const DRUM_RADIUS = 4.48;
const DRUM_BARREL_RADIUS = 4.35;
const ROW_ANGLE = (Math.PI * 2) / 22;

const DEFAULT_GRID = [
  ['BLUEBERRY_ORB', 'GRAPE_BEAR', 'SCATTER_COLOR_BOMB', 'LEMON_GEM', 'APPLE_RING'],
  ['ORANGE_STAR', 'STRAWBERRY_HEART', 'WILD_PEPPERMINT', 'BLUEBERRY_ORB', 'GRAPE_BEAR'],
  ['APPLE_RING', 'JACKPOT_GOLD_BONBON', 'ORANGE_STAR', 'SCATTER_COLOR_BOMB', 'LEMON_GEM'],
];

const FALLBACK_CODES = [
  'APPLE_RING',
  'STRAWBERRY_HEART',
  'BLUEBERRY_ORB',
  'GRAPE_BEAR',
  'WILD_PEPPERMINT',
  'JACKPOT_GOLD_BONBON',
  'ORANGE_STAR',
  'LEMON_GEM',
  'SCATTER_COLOR_BOMB',
];

const PAYLINE_COLORS = [
  0xff4d8d, 0xfde047, 0x38bdf8, 0x4ade80, 0xc084fc, 0xfb923c, 0xf43f5e, 0x22d3ee,
];

function colToX(col) {
  return (col - 2) * COL_SPACING;
}

function colRowToPos(row, col, radius = DRUM_RADIUS, bounceTheta = 0) {
  const theta = (1 - row) * ROW_ANGLE + bounceTheta;
  return {
    x: colToX(col),
    y: radius * Math.sin(theta),
    z: DRUM_CENTER_Z + radius * Math.cos(theta),
    theta,
  };
}

function createRoundedGlowTileTexture(hexColor = '#fde047') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  const drawRoundedRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Soft radial inner spotlight
  const bg = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size * 0.56);
  bg.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  bg.addColorStop(0.65, 'rgba(250, 204, 21, 0.14)');
  bg.addColorStop(1, 'rgba(250, 204, 21, 0.0)');
  ctx.fillStyle = bg;
  drawRoundedRect(14, 14, size - 28, size - 28, 34);
  ctx.fill();

  // Outer soft neon bloom border
  ctx.save();
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 10;
  drawRoundedRect(18, 18, size - 36, size - 36, 30);
  ctx.stroke();
  ctx.restore();

  // Crisp white-gold inner rim
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  drawRoundedRect(21, 21, size - 42, size - 42, 27);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCandyCaneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#e11d48';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 160, 256);
    ctx.lineTo(i + 128, 256);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function CandySlot3DCanvas({
  spinSequence,
  cameraPreset = 'arcade',
  highlightedPaylineIndex = null,
  onSpinRequest,
  onStepAnnouncement,
  onSequenceComplete,
  onHoverSymbol,
  onSelectWinningLine,
  disabled,
}) {
  const mountRef = useRef(null);
  const callbacksRef = useRef({
    onSpinRequest,
    onStepAnnouncement,
    onSequenceComplete,
    onHoverSymbol,
    onSelectWinningLine,
  });
  callbacksRef.current = {
    onSpinRequest,
    onStepAnnouncement,
    onSequenceComplete,
    onHoverSymbol,
    onSelectWinningLine,
  };

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const cameraPresetRef = useRef(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const highlightedPaylineRef = useRef(highlightedPaylineIndex);
  highlightedPaylineRef.current = highlightedPaylineIndex;

  const stateRef = useRef({
    mode: 'IDLE',
    gridCodes: DEFAULT_GRID.map((r) => [...r]),
    cellMeshes: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    spinStrips: Array.from({ length: COLS }, () => []),
    colStopped: Array(COLS).fill(true),
    colLockTimes: Array(COLS).fill(0),
    colBounce: Array(COLS).fill(0),
    sequence: null,
    stepIdx: 0,
    phaseTimer: 0,
    turbo: false,
    winningCellSet: new Set(),
    dropTargets: [],
    leverPull: 0,
    leverTarget: 0,
    cameraShake: 0,
    hoveredMesh: null,
  });

  useEffect(() => {
    if (!spinSequence || !spinSequence.cascades || spinSequence.cascades.length === 0) {
      return;
    }
    const st = stateRef.current;
    st.sequence = spinSequence;
    st.stepIdx = 0;
    st.turbo = Boolean(spinSequence.turbo);
    st.mode = 'SPINNING';
    st.phaseTimer = 0;
    st.winningCellSet = new Set();
    st.clearPaylinesOnSpin = true;
    st.leverPull = Math.max(st.leverPull, 0.88);
    st.leverTarget = 0;

    const baseLock = st.turbo ? 0.75 : 1.65;
    const stepLock = st.turbo ? 0.2 : 0.45;
    for (let c = 0; c < COLS; c++) {
      st.colStopped[c] = false;
      st.colLockTimes[c] = baseLock + c * stepLock;
      st.colBounce[c] = 0;
    }
  }, [spinSequence]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.28, 8.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);

    // Strict clipping planes so gently curved drum candies stay cleanly inside the cabinet window
    const reelClipPlanes = [
      new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.04),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), 2.04),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.55),
    ];

    const clipCandyMesh = (group) => {
      group.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const cm = m.clone();
            cm.clippingPlanes = reelClipPlanes;
            return cm;
          });
        } else {
          child.material = child.material.clone();
          child.material.clippingPlanes = reelClipPlanes;
        }
      });
      return group;
    };

    // Subtle Studio Reflection + Saturated Candy Lighting (no grey washout!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.35;

    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(4, 8, 9);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffe4f5, 0.65);
    fillLight.position.set(-5, -3, 6);
    scene.add(fillLight);

    const warmGoldGlow = new THREE.PointLight(0xfde047, 1.8, 15);
    warmGoldGlow.position.set(0, 0.5, 3.6);
    scene.add(warmGoldGlow);

    const pinkRim = new THREE.PointLight(0xff2e93, 2.0, 16);
    pinkRim.position.set(-5.5, 2.5, 4);
    scene.add(pinkRim);

    const cabinetRoot = new THREE.Group();
    scene.add(cabinetRoot);

    // 1. Deep Velvet Royal-Purple Cabinet Housing & Curved Drum Divider Hoops
    const backPlane = new THREE.Mesh(
      new THREE.BoxGeometry(7.75, 4.35, 0.55),
      new THREE.MeshPhysicalMaterial({
        color: 0x1e023a,
        emissive: 0x120124,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.15,
        clearcoat: 1.0,
      })
    );
    backPlane.position.set(0, 0, -1.05);
    cabinetRoot.add(backPlane);

    // Subtle side inner trims framed cleanly inside the candy-cane pillars
    const cheekMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b0764,
      emissive: 0x1e023a,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      clearcoat: 0.3,
      clippingPlanes: reelClipPlanes,
    });
    [-3.68, 3.68].forEach((cx) => {
      const cheek = new THREE.Mesh(
        new THREE.CylinderGeometry(DRUM_BARREL_RADIUS + 0.08, DRUM_BARREL_RADIUS + 0.08, 0.14, 48),
        cheekMat
      );
      cheek.rotation.z = Math.PI / 2;
      cheek.position.set(cx, 0, DRUM_CENTER_Z);
      cabinetRoot.add(cheek);
    });

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    // Sleek Golden Divider Arcs matching the subtle reel curve
    for (let i = 0; i < 4; i++) {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(DRUM_BARREL_RADIUS + 0.2, 0.04, 14, 40, Math.PI * 0.3),
        goldMat
      );
      hoop.rotation.y = Math.PI / 2;
      hoop.rotation.z = -Math.PI * 0.15;
      hoop.position.set(-2.19 + i * COL_SPACING, 0, DRUM_CENTER_Z);
      cabinetRoot.add(hoop);
    }

    // Golden Top & Bottom Curved Rim Bars (aligned with cylinder arc edge)
    const goldTopBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 7.75, 10, 20), goldMat);
    goldTopBar.rotation.z = Math.PI / 2;
    goldTopBar.position.set(0, 2.16, -0.18);
    const goldBotBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 8.15, 10, 20), goldMat);
    goldBotBar.rotation.z = Math.PI / 2;
    goldBotBar.position.set(0, -2.16, -0.16);
    cabinetRoot.add(goldTopBar, goldBotBar);

    // Pink Frosted Plinth Base with Glowing Marquee Bulbs
    const pinkIcingMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f8e,
      emissive: 0x9d174d,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xf9a8d4),
    });

    const basePlinth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 8.3, 12, 24),
      pinkIcingMat
    );
    basePlinth.rotation.z = Math.PI / 2;
    basePlinth.position.set(0, -2.54, -0.08);
    basePlinth.scale.set(0.95, 1.0, 1.45);
    cabinetRoot.add(basePlinth);

    const marqueeBulbs = [];
    for (let i = 0; i < 13; i++) {
      const bx = -3.72 + i * 0.62;
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.7,
      });
      const bulbTop = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), bMat);
      bulbTop.position.set(bx, 2.22, 0.28);
      const bulbBot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), bMat);
      bulbBot.position.set(bx, -2.22, 0.28);
      cabinetRoot.add(bulbTop, bulbBot);
      marqueeBulbs.push(bulbTop, bulbBot);
    }

    // 2. Peppermint Candy-Cane Diagonal-Striped Pillars
    const caneTex = createCandyCaneTexture();
    const caneMat = new THREE.MeshPhysicalMaterial({
      map: caneTex,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    [-4.1, 4.1].forEach((px) => {
      const pillar = new THREE.Group();
      pillar.position.set(px, 0, -0.1);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 4.55, 28), caneMat);
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.09, 14, 24), goldMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.y = 2.26;
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 14, 24), goldMat);
      base.rotation.x = Math.PI / 2;
      base.position.y = -2.26;
      pillar.add(body, cap, base);
      cabinetRoot.add(pillar);
    });

    // 3. Smooth Continuous Melting Pink Frosting Roof + Sprinkles + Full Royal Crown!
    const roofGroup = new THREE.Group();
    cabinetRoot.add(roofGroup);

    const icingShape = new THREE.Shape();
    icingShape.moveTo(-4.15, 2.38);
    // Smooth domed roof top
    icingShape.quadraticCurveTo(0, 3.35, 4.15, 2.38);
    // Organic continuous dripping icing waves right-to-left
    const dripPoints = [
      [4.15, 2.38, 3.85, 2.08, 3.55, 2.35],
      [3.55, 2.35, 3.2, 2.22, 2.9, 2.42],
      [2.9, 2.42, 2.45, 2.04, 2.05, 2.36],
      [2.05, 2.36, 1.55, 2.18, 1.15, 2.44],
      [1.15, 2.44, 0.72, 2.0, 0.35, 2.38],
      [0.35, 2.38, -0.05, 2.2, -0.45, 2.42],
      [-0.45, 2.42, -0.92, 2.02, -1.35, 2.36],
      [-1.35, 2.36, -1.85, 2.22, -2.25, 2.42],
      [-2.25, 2.42, -2.75, 2.06, -3.15, 2.36],
      [-3.15, 2.36, -3.65, 2.18, -4.15, 2.38],
    ];
    dripPoints.forEach(([x0, y0, cx, cy, x1, y1]) => {
      void x0;
      void y0;
      icingShape.quadraticCurveTo(cx, cy, x1, y1);
    });
    icingShape.closePath();

    const icingGeo = new THREE.ExtrudeGeometry(icingShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.14,
      bevelSegments: 8,
      curveSegments: 24,
    });
    const icingMesh = new THREE.Mesh(icingGeo, pinkIcingMat);
    icingMesh.position.set(0, 0.06, -0.36);
    roofGroup.add(icingMesh);

    // Subtle pastel cream sugar glaze ribbon along upper dome
    const glazeRibbon = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 6.2, 10, 20),
      makeCandyMaterial('#fbcfe8', '#f472b6', 0.1, 0.02, 1.0)
    );
    glazeRibbon.rotation.z = Math.PI / 2;
    glazeRibbon.position.set(0, 2.95, 0.18);
    roofGroup.add(glazeRibbon);

    // Vibrant Glossy Rainbow Sprinkles & Sugar Pearls across the frosting
    const sprPalette = [0xfde047, 0x38bdf8, 0x4ade80, 0xf43f5e, 0xc084fc, 0xffffff];
    for (let i = 0; i < 32; i++) {
      const sp = new THREE.Mesh(
        i % 4 === 0 ? new THREE.SphereGeometry(0.068, 12, 12) : new THREE.CapsuleGeometry(0.046, 0.17, 6, 10),
        makeCandyMaterial(sprPalette[i % sprPalette.length], sprPalette[i % sprPalette.length], 0.08, 0.05)
      );
      sp.position.set(
        -3.5 + (i / 31) * 7.0,
        2.68 + Math.sin(i * 1.7) * 0.18,
        0.52 + Math.cos(i * 1.3) * 0.08
      );
      sp.rotation.z = Math.sin(i * 2.5) * 1.25;
      sp.rotation.x = 0.25;
      roofGroup.add(sp);
    }

    // Golden Corner Jewel Medallions on the 4 frame corners
    [
      [-4.1, 2.24],
      [4.1, 2.24],
      [-4.1, -2.24],
      [4.1, -2.24],
    ].forEach(([mx, my]) => {
      const med = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
      med.position.set(mx, my, 0.34);
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 14),
        makeCandyMaterial('#ec4899', '#be185d', 0.04, 0.2, 1.0)
      );
      gem.position.set(mx, my, 0.5);
      cabinetRoot.add(med, gem);
    });

    // Cute 3D Foreground Candies resting on the Pink Plinth Ledge
    const ledgeColors = ['#0284c7', '#f97316', '#16a34a'];
    [-2.75, 2.65, 3.35].forEach((lx, idx) => {
      const cMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 18, 18),
        makeCandyMaterial(ledgeColors[idx], ledgeColors[idx], 0.06, 0.06)
      );
      cMesh.scale.set(1.25, 0.88, 0.95);
      cMesh.position.set(lx, -2.42, 0.56);
      cabinetRoot.add(cMesh);
    });

    // Full Royal Golden Crown with Velvet Cushion & Multi-Gem Studs
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 3.24, 0.1);
    cabinetRoot.add(crownGroup);

    const crownVelvet = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeCandyMaterial('#9d174d', '#500724', 0.45, 0.05, 0.2)
    );
    crownVelvet.position.y = 0.05;
    crownGroup.add(crownVelvet);

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.74, 0.42, 28), goldMat);
    crownGroup.add(crownBand);

    for (let i = 0; i < 5; i++) {
      const angle = ((i - 2) / 2.15) * 0.92;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 14), goldMat);
      spike.position.set(Math.sin(angle) * 0.68, 0.38, Math.cos(angle) * 0.24 - 0.1);
      spike.rotation.z = -angle * 0.35;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), goldMat);
      pearl.position.set(spike.position.x * 1.08, 0.66, spike.position.z);
      crownGroup.add(spike, pearl);
    }

    // Center Amethyst + Flanking Ruby & Sapphire Gems on the Crown Band
    const centerGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      makeCandyMaterial('#a855f7', '#7e22ce', 0.04, 0.2, 1.0)
    );
    centerGem.position.set(0, 0.04, 0.82);
    centerGem.scale.set(0.9, 1.22, 0.55);
    crownGroup.add(centerGem);

    [
      [-0.46, '#ef4444', '#991b1b'],
      [0.46, '#38bdf8', '#0284c7'],
    ].forEach(([gx, col, em]) => {
      const sideGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        makeCandyMaterial(col, em, 0.04, 0.2, 1.0)
      );
      sideGem.position.set(gx, 0.02, 0.72);
      sideGem.scale.set(0.85, 1.15, 0.55);
      crownGroup.add(sideGem);
    });

    // 4. Right-Side Interactive 3D Pull Lever (Golden Arm + Big Glossy Red Ball)
    const leverSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.52, 22), goldMat);
    leverSocket.rotation.z = Math.PI / 2;
    leverSocket.position.set(4.54, -0.32, -0.02);
    cabinetRoot.add(leverSocket);

    const leverArmGroup = new THREE.Group();
    leverArmGroup.position.set(4.84, -0.32, -0.02);
    cabinetRoot.add(leverArmGroup);

    const leverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 2.0, 16), goldMat);
    leverRod.position.y = 1.0;
    leverArmGroup.add(leverRod);

    const leverKnobMat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.32,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    });
    const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.46, 30, 30), leverKnobMat);
    leverKnob.position.y = 2.12;
    leverKnob.userData = { isLever: true };
    leverRod.userData = { isLever: true };
    leverArmGroup.add(leverKnob);

    // 5. 5 Rotating 3D Cylindrical Drum Reels + Dynamic Effects Groups
    const reelsGroup = new THREE.Group();
    cabinetRoot.add(reelsGroup);

    const drumGroups = [];
    const drumBarrelMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b0764,
      emissive: 0x240247,
      emissiveIntensity: 0.38,
      roughness: 0.45,
      metalness: 0.06,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
      clippingPlanes: reelClipPlanes,
    });
    const drumBandMat = new THREE.MeshPhysicalMaterial({
      color: 0x6b21a8,
      emissive: 0x3b0764,
      emissiveIntensity: 0.22,
      roughness: 0.4,
      clearcoat: 0.2,
      clippingPlanes: reelClipPlanes,
    });

    for (let c = 0; c < COLS; c++) {
      const dGroup = new THREE.Group();
      dGroup.position.set(colToX(c), 0, DRUM_CENTER_Z);

      // Gentle subtly curved reel backing
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(DRUM_BARREL_RADIUS, DRUM_BARREL_RADIUS, 1.36, 64),
        drumBarrelMat
      );
      barrel.rotation.z = Math.PI / 2;
      dGroup.add(barrel);

      // Subtle cell divider bands aligned to 22 slots around the large arc
      const slots = 22;
      for (let k = 0; k < slots; k++) {
        const ang = (k / slots) * Math.PI * 2 + Math.PI / slots;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.025, 0.04), drumBandMat);
        bar.position.set(
          0,
          (DRUM_BARREL_RADIUS + 0.01) * Math.sin(ang),
          (DRUM_BARREL_RADIUS + 0.01) * Math.cos(ang)
        );
        bar.rotation.x = -ang;
        dGroup.add(bar);
      }

      reelsGroup.add(dGroup);
      drumGroups.push(dGroup);
    }

    const paylineGroup = new THREE.Group();
    cabinetRoot.add(paylineGroup);

    const particleGroup = new THREE.Group();
    cabinetRoot.add(particleGroup);
    const activeParticles = [];

    const st = stateRef.current;

    const rebuildAllCells = (gridCodes) => {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (st.cellMeshes[r][c]) {
            reelsGroup.remove(st.cellMeshes[r][c]);
          }
          const code = gridCodes[r][c];
          const mesh = clipCandyMesh(createCandyMesh(code));
          const p = colRowToPos(r, c);
          mesh.position.set(p.x, p.y, p.z);
          mesh.rotation.x = -p.theta;
          mesh.scale.set(1.24, 1.24, 0.56);
          mesh.userData = { symbolCode: code, row: r, col: c };
          reelsGroup.add(mesh);
          st.cellMeshes[r][c] = mesh;
        }
      }
    };
    rebuildAllCells(st.gridCodes);

    // 22 candies evenly spaced around the subtle 4.48-radius wheel for smooth arcade spin!
    for (let c = 0; c < COLS; c++) {
      const strip = [];
      const slots = 22;
      for (let i = 0; i < slots; i++) {
        const code = FALLBACK_CODES[(c * 3 + i) % FALLBACK_CODES.length];
        const m = clipCandyMesh(createCandyMesh(code));
        const ang = (i / slots) * Math.PI * 2;
        m.position.set(0, DRUM_RADIUS * Math.sin(ang), DRUM_RADIUS * Math.cos(ang));
        m.rotation.x = -ang;
        m.scale.set(1.24, 1.24, 0.56);
        m.visible = false;
        drumGroups[c].add(m);
        strip.push(m);
      }
      st.spinStrips[c] = strip;
    }

    const glowTexCache = {};
    const getGlowTileTex = (hexStr) => {
      if (!glowTexCache[hexStr]) {
        glowTexCache[hexStr] = createRoundedGlowTileTexture(hexStr);
      }
      return glowTexCache[hexStr];
    };

    let paylineAnimItems = { lines: [], halos: [] };

    const clearPaylines = () => {
      paylineAnimItems = { lines: [], halos: [] };
      while (paylineGroup.children.length > 0) {
        const child = paylineGroup.children[0];
        paylineGroup.remove(child);
        child.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) obj.material.dispose();
        });
      }
    };

    const drawPaylines = (winningLines) => {
      clearPaylines();
      if (!winningLines || winningLines.length === 0) return;

      const haloMap = new Map();

      winningLines.forEach((wl, idx) => {
        if (!wl.cells || wl.cells.length < 2) return;
        const color = PAYLINE_COLORS[(wl.paylineIndex + idx) % PAYLINE_COLORS.length];
        const hexStr = '#' + new THREE.Color(color).getHexString();

        // Build surface-hugging arc points so diagonal lines glide smoothly over the curved drum without clipping inside it
        const pts = [];
        const beamRadius = DRUM_BARREL_RADIUS + 0.13;
        for (let i = 0; i < wl.cells.length; i++) {
          const curr = wl.cells[i];
          const cp = colRowToPos(curr.row, curr.col, beamRadius);
          pts.push(new THREE.Vector3(cp.x, cp.y, cp.z));
          if (i < wl.cells.length - 1) {
            const next = wl.cells[i + 1];
            const thetaA = (1 - curr.row) * ROW_ANGLE;
            const thetaB = (1 - next.row) * ROW_ANGLE;
            const xA = colToX(curr.col);
            const xB = colToX(next.col);
            for (let s = 1; s <= 3; s++) {
              const frac = s / 4;
              const th = thetaA + (thetaB - thetaA) * frac;
              pts.push(
                new THREE.Vector3(
                  xA + (xB - xA) * frac,
                  beamRadius * Math.sin(th),
                  DRUM_CENTER_Z + beamRadius * Math.cos(th)
                )
              );
            }
          }
        }
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08);

        // 1. Sleek Neon Aura Laser Tube aligned through candy centers
        const auraGeo = new THREE.TubeGeometry(curve, 36, 0.036, 8, false);
        const auraMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        paylineGroup.add(new THREE.Mesh(auraGeo, auraMat));

        // 2. Crisp Bright White Core Beam
        const coreGeo = new THREE.TubeGeometry(curve, 36, 0.013, 8, false);
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.92,
        });
        paylineGroup.add(new THREE.Mesh(coreGeo, coreMat));

        // 3. Smooth Glowing Spark Orb racing along the payline
        const sparks = [0, 0.5].map((phase) => {
          const sparkMat = new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.95,
          });
          const spark = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), sparkMat);
          paylineGroup.add(spark);
          return { mesh: spark, mat: sparkMat, phase };
        });

        paylineAnimItems.lines.push({
          paylineIndex: wl.paylineIndex,
          curve,
          auraMat,
          coreMat,
          sparks,
          color,
          cells: wl.cells,
        });

        // 4. Smooth Rounded Neon Pocket Frame (zero jagged polygon edges!)
        wl.cells.forEach((cell) => {
          const key = `${cell.row}:${cell.col}`;
          let entry = haloMap.get(key);
          if (!entry) {
            const tileMat = new THREE.MeshBasicMaterial({
              map: getGlowTileTex(hexStr),
              transparent: true,
              opacity: 0.95,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            });
            const tilePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.12), tileMat);
            const tp = colRowToPos(cell.row, cell.col, DRUM_BARREL_RADIUS + 0.025);
            tilePlane.position.set(tp.x, tp.y, tp.z);
            tilePlane.rotation.x = -tp.theta;
            paylineGroup.add(tilePlane);

            entry = {
              group: tilePlane,
              innerMat: tileMat,
              row: cell.row,
              col: cell.col,
              paylineIndices: new Set(),
            };
            haloMap.set(key, entry);
            paylineAnimItems.halos.push(entry);
          }
          entry.paylineIndices.add(wl.paylineIndex);
        });
      });
    };

    const spawnBurstAt = (row, col, colorHex = 0xfde047) => {
      const origin = colRowToPos(row, col, DRUM_RADIUS + 0.22);
      for (let i = 0; i < 14; i++) {
        const p = new THREE.Mesh(
          i % 3 === 0 ? new THREE.SphereGeometry(0.085, 8, 8) : new THREE.OctahedronGeometry(0.09, 0),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? colorHex : 0xff79c6,
            transparent: true,
            opacity: 1,
          })
        );
        p.position.set(origin.x, origin.y, origin.z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 3.4;
        activeParticles.push({
          mesh: p,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 1.4,
          vz: 0.5 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.3,
        });
        particleGroup.add(p);
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerNormX = 0;
    let pointerNormY = 0;
    let draggingLever = false;
    let dragStartY = 0;

    const updatePointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNormX = pointer.x;
      pointerNormY = pointer.y;
    };

    const onPointerMove = (e) => {
      updatePointer(e);
      if (draggingLever) {
        const dy = Math.max(0, Math.min(1, (e.clientY - dragStartY) / 100));
        st.leverPull = dy * 0.95;
        if (dy > 0.65 && !disabledRef.current && st.mode === 'IDLE') {
          draggingLever = false;
          st.leverTarget = 0;
          soundFX.playLeverPull();
          callbacksRef.current.onSpinRequest?.();
        }
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const leverHits = raycaster.intersectObjects([leverKnob, leverRod], false);
      if (leverHits.length > 0 && st.mode === 'IDLE' && !disabledRef.current) {
        renderer.domElement.style.cursor = 'grab';
        leverKnobMat.emissiveIntensity = 0.85;
        callbacksRef.current.onHoverSymbol?.(null);
        st.hoveredMesh = null;
        return;
      }

      leverKnobMat.emissiveIntensity = 0.32;
      const cellTargets = st.cellMeshes.flat().filter(Boolean);
      const hits = raycaster.intersectObjects(cellTargets, true);
      if (hits.length > 0 && st.mode === 'IDLE') {
        let obj = hits[0].object;
        while (obj && !obj.userData?.symbolCode && obj.parent) {
          obj = obj.parent;
        }
        if (obj?.userData?.symbolCode) {
          renderer.domElement.style.cursor = 'pointer';
          st.hoveredMesh = obj;
          callbacksRef.current.onHoverSymbol?.(obj.userData.symbolCode);
          return;
        }
      }
      renderer.domElement.style.cursor = 'default';
      st.hoveredMesh = null;
      callbacksRef.current.onHoverSymbol?.(null);
    };

    const onPointerDown = (e) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const leverHits = raycaster.intersectObjects([leverKnob, leverRod], false);
      if (leverHits.length > 0 && st.mode === 'IDLE' && !disabledRef.current) {
        draggingLever = true;
        dragStartY = e.clientY;
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      const cellTargets = st.cellMeshes.flat().filter(Boolean);
      const hits = raycaster.intersectObjects(cellTargets, true);
      if (hits.length > 0) {
        soundFX.playClick();
        let obj = hits[0].object;
        while (obj && !obj.userData?.symbolCode && obj.parent) {
          obj = obj.parent;
        }
        if (obj) {
          obj.scale.set(1.34, 1.34, 0.62);
          const { row, col, symbolCode } = obj.userData;
          st.hoveredMesh = obj;
          callbacksRef.current.onHoverSymbol?.(symbolCode);
          spawnBurstAt(row, col, 0xfde047);
          const matchingLine = paylineAnimItems.lines.find((l) =>
            l.cells.some((c) => c.row === row && c.col === col)
          );
          if (matchingLine) {
            callbacksRef.current.onSelectWinningLine?.(matchingLine.paylineIndex);
          }
        }
      } else {
        st.hoveredMesh = null;
        callbacksRef.current.onHoverSymbol?.(null);
      }
    };

    const onPointerUp = () => {
      if (draggingLever) {
        draggingLever = false;
        if (st.leverPull > 0.1 && st.mode === 'IDLE' && !disabledRef.current) {
          soundFX.playLeverPull();
          callbacksRef.current.onSpinRequest?.();
        }
        st.leverTarget = 0;
        renderer.domElement.style.cursor = 'default';
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let tickAccumulator = 0;

    const beginStepEvaluation = () => {
      const step = st.sequence.cascades[st.stepIdx];
      st.winningCellSet = new Set(
        (step.winningCells || []).map((c) => `${c.row}:${c.col}`)
      );

      if (st.winningCellSet.size > 0) {
        st.mode = 'WIN_HIGHLIGHT';
        st.phaseTimer = 0;
        drawPaylines(step.winningLines);
        soundFX.playCascadeCrush(st.stepIdx);
        callbacksRef.current.onStepAnnouncement?.(step);

        if (st.stepIdx >= 1 || step.stepWin >= 100) {
          st.cameraShake = 0.22;
        }
        step.winningCells.forEach((cell) => {
          spawnBurstAt(cell.row, cell.col, 0xfde047);
        });
      } else {
        clearPaylines();
        st.mode = 'IDLE';
        callbacksRef.current.onSequenceComplete?.();
      }
    };

    const startCascadeDrop = () => {
      const nextStepIdx = st.stepIdx + 1;
      if (nextStepIdx >= st.sequence.cascades.length) {
        clearPaylines();
        st.mode = 'IDLE';
        callbacksRef.current.onSequenceComplete?.();
        return;
      }

      clearPaylines();
      const nextGrid = st.sequence.cascades[nextStepIdx].grid;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (st.winningCellSet.has(`${r}:${c}`) && st.cellMeshes[r][c]) {
            reelsGroup.remove(st.cellMeshes[r][c]);
            st.cellMeshes[r][c] = null;
          }
        }
      }

      st.dropTargets = [];
      for (let c = 0; c < COLS; c++) {
        const survivors = [];
        for (let r = ROWS - 1; r >= 0; r--) {
          if (st.cellMeshes[r][c]) {
            survivors.push(st.cellMeshes[r][c]);
            st.cellMeshes[r][c] = null;
          }
        }

        let survIdx = 0;
        for (let r = ROWS - 1; r >= 0; r--) {
          const targetCode = nextGrid[r][c];
          if (survIdx < survivors.length && survivors[survIdx].userData.symbolCode === targetCode) {
            const m = survivors[survIdx++];
            m.userData.row = r;
            m.userData.col = c;
            st.cellMeshes[r][c] = m;
            st.dropTargets.push({
              mesh: m,
              startY: m.position.y,
              targetY: colRowToPos(r, c).y,
              progress: 0,
            });
          } else {
            const m = clipCandyMesh(createCandyMesh(targetCode));
            const targetPos = colRowToPos(r, c);
            const spawnY = targetPos.y + 4.3 + (ROWS - r) * 0.45;
            m.position.set(targetPos.x, spawnY, targetPos.z);
            m.scale.setScalar(0.95);
            m.userData = { symbolCode: targetCode, row: r, col: c };
            reelsGroup.add(m);
            st.cellMeshes[r][c] = m;
            st.dropTargets.push({
              mesh: m,
              startY: spawnY,
              targetY: targetPos.y,
              progress: 0,
            });
          }
        }
        while (survIdx < survivors.length) {
          reelsGroup.remove(survivors[survIdx++]);
        }
      }

      st.gridCodes = nextGrid.map((r) => [...r]);
      st.stepIdx = nextStepIdx;
      st.mode = 'CASCADE_DROP';
      st.phaseTimer = 0;
    };

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      marqueeBulbs.forEach((b, idx) => {
        const pulse = Math.sin(t * 5.5 - idx * 0.6) * 0.5 + 0.5;
        b.material.emissiveIntensity = 0.75 + pulse * 1.65;
      });

      if (!draggingLever) {
        st.leverPull += (st.leverTarget - st.leverPull) * Math.min(1, dt * 10);
      }
      leverArmGroup.rotation.x = st.leverPull;

      // Big, heroic machine framing — dynamically fits full width + lever on portrait phones too!
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const aspect = cw / ch;
      const isWide = cw >= 900;
      const isPortraitOrNarrow = aspect < 1.18;

      const targetCabinetX = isWide ? 0.55 : isPortraitOrNarrow ? -0.18 : 0;
      cabinetRoot.position.x += (targetCabinetX - cabinetRoot.position.x) * 0.1;

      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const fitWidthZ = 5.15 / (tanHalfFov * Math.max(0.38, aspect));
      const fitHeightZ = 3.1 / tanHalfFov;

      const preset = cameraPresetRef.current;
      let targetCamX = 0;
      let targetCamY = isPortraitOrNarrow ? 0.65 : 0.68;
      let targetCamZ = isWide ? 9.55 : Math.max(9.8, fitWidthZ, fitHeightZ);
      if (preset === 'closeup') {
        targetCamZ = isWide ? 7.75 : Math.max(7.75, fitWidthZ * 0.88);
        targetCamY = 0.35;
      } else if (preset === 'dramatic') {
        targetCamX = isPortraitOrNarrow ? -0.55 : -1.1;
        targetCamY = 1.05;
        targetCamZ = isWide ? 9.75 : Math.max(9.75, fitWidthZ);
      }
      if (st.cameraShake > 0.005) {
        targetCamX += (Math.random() - 0.5) * st.cameraShake;
        targetCamY += (Math.random() - 0.5) * st.cameraShake;
        st.cameraShake *= 0.88;
      }
      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.y += (targetCamY - camera.position.y) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(cabinetRoot.position.x * 0.48, isPortraitOrNarrow ? 0.42 : 0.56, 0);

      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particleGroup.remove(p.mesh);
          p.mesh.geometry.dispose();
          p.mesh.material.dispose();
          activeParticles.splice(i, 1);
          continue;
        }
        p.vy -= 9.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 5;
        const alpha = 1 - p.life / p.maxLife;
        p.mesh.material.opacity = alpha;
        p.mesh.scale.setScalar(0.5 + alpha * 0.7);
      }

      // Animate glowing payline lasers, racing energy sparks & orbiting starburst halos
      const focusLine = highlightedPaylineRef.current;
      const hasFocus = focusLine !== null && focusLine !== undefined;

      paylineAnimItems.lines.forEach((item, idx) => {
        const isFocused = !hasFocus || item.paylineIndex === focusLine;
        const pulse = 0.75 + Math.sin(t * 7 + idx) * 0.25;
        item.auraMat.opacity = isFocused ? (hasFocus ? 0.68 : 0.42 * pulse) : 0.07;
        item.coreMat.opacity = isFocused ? 0.96 : 0.14;
        const speed = isFocused && hasFocus ? 1.15 : 0.68;

        item.sparks.forEach((sp) => {
          const u = (t * speed + sp.phase + idx * 0.17) % 1;
          const pt = item.curve.getPointAt(u);
          sp.mesh.position.set(pt.x, pt.y, pt.z + 0.08);
          sp.mesh.rotation.z += dt * 9;
          sp.mesh.rotation.y += dt * 7;
          sp.mesh.scale.setScalar(isFocused ? 1.0 + Math.sin(t * 14) * 0.25 : 0.4);
          sp.mat.opacity = isFocused ? 0.98 : 0.15;
        });
      });

      paylineAnimItems.halos.forEach((h, idx) => {
        const isFocused = !hasFocus || h.paylineIndices.has(focusLine);
        const s = isFocused ? 1.0 + Math.sin(t * 6 + idx * 0.7) * 0.035 : 0.94;
        h.group.scale.setScalar(s);
        h.innerMat.opacity = isFocused ? (hasFocus ? 1.0 : 0.85 + Math.sin(t * 7 + idx) * 0.15) : 0.12;
      });

      // Settle drum bounce rotation across all modes so Column 5 always aligns to exact 0
      for (let c = 0; c < COLS; c++) {
        if (st.mode !== 'SPINNING' || st.colStopped[c]) {
          if (st.colBounce[c] > 0.001) {
            st.colBounce[c] *= 0.82;
            if (st.colBounce[c] <= 0.001) st.colBounce[c] = 0;
            drumGroups[c].rotation.x = st.colBounce[c];
          } else {
            drumGroups[c].rotation.x = 0;
          }
        }
      }

      if (st.mode === 'IDLE') {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const m = st.cellMeshes[r][c];
            if (!m) continue;
            const isHovered = m === st.hoveredMesh;
            const isWinningCell = st.winningCellSet.has(`${r}:${c}`);
            const hasActiveWin = st.winningCellSet.size > 0;
            const isFocusCell =
              hasFocus &&
              paylineAnimItems.lines.some(
                (l) =>
                  l.paylineIndex === focusLine &&
                  l.cells.some((cell) => cell.row === r && cell.col === c)
              );
            const targetScale = isFocusCell
              ? 1.36
              : isWinningCell
              ? 1.31
              : isHovered
              ? 1.30
              : hasActiveWin
              ? 1.10
              : 1.24;
            const targetScaleZ = targetScale * 0.46;
            const basePos = colRowToPos(
              r,
              c,
              isWinningCell || isFocusCell ? DRUM_RADIUS + 0.04 : DRUM_RADIUS,
              -st.colBounce[c]
            );
            m.scale.x += (targetScale - m.scale.x) * 0.12;
            m.scale.y += (targetScale - m.scale.y) * 0.12;
            m.scale.z += (targetScaleZ - m.scale.z) * 0.12;
            m.position.x += (basePos.x - m.position.x) * 0.12;
            m.position.y += (basePos.y + Math.sin(t * 2.0 + c + r) * 0.02 - m.position.y) * 0.12;
            m.position.z += (basePos.z - m.position.z) * 0.12;
            m.rotation.x = -basePos.theta;
            if (isWinningCell || isFocusCell) {
              m.rotation.y = Math.sin(t * 3.6 + c * 0.6) * 0.34;
            } else {
              m.rotation.y =
                Math.sin(t * 1.4 + c * 0.5 + r * 0.7) * 0.14 + (isHovered ? Math.sin(t * 5) * 0.25 : 0);
            }
          }
        }
      } else if (st.mode === 'SPINNING') {
        if (st.clearPaylinesOnSpin) {
          st.clearPaylinesOnSpin = false;
          clearPaylines();
        }
        st.phaseTimer += dt;
        tickAccumulator += dt;
        if (tickAccumulator >= 0.07) {
          tickAccumulator = 0;
          soundFX.playReelTick();
        }

        const targetGrid = st.sequence.cascades[0].grid;
        const spinAngularSpeed = st.turbo ? 6.4 : 4.6;
        let allStopped = true;

        for (let c = 0; c < COLS; c++) {
          if (!st.colStopped[c]) {
            allStopped = false;
            for (let r = 0; r < ROWS; r++) {
              if (st.cellMeshes[r][c]) st.cellMeshes[r][c].visible = false;
            }
            st.spinStrips[c].forEach((m) => {
              m.visible = true;
            });
            // Rotate the gently curved reel wheel smoothly around X!
            drumGroups[c].rotation.x += spinAngularSpeed * dt;

            if (st.phaseTimer >= st.colLockTimes[c]) {
              st.colStopped[c] = true;
              st.colBounce[c] = 0.09;
              drumGroups[c].rotation.x = 0.09;
              soundFX.playReelStop(c);
              st.spinStrips[c].forEach((m) => (m.visible = false));
              for (let r = 0; r < ROWS; r++) {
                if (st.cellMeshes[r][c]) reelsGroup.remove(st.cellMeshes[r][c]);
                const code = targetGrid[r][c];
                const newMesh = clipCandyMesh(createCandyMesh(code));
                const p = colRowToPos(r, c, DRUM_RADIUS, -0.09);
                newMesh.position.set(p.x, p.y, p.z);
                newMesh.rotation.x = -p.theta;
                newMesh.scale.set(1.24, 1.24, 0.56);
                newMesh.userData = { symbolCode: code, row: r, col: c };
                reelsGroup.add(newMesh);
                st.cellMeshes[r][c] = newMesh;
              }
            }
          } else {
            for (let r = 0; r < ROWS; r++) {
              if (st.cellMeshes[r][c]) {
                const p = colRowToPos(r, c, DRUM_RADIUS, -st.colBounce[c]);
                st.cellMeshes[r][c].position.set(p.x, p.y, p.z);
                st.cellMeshes[r][c].rotation.x = -p.theta;
              }
            }
          }
        }

        if (allStopped) {
          soundFX.stopSpinLoop();
          st.gridCodes = targetGrid.map((r) => [...r]);
          beginStepEvaluation();
        }
      } else if (st.mode === 'WIN_HIGHLIGHT') {
        st.phaseTimer += dt;
        const winDuration = st.turbo ? 0.58 : 0.95;

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const m = st.cellMeshes[r][c];
            if (!m) continue;
            if (st.winningCellSet.has(`${r}:${c}`)) {
              const targetS = 1.31 + Math.sin(st.phaseTimer * 5) * 0.035;
              const wp = colRowToPos(r, c, DRUM_RADIUS + 0.04, -st.colBounce[c]);
              m.scale.x += (targetS - m.scale.x) * 0.14;
              m.scale.y += (targetS - m.scale.y) * 0.14;
              m.scale.z += (targetS * 0.46 - m.scale.z) * 0.14;
              m.rotation.y = Math.sin(st.phaseTimer * 5.2 + c * 0.5) * 0.36;
              m.rotation.x = -wp.theta;
              m.position.x += (wp.x - m.position.x) * 0.14;
              m.position.y += (wp.y - m.position.y) * 0.14;
              m.position.z += (wp.z - m.position.z) * 0.14;
            } else {
              const np = colRowToPos(r, c, DRUM_RADIUS - 0.01, -st.colBounce[c]);
              m.scale.x += (1.10 - m.scale.x) * 0.14;
              m.scale.y += (1.10 - m.scale.y) * 0.14;
              m.scale.z += (1.10 * 0.46 - m.scale.z) * 0.14;
              m.rotation.x = -np.theta;
              m.position.x += (np.x - m.position.x) * 0.14;
              m.position.y += (np.y - m.position.y) * 0.14;
              m.position.z += (np.z - m.position.z) * 0.14;
            }
          }
        }

        if (st.phaseTimer >= winDuration) {
          // Keep matched elements big and slowly spinning into IDLE until next spin
          st.mode = 'IDLE';
          callbacksRef.current.onSequenceComplete?.();
        }
      } else if (st.mode === 'CASCADE_DROP') {
        const dropSpeed = st.turbo ? 3.8 : 2.5;
        let allLanded = true;
        st.dropTargets.forEach((item) => {
          item.progress = Math.min(1, item.progress + dt * dropSpeed);
          if (item.progress < 1) allLanded = false;
          const p = item.progress;
          const ease = 1 - Math.pow(1 - p, 3);
          item.mesh.position.y = item.startY + (item.targetY - item.startY) * ease;
          item.mesh.position.z = 0.18;
          item.mesh.scale.setScalar(1.12);
        });

        if (allLanded) {
          beginStepEvaluation();
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      resizeObserver.disconnect();
      envTex.dispose();
      pmrem.dispose();
      Object.values(glowTexCache).forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full select-none touch-none" />;
}
