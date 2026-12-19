import * as THREE from 'three';

export function makeCandyMaterial(color, emissive = '#000000', roughness = 0.06, metalness = 0.05, clearcoat = 1.0) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(emissive),
    emissiveIntensity: 0.1,
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness: 0.03,
    ior: 1.65,
    specularIntensity: 1.0,
    reflectivity: 1.0,
  });
}

// Smooth gradient stripes with soft sugar glow instead of harsh flat white bars
function createSmoothStripedTexture(bgHex, lightHex, stripeHex = '#ffffff', direction = 'horizontal', stripeCount = 3) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0, lightHex);
  bgGrad.addColorStop(0.55, bgHex);
  bgGrad.addColorStop(1, bgHex);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  const step = size / stripeCount;
  const thickness = step * 0.28;

  for (let i = 0; i < stripeCount; i++) {
    const center = i * step + step * 0.5;
    if (direction === 'horizontal') {
      const g = ctx.createLinearGradient(0, center - thickness, 0, center + thickness);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.3, 'rgba(255,255,255,0.88)');
      g.addColorStop(0.5, stripeHex);
      g.addColorStop(0.7, 'rgba(255,255,255,0.88)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, center - thickness, size, thickness * 2);
    } else {
      const g = ctx.createLinearGradient(center - thickness, 0, center + thickness, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.3, 'rgba(255,255,255,0.88)');
      g.addColorStop(0.5, stripeHex);
      g.addColorStop(0.7, 'rgba(255,255,255,0.88)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(center - thickness, 0, thickness * 2, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function normalizeUVs(geo) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const dx = Math.max(0.001, max.x - min.x);
  const dy = Math.max(0.001, max.y - min.y);
  const pos = geo.attributes.position;
  const uvs = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs.setXY(i, (x - min.x) / dx, (y - min.y) / dy);
  }
  uvs.needsUpdate = true;
  return geo;
}

function createTeardropGeo() {
  const pts = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.45) * 0.78;
    const r = Math.sin(t * Math.PI) * Math.pow(1 - t * 0.55, 0.72) * 0.41;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const g = new THREE.LatheGeometry(pts, 36);
  g.scale(0.92, 0.96, 0.58);
  return g;
}

function createRoundedPillowGeo() {
  const s = new THREE.Shape();
  const w = 0.30;
  const h = 0.28;
  const r = 0.095;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.05,
    bevelSegments: 6,
  });
  geo.center();
  return normalizeUVs(geo);
}

function createScallopedClusterGeo() {
  const s = new THREE.Shape();
  const lobes = 6;
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = 0.33 + Math.cos(a * lobes) * 0.048;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 5,
  });
  geo.center();
  return normalizeUVs(geo);
}

const texCache = {};
function getTex(key, creator) {
  if (!texCache[key]) texCache[key] = creator();
  return texCache[key];
}

const geoCache = {
  teardrop: createTeardropGeo(),
  pillow: createRoundedPillowGeo(),
  cluster: createScallopedClusterGeo(),
  sphere: new THREE.SphereGeometry(0.37, 36, 30),
  oval: (() => {
    const g = new THREE.SphereGeometry(0.37, 36, 30);
    g.scale(0.80, 1.04, 0.56);
    return g;
  })(),
  bean: (() => {
    const g = new THREE.CapsuleGeometry(0.18, 0.28, 18, 30);
    g.scale(0.95, 0.95, 0.65);
    return g;
  })(),
  truffle: (() => {
    const g = new THREE.SphereGeometry(0.37, 32, 32);
    g.scale(0.96, 0.96, 0.66);
    return g;
  })(),
  sprinkle: new THREE.SphereGeometry(0.052, 12, 12),
  bonbonCore: new THREE.SphereGeometry(0.29, 28, 28),
  bonbonTwist: new THREE.ConeGeometry(0.17, 0.25, 18),
  bonbonBelt: new THREE.TorusGeometry(0.29, 0.036, 14, 30),
};

const sprinkleColors = ['#fde047', '#ff3b9a', '#38bdf8', '#4ade80', '#fb923c', '#c084fc'];

function makeStripedMaterial(texKey, bgHex, lightHex, dir, count, emissiveHex) {
  const map = getTex(texKey, () => createSmoothStripedTexture(bgHex, lightHex, '#ffffff', dir, count));
  return new THREE.MeshPhysicalMaterial({
    map,
    emissive: new THREE.Color(emissiveHex),
    emissiveIntensity: 0.08,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.65,
    specularIntensity: 1.0,
  });
}

