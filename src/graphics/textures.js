// Procedural Canvas2D stylized textures (M0 parity)

function makeSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export { makeSeededRand };

export function createWorldTextures(THREE) {
  function createCobblestoneTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const rand = makeSeededRand(42);

  // Warm stone mortar base
  ctx.fillStyle = '#5c4b39';
  ctx.fillRect(0, 0, size, size);

  // Concentric hand-painted cobblestone rings
  const rings = 9;
  const maxR = size * 0.49;
  const palettes = ['#c9b592', '#bfa882', '#d2bf9b', '#b59e79', '#cbb591', '#b9a789'];
  for (let rIdx = 0; rIdx < rings; rIdx++) {
    const innerR = (rIdx / rings) * maxR;
    const outerR = ((rIdx + 1) / rings) * maxR;
    const segs = rIdx === 0 ? 1 : Math.max(8, Math.round(rIdx * 7.5));
    const offset = (rIdx % 2) * (Math.PI / segs);

    for (let i = 0; i < segs; i++) {
      const a0 = offset + (i / segs) * Math.PI * 2 + 0.015;
      const a1 = offset + ((i + 1) / segs) * Math.PI * 2 - 0.015;
      const r0 = innerR + 4;
      const r1 = outerR - 4;

      ctx.save();
      ctx.beginPath();
      if (rIdx === 0) {
        ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, r1, a0, a1);
        ctx.arc(cx, cy, r0, a1, a0, true);
        ctx.closePath();
      }

      const base = palettes[Math.floor(rand() * palettes.length)];
      ctx.fillStyle = base;
      ctx.fill();

      // painterly brush shading inside stone
      ctx.clip();
      const midA = (a0 + a1) * 0.5;
      const midR = (r0 + r1) * 0.5;
      const px = cx + Math.cos(midA) * midR;
      const py = cy + Math.sin(midA) * midR;
      const grad = ctx.createRadialGradient(px - 10, py - 10, 4, px, py, 48);
      grad.addColorStop(0, 'rgba(255, 245, 220, 0.25)');
      grad.addColorStop(1, 'rgba(70, 50, 32, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // speckles & scratches
      for (let k = 0; k < 4; k++) {
        const sr = r0 + rand() * (r1 - r0);
        const sa = a0 + rand() * (a1 - a0);
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,218,0.18)' : 'rgba(65,50,36,0.18)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 3 + rand() * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // hand-drawn mortar outline
      ctx.beginPath();
      if (rIdx === 0) {
        ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, r1, a0, a1);
        ctx.arc(cx, cy, r0, a1, a0, true);
        ctx.closePath();
      }
      ctx.strokeStyle = 'rgba(54, 40, 28, 0.72)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Mossy tufts near outer border
  for (let m = 0; m < 120; m++) {
    const a = rand() * Math.PI * 2;
    const r = maxR * (0.78 + rand() * 0.22);
    const mx = cx + Math.cos(a) * r;
    const my = cy + Math.sin(a) * r;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(92, 138, 62, 0.52)' : 'rgba(64, 108, 45, 0.48)';
    ctx.beginPath();
    ctx.arc(mx, my, 8 + rand() * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm central ancient Rune Circle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(244, 210, 128, 0.58)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(94, 218, 255, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.24, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244, 210, 128, 0.5)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 8-point rune star lines
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(244, 210, 128, 0.36)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(maxR * 0.24, 0);
    ctx.lineTo(maxR * 0.52, 0);
    ctx.stroke();

    // small diamond rune glyph
    ctx.translate(maxR * 0.54, 0);
    ctx.fillStyle = 'rgba(110, 232, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-8, 0);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Gentle radial vignette on edge
  const vg = ctx.createRadialGradient(cx, cy, maxR * 0.72, cx, cy, maxR * 1.02);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(38,28,18,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

  function createMossyRockTexture(seed = 7) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = makeSeededRand(seed);

  // Warm granite base
  ctx.fillStyle = '#75685a';
  ctx.fillRect(0, 0, size, size);

  // Layered painterly brushstrokes
  const rockShades = ['#8b7d6c', '#635649', '#998976', '#54483d', '#7c6f60'];
  for (let i = 0; i < 190; i++) {
    ctx.fillStyle = rockShades[Math.floor(rand() * rockShades.length)];
    ctx.globalAlpha = 0.45 + rand() * 0.4;
    ctx.save();
    ctx.translate(rand() * size, rand() * size);
    ctx.rotate((rand() - 0.5) * 1.2);
    const w = 28 + rand() * 88;
    const h = 14 + rand() * 44;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 8);
    ctx.fill();
    ctx.restore();
  }

  // Stylized dark fracture lines
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#332820';
  for (let i = 0; i < 24; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.lineWidth = 2 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 70;
      y += (rand() - 0.25) * 60;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Lush emerald-olive moss patches
  for (let i = 0; i < 36; i++) {
    const mx = rand() * size;
    const my = rand() * size * 0.72;
    const mr = 16 + rand() * 36;
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = rand() > 0.4 ? '#5da340' : '#447e31';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#89cb5a';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(mx - mr * 0.2, my - mr * 0.2, mr * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

  function createCliffTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = makeSeededRand(91);

  ctx.fillStyle = '#8f7254';
  ctx.fillRect(0, 0, size, size);

  const bands = ['#a98a68', '#7d6248', '#b79873', '#6b533e', '#997c5e'];
  for (let y = 0; y < size; y += 22) {
    ctx.fillStyle = bands[Math.floor(rand() * bands.length)];
    ctx.globalAlpha = 0.6;
    ctx.fillRect(0, y, size, 16 + rand() * 14);
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#4e3928';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(rand() * size, rand() * size, 4 + rand() * 10, 40 + rand() * 90);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

  function createCrystalTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#c2fbff');
  grad.addColorStop(0.5, '#3fd2f5');
  grad.addColorStop(1, '#0e85c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 36, 0);
    ctx.lineTo(i * 36 - 50, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

  const cobbleTex = createCobblestoneTexture();
  const mossyRockTex = createMossyRockTexture(11);
  const cliffTex = createCliffTexture();
  const crystalTex = createCrystalTexture();
  return { cobbleTex, mossyRockTex, cliffTex, crystalTex };
}
