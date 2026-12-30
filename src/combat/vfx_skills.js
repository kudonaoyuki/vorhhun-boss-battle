// Class-specific skill VFX & 3D projectiles for Samurai (侍) and Ninja (忍者)
import { addEmissive } from '../graphics/materials.js';

export function createClassSkillVfx(ctx, helpers) {
  const { THREE, scene } = ctx;
  const { vfxs, particles, spawnShockwave, spawnParticles } = helpers;

  const projectiles = [];
  const petalGeo = new THREE.PlaneGeometry(0.28, 0.18);
  const smokeGeo = new THREE.IcosahedronGeometry(0.48, 1);

  // Samurai Skill 3: Sakura Flurry (dual crimson-pink rings + swirling sakura petals)
  function spawnSakuraFlurryVFX() {
    const group = new THREE.Group();
    const mat1 = new THREE.MeshBasicMaterial({ color: 0xff5566, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    const mat2 = new THREE.MeshBasicMaterial({ color: 0xffd6e6, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.0, 4.9, 28, 1, 0, Math.PI * 1.4), mat1);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 1.08;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.5, 5.15, 28, 1, Math.PI, Math.PI * 1.3), mat2);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 1.48;
    addEmissive(ring2);
    group.add(ring1, ring2);
    scene.add(group);

    const origin = ctx.player.root.position;
    for (let i = 0; i < 24; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffa8cc : 0xffe4ee, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      const p = new THREE.Mesh(petalGeo, pMat);
      const a = (i / 24) * Math.PI * 2;
      p.position.set(origin.x + Math.cos(a) * 1.4, 1.1 + Math.random() * 1.2, origin.z + Math.sin(a) * 1.4);
      const vel = new THREE.Vector3(Math.cos(a) * (4.5 + Math.random() * 3.5), 2.5 + Math.random() * 3.0, Math.sin(a) * (4.5 + Math.random() * 3.5));
      scene.add(p);
      particles.push({ mesh: p, vel, life: 0.85 + Math.random() * 0.4, maxLife: 1.25, gravity: 4.5, rotSpd: 7 + Math.random() * 6 });
    }

    vfxs.push({
      life: 0.58,
      maxLife: 0.58,
      update(t) {
        group.position.set(ctx.player.root.position.x, 0, ctx.player.root.position.z);
        ring1.rotation.z = t * Math.PI * 9;
        ring2.rotation.z = -t * Math.PI * 8;
        mat1.opacity = 0.92 * (1 - t * 0.85);
        mat2.opacity = 0.88 * (1 - t * 0.85);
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

  // Samurai Skill 4: Moon Cleave (massive golden-crimson crescent plunging onto target)
  function spawnMoonCleave(x, z, yaw) {
    const geo = new THREE.RingGeometry(2.6, 5.2, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffdf7e,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(geo, mat);
    arc.position.set(x, 10.5, z);
    arc.rotation.order = 'YXZ';
    arc.rotation.y = yaw;
    arc.rotation.z = Math.PI * 0.5;
    addEmissive(arc);
    scene.add(arc);

    const flash = new THREE.PointLight(0xffa842, 10, 26);
    flash.position.set(x, 3.8, z);
    scene.add(flash);

    spawnShockwave(x, z, 0.8, 5.8, 0xff6258, 0.48);
    spawnParticles(new THREE.Vector3(x, 1.0, z), 18, 0xffdf7e, { speed: 9.5, upSpeed: 8, life: 0.55, shard: true, scale: 1.0, emissive: true });
    for (let i = 0; i < 22; i++) {
      const pMat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffe49c : 0xffa6c8, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      const p = new THREE.Mesh(petalGeo, pMat);
      p.position.set(x + (Math.random() - 0.5) * 2.5, 1.2 + Math.random() * 2.4, z + (Math.random() - 0.5) * 2.5);
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 7;
      particles.push({ mesh: p, vel: new THREE.Vector3(Math.cos(a) * spd, 4 + Math.random() * 5, Math.sin(a) * spd), life: 1.1, maxLife: 1.1, gravity: 5.5, rotSpd: 7 });
    }

    vfxs.push({
      life: 0.44,
      maxLife: 0.44,
      update(t) {
        const drop = 1 - Math.pow(1 - t, 2);
        arc.position.y = 10.5 - drop * 9.7;
        arc.scale.setScalar(0.8 + t * 0.65);
        mat.opacity = 0.96 * (1 - t * t);
        flash.intensity = 10 * (1 - t);
      },
      dispose() {
        scene.remove(arc);
        scene.remove(flash);
        geo.dispose();
        mat.dispose();
      },
    });
  }

  // Ninja Skill 2 / Dodge: Violet-indigo shadow smoke puffs + ring flash
  function spawnShadowSmoke(pos) {
    spawnShockwave(pos.x, pos.z, 0.35, 2.5, 0x9c72ff, 0.32);
    const cols = [0x3a2858, 0x553b82];
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: cols[i % 2], transparent: true, opacity: 0.52, depthWrite: false });
      const m = new THREE.Mesh(smokeGeo, mat);
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      m.position.set(pos.x + Math.cos(a) * 0.4, 0.8 + Math.random() * 0.5, pos.z + Math.sin(a) * 0.4);
      scene.add(m);
      const sx = m.position.x, sy = m.position.y, sz = m.position.z;
      vfxs.push({
        life: 0.48,
        maxLife: 0.48,
        update(t) {
          m.position.set(sx + Math.cos(a) * t * 1.4, sy + t * 1.1, sz + Math.sin(a) * t * 1.4);
          m.scale.setScalar(0.6 + t * 1.2);
          mat.opacity = 0.52 * (1 - t);
        },
        dispose() {
          scene.remove(m);
          mat.dispose();
        },
      });
    }
  }

  // Ninja Skill 3: Fan of 3D spinning glowing 4-point shurikens
  function spawnShurikenFan(origin, aimYaw, count = 7, onHit = null) {
    const spreadTotal = 1.04;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
      const yaw = aimYaw + frac * spreadTotal;
      const grp = new THREE.Group();
      const disposables = [];
      const bladeMat = new THREE.MeshBasicMaterial({ color: 0x7ef2ff, transparent: true, opacity: 0.96, depthWrite: false });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xc288ff, transparent: true, opacity: 0.96, depthWrite: false });
      const tipGeo = new THREE.ConeGeometry(0.14, 0.46, 4);
      const coreGeo = new THREE.OctahedronGeometry(0.16, 0);
      disposables.push(bladeMat, coreMat, tipGeo, coreGeo);
      for (let b = 0; b < 4; b++) {
        const pt = new THREE.Mesh(tipGeo, bladeMat);
        pt.scale.set(0.95, 1.0, 0.25);
        const a = (b / 4) * Math.PI * 2;
        pt.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
        pt.rotation.z = -Math.PI / 2;
        pt.rotation.y = -a;
        addEmissive(pt);
        grp.add(pt);
      }
      const core = new THREE.Mesh(coreGeo, coreMat);
      addEmissive(core);
      grp.add(core);
      grp.position.set(origin.x, 1.25, origin.z);
      scene.add(grp);
      projectiles.push({
        group: grp,
        vx: Math.sin(yaw) * 24,
        vz: Math.cos(yaw) * 24,
        life: 0.85,
        spin: 22,
        hitRadius: 0.95,
        onHit,
        sparkColor: 0x8ef2ff,
        dispose() {
          scene.remove(grp);
          disposables.forEach((d) => d.dispose());
        },
      });
    }
  }

  // Ninja Skill 1 bonus dart: single fast glowing cyan-violet kunai bolt
  function spawnKunaiBolt(origin, aimYaw, onHit = null) {
    const geo = new THREE.ConeGeometry(0.14, 0.78, 4);
    const mat = new THREE.MeshBasicMaterial({ color: 0xa68cff, transparent: true, opacity: 0.95, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = aimYaw;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(origin.x, 1.25, origin.z);
    addEmissive(mesh);
    scene.add(mesh);
    projectiles.push({
      group: mesh,
      vx: Math.sin(aimYaw) * 27,
      vz: Math.cos(aimYaw) * 27,
      life: 0.55,
      spin: 0,
      hitRadius: 0.9,
      onHit,
      sparkColor: 0xb388ff,
      dispose() {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
      },
    });
  }

  // Ninja Skill 4: Phantom Storm (violet-cyan shinobi seal + 3 jagged violet/cyan tubes)
  function spawnPhantomStorm(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const disposables = [];
    const sealMat = new THREE.MeshBasicMaterial({ color: 0xb388ff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const seal = new THREE.Mesh(new THREE.RingGeometry(4.0, 5.3, 32), sealMat);
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = 0.14;
    addEmissive(seal);
    group.add(seal);
    disposables.push(seal.geometry, sealMat);

    const boltMats = [];
    for (let b = 0; b < 3; b++) {
      const bx = b === 0 ? 0 : (Math.random() - 0.5) * 4.2;
      const bz = b === 0 ? 0 : (Math.random() - 0.5) * 4.2;
      const pts = [];
      for (let s = 0; s <= 10; s++) {
        const frac = s / 10;
        const j = s === 0 || s === 10 ? 0 : 1.05;
        pts.push(new THREE.Vector3(bx + (Math.random() - 0.5) * j, 24 * (1 - frac), bz + (Math.random() - 0.5) * j));
      }
      const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, b === 0 ? 0.34 : 0.19, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0xc47cff : 0x78f4ff, transparent: true, opacity: 1, depthWrite: false });
      const bolt = new THREE.Mesh(tubeGeo, tubeMat);
      addEmissive(bolt);
      group.add(bolt);
      boltMats.push(tubeMat);
      disposables.push(tubeGeo, tubeMat);
    }

    const flashLight = new THREE.PointLight(0xb266ff, 9, 26);
    flashLight.position.set(0, 3.6, 0);
    group.add(flashLight);
    scene.add(group);

    vfxs.push({
      life: 0.54,
      maxLife: 0.54,
      update(t) {
        const flicker = t < 0.4 ? (Math.sin(t * 72) > 0 ? 1 : 0.55) : 1;
        boltMats.forEach((m) => (m.opacity = (1 - t) * flicker));
        sealMat.opacity = 0.95 * (1 - t);
        flashLight.intensity = 9 * (1 - t);
      },
      dispose() {
        scene.remove(group);
        disposables.forEach((d) => d.dispose());
      },
    });
  }

  function updateProjectiles(dt) {
    const targets = ctx.combat && ctx.gameState === 'playing' ? ctx.combat.getBossHitTargets() : [];
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.group.position.x += p.vx * dt;
      p.group.position.z += p.vz * dt;
      if (p.spin) p.group.rotation.y += p.spin * dt;
      let hit = false;
      for (const t of targets) {
        if (Math.hypot(t.x - p.group.position.x, t.z - p.group.position.z) <= t.radius + p.hitRadius) {
          if (p.onHit) p.onHit(t, p.group.position.clone());
          spawnParticles(p.group.position.clone(), 5, p.sparkColor, { speed: 6, upSpeed: 4, life: 0.3, shard: true, scale: 0.7, emissive: true });
          hit = true;
          break;
        }
      }
      if (hit || p.life <= 0) {
        p.dispose();
        projectiles.splice(i, 1);
      }
    }
  }

  function clearProjectiles() {
    for (const p of projectiles) p.dispose();
    projectiles.length = 0;
  }

  return {
    spawnSakuraFlurryVFX,
    spawnMoonCleave,
    spawnShadowSmoke,
    spawnShurikenFan,
    spawnKunaiBolt,
    spawnPhantomStorm,
    updateProjectiles,
    clearProjectiles,
  };
}
