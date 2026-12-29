// Colossal rock titan boss Vorhhun: model, articulated hands & AI
import { BOSS_BASE_Z } from '../config.js';
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';

export function createCrystalCluster(THREE, mat, count, scale = 1.0) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.32 * scale, 1.45 * scale, 5);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    const a = (i / count) * Math.PI * 2;
    const spread = count === 1 ? 0 : 0.35 * scale;
    m.position.set(Math.cos(a) * spread, 0.35 * scale, Math.sin(a) * spread);
    m.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.28 + (i * 0.1));
    m.rotation.x = (i % 3 === 0 ? 0.32 : -0.2);
    const s = 0.72 + (i % 3) * 0.28;
    m.scale.setScalar(s);
    addOutline(m, 0.055 * scale, 0x102835);
    addEmissive(m);
    g.add(m);
  }
  return g;
}

export function createVorhhunBoss(ctx, bossConfig) {
  const { THREE, scene, textures } = ctx;
  const { mossyRockTex, crystalTex } = textures;
  const bossBaseZ = bossConfig?.basePos?.[2] ?? BOSS_BASE_Z;
  const bossMaxHp = bossConfig?.maxHp ?? 12000;
  const partMaxHp = bossConfig?.parts?.[0]?.maxHp ?? 3200;
  const root = new THREE.Group();
  root.position.set(0, 0, bossBaseZ);
  scene.add(root);

  const torsoMat = createToonMaterial(THREE, {
    map: mossyRockTex,
    color: 0xa89b88,
    emissive: 0x000000,
    rimColor: 0xffecc2,
    rimStrength: 0.22,
  });
  const darkRockMat = createToonMaterial(THREE, { map: mossyRockTex, color: 0x706458 });
  const mossMat = createToonMaterial(THREE, { color: 0x5ca642 });
  const crystalMat = createToonMaterial(THREE, {
    map: crystalTex,
    color: 0x62f2ff,
    emissive: 0x18c0e8,
    emissiveIntensity: 0.65,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7cf8ff });

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0, 2.2); // leans over northern edge
  root.add(torsoPivot);

  // Massive boulder torso
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 5.2, 8), darkRockMat);
  waist.position.set(0, 1.8, -0.4);
  waist.castShadow = true;
  waist.receiveShadow = true;
  addOutline(waist, 0.14, 0x221711);
  torsoPivot.add(waist);

  const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 1), torsoMat);
  chest.scale.set(1.22, 0.96, 0.92);
  chest.position.set(0, 6.2, 0.5);
  chest.castShadow = true;
  chest.receiveShadow = true;
  addOutline(chest, 0.15, 0x221711);
  torsoPivot.add(chest);

  // Glowing Runic Chest Core (vulnerable weak point!)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 5.5, 4.35);
  const coreFrame = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.34, 6, 8), darkRockMat);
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

  // Broad craggy shoulders + emerald moss caps + giant crystal spires
  for (const side of [-1, 1]) {
    const shBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(2.55, 0), torsoMat);
    shBoulder.position.set(side * 5.2, 7.6, 0.1);
    shBoulder.castShadow = true;
    addOutline(shBoulder, 0.13, 0x221711);
    torsoPivot.add(shBoulder);

    const mossCap = new THREE.Mesh(new THREE.SphereGeometry(2.05, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.58), mossMat);
    mossCap.position.set(side * 5.2, 8.2, 0.0);
    addOutline(mossCap, 0.09, 0x182b12);
    torsoPivot.add(mossCap);

    const crystals = createCrystalCluster(THREE, crystalMat, 4, 1.18);
    crystals.position.set(side * 5.4, 9.7, -0.3);
    crystals.rotation.z = -side * 0.35;
    torsoPivot.add(crystals);
  }

  // Dorsal rock ridge crystals
  const backCrystals = createCrystalCluster(THREE, crystalMat, 5, 1.35);
  backCrystals.position.set(0, 10.6, -1.6);
  backCrystals.rotation.x = -0.32;
  torsoPivot.add(backCrystals);

  // Colossal carved stone head + jaw
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 9.8, 2.2);
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 3.0), torsoMat);
  cranium.castShadow = true;
  addOutline(cranium, 0.12, 0x221711);
  headPivot.add(cranium);

  const crownMoss = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.65, 3.1), mossMat);
  crownMoss.position.y = 1.45;
  addOutline(crownMoss, 0.08, 0x1a2d12);
  headPivot.add(crownMoss);

  // Rock horns
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 5), darkRockMat);
    horn.position.set(s * 1.95, 1.75, -0.2);
    horn.rotation.z = -s * 0.52;
    addOutline(horn, 0.09, 0x221711);
    headPivot.add(horn);

    // Glowing eyes
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 0.25), eyeMat);
    eye.position.set(s * 0.78, 0.28, 1.48);
    addOutline(eye);
    addEmissive(eye);
    headPivot.add(eye);
  }

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -1.0, 0.3);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.0, 2.4), darkRockMat);
  jaw.position.set(0, -0.3, 0.3);
  addOutline(jaw, 0.1, 0x221711);
  jawPivot.add(jaw);
  // Glowing throat inside mouth
  const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.6), coreMat);
  mouthGlow.position.set(0, 0.32, 0.7);
  addOutline(mouthGlow);
  addEmissive(mouthGlow);
  jawPivot.add(mouthGlow);
  headPivot.add(jawPivot);
  torsoPivot.add(headPivot);

  // Helper to build articulated giant stone hands + floating boulder forearms
  // Viewer-left is Vorhhun's RIGHT hand (右手); Viewer-right is Vorhhun's LEFT hand (左手)
  function buildHand(sideKey, label, signX) {
    const handMat = createToonMaterial(THREE, {
      map: mossyRockTex,
      color: 0xa2937f,
      emissive: 0x000000,
      rimColor: 0xffecc2,
      rimStrength: 0.22,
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

    // Palm boulder
    const palm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.75, 3.0), handMat);
    palm.position.y = 0.2;
    palm.castShadow = true;
    palm.receiveShadow = true;
    addOutline(palm, 0.12, 0x221711);
    group.add(palm);

    // Moss patch on back of hand
    const backMoss = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.4, 2.2), mossMat);
    backMoss.position.set(0, 1.15, -0.15);
    addOutline(backMoss, 0.07, 0x192b12);
    group.add(backMoss);

    // 4 chunky faceted fingers facing arena + thumb
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.78;
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 1.35), darkRockMat);
      knuckle.position.set(fx, -0.15, 1.9);
      knuckle.rotation.x = 0.35;
      knuckle.castShadow = true;
      addOutline(knuckle, 0.07, 0x221711);
      group.add(knuckle);
    }
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 1.5), darkRockMat);
    thumb.position.set(-signX * 1.85, -0.1, 0.65);
    thumb.rotation.y = signX * 0.5;
    thumb.castShadow = true;
    addOutline(thumb, 0.07, 0x221711);
    group.add(thumb);

    // Prominent destructible crystal cluster on hand back
    const crystalsGroup = createCrystalCluster(THREE, handCrystalMat, 4, 0.95);
    crystalsGroup.position.set(0, 1.25, -0.2);
    group.add(crystalsGroup);

    // 3 floating boulder segments bridging shoulder -> wrist
    const armSegs = [];
    for (let s = 0; s < 3; s++) {
      const size = 1.65 - s * 0.22;
      const seg = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), handMat);
      seg.castShadow = true;
      addOutline(seg, 0.1, 0x221711);
      scene.add(seg);
      armSegs.push(seg);
    }

    // Subtle orange-amber target indicator ring under grounded hand so players know it's hittable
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

  // Vorhhun faces +Z (toward camera), so viewer-left (-X) is Vorhhun's RIGHT hand (右手)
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
    hp: bossMaxHp,
    maxHp: bossMaxHp,
    phase: 1,
    partsBroken: 0,
    torsoFlash: 0,
    state: 'idle', // idle | slam_telegraph | slam_drop | slam_rest | slam_return | meteor_cast | stagger | phase_roar | dead
    stateTimer: 0,
    nextAttackDelay: 1.5,
    lastPattern: '',
    activeHandKey: 'right',
    slamTarget: new THREE.Vector3(),
    slamStart: new THREE.Vector3(),
    slamFollowup: false,
    activeTelegraph: null,
    meteorSpawnQueue: [],
    roarAmount: 0,
    deadDrop: 0,
    coreWorldPos: new THREE.Vector3(0, 0, -12.6),
  };
}