export function createCandyMesh(symbolCode) {
  const group = new THREE.Group();
  group.userData = { symbolCode };

  switch (symbolCode) {
    case 'LEMON_GEM': {
      const mat = makeStripedMaterial('yellowDropV2', '#eab308', '#fef08a', 'horizontal', 3, '#713f12');
      const drop = new THREE.Mesh(geoCache.teardrop, mat);
      group.add(drop);
      break;
    }

    case 'APPLE_RING': {
      const mat = makeStripedMaterial('greenPillowV2', '#16a34a', '#4ade80', 'horizontal', 3, '#052e16');
      const pillow = new THREE.Mesh(geoCache.pillow, mat);
      group.add(pillow);
      break;
    }

    case 'BLUEBERRY_ORB': {
      const mat = makeStripedMaterial('blueOrbV2', '#0284c7', '#38bdf8', 'horizontal', 3, '#082f49');
      const orb = new THREE.Mesh(geoCache.sphere, mat);
      orb.scale.set(0.98, 0.94, 0.58);
      group.add(orb);
      break;
    }

    case 'ORANGE_STAR': {
      const mat = makeStripedMaterial('orangeOvalV2', '#ea580c', '#fb923c', 'horizontal', 3, '#7c2d12');
      const oval = new THREE.Mesh(geoCache.oval, mat);
      group.add(oval);
      break;
    }

    case 'GRAPE_BEAR': {
      // Smooth sculpted scalloped amethyst candy (zero intersecting sphere seams!)
      const mat = makeStripedMaterial('purpleClusterV2', '#7e22ce', '#c084fc', 'vertical', 3, '#3b0764');
      const cluster = new THREE.Mesh(geoCache.cluster, mat);
      group.add(cluster);
      break;
    }

    case 'STRAWBERRY_HEART': {
      const mat = makeStripedMaterial('redBeanV2', '#dc2626', '#fb7185', 'horizontal', 4, '#450a0a');
      const bean = new THREE.Mesh(geoCache.bean, mat);
      bean.rotation.z = 0.48;
      group.add(bean);
      break;
    }

    case 'WILD_PEPPERMINT': {
      // True 3D Sculpted Ruby-Red Twisted Foil Bonbon (no flat square sticker!)
      const rubyMat = makeCandyMaterial('#e11d48', '#881337', 0.08, 0.35, 1.0);
      const foilMat = makeCandyMaterial('#ff4d8d', '#be185d', 0.15, 0.65, 1.0);
      const silverRing = makeCandyMaterial('#fff1f2', '#fda4af', 0.1, 0.45, 1.0);

      const core = new THREE.Mesh(geoCache.bonbonCore, rubyMat);
      core.scale.set(1.02, 0.92, 0.62);
      const twistL = new THREE.Mesh(geoCache.bonbonTwist, foilMat);
      twistL.rotation.z = -Math.PI / 2;
      twistL.scale.set(0.85, 1.0, 0.65);
      twistL.position.x = -0.35;
      const twistR = new THREE.Mesh(geoCache.bonbonTwist, foilMat);
      twistR.rotation.z = Math.PI / 2;
      twistR.scale.set(0.85, 1.0, 0.65);
      twistR.position.x = 0.35;
      const belt = new THREE.Mesh(geoCache.bonbonBelt, silverRing);
      belt.rotation.y = Math.PI / 2;
      belt.scale.set(0.65, 0.92, 1.0);
      group.add(core, twistL, twistR, belt);
      break;
    }

    case 'SCATTER_COLOR_BOMB': {
      const truffle = new THREE.Mesh(
        geoCache.truffle,
        makeCandyMaterial('#451a03', '#1c0a00', 0.18, 0.1)
      );
      group.add(truffle);
      const count = 22;
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 0.41;
        const col = sprinkleColors[i % sprinkleColors.length];
        const sp = new THREE.Mesh(
          geoCache.sprinkle,
          makeCandyMaterial(col, col, 0.05, 0.08)
        );
        sp.position.set(
          r * 0.86 * Math.sin(phi) * Math.cos(theta),
          r * 0.86 * Math.sin(phi) * Math.sin(theta),
          r * 0.59 * Math.cos(phi)
        );
        group.add(sp);
      }
      break;
    }

    case 'JACKPOT_GOLD_BONBON': {
      // True 3D Sculpted 24K Gold Foil Wrapped Crown Bonbon!
      const goldMat = makeCandyMaterial('#f59e0b', '#92400e', 0.08, 0.88, 1.0);
      const foilMat = makeCandyMaterial('#fde047', '#b45309', 0.12, 0.82, 1.0);
      const gemMat = makeCandyMaterial('#a855f7', '#6b21a8', 0.04, 0.2, 1.0);

      const core = new THREE.Mesh(geoCache.bonbonCore, goldMat);
      core.scale.set(1.02, 0.92, 0.62);
      const twistL = new THREE.Mesh(geoCache.bonbonTwist, foilMat);
      twistL.rotation.z = -Math.PI / 2;
      twistL.scale.set(0.85, 1.0, 0.65);
      twistL.position.x = -0.35;
      const twistR = new THREE.Mesh(geoCache.bonbonTwist, foilMat);
      twistR.rotation.z = Math.PI / 2;
      twistR.scale.set(0.85, 1.0, 0.65);
      twistR.position.x = 0.35;
      const belt = new THREE.Mesh(geoCache.bonbonBelt, gemMat);
      belt.rotation.y = Math.PI / 2;
      belt.scale.set(0.65, 0.92, 1.0);
      group.add(core, twistL, twistR, belt);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(
        geoCache.sphere,
        makeCandyMaterial('#ec4899', '#9d174d', 0.06, 0.05)
      );
      group.add(fallback);
    }
  }

  return group;
}
