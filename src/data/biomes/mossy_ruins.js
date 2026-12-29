// Pure data definition for Mossy Ruins hybrid biome (used in M2+)

export const MOSSY_RUINS_BIOME = {
  id: 'mossy_ruins',
  name: '古代苔遺跡の祭壇',
  arenaRadius: 16.0,
  walkRadius: 14.6,
  sky: {
    topColor: 0x3b7bc4,
    midColor: 0x7cbde6,
    horizonColor: 0xf7dca8,
    bottomColor: 0x6c8a6e,
  },
  fog: { color: 0xb7d4c8, near: 42, far: 118 },
  lighting: {
    sunColor: 0xfff0cc,
    sunIntensity: 1.95,
    sunPos: [-20, 36, 18],
    hemiSkyColor: 0x86c8e8,
    hemiGroundColor: 0x3f5e56,
    hemiIntensity: 1.05,
    ambientColor: 0xdceae6,
    ambientIntensity: 0.24,
  },
  palette: {
    grassBase: '#528f3d',
    grassLight: '#6db34a',
    grassDark: '#366334',
    stoneBase: '#8c8a80',
    stoneTrim: '#c8a65a',
    dirtPath: '#8f6b47',
  },
  torches: [
    { angle: -2.45, radius: 16.6 },
    { angle: -1.35, radius: 16.6 },
    { angle: -0.58, radius: 16.6 },
    { angle: 0.58, radius: 16.6 },
    { angle: 1.35, radius: 16.6 },
    { angle: 2.45, radius: 16.6 },
  ],
  barrier: {
    enabled: true,
    radius: 17.4,
    height: 15.5,
    colorHex: 0x8ec8ff,
    phase2ColorHex: 0xc88cff,
  },
};
