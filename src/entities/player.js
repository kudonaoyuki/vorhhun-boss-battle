// Player controller: multi-class factory, safe disposal, animation & movement
import { buildPlayerModel } from './player_mesh.js';

export function createPlayer(ctx, classConfig) {
  const { THREE, scene } = ctx;
  const maxHp = classConfig?.maxHp ?? 100;
  const maxMp = classConfig?.maxMp ?? 100;
  const moveSpeed = classConfig?.moveSpeed ?? 8.6;
  const model = buildPlayerModel(ctx, classConfig?.id || 'knight');

  model.root.position.set(0, 0, 7.5);
  model.root.rotation.y = Math.PI; // face Vorhhun at start
  scene.add(model.root);

  return {
    ...model,
    hp: maxHp,
    mp: maxMp,
    invulnTimer: 0,
    hurtFlash: 0,
    walkCycle: 0,
    facing: Math.PI,
    comboStep: 0,
    comboResetTimer: 0,
    attackAnimTimer: 0,
    attackAnimDur: 0.24,
    attackAnimDir: 1,
    actionState: 'idle', // idle | dash | spin | cast | dodge
    actionTimer: 0,
    actionDuration: 0,
    dashDir: new THREE.Vector3(),
    dashDist: 7.6,
    dashDmg: 360,
    dashBreakMult: 1.15,
    dashFinisherColor: 0xffffff,
    dashHitIds: new Set(),
    spinTicksDone: 0,
    spinTicksTotal: 3,
    spinTickDmg: 175,
    spinRadius: 4.85,
    spinBreakMult: 1.1,
    moveTarget: null,
    cooldowns: [0, 0, 0, 0],
    dodgeCd: 0,
    speed: moveSpeed,
  };
}

