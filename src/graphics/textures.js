// Hand-painted self-made textures (loaded from assets/textures/) + procedural sprites

export function makeSeededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createWorldTextures(THREE, renderer) {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(4, renderer ? renderer.capabilities.getMaxAnisotropy() : 4);

  function loadPaintedTex(url, repeatX = 1, repeatY = 1) {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  const altarTex = loadPaintedTex('./assets/textures/altar_top.jpg', 1, 1);
  const meadowTex = loadPaintedTex('./assets/textures/meadow_tile.jpg', 14, 14);
  const mossyRockTex = loadPaintedTex('./assets/textures/mossy_rock.jpg', 2, 2);
  const lavaCrackTex = loadPaintedTex('./assets/textures/lava_crack.png', 1, 1);

  function createCrystalTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#c8ffff');
    g.addColorStop(0.5, '#3fe6ff');
    g.addColorStop(1, '#109bc2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(68, 64); ctx.lineTo(110, 128);
    ctx.moveTo(92, 0); ctx.lineTo(42, 72); ctx.lineTo(10, 128);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGrassTuftTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    const blades = [
      { x: 14, h: 36, lean: -8, w: 6, col: '#3b7532' },
      { x: 24, h: 48, lean: -5, w: 7, col: '#589d3e' },
      { x: 32, h: 52, lean: 1,  w: 7, col: '#6db548' },
      { x: 42, h: 44, lean: 7,  w: 6, col: '#4a8a38' },
      { x: 50, h: 34, lean: 9,  w: 6, col: '#356a2f' },
    ];
    for (const b of blades) {
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.moveTo(b.x - b.w * 0.5, 64);
      ctx.quadraticCurveTo(b.x + b.lean * 0.5, 64 - b.h * 0.6, b.x + b.lean, 64 - b.h);
      ctx.quadraticCurveTo(b.x + b.lean * 0.4 + b.w * 0.4, 64 - b.h * 0.5, b.x + b.w * 0.5, 64);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createFlowerTuftTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    // Green stem
    ctx.strokeStyle = '#3f7c34';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 62); ctx.quadraticCurveTo(30, 44, 32, 26);
    ctx.moveTo(32, 54); ctx.lineTo(19, 36);
    ctx.moveTo(32, 50); ctx.lineTo(46, 34);
    ctx.stroke();
    // Neutral white blossom clusters (tinted per instance via setColorAt)
    const heads = [{ x: 32, y: 22, r: 9 }, { x: 18, y: 34, r: 7 }, { x: 46, y: 32, r: 7 }];
    for (const h of heads) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(h.x + Math.cos(a) * h.r * 0.65, h.y + Math.sin(a) * h.r * 0.65, h.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createWarmGlowTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
    g.addColorStop(0.45, 'rgba(255, 162, 62, 0.36)');
    g.addColorStop(1, 'rgba(255, 120, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const crystalTex = createCrystalTexture();
  const grassTuftTex = createGrassTuftTexture();
  const flowerTuftTex = createFlowerTuftTexture();
  const warmGlowTex = createWarmGlowTexture();

  return {
    cobbleTex: altarTex,
    altarTex,
    meadowTex,
    mossyRockTex,
    lavaCrackTex,
    cliffTex: mossyRockTex,
    crystalTex,
    grassTuftTex,
    flowerTuftTex,
    warmGlowTex,
  };
}
