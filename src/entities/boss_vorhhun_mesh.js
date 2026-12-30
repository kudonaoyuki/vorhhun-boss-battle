// Sculpted Vorhhun rock titan model ("脱・箱と球" East-West mountain-spirit titan)
import { BOSS_BASE_Z } from '../config.js';
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';

// Watertight deterministic 3D vertex displacement (groups coincident vertices to prevent cracks)
export function sculptRockGeo(geo, amp = 0.12, seed = 1) {
  const pos = geo.attributes.position;
  const dispMap = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let disp = dispMap.get(key);
    if (disp === undefined) {
      const n1 = Math.sin(x * 2.1 + seed) * Math.cos(y * 2.7 - seed * 0.7) * Math.sin(z * 1.9 + seed * 1.3);
      const n2 = Math.sin(x * 4.3 - z * 3.1 + seed * 1.7) * Math.cos(y * 3.9 + seed * 0.5) * 0.4;
      disp = (n1 + n2) * amp;
      dispMap.set(key, disp);
    }
    const len = Math.hypot(x, y, z) || 1;
    pos.setXYZ(i, x + (x / len) * disp, y + (y / len) * disp, z + (z / len) * disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createCrystalCluster(THREE, mat, count, scale = 1.0) {
  const g = new THREE.Group();
  const shaftGeo = new THREE.CylinderGeometry(0.11 * scale, 0.28 * scale, 1.05 * scale, 6);
  const tipGeo = new THREE.ConeGeometry(0.11 * scale, 0.48 * scale, 6);
  for (let i = 0; i < count; i++) {
    const shard = new THREE.Group();
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.y = 0.52 * scale;
    addOutline(shaft, 0.05 * scale, 0x102835);
    addEmissive(shaft);
    shard.add(shaft);

    const tip = new THREE.Mesh(tipGeo, mat);
    tip.position.y = 1.28 * scale;
    addOutline(tip, 0.04 * scale, 0x102835);
    addEmissive(tip);
    shard.add(tip);

    const a = (i / count) * Math.PI * 2 + 0.3;
    const spread = count === 1 ? 0 : 0.34 * scale;
    shard.position.set(Math.cos(a) * spread, -0.05 * scale, Math.sin(a) * spread);
    shard.rotation.z = Math.cos(a) * -(0.28 + (i % 3) * 0.11);
    shard.rotation.x = Math.sin(a) * (0.22 + (i % 2) * 0.12);
    const s = 0.72 + (i % 3) * 0.24;
    shard.scale.set(0.95 * s, s, 0.95 * s);
    g.add(shard);
  }
  return g;
}

function addOrganicMossMound(THREE, parent, mossMat, darkMossMat, x, y, z, scaleX, scaleY, scaleZ, seed) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const puffs = [
    { ox: 0, oy: 0, oz: 0, r: 0.95, sx: 1.15, sy: 0.48, sz: 1.0, mat: mossMat },
    { ox: -0.65, oy: -0.08, oz: 0.22, r: 0.68, sx: 1.0, sy: 0.42, sz: 0.9, mat: darkMossMat },
    { ox: 0.62, oy: -0.1, oz: -0.18, r: 0.62, sx: 1.0, sy: 0.4, sz: 0.88, mat: mossMat },
  ];
  puffs.forEach((p, idx) => {
    const geo = sculptRockGeo(new THREE.IcosahedronGeometry(p.r, 1), 0.14 * p.r, seed + idx * 7);
    const m = new THREE.Mesh(geo, p.mat);
    m.position.set(p.ox * scaleX, p.oy * scaleY, p.oz * scaleZ);
    m.scale.set(p.sx * scaleX, p.sy * scaleY, p.sz * scaleZ);
    m.receiveShadow = true;
    grp.add(m);
  });
  parent.add(grp);
}

function buildMiniPine(THREE, barkMat, pineDarkMat, pineMidMat, pineLightMat) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 1.05, 6), barkMat);
  trunk.position.set(0, 0.45, 0);
  trunk.rotation.z = 0.22;
  trunk.castShadow = true;
  addOutline(trunk);
  g.add(trunk);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 5), barkMat);
  b1.position.set(-0.32, 0.72, 0.1);
  b1.rotation.z = 0.95;
  g.add(b1);

  const layers = [
    { x: -0.45, y: 0.92, z: 0.1, sx: 0.95, sy: 0.34, sz: 0.82, mat: pineDarkMat, s: 101 },
    { x: 0.12, y: 1.05, z: -0.05, sx: 1.15, sy: 0.38, sz: 0.95, mat: pineMidMat, s: 109 },
    { x: -0.1, y: 1.38, z: 0.05, sx: 0.82, sy: 0.34, sz: 0.72, mat: pineLightMat, s: 117 },
  ];
  for (const l of layers) {
    const pad = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(0.62, 1), 0.12, l.s), l.mat);
    pad.position.set(l.x, l.y, l.z);
    pad.scale.set(l.sx, l.sy, l.sz);
    pad.castShadow = true;
    g.add(pad);
  }
  return g;
}

