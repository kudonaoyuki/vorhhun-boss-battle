# 04. 実装ブループリント（Orchestrator / Helium 実行用・完全仕様）

本書は、高速実行モデル（Gemini Helium 等）が**推測・アドリブ・シェーダーエラー一切なし**で `T-01`〜`T-12` を1つずつ正確に実装するための詳細ブループリントである。
`01`〜`03` で定めた設計に対し、以下の4点をコード・座標・GLSLレベルで完全固定する。

1. **M0（`T-01`・`T-02`）全シンボル＆状態契約表**（現行 `index.html` の全トップレベル変数・関数の移設先と `export` 一覧）
2. **Three.js `0.170.0` 実測検証済み GLSL シェーダー全文**（3段RGBトゥーン＋リムライト、選択的2パスブルーム、六角形結界ドーム）
3. **3Dプロップ・VFX・モデル改造の厳密な寸法・座標表**（`T-06`, `T-07`, `T-09`, `T-10`）
4. **チケット別（`T-01`〜`T-12`）機械的チェックリスト＆検証コマンド**

---

## 1. M0（`T-01`・`T-02`）完全シンボル＆状態契約表

### 1.1 `src/core/state.js` が保持する共有コンテキスト（`ctx`）

現行 `index.html` でトップレベル `let` / `const` だった状態変数は、**すべて `ctx` のプロパティへ集約**する（暗黙グローバル禁止）。

| 現行 `index.html` の変数 | `ctx` 上の格納先 | 初期値 | 主な参照元 |
|---|---|---|---|
| `THREE` | `ctx.THREE` | `import * as THREE from 'three'` | 全3Dモジュール |
| `renderer`, `scene`, `camera` | `ctx.renderer`, `ctx.scene`, `ctx.camera` | `createRenderPipeline()` が生成 | 全3Dモジュール |
| `skyDome`, `skyMat`, `sunLight`, `hemiLight`, `ambientLight` | `ctx.lights` (`{ skyDome, skyMat, sunLight, hemiLight, ambientLight }`) | `createRenderPipeline()` が生成 | `environment.js`, `main.js` |
| `cobbleTex`, `mossyRockTex`, `cliffTex`, `crystalTex` | `ctx.textures` | `createWorldTextures(THREE)` | `environment.js`, `boss_vorhhun.js` |
| `sfx` | `ctx.sfx` | `createSoundFX()` | `input.js`, `combat.js`, `boss_vorhhun.js`, `player.js` |
| `player` | `ctx.player` | `createPlayer(ctx, KNIGHT_CLASS)` | `combat.js`, `boss_vorhhun.js`, `input.js`, `hud.js`, `main.js` |
| `boss` | `ctx.boss` | `createVorhhunBoss(ctx, VORHHUN_BOSS)` | `combat.js`, `player.js`, `hud.js`, `main.js` |
| `clouds`, `motes`（M2以降は草原プロップ＆たいまつ） | `ctx.env` (`{ group, clouds, motes, update(dt, elapsed), setQuality(q), setBarrierState(mode), triggerBarrierPulse(), dispose() }`) | `buildEnvironment(ctx, MOSSY_RUINS_BIOME)` | `main.js`, `combat.js`, `hud.js` |
| `vfxs`, `telegraphs`, `meteors`, `particles`, `crackDecals` | `ctx.vfx` 内部配列 + メソッド経由操作 | `createVfxManager(ctx)` | `combat.js`, `boss_vorhhun.js`, `player.js`, `main.js` |
| `ui`, `floatingNums`, `bannerTimer` | `ctx.hud` (`{ ui, showBanner, updateBanner(dt), updateHUD, flashBtn, spawnDamageNumber, updateFloatingNums(dt), clearFloatingNums, bindToolbarButtons }`) | `createHudController(ctx)` | `combat.js`, `input.js`, `main.js` |
| `keys`, `joy`, `worldCursor`, `lmbMode`, `movePointerDown` | `ctx.input` (`{ keys, joy, worldCursor, getLmbMode, toggleLmbMode, getGroundPoint, clampToArena, getAimDirection, getMoveInputVector, bindEvents }`) | `createInputController(ctx)` | `player.js`, `combat.js`, `main.js` |
| `gameState` | `ctx.gameState` | `'title'` | `main.js`, `combat.js`, `input.js`, `boss_vorhhun.js`, `player.js` |
| `elapsed` | `ctx.elapsed` | `0` | `main.js`, `vfx.js`, `boss_vorhhun.js`, `player.js` |
| `battleTime` | `ctx.battleTime` | `0` | `main.js`, `combat.js` |
| `totalDamageDealt` | `ctx.totalDamageDealt` | `0` | `combat.js` |
| `shakeMag` | `ctx.shakeMag` | `0` | `main.js`, `combat.js`, `vfx.js`, `boss_vorhhun.js` |
| `hitstopTimer` | `ctx.hitstopTimer` | `0` | `main.js`, `combat.js` |
| `quality` | `ctx.quality` | `loadSave().settings.quality`（既定 `'high'`） | `pipeline.js`, `environment.js`, `hud.js` |
| `biomeConfig`, `bossConfig`, `classConfig` | `ctx.biomeConfig`, `ctx.bossConfig`, `ctx.classConfig` | `MOSSY_RUINS_BIOME`, `VORHHUN_BOSS`, `KNIGHT_CLASS` | 全モジュール |

