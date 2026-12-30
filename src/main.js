// Main entry point & game loop orchestrator (M0 parity)
import { MOSSY_RUINS_BIOME } from './data/biomes/mossy_ruins.js';
import { VORHHUN_BOSS } from './data/bosses/vorhhun.js';
import { KNIGHT_CLASS } from './data/classes/knight.js';
import { loadSave } from './core/storage.js';
import { createSoundFX } from './core/audio.js';
import { createGameContext } from './core/state.js';
import { createWorldTextures } from './graphics/textures.js';
import { createRenderPipeline } from './graphics/pipeline.js';
import { buildEnvironment } from './world/environment.js';
import { createPlayer, updatePlayer } from './entities/player.js';
import { createVorhhunBoss, updateArmSegments, updateBoss } from './entities/boss_vorhhun.js';
import { createVfxManager } from './combat/vfx.js';
import { createHudController } from './ui/hud.js';
import { createInputController } from './core/input.js';
import { createCombatSystem } from './combat/combat.js';

let THREE;
try {
  THREE = await import('three');
} catch (err) {
  const banner = document.getElementById('error-banner');
  banner.classList.add('visible');
  banner.innerHTML =
    '<strong>Three.js の読み込みに失敗しました。</strong><br>CDN（cdn.jsdelivr.net）へ接続できる環境で開いてください。<br><small>' +
    String(err) +
    '</small>';
  throw err;
}

const save = loadSave();
const ctx = createGameContext(THREE, {
  biome: MOSSY_RUINS_BIOME,
  boss: VORHHUN_BOSS,
  playerClass: KNIGHT_CLASS,
  quality: save.settings.quality || 'hd',
});

const container = document.getElementById('game-container');
ctx.sfx = createSoundFX();
ctx.sfx.enabled = save.settings.soundEnabled !== false;

ctx.pipeline = createRenderPipeline(THREE, container, ctx.quality);
ctx.renderer = ctx.pipeline.renderer;
ctx.scene = ctx.pipeline.scene;
ctx.camera = ctx.pipeline.camera;
ctx.lights = ctx.pipeline.lights;

ctx.textures = createWorldTextures(THREE, ctx.renderer);
ctx.env = buildEnvironment(ctx, ctx.biomeConfig);
ctx.player = createPlayer(ctx, ctx.classConfig);
ctx.boss = createVorhhunBoss(ctx, ctx.bossConfig);
ctx.vfx = createVfxManager(ctx);
ctx.hud = createHudController(ctx);
ctx.combat = createCombatSystem(ctx);
ctx.input = createInputController(ctx);

ctx.input.bindEvents();
ctx.hud.bindToolbarButtons();

const clock = new THREE.Clock();
const camTargetPos = new THREE.Vector3(0, 20.5, 25.5);
const camTargetLook = new THREE.Vector3(0, 3.8, -5.2);
const curLook = new THREE.Vector3(0, 3.8, -5.2);

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  ctx.elapsed += rawDt;

  ctx.env.update(rawDt, ctx.elapsed);

  if (ctx.hitstopTimer > 0) {
    ctx.hitstopTimer -= rawDt;
    ctx.pipeline.render();
    return;
  }

  const dt = rawDt;
  if (ctx.gameState === 'playing') ctx.battleTime += dt;

  updatePlayer(ctx, dt);
  updateBoss(ctx, dt);
  ctx.vfx.update(dt);
  ctx.hud.updateBanner(dt);

  // Quarter-view camera tracking + subtle title orbit (Vorhhun head clears boss HUD)
  if (ctx.gameState === 'title') {
    camTargetPos.set(Math.sin(ctx.elapsed * 0.22) * 5.2, 20.2, 25.8 + Math.cos(ctx.elapsed * 0.22) * 1.4);
    camTargetLook.set(0, 3.8, -6.0);
  } else {
    const isNarrow = window.innerWidth < 768;
    camTargetPos.set(
      ctx.player.root.position.x * 0.48,
      isNarrow ? 23.8 : 22.0,
      ctx.player.root.position.z * 0.48 + (isNarrow ? 28.8 : 25.5)
    );
    camTargetLook.set(
      ctx.player.root.position.x * 0.35,
      3.8,
      ctx.player.root.position.z * 0.35 - (isNarrow ? 4.6 : 5.2)
    );
  }
  ctx.camera.position.lerp(camTargetPos, Math.min(1, dt * 5.5));
  curLook.lerp(camTargetLook, Math.min(1, dt * 6.5));

  let sx = 0;
  let sy = 0;
  if (ctx.shakeMag > 0.01) {
    sx = (Math.random() - 0.5) * ctx.shakeMag;
    sy = (Math.random() - 0.5) * ctx.shakeMag;
    ctx.shakeMag *= Math.pow(0.001, dt);
  } else {
    ctx.shakeMag = 0;
  }
  ctx.camera.position.x += sx;
  ctx.camera.position.y += sy;
  ctx.camera.lookAt(curLook);

  ctx.hud.updateFloatingNums(dt);
  if (ctx.gameState === 'playing') ctx.hud.updateHUD();
  ctx.pipeline.render();
}

window.addEventListener('resize', () => {
  ctx.pipeline.resize();
});

window.__vorhhunDebug = {
  getQuality: () => ctx.quality,
  getVirtualSize: () => ctx.pipeline.getVirtualSize(),
  getDrawCalls: () => ctx.renderer.info.render.calls,
};

updateArmSegments(ctx.boss, ctx.boss.hands.right, ctx.elapsed);
updateArmSegments(ctx.boss, ctx.boss.hands.left, ctx.elapsed);
animate();
