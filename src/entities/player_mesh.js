// Sculpted 3D player models for Knight (騎士), Samurai (侍), and Ninja (忍者)
import { addOutline, addEmissive, createToonMaterial } from '../graphics/materials.js';

function createBaseRig(THREE, footRingHex) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.84, 24),
    new THREE.MeshBasicMaterial({ color: footRingHex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.04;
  root.add(footRing);

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 18),
    new THREE.MeshBasicMaterial({ color: 0x0c161e, transparent: true, opacity: 0.44, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  return { root, bodyPivot, footRing };
}

function addLegPair(THREE, bodyPivot, upperMat, bootMat, outlineColor = 0x1c1410, legTop = 0.16, legBot = 0.13) {
  const legGeo = new THREE.CylinderGeometry(legTop, legBot, 0.66, 7);
  const kneeGeo = new THREE.OctahedronGeometry(0.135, 0);
  const makeLeg = (sx) => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.22, 0.78, 0);
    const leg = new THREE.Mesh(legGeo, upperMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    addOutline(leg, 0.04, outlineColor);
    piv.add(leg);
    const knee = new THREE.Mesh(kneeGeo, bootMat);
    knee.position.set(0, -0.28, 0.14);
    addOutline(knee, 0.025, outlineColor);
    piv.add(knee);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.34), bootMat);
    boot.position.set(0, -0.66, 0.03);
    boot.castShadow = true;
    addOutline(boot, 0.035, outlineColor);
    piv.add(boot);
    const toe = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 4), bootMat);
    toe.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    toe.scale.set(1.15, 1.0, 0.68);
    toe.position.set(0, -0.69, 0.26);
    addOutline(toe, 0.03, outlineColor);
    piv.add(toe);
    bodyPivot.add(piv);
    return piv;
  };
  return { leftLegPivot: makeLeg(-1), rightLegPivot: makeLeg(1) };
}

function addCapeChain(THREE, bodyPivot, widths, mainMat, endMat, outlineColor, yStart = 1.62, zStart = -0.28, claspMat = null) {
  const capePivots = [];
  let parentCape = bodyPivot;
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    if (i === 0) {
      pivot.position.set(0, yStart, zStart);
      if (claspMat) {
        for (const s of [-1, 1]) {
          const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), claspMat);
          clasp.position.set(s * 0.34, 0.02, 0.06);
          addOutline(clasp);
          pivot.add(clasp);
        }
      }
    } else {
      pivot.position.set(0, -0.46, 0);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(widths[i], 0.5, 0.055), i === 2 ? endMat : mainMat);
    panel.position.y = -0.24;
    panel.castShadow = true;
    addOutline(panel, 0.03, outlineColor);
    pivot.add(panel);
    parentCape.add(pivot);
    capePivots.push(pivot);
    parentCape = pivot;
  }
  return capePivots;
}