// Helper: update floating forearm boulders to bridge shoulder -> hand cleanly

export function updateArmSegments(boss, hand, elapsed = 0) {
  const tmpShoulderWorld = hand._tmpShoulder || (hand._tmpShoulder = hand.pos.clone());
  boss.torsoPivot.localToWorld(tmpShoulderWorld.copy(hand.shoulderLocal));
  for (let i = 0; i < hand.armSegs.length; i++) {
    const t = (i + 1) / (hand.armSegs.length + 1);
    const seg = hand.armSegs[i];
    seg.position.lerpVectors(tmpShoulderWorld, hand.pos, t);
    seg.position.y += Math.sin(t * Math.PI) * 1.4;
    seg.rotation.y += 0.005;
  }
  const grounded = hand.pos.y <= 3.0 && boss.hp > 0;
  hand.hitHint.visible = grounded && !hand.broken;
  if (hand.hitHint.visible) {
    hand.hitHint.position.set(hand.pos.x, 0.06, hand.pos.z);
    const pulse = 0.94 + Math.sin(elapsed * 5.2 + (hand.signX > 0 ? 1 : 0)) * 0.06;
    hand.hitHint.scale.set(pulse, pulse, 1);
  }
}


export function startSlam(ctx, handKey, followup = false) {
  const { boss, player, vfx, sfx } = ctx;
  boss.activeHandKey = handKey;
  const hand = boss.hands[handKey];
  boss.state = 'slam_telegraph';
  const dur = boss.phase === 2 ? 1.18 : 1.48;
  boss.stateTimer = dur;
  boss.slamFollowup = followup;

  // Target player's current position clamped to Vorhhun's reachable arena zone
  let tx = player.root.position.x + (Math.random() - 0.5) * 0.8;
  let tz = player.root.position.z + (Math.random() - 0.5) * 0.8;
  const dist = Math.hypot(tx, tz);
  if (dist > 11.4) {
    tx = (tx / dist) * 11.4;
    tz = (tz / dist) * 11.4;
  }
  tz = Math.min(8.6, Math.max(-7.8, tz));
  boss.slamTarget.set(tx, 0.95, tz);
  boss.slamStart.copy(hand.pos);

  boss.activeTelegraph = vfx.createTelegraphRing(tx, tz, 4.2, dur, 0xff2222);
}

