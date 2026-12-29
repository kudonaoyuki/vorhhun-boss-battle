// Shared mutable game context passed explicitly to every module (no hidden globals)

export function createGameContext(THREE, { biome, boss, playerClass, quality = 'high' }) {
  return {
    THREE,
    renderer: null,
    scene: null,
    camera: null,
    lights: null,
    pipeline: null,
    textures: null,
    sfx: null,
    env: null,
    player: null,
    boss: null,
    vfx: null,
    hud: null,
    input: null,
    combat: null,

    // Scalar/lifecycle state — always read and write through ctx.*
    gameState: 'title', // title | playing | victory | defeat
    elapsed: 0,
    battleTime: 0,
    totalDamageDealt: 0,
    shakeMag: 0,
    hitstopTimer: 0,
    quality,

    biomeConfig: biome,
    bossConfig: boss,
    classConfig: playerClass,
  };
}