> [!CAUTION]
> `ctx.gameState`, `ctx.elapsed`, `ctx.battleTime`, `ctx.totalDamageDealt`, `ctx.shakeMag`, `ctx.hitstopTimer` はプリミティブ値のため、**絶対にローカル変数へ分割代入して使い回さない**こと。常に `ctx.xxx` で読み書きする。

### 1.2 全モジュール `export` 契約一覧（M0で厳守）

| ファイル | 必須 `export` 関数・定数 |
|---|---|
| `src/config.js` | `ARENA_RADIUS`, `WALK_RADIUS`, `BOSS_BASE_Z`, `VIRTUAL_HEIGHT`, `QUALITY_PRESETS`, `QUALITY_ORDER`, `computeVirtualSize(cssW, cssH, preset)` |
| `src/data/biomes/mossy_ruins.js` | `MOSSY_RUINS_BIOME` |
| `src/data/bosses/vorhhun.js` | `VORHHUN_BOSS` |
| `src/data/classes/knight.js` | `KNIGHT_CLASS` |
| `src/core/storage.js` | `loadSave()`, `saveSettings(partial)` |
| `src/core/audio.js` | `createSoundFX()`（`SoundFX` インスタンスを返す） |
| `src/core/state.js` | `createGameContext(THREE, configs)` |
| `src/graphics/materials.js` | `OUTLINE_LAYER` (`1`), `EMISSIVE_LAYER` (`2`), `addOutline(mesh)`, `addEmissive(mesh)`, `getToonGradient(THREE)`, `createToonMaterial(THREE, options)` |
| `src/graphics/textures.js` | `makeSeededRand(seed)`, `createWorldTextures(THREE)` |
| `src/graphics/pipeline.js` | `createRenderPipeline(THREE, container, qualityKey)` → `{ renderer, scene, camera, lights, render(), resize(), setQuality(key), getVirtualSize() }` |
| `src/world/environment.js` | `buildEnvironment(ctx, biomeConfig)` → `{ group, clouds, motes, update(dt, elapsed), setQuality(key), setBarrierState(mode), triggerBarrierPulse(), dispose() }` |
| `src/world/barrier.js` | （T-08で追加）`createBarrierDome(THREE, cfg)` → `{ mesh, update(dt, elapsed), setState(mode), pulse(), dispose() }` |
| `src/entities/player.js` | `createPlayer(ctx, classConfig)` → `player`, `updatePlayer(ctx, dt)` |
| `src/entities/boss_vorhhun.js` | `createCrystalCluster(THREE, mat, count, scale)`, `createVorhhunBoss(ctx, bossConfig)` → `boss`, `updateArmSegments(boss, hand)`, `startSlam(ctx, handKey, followup)`, `startMeteorRain(ctx)`, `updateBoss(ctx, dt)` |
| `src/combat/vfx.js` | `createVfxManager(ctx)` → `{ createTelegraphRing, spawnCrackDecal, spawnParticles, spawnShockwave, spawnSlashArc, spawnWhirlwindVFX, spawnLightningStrike, spawnMeteor, spawnDustPuffs, spawnVictoryBurst, clearBossTelegraphs, clearCrackDecals, update(dt) }` |
| `src/ui/hud.js` | `createHudController(ctx)` → `{ ui, showBanner, updateBanner(dt), updateHUD, flashBtn, spawnDamageNumber, updateFloatingNums(dt), clearFloatingNums, bindToolbarButtons }` |
| `src/core/input.js` | `createInputController(ctx)` → `{ keys, joy, worldCursor, getLmbMode, toggleLmbMode, getGroundPoint, clampToArena, getAimDirection, getMoveInputVector, bindEvents }` |
| `src/combat/combat.js` | `createCombatSystem(ctx)` → `{ getBossHitTargets, applyDamageToBossTarget, triggerPartBreak, triggerPhaseTwo, triggerSkill, triggerDodge, damagePlayer, resetEntities, startBattle, triggerVictory, triggerDefeat }` |
| `src/main.js` | 起動オーケストレーション、`animate()` ループ、`resize` リスナー（`export` 不要） |

