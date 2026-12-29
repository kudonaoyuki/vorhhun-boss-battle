// Core immutable gameplay constants & Pixel 3D quality presets

export const ARENA_RADIUS = 16.0;
export const WALK_RADIUS = 14.6;
export const BOSS_BASE_Z = -15.6;

// Kept at 360 during M0 for 100% parity with Phase 1 (switched to preset-based sizing in T-03)
export const VIRTUAL_HEIGHT = 360;

export const QUALITY_ORDER = ['high', 'medium', 'low'];

export const QUALITY_PRESETS = {
  high: {
    key: 'high',
    label: '画質: 高',
    cssPixelSize: 1.5,
    maxShort: 540,
    maxLong: 960,
    minShort: 250,
    bloom: true,
    shadowMapSize: 2048,
    torchLights: 4,
    counts: { grass: 600, flowers: 160, rocks: 80, pines: 34 },
  },
  medium: {
    key: 'medium',
    label: '画質: 中',
    cssPixelSize: 2.0,
    maxShort: 400,
    maxLong: 720,
    minShort: 200,
    bloom: true,
    shadowMapSize: 1024,
    torchLights: 2,
    counts: { grass: 300, flowers: 80, rocks: 45, pines: 22 },
  },
  low: {
    key: 'low',
    label: '画質: 低',
    cssPixelSize: 2.5,
    maxShort: 320,
    maxLong: 580,
    minShort: 160,
    bloom: false,
    shadowMapSize: 512,
    torchLights: 0,
    counts: { grass: 120, flowers: 40, rocks: 20, pines: 12 },
  },
};

export function computeVirtualSize(cssW, cssH, preset) {
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);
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
