# 02. システム設計書 & 将来拡張データ仕様

本ドキュメントは、**低モデル（軽量AI）でも破綻なく実装・保守できるモジュール構成**と、将来の「複数ボス・複数クラス・町（拠点）・セーブ機能」を見据えたデータ仕様を定義する。

---

## 1. ディレクトリ構成（ゼロビルド ES Modules）

GitHub Pages でビルド不要のまま動作させるため、標準の `<script type="importmap">` と `<script type="module" src="./src/main.js">` のみを使用する。

```text
vorhhun-boss-battle/
├── index.html                      # HTML構造＋Import Mapのみ（~240行）
├── styles/
│   └── hud.css                     # 全UI・オーバーレイ・レスポンシブCSS
├── docs/                           # （承認後コピー）仕様書一式
└── src/
    ├── main.js                     # エントリポイント・メインループ・シーン切替
    ├── config.js                   # ゲーム定数・品質プリセット定義
    ├── core/
    │   ├── state.js                # 共有状態(GameContext)生成・リセット
    │   ├── audio.js                # SoundFX (Web Audio API手続き効果音)
    │   ├── input.js                # キーボード・マウス・タッチ・仮想スティック
    │   └── storage.js              # 将来用: localStorage セーブ/設定保存
    ├── graphics/
    │   ├── materials.js            # 3段トゥーンLUT・リムライト・OUTLINE_LAYER管理
    │   ├── textures.js             # ドット絵風Canvas2Dプロシージャルテクスチャ
    │   └── pipeline.js             # ピクセル3D描画・1px輪郭線・選択的ブルーム
    ├── world/
    │   ├── environment.js          # 舞台ビルダー（BiomeConfig駆動）
    │   └── barrier.js              # ボス戦 六角形エネルギー結界ドーム
    ├── entities/
    │   ├── player.js               # 騎士モデル・アニメーション・移動・回避
    │   └── boss_vorhhun.js         # Vorhhunモデル・両手・AIステートマシン
    ├── combat/
    │   ├── combat.js               # 当たり判定・ダメージ計算・部位破壊・フェーズ2
    │   └── vfx.js                  # 予告円・溶岩亀裂・土煙・ドット粒子・斬撃・雷・光柱
    ├── ui/
    │   └── hud.js                  # HUD更新・ダメージ数値・バナー・画質切替UI
    └── data/
        ├── biomes/
        │   └── mossy_ruins.js      # 草原＋古代石畳祭壇バイオーム定義
        ├── bosses/
        │   └── vorhhun.js          # Vorhhunステータス・攻撃パラメータ定義
        └── classes/
            └── knight.js           # 騎士クラス・4スキル定義
```

> [!IMPORTANT]
> **1ファイルの上限ルール:** すべての `.js` ファイルは **最大600行以内（目安150〜450行）** に収める。これにより、コンテキスト長の小さいモデルでもファイル全文を正確に把握して編集できる。

---

## 2. 現行 `index.html` → 新モジュール完全対応表（M0作業マップ）