function buildKnightMesh(THREE) {
  const baseFootRingHex = 0x78e8ff;
  const baseEmissiveHex = 0x1d2633;
  const baseEmissiveInt = 0.12;
  const { root, bodyPivot, footRing } = createBaseRig(THREE, baseFootRingHex);

  const steelMat = createToonMaterial(THREE, { color: 0xd9e4ef, emissive: baseEmissiveHex, emissiveIntensity: baseEmissiveInt, rimColor: 0xfff4d2, rimStrength: 0.28 });
  const darkSteelMat = createToonMaterial(THREE, { color: 0x627082 });
  const goldMat = createToonMaterial(THREE, { color: 0xf0c559, emissive: 0x452d08, emissiveIntensity: 0.18 });
  const capeMat = createToonMaterial(THREE, { color: 0xd92638, side: THREE.DoubleSide });
  const capeDarkMat = createToonMaterial(THREE, { color: 0xa61727, side: THREE.DoubleSide });
  const runeMat = new THREE.MeshBasicMaterial({ color: 0x6bf0ff });

  const { leftLegPivot, rightLegPivot } = addLegPair(THREE, bodyPivot, darkSteelMat, steelMat);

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

  const frontTasset = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 4), steelMat);
  frontTasset.rotation.set(-0.14, Math.PI / 4, 0);
  frontTasset.scale.set(1.15, 1.0, 0.28);
  frontTasset.position.set(0, 0.68, 0.26);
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
  [
    { y: 0.42, z: -0.22, rx: -0.68, r: 0.13, len: 0.34 },
    { y: 0.34, z: -0.46, rx: -1.18, r: 0.15, len: 0.38 },
    { y: 0.14, z: -0.66, rx: -1.65, r: 0.11, len: 0.36 },
  ].forEach((ps, idx) => {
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

  const capePivots = addCapeChain(THREE, bodyPivot, [0.78, 0.94, 1.08], capeMat, capeDarkMat, 0x260b0e, 1.62, -0.28, goldMat);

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
  kiteTip.rotation.set(Math.PI, Math.PI / 4, 0);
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
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.72, 4), createToonMaterial(THREE, { color: 0xf4f9ff, emissive: 0xaadfff, emissiveIntensity: 0.22 }));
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

  return {
    root, bodyPivot, leftLegPivot, rightLegPivot, leftArm, swordArmPivot, capePivots, footRing, steelMat,
    baseFootRingHex, baseEmissiveHex, baseEmissiveInt, dualWield: false,
  };
}