function buildMiniTorii(THREE, stoneMat, vermilionMat) {
  const g = new THREE.Group();
  const pillarGeo = new THREE.CylinderGeometry(0.09, 0.115, 1.35, 6);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, vermilionMat);
    p.position.set(s * 0.44, 0.65, 0);
    p.rotation.z = s * 0.05;
    addOutline(p);
    g.add(p);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 6), stoneMat);
    base.position.set(s * 0.46, 0.08, 0);
    addOutline(base);
    g.add(base);
  }
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.1), vermilionMat);
  nuki.position.set(0, 1.04, 0);
  addOutline(nuki);
  g.add(nuki);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 0.2), stoneMat);
  kasagi.position.set(0, 1.34, 0);
  addOutline(kasagi);
  g.add(kasagi);
  return g;
}

function buildMiniSakura(THREE, barkMat, pinkDeepMat, pinkLightMat) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.1, 6), barkMat);
  trunk.position.set(0, 0.48, 0);
  trunk.rotation.z = -0.34;
  trunk.castShadow = true;
  addOutline(trunk);
  g.add(trunk);

  const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.85, 5), barkMat);
  limb.position.set(0.45, 0.9, 0.12);
  limb.rotation.z = -0.92;
  g.add(limb);

  const puffs = [
    { x: 0.22, y: 1.06, z: -0.05, r: 0.56, sx: 1.15, sy: 0.62, sz: 1.0, mat: pinkDeepMat, s: 201 },
    { x: 0.72, y: 1.16, z: 0.16, r: 0.48, sx: 1.08, sy: 0.58, sz: 0.95, mat: pinkLightMat, s: 207 },
    { x: 0.05, y: 1.38, z: 0.12, r: 0.44, sx: 1.05, sy: 0.56, sz: 0.92, mat: pinkLightMat, s: 213 },
  ];
  for (const p of puffs) {
    const m = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(p.r, 1), 0.11, p.s), p.mat);
    m.position.set(p.x, p.y, p.z);
    m.scale.set(p.sx, p.sy, p.sz);
    g.add(m);
  }
  return g;
}