export function startMeteorRain(ctx) {
  const { boss, player, hud, sfx } = ctx;
  boss.state = 'meteor_cast';
  const count = boss.phase === 2 ? 8 : 5;
  boss.stateTimer = count * 0.34 + 1.85;
  boss.meteorSpawnQueue = [];
  for (let i = 0; i < count; i++) {
    // First meteor targets near player; others spread around arena
    let mx, mz;
    if (i === 0 || (boss.phase === 2 && i === 4)) {
      mx = player.root.position.x + (Math.random() - 0.5) * 1.4;
      mz = player.root.position.z + (Math.random() - 0.5) * 1.4;
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 2.0 + Math.random() * 10.5;
      mx = Math.cos(a) * r;
      mz = Math.sin(a) * r;
    }
    const cl = Math.hypot(mx, mz);
    if (cl > 12.2) {
      mx = (mx / cl) * 12.2;
      mz = (mz / cl) * 12.2;
    }
    if (mz < -8.0) mz = -7.5 + Math.random() * 4.0;
    boss.meteorSpawnQueue.push({ delay: 0.25 + i * 0.34, x: mx, z: mz });
  }
  sfx.roar();
  hud.showBanner('岩石落とし！', true, 1.5);
}

export function updateBoss(ctx, dt) {
  const { THREE, scene, boss, player, vfx, sfx, hud, combat, bossConfig } = ctx;
  const BOSS_BASE_Z_VAL = bossConfig?.basePos?.[2] ?? BOSS_BASE_Z;
  if (boss.state === 'dead') {
    boss.deadDrop = Math.min(1, boss.deadDrop + dt * 0.65);
    boss.torsoPivot.position.y = -boss.deadDrop * 6.5;
    boss.torsoPivot.rotation.x = boss.deadDrop * 0.48;
    boss.hands.right.pos.y = Math.max(-1.0, boss.hands.right.pos.y - dt * 2.5);
    boss.hands.left.pos.y = Math.max(-1.0, boss.hands.left.pos.y - dt * 2.5);
    boss.hands.right.group.position.copy(boss.hands.right.pos);
    boss.hands.left.group.position.copy(boss.hands.left.pos);
    updateArmSegments(boss, boss.hands.right, ctx.elapsed);
    updateArmSegments(boss, boss.hands.left, ctx.elapsed);
    return;
  }

  // Idle breathing motion & crystal pulse
  const breath = Math.sin(ctx.elapsed * 1.65);
  boss.coreMesh.rotation.y += dt * (boss.phase === 2 ? 2.4 : 1.1);
  boss.coreMesh.rotation.x = Math.sin(ctx.elapsed * 2.1) * 0.25;
  boss.coreLight.intensity = (boss.phase === 2 ? 3.2 : 2.2) + Math.sin(ctx.elapsed * 5.0) * 0.45;

  // Hit flash decay
  if (boss.torsoFlash > 0) {
    boss.torsoFlash -= dt;
    boss.torsoMat.emissive.setHex(0xffe0b0);
    boss.torsoMat.emissiveIntensity = Math.max(0, boss.torsoFlash / 0.11) * 0.7;
  } else {
    boss.torsoMat.emissiveIntensity = 0;
  }
  for (const h of [boss.hands.right, boss.hands.left]) {
    if (h.flashTimer > 0) {
      h.flashTimer -= dt;
      h.handMat.emissive.setHex(0xffe0b0);
      h.handMat.emissiveIntensity = Math.max(0, h.flashTimer / 0.11) * 0.75;
    } else {
      h.handMat.emissiveIntensity = 0;
    }
  }

  // Head & Jaw subtle tracking toward player
  const desiredHeadYaw = Math.max(-0.45, Math.min(0.45, Math.atan2(player.root.position.x, Math.max(6, player.root.position.z - BOSS_BASE_Z_VAL))));
  boss.headPivot.rotation.y += (desiredHeadYaw - boss.headPivot.rotation.y) * Math.min(1, dt * 4);
  const jawTarget = (boss.state === 'meteor_cast' || boss.state === 'phase_roar' || boss.state === 'slam_telegraph') ? 0.58 : (boss.state === 'stagger' ? 0.42 : 0.08 + breath * 0.04);
  boss.jawPivot.rotation.x += (jawTarget - boss.jawPivot.rotation.x) * Math.min(1, dt * 7);

  if (ctx.gameState !== 'playing') {
    // Gentle idle animation on title screen
    boss.torsoPivot.position.set(0, breath * 0.35, 2.2);
    boss.hands.right.pos.set(-6.4, 1.35 + breath * 0.25, -8.2);
    boss.hands.left.pos.set(6.4, 1.35 - breath * 0.25, -8.2);
    boss.hands.right.group.position.copy(boss.hands.right.pos);
    boss.hands.left.group.position.copy(boss.hands.left.pos);
    updateArmSegments(boss, boss.hands.right, ctx.elapsed);
    updateArmSegments(boss, boss.hands.left, ctx.elapsed);
    return;
  }

  // Boss state machine
  if (boss.state === 'idle') {
    boss.torsoPivot.position.lerp(new THREE.Vector3(0, breath * 0.32, 2.2), Math.min(1, dt * 4));
    boss.torsoPivot.rotation.x += (0 - boss.torsoPivot.rotation.x) * Math.min(1, dt * 4);
    for (const h of [boss.hands.right, boss.hands.left]) {
      h.pos.lerp(new THREE.Vector3(h.restPos.x, h.restPos.y + Math.sin(ctx.elapsed * 1.8 + h.signX) * 0.2, h.restPos.z), Math.min(1, dt * 4));
      h.group.rotation.x *= 0.88;
    }
    boss.nextAttackDelay -= dt;
    if (boss.nextAttackDelay <= 0) {
      const r = Math.random();
      if (r < 0.36 && boss.lastPattern !== 'meteor') {
        boss.lastPattern = 'meteor';
        startMeteorRain(ctx);
      } else {
        boss.lastPattern = 'slam';
        const pick = Math.random() < 0.5 ? 'right' : 'left';
        const twin = boss.phase === 2 && Math.random() < 0.55;
        startSlam(ctx, pick, twin);
      }
    }
  } else if (boss.state === 'slam_telegraph') {
    const hand = boss.hands[boss.activeHandKey];
    boss.stateTimer -= dt;
    const raised = new THREE.Vector3(boss.slamTarget.x, 12.2, boss.slamTarget.z - 2.0);
    hand.pos.lerp(raised, Math.min(1, dt * 4.5));
    hand.group.rotation.x += (-0.6 - hand.group.rotation.x) * Math.min(1, dt * 5);
    boss.torsoPivot.rotation.x += (-0.14 - boss.torsoPivot.rotation.x) * Math.min(1, dt * 4);
    // flare hand crystals red-orange while winding up
    hand.handCrystalMat.emissive.setHex(0xff3a1c);
    hand.handCrystalMat.emissiveIntensity = 1.15;

    if (boss.stateTimer <= 0) {
      boss.state = 'slam_drop';
      boss.stateTimer = 0.14;
      boss.slamStart.copy(hand.pos);
    }
  } else if (boss.state === 'slam_drop') {
    const hand = boss.hands[boss.activeHandKey];
    boss.stateTimer -= dt;
    const t = 1 - Math.max(0, boss.stateTimer / 0.14);
    hand.pos.lerpVectors(boss.slamStart, boss.slamTarget, t * t);
    hand.group.rotation.x = -0.6 + t * 0.72;
    boss.torsoPivot.rotation.x = -0.14 + t * 0.34;

    if (boss.stateTimer <= 0) {
      // IMPACT!
      hand.pos.copy(boss.slamTarget);
      hand.group.rotation.x = 0.08;
      if (boss.activeTelegraph) {
        scene.remove(boss.activeTelegraph.group);
        boss.activeTelegraph = null;
      }
      vfx.spawnShockwave(boss.slamTarget.x, boss.slamTarget.z, 0.8, 5.2, 0xff9b45, 0.42);
      vfx.spawnCrackDecal(boss.slamTarget.x, boss.slamTarget.z, 3.6);
      vfx.spawnParticles(boss.slamTarget.clone(), 22, 0xb89c78, { speed: 10, upSpeed: 7.5, life: 0.75, scale: 1.35 });
      vfx.spawnParticles(boss.slamTarget.clone(), 12, 0xff9436, { speed: 7, upSpeed: 6, life: 0.45, shard: true, scale: 0.9 });
      sfx.slam();
      ctx.shakeMag = Math.max(ctx.shakeMag, 0.95);

      // Check player hit inside slam ring
      const dist = Math.hypot(player.root.position.x - boss.slamTarget.x, player.root.position.z - boss.slamTarget.z);
      if (dist <= 4.2) {
        combat.damagePlayer(hand.broken ? 17 : 24);
      }

      // Restore crystal tint
      hand.handCrystalMat.emissive.setHex(boss.phase === 2 ? 0xff3e14 : 0x16c4eb);
      hand.handCrystalMat.emissiveIntensity = 0.7;

      boss.state = 'slam_rest';
      boss.stateTimer = boss.slamFollowup ? 0.55 : 1.65;
    }
  } else if (boss.state === 'slam_rest') {
    boss.stateTimer -= dt;
    boss.torsoPivot.rotation.x += (0.16 - boss.torsoPivot.rotation.x) * Math.min(1, dt * 4);
    if (boss.stateTimer <= 0) {
      if (boss.slamFollowup) {
        const other = boss.activeHandKey === 'right' ? 'left' : 'right';
        startSlam(ctx, other, false);
      } else {
        boss.state = 'slam_return';
        boss.stateTimer = 0.65;
      }
    }
  } else if (boss.state === 'slam_return') {
    boss.stateTimer -= dt;
    const hand = boss.hands[boss.activeHandKey];
    hand.pos.lerp(hand.restPos, Math.min(1, dt * 5.2));
    hand.group.rotation.x *= 0.85;
    boss.torsoPivot.rotation.x *= 0.9;
    if (boss.stateTimer <= 0) {
      boss.state = 'idle';
      boss.nextAttackDelay = boss.phase === 2 ? 1.1 : 1.65;
    }
  } else if (boss.state === 'meteor_cast') {
    boss.stateTimer -= dt;
    // Raise both hands menacingly
    boss.hands.right.pos.lerp(new THREE.Vector3(-7.6, 8.8, -9.0), Math.min(1, dt * 3.5));
    boss.hands.left.pos.lerp(new THREE.Vector3(7.6, 8.8, -9.0), Math.min(1, dt * 3.5));
    boss.torsoPivot.rotation.x += (-0.18 - boss.torsoPivot.rotation.x) * Math.min(1, dt * 3);

    for (let i = boss.meteorSpawnQueue.length - 1; i >= 0; i--) {
      const item = boss.meteorSpawnQueue[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        vfx.spawnMeteor(item.x, item.z, boss.phase === 2 ? 1.25 : 1.55);
        boss.meteorSpawnQueue.splice(i, 1);
      }
    }
    if (boss.stateTimer <= 0 && boss.meteorSpawnQueue.length === 0) {
      boss.state = 'idle';
      boss.nextAttackDelay = boss.phase === 2 ? 1.2 : 1.85;
    }
  } else if (boss.state === 'stagger') {
    boss.stateTimer -= dt;
    // Slump forward dramatically so core is vulnerable!
    boss.torsoPivot.position.lerp(new THREE.Vector3(0, -1.65, 4.9), Math.min(1, dt * 4));
    boss.torsoPivot.rotation.x += (0.38 - boss.torsoPivot.rotation.x) * Math.min(1, dt * 4);
    boss.hands.right.pos.lerp(new THREE.Vector3(-7.0, 0.9, -6.5), Math.min(1, dt * 4));
    boss.hands.left.pos.lerp(new THREE.Vector3(7.0, 0.9, -6.5), Math.min(1, dt * 4));
    if (boss.stateTimer <= 0) {
      boss.state = 'idle';
      boss.nextAttackDelay = 1.4;
    }
  } else if (boss.state === 'phase_roar') {
    boss.stateTimer -= dt;
    boss.torsoPivot.rotation.x = -0.2 + Math.sin(ctx.elapsed * 26) * 0.04;
    boss.hands.right.pos.lerp(new THREE.Vector3(-8.4, 9.6, -8.8), Math.min(1, dt * 5));
    boss.hands.left.pos.lerp(new THREE.Vector3(8.4, 9.6, -8.8), Math.min(1, dt * 5));
    if (boss.stateTimer <= 0) {
      boss.state = 'idle';
      boss.nextAttackDelay = 0.85;
    }
  }

  boss.hands.right.group.position.copy(boss.hands.right.pos);
  boss.hands.left.group.position.copy(boss.hands.left.pos);
  updateArmSegments(boss, boss.hands.right, ctx.elapsed);
  updateArmSegments(boss, boss.hands.left, ctx.elapsed);
}