### 1.3 `src/main.js` 初期化順序（依存エラーを防ぐ厳密な順序）

```js
// 1. Three.js 読み込み（失敗時は #error-banner に表示して停止）
// 2. save = loadSave()
// 3. ctx = createGameContext(THREE, { biome: MOSSY_RUINS_BIOME, boss: VORHHUN_BOSS, playerClass: KNIGHT_CLASS, quality })
// 4. ctx.sfx = createSoundFX(); ctx.sfx.enabled = save.settings.soundEnabled;
// 5. ctx.pipeline = createRenderPipeline(THREE, container, ctx.quality);
//    ctx.renderer = ctx.pipeline.renderer; ctx.scene = ctx.pipeline.scene;
//    ctx.camera = ctx.pipeline.camera; ctx.lights = ctx.pipeline.lights;
// 6. ctx.textures = createWorldTextures(THREE);
// 7. ctx.env = buildEnvironment(ctx, ctx.biomeConfig);
// 8. ctx.player = createPlayer(ctx, ctx.classConfig);
// 9. ctx.boss = createVorhhunBoss(ctx, ctx.bossConfig);
// 10. ctx.vfx = createVfxManager(ctx);
// 11. ctx.hud = createHudController(ctx);
// 12. ctx.combat = createCombatSystem(ctx);
// 13. ctx.input = createInputController(ctx);
// 14. ctx.input.bindEvents();
//     ctx.hud.bindToolbarButtons();
// 15. updateArmSegments(ctx.boss, ctx.boss.hands.right);
//     updateArmSegments(ctx.boss, ctx.boss.hands.left);
// 16. animate();
```

---

## 2. Three.js `0.170.0` 検証済み GLSL シェーダー全文（コピー実装用）

### 2.1 `T-04a`: 3段RGB色付きトゥーンLUT＋ステップ化リムライト（`src/graphics/materials.js`）

> [!CAUTION]
> **Three.js `0.170.0` 実測確認済みの落とし穴:**
> 標準の `MeshToonMaterial` は `gradientMap` の **`.r` チャンネルしか読まない**（`vec3(texture2D(gradientMap, coord).r)`）。
> 影に青緑、ハイライトに暖色を乗せるには、下の通り `onBeforeCompile` で `#include <gradientmap_pars_fragment>` を置換し **`.rgb` 読み**にする必要がある。さらに `tex.colorSpace = THREE.SRGBColorSpace` と `customProgramCacheKey` の分離を必ず行うこと。

