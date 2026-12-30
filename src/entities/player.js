// Player knight model, animation & movement
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';

export function createPlayer(ctx, classConfig) {
  const { THREE, scene } = ctx;
  const maxHp = classConfig?.maxHp ?? 100;
  const maxMp = classConfig?.maxMp ?? 100;
  const moveSpeed = classConfig?.moveSpeed ?? 8.6;
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const steelMat = createToonMaterial(THREE, {
    color: 0xd9e4ef,
    emissive: 0x1d2633,
    emissiveIntensity: 0.12,
    rimColor: 0xfff4d2,
    rimStrength: 0.28,
  });
  const darkSteelMat = createToonMaterial(THREE, { color: 0x627082 });
  const goldMat = createToonMaterial(THREE, { color: 0xf0c559, emissive: 0x452d08, emissiveIntensity: 0.18 });
  const capeMat = createToonMaterial(THREE, { color: 0xd92638, side: THREE.DoubleSide });
  const capeDarkMat = createToonMaterial(THREE, { color: 0xa61727, side: THREE.DoubleSide });
  const runeMat = new THREE.MeshBasicMaterial({ color: 0x6bf0ff });

  // Crisp foot ring for clear position read against red AoEs
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.84, 24),
    new THREE.MeshBasicMaterial({ color: 0x78e8ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.04;
  root.add(footRing);

  // Soft ground contact shadow under knight
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 18),
    new THREE.MeshBasicMaterial({ color: 0x0c161e, transparent: true, opacity: 0.44, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Sculpted tapered armored greaves, knee guards & wedge sabatons
  const legGeo = new THREE.CylinderGeometry(0.16, 0.13, 0.66, 7);
  const kneeGeo = new THREE.OctahedronGeometry(0.135, 0);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.22, 0.78, 0);
  const leftLeg = new THREE.Mesh(legGeo, darkSteelMat);
  leftLeg.position.y = -0.34;
  leftLeg.castShadow = true;
  addOutline(leftLeg, 0.04, 0x1c1410);
  leftLegPivot.add(leftLeg);
  const lKnee = new THREE.Mesh(kneeGeo, steelMat);
  lKnee.position.set(0, -0.28, 0.14);
  addOutline(lKnee, 0.025, 0x1c1410);
  leftLegPivot.add(lKnee);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.34), steelMat);
  lBoot.position.set(0, -0.66, 0.03);
  lBoot.castShadow = true;
  addOutline(lBoot, 0.035, 0x1c1410);
  leftLegPivot.add(lBoot);
  const lToe = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), steelMat);
  lToe.rotation.x = Math.PI / 2;
  lToe.rotation.y = Math.PI / 4;
  lToe.scale.set(1.15, 1.0, 0.68);
  lToe.position.set(0, -0.69, 0.26);
  addOutline(lToe, 0.03, 0x1c1410);
  leftLegPivot.add(lToe);
  bodyPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.22, 0.78, 0);
  const rightLeg = new THREE.Mesh(legGeo, darkSteelMat);
  rightLeg.position.y = -0.34;
  rightLeg.castShadow = true;
  addOutline(rightLeg, 0.04, 0x1c1410);
  rightLegPivot.add(rightLeg);
  const rKnee = new THREE.Mesh(kneeGeo, steelMat);
  rKnee.position.set(0, -0.28, 0.14);
  addOutline(rKnee, 0.025, 0x1c1410);
  rightLegPivot.add(rKnee);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.34), steelMat);
  rBoot.position.set(0, -0.66, 0.03);
  rBoot.castShadow = true;
  addOutline(rBoot, 0.035, 0x1c1410);
  rightLegPivot.add(rBoot);
  const rToe = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), steelMat);
  rToe.rotation.x = Math.PI / 2;
  rToe.rotation.y = Math.PI / 4;
  rToe.scale.set(1.15, 1.0, 0.68);
  rToe.position.set(0, -0.69, 0.26);
  addOutline(rToe, 0.03, 0x1c1410);
  rightLegPivot.add(rToe);
  bodyPivot.add(rightLegPivot);

  // Heroic V-tapered cuirass, gold waist belt & beveled tassets
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.86, 8), steelMat);
  torso.scale.set(1.05, 1.0, 0.68);
  torso.position.y = 1.28;
  torso.castShadow = true;
  addOutline(torso, 0.045, 0x1c1410);
  bodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.16, 8), goldMat);
  belt.scale.set(1.05, 1.0, 0.72);
  belt.position.y = 0.86;
  addOutline(belt, 0.03, 0x1c1410);
  bodyPivot.add(belt);

  // Armored skirt tassets (front + sides)
  const frontTasset = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 4), steelMat);
  frontTasset.rotation.y = Math.PI / 4;
  frontTasset.scale.set(1.15, 1.0, 0.28);
  frontTasset.position.set(0, 0.68, 0.26);
  frontTasset.rotation.x = -0.14;
  addOutline(frontTasset, 0.025, 0x1c1410);
  bodyPivot.add(frontTasset);
  for (const s of [-1, 1]) {
    const sideTasset = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.08), darkSteelMat);
    sideTasset.position.set(s * 0.36, 0.7, 0.08);
    sideTasset.rotation.set(0, s * 1.15, s * 0.2);
    addOutline(sideTasset, 0.025, 0x1c1410);
    bodyPivot.add(sideTasset);
  }

  const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeMat);
  chestCrest.position.set(0, 1.36, 0.36);
  addOutline(chestCrest);
  addEmissive(chestCrest);
  bodyPivot.add(chestCrest);

  // Arched layered pauldrons with gold bevel edge
  for (const s of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), steelMat);
    pauldron.position.set(s * 0.54, 1.56, 0);
    pauldron.rotation.z = s * -0.45;
    pauldron.castShadow = true;
    addOutline(pauldron, 0.04, 0x1c1410);
    bodyPivot.add(pauldron);

    const rimPlate = new THREE.Mesh(new THREE.SphereGeometry(0.29, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.45), darkSteelMat);
    rimPlate.position.set(s * 0.62, 1.44, 0);
    rimPlate.rotation.z = s * -0.55;
    addOutline(rimPlate, 0.028, 0x1c1410);
    bodyPivot.add(rimPlate);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.042, 5, 10), goldMat);
    trim.position.set(s * 0.57, 1.51, 0);
    trim.rotation.set(Math.PI / 2, s * -0.45, 0);
    addOutline(trim);
    bodyPivot.add(trim);
  }

  // Crested visored knight helm & swept 3-segment crimson horsehair plume
  const head = new THREE.Group();
  head.position.set(0, 2.02, 0);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.37, 10, 8), steelMat);
  helm.scale.set(0.95, 1.08, 1.02);
  helm.castShadow = true;
  addOutline(helm, 0.045, 0x1c1410);
  head.add(helm);

  const facePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.22, 0.34, 6), steelMat);
  facePlate.position.set(0, -0.14, 0.14);
  facePlate.rotation.x = 0.12;
  addOutline(facePlate, 0.035, 0x1c1410);
  head.add(facePlate);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.24), new THREE.MeshBasicMaterial({ color: 0x181312 }));
  visor.position.set(0, -0.02, 0.3);
  addOutline(visor);
  head.add(visor);

  for (const s of [-1, 1]) {
    const browWing = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.08, 0.26), goldMat);
    browWing.position.set(s * 0.14, 0.08, 0.3);
    browWing.rotation.z = s * -0.22;
    addOutline(browWing, 0.02, 0x1c1410);
    head.add(browWing);
  }

  const crestFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.44), goldMat);
  crestFin.position.set(0, 0.34, -0.02);
  addOutline(crestFin, 0.02, 0x1c1410);
  head.add(crestFin);

  const plumeSegs = [
    { y: 0.42, z: -0.22, rx: -0.68, r: 0.13, len: 0.34 },
    { y: 0.34, z: -0.46, rx: -1.18, r: 0.15, len: 0.38 },
    { y: 0.14, z: -0.66, rx: -1.65, r: 0.11, len: 0.36 },
  ];
  plumeSegs.forEach((ps, idx) => {
    const seg = new THREE.Mesh(
      idx === 2 ? new THREE.ConeGeometry(ps.r, ps.len, 6) : new THREE.CylinderGeometry(ps.r * 0.72, ps.r, ps.len, 6),
      idx === 2 ? capeDarkMat : capeMat
    );
    seg.position.set(0, ps.y, ps.z);
    seg.rotation.x = ps.rx;
    addOutline(seg, 0.026, 0x260b0e);
    head.add(seg);
  });
  bodyPivot.add(head);

  // Articulated Dynamic Tapered Red Cape (3 panels + gold shoulder clasps)
  const capePivots = [];
  let parentCape = bodyPivot;
  const capeWidths = [0.78, 0.94, 1.08];
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    if (i === 0) {
      pivot.position.set(0, 1.62, -0.28);
      for (const s of [-1, 1]) {
        const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
        clasp.position.set(s * 0.34, 0.02, 0.06);
        addOutline(clasp);
        pivot.add(clasp);
      }
    } else {
      pivot.position.set(0, -0.46, 0);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(capeWidths[i], 0.5, 0.055), i === 2 ? capeDarkMat : capeMat);
    panel.position.y = -0.24;
    panel.castShadow = true;
    addOutline(panel, 0.03, 0x260b0e);
    pivot.add(panel);
    parentCape.add(pivot);
    capePivots.push(pivot);
    parentCape = pivot;
  }

  // Left arm & hexagonal gold-rimmed kite shield with cross emblem
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.6, 1.48, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.62, 6), steelMat);
  lArmMesh.position.y = -0.25;
  addOutline(lArmMesh, 0.035, 0x1c1410);
  leftArm.add(lArmMesh);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.2, -0.32, 0.14);
  shieldGroup.rotation.y = Math.PI / 2;
  const kiteTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.09), steelMat);
  kiteTop.position.y = 0.08;
  kiteTop.castShadow = true;
  addOutline(kiteTop, 0.035, 0x1c1410);
  shieldGroup.add(kiteTop);
  const kiteTip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.48, 4), steelMat);
  kiteTip.rotation.x = Math.PI;
  kiteTip.rotation.y = Math.PI / 4;
  kiteTip.scale.set(1.22, 1.0, 0.25);
  kiteTip.position.y = -0.36;
  kiteTip.castShadow = true;
  addOutline(kiteTip, 0.03, 0x1c1410);
  shieldGroup.add(kiteTip);
  const kiteRim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.11), goldMat);
  kiteRim.position.y = 0.34;
  addOutline(kiteRim);
  shieldGroup.add(kiteRim);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.11), capeMat);
  crossV.position.set(0, -0.04, 0.02);
  shieldGroup.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.11), capeMat);
  crossH.position.set(0, 0.08, 0.02);
  shieldGroup.add(crossH);
  const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  shieldBoss.position.set(0, 0.08, 0.08);
  addOutline(shieldBoss);
  shieldGroup.add(shieldBoss);
  leftArm.add(shieldGroup);
  bodyPivot.add(leftArm);

  // Right arm & diamond-section runic broadsword with swept crossguard
  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.62, 1.48, 0.06);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.62, 6), steelMat);
  rArmMesh.position.y = -0.26;
  addOutline(rArmMesh, 0.035, 0x1c1410);
  swordArmPivot.add(rArmMesh);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.05, -0.5, 0.16);
  swordGroup.rotation.x = Math.PI / 2 - 0.18;

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
  pommel.position.y = -0.24;
  addOutline(pommel);
  swordGroup.add(pommel);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.44, 6), createToonMaterial(THREE, { color: 0x5c341e }));
  addOutline(grip);
  swordGroup.add(grip);
  for (const s of [-1, 1]) {
    const guardWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.14), goldMat);
    guardWing.position.set(s * 0.16, 0.25, 0);
    guardWing.rotation.z = s * 0.22;
    addOutline(guardWing, 0.025, 0x1c1410);
    swordGroup.add(guardWing);
  }
  const bladeMat = createToonMaterial(THREE, { color: 0xf4f9ff, emissive: 0xaadfff, emissiveIntensity: 0.22 });
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.72, 4), bladeMat);
  blade.scale.set(1.3, 1.0, 0.32);
  blade.rotation.y = Math.PI / 4;
  blade.position.y = 1.15;
  blade.castShadow = true;
  addOutline(blade, 0.032, 0x1a1d24);
  swordGroup.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.42, 4), createToonMaterial(THREE, { color: 0xffffff, emissive: 0x9be4ff, emissiveIntensity: 0.28 }));
  tip.scale.set(1.22, 1.0, 0.32);
  tip.position.y = 2.21;
  tip.rotation.y = Math.PI / 4;
  addOutline(tip, 0.028, 0x1a1d24);
  swordGroup.add(tip);
  const hiltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), runeMat);
  hiltGem.position.set(0, 0.26, 0.09);
  addOutline(hiltGem);
  addEmissive(hiltGem);
  swordGroup.add(hiltGem);

  swordArmPivot.add(swordGroup);
  bodyPivot.add(swordArmPivot);

  root.position.set(0, 0, 7.5);
  root.rotation.y = Math.PI; // face Vorhhun at start
  scene.add(root);

  return {
    root,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    leftArm,
    swordArmPivot,
    capePivots,
    footRing,
    steelMat,
    hp: maxHp,
    mp: maxMp,
    invulnTimer: 0,
    hurtFlash: 0,
    walkCycle: 0,
    facing: Math.PI,
    comboStep: 0,
    comboResetTimer: 0,
    attackAnimTimer: 0,
    attackAnimDir: 1,
    actionState: 'idle', // idle | dash | spin | cast | dodge
    actionTimer: 0,
    actionDuration: 0,
    dashDir: new THREE.Vector3(),
    dashHitIds: new Set(),
    spinTicksDone: 0,
    moveTarget: null,
    cooldowns: [0, 0, 0, 0],
    dodgeCd: 0,
    speed: moveSpeed,
  };
}


