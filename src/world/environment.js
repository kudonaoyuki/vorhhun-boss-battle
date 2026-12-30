// East-West mythic sanctuary environment: hand-painted altar, lush meadow, stone lanterns, pines/sakuras/maples & hex barrier
import { ARENA_RADIUS, QUALITY_PRESETS } from '../config.js';
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';
import { makeSeededRand } from '../graphics/textures.js';
import { createBarrierDome } from './barrier.js';

function createCrossPlaneGeo(THREE, w, h, yOffset = 0) {
  const geo = new THREE.BufferGeometry();
  const hw = w * 0.5;
  const y0 = yOffset;
  const y1 = yOffset + h;
  const pos = new Float32Array([
    -hw, y0, 0,   hw, y0, 0,   hw, y1, 0,
    -hw, y0, 0,   hw, y1, 0,  -hw, y1, 0,
      0, y0, -hw,  0, y0, hw,   0, y1, hw,
      0, y0, -hw,  0, y1, hw,   0, y1, -hw,
  ]);
  const uv = new Float32Array([
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildEnvironment(ctx, biomeConfig) {
  const { THREE, scene, textures } = ctx;
  const envGroup = new THREE.Group();
  scene.add(envGroup);
  const rand = makeSeededRand(2026);
  const initPreset = QUALITY_PRESETS[ctx.quality] || QUALITY_PRESETS.hd;

  // 1. Lush hand-painted emerald meadow surrounding the ancient altar
  const meadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(78, 48),
    createToonMaterial(THREE, { map: textures.meadowTex, color: 0xffffff })
  );
  meadowMesh.rotation.x = -Math.PI / 2;
  meadowMesh.position.set(0, -0.18, -4);
  meadowMesh.receiveShadow = true;
  envGroup.add(meadowMesh);

  // 2. Circular ancient stone temple altar (top surface exactly y = 0.0)
  const floorSideMat = createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0x8e8474 });
  const floorTopMat = createToonMaterial(THREE, { map: textures.altarTex, color: 0xffffff });
  const floorMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(ARENA_RADIUS, ARENA_RADIUS + 0.35, 0.36, 48),
    [floorSideMat, floorTopMat, floorSideMat]
  );
  floorMesh.position.y = -0.18;
  floorMesh.receiveShadow = true;
  envGroup.add(floorMesh);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(ARENA_RADIUS + 0.12, 0.34, 7, 48),
    createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0xa69d8a })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = -0.05;
  rimRing.receiveShadow = true;
  addOutline(rimRing);
  envGroup.add(rimRing);

  // 3. Weathered carved rune monoliths around north/east/west altar edge
  const monoMat = createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0xb7b0a0 });
  const runeGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd270 });
  const monoAngles = [-2.22, -1.68, -0.92, 0.92, 1.68, 2.22];
  for (const a of monoAngles) {
    const mx = Math.sin(a) * (ARENA_RADIUS + 0.5);
    const mz = -Math.cos(a) * (ARENA_RADIUS + 0.5);
    if (mz > 10.5) continue;
    const h = 3.0 + rand() * 0.9;
    const g = new THREE.Group();
    g.position.set(mx, -0.05, mz);
    g.rotation.y = -a;

    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.3, h, 0.62), monoMat);
    stone.position.y = h * 0.5;
    stone.castShadow = true;
    stone.receiveShadow = true;
    addOutline(stone);
    g.add(stone);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 0.55, 4), monoMat);
    cap.position.y = h + 0.22;
    cap.rotation.y = Math.PI / 4;
    addOutline(cap);
    g.add(cap);

    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.24, h * 0.55), runeGlowMat);
    rune.position.set(0, h * 0.52, 0.33);
    addEmissive(rune);
    g.add(rune);

    envGroup.add(g);
  }

  // 4. Six weathered Japanese stone lanterns (石灯籠) with warm light pools & flickering flames
  const lanternMat = createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0xb8b2a6 });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xffb344 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfff5b8 });
  const lightPoolGeo = new THREE.CircleGeometry(2.9, 20);
  const lightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.warmGlowTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const torchCfgs = biomeConfig?.torches || [
    { angle: -2.45, radius: 16.65 },
    { angle: -1.35, radius: 16.65 },
    { angle: -0.58, radius: 16.65 },
    { angle: 0.58, radius: 16.65 },
    { angle: 1.35, radius: 16.65 },
    { angle: 2.45, radius: 16.65 },
  ];
  const flames = [];
  const lanternLights = [];
  const litIndicesHigh = [0, 2, 3, 5];
  const litIndicesPixel = [2, 3];

  torchCfgs.forEach((tc, idx) => {
    const lx = Math.sin(tc.angle) * tc.radius;
    const lz = -Math.cos(tc.angle) * tc.radius;
    const g = new THREE.Group();
    g.position.set(lx, 0, lz);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.95), lanternMat);
    base.position.y = 0.18;
    base.castShadow = true;
    base.receiveShadow = true;
    addOutline(base);
    g.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 6), lanternMat);
    pillar.position.y = 1.0;
    pillar.castShadow = true;
    addOutline(pillar);
    g.add(pillar);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.2, 0.98), lanternMat);
    deck.position.y = 1.72;
    addOutline(deck);
    g.add(deck);

    // Glowing firebox flame core (no outline, blooms softly)
    const flameOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), flameOuterMat);
    flameOuter.position.y = 2.08;
    addEmissive(flameOuter);
    g.add(flameOuter);

    const flameInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), flameInnerMat);
    flameInner.position.y = 2.1;
    addEmissive(flameInner);
    g.add(flameInner);
    flames.push({ outer: flameOuter, inner: flameInner, phase: idx * 1.4 });

    // Stone pagoda roof cap
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.56, 4), lanternMat);
    roof.position.y = 2.66;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    addOutline(roof);
    g.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), lanternMat);
    finial.position.y = 3.0;
    addOutline(finial);
    g.add(finial);

    const pool = new THREE.Mesh(lightPoolGeo, lightPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    g.add(pool);

    if (litIndicesHigh.includes(idx)) {
      const pt = new THREE.PointLight(0xffa64d, 3.2, 13, 1.7);
      pt.position.set(0, 2.35, 0);
      g.add(pt);
      lanternLights.push({ idx, light: pt, baseIntensity: 3.2, phase: idx * 1.9 });
    }

    envGroup.add(g);
  });

  // 5. Instanced East-West meadow foliage, rocks, pines, sakuras & autumn maples
  const dummy = new THREE.Object3D();
  const maxCounts = QUALITY_PRESETS.hd.counts;

  // Grass tufts
  const grassInst = new THREE.InstancedMesh(
    createCrossPlaneGeo(THREE, 0.85, 0.58, 0),
    createToonMaterial(THREE, { map: textures.grassTuftTex, alphaTest: 0.45, side: THREE.DoubleSide }),
    maxCounts.grass
  );
  for (let i = 0; i < maxCounts.grass; i++) {
    const a = rand() * Math.PI * 2;
    const r = 16.5 + Math.sqrt(rand()) * 32;
    dummy.position.set(Math.sin(a) * r, -0.14, -Math.cos(a) * r);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.8 + rand() * 0.65);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  envGroup.add(grassInst);

  // Wildflowers (tinted per instance)
  const flowerColors = [0xffe055, 0x80e8ff, 0xff9ec4, 0xfff8e6];
  const flowerInst = new THREE.InstancedMesh(
    createCrossPlaneGeo(THREE, 0.48, 0.42, 0),
    createToonMaterial(THREE, { map: textures.flowerTuftTex, alphaTest: 0.45, side: THREE.DoubleSide }),
    maxCounts.flowers
  );
  const fCol = new THREE.Color();
  for (let i = 0; i < maxCounts.flowers; i++) {
    const a = rand() * Math.PI * 2;
    const r = 16.8 + Math.sqrt(rand()) * 28;
    dummy.position.set(Math.sin(a) * r, -0.14, -Math.cos(a) * r);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(0.82 + rand() * 0.5);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    fCol.setHex(flowerColors[i % flowerColors.length]);
    flowerInst.setColorAt(i, fCol);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  envGroup.add(flowerInst);

  // Mossy boulders & pebbles
  const rockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.55, 0),
    createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0xa6a092 }),
    maxCounts.rocks
  );
  for (let i = 0; i < maxCounts.rocks; i++) {
    const a = rand() * Math.PI * 2;
    const r = 17.0 + Math.sqrt(rand()) * 34;
    dummy.position.set(Math.sin(a) * r, -0.05, -Math.cos(a) * r);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    const sx = 0.65 + rand() * 1.45;
    dummy.scale.set(sx, 0.45 + rand() * 0.85, sx * (0.8 + rand() * 0.4));
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.receiveShadow = true;
  envGroup.add(rockInst);

  function pickTreePositions(count, minR, maxR) {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard < count * 25) {
      guard++;
      const a = rand() * Math.PI * 2;
      const r = minR + rand() * (maxR - minR);
      const x = Math.sin(a) * r;
      const z = -Math.cos(a) * r;
      if (z > 8.5 && Math.abs(x) < 17.0) continue; // keep south camera lane wide open
      if (z < -11.0 && z > -25.0 && Math.abs(x) < 10.5) continue; // keep Vorhhun clear
      pts.push({ x, z, s: 0.85 + rand() * 0.55, rot: rand() * Math.PI * 2 });
    }
    return pts;
  }

  // Ancient multi-tier pine trees (老松)
  const pinePts = pickTreePositions(maxCounts.pines, 22.0, 52.0);
  const pineTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.26, 0.42, 2.2, 6),
    createToonMaterial(THREE, { color: 0x5c3e28 }),
    pinePts.length
  );
  const pineCone1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 2.4, 7), createToonMaterial(THREE, { color: 0x2c6336 }), pinePts.length);
  const pineCone2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 2.2, 7), createToonMaterial(THREE, { color: 0x3b7a41 }), pinePts.length);
  const pineCone3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 1.9, 7), createToonMaterial(THREE, { color: 0x519448 }), pinePts.length);
  pinePts.forEach((p, i) => {
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.s);
    dummy.position.set(p.x, 0.9 * p.s - 0.15, p.z);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 2.5 * p.s, p.z); dummy.updateMatrix(); pineCone1.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 3.8 * p.s, p.z); dummy.updateMatrix(); pineCone2.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 5.0 * p.s, p.z); dummy.updateMatrix(); pineCone3.setMatrixAt(i, dummy.matrix);
  });
  [pineTrunkInst, pineCone1, pineCone2, pineCone3].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    envGroup.add(m);
  });

  function sculptFoliageGeo(radius, seed) {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    const dispMap = new Map();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
      let d = dispMap.get(key);
      if (d === undefined) {
        d = (Math.sin(x * 2.5 + seed) * Math.cos(y * 2.9 - seed * 0.6) * Math.sin(z * 2.3 + seed)) * radius * 0.18;
        dispMap.set(key, d);
      }
      const len = Math.hypot(x, y, z) || 1;
      pos.setXYZ(i, x + (x / len) * d, y + (y / len) * d, z + (z / len) * d);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // Blooming pink cherry blossom trees (桜) — branching limb + 4 organic layered blossom clouds
  const sakuraPts = pickTreePositions(maxCounts.sakuras, 20.5, 44.0);
  const sakuraTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.48, 2.8, 7), createToonMaterial(THREE, { color: 0x553b31 }), sakuraPts.length);
  const sakuraBranchInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 1.9, 6), createToonMaterial(THREE, { color: 0x553b31 }), sakuraPts.length);
  const sakuraCrown1 = new THREE.InstancedMesh(sculptFoliageGeo(1.75, 11), createToonMaterial(THREE, { color: 0xf290b6 }), sakuraPts.length);
  const sakuraCrown2 = new THREE.InstancedMesh(sculptFoliageGeo(1.48, 23), createToonMaterial(THREE, { color: 0xf9b4cf }), sakuraPts.length);
  const sakuraCrown3 = new THREE.InstancedMesh(sculptFoliageGeo(1.26, 37), createToonMaterial(THREE, { color: 0xffdbe9 }), sakuraPts.length);
  const sakuraCrown4 = new THREE.InstancedMesh(sculptFoliageGeo(1.32, 53), createToonMaterial(THREE, { color: 0xf49ec0 }), sakuraPts.length);
  sakuraPts.forEach((p, i) => {
    const c = Math.cos(p.rot), sn = Math.sin(p.rot);
    const off = (lx, ly, lz) => [p.x + (lx * c - lz * sn) * p.s, ly * p.s, p.z + (lx * sn + lz * c) * p.s];
    dummy.rotation.set(0, p.rot, 0.09); dummy.scale.setScalar(p.s); dummy.position.set(p.x, 1.2 * p.s - 0.15, p.z); dummy.updateMatrix(); sakuraTrunkInst.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0.15, p.rot, -0.78); dummy.scale.setScalar(p.s); dummy.position.set(...off(0.85, 2.35, 0.15)); dummy.updateMatrix(); sakuraBranchInst.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.s * 1.18, p.s * 0.66, p.s * 1.05); dummy.position.set(...off(-0.2, 3.05, 0.0)); dummy.updateMatrix(); sakuraCrown1.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(p.s * 1.12, p.s * 0.62, p.s * 0.96); dummy.position.set(...off(1.25, 3.2, 0.2)); dummy.updateMatrix(); sakuraCrown2.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(p.s * 1.05, p.s * 0.58, p.s * 0.98); dummy.position.set(...off(0.25, 3.85, -0.35)); dummy.updateMatrix(); sakuraCrown3.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(p.s * 1.0, p.s * 0.56, p.s * 0.95); dummy.position.set(...off(-1.05, 2.85, 0.55)); dummy.updateMatrix(); sakuraCrown4.setMatrixAt(i, dummy.matrix);
  });
  [sakuraTrunkInst, sakuraBranchInst, sakuraCrown1, sakuraCrown2, sakuraCrown3, sakuraCrown4].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    envGroup.add(m);
  });

  // Crimson autumn maple trees (紅葉) — branching limb + 3 organic layered crimson/vermilion/amber clouds
  const maplePts = pickTreePositions(maxCounts.maples, 21.5, 45.0);
  const mapleTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.4, 2.5, 6), createToonMaterial(THREE, { color: 0x4e3528 }), maplePts.length);
  const mapleBranchInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1.55, 5), createToonMaterial(THREE, { color: 0x4e3528 }), maplePts.length);
  const mapleCrown1 = new THREE.InstancedMesh(sculptFoliageGeo(1.6, 67), createToonMaterial(THREE, { color: 0xc83726 }), maplePts.length);
  const mapleCrown2 = new THREE.InstancedMesh(sculptFoliageGeo(1.32, 79), createToonMaterial(THREE, { color: 0xe3552d }), maplePts.length);
  const mapleCrown3 = new THREE.InstancedMesh(sculptFoliageGeo(1.12, 97), createToonMaterial(THREE, { color: 0xf28538 }), maplePts.length);
  maplePts.forEach((p, i) => {
    const c = Math.cos(p.rot), sn = Math.sin(p.rot);
    const off = (lx, ly, lz) => [p.x + (lx * c - lz * sn) * p.s, ly * p.s, p.z + (lx * sn + lz * c) * p.s];
    dummy.rotation.set(0, p.rot, -0.07); dummy.scale.setScalar(p.s); dummy.position.set(p.x, 1.1 * p.s - 0.15, p.z); dummy.updateMatrix(); mapleTrunkInst.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(-0.1, p.rot, 0.72); dummy.scale.setScalar(p.s); dummy.position.set(...off(-0.7, 2.15, 0.1)); dummy.updateMatrix(); mapleBranchInst.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.s * 1.16, p.s * 0.64, p.s * 1.06); dummy.position.set(...off(0.15, 2.95, 0.0)); dummy.updateMatrix(); mapleCrown1.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(p.s * 1.05, p.s * 0.58, p.s * 0.96); dummy.position.set(...off(-1.05, 3.05, 0.2)); dummy.updateMatrix(); mapleCrown2.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(p.s * 0.95, p.s * 0.54, p.s * 0.9); dummy.position.set(...off(0.45, 3.62, -0.35)); dummy.updateMatrix(); mapleCrown3.setMatrixAt(i, dummy.matrix);
  });
  [mapleTrunkInst, mapleBranchInst, mapleCrown1, mapleCrown2, mapleCrown3].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    envGroup.add(m);
  });

  // Distant mossy cliff backdrop (north, east, west only)
  const cliffMat = createToonMaterial(THREE, { map: textures.mossyRockTex, color: 0x938c7c });
  const mossCapMat = createToonMaterial(THREE, { color: 0x4f8e40 });
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    if (Math.cos(angle) > 0.35) continue;
    const dist = 48 + rand() * 18;
    const r = 5.5 + rand() * 4.5;
    const h = 15 + rand() * 12;
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), cliffMat);
    cliff.position.set(Math.sin(angle) * dist, h * 0.25 - 1.5, Math.cos(angle) * dist - 8);
    cliff.rotation.y = rand() * Math.PI;
    envGroup.add(cliff);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.72, 1.6, 7), mossCapMat);
    cap.position.set(cliff.position.x, cliff.position.y + h * 0.14, cliff.position.z);
    envGroup.add(cap);
  }

  // 6. Drifting pink sakura petals & glowing spirit fireflies
  const petals = [];
  const petalGeo = new THREE.PlaneGeometry(0.24, 0.15);
  const petalMat = new THREE.MeshBasicMaterial({ color: 0xffbad6, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 36; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.position.set((rand() - 0.5) * 34, 1.2 + rand() * 12, (rand() - 0.5) * 28 - 2);
    p.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    envGroup.add(p);
    petals.push({ mesh: p, vx: 0.9 + rand() * 0.9, vy: 0.55 + rand() * 0.55, vz: 0.35 + rand() * 0.5, phase: rand() * Math.PI * 2 });
  }

  const motes = [];
  const moteGeo = new THREE.OctahedronGeometry(0.09, 0);
  for (let i = 0; i < 24; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffdf80 : 0x70ecff, transparent: true, opacity: 0.78, depthWrite: false });
    const m = new THREE.Mesh(moteGeo, mat);
    addEmissive(m);
    const a = rand() * Math.PI * 2;
    const r = 4 + rand() * 13.5;
    m.position.set(Math.cos(a) * r, rand() * 8.5, Math.sin(a) * r);
    envGroup.add(m);
    motes.push({ mesh: m, speedY: 0.4 + rand() * 0.65, phase: rand() * Math.PI * 2, baseX: m.position.x });
  }

  // 7. Hexagonal energy barrier dome
  const barrier = createBarrierDome(THREE, biomeConfig?.barrier || { radius: 17.4, colorHex: 0x8ec8ff, phase2ColorHex: 0xc88cff });
  envGroup.add(barrier.mesh);

  function setQuality(key) {
    const p = QUALITY_PRESETS[key] || QUALITY_PRESETS.hd;
    grassInst.count = Math.min(maxCounts.grass, p.counts.grass);
    flowerInst.count = Math.min(maxCounts.flowers, p.counts.flowers);
    rockInst.count = Math.min(maxCounts.rocks, p.counts.rocks);
    const pineN = Math.min(pinePts.length, p.counts.pines);
    pineTrunkInst.count = pineN; pineCone1.count = pineN; pineCone2.count = pineN; pineCone3.count = pineN;
    const sakN = Math.min(sakuraPts.length, p.counts.sakuras);
    sakuraTrunkInst.count = sakN; sakuraBranchInst.count = sakN;
    sakuraCrown1.count = sakN; sakuraCrown2.count = sakN; sakuraCrown3.count = sakN; sakuraCrown4.count = sakN;
    const mapN = Math.min(maplePts.length, p.counts.maples);
    mapleTrunkInst.count = mapN; mapleBranchInst.count = mapN;
    mapleCrown1.count = mapN; mapleCrown2.count = mapN; mapleCrown3.count = mapN;

    for (const ll of lanternLights) {
      if (p.torchLights >= 4) ll.light.visible = true;
      else if (p.torchLights >= 2) ll.light.visible = litIndicesPixel.includes(ll.idx);
      else ll.light.visible = false;
    }
  }
  setQuality(initPreset.key);

  function update(dt, elapsed) {
    for (const f of flames) {
      const flick = 1.0 + Math.sin(elapsed * 11.0 + f.phase) * 0.16;
      f.outer.scale.set(1.0, flick, 1.0);
      f.inner.scale.set(1.0, 1.0 + Math.cos(elapsed * 14.0 + f.phase) * 0.14, 1.0);
    }
    for (const ll of lanternLights) {
      if (ll.light.visible) {
        ll.light.intensity = ll.baseIntensity + Math.sin(elapsed * 9.5 + ll.phase) * 0.45;
      }
    }
    for (const pt of petals) {
      pt.mesh.position.x += (pt.vx + Math.sin(elapsed * 1.4 + pt.phase) * 0.45) * dt;
      pt.mesh.position.y -= pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 1.8;
      pt.mesh.rotation.y += dt * 2.1;
      if (pt.mesh.position.y < 0.2 || pt.mesh.position.x > 20 || pt.mesh.position.z > 16) {
        pt.mesh.position.set(-18 + rand() * 26, 9 + rand() * 6, -16 + rand() * 20);
      }
    }
    for (const m of motes) {
      m.mesh.position.y += m.speedY * dt;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 1.2 + m.phase) * 0.45;
      m.mesh.rotation.y += dt * 2.2;
      if (m.mesh.position.y > 9.5) m.mesh.position.y = 0.25;
    }
    barrier.update(dt, elapsed);
  }

  return {
    group: envGroup,
    motes,
    petals,
    barrier,
    update,
    setQuality,
    setBarrierState: (mode) => barrier.setState(mode),
    triggerBarrierPulse: () => barrier.pulse(),
    dispose() {
      barrier.dispose();
      scene.remove(envGroup);
    },
  };
}