```js
export const OUTLINE_LAYER = 1;
export const EMISSIVE_LAYER = 2;

export function addOutline(mesh) {
  if (mesh && mesh.layers) mesh.layers.enable(OUTLINE_LAYER);
  return null;
}

export function addEmissive(mesh) {
  if (mesh && mesh.layers) mesh.layers.enable(EMISSIVE_LAYER);
  return null;
}

let cachedToonGradient = null;

export function getToonGradient(THREE) {
  if (cachedToonGradient) return cachedToonGradient;
  // 3-step RGB tinted toon LUT: Cool teal shadow -> Neutral mid -> Warm cream highlight
  const steps = [
    [ 92, 114, 128, 255],
    [186, 190, 186, 255],
    [255, 250, 236, 255],
  ];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    data[i * 4 + 0] = steps[i][0];
    data[i * 4 + 1] = steps[i][1];
    data[i * 4 + 2] = steps[i][2];
    data[i * 4 + 3] = steps[i][3];
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

export function createToonMaterial(THREE, options = {}) {
  const { rimColor = null, rimStrength = 0, ...toonOpts } = options;
  const hasRim = rimColor !== null && rimStrength > 0;
  const mat = new THREE.MeshToonMaterial({
    gradientMap: getToonGradient(THREE),
    ...toonOpts,
  });

  mat.customProgramCacheKey = () => (hasRim ? 'toon_rgb_rim_v1' : 'toon_rgb_v1');
  mat.onBeforeCompile = (shader) => {
    // 1. Enable full RGB tinting from 3-step gradientMap
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <gradientmap_pars_fragment>',
      `
      #ifdef USE_GRADIENTMAP
        uniform sampler2D gradientMap;
      #endif
      vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
        float dotNL = dot( normal, lightDirection );
        vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
        #ifdef USE_GRADIENTMAP
          return texture2D( gradientMap, coord ).rgb;
        #else
          vec2 fw = fwidth( coord ) * 0.5;
          return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
        #endif
      }
      `
    );

    // 2. Optional stepped upper rim light for Knight & Vorhhun
    if (hasRim) {
      shader.uniforms.uRimColor = { value: new THREE.Color(rimColor) };
      shader.uniforms.uRimStrength = { value: rimStrength };
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `
        #include <common>
        uniform vec3 uRimColor;
        uniform float uRimStrength;
        `
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        {
          vec3 rimV = normalize( vViewPosition );
          float rimNdotV = 1.0 - clamp( dot( normalize( normal ), rimV ), 0.0, 1.0 );
          float rimBand = smoothstep( 0.58, 0.76, rimNdotV ) * smoothstep( -0.25, 0.35, normal.y );
          outgoingLight += uRimColor * rimBand * uRimStrength;
        }
        #include <opaque_fragment>
        `
      );
    }
  };
  return mat;
}
```

---

### 2.2 `T-04b`: 選択的2パス・ブルーム（`src/graphics/pipeline.js`）

`emissiveRT`・`bloomPingRT`・`bloomPongRT` はすべてサイズ `bw = Math.max(64, w >> 1)`, `bh = Math.max(64, h >> 1)`、`LinearFilter`、`beautyTexType` で作成する。`emissiveRT` のみ `depthBuffer: true` が必要。

#### Occluder Black Material（裏に隠れた発光物の透け防止）
```js
const blackOccluderMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
```

#### Pass 3（発光抽出）と Pass 4（分離ガウスぼかし）の実行コード
```js
if (bloomEnabled) {
  // Pass 3a: Bake depth of opaque Layer 0 meshes into emissiveRT as pure black
  const prevAutoClear = renderer.autoClear;
  const prevOverride = scene.overrideMaterial;
  const prevFog = scene.fog;
  renderer.getClearColor(savedClearColor);
  const prevAlpha = renderer.getClearAlpha();

  scene.fog = null;
  scene.overrideMaterial = blackOccluderMat;
  camera.layers.set(0);
  renderer.setRenderTarget(emissiveRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);

  // Pass 3b: Draw EMISSIVE_LAYER only with depth test ON, no clear
  renderer.autoClear = false;
  scene.overrideMaterial = null;
  camera.layers.set(EMISSIVE_LAYER);
  renderer.render(scene, camera);

  // Restore
  renderer.autoClear = prevAutoClear;
  scene.fog = prevFog;
  scene.overrideMaterial = prevOverride;
  renderer.setClearColor(savedClearColor, prevAlpha);
  camera.layers.set(0);

  // Pass 4a: Horizontal blur (emissiveRT -> bloomPingRT)
  blurMat.uniforms.tInput.value = emissiveRT.texture;
  blurMat.uniforms.uDirection.value.set(1.35 / bloomW, 0);
  renderer.setRenderTarget(bloomPingRT);
  renderer.render(blurScene, postCam);

  // Pass 4b: Vertical blur (bloomPingRT -> bloomPongRT)
  blurMat.uniforms.tInput.value = bloomPingRT.texture;
  blurMat.uniforms.uDirection.value.set(0, 1.35 / bloomH);
  renderer.setRenderTarget(bloomPongRT);
  renderer.render(blurScene, postCam);
}
```

#### 5-tap ガウスぼかしシェーダー全文（`blurMat`）
```glsl
// vertexShader
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}

// fragmentShader
precision highp float;
uniform sampler2D tInput;
uniform vec2 uDirection;
varying vec2 vUv;

