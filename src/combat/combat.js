// Combat resolution: hit detection, damage, part breaks, skills, dodge & lifecycle (M0 parity)

export function createCombatSystem(ctx) {
  const { THREE } = ctx;
  const partMaxHp = ctx.bossConfig.parts[0].maxHp;

  function getBossHitTargets() {
    if (ctx.boss.hp <= 0) return [];
    const list = [];
    for (const hand of [ctx.boss.hands.right, ctx.boss.hands.left]) {
      if (hand.pos.y <= 3.1) {
        list.push({
          type: 'hand',
          hand,
          x: hand.pos.x,
          z: hand.pos.z,
          y: 1.5,
          radius: 2.75,
        });
      }
    }
    const staggered = ctx.boss.state === 'stagger';
    list.push({
      type: 'core',
      x: 0,
      z: staggered ? -10.5 : -12.6,
      y: staggered ? 3.2 : 4.2,
      radius: staggered ? 4.6 : 3.9,
    });
    return list;
  }

  function applyDamageToBossTarget(target, baseDmg, options = {}) {
    if (ctx.boss.hp <= 0) return false;
    const isSkill = options.isSkill ?? false;
    const partBreakMult = options.partBreakMult ?? 1.0;
    const isStaggered = ctx.boss.state === 'stagger';

    let mult = 0.92 + Math.random() * 0.16;
    let isCrit = Math.random() < (isSkill ? 0.28 : 0.15);
    let tag = '';

    if (target.type === 'core' && isStaggered) {
      mult *= 1.5;
      isCrit = true;
      tag = 'WEAK CRIT!';
    } else if (target.type === 'hand' && target.hand.broken) {
      mult *= 1.2;
      tag = 'BROKEN';
    } else if (target.type === 'hand') {
      tag = target.hand.label;
    }

    if (isCrit) mult *= 1.38;
    const dmg = Math.round(baseDmg * mult);

    ctx.boss.hp = Math.max(0, ctx.boss.hp - dmg);
    ctx.totalDamageDealt += dmg;

    const hitPos = new THREE.Vector3(target.x, target.y + 0.9, target.z);
    const kind = isCrit ? 'crit' : (isSkill ? 'skill' : 'normal');
    ctx.hud.spawnDamageNumber(hitPos, dmg.toLocaleString(), kind, tag);
    ctx.vfx.spawnParticles(hitPos, isCrit ? 14 : 8, isCrit ? 0xffd24d : 0xffffff, { speed: 7, upSpeed: 5, life: 0.42, shard: true, scale: 0.85, emissive: isCrit || isSkill });
    ctx.sfx.hit(isCrit);

    if (target.type === 'hand') {
      const hand = target.hand;
      hand.flashTimer = 0.11;
      if (!hand.broken) {
        hand.hp = Math.max(0, hand.hp - Math.round(dmg * partBreakMult));
        if (hand.hp <= 0) {
          triggerPartBreak(hand);
        }
      }
    } else {
      ctx.boss.torsoFlash = 0.11;
    }

    if (options.mpGain) {
      ctx.player.mp = Math.min(ctx.classConfig.maxMp, ctx.player.mp + options.mpGain);
    }

    // Check Phase 2 transition (< 50% HP)
    if (ctx.boss.hp > 0 && ctx.boss.phase === 1 && ctx.boss.hp <= ctx.boss.maxHp * 0.5) {
      triggerPhaseTwo();
    }

    // Check Victory
    if (ctx.boss.hp <= 0) {
      triggerVictory();
    }
    return true;
  }

  function triggerPartBreak(hand) {
    hand.broken = true;
    hand.hp = 0;
    hand.crystalsGroup.visible = false;
    ctx.boss.partsBroken += 1;

    // Bonus damage on part break
    ctx.boss.hp = Math.max(0, ctx.boss.hp - ctx.bossConfig.partBreakBonusDmg);
    ctx.totalDamageDealt += ctx.bossConfig.partBreakBonusDmg;

    const p = hand.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    ctx.vfx.spawnParticles(p, 26, 0x6bf0ff, { speed: 11, upSpeed: 9, life: 1.0, shard: true, scale: 1.35, emissive: true });
    ctx.vfx.spawnParticles(p, 16, 0xb8a384, { speed: 9, upSpeed: 7, life: 0.9, scale: 1.4 });
    ctx.vfx.spawnShockwave(hand.pos.x, hand.pos.z, 0.8, 6.5, 0x6bf0ff, 0.55);
    ctx.vfx.spawnVictoryBurst(hand.pos.x, 1.8, hand.pos.z, false);
    ctx.hud.spawnDamageNumber(p.clone().add(new THREE.Vector3(0, 1.5, 0)), ctx.bossConfig.partBreakBonusDmg.toLocaleString(), 'crit', `${hand.label} BREAK!`);

    ctx.hud.showBanner(`部位破壊！ ${hand.label} BREAK!`, false, 2.8);
    ctx.env.triggerBarrierPulse();
    ctx.sfx.partBreak();
    ctx.shakeMag = Math.max(ctx.shakeMag, 1.15);
    ctx.hitstopTimer = 0.06;

    // Cancel any current ctx.boss attack & stagger Vorhhun for a big punish window
    ctx.vfx.clearBossTelegraphs();
    if (ctx.boss.hp > 0) {
      ctx.boss.state = 'stagger';
      ctx.boss.stateTimer = 4.6;
      ctx.boss.slamFollowup = false;
      ctx.hud.showBanner(`${hand.label} BREAK! STAGGER — 弱点露出！`, false, 3.0);
    }
  }

  function triggerPhaseTwo() {
    ctx.boss.phase = 2;
    ctx.boss.crystalMat.color.setHex(0xff8e42);
    ctx.boss.crystalMat.emissive.setHex(0xff3e14);
    ctx.boss.coreMat.color.setHex(0xffaa38);
    ctx.boss.coreLight.color.setHex(0xff5a20);
    ctx.boss.eyeMat.color.setHex(0xff9c38);
    for (const h of [ctx.boss.hands.right, ctx.boss.hands.left]) {
      h.handCrystalMat.color.setHex(0xff8e42);
      h.handCrystalMat.emissive.setHex(0xff3e14);
    }
    ctx.boss.state = 'phase_roar';
    ctx.boss.stateTimer = 1.85;
    ctx.vfx.clearBossTelegraphs();
    ctx.sfx.roar();
    ctx.shakeMag = Math.max(ctx.shakeMag, 1.25);
    ctx.env.setBarrierState('phase2');
    ctx.hud.showBanner('VORHHUN 覚醒！ PHASE 2', true, 3.0);
  }



  function triggerSkill(idx) {
    if (ctx.gameState !== 'playing' || ctx.boss.hp <= 0) return;
    const spec = ctx.classConfig.skills[idx];
    if (ctx.player.cooldowns[idx] > 0.01) return;
    if (ctx.player.mp < spec.mp) {
      ctx.hud.showBanner('MP不足！', true, 0.9);
      return;
    }
    if (ctx.player.actionState === 'dash' || ctx.player.actionState === 'dodge') return;

    ctx.player.mp -= spec.mp;
    ctx.player.cooldowns[idx] = spec.cd;
    ctx.hud.flashBtn(ctx.hud.ui.skillBtns[idx]);

    if (idx === 0) {
      // Normal Slash (3-hit combo, bright white crescent arc)
      ctx.player.comboStep = (ctx.player.comboStep % 3) + 1;
      ctx.player.comboResetTimer = 1.2;
      const dmgs = [120, 138, 185];
      const dmg = dmgs[ctx.player.comboStep - 1];
      const dir = ctx.player.comboStep === 2 ? -1 : 1;

      ctx.player.attackAnimTimer = 0.24;
      ctx.player.attackAnimDir = dir;
      if (ctx.input.joy.active || ctx.input.keys.size > 0) {
        // keep manual facing if moving
      } else {
        ctx.player.facing = ctx.input.getAimDirection();
      }
      ctx.player.root.rotation.y = ctx.player.facing;

      ctx.vfx.spawnSlashArc(ctx.player.root.position, ctx.player.facing, ctx.player.comboStep === 3 ? 4.4 : 3.85, Math.PI * 0.9, 0xffffff, 0.14, 0.24, dir);
      ctx.sfx.swing(ctx.player.comboStep === 3 ? 0.85 : 1.05 + ctx.player.comboStep * 0.08);

      // Hit check cone
      const range = 4.65;
      const targets = getBossHitTargets();
      let hitAny = false;
      for (const t of targets) {
        const dx = t.x - ctx.player.root.position.x;
        const dz = t.z - ctx.player.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= range + t.radius) {
          const ang = Math.atan2(dx, dz);
          let diff = ang - ctx.player.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= 1.28 || dist < t.radius + 1.2) {
            applyDamageToBossTarget(t, dmg, { mpGain: hitAny ? 0 : ctx.classConfig.normalHitMpGain });
            hitAny = true;
          }
        }
      }
      if (hitAny && ctx.player.comboStep === 3) ctx.shakeMag = Math.max(ctx.shakeMag, 0.28);
    } else if (idx === 1) {
      // Skill 1: Dash Slash
      const aim = ctx.input.getAimDirection();
      ctx.player.facing = aim;
      ctx.player.root.rotation.y = aim;
      ctx.player.actionState = 'dash';
      ctx.player.actionTimer = 0.24;
      ctx.player.actionDuration = 0.24;
      ctx.player.invulnTimer = Math.max(ctx.player.invulnTimer, 0.34);
      ctx.player.dashDir.set(Math.sin(aim), 0, Math.cos(aim));
      ctx.player.dashHitIds.clear();
      ctx.player.moveTarget = null;
      ctx.sfx.dash();
      ctx.vfx.spawnShockwave(ctx.player.root.position.x, ctx.player.root.position.z, 0.3, 2.1, 0x8beeff, 0.26);
      ctx.vfx.spawnSlashArc(ctx.player.root.position, aim, 4.3, Math.PI * 0.72, 0xb8f6ff, 0.22, 0.28, 1);
    } else if (idx === 2) {
      // Skill 2: Whirlwind Spin Slash (3 hits around ctx.player)
      ctx.player.actionState = 'spin';
      ctx.player.actionTimer = 0.52;
      ctx.player.actionDuration = 0.52;
      ctx.player.spinTicksDone = 0;
      ctx.sfx.whirlwind();
      ctx.vfx.spawnWhirlwindVFX();
    } else if (idx === 3) {
      // Skill 3: Thunder Strike (targeted AoE from the sky!)
      const targets = getBossHitTargets();
      let tx = ctx.player.root.position.x + Math.sin(ctx.player.facing) * 6.5;
      let tz = ctx.player.root.position.z + Math.cos(ctx.player.facing) * 6.5;
      let bestD = Infinity;
      for (const t of targets) {
        const d = Math.hypot(t.x - ctx.player.root.position.x, t.z - ctx.player.root.position.z);
        if (d < bestD) {
          bestD = d;
          tx = t.x;
          tz = t.z;
        }
      }
      // prefer active hand if within generous distance
      if (bestD > 13.5) {
        tx = Math.max(-9, Math.min(9, ctx.input.worldCursor.x));
        tz = Math.max(-13, Math.min(6, ctx.input.worldCursor.z));
      }

      ctx.player.facing = Math.atan2(tx - ctx.player.root.position.x, tz - ctx.player.root.position.z);
      ctx.player.root.rotation.y = ctx.player.facing;
      ctx.player.actionState = 'cast';
      ctx.player.actionTimer = 0.32;
      ctx.player.actionDuration = 0.32;

      ctx.vfx.spawnLightningStrike(tx, tz);
      ctx.vfx.spawnShockwave(tx, tz, 0.8, 5.8, 0x7ef3ff, 0.44);
      ctx.vfx.spawnParticles(new THREE.Vector3(tx, 1.0, tz), 22, 0xfff17a, { speed: 10, upSpeed: 9, life: 0.55, shard: true, scale: 1.05 });
      ctx.sfx.thunder();
      ctx.shakeMag = Math.max(ctx.shakeMag, 0.72);
      ctx.hitstopTimer = 0.04;

      const aoeR = 5.4;
      for (const t of targets) {
        const d = Math.hypot(t.x - tx, t.z - tz);
        if (d <= aoeR + t.radius) {
          applyDamageToBossTarget(t, 640, { isSkill: true, partBreakMult: 1.3 });
        }
      }
    }
  }

  function triggerDodge() {
    if (ctx.gameState !== 'playing' || ctx.player.dodgeCd > 0.01) return;
    if (ctx.player.actionState === 'dash' || ctx.player.actionState === 'dodge') return;
    ctx.player.dodgeCd = ctx.classConfig.dodgeCd;
    ctx.hud.flashBtn(ctx.hud.ui.dodgeBtn);

    // dodge along input direction or current facing
    const inputVec = ctx.input.getMoveInputVector();
    let ang = ctx.player.facing;
    if (inputVec.lengthSq() > 0.04) {
      ang = Math.atan2(inputVec.x, inputVec.y);
    }
    ctx.player.facing = ang;
    ctx.player.root.rotation.y = ang;
    ctx.player.actionState = 'dodge';
    ctx.player.actionTimer = 0.24;
    ctx.player.actionDuration = 0.24;
    ctx.player.invulnTimer = Math.max(ctx.player.invulnTimer, 0.34);
    ctx.player.dashDir.set(Math.sin(ang), 0, Math.cos(ang));
    ctx.player.moveTarget = null;
    ctx.sfx.dash();
    ctx.vfx.spawnParticles(ctx.player.root.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 10, 0xf2f8ff, { speed: 5, upSpeed: 2.2, life: 0.34, scale: 0.9 });
  }

  function damagePlayer(amount) {
    if (ctx.gameState !== 'playing' || ctx.player.invulnTimer > 0 || ctx.boss.hp <= 0) return;
    ctx.player.hp = Math.max(0, ctx.player.hp - amount);
    ctx.player.invulnTimer = 0.72;
    ctx.player.hurtFlash = 0.35;
    ctx.hud.ui.vignette.style.opacity = '0.9';
    setTimeout(() => (ctx.hud.ui.vignette.style.opacity = '0'), 220);
    ctx.hud.spawnDamageNumber(ctx.player.root.position.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${amount}`, 'player-hit');
    ctx.sfx.playerHurt();
    ctx.shakeMag = Math.max(ctx.shakeMag, 0.65);

    if (ctx.player.hp <= 0) {
      triggerDefeat();
    }
  }

  // =========================================================================
  // START, VICTORY & DEFEAT
  // =========================================================================
  function resetEntities() {
    ctx.player.root.position.set(0, 0, 7.5);
    ctx.player.facing = Math.PI;
    ctx.player.root.rotation.y = Math.PI;
    ctx.player.hp = ctx.classConfig.maxHp;
    ctx.player.mp = ctx.classConfig.maxMp;
    ctx.player.invulnTimer = 0;
    ctx.player.hurtFlash = 0;
    ctx.player.actionState = 'idle';
    ctx.player.actionTimer = 0;
    ctx.player.attackAnimTimer = 0;
    ctx.player.comboStep = 0;
    ctx.player.moveTarget = null;
    ctx.player.cooldowns = [0, 0, 0, 0];
    ctx.player.dodgeCd = 0;

    ctx.boss.hp = ctx.bossConfig.maxHp;
    ctx.boss.phase = 1;
    ctx.boss.partsBroken = 0;
    ctx.boss.state = 'idle';
    ctx.boss.stateTimer = 0;
    ctx.boss.nextAttackDelay = 1.4;
    ctx.boss.slamFollowup = false;
    ctx.boss.lastPattern = '';
    ctx.boss.torsoPivot.position.set(0, 0, 2.2);
    ctx.boss.torsoPivot.rotation.set(0, 0, 0);
    ctx.boss.crystalMat.color.setHex(0x62f2ff);
    ctx.boss.crystalMat.emissive.setHex(0x18c0e8);
    ctx.boss.coreMat.color.setHex(0x5bf2ff);
    ctx.boss.coreLight.color.setHex(0x3ce0ff);
    ctx.boss.eyeMat.color.setHex(0x7cf8ff);

    for (const h of [ctx.boss.hands.right, ctx.boss.hands.left]) {
      h.hp = partMaxHp;
      h.broken = false;
      h.flashTimer = 0;
      h.crystalsGroup.visible = true;
      h.pos.copy(h.restPos);
      h.group.position.copy(h.restPos);
      h.handCrystalMat.color.setHex(0x66f3ff);
      h.handCrystalMat.emissive.setHex(0x16c4eb);
      h.group.rotation.set(0, 0, 0);
    }

    ctx.vfx.clearBossTelegraphs();
    ctx.vfx.clearCrackDecals();

    ctx.hud.clearFloatingNums();


    ctx.battleTime = 0;
    ctx.totalDamageDealt = 0;
    ctx.shakeMag = 0;
    ctx.hitstopTimer = 0;
    ctx.hud.updateHUD();
  }

  function startBattle() {
    resetEntities();
    ctx.gameState = 'playing';
    ctx.hud.ui.startOverlay.classList.add('hidden');
    ctx.hud.ui.resultOverlay.classList.add('hidden');
    ctx.hud.ui.hud.classList.remove('hidden');
    ctx.hud.showBanner('VORHHUN 討伐開始！', false, 1.8);
    ctx.env.setBarrierState('phase1');
    ctx.sfx.roar();
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function triggerVictory() {
    ctx.gameState = 'victory';
    ctx.boss.state = 'dead';
    ctx.boss.deadDrop = 0;
    ctx.vfx.clearBossTelegraphs();
    ctx.vfx.spawnVictoryBurst(0, 5.5, -12.0, true);
    ctx.env.setBarrierState('victory');
    ctx.sfx.victory();
    ctx.hud.showBanner('VORHHUN 討伐完了！', false, 3.0);
    setTimeout(() => {
      ctx.hud.ui.resultCard.className = 'title-card victory';
      ctx.hud.ui.resultKicker.textContent = 'BOSS DEFEATED';
      ctx.hud.ui.resultTitle.textContent = 'VICTORY';
      ctx.hud.ui.resultSub.textContent = '古代岩の巨人 VORHHUN を討伐した！';
      ctx.hud.ui.statTime.textContent = formatTime(ctx.battleTime);
      ctx.hud.ui.statParts.textContent = `${ctx.boss.partsBroken} / 2`;
      ctx.hud.ui.statDmg.textContent = ctx.totalDamageDealt.toLocaleString();
      ctx.hud.ui.resultOverlay.classList.remove('hidden');
    }, 1500);
  }

  function triggerDefeat() {
    ctx.gameState = 'defeat';
    ctx.vfx.clearBossTelegraphs();
    setTimeout(() => {
      ctx.hud.ui.resultCard.className = 'title-card defeat';
      ctx.hud.ui.resultKicker.textContent = 'FALLEN IN BATTLE';
      ctx.hud.ui.resultTitle.textContent = 'DEFEAT';
      ctx.hud.ui.resultSub.textContent = '力尽きた… もう一度挑戦しよう！';
      ctx.hud.ui.statTime.textContent = formatTime(ctx.battleTime);
      ctx.hud.ui.statParts.textContent = `${ctx.boss.partsBroken} / 2`;
      ctx.hud.ui.statDmg.textContent = ctx.totalDamageDealt.toLocaleString();
      ctx.hud.ui.resultOverlay.classList.remove('hidden');
    }, 900);
  }

  return {
    getBossHitTargets,
    applyDamageToBossTarget,
    triggerPartBreak,
    triggerPhaseTwo,
    triggerSkill,
    triggerDodge,
    damagePlayer,
    resetEntities,
    startBattle,
    formatTime,
    triggerVictory,
    triggerDefeat,
  };
}