export function disposePlayer(scene, player) {
  if (!player || !player.root) return;
  scene.remove(player.root);
  const geos = new Set();
  const mats = new Set();
  player.root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
      else mats.add(obj.material);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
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

  // Hurt blink preserving each class's base armor emissive
  if (player.hurtFlash > 0) {
    player.hurtFlash -= dt;
    player.steelMat.emissive.setHex(0xff3030);
    player.steelMat.emissiveIntensity = 0.85;
  } else {
    player.steelMat.emissive.setHex(player.baseEmissiveHex);
    player.steelMat.emissiveIntensity = player.baseEmissiveInt;
  }

  let moveSpeedFactor = 0;
  if (ctx.gameState === 'playing') {
    if (player.actionState === 'dash') {
      player.actionTimer -= dt;
      const spd = player.dashDist / player.actionDuration;
      player.root.position.addScaledVector(player.dashDir, spd * dt);
      input.clampToArena(player.root.position);
      moveSpeedFactor = 2.0;

      const targets = combat.getBossHitTargets();
      for (const t of targets) {
        const key = t.type === 'hand' ? t.hand.key : 'core';
        if (!player.dashHitIds.has(key)) {
          const d = Math.hypot(t.x - player.root.position.x, t.z - player.root.position.z);
          if (d <= t.radius + 2.4) {
            player.dashHitIds.add(key);
            combat.applyDamageToBossTarget(t, player.dashDmg, { isSkill: true, partBreakMult: player.dashBreakMult });
          }
        }
      }
      if (Math.random() < 0.72) {
        vfx.spawnParticles(player.root.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 1, player.dashFinisherColor, { speed: 2, upSpeed: 1, life: 0.25, scale: 0.75, emissive: true });
      }
      if (player.actionTimer <= 0) {
        player.actionState = 'idle';
        vfx.spawnSlashArc(player.root.position, player.facing, 4.4, Math.PI, player.dashFinisherColor, 0.08, 0.24, 1);
        if (classConfig.id === 'ninja' && vfx.spawnShadowSmoke) {
          vfx.spawnShadowSmoke(player.root.position);
        }
      }
    } else if (player.actionState === 'dodge') {
      player.actionTimer -= dt;
      const spd = 4.6 / player.actionDuration;
      player.root.position.addScaledVector(player.dashDir, spd * dt);
      input.clampToArena(player.root.position);
      moveSpeedFactor = 1.9;
      if (player.actionTimer <= 0) player.actionState = 'idle';
    } else if (player.actionState === 'spin') {
      player.actionTimer -= dt;
      player.bodyPivot.rotation.y += dt * Math.PI * 12;
      const iv = input.getMoveInputVector();
      if (iv.lengthSq() > 0.01) {
        player.root.position.x += iv.x * player.speed * 0.52 * dt;
        player.root.position.z += iv.y * player.speed * 0.52 * dt;
        input.clampToArena(player.root.position);
        moveSpeedFactor = 0.8;
      }
      const total = player.spinTicksTotal;
      const done = Math.floor(((player.actionDuration - player.actionTimer) / player.actionDuration) * total);
      while (player.spinTicksDone < Math.min(total, done + 1)) {
        player.spinTicksDone++;
        const targets = combat.getBossHitTargets();
        for (const t of targets) {
          const d = Math.hypot(t.x - player.root.position.x, t.z - player.root.position.z);
          if (d <= player.spinRadius + t.radius) {
            combat.applyDamageToBossTarget(t, player.spinTickDmg, { isSkill: true, partBreakMult: player.spinBreakMult });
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

  if (moveSpeedFactor > 0.05 && player.actionState === 'idle') {
    player.walkCycle += dt * 13 * moveSpeedFactor;
    player.leftLegPivot.rotation.x = Math.sin(player.walkCycle) * 0.65;
    player.rightLegPivot.rotation.x = -Math.sin(player.walkCycle) * 0.65;
    player.bodyPivot.position.y = Math.abs(Math.sin(player.walkCycle)) * 0.1;
    if (!(player.dualWield && player.attackAnimTimer > 0)) {
      player.leftArm.rotation.x = -Math.sin(player.walkCycle) * 0.35;
      player.leftArm.rotation.y *= 0.84;
    }
  } else {
    player.leftLegPivot.rotation.x *= 0.8;
    player.rightLegPivot.rotation.x *= 0.8;
    player.bodyPivot.position.y *= 0.8;
    if (!(player.dualWield && player.attackAnimTimer > 0)) {
      player.leftArm.rotation.x *= 0.8;
      player.leftArm.rotation.y *= 0.84;
    }
  }

  if (player.attackAnimTimer > 0) {
    player.attackAnimTimer -= dt;
    const p = 1 - Math.max(0, player.attackAnimTimer / (player.attackAnimDur || 0.24));
    player.swordArmPivot.rotation.y = (p - 0.5) * 2.8 * player.attackAnimDir;
    player.swordArmPivot.rotation.x = -0.35 - Math.sin(p * Math.PI) * 0.55;
    if (player.dualWield) {
      player.leftArm.rotation.x = -0.35 - Math.cos(p * Math.PI) * 0.55;
      player.leftArm.rotation.y = -(p - 0.5) * 2.2 * player.attackAnimDir;
    }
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

  const billow = 0.22 + moveSpeedFactor * 0.45 + (player.actionState === 'spin' ? 0.55 : 0);
  player.capePivots.forEach((pivot, i) => {
    pivot.rotation.x = billow * (0.65 - i * 0.14) + Math.sin(ctx.elapsed * (6 + moveSpeedFactor * 5) - i * 1.1) * (0.09 + moveSpeedFactor * 0.08);
  });

  if (player.hurtFlash > 0) {
    player.footRing.material.color.setHex(0xff5555);
  } else if (player.invulnTimer > 0) {
    player.footRing.material.color.setHex(0xffffff);
  } else {
    player.footRing.material.color.setHex(player.baseFootRingHex);
  }
}