function buildSamuraiMesh(THREE) {
  const baseFootRingHex = 0xff7a66;
  const baseEmissiveHex = 0x261214;
  const baseEmissiveInt = 0.14;
  const { root, bodyPivot, footRing } = createBaseRig(THREE, baseFootRingHex);

  const steelMat = createToonMaterial(THREE, { color: 0x2b2832, emissive: baseEmissiveHex, emissiveIntensity: baseEmissiveInt, rimColor: 0xffdfa8, rimStrength: 0.34 });
  const crimsonMat = createToonMaterial(THREE, { color: 0xc4252b, side: THREE.DoubleSide });
  const crimsonDarkMat = createToonMaterial(THREE, { color: 0x8e1720, side: THREE.DoubleSide });
  const goldMat = createToonMaterial(THREE, { color: 0xf2c85c, emissive: 0x523408, emissiveIntensity: 0.22 });
  const hakamaMat = createToonMaterial(THREE, { color: 0x262e48 });
  const amberEyeMat = new THREE.MeshBasicMaterial({ color: 0xffbe55 });

  // Hakama legs + suneate greaves
  const { leftLegPivot, rightLegPivot } = addLegPair(THREE, bodyPivot, hakamaMat, steelMat, 0x161014, 0.22, 0.16);

  // O-yoroi tapered breastplate with crimson lacing bands
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.4, 0.88, 8), steelMat);
  torso.scale.set(1.06, 1.0, 0.7);
  torso.position.y = 1.28;
  torso.castShadow = true;
  addOutline(torso, 0.045, 0x161014);
  bodyPivot.add(torso);
  for (const ly of [1.14, 1.32, 1.5]) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.46 + (ly - 1.14) * 0.14, 0.45 + (ly - 1.14) * 0.14, 0.065, 8), crimsonMat);
    lace.scale.set(1.06, 1.0, 0.72);
    lace.position.y = ly;
    bodyPivot.add(lace);
  }
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.17, 8), goldMat);
  obi.scale.set(1.05, 1.0, 0.74);
  obi.position.y = 0.86;
  addOutline(obi, 0.03, 0x161014);
  bodyPivot.add(obi);

  // Layered rectangular kusazuri waist tassets
  for (const s of [-1, 0, 1]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(s === 0 ? 0.42 : 0.3, 0.36, 0.07), crimsonMat);
    tasset.position.set(s * 0.34, 0.66, s === 0 ? 0.3 : 0.12);
    tasset.rotation.set(s === 0 ? -0.18 : 0, s * 1.15, s * 0.22);
    addOutline(tasset, 0.025, 0x161014);
    bodyPivot.add(tasset);
  }

  // Stepped rectangular sode shoulder armor plates
  for (const s of [-1, 1]) {
    for (let r = 0; r < 2; r++) {
      const sode = new THREE.Mesh(new THREE.BoxGeometry(0.36 - r * 0.02, 0.22, 0.48), r === 0 ? crimsonMat : steelMat);
      sode.position.set(s * (0.62 + r * 0.08), 1.56 - r * 0.2, 0);
      sode.rotation.z = s * -0.4;
      sode.castShadow = true;
      addOutline(sode, 0.032, 0x161014);
      bodyPivot.add(sode);
    }
  }

  // Left-hip black-lacquer katana scabbard (Saya)
  const saya = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.48, 6), steelMat);
  saya.position.set(-0.48, 0.96, -0.15);
  saya.rotation.set(1.18, 0, -0.22);
  addOutline(saya, 0.025, 0x161014);
  bodyPivot.add(saya);
  const sayaGold = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 6), goldMat);
  sayaGold.position.set(-0.44, 0.88, 0.12);
  sayaGold.rotation.set(1.18, 0, -0.22);
  bodyPivot.add(sayaGold);

  // Iconic Samurai Kabuto + flared shikoro + menpo + golden crescent kuwagata
  const head = new THREE.Group();
  head.position.set(0, 2.02, 0);
  const kabuto = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), steelMat);
  kabuto.scale.set(1.04, 0.96, 1.06);
  kabuto.castShadow = true;
  addOutline(kabuto, 0.045, 0x161014);
  head.add(kabuto);
  const shikoro = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 0.34, 8, 1, false, Math.PI * 0.45, Math.PI * 1.1), crimsonDarkMat);
  shikoro.position.set(0, -0.12, -0.05);
  shikoro.rotation.y = Math.PI / 2;
  addOutline(shikoro, 0.032, 0x161014);
  head.add(shikoro);
  const menpo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.28, 6), steelMat);
  menpo.position.set(0, -0.15, 0.12);
  addOutline(menpo, 0.032, 0x161014);
  head.add(menpo);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.28), crimsonMat);
  brim.position.set(0, 0.08, 0.26);
  brim.rotation.x = 0.25;
  addOutline(brim, 0.025, 0x161014);
  head.add(brim);
  const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.12), amberEyeMat);
  eyeSlit.position.set(0, -0.02, 0.31);
  addEmissive(eyeSlit);
  head.add(eyeSlit);
  // Sweeping golden crescent-moon crest (三日月前立)
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.058, 5, 14, Math.PI * 1.15), goldMat);
  crescent.position.set(0, 0.46, 0.24);
  crescent.rotation.z = -Math.PI * 1.075;
  addOutline(crescent, 0.028, 0x261a08);
  head.add(crescent);
  const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldMat);
  boss.position.set(0, 0.2, 0.32);
  addOutline(boss);
  head.add(boss);
  bodyPivot.add(head);

  const capePivots = addCapeChain(THREE, bodyPivot, [0.84, 0.96, 1.06], crimsonMat, crimsonDarkMat, 0x260b0e, 1.62, -0.3, goldMat);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.6, 1.48, 0);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.62, 6), steelMat);
  lArmMesh.position.y = -0.25;
  addOutline(lArmMesh, 0.035, 0x161014);
  leftArm.add(lArmMesh);
  bodyPivot.add(leftArm);

  // Right arm & long curved gleaming Katana (太刀)
  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.62, 1.48, 0.06);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.62, 6), steelMat);
  rArmMesh.position.y = -0.26;
  addOutline(rArmMesh, 0.035, 0x161014);
  swordArmPivot.add(rArmMesh);
  const katanaGroup = new THREE.Group();
  katanaGroup.position.set(0.06, -0.5, 0.18);
  katanaGroup.rotation.x = Math.PI / 2 - 0.16;
  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.56, 6), crimsonDarkMat);
  addOutline(tsuka);
  katanaGroup.add(tsuka);
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 10), goldMat);
  tsuba.position.y = 0.28;
  addOutline(tsuba, 0.02, 0x221608);
  katanaGroup.add(tsuba);
  const katanaBladeMat = createToonMaterial(THREE, { color: 0xf4f8ff, emissive: 0xffb8c4, emissiveIntensity: 0.22 });
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.04), katanaBladeMat);
  blade1.position.set(0, 0.84, 0.01);
  blade1.castShadow = true;
  addOutline(blade1, 0.028, 0x1a1418);
  katanaGroup.add(blade1);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.095, 1.02, 0.035), katanaBladeMat);
  blade2.position.set(0, 1.88, -0.05);
  blade2.rotation.x = -0.12;
  blade2.castShadow = true;
  addOutline(blade2, 0.026, 0x1a1418);
  katanaGroup.add(blade2);
  const kissaki = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 4), katanaBladeMat);
  kissaki.scale.set(1.0, 1.0, 0.35);
  kissaki.position.set(0, 2.48, -0.13);
  kissaki.rotation.x = -0.2;
  addOutline(kissaki, 0.022, 0x1a1418);
  katanaGroup.add(kissaki);
  swordArmPivot.add(katanaGroup);
  bodyPivot.add(swordArmPivot);

  return {
    root, bodyPivot, leftLegPivot, rightLegPivot, leftArm, swordArmPivot, capePivots, footRing, steelMat,
    baseFootRingHex, baseEmissiveHex, baseEmissiveInt, dualWield: false,
  };
}