export function updatePlayer(ctx, dt) {
  const { THREE, player, boss, input, vfx, combat, classConfig } = ctx;
  const maxMp = classConfig.maxMp;
  const mpRegen = classConfig.mpRegenPerSec;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.dodgeCd > 0) player.dodgeCd = Math.max(0, player.dodgeCd - dt);
  for (let i = 0; i < 4; i++) {
    if (player.cooldowns[i] > 0) player.cooldowns[i] = Math.max(0, player.cooldowns[i] - dt);
  }
  if (player.comboResetTimer > 0) {
    player.comboResetTimer -= dt;
    if (player.comboResetTimer <= 0) player.comboStep = 0;
  }
  if (ctx.gameState === 'playing') {
    player.mp = Math.min(maxMp, player.mp + mpRegen * dt);
  }

  // Hurt blink on silver armor
  if (player.hurtFlash > 0) {
    player.hurtFlash -= dt;
    player.steelMat.emissive.setHex(0xff3030);
    player.steelMat.emissiveIntensity = 0.85;
  } else {
    player.steelMat.emissive.setHex(0x1d2633);
    player.steelMat.emissiveIntensity = 0.12;
  }

  let moveSpeedFactor = 0;
  if (ctx.gameState === 'playing') {
    if (player.actionState === 'dash') {
      player.actionTimer -= dt;
      const spd = 7.6 / player.actionDuration;
      player.root.position.addScaledVector(player.dashDir, spd * dt);
      input.clampToArena(player.root.position);
      moveSpeedFactor = 2.0;

      // Deal dash slash hit to targets passed through
      const targets = combat.getBossHitTargets();
      for (const t of targets) {
        const key = t.type === 'hand' ? t.hand.key : 'core';
        if (!player.dashHitIds.has(key)) {
          const d = Math.hypot(t.x - player.root.position.x, t.z - player.root.position.z);
          if (d <= t.radius + 2.4) {
            player.dashHitIds.add(key);
            combat.applyDamageToBossTarget(t, 360, { isSkill: true, partBreakMult: 1.15 });
          }
        }
      }
      if (Math.random() < 0.7) {
        vfx.spawnParticles(player.root.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 1, 0x9cf0ff, { speed: 2, upSpeed: 1, life: 0.25, scale: 0.75 });
      }
      if (player.actionTimer <= 0) {
        player.actionState = 'idle';
        vfx.spawnSlashArc(player.root.position, player.facing, 4.4, Math.PI, 0xffffff, 0.08, 0.24, 1);
      }
    } else if (player.actionState === 'dodge') {
      player.actionTimer -= dt;
      const spd = 4.5 / player.actionDuration;
      player.root.position.addScaledVector(player.dashDir, spd * dt);
      input.clampToArena(player.root.position);
      moveSpeedFactor = 1.9;
      if (player.actionTimer <= 0) player.actionState = 'idle';
    } else if (player.actionState === 'spin') {
      player.actionTimer -= dt;
      player.bodyPivot.rotation.y += dt * Math.PI * 12;
      // allow slow drift while spinning
      const iv = input.getMoveInputVector();
      if (iv.lengthSq() > 0.01) {
        player.root.position.x += iv.x * player.speed * 0.52 * dt;
        player.root.position.z += iv.y * player.speed * 0.52 * dt;
        input.clampToArena(player.root.position);
        moveSpeedFactor = 0.8;
      }
      const done = Math.floor(((player.actionDuration - player.actionTimer) / player.actionDuration) * 3);
      while (player.spinTicksDone < Math.min(3, done + 1)) {
        player.spinTicksDone++;
        const targets = combat.getBossHitTargets();
        for (const t of targets) {
          const d = Math.hypot(t.x - player.root.position.x, t.z - player.root.position.z);
          if (d <= 4.85 + t.radius) {
            combat.applyDamageToBossTarget(t, 175, { isSkill: true, partBreakMult: 1.1 });
          }
        }
      }
      if (player.actionTimer <= 0) {
        player.actionState = 'idle';
        player.bodyPivot.rotation.y = 0;
      }
    } else if (player.actionState === 'cast') {
      player.actionTimer -= dt;
      if (player.actionTimer <= 0) player.actionState = 'idle';
    } else {
      // Normal WASD / Joystick / Click-to-move
      const iv = input.getMoveInputVector();
      if (iv.lengthSq() > 0.02) {
        player.moveTarget = null;
        player.root.position.x += iv.x * player.speed * dt;
        player.root.position.z += iv.y * player.speed * dt;
        input.clampToArena(player.root.position);
        const targetFacing = Math.atan2(iv.x, iv.y);
        let diff = targetFacing - player.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.facing += diff * Math.min(1, dt * 16);
        moveSpeedFactor = Math.min(1, iv.length());
      } else if (player.moveTarget) {
        const dx = player.moveTarget.x - player.root.position.x;
        const dz = player.moveTarget.z - player.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          player.moveTarget = null;
        } else {
          const step = Math.min(dist, player.speed * dt);
          player.root.position.x += (dx / dist) * step;
          player.root.position.z += (dz / dist) * step;
          input.clampToArena(player.root.position);
          const targetFacing = Math.atan2(dx, dz);
          let diff = targetFacing - player.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.facing += diff * Math.min(1, dt * 16);
          moveSpeedFactor = 1.0;
        }
      }
    }

    // Gentle solid push-out from grounded hands so knight never clips inside fists
    for (const h of [boss.hands.right, boss.hands.left]) {
      if (h.pos.y <= 2.4 && boss.hp > 0) {
        const dx = player.root.position.x - h.pos.x;
        const dz = player.root.position.z - h.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.25 && d > 0.001) {
          player.root.position.x = h.pos.x + (dx / d) * 2.25;
          player.root.position.z = h.pos.z + (dz / d) * 2.25;
        }
      }
    }
  }

  player.root.rotation.y = player.facing;

  // Leg walk cycle + body bob
  if (moveSpeedFactor > 0.05 && player.actionState === 'idle') {
    player.walkCycle += dt * 13 * moveSpeedFactor;
    player.leftLegPivot.rotation.x = Math.sin(player.walkCycle) * 0.65;
    player.rightLegPivot.rotation.x = -Math.sin(player.walkCycle) * 0.65;
    player.bodyPivot.position.y = Math.abs(Math.sin(player.walkCycle)) * 0.1;
    player.leftArm.rotation.x = -Math.sin(player.walkCycle) * 0.35;
  } else {
    player.leftLegPivot.rotation.x *= 0.8;
    player.rightLegPivot.rotation.x *= 0.8;
    player.bodyPivot.position.y *= 0.8;
    player.leftArm.rotation.x *= 0.8;
  }

  // Dynamic sword arm pose
  if (player.attackAnimTimer > 0) {
    player.attackAnimTimer -= dt;
    const p = 1 - Math.max(0, player.attackAnimTimer / 0.24);
    player.swordArmPivot.rotation.y = (p - 0.5) * 2.8 * player.attackAnimDir;
    player.swordArmPivot.rotation.x = -0.35 - Math.sin(p * Math.PI) * 0.55;
  } else if (player.actionState === 'spin') {
    player.swordArmPivot.rotation.x = -1.2;
    player.swordArmPivot.rotation.y = 0.2;
  } else if (player.actionState === 'cast') {
    player.swordArmPivot.rotation.x = -2.3;
    player.swordArmPivot.rotation.y = 0;
  } else if (player.actionState === 'dash') {
    player.swordArmPivot.rotation.x = -1.35;
    player.swordArmPivot.rotation.y = -0.4;
  } else {
    player.swordArmPivot.rotation.x += (-0.25 - player.swordArmPivot.rotation.x) * Math.min(1, dt * 12);
    player.swordArmPivot.rotation.y *= 0.84;
  }

  // Dynamic flowing red cape
  const billow = 0.22 + moveSpeedFactor * 0.45 + (player.actionState === 'spin' ? 0.55 : 0);
  player.capePivots.forEach((pivot, i) => {
    pivot.rotation.x = billow * (0.65 - i * 0.14) + Math.sin(ctx.elapsed * (6 + moveSpeedFactor * 5) - i * 1.1) * (0.09 + moveSpeedFactor * 0.08);
  });

  // Subtle blink when invulnerable after taking hit
  if (player.hurtFlash > 0) {
    player.footRing.material.color.setHex(0xff5555);
  } else if (player.invulnTimer > 0) {
    player.footRing.material.color.setHex(0xffffff);
  } else {
    player.footRing.material.color.setHex(0x78e8ff);
  }
}
