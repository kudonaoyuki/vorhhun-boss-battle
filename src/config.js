// Core immutable gameplay constants & HD / Pixel / Low rendering presets

export const ARENA_RADIUS = 16.0;
export const WALK_RADIUS = 14.6;
export const BOSS_BASE_Z = -15.6;

export const QUALITY_ORDER = ['hd', 'pixel', 'low'];

export const QUALITY_PRESETS = {
  hd: {
    key: 'hd',
    label: '美麗HD',
    mode: 'hd',
    dprCap: 1.5,
    maxDim: 1440,
    fxaa: true,
    bloom: true,
    shadowMapSize: 2048,
    torchLights: 4,
    counts: { grass: 600, flowers: 160, rocks: 80, pines: 24, sakuras: 10, maples: 6 },
  },
  pixel: {
    key: 'pixel',
    label: '精細ドット',
    mode: 'pixel',
    cssPixelSize: 1.4,
    maxShort: 540,
    maxLong: 960,
    minShort: 260,
    fxaa: false,
    bloom: true,
    shadowMapSize: 1024,
    torchLights: 2,
    counts: { grass: 360, flowers: 100, rocks: 50, pines: 18, sakuras: 8, maples: 5 },
  },
  low: {
    key: 'low',
    label: '軽量',
    mode: 'low',
    dprCap: 0.85,
    maxDim: 960,
    fxaa: false,
    bloom: false,
    shadowMapSize: 512,
    torchLights: 0,
    counts: { grass: 140, flowers: 45, rocks: 24, pines: 10, sakuras: 4, maples: 3 },
  },
};

export function computeVirtualSize(cssW, cssH, preset) {
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);

  if (preset.mode === 'pixel') {
    const isLandscape = safeW >= safeH;
    const shortCss = isLandscape ? safeH : safeW;
    const longCss = isLandscape ? safeW : safeH;
    const aspect = longCss / shortCss;

    let shortPx = Math.round(shortCss / preset.cssPixelSize);
    shortPx = Math.max(preset.minShort, Math.min(preset.maxShort, shortPx));
    let longPx = Math.round(shortPx * aspect);

    if (longPx > preset.maxLong) {
      longPx = preset.maxLong;
      shortPx = Math.max(preset.minShort, Math.round(longPx / aspect));
    }

    return isLandscape ? { w: longPx, h: shortPx } : { w: shortPx, h: longPx };
  }

  const dpr = Math.min(window.devicePixelRatio || 1, preset.dprCap);
  let w = Math.max(240, Math.round(safeW * dpr));
  let h = Math.max(240, Math.round(safeH * dpr));
  const maxCur = Math.max(w, h);
  if (maxCur > preset.maxDim) {
    const sc = preset.maxDim / maxCur;
    w = Math.max(240, Math.round(w * sc));
    h = Math.max(240, Math.round(h * sc));
  }
  return { w, h };
}
