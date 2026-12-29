// Arena environment builder (M0 parity: cobblestone floating arena, cliffs, cloud sea & motes)
import { ARENA_RADIUS } from '../config.js';
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';
import { makeSeededRand } from '../graphics/textures.js';

export function buildEnvironment(ctx, _biomeConfig) {
  const { THREE, scene, textures } = ctx;
  const clouds = [];
  const motes = [];
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  // Arena cobblestone top disc
  const floorGeo = new THREE.CylinderGeometry(ARENA_RADIUS, ARENA_RADIUS - 0.1, 1.2, 48);
  const floorSideMat = createToonMaterial(THREE, { color: 0x7b634b, map: textures.cliffTex });
  const floorTopMat = createToonMaterial(THREE, { map: textures.cobbleTex, color: 0xffffff });
  const floorMesh = new THREE.Mesh(floorGeo, [floorSideMat, floorTopMat, floorSideMat]);
  floorMesh.position.y = -0.6;
  floorMesh.receiveShadow = true;
  envGroup.add(floorMesh);

  // Ornate carved stone outer rim segments
  const rimMat = createToonMaterial(THREE, { color: 0xb09978, map: textures.mossyRockTex });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(ARENA_RADIUS + 0.15, 0.62, 7, 40), rimMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = -0.18;
  rimRing.receiveShadow = true;
  addOutline(rimRing, 0.09, 0x2a1d14);
  envGroup.add(rimRing);

  // Pedestal tapering down into clouds
  const pedMat = createToonMaterial(THREE, { map: textures.cliffTex, color: 0x99795a });
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_RADIUS - 0.2, ARENA_RADIUS - 4.5, 9, 18), pedMat);
  ped1.position.y = -5.4;
  addOutline(ped1, 0.18, 0x2a1d14);
  envGroup.add(ped1);

  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_RADIUS - 4.2, 4.5, 16, 14), pedMat);
  ped2.position.y = -17.5;
  envGroup.add(ped2);

  // Weathered stone rune pillars around east, west, and northern edges (south clear for camera!)
  const pillarAngles = [-2.55, -2.05, -0.55, 0.55, 2.05, 2.55, -1.08, 1.08];
  const pillarMat = createToonMaterial(THREE, { color: 0xb7a78d, map: textures.mossyRockTex });
  const glowBandMat = new THREE.MeshBasicMaterial({ color: 0x62e5ff });
  pillarAngles.forEach((a, i) => {
    const px = Math.sin(a) * (ARENA_RADIUS - 0.25);
    const pz = -Math.cos(a) * (ARENA_RADIUS - 0.25);
    if (pz > 10.5) return; // keep camera side unobstructed
    const h = 3.2 + (i % 3) * 1.1;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.rotation.y = -a;

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.8, 1.75), pillarMat);
    base.position.y = 0.4;
    base.castShadow = true;
    base.receiveShadow = true;
    addOutline(base, 0.06, 0x241812);
    pGroup.add(base);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, h, 7), pillarMat);
    col.position.y = 0.8 + h * 0.5;
    col.castShadow = true;
    col.receiveShadow = true;
    addOutline(col, 0.06, 0x241812);
    pGroup.add(col);

    // moss cap
    const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), createToonMaterial(THREE, { color: 0x62a844 }));
    cap.position.y = 0.8 + h + 0.1;
    cap.castShadow = true;
    addOutline(cap, 0.05, 0x1d2b15);
    pGroup.add(cap);

    // glowing rune crystal shard on pillar
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowBandMat);
    gem.position.set(0, 1.6 + h * 0.45, 0.72);
    addOutline(gem);
    addEmissive(gem);
    pGroup.add(gem);

    envGroup.add(pGroup);
  });

  // Surrounding monumental cliff crags framing the battle
  const rand = makeSeededRand(1337);
  const cliffMat = createToonMaterial(THREE, { map: textures.cliffTex, color: 0xa18362 });
  const mossTopMat = createToonMaterial(THREE, { color: 0x5ca143 });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const pzDir = Math.cos(angle);
    if (pzDir > 0.45) continue; // leave southern foreground open to sky/clouds
    const dist = 34 + rand() * 24;
    const r = 4.2 + rand() * 5.2;
    const h = 18 + rand() * 24;
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(rand() * 3)), cliffMat);
    cliff.position.set(Math.sin(angle) * dist, -12 + h * 0.38, Math.cos(angle) * dist - 8);
    cliff.rotation.y = rand() * Math.PI;
    addOutline(cliff, 0.22, 0x3b2c20);
    envGroup.add(cliff);

    const ridgeMoss = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.72, 2.2, 7), mossTopMat);
    ridgeMoss.position.set(cliff.position.x, cliff.position.y + h * 0.16, cliff.position.z);
    envGroup.add(ridgeMoss);
  }

  // Stylized fluffy drifting sea of clouds (雲海)
  const cloudMat = createToonMaterial(THREE, { color: 0xf4f7fb, emissive: 0xc2d8ec, emissiveIntensity: 0.24 });
  const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
  for (let i = 0; i < 58; i++) {
    const cluster = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const s = 2.6 + rand() * 3.4;
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.scale.set(s * 1.4, s * 0.62, s * 1.15);
      m.position.set((p - puffs * 0.5) * 3.2, (rand() - 0.5) * 1.2, (rand() - 0.5) * 2.5);
      cluster.add(m);
    }
    const angle = rand() * Math.PI * 2;
    const radius = 16 + rand() * 68;
    const baseY = -6.0 - rand() * 8.5;
    cluster.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius - 6);
    envGroup.add(cluster);
    clouds.push({
      group: cluster,
      angle,
      radius,
      baseY,
      speed: (0.008 + rand() * 0.015) * (rand() > 0.5 ? 1 : -1),
      bobOffset: rand() * Math.PI * 2,
    });
  }

  // Rising ambient golden-cyan rune motes
  const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 34; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffdf80 : 0x70ecff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const m = new THREE.Mesh(moteGeo, mat);
    addEmissive(m);
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * 14.5;
    m.position.set(Math.cos(a) * r, rand() * 9, Math.sin(a) * r);
    envGroup.add(m);
    motes.push({ mesh: m, speedY: 0.45 + rand() * 0.7, phase: rand() * Math.PI * 2, baseX: m.position.x, baseZ: m.position.z });
  }

  function update(dt, elapsed) {
    for (const c of clouds) {
      c.angle += c.speed * dt;
      c.group.position.x = Math.cos(c.angle) * c.radius;
      c.group.position.z = Math.sin(c.angle) * c.radius - 6;
      c.group.position.y = c.baseY + Math.sin(elapsed * 0.6 + c.bobOffset) * 0.85;
    }
    for (const m of motes) {
      m.mesh.position.y += m.speedY * dt;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 1.2 + m.phase) * 0.45;
      m.mesh.rotation.y += dt * 2.2;
      if (m.mesh.position.y > 10.5) m.mesh.position.y = 0.2;
    }
  }

  function dispose() {
    scene.remove(envGroup);
  }

  return {
    group: envGroup,
    clouds,
    motes,
    update,
    setQuality() {},
    setBarrierState() {},
    triggerBarrierPulse() {},
    dispose,
  };
}
