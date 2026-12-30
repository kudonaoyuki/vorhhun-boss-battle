// VFX, telegraphs, meteors, cooling lava cracks, dust puffs, bursts & particles
import { EMISSIVE_LAYER, addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';
import { createClassSkillVfx } from './vfx_skills.js';

export function createVfxManager(ctx) {
  const { THREE, scene } = ctx;

  const vfxs = [];
  const telegraphs = [];
  const meteors = [];
  const particles = [];
  const crackDecals = [];
  const dustGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const confettiGeo = new THREE.PlaneGeometry(0.32, 0.24);
  const coolStartCol = new THREE.Color(0xff9944);
  const coolEndCol = new THREE.Color(0x321d14);
  let classVfx = null;

  function createTelegraphRing(x, z, radius, duration, color = 0xff2828) {
    const group = new THREE.Group();
    group.position.set(x, 0.07, z);

    const outerMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.24, radius, 40), outerMat);
    outer.rotation.x = -Math.PI / 2;
    group.add(outer);

    const bgMat = new THREE.MeshBasicMaterial({
      color: 0xcc1818,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bg = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.16, 40), bgMat);
    bg.rotation.x = -Math.PI / 2;
    group.add(bg);

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.12, 40), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.01;
    fill.scale.set(0.01, 0.01, 1);
    group.add(fill);

    scene.add(group);
    const t = { group, fill, outerMat, fillMat, x, z, radius, elapsed: 0, duration, done: false };
    telegraphs.push(t);
    return t;
  }

  function spawnCrackDecal(x, z, radius) {
    const mat = new THREE.MeshBasicMaterial({
      map: ctx.textures.lavaCrackTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.35, radius * 2.35), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.045, z);
    addEmissive(mesh);
    scene.add(mesh);
    crackDecals.push({ mesh, mat, life: 6.0, maxLife: 6.0, emissiveActive: true });
  }

  const boxPartGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const shardGeo = new THREE.OctahedronGeometry(0.22, 0);

  function spawnParticles(pos, count, color, opts = {}) {
    const speed = opts.speed ?? 6;
    const upSpeed = opts.upSpeed ?? 4.5;
    const life = opts.life ?? 0.65;
    const scale = opts.scale ?? 1.0;
    const gravity = opts.gravity ?? 14;
    const useShard = opts.shard ?? false;
    const useEmissive = opts.emissive ?? false;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(useShard ? shardGeo : boxPartGeo, mat.clone());
      m.position.copy(pos);
      m.scale.setScalar(scale * (0.55 + Math.random() * 0.75));
      if (useEmissive) addEmissive(m);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      const vel = new THREE.Vector3(Math.cos(a) * spd, (0.45 + Math.random() * 0.85) * upSpeed, Math.sin(a) * spd);
      scene.add(m);
      particles.push({ mesh: m, vel, life, maxLife: life, gravity, rotSpd: 4 + Math.random() * 6 });
    }
  }

  function spawnShockwave(x, z, startR, endR, color, duration = 0.42) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.14, z);
    mesh.scale.set(startR, startR, 1);
    scene.add(mesh);
    vfxs.push({
      life: duration,
      maxLife: duration,
      update(t) {
        const k = 1 - Math.pow(1 - t, 3);
        const s = startR + (endR - startR) * k;
        mesh.scale.set(s, s, 1);
        mat.opacity = 0.92 * (1 - t);
      },
      dispose() {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mat.dispose();
      },
    });
  }

  // Crisp bright white crescent slash arc!
  function spawnSlashArc(origin, yaw, radius = 3.9, arcSpan = Math.PI * 0.92, color = 0xffffff, tilt = 0.12, duration = 0.24, dir = 1) {
    const geo = new THREE.RingGeometry(radius * 0.48, radius, 22, 1, -arcSpan / 2, arcSpan);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(origin.x, 1.25, origin.z);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw - Math.PI / 2;
    mesh.rotation.x = -Math.PI / 2 + tilt * dir;
    scene.add(mesh);

    // outer crisp luminous trail
    const innerGeo = new THREE.RingGeometry(radius * 0.72, radius * 1.04, 22, 1, -arcSpan / 2, arcSpan);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    mesh.add(inner);

    vfxs.push({
      life: duration,
      maxLife: duration,
      update(t) {
        const sweep = (t - 0.5) * 1.35 * dir;
        mesh.rotation.y = yaw - Math.PI / 2 + sweep;
        const sc = 0.85 + t * 0.28;
        mesh.scale.set(sc, sc, 1);
        mat.opacity = 0.96 * (1 - t * t);
        innerMat.opacity = 0.65 * (1 - t);
      },
      dispose() {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
        innerGeo.dispose();
        innerMat.dispose();
      },
    });
  }

  // Skill 2 Whirlwind dual rings
  function spawnWhirlwindVFX() {
    const group = new THREE.Group();
    const mat1 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const mat2 = new THREE.MeshBasicMaterial({ color: 0xffe26b, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.0, 4.6, 28, 1, 0, Math.PI * 1.35), mat1);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 1.1;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.4, 4.85, 28, 1, Math.PI, Math.PI * 1.25), mat2);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 1.5;
    group.add(ring1, ring2);
    scene.add(group);
    vfxs.push({
      life: 0.52,
      maxLife: 0.52,
      update(t) {
        group.position.set(ctx.player.root.position.x, 0, ctx.player.root.position.z);
        ring1.rotation.z = t * Math.PI * 8;
        ring2.rotation.z = t * Math.PI * 8;
        mat1.opacity = 0.9 * (1 - t * 0.85);
        mat2.opacity = 0.85 * (1 - t * 0.85);
      },
      dispose() {
        scene.remove(group);
        ring1.geometry.dispose();
        ring2.geometry.dispose();
        mat1.dispose();
        mat2.dispose();
      },
    });
  }

  // Skill 3 Lightning Strike jagged 3D bolts from sky
  function spawnLightningStrike(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const disposables = [];

    // ground rune seal
    const sealMat = new THREE.MeshBasicMaterial({ color: 0x6ef0ff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const seal = new THREE.Mesh(new THREE.RingGeometry(3.8, 5.1, 32), sealMat);
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = 0.14;
    addEmissive(seal);
    group.add(seal);
    disposables.push(seal.geometry, sealMat);

    const coreSealMat = new THREE.MeshBasicMaterial({ color: 0xfff3a1, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    const coreSeal = new THREE.Mesh(new THREE.CircleGeometry(3.8, 32), coreSealMat);
    coreSeal.rotation.x = -Math.PI / 2;
    coreSeal.position.y = 0.12;
    group.add(coreSeal);
    disposables.push(coreSeal.geometry, coreSealMat);

    const boltMats = [];
    for (let b = 0; b < 3; b++) {
      const bx = b === 0 ? 0 : (Math.random() - 0.5) * 3.8;
      const bz = b === 0 ? 0 : (Math.random() - 0.5) * 3.8;
      const pts = [];
      const segs = 10;
      for (let s = 0; s <= segs; s++) {
        const frac = s / segs;
        const jitter = s === 0 || s === segs ? 0 : (b === 0 ? 1.15 : 0.75);
        pts.push(new THREE.Vector3(bx + (Math.random() - 0.5) * jitter, 24 * (1 - frac), bz + (Math.random() - 0.5) * jitter));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = b === 0 ? 0.34 : 0.16;
      const tubeGeo = new THREE.TubeGeometry(curve, 18, radius, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: b === 0 ? 0xffffff : 0xfff07a, transparent: true, opacity: 1, depthWrite: false });
      const bolt = new THREE.Mesh(tubeGeo, tubeMat);
      addEmissive(bolt);
      group.add(bolt);
      boltMats.push(tubeMat);
      disposables.push(tubeGeo, tubeMat);
    }

    const flashLight = new THREE.PointLight(0x88f0ff, 9, 26);
    flashLight.position.set(0, 3.5, 0);
    group.add(flashLight);
    scene.add(group);

    vfxs.push({
      life: 0.48,
      maxLife: 0.48,
      update(t) {
        const flicker = t < 0.35 ? (Math.sin(t * 70) > 0 ? 1 : 0.55) : 1;
        boltMats.forEach((m) => (m.opacity = (1 - t) * flicker));
        sealMat.opacity = 0.95 * (1 - t);
        coreSealMat.opacity = 0.6 * (1 - t * 1.2);
        flashLight.intensity = 9 * (1 - t);
      },
      dispose() {
        scene.remove(group);
        disposables.forEach((d) => d.dispose());
      },
    });
  }

  function spawnMeteor(targetX, targetZ, telegraphDuration) {
    const telegraph = createTelegraphRing(targetX, targetZ, 2.6, telegraphDuration, 0xff4526);
    const rockMat = createToonMaterial(THREE, { color: 0x6b4531, emissive: 0xd94814, emissiveIntensity: 0.55 });
    const group = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), rockMat);
    rock.castShadow = true;
    addOutline(rock, 0.08, 0x260c06);
    group.add(rock);

    const trailMat = new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.78, depthWrite: false });
    const trail = new THREE.Mesh(new THREE.ConeGeometry(1.12, 4.4, 7), trailMat);
    trail.position.y = 2.6;
    group.add(trail);

    group.visible = false;
    scene.add(group);
    meteors.push({
      x: targetX,
      z: targetZ,
      group,
      rock,
      rockMat,
      trailMat,
      telegraph,
      elapsed: 0,
      duration: telegraphDuration,
    });
  }

  classVfx = createClassSkillVfx(ctx, { vfxs, particles, spawnShockwave, spawnParticles });

  function clearBossTelegraphs() {
    if (ctx.boss.activeTelegraph) {
      scene.remove(ctx.boss.activeTelegraph.group);
      ctx.boss.activeTelegraph = null;
    }
    for (const t of telegraphs) scene.remove(t.group);
    telegraphs.length = 0;
    for (const m of meteors) scene.remove(m.group);
    meteors.length = 0;
    ctx.boss.meteorSpawnQueue.length = 0;
    if (classVfx) classVfx.clearProjectiles();
  }

  function spawnDustPuffs(x, z, count = 10, spread = 3.6) {
    const palette = [0xe8dac2, 0xd4c1a5];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(dustGeo, mat);
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const dist = 0.4 + Math.random() * 0.7;
      mesh.position.set(x + Math.cos(a) * dist, 0.36 + Math.random() * 0.22, z + Math.sin(a) * dist);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      scene.add(mesh);

      const dur = 0.6 + Math.random() * 0.28;
      const targetR = spread * (0.65 + Math.random() * 0.45);
      const rise = 1.1 + Math.random() * 1.1;
      const startX = mesh.position.x;
      const startZ = mesh.position.z;
      const startY = mesh.position.y;
      vfxs.push({
        life: dur,
        maxLife: dur,
        update(t) {
          const ease = 1 - Math.pow(1 - t, 2);
          mesh.position.set(startX + Math.cos(a) * targetR * ease, startY + rise * ease, startZ + Math.sin(a) * targetR * ease);
          const s = 0.52 + t * 1.15;
          mesh.scale.setScalar(s);
          mat.opacity = 0.38 * Math.pow(1 - t, 1.8);
        },
        dispose() {
          scene.remove(mesh);
          mat.dispose();
        },
      });
    }
  }

  function spawnVictoryBurst(x, y, z, big = false) {
    const pillarCount = big ? 8 : 5;
    const pillarColor = big ? 0xffe484 : 0x7ef3ff;
    const pillarLen = big ? 15 : 9.5;
    const pillarRad = big ? 0.55 : 0.36;
    const pillarDur = big ? 1.8 : 1.05;
    for (let i = 0; i < pillarCount; i++) {
      const geo = new THREE.CylinderGeometry(0.08, pillarRad, pillarLen, 6, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: pillarColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(geo, mat);
      beam.position.set(x, y, z);
      const yaw = (i / pillarCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      beam.rotation.order = 'YXZ';
      beam.rotation.y = yaw;
      beam.rotation.z = 0.28 + Math.random() * 0.58;
      addEmissive(beam);
      scene.add(beam);
      vfxs.push({
        life: pillarDur,
        maxLife: pillarDur,
        update(t) {
          const s = 0.55 + t * 0.95;
          beam.scale.set(s, 0.7 + (1 - t * 0.3) * 0.55, s);
          mat.opacity = 0.85 * Math.pow(1 - t, 1.4);
        },
        dispose() {
          scene.remove(beam);
          geo.dispose();
          mat.dispose();
        },
      });
    }

    const confettiColors = [0xffe478, 0xffa8cc, 0x7cf4ff, 0xffffff];
    const confettiCount = big ? 48 : 22;
    for (let i = 0; i < confettiCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: confettiColors[i % confettiColors.length],
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = new THREE.Mesh(confettiGeo, mat);
      m.position.set(x, y, z);
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const a = Math.random() * Math.PI * 2;
      const spd = (big ? 5.5 : 4.2) + Math.random() * (big ? 7.5 : 5.0);
      const vel = new THREE.Vector3(Math.cos(a) * spd, (big ? 8.5 : 6.5) + Math.random() * 5.0, Math.sin(a) * spd);
      scene.add(m);
      const life = (big ? 2.4 : 1.4) * (0.8 + Math.random() * 0.35);
      particles.push({ mesh: m, vel, life, maxLife: life, gravity: 7.5, rotSpd: 6 + Math.random() * 7 });
    }
  }

  function clearCrackDecals() {
    for (const d of crackDecals) {
      scene.remove(d.mesh);
      d.mesh.geometry.dispose();
      d.mat.dispose();
    }
    crackDecals.length = 0;
  }

  function update(dt) {
      for (let i = telegraphs.length - 1; i >= 0; i--) {
        const t = telegraphs[i];
        t.elapsed += dt;
        const p = Math.min(1, t.elapsed / t.duration);
        t.fill.scale.set(Math.max(0.01, p), Math.max(0.01, p), 1);
        t.outerMat.opacity = 0.7 + Math.sin(ctx.elapsed * 22) * 0.25;
        t.fillMat.opacity = 0.26 + p * 0.36;
        if (p >= 1) {
          scene.remove(t.group);
          telegraphs.splice(i, 1);
        }
      }

      // Update falling boulder meteors
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.elapsed += dt;
        const frac = m.elapsed / m.duration;
        if (frac > 0.38) {
          m.group.visible = true;
          const fallT = Math.min(1, (frac - 0.38) / 0.62);
          const y = 30 * (1 - fallT * fallT);
          m.group.position.set(m.x, y, m.z);
          m.rock.rotation.x += dt * 7;
          m.rock.rotation.z += dt * 5;
        }
        if (frac >= 1) {
          scene.remove(m.group);
          m.rock.geometry.dispose();
          m.rockMat.dispose();
          m.trailMat.dispose();
          spawnShockwave(m.x, m.z, 0.4, 3.2, 0xff7b2c, 0.36);
          spawnDustPuffs(m.x, m.z, 5, 2.0);
          spawnParticles(new THREE.Vector3(m.x, 0.5, m.z), 14, 0xff9438, { speed: 7, upSpeed: 6, life: 0.5, scale: 1.0, emissive: true });
          spawnParticles(new THREE.Vector3(m.x, 0.4, m.z), 10, 0x80634c, { speed: 6, upSpeed: 5, life: 0.6, scale: 1.1 });
          spawnCrackDecal(m.x, m.z, 2.2);
          ctx.sfx.meteorImpact();
          ctx.shakeMag = Math.max(ctx.shakeMag, 0.42);
          if (Math.hypot(ctx.player.root.position.x - m.x, ctx.player.root.position.z - m.z) <= 2.6) {
            ctx.combat.damagePlayer(18);
          }
          meteors.splice(i, 1);
        }
      }

      // Update VFX meshes
      for (let i = vfxs.length - 1; i >= 0; i--) {
        const v = vfxs[i];
        v.life -= dt;
        const t = Math.min(1, 1 - v.life / v.maxLife);
        v.update(t);
        if (v.life <= 0) {
          v.dispose();
          vfxs.splice(i, 1);
        }
      }

      // Update 3D particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vel.y -= p.gravity * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.mesh.position.y < 0.15) {
          p.mesh.position.y = 0.15;
          p.vel.y *= -0.35;
          p.vel.x *= 0.72;
          p.vel.z *= 0.72;
        }
        p.mesh.rotation.x += p.rotSpd * dt;
        p.mesh.rotation.y += p.rotSpd * dt;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.material.dispose();
          particles.splice(i, 1);
        }
      }

      // Cool & fade molten lava cracks (EMISSIVE_LAYER for first 1.8s, then ember -> charred)
      for (let i = crackDecals.length - 1; i >= 0; i--) {
        const d = crackDecals[i];
        d.life -= dt;
        const age = d.maxLife - d.life;
        if (age < 1.8) {
          d.mat.color.setHex(0xffffff);
          d.mat.opacity = 0.9 + Math.sin(age * 10) * 0.05;
        } else {
          if (d.emissiveActive) {
            d.mesh.layers.disable(EMISSIVE_LAYER);
            d.emissiveActive = false;
          }
          const k = Math.min(1, (age - 1.8) / (d.maxLife - 1.8));
          d.mat.color.lerpColors(coolStartCol, coolEndCol, Math.min(1, k * 1.4));
          d.mat.opacity = Math.max(0, (1 - k) * 0.9);
        }
        if (d.life <= 0) {
          scene.remove(d.mesh);
          d.mesh.geometry.dispose();
          d.mat.dispose();
          crackDecals.splice(i, 1);
        }
      }
      if (classVfx) classVfx.updateProjectiles(dt);
  }

  return {
    telegraphs,
    meteors,
    vfxs,
    particles,
    crackDecals,
    createTelegraphRing,
    spawnCrackDecal,
    spawnParticles,
    spawnShockwave,
    spawnSlashArc,
    spawnWhirlwindVFX,
    spawnLightningStrike,
    spawnMeteor,
    spawnDustPuffs,
    spawnVictoryBurst,
    clearBossTelegraphs,
    clearCrackDecals,
    update,
    ...classVfx,
  };
}
