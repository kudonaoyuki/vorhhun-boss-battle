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

  // Legs
  const legGeo = new THREE.BoxGeometry(0.32, 0.74, 0.34);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.22, 0.78, 0);
  const leftLeg = new THREE.Mesh(legGeo, darkSteelMat);
  leftLeg.position.y = -0.35;
  leftLeg.castShadow = true;
  addOutline(leftLeg, 0.04, 0x1c1410);
  leftLegPivot.add(leftLeg);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.44), steelMat);
  lBoot.position.set(0, -0.66, 0.06);
  lBoot.castShadow = true;
  addOutline(lBoot, 0.035, 0x1c1410);
  leftLegPivot.add(lBoot);
  bodyPivot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.22, 0.78, 0);
  const rightLeg = new THREE.Mesh(legGeo, darkSteelMat);
  rightLeg.position.y = -0.35;
  rightLeg.castShadow = true;
  addOutline(rightLeg, 0.04, 0x1c1410);
  rightLegPivot.add(rightLeg);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.44), steelMat);
  rBoot.position.set(0, -0.66, 0.06);
  rBoot.castShadow = true;
  addOutline(rBoot, 0.035, 0x1c1410);
  rightLegPivot.add(rBoot);
  bodyPivot.add(rightLegPivot);

  // Torso (silver cuirass + gold waist belt)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.56), steelMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  addOutline(torso, 0.045, 0x1c1410);
  bodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.62), goldMat);
  belt.position.y = 0.86;
  addOutline(belt, 0.03, 0x1c1410);
  bodyPivot.add(belt);

  const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeMat);
  chestCrest.position.set(0, 1.32, 0.31);
  addOutline(chestCrest);
  addEmissive(chestCrest);
  bodyPivot.add(chestCrest);

  // Golden-trimmed pauldrons
  for (const s of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.31, 8, 6), steelMat);
    pauldron.position.set(s * 0.6, 1.56, 0);
    pauldron.castShadow = true;
    addOutline(pauldron, 0.04, 0x1c1410);
    bodyPivot.add(pauldron);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 5, 10), goldMat);
    trim.position.set(s * 0.6, 1.48, 0);
    trim.rotation.x = Math.PI / 2;
    addOutline(trim);
    bodyPivot.add(trim);
  }

  // Helmet & visor & crimson plume
  const head = new THREE.Group();
  head.position.set(0, 1.98, 0);
  const helm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), steelMat);
  helm.castShadow = true;
  addOutline(helm, 0.045, 0x1c1410);
  head.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.25), new THREE.MeshBasicMaterial({ color: 0x1c1614 }));
  visor.position.set(0, -0.02, 0.28);
  addOutline(visor);
  head.add(visor);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.3), goldMat);
  brow.position.set(0, 0.09, 0.28);
  addOutline(brow, 0.025, 0x1c1410);
  head.add(brow);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 6), capeMat);
  plume.position.set(0, 0.42, -0.18);
  plume.rotation.x = -0.82;
  addOutline(plume, 0.03, 0x1c1410);
  head.add(plume);
  bodyPivot.add(head);

  // Articulated Dynamic Red Cape (3 panels)
  const capePivots = [];
  let parentCape = bodyPivot;
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    if (i === 0) pivot.position.set(0, 1.62, -0.32);
    else pivot.position.set(0, -0.46, 0);
    const w = 0.86 + i * 0.14;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.07), i === 2 ? capeDarkMat : capeMat);
    panel.position.y = -0.24;
    panel.castShadow = true;
    addOutline(panel, 0.03, 0x260b0e);
    pivot.add(panel);
    parentCape.add(pivot);
    capePivots.push(pivot);
    parentCape = pivot;
  }

  // Left arm & compact buckler shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 1.48, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), steelMat);
  lArmMesh.position.y = -0.25;
  addOutline(lArmMesh, 0.035, 0x1c1410);
  leftArm.add(lArmMesh);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.1, 6), steelMat);
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.18, -0.32, 0.12);
  shield.castShadow = true;
  addOutline(shield, 0.035, 0x1c1410);
  leftArm.add(shield);
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), goldMat);
  shieldBoss.position.set(-0.24, -0.32, 0.12);
  addOutline(shieldBoss);
  leftArm.add(shieldBoss);
  bodyPivot.add(leftArm);

  // Right arm & Runic Broadsword
  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.64, 1.48, 0.06);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.62, 0.25), steelMat);
  rArmMesh.position.y = -0.26;
  addOutline(rArmMesh, 0.035, 0x1c1410);
  swordArmPivot.add(rArmMesh);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.05, -0.5, 0.16);
  swordGroup.rotation.x = Math.PI / 2 - 0.18;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 6), createToonMaterial(THREE, { color: 0x5c341e }));
  addOutline(grip);
  swordGroup.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.16), goldMat);
  guard.position.y = 0.24;
  addOutline(guard, 0.025, 0x1c1410);
  swordGroup.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.72, 0.06), createToonMaterial(THREE, { color: 0xf4f9ff, emissive: 0xaadfff, emissiveIntensity: 0.2 }));
  blade.position.y = 1.15;
  blade.castShadow = true;
  addOutline(blade, 0.032, 0x1a1d24);
  swordGroup.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 4), createToonMaterial(THREE, { color: 0xffffff, emissive: 0x9be4ff, emissiveIntensity: 0.25 }));
  tip.position.y = 2.18;
  tip.rotation.y = Math.PI / 4;
  addOutline(tip, 0.028, 0x1a1d24);
  swordGroup.add(tip);
  const hiltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), runeMat);
  hiltGem.position.set(0, 0.24, 0.09);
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