void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
  sum += texture2D(tInput, vUv + uDirection * 1.0).rgb * 0.1945946;
  sum += texture2D(tInput, vUv - uDirection * 1.0).rgb * 0.1945946;
  sum += texture2D(tInput, vUv + uDirection * 2.0).rgb * 0.1216216;
  sum += texture2D(tInput, vUv - uDirection * 2.0).rgb * 0.1216216;
  sum += texture2D(tInput, vUv + uDirection * 3.0).rgb * 0.054054;
  sum += texture2D(tInput, vUv - uDirection * 3.0).rgb * 0.054054;
  sum += texture2D(tInput, vUv + uDirection * 4.0).rgb * 0.016216;
  sum += texture2D(tInput, vUv - uDirection * 4.0).rgb * 0.016216;
  gl_FragColor = vec4(sum, 1.0);
}
```

#### Pass 5（最終合成 `pixelCompositeMat` への追加差分）
- Uniform 追加:
  - `tBloom: { value: bloomPongRT.texture }`
  - `uBloomStrength: { value: 0.72 }`（`low` 時は `0.0`）
- `gl_FragColor = vec4(col, 1.0);` の**直前**に1行追加:
  ```glsl
  if (uBloomStrength > 0.001) {
    col += texture2D(tBloom, vUv).rgb * uBloomStrength;
  }
  ```
  ※ `tBloom` はあえて `snappedUv` ではなく滑らかな `vUv` でサンプルすることで、ドット絵の背景にふんわり優しい光のにじみが乗る（参考動画準拠）。

---

### 2.3 `T-08`: 六角形エネルギー結界ドーム（`src/world/barrier.js`）

```js
export function createBarrierDome(THREE, cfg) {
  const radius = cfg.radius ?? 17.4;
  const geo = new THREE.SphereGeometry(radius, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(cfg.colorHex ?? 0x8ec8ff) },
      uOpacity: { value: 0.28 },
      uReveal: { value: 1.0 },
      uPulse: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uReveal;
      uniform float uPulse;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      float hexEdgeDist(vec2 p) {
        p = abs(p);
        float c = dot(p, normalize(vec2(1.0, 1.7320508)));
        return max(c, p.x);
      }

      float hexGrid(vec2 uv) {
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = 0.5 - hexEdgeDist(gv);
        return 1.0 - smoothstep(0.025, 0.075, d);
      }

      void main() {
        float maxH = 17.4 * uReveal;
        if (vLocalPos.y > maxH) discard;

        float angle = atan(vLocalPos.z, vLocalPos.x);
        vec2 hexUv = vec2(angle * 4.46, vLocalPos.y * 0.42);
        float line = hexGrid(hexUv);

        float groundRim = 1.0 - smoothstep(0.0, 1.6, vLocalPos.y);
        float topFade = 1.0 - smoothstep(8.5, 16.5, vLocalPos.y);
        float southFade = 1.0 - smoothstep(4.5, 13.5, vWorldPos.z) * 0.88;
        float scan = smoothstep(0.92, 1.0, sin(vLocalPos.y * 0.7 - uTime * 2.2) * 0.5 + 0.5);

        float alpha = (line * 0.78 + groundRim * 0.65 + scan * 0.14 + 0.04) * topFade * southFade;
        alpha *= (uOpacity + uPulse * 0.35);
        if (alpha < 0.015) discard;

        vec3 col = mix(uColor, vec3(1.0), line * 0.45 + groundRim * 0.35 + uPulse * 0.3);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.25, 0);
  // IMPORTANT: Enable EMISSIVE_LAYER (2), do NOT call addOutline!
  mesh.layers.enable(2);

  const targetColor = new THREE.Color(cfg.colorHex ?? 0x8ec8ff);
  let targetOpacity = 0.28;
  let targetReveal = 1.0;
  let mode = 'title';

  return {
    mesh,
    setState(nextMode) {
      mode = nextMode;
      if (nextMode === 'title') {
        targetColor.setHex(cfg.colorHex ?? 0x8ec8ff);
        targetOpacity = 0.26;
        targetReveal = 1.0;
        mesh.scale.setScalar(1.0);
        mesh.visible = true;
      } else if (nextMode === 'phase1') {
        targetColor.setHex(cfg.colorHex ?? 0x8ec8ff);
        targetOpacity = 0.42;
        mat.uniforms.uReveal.value = 0.05;
        targetReveal = 1.0;
        mat.uniforms.uPulse.value = 0.8;
        mesh.scale.setScalar(1.0);
        mesh.visible = true;
      } else if (nextMode === 'phase2') {
        targetColor.setHex(cfg.phase2ColorHex ?? 0xc88cff);
        targetOpacity = 0.56;
        mat.uniforms.uPulse.value = 1.0;
      } else if (nextMode === 'victory') {
        targetOpacity = 0.0;
      }
    },
    pulse() {
      mat.uniforms.uPulse.value = Math.min(1.0, mat.uniforms.uPulse.value + 0.65);
    },
    update(dt, elapsed) {
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uColor.value.lerp(targetColor, Math.min(1, dt * 3.0));
      mat.uniforms.uOpacity.value += (targetOpacity - mat.uniforms.uOpacity.value) * Math.min(1, dt * 3.5);
      mat.uniforms.uReveal.value += (targetReveal - mat.uniforms.uReveal.value) * Math.min(1, dt * 2.2);
      mat.uniforms.uPulse.value = Math.max(0, mat.uniforms.uPulse.value - dt * 1.8);
      if (mode === 'victory') {
        mesh.scale.addScalar(dt * 0.45);
        if (mat.uniforms.uOpacity.value < 0.02) mesh.visible = false;
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
```

---

## 3. 3Dプロップ・VFX・モデル改造の厳密な寸法・座標仕様

### 3.1 `T-06`: 草原＋古代石畳祭壇の地形寸法（`src/world/environment.js`）

- **雲海 (`clouds` 58個) と 浮島台座 (`ped1`, `ped2`) は撤去する。**
- **草原ベース床 (`meadowMesh`):**
  - `new THREE.CircleGeometry(76, 48)`、回転 `x = -Math.PI / 2`、座標 `(0, -0.18, -4)`、`receiveShadow = true`
  - マテリアル: `createToonMaterial(THREE, { map: meadowGrassTex, color: 0xffffff })`（`meadowGrassTex.repeat.set(16, 16)`, `wrapS/wrapT = RepeatWrapping`）
- **古代石畳祭壇 (`floorMesh`):**
  - 現行と同じ半径 `ARENA_RADIUS = 16.0`、高さ `0.36` の円盤 `CylinderGeometry(16.0, 16.3, 0.36, 48)`、上面が **`y = 0.0`** になるよう `position.y = -0.18`、`receiveShadow = true`
  - 上面マテリアル: `createToonMaterial(THREE, { map: altarCobbleTex, color: 0xffffff })`
- **祭壇の石縁 (`rimRing`):**
  - `TorusGeometry(16.15, 0.38, 6, 44)`、`rotation.x = Math.PI / 2`、`position.y = -0.05`、`addOutline(rimRing)`
- **背景の外周岩崖 (`cliffs`):**
  - 14個、`angle` は北〜東西側のみ（`Math.cos(angle) <= 0.35`）、距離 `r = 46..64`、`ConeGeometry(5..10, 14..26, 6)`、苔キャップ付き。`addOutline` は付けない（背景になじませる）。

### 3.2 `T-07`: `InstancedMesh` 4種＆たいまつ6本（`src/world/environment.js`）

| 項目 | ジオメトリ＆サイズ | 座標・スケール・除外ルール |
|---|---|---|
| **草の束 (`grassInst`)** | 2枚の `PlaneGeometry(0.78, 0.54)` を Y軸 `0° / 90°` で合成した BufferGeometry。`alphaTest: 0.5`, `side: DoubleSide` | `r = 16.5..48`（均等分布 `Math.sqrt(rand)`）、`y = 0.08`、スケール `0.75..1.35`、Yランダム回転。最大600本 |
| **野花 (`flowerInst`)** | 十字2枚 `PlaneGeometry(0.42, 0.36)`、`alphaTest: 0.5`, `side: DoubleSide`、`setColorAt` で4色（`#ffe055`, `#7ee8ff`, `#ff8fb8`, `#fff7e6`） | `r = 16.8..44`、`y = 0.02`、スケール `0.8..1.25`。最大160本 |
| **小石・苔岩 (`rockInst`)** | `DodecahedronGeometry(0.45, 0)`、`mossyRockTex` | `r = 16.8..50`、`y = -0.02`、スケール `(0.6..1.8, 0.45..1.1, 0.6..1.8)`。最大80個 |
| **松の木 (`pineTrunkInst`, `pineCrownInst`)** | 幹 `CylinderGeometry(0.24, 0.36, 1.7, 6)` (`0x5c3e28`)、葉 3段重ね `ConeGeometry`（下 `r=1.6, h=2.0`, 中 `r=1.25, h=1.8`, 上 `r=0.82, h=1.45`、色 `0x2d6436` / `0x3d7d3e` / `0x539848`） | `r = 21.5..54`、**除外: `z > 9.0 && Math.abs(x) < 16.0`**（南側視界確保）＋ **Vorhhun直後ろ `z < -12 && z > -24 && Math.abs(x) < 9.5`**。最大34本 |
| **たいまつ6本 (`torches`)** | 支柱 `CylinderGeometry(0.14, 0.22, 2.2, 6)` (`addOutline`)、火皿 `CylinderGeometry(0.38, 0.20, 0.32, 6)` (`y=2.25`, `addOutline`)、炎 `OctahedronGeometry(0.32, 0)` (`y=2.62`, `0xffae3a`, `addEmissive`, 輪郭なし)、内炎 `OctahedronGeometry(0.17, 0)` (`y=2.66`, `0xfff3a8`, `addEmissive`)、床光だまり `CircleGeometry(2.6, 20)` (`y=0.04`, 暖色放射グラデ透過, `depthWrite: false`, `AdditiveBlending`) | 固定6角度 `[-2.45, -1.35, -0.58, 0.58, 1.35, 2.45]`、`r = 16.6`（`x = sin(a)*r, z = -cos(a)*r`）。`PointLight(0xffa64d, 3.2, 11, 1.8)` はインデックス `[0, 2, 3, 5]` に4灯（`medium` は `[2, 3]` の2灯、`low` は0灯）。毎フレーム炎の Y スケールを `1.0 + Math.sin(elapsed * 11 + i * 1.7) * 0.18` で揺らす |

### 3.3 `T-09`: VFX 寸法・挙動仕様（`src/combat/vfx.js`）

1. **溶岩亀裂デカール (`spawnCrackDecal(x, z, radius)`):**
   - `PlaneGeometry(radius * 2.3, radius * 2.3)`、`y = 0.045`、`lavaCrackTex`（`NearestFilter`）、`depthWrite: false`、`addEmissive(mesh)`。
   - 寿命 `6.0s`：最初の `1.8s` は `emissive` 層有効＋オレンジ白 (`0xffc86b`)、その後 `1.8s〜6.0s` で `EMISSIVE_LAYER` を解除し暗焦げ色へフェードアウト。
2. **土煙パフ (`spawnDustPuffs(x, z, count = 10, spread = 2.4)`):**
   - `BoxGeometry(0.55, 0.55, 0.55)`、`MeshBasicMaterial({ color: 0xd8caa8, transparent: true, opacity: 0.78, depthWrite: false })`（輪郭・発光なし）。
   - 外周へ `speed = 2.4..5.2`、上へ `vy = 1.2..2.8` で飛び出し、寿命 `0.65s` の間にスケール `0.7 → 1.9` へ膨張しつつ透明化。
3. **四角ドット粒子 (`spawnParticles` 改修):**
   - 従来の `DodecahedronGeometry` を `new THREE.BoxGeometry(0.28, 0.28, 0.28)` に変更（`shard` オプション時も細長い `BoxGeometry(0.18, 0.36, 0.18)`）。
   - `opts.emissive === true` のときは `addEmissive(m)` を呼ぶ（火花・雷・メテオ炎）。
4. **部位破壊／撃破の放射状光柱＋紙吹雪 (`spawnVictoryBurst(x, y, z, big = false)`):**
   - **放射状光柱:** `count = big ? 8 : 6` 枚の `PlaneGeometry(big ? 1.8 : 1.1, big ? 18 : 11)`、`AdditiveBlending`, `depthWrite: false`, `side: DoubleSide`, `addEmissive(beam)`、色 `0xcff6ff` / `0xffe999`。中心から放射状に傾け、寿命 `big ? 1.4s : 0.85s` で回転・拡大しつつフェード。
   - **ドット紙吹雪:** `count = big ? 52 : 24` 個の `BoxGeometry(0.24, 0.24, 0.06)`、色配列 `[0xffe066, 0x70f0ff, 0xffffff, 0xd19aff]`、上方向へ `vy = 7..13` で打ち上げ、重力 `9.0` でひらひら回転落下（寿命 `1.6s`、`depthWrite: false`）。

### 3.4 `T-10`: Vorhhun「歩く山」パーツ＆騎士影・カメラ座標

#### Vorhhun 追加パーツ（`torsoPivot` の子として追加・すべて `addOutline` 付与）
- **肩上の小型松の木（左右各2本＝計4本）:**
  - 左肩 (`side = -1`) と右肩 (`side = +1`) の苔キャップ上：
    - 外側松: ローカル位置 `(side * 5.7, 9.6, -0.5)`、傾き `z = -side * 0.14`、幹 `h=0.9`＋3段円錐（最大半径 `1.05`、合計高さ `2.4`）
    - 内側松: ローカル位置 `(side * 4.3, 9.8, -0.9)`、傾き `z = -side * 0.06`、スケール `0.78`
- **背中の古代遺跡アーチ欠片（3パーツ）:**
  - 左石柱欠片: `BoxGeometry(0.95, 2.5, 0.95)`、ローカル位置 `(-1.55, 10.6, -1.8)`、`rotation.z = 0.08`
  - 右石柱欠片: `BoxGeometry(0.95, 2.0, 0.95)`、ローカル位置 `(1.55, 10.3, -1.8)`、`rotation.z = -0.10`
  - 傾いたまぐさ石（屋根梁）: `BoxGeometry(3.8, 0.65, 1.05)`、ローカル位置 `(-0.15, 11.75, -1.8)`、`rotation.z = -0.12`
- **発光登録 (`addEmissive`):** `coreMesh`, 左右 `eye`, `mouthGlow`, 肩・背中・両手の各クリスタルメッシュ。

#### 騎士追加（`src/entities/player.js`）
- **足元コンタクトシャドウ:** `CircleGeometry(0.92, 18)`、`rotation.x = -Math.PI / 2`、`position.y = 0.03`、`MeshBasicMaterial({ color: 0x0c161e, transparent: true, opacity: 0.46, depthWrite: false })`、`root.add(contactShadow)`。
- **リムライト＆発光:** `steelMat` に `rimColor: 0xfff4d2, rimStrength: 0.30`、`blade`・`tip`・`chestCrest`・`hiltGem` に `addEmissive`（刃は弱め発光 `emissiveIntensity: 0.22` で白飛びさせない）。

#### カメラ定数（`src/main.js`）
- 初期化時の FOV: `window.innerWidth < 768 ? 40 : 38`（`resize` 時にも更新し `camera.updateProjectionMatrix()`）
- `playing` 時:
  - PC (`>= 768px`): `camTargetPos.set(px * 0.48, 22.0, pz * 0.48 + 25.5)`, `camTargetLook.set(px * 0.35, 3.8, pz * 0.35 - 5.2)`
  - スマホ (`< 768px`): `camTargetPos.set(px * 0.48, 23.8, pz * 0.48 + 28.8)`, `camTargetLook.set(px * 0.35, 3.8, pz * 0.35 - 4.6)`

---

## 4. チケット別 機械的チェックリスト（`T-01`〜`T-12`）

すべてのチケットで以下を**共通の検証手順**とする：
1. 静的構文チェック:
   ```bash
   find src -name '*.js' -print0 | xargs -0 -n1 node --check
   ```
   **exit code 0** を確認。
2. 600行上限チェック:
   ```bash
   wc -l index.html styles/hud.css $(find src -name '*.js' | sort)
   ```
   すべての `.js` ファイルが **600行未満** であることを確認。
3. ローカルサーバー確認: `http://127.0.0.1:8765/` は **`Cwd = /home/antigravity/kudonaoyuki/vorhhun-boss-battle`** で配信。
4. ブラウザ実機確認（`browser` サブエージェント, `Model: "flash"`）:
   - PC (`1280×800`) と スマホ縦 (`390×844`) の両方で戦闘開始＋スキル発動し、**JS/WebGL/404エラー 0件**（Google Fonts の外部遮断は除外）。
   - 両方のスクリーンショットを `view_file` で直接目視確認してから完了・コミット。

| チケット | 個別チェック項目（合格条件） |
|---|---|
| **T-01** | `styles/hud.css` 分離完了、`src/config.js`・`src/data/*`・`src/core/audio.js`・`src/core/storage.js`・`src/core/state.js` 作成、すべて `node --check` 通過 |
| **T-02** | `index.html` が `<script type="module" src="./src/main.js">` 構成（~240行）になり、全18モジュールが600行未満。戦闘・スキル1〜4・回避・部位破壊・SE・リザルトが分割前と完全一致 |
| **T-03** | 解像度計算が `1280×800 → 853×533`、`390×844 → 260×563`。右上「画質: 高」ボタンで `高→中→低→高` がエラーなく切替わり `localStorage` に保存される |
| **T-04** | 3段RGBトゥーン（影に青緑味）＋リムライト＋選択的ブルームが動作。空・白い鎧・床が白飛びせず、発光物のみ光る。「画質: 低」でブルームOFF |
| **T-05** | 太陽が左上から照らし右下へ影が落ちる。騎士足元に丸影、Vorhhun胸コア・目・クリスタルがブルーム発光 |
| **T-06** | 雲海が消え、草原＋古代石畳祭壇（金同心円）＋背景岩崖に切り替わる。全プロシージャルテクスチャがドット絵風（`NearestFilter`）。南側視界に遮蔽物なし |
| **T-07** | 草・野花・小石・松が `InstancedMesh` で描画され、たいまつ6本が揺らめき床に光だまりを落とす。`renderer.info.render.calls <= 150`。画質切替でプロップ密度とたいまつ光源数が変化 |
| **T-08** | 戦闘開始で六角結界ドームが下から展開、Phase2で紫へ変化、撃破で消滅。南側フェードにより騎士・床がくっきり見える |
| **T-09** | スラム・メテオで溶岩亀裂デカール＋土煙＋四角ドット粒子が発生。雷撃がブルーム発光。部位破壊・撃破で放射状光柱＋ドット紙吹雪が発生 |
| **T-10** | Vorhhunの両肩にミニ松4本・背中に古代遺跡アーチが乗っている。PC `1280×800` スクショで Vorhhun の頭部・角が上部 `#boss-hud` と被らず完全に見えている |
| **T-11** | HUDが暗色半透明＋シャープ角＋ドットフォント（フォールバック付き）に統一。PC・スマホ縦ともに要素重なり0件 |
| **T-12** | 開始→スキル1〜4→回避→部位破壊→画質切替→リトライを通し検証しエラー0件。`README.md` 更新後 `git push origin main` で GitHub Pages 公開確認 |