export function buildVorhhunModel(ctx, bossConfig) {
  const { THREE, scene, textures } = ctx;
  const { mossyRockTex, crystalTex } = textures;
  const bossBaseZ = bossConfig?.basePos?.[2] ?? BOSS_BASE_Z;
  const partMaxHp = bossConfig?.parts?.[0]?.maxHp ?? 3200;

  const root = new THREE.Group();
  root.position.set(0, 0, bossBaseZ);
  scene.add(root);

  const torsoMat = createToonMaterial(THREE, {
    map: mossyRockTex,
    color: 0xa89b88,
    emissive: 0x000000,
    rimColor: 0xffecc2,
    rimStrength: 0.24,
  });
  const darkRockMat = createToonMaterial(THREE, { map: mossyRockTex, color: 0x6c6054 });
  const mossMat = createToonMaterial(THREE, { color: 0x5ca642 });
  const darkMossMat = createToonMaterial(THREE, { color: 0x3b7830 });
  const barkMat = createToonMaterial(THREE, { color: 0x543828 });
  const pineDarkMat = createToonMaterial(THREE, { color: 0x2a5f32 });
  const pineMidMat = createToonMaterial(THREE, { color: 0x3d7d40 });
  const pineLightMat = createToonMaterial(THREE, { color: 0x589a4a });
  const toriiRedMat = createToonMaterial(THREE, { color: 0xb93c32 });
  const pinkDeepMat = createToonMaterial(THREE, { color: 0xf49ec0 });
  const pinkLightMat = createToonMaterial(THREE, { color: 0xffd6e6 });
  const crystalMat = createToonMaterial(THREE, {
    map: crystalTex,
    color: 0x62f2ff,
    emissive: 0x18c0e8,
    emissiveIntensity: 0.65,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7cf8ff });

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0, 2.2);
  root.add(torsoPivot);

  // Sculpted craggy waist & chest strata
  const waist = new THREE.Mesh(sculptRockGeo(new THREE.CylinderGeometry(3.4, 4.5, 5.2, 9, 3), 0.28, 11), darkRockMat);
  waist.position.set(0, 1.8, -0.4);
  waist.castShadow = true;
  waist.receiveShadow = true;
  addOutline(waist, 0.14, 0x221711);
  torsoPivot.add(waist);

  const chest = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(4.65, 2), 0.34, 23), torsoMat);
  chest.scale.set(1.24, 0.96, 0.92);
  chest.position.set(0, 6.2, 0.5);
  chest.castShadow = true;
  chest.receiveShadow = true;
  addOutline(chest, 0.15, 0x221711);
  torsoPivot.add(chest);

  // Layered basalt chest ridge plates flanking the runic core
  for (const s of [-1, 1]) {
    const plate = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(1.7, 1), 0.2, 27 + s * 5), darkRockMat);
    plate.scale.set(1.25, 0.85, 0.55);
    plate.position.set(s * 2.55, 6.35, 3.65);
    plate.rotation.set(0.18, s * 0.42, s * -0.18);
    plate.castShadow = true;
    addOutline(plate, 0.1, 0x1e150f);
    torsoPivot.add(plate);
  }

  // Glowing Runic Chest Core (vulnerable weak point!)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 5.5, 4.35);
  const coreFrame = new THREE.Mesh(sculptRockGeo(new THREE.TorusGeometry(1.5, 0.34, 6, 8), 0.08, 31), darkRockMat);
  addOutline(coreFrame, 0.08, 0x1c140e);
  coreGroup.add(coreFrame);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x5bf2ff });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.22, 0), coreMat);
  addOutline(coreMesh);
  addEmissive(coreMesh);
  coreGroup.add(coreMesh);
  const coreLight = new THREE.PointLight(0x3ce0ff, 2.2, 16);
  coreLight.position.set(0, 0, 1.5);
  coreGroup.add(coreLight);
  torsoPivot.add(coreGroup);

  // Layered craggy shoulders with moss cushions, miniature pine/torii (left) & sakura (right)
  for (const side of [-1, 1]) {
    const shBoulder = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(2.55, 1), 0.28, 30 + side * 7), torsoMat);
    shBoulder.scale.set(1.16, 0.92, 1.0);
    shBoulder.position.set(side * 5.2, 7.6, 0.1);
    shBoulder.castShadow = true;
    addOutline(shBoulder, 0.13, 0x221711);
    torsoPivot.add(shBoulder);

    const shShelf = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(1.65, 1), 0.22, 50 + side * 9), darkRockMat);
    shShelf.scale.set(1.3, 0.65, 0.95);
    shShelf.position.set(side * 6.0, 6.75, 0.65);
    shShelf.rotation.z = side * -0.25;
    addOutline(shShelf, 0.1, 0x221711);
    torsoPivot.add(shShelf);

    addOrganicMossMound(THREE, torsoPivot, mossMat, darkMossMat, side * 5.25, 9.28, 0.05, 1.75, 1.1, 1.45, 70 + side * 13);

    const crystals = createCrystalCluster(THREE, crystalMat, 4, 0.96);
    crystals.position.set(side * 6.3, 9.25, -0.55);
    crystals.rotation.z = -side * 0.48;
    torsoPivot.add(crystals);

    if (side === -1) {
      // Viewer-left shoulder: ancient gnarled pine + weathered stone torii
      const miniPine = buildMiniPine(THREE, barkMat, pineDarkMat, pineMidMat, pineLightMat);
      miniPine.position.set(-5.15, 9.45, -0.45);
      miniPine.scale.setScalar(1.35);
      torsoPivot.add(miniPine);

      const miniTorii = buildMiniTorii(THREE, darkRockMat, toriiRedMat);
      miniTorii.position.set(-4.35, 9.4, 0.72);
      miniTorii.rotation.y = 0.28;
      miniTorii.scale.setScalar(0.95);
      torsoPivot.add(miniTorii);
    } else {
      // Viewer-right shoulder: blooming pink sakura bonsai branch
      const miniSakura = buildMiniSakura(THREE, barkMat, pinkDeepMat, pinkLightMat);
      miniSakura.position.set(4.95, 9.45, 0.25);
      miniSakura.scale.setScalar(1.42);
      torsoPivot.add(miniSakura);
    }
  }

  // Dorsal sculpted rock ridge peaks + crystals (kept <= y 12.6 to clear #boss-hud)
  for (const dx of [-2.2, 0, 2.2]) {
    const peak = new THREE.Mesh(sculptRockGeo(new THREE.ConeGeometry(dx === 0 ? 1.55 : 1.15, dx === 0 ? 2.4 : 1.9, 6), 0.16, 90 + dx * 5), darkRockMat);
    peak.position.set(dx, 10.65, -1.9);
    peak.rotation.x = -0.3;
    addOutline(peak, 0.09, 0x221711);
    torsoPivot.add(peak);
  }
  const backCrystals = createCrystalCluster(THREE, crystalMat, 5, 1.02);
  backCrystals.position.set(0, 10.55, -1.25);
  backCrystals.rotation.x = -0.3;
  torsoPivot.add(backCrystals);

  // Sculpted ancient stone mask head + furrowed brow + curved horns + jaw with fangs
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 9.7, 2.2);

  const cranium = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(1.92, 2), 0.22, 41), torsoMat);
  cranium.scale.set(1.06, 0.92, 0.9);
  cranium.castShadow = true;
  addOutline(cranium, 0.12, 0x221711);
  headPivot.add(cranium);

  addOrganicMossMound(THREE, headPivot, mossMat, darkMossMat, 0, 1.48, -0.1, 1.42, 0.95, 1.22, 131);

  // Furrowed brow ridge + carved cheek plates + curved multi-segment horns + glowing eyes
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(sculptRockGeo(new THREE.BoxGeometry(1.25, 0.42, 0.78), 0.06, 140 + s * 3), darkRockMat);
    brow.position.set(s * 0.72, 0.65, 1.38);
    brow.rotation.set(0.18, s * -0.12, s * 0.22);
    addOutline(brow, 0.07, 0x221711);
    headPivot.add(brow);

    const cheek = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(0.68, 1), 0.12, 150 + s * 5), darkRockMat);
    cheek.scale.set(0.95, 1.15, 0.75);
    cheek.position.set(s * 1.18, -0.25, 1.05);
    addOutline(cheek, 0.07, 0x221711);
    headPivot.add(cheek);

    // 2-segment curved mossy stone horn (world peak <= y 12.6)
    const hornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.62, 1.25, 6), darkRockMat);
    hornBase.position.set(s * 1.65, 1.22, -0.2);
    hornBase.rotation.z = s * -0.78;
    addOutline(hornBase, 0.08, 0x221711);
    headPivot.add(hornBase);

    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.28, 6), darkRockMat);
    hornTip.position.set(s * 2.28, 2.02, -0.35);
    hornTip.rotation.set(-0.18, 0, s * -0.32);
    addOutline(hornTip, 0.07, 0x221711);
    headPivot.add(hornTip);

    // Recessed slanted glowing cyan eyes
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), eyeMat);
    eye.scale.set(1.45, 0.48, 0.5);
    eye.position.set(s * 0.74, 0.18, 1.48);
    eye.rotation.z = s * 0.24;
    addOutline(eye);
    addEmissive(eye);
    headPivot.add(eye);
  }

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -1.0, 0.28);
  const jaw = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(1.38, 1), 0.16, 163), darkRockMat);
  jaw.scale.set(1.16, 0.52, 0.96);
  jaw.position.set(0, -0.28, 0.35);
  addOutline(jaw, 0.1, 0x221711);
  jawPivot.add(jaw);

  for (const fx of [-0.62, 0, 0.62]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.18, fx === 0 ? 0.42 : 0.52, 5), torsoMat);
    fang.position.set(fx, 0.24, 1.24);
    fang.rotation.x = -0.15;
    addOutline(fang, 0.04, 0x221711);
    jawPivot.add(fang);
  }
  const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.42, 0.58), coreMat);
  mouthGlow.position.set(0, 0.28, 0.68);
  addOutline(mouthGlow);
  addEmissive(mouthGlow);
  jawPivot.add(mouthGlow);
  headPivot.add(jawPivot);
  torsoPivot.add(headPivot);

  // Sculpted giant stone hands + floating boulder forearms
  function buildHand(sideKey, label, signX) {
    const handMat = createToonMaterial(THREE, {
      map: mossyRockTex,
      color: 0xa2937f,
      emissive: 0x000000,
      rimColor: 0xffecc2,
      rimStrength: 0.24,
    });
    const handCrystalMat = createToonMaterial(THREE, {
      map: crystalTex,
      color: 0x66f3ff,
      emissive: 0x16c4eb,
      emissiveIntensity: 0.7,
    });
    const restPos = new THREE.Vector3(signX * 6.4, 1.35, -8.2);
    const shoulderLocal = new THREE.Vector3(signX * 5.2, 7.6, 0.1);

    const group = new THREE.Group();
    group.position.copy(restPos);
    scene.add(group);

    const palm = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(1.85, 1), 0.22, 60 + signX * 5), handMat);
    palm.scale.set(1.12, 0.62, 1.05);
    palm.position.y = 0.22;
    palm.castShadow = true;
    palm.receiveShadow = true;
    addOutline(palm, 0.12, 0x221711);
    group.add(palm);

    const knuckleRidge = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(0.95, 1), 0.14, 65 + signX * 3), darkRockMat);
    knuckleRidge.scale.set(1.9, 0.52, 0.62);
    knuckleRidge.position.set(0, 0.32, 1.25);
    addOutline(knuckleRidge, 0.08, 0x221711);
    group.add(knuckleRidge);

    addOrganicMossMound(THREE, group, mossMat, darkMossMat, 0, 1.08, -0.18, 1.2, 0.62, 1.02, 72 + signX * 4);

    // 4 articulated 2-segment rock fingers + opposable thumb
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.78;
      const baseSeg = new THREE.Mesh(sculptRockGeo(new THREE.BoxGeometry(0.62, 0.72, 0.92), 0.08, 180 + f * 7 + signX), darkRockMat);
      baseSeg.position.set(fx, -0.02, 1.72);
      baseSeg.rotation.x = 0.24;
      baseSeg.castShadow = true;
      addOutline(baseSeg, 0.06, 0x221711);
      group.add(baseSeg);

      const tipSeg = new THREE.Mesh(sculptRockGeo(new THREE.ConeGeometry(0.32, 0.85, 5), 0.05, 195 + f * 5), handMat);
      tipSeg.position.set(fx, -0.34, 2.28);
      tipSeg.rotation.x = Math.PI * 0.5 + 0.58;
      tipSeg.castShadow = true;
      addOutline(tipSeg, 0.055, 0x221711);
      group.add(tipSeg);
    }
    const thumb = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(0.64, 1), 0.1, 210 + signX * 5), darkRockMat);
    thumb.scale.set(0.9, 0.78, 1.45);
    thumb.position.set(-signX * 1.9, -0.08, 0.68);
    thumb.rotation.y = signX * 0.52;
    thumb.castShadow = true;
    addOutline(thumb, 0.07, 0x221711);
    group.add(thumb);

    const crystalsGroup = createCrystalCluster(THREE, handCrystalMat, 4, 0.98);
    crystalsGroup.position.set(0, 1.22, -0.2);
    group.add(crystalsGroup);

    const armSegs = [];
    for (let s = 0; s < 3; s++) {
      const size = 1.62 - s * 0.22;
      const seg = new THREE.Mesh(sculptRockGeo(new THREE.IcosahedronGeometry(size, 1), 0.2, 80 + s * 11 + signX), handMat);
      seg.castShadow = true;
      addOutline(seg, 0.1, 0x221711);
      scene.add(seg);
      armSegs.push(seg);
    }

    const hitHint = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.7, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
    );
    hitHint.rotation.x = -Math.PI / 2;
    hitHint.position.y = 0.05;
    scene.add(hitHint);

    return {
      key: sideKey,
      label,
      signX,
      group,
      palm,
      crystalsGroup,
      handMat,
      handCrystalMat,
      armSegs,
      shoulderLocal,
      restPos,
      pos: restPos.clone(),
      hitHint,
      hp: partMaxHp,
      maxHp: partMaxHp,
      broken: false,
      flashTimer: 0,
      slamming: false,
    };
  }

  const rightHand = buildHand('right', '右手', -1);
  const leftHand = buildHand('left', '左手', 1);

  return {
    root,
    torsoPivot,
    headPivot,
    jawPivot,
    coreGroup,
    coreMesh,
    coreMat,
    coreLight,
    torsoMat,
    crystalMat,
    eyeMat,
    hands: { right: rightHand, left: leftHand },
  };
}