現行 [index.html](file:///home/antigravity/kudonaoyuki/vorhhun-boss-battle/index.html)（全4,621行）をM0で分割する際の1対1マッピング。M0では**ロジックや数値を一切変えず移設のみ行う**。

| 現行行範囲 | 現行セクション | 移設先ファイル | 主なエクスポート |
|---|---|---|---|
| L19〜L1068 | `<style>...</style>` | `styles/hud.css` | CSSファイル読み込み (`<link rel="stylesheet" href="./styles/hud.css">`) |
| L1070〜L1290 | HTML DOM本体 | `index.html` | DOM ID はすべて不変 |
| L1306〜L1325 | `ARENA_RADIUS` 等定数・`SKILLS` | `src/config.js`, `src/data/classes/knight.js`, `src/data/bosses/vorhhun.js` | `ARENA_RADIUS`, `WALK_RADIUS`, `BOSS_BASE_Z`, `QUALITY_PRESETS` |
| L1330〜L1575 | `class SoundFX` | `src/core/audio.js` | `createSoundFX()` |
| L1579〜L1614 | `createToonGradient`, `OUTLINE_LAYER`, `addOutline` | `src/graphics/materials.js` | `OUTLINE_LAYER`, `EMISSIVE_LAYER`, `addOutline()`, `createToonMaterial()` |
| L1615〜L1906 | `makeSeededRand`, 4種の `create*Texture` | `src/graphics/textures.js` | `makeSeededRand()`, `createWorldTextures()` |
| L1909〜L2190 | `renderer`, `scene`, `camera`, Pixel 3D pipeline, Sky, Lights | `src/graphics/pipeline.js` | `createRenderPipeline(container)` |
| L2198〜L2342 | `buildEnvironment()` | `src/world/environment.js` | `buildEnvironment(ctx, biomeConfig)` |
| L2346〜L2565 | `buildPlayer()` | `src/entities/player.js` | `createPlayer(ctx, classConfig)`, `updatePlayer(ctx, dt)` |
| L2569〜L2858 | `createCrystalCluster`, `buildBoss`, `updateArmSegments` | `src/entities/boss_vorhhun.js` | `createVorhhunBoss(ctx, bossConfig)`, `updateBoss(ctx, dt)` |
| L2868〜L3154 | Telegraph, Crack, Particles, Shockwave, Slash, Whirlwind, Lightning, Meteor | `src/combat/vfx.js` | `createVfxManager(ctx)` |
| L3162〜L3299 | `spawnDamageNumber`, `ui`, `showBanner`, `updateHUD`, `flashBtn` | `src/ui/hud.js` | `createHudController(ctx)` |
| L3303〜L3524 | Input, Raycast, `clampToArena`, Joystick, Pointer/Key events | `src/core/input.js` | `createInputController(ctx)` |
| L3528〜L3952 | Hit targets, Damage, PartBreak, Phase2, Skills, Dodge, Reset, Victory/Defeat | `src/combat/combat.js` | `createCombatSystem(ctx)` |
| L3956〜L4205 | `startSlam`, `startMeteorRain`, `updateBoss` | `src/entities/boss_vorhhun.js` | `boss.startSlam()`, `boss.startMeteorRain()`, `boss.update(dt)` |
| L4209〜L4411 | `getMoveInputVector`, `updatePlayer` | `src/entities/player.js` | `player.update(dt)` |
| L4415〜L4618 | `animate()`, resize listener | `src/main.js` | メインループ統合 |

---

## 3. モジュール間インターフェース契約（`GameContext`）

暗黙のグローバル変数を廃止し、`src/core/state.js` が生成する単一のオブジェクト `ctx` を各モジュールに渡す。

```js
/**
 * @typedef {Object} GameContext
 * @property {typeof import('three')} THREE
 * @property {import('three').Scene} scene
 * @property {import('three').PerspectiveCamera} camera
 * @property {import('three').WebGLRenderer} renderer
 * @property {RenderPipeline} pipeline       // render(), resize(), setQuality(preset)
 * @property {SoundFX} sfx
 * @property {InputController} input
 * @property {VfxManager} vfx
 * @property {HudController} hud
 * @property {CombatSystem} combat
 * @property {EnvironmentHandle} env         // update(dt, elapsed), setBarrierState(mode), dispose()
 * @property {PlayerEntity} player
 * @property {BossEntity} boss
 * @property {'title'|'playing'|'victory'|'defeat'} gameState
 * @property {'high'|'medium'|'low'} quality
 * @property {number} elapsed
 * @property {number} battleTime
 * @property {number} hitstopTimer
 * @property {number} shakeMag
 * @property {number} totalDamageDealt
 */
```

### モジュール依存方向（循環依存の禁止）

```mermaid
flowchart TD
  Main["src/main.js"]
  Config["src/config.js + src/data/*"]
  Core["src/core/* (state, audio, input, storage)"]
  Gfx["src/graphics/* (materials, textures, pipeline)"]
  World["src/world/* (environment, barrier)"]
  Ent["src/entities/* (player, boss_vorhhun)"]
  Combat["src/combat/* (combat, vfx)"]
  UI["src/ui/hud.js"]

  Main --> Core & Gfx & World & Ent & Combat & UI & Config
  World --> Gfx & Config
  Ent --> Gfx & Config
  Combat --> Gfx & Config
  UI --> Config
  Gfx --> Config
```

**厳守ルール:**
- `graphics/` はゲームロジック（`combat/`, `entities/`, `ui/`）を `import` してはならない。
- `data/` は純粋な定数オブジェクトのみを持ち、`THREE` や DOM を `import` してはならない。
- 動的に生成した Three.js オブジェクト（ジオメトリ・マテリアル・テクスチャ）は、終了時に必ず `dispose()` する。

---

## 4. 将来拡張のためのデータスキーマ（M6+対応）

M0〜M5 の実装ではまず `mossy_ruins` / `vorhhun` / `knight` の1種ずつを用意するが、以下のスキーマに準拠させることで、後から第2ボス・新クラス・町（拠点）を**既存コード改変なし**で追加できる。

### 4.1 バイオーム定義 (`BiomeConfig` — `src/data/biomes/*.js`)

```js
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
    sunPos: [-20, 36, 18],          // 左上後方から照らし、右下へ影を落とす（参考動画準拠）
    hemiSkyColor: 0x86c8e8,
    hemiGroundColor: 0x3f5e56,      // 青緑寄りの影色
    hemiIntensity: 1.05,
    ambientColor: 0xdceae6,
    ambientIntensity: 0.24,
  },
  palette: {
    grassBase: '#528f3d',
    grassLight: '#6db34a',
    grassDark: '#366334',
    stoneBase: '#8c8a80',
    stoneTrim: '#c8a65a',           // 金色の同心円トリム
    dirtPath: '#8f6b47',
  },
  torches: [                        // 祭壇外周のたいまつ座標（6本）
    { angle: -2.45, radius: 16.6 },
    { angle: -1.35, radius: 16.6 },
    { angle: -0.58, radius: 16.6 },
    { angle:  0.58, radius: 16.6 },
    { angle:  1.35, radius: 16.6 },
    { angle:  2.45, radius: 16.6 },
  ],
  barrier: {
    enabled: true,
    radius: 17.4,
    height: 15.5,
    colorHex: 0x8ec8ff,
    phase2ColorHex: 0xc88cff,
  },
};
```

### 4.2 ボス定義 (`BossConfig` — `src/data/bosses/*.js`)

```js
export const VORHHUN_BOSS = {
  id: 'vorhhun',
  subtitle: '古代岩の巨人',
  name: 'VORHHUN',
  biomeId: 'mossy_ruins',
  basePos: [0, 0, -15.6],
  maxHp: 12000,
  phase2Threshold: 0.5,
  partBreakBonusDmg: 800,
  parts: [
    { key: 'right', label: '右手（左腕部）', maxHp: 3200 },
    { key: 'left',  label: '左手（右腕部）', maxHp: 3200 },
  ],
};
```

### 4.3 クラス＆スキル定義 (`ClassConfig` — `src/data/classes/*.js`)

```js
export const KNIGHT_CLASS = {
  id: 'knight',
  name: 'KNIGHT',
  level: 24,
  maxHp: 100,
  maxMp: 100,
  mpRegenPerSec: 5.2,
  normalHitMpGain: 6,
  moveSpeed: 9.2,
  dodgeCd: 1.2,
  skills: [
    { id: 0, key: '1', name: '通常斬撃', mp: 0,  cd: 0.28, type: 'melee_arc' },
    { id: 1, key: '2', name: 'ダッシュ斬', mp: 18, cd: 4.0,  type: 'dash_slash' },
    { id: 2, key: '3', name: '回転斬り', mp: 25, cd: 6.0,  type: 'whirlwind' },
    { id: 3, key: '4', name: '雷撃',     mp: 35, cd: 9.0,  type: 'ranged_aoe' },
  ],
};
```

### 4.4 将来のシーン切替インターフェース（町 ⇄ ボス戦）

M6以降で「拠点の町（Town）」を追加する際は、以下の統一インターフェースでシーンを切り替える。

```js
/**
 * @typedef {Object} SceneController
 * @property {string} id                 // 'boss_battle' | 'town'
 * @property {(ctx: GameContext) => void} enter
 * @property {(ctx: GameContext, dt: number) => void} update
 * @property {(ctx: GameContext) => void} exit   // 必ず scene からメッシュ除去＋dispose
 */
```

### 4.5 セーブ＆設定保存 (`src/core/storage.js`)

`localStorage` キー: `'runehunters_save_v1'`（無料・サーバー不要・破損時は初期値へフォールバック）。

```json
{
  "version": 1,
  "settings": {
    "quality": "auto",
    "soundEnabled": true,
    "lmbMode": "attack"
  },
  "progress": {
    "selectedClass": "knight",
    "clearedBosses": {},
    "bestTimes": {}
  }
}
```

---

## 5. 低モデル実装ルール（Guardrails）

AI（軽量モデルを含む）が実装するときは、以下のルールを**例外なく**遵守すること。

1. **1タスク＝1チケット厳守:** 仕様書 `03` に定義されたチケット番号（`T-01`〜`T-12`）を1つずつ実装・検証し、複数チケットを混ぜない。
2. **ビルドツール導入禁止:** `webpack` / `vite` / `npm install` / TypeScript 変換を導入しない。素のブラウザ ES Modules のみ使用。
3. **不変定数の保護:** `ARENA_RADIUS (16.0)`, `WALK_RADIUS (14.6)`, `BOSS_BASE_Z (-15.6)`, HP/MP/ダメージ/CD値は M0〜M5 で変更しない。
4. **3D描画の必須ルール:**
   - すべての半透明メッシュ（予告円・リング・粒子・土煙・結界ドーム・炎・足元影・亀裂デカール）に必ず `depthWrite: false` を設定する。
   - 輪郭線を出すべき不透明メッシュ（騎士・ボス・手・柱・たいまつ本体・遺跡・メテオ岩）は必ず `addOutline(mesh)` を呼ぶ。
   - 逆に、地面・草花・小石・たいまつの炎・半透明VFX・結界ドームには `addOutline` を**呼ばない**。
   - 毎フレーム呼ばれるレンダー関数は必ず `ctx.pipeline.render()` を使う（**ヒットストップ分岐内も含む**）。
   - ドット絵風プロシージャルテクスチャは必ず `minFilter = THREE.NearestFilter`, `magFilter = THREE.NearestFilter`, `generateMipmaps = false` に設定する。
5. **WebGL2 / モバイル安全ルール:**
   - `HalfFloatType` は `EXT_color_buffer_half_float` または `EXT_color_buffer_float` の有無を確認し、非対応時は `UnsignedByteType` にフォールバックする。
   - 同一形状の環境プロップ（草・花・小石・松の木）は必ず `THREE.InstancedMesh` を使い、個別 `Mesh` を100個以上 `scene.add` しない。
6. **完了前の必須検証:**
   - 各チケット完了後、ローカルサーバー（`http://127.0.0.1:8765/`）で **PC (`1280×800`) とスマホ縦 (`390×844`)** の両方をブラウザで確認し、アプリ由来エラー **0件**＋スクリーンショット目視チェックを通すこと。