function makeKunaiWeapon(THREE, handleMat, goldMat, bladeMat, runeMat, scale = 1.0) {
  const g = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 6), handleMat);
  addOutline(grip);
  g.add(grip);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 5, 10), goldMat);
  ring.position.y = -0.24;
  addOutline(ring);
  g.add(ring);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.92, 4), bladeMat);
  blade.scale.set(1.2, 1.0, 0.32);
  blade.rotation.y = Math.PI / 4;
  blade.position.y = 0.62;
  blade.castShadow = true;
  addOutline(blade, 0.026, 0x121828);
  g.add(blade);
  const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), runeMat);
  glow.position.set(0, 0.22, 0.05);
  addEmissive(glow);
  g.add(glow);
  g.scale.setScalar(scale);
  return g;
}

function buildNinjaMesh(THREE) {
  const baseFootRingHex = 0xb388ff;
  const baseEmissiveHex = 0x1e1836;
  const baseEmissiveInt = 0.16;
  const { root, bodyPivot, footRing } = createBaseRig(THREE, baseFootRingHex);

  const steelMat = createToonMaterial(THREE, { color: 0x262a42, emissive: baseEmissiveHex, emissiveIntensity: baseEmissiveInt, rimColor: 0x8ef2ff, rimStrength: 0.36 });
  const clothMat = createToonMaterial(THREE, { color: 0x1d2136 });
  const scarfMat = createToonMaterial(THREE, { color: 0xd92638, side: THREE.DoubleSide });
  const scarfDarkMat = createToonMaterial(THREE, { color: 0x9b1627, side: THREE.DoubleSide });
  const goldMat = createToonMaterial(THREE, { color: 0xecc25c });
  const eyeCyanMat = new THREE.MeshBasicMaterial({ color: 0x6df6ff });
  const kunaiBladeMat = createToonMaterial(THREE, { color: 0xdcf6ff, emissive: 0x8a6bff, emissiveIntensity: 0.45 });

  const { leftLegPivot, rightLegPivot } = addLegPair(THREE, bodyPivot, clothMat, steelMat, 0x10121e, 0.145, 0.115);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.84, 7), steelMat);
  torso.scale.set(1.02, 1.0, 0.66);
  torso.position.y = 1.24;
  torso.castShadow = true;
  addOutline(torso, 0.04, 0x10121e);
  bodyPivot.add(torso);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.14, 7), scarfMat);
  sash.scale.set(1.02, 1.0, 0.7);
  sash.position.y = 0.86;
  bodyPivot.add(sash);

  // Back-mounted giant 4-point steel shuriken + scroll
  const backShuriken = new THREE.Group();
  backShuriken.position.set(0.06, 1.32, -0.34);
  for (let i = 0; i < 4; i++) {
    const pt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 4), kunaiBladeMat);
    pt.scale.set(0.9, 1.0, 0.25);
    const a = (i / 4) * Math.PI * 2 + 0.4;
    pt.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0);
    pt.rotation.z = a - Math.PI / 2;
    addOutline(pt, 0.02, 0x10121e);
    backShuriken.add(pt);
  }
  bodyPivot.add(backShuriken);

  // Neck scarf wrap collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.095, 6, 12), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.66, 0);
  addOutline(collar, 0.03, 0x260b0e);
  bodyPivot.add(collar);

  // Fitted shinobi hood, mask, gold forehead plate & glowing cyan eyes
  const head = new THREE.Group();
  head.position.set(0, 1.98, 0);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), steelMat);
  hood.scale.set(0.96, 1.04, 1.0);
  hood.castShadow = true;
  addOutline(hood, 0.04, 0x10121e);
  head.add(hood);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.14), goldMat);
  plate.position.set(0, 0.14, 0.28);
  addOutline(plate, 0.022, 0x1c1408);
  head.add(plate);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), eyeCyanMat);
    eye.scale.set(1.4, 0.55, 0.5);
    eye.position.set(s * 0.12, 0.01, 0.33);
    eye.rotation.z = s * 0.18;
    addEmissive(eye);
    head.add(eye);
  }
  bodyPivot.add(head);

  // Slender trailing crimson shinobi scarf
  const capePivots = addCapeChain(THREE, bodyPivot, [0.34, 0.3, 0.22], scarfMat, scarfDarkMat, 0x260b0e, 1.64, -0.32, null);

  // Twin glowing Kunai blades (right + left!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.52, 1.46, 0.02);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.58, 6), steelMat);
  lArmMesh.position.y = -0.24;
  addOutline(lArmMesh, 0.032, 0x10121e);
  leftArm.add(lArmMesh);
  const leftKunai = makeKunaiWeapon(THREE, scarfDarkMat, goldMat, kunaiBladeMat, eyeCyanMat, 1.05);
  leftKunai.position.set(-0.04, -0.48, 0.14);
  leftKunai.rotation.x = Math.PI / 2 - 0.14;
  leftArm.add(leftKunai);
  bodyPivot.add(leftArm);

  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.52, 1.46, 0.04);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.58, 6), steelMat);
  rArmMesh.position.y = -0.24;
  addOutline(rArmMesh, 0.032, 0x10121e);
  swordArmPivot.add(rArmMesh);
  const rightKunai = makeKunaiWeapon(THREE, scarfDarkMat, goldMat, kunaiBladeMat, eyeCyanMat, 1.15);
  rightKunai.position.set(0.04, -0.48, 0.16);
  rightKunai.rotation.x = Math.PI / 2 - 0.16;
  swordArmPivot.add(rightKunai);
  bodyPivot.add(swordArmPivot);

  return {
    root, bodyPivot, leftLegPivot, rightLegPivot, leftArm, swordArmPivot, capePivots, footRing, steelMat,
    baseFootRingHex, baseEmissiveHex, baseEmissiveInt, dualWield: true,
  };
}

export function buildPlayerModel(ctx, classId = 'knight') {
  const { THREE } = ctx;
  if (classId === 'samurai') return buildSamuraiMesh(THREE);
  if (classId === 'ninja') return buildNinjaMesh(THREE);
  return buildKnightMesh(THREE);
}
