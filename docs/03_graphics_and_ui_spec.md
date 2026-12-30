# 03. グラフィック・演出・UI 詳細実装仕様書 & 実装チケット

> [!IMPORTANT]
> **改定履歴（v2：美麗HD＋FXAA・自前手描きJPGテクスチャ・和洋折衷霊域）**
> - 画質プリセットを **`hd`（美麗HD・既定） / `pixel`（精細ドット） / `low`（軽量）** へ変更。`hd` はネイティブ解像度（`dprCap: 1.5`, `maxDim: 1440`）＋`LinearFilter`＋**FXAA**＋明示的 `toSRGB()` 変換＋繊細1pxインク線（`alpha: 0.72`）。
> - 自前手描きテクスチャを `assets/textures/`（`altar_top.jpg` 1024px, `meadow_tile.jpg` 512px, `mossy_rock.jpg` 512px）として同梱し、外部依存ゼロで美麗な質感を実現する。
> - 舞台を **和洋折衷の霊域**（石畳祭壇＋苔草原＋石碑6本＋石灯籠6本＋老松/桜/紅葉＋舞い散る桜花弁＋六角形エネルギー結界ドーム）へ刷新し、騎士・侍・忍者のどのクラスも映える設計とする。
> - **HD-2 追加事項:** 主要ターゲットを **スマホ横持ち（`844×390`）＋PC（`1280×800` / `1920×1080`）** とし、動的 `imageRendering` 切替・`lava_crack.png`（冷えて黒化する溶岩亀裂）・`knight_portrait.jpg`・Vorhhun造形分離（`src/entities/boss_vorhhun_mesh.js`）・騎士造形刷新・多房桜/紅葉・繊細六角結界・土煙/光柱紙吹雪VFXを実装。
> - **HD-3 追加事項:** 騎士/侍/忍者の3クラス3Dモデル（`src/entities/player_mesh.js`）・専用スキルVFX＆3D投擲物（`src/combat/vfx_skills.js`）・手描きポートレート3種＆アイコン13種（`assets/ui/icons/`）・黒漆×金蒔絵HUD・タイトル画面クラス選択＆リザルトからのクラス変更導線を追加。

本ドキュメントは、**軽量モデルでも推測ゼロで実装できるレベル**で、すべての数値・シェーダー・配置ルール・受入条件を定義する。

---

## 1. 仮想解像度（綺麗めピクセル3D）＆画質プリセット仕様

現行の `VIRTUAL_HEIGHT = 360` ではスマホ縦画面（`390×844`）で横幅が `166px` しかなく粗く見えた。
**短辺ベース＋CSSピクセル倍率方式** に改め、PCでもスマホでも正方形（1:1）の綺麗なピクセル密度を実現する。

### 1.1 画質プリセット定数（`src/config.js`）

| キー | 表示名 | `cssPixelSize` | `maxShort` | `maxLong` | `minShort` | ブルーム | 影解像度 | たいまつ実光源 | 草/花/小石/松 (Instanced) |
|---|---|---:|---:|---:|---:|---|---|---:|---|
| `high` | **画質: 高**（既定） | `1.5` | `540` | `960` | `250` | ON | `2048` | 4灯 | `600 / 160 / 80 / 34` |
| `medium` | **画質: 中** | `2.0` | `400` | `720` | `200` | ON | `1024` | 2灯 | `300 / 80 / 45 / 22` |
| `low` | **画質: 低** | `2.5` | `320` | `580` | `160` | OFF | `512` | 0灯（床光のみ） | `120 / 40 / 20 / 12` |

### 1.2 仮想解像度計算式（完全固定）

```js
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
```

### 1.3 実機での出力解像度比較（`high` 既定）

| 端末例 | CSSサイズ | 現行（360p固定） | **新仕様（`high`）** | 改善効果 |
|---|---|---|---|---|
| PC FHD | `1920×1080` | `640×360` | **`960×540`**（ちょうど2倍拡大） | モアレ減・極めてクリア |
| PC 標準 | `1280×800` | `576×360` | **`853×533`** | 1.48倍緻密 |
| スマホ縦 | `390×844` | `166×360` | **`260×563`** | 横幅1.57倍・騎士とボスがくっきり |

---

## 2. レンダーパイプライン（1px輪郭線＋選択的2パス・ブルーム）

外部の `EffectComposer` / `UnrealBloomPass` は使わず、Three.js 本体の `WebGLRenderTarget` と専用シェーダーだけで完結させる（CDN依存追加なし・モバイル高速・空や白い鎧が白飛びしない）。

### 2.1 レイヤー規約（`src/graphics/materials.js`）

| レイヤー番号 | 定数名 | 用途 | 対象オブジェクト |
|---:|---|---|---|
| `0` | 既定 | 通常ビュー描画 | シーン上の全オブジェクト |
| `1` | `OUTLINE_LAYER` | 1ドット輪郭線＋ベベル | 騎士（全部品）・Vorhhun（全部品）・石柱・たいまつ支柱・祭壇縁・メテオ岩・背中の松と遺跡 |
| `2` | `EMISSIVE_LAYER` | 選択的ブルーム対象 | たいまつの炎・石柱クリスタル・Vorhhunの目/胸コア/手のクリスタル・溶岩亀裂・雷撃・結界ドーム・光柱 |

> [!CAUTION]
> **輪郭線を付けてはいけないもの:** 地面・草原・草花・小石・雲・たいまつの炎・半透明VFX・予告円・結界ドーム。

### 2.2 毎フレームの描画パス（`src/graphics/pipeline.js`）

```mermaid
flowchart LR
  P1["Pass 1: Beauty\n(Layer 0 → beautyRT w×h)"]
  P2["Pass 2: Outline\n(Layer 1 + MeshNormalMat → outlineRT w×h)"]
  P3["Pass 3: Emissive\n(Layer 2 → emissiveRT w/2×h/2)"]
  P4["Pass 4: Blur H/V\n(5-tap Gaussian → bloomRT w/2×h/2)"]
  P5["Pass 5: Composite\n(Nearest拡大 + 1px輪郭 + Bloom加算 + sRGB)"]

  P1 --> P5
  P2 --> P5
  P3 --> P4 --> P5
```

- **1px輪郭線シェーダー:** 現行（コミット `7e26af1`）の深度線形化＋4近傍サンプリング＋`distFade` ロジックを**そのまま維持**する。
  - `uOutlineColorSRGB = vec3(0.09, 0.08, 0.13)`（やや青紫寄りの濃炭色で草原・石と馴染む）
  - `uOutlineAlpha = 0.80`、`uBevelStrength = 0.14`
- **選択的ブルーム合成（Pass 3〜5）:**
  - `quality === 'low'` のときは Pass 3〜4 をスキップし、`uBloomStrength = 0.0`。
  - `high` / `medium` のときは `emissiveRT`（サイズ `Math.max(64, w >> 1) × Math.max(64, h >> 1)`、`LinearFilter`）に Layer 2 のみ描画する際、**Depthテストを有効にするため Pass 1 の深度をコピーするか、代替として全不透明物を黒(`0x000000`)で深度先行描画してから Layer 2 を描く**。
    - **推奨実装（WebGL2標準・ミスゼロ）:** Pass 3 では `camera.layers.set(0)` で黒の `MeshBasicMaterial({ color: 0x000000 })` を `overrideMaterial` にして `emissiveRT` に深度のみ焼き（カラー黒）、続けて `autoClear = false` で `camera.layers.set(EMISSIVE_LAYER)`・`overrideMaterial = null` として発光物だけ上書き描画する。これにより「柱やボスの裏に隠れた発光物が透けて光るバグ」を完全に防げる。
  - **5-tap 分離ガウスぼかし:** ウェイト `[0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216]`、ステップ幅 `1.35 * texel` で横→縦の2パス。
  - **最終合成:** Pass 5 で `#include <tonemapping_fragment>` の**直前**に `col += texture2D(tBloom, vUv).rgb * uBloomStrength;`（`uBloomStrength = 0.72`）を加算する。

---

## 3. 色・ライティング・トゥーンシェーディング仕様

### 3.1 3段トゥーンLUT（`src/graphics/materials.js`）

現行の4段 `[78, 146, 208, 255]` から、参考動画準拠の **くっきり3段（影は青緑寄り、ハイライトは暖色寄り）** へ変更する。

```js
// 3-step RGB tinted toon gradient (Cool shadow -> Neutral mid -> Warm highlight)
const steps = [
  [ 88, 108, 122, 255], // 影: わずかに青緑寄り
  [184, 188, 184, 255], // 中間: ニュートラル
  [255, 250, 236, 255], // 明部: 暖かいクリーム色
];
```
- フィルタは必ず `NearestFilter`、`generateMipmaps = false`。

### 3.2 リムライト（騎士・Vorhhun専用オプション）

`createToonMaterial({ ..., rimColor: 0xfff3c8, rimStrength: 0.28 })` を用意し、`material.onBeforeCompile` の `#include <dithering_fragment>` 直前でビュー空間法線 `normal` と視線 `normalize(vViewPosition)` からステップ化されたリム光を加算する。

```glsl
float rim = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
float rimBand = smoothstep(0.62, 0.78, rim) * step(0.15, normal.y + 0.35);
gl_FragColor.rgb += uRimColor * rimBand * uRimStrength;
```

### 3.3 ライティング配置（`MOSSY_RUINS_BIOME`）

| ライト | 色 | 強度 | 位置・設定 | 狙い |
|---|---|---:|---|---|
| **太陽 (`DirectionalLight`)** | `0xfff0cc` | `1.95` | `(-20, 36, 18)` | 参考動画と同じ「左上から照らし右下へ斜め影」 |
| **半球 (`HemisphereLight`)** | 空 `0x86c8e8` / 地 `0x3f5e56` | `1.05` | — | 影側を濁らせず青緑の空気感を乗せる |
| **環境 (`AmbientLight`)** | `0xdceae6` | `0.24` | — | 暗部潰れ防止 |
| **たいまつ (`PointLight`)** | `0xffa64d` | `3.2` (距離 `11`, decay `1.8`) | 祭壇外周6本中、画質に応じ最大4灯 | 地面に暖かい光だまり（サイン波で微小ゆらぎ） |
| **キャラ足元影** | 濃紺黒 `rgba(14,22,28,0.48)` | — | 騎士直下 `y = 0.03`、`CircleGeometry(0.95, 16)` | 接地感と立体感（`depthWrite: false`） |

---

## 4. ハイブリッド舞台仕様（草原＋石畳の古代祭壇＋六角結界ドーム）

### 4.1 空間ゾーニング（座標系は現行と完全互換）

```mermaid
flowchart LR
  Z1["Zone A: 戦闘祭壇\nr = 0 〜 16.0\n古代石畳＋金色同心円＋苔"]
  Z2["Zone B: 祭壇外縁\nr = 16.0 〜 18.2\n低石縁・石柱6本・たいまつ6本・結界ドーム r=17.4"]
  Z3["Zone C: 苔むした草原\nr = 16.5 〜 58.0\n草原・土の小道・草の束・野花・小石・松の木・溶岩亀裂"]
  Z4["Zone D: 外周の岩崖\nr = 46 〜 72（北・東・西のみ）\n背景フレーム（南側は視界確保のため開ける）"]

  Z1 --- Z2 --- Z3 --- Z4
```

**南側カメラ視界の絶対ルール:**
- カメラは南（`+Z`）側から北（`-Z`）の Vorhhun を見下ろす。
- したがって **`z > 11.5 && Math.abs(x) < 15.0` の範囲には、背の高い木・柱・岩を一切置かない**（草の束・低い野花・小石のみ可）。

### 4.2 ドット絵風プロシージャルテクスチャ（`src/graphics/textures.js`）

すべての環境テクスチャは **オフスクリーン低解像度 Canvas** に描き、`NearestFilter` + `generateMipmaps = false` + `SRGBColorSpace` でピクセルアート感を統一する。

| テクスチャ | 論理グリッド | 表現内容 |
|---|---:|---|
| `altarCobbleTex` | `128×128`（2px単位のドット塗り） | 暖灰〜青灰の放射状石畳ブロック、目地に暗い苔、半径 `0.38 / 0.68 / 0.92` に**くすんだ金色 (`#c8a65a`) の同心円ルーンリング** |
| `meadowGrassTex` | `64×64`（リピート `12×12`） | `#528f3d` ベースに `#6db34a` / `#3e7335` / `#8f6b47` の有機的なドット斑点（土と草の自然な混ざり） |
| `mossyRockTex` | `64×64` | 暗い岩面＋エッジのハイライトドット＋上部に苔パッチ |
| `barkTex` / `pineTex` | `32×32` | 縦筋ドット樹皮、濃い針葉ドット |
| `lavaCrackTex` | `64×64` | 黒焦げ縁＋オレンジ (`#ff7a22`)〜黄白 (`#ffe478`) のギザギザ亀裂（透過背景） |

### 4.3 `InstancedMesh` 環境プロップ配置仕様（`src/world/environment.js`）

- 決定論的乱数 `makeSeededRand(seed)` を使い、毎回同じ美しいレイアウトになるようにする。
- 全プロップは起動時に `high` 用の最大数で確保し、画質切替時は **`instancedMesh.count = preset.counts.xxx`** を書き換えるだけで即時反映（再生成不要）。

| プロップ | ジオメトリ | 配置範囲 | 除外条件 | `addOutline` |
|---|---|---|---|---|
| **草の束** | 十字交差2枚 `PlaneGeometry(0.75, 0.55)`（透過ピクセル草テクスチャ、`alphaTest: 0.5`） | `r = 16.4..48` | 祭壇内 (`r < 16.4`) | **なし** |
| **野花** | 小さな十字花弁（黄 `#ffe055` / 水色 `#7ee8ff` / 桃 `#ff8fb8` / 白 `#fff7e6`） | `r = 16.6..44` | 祭壇内 | **なし** |
| **小石・苔岩** | `DodecahedronGeometry(0.45, 0)`（スケール `0.5〜1.8`） | `r = 16.6..50` | 祭壇内 | **なし** |
| **松の木（Oromu風）** | 3段重ね `ConeGeometry`（濃緑→中緑→明緑）＋茶色幹（2つの `InstancedMesh`） | `r = 21..56` | 南側カメラ帯 (`z > 9 && |x| < 16`) | **なし**（陰影で分離） |
| **祭壇の石柱** | 現行6〜8本（角ベース＋柱＋苔帽＋光る青クリスタル） | `r = 15.8` | `z > 10.5` | 柱・苔・クリスタルに**あり**（クリスタルは `EMISSIVE_LAYER` も付与） |
| **たいまつ** | 木/石の燭台＋炎（`OctahedronGeometry`×2、`EMISSIVE_LAYER`）＋床の暖色光だまり円 | `r = 16.6`（6本） | なし（固定角度） | 燭台のみ**あり** |
| **背景溶岩亀裂** | 地面スレスレのデカール `PlaneGeometry`（`EMISSIVE_LAYER`、脈動） | Vorhhun足元付近 (`z = -18..-26`) | 祭壇内 | **なし** |

### 4.4 ボス戦 六角形エネルギー結界ドーム（`src/world/barrier.js`）

参考動画 `00:23`（World bosses）の六角形結界を、**プレイヤーの視界を絶対に邪魔しない形**で実装する。

- **ジオメトリ:** `new THREE.SphereGeometry(17.4, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)`、中心 `(0, -0.3, 0)`。
- **マテリアル設定:** `transparent: true`, `depthWrite: false`, `side: THREE.DoubleSide`, `blending: THREE.AdditiveBlending`。`EMISSIVE_LAYER` にも登録し、エッジだけがふんわりブルームする。
- **GLSL シェーダー要件:**
  - 球面座標 `(atan(vLocalPos.z, vLocalPos.x), vLocalPos.y)` から手続き的ヘックス距離関数 `hexDist(uv)` を計算し、六角形グリッドの細い白〜水色ラインを描画。
  - **南側（カメラ側）フェード必須:** `float camFade = 1.0 - smoothstep(4.0, 14.0, vWorldPos.z);`（画面手前側を自然に薄くし、騎士と床の視認性を100%保つ）。
  - **上端＆下端フェード:** 地面との接地ライン (`y = 0..0.9`) を明るく光らせ、ドーム頂点付近は柔らかく消す。
  - **時間アニメーション:** ゆっくりした水平スキャン波＋攻撃時リップル（`uPulse` uniform）。
- **ステート連動:**
  - `title`: `uOpacity = 0.28`, `uColor = #8ec8ff`
  - `playing` (Phase 1): 開始0.8秒で下から立ち上がり、`uOpacity = 0.42`
  - `playing` (Phase 2 覚醒): `uColor` を `#c88cff`（ラベンダー紫）へ補間、`uOpacity = 0.58`
  - `victory`: 0.7秒かけて拡大しながら消滅

---

## 5. VFX刷新仕様（`src/combat/vfx.js`）

すべての新規・改修 VFX に **`depthWrite: false`** を徹底する。

| 演出 | 改修内容 | 発光 (`EMISSIVE_LAYER`) |
|---|---|---|
| **グラウンドスラム着弾** | `lavaCrackTex` を使った**光る溶岩亀裂デカール**（最初の1.5秒はオレンジ発光→徐々に焦げ跡へ冷却して6秒で消滅）＋周囲へ転がる**四角い土煙パフ**（8〜12個、ベージュ `#d6c8a8`、上方向へ膨張しながらフェード） | 亀裂コアのみ ON |
| **メテオ着弾** | 従来の12面体粒子を**四角ドット粒子 (`BoxGeometry(0.28, 0.28, 0.28)`)** に変更＋溶岩亀裂デカール＋オレンジ衝撃波 | 火花粒子 ON |
| **通常／ダッシュ／回転斬り** | 斬撃アークは視認性を維持しつつ、ヒット時に**四角い火花ドット粒子**を6〜10個飛ばす | ヒット火花 ON |
| **雷撃（スキル4）** | 稲妻チューブと地面ルーン陣を `EMISSIVE_LAYER` に追加し、強いシアン〜白金のブルームを発生 | ON |
| **部位破壊／ボス撃破** | 参考動画 `00:25` 準拠の **放射状の光柱（6〜8枚の半透明 `PlaneGeometry` 光線が中心から扇状に回転・膨張）＋四角いドット紙吹雪粒子（40〜60個、金/水色/白/紫）** を発生 | 光柱 ON |

---

## 6. ボス（Vorhhun）＆騎士ディテール・カメラ修正仕様

### 6.1 Vorhhun「歩く山」化（`src/entities/boss_vorhhun.js`）

現行の岩の巨人モデルをベースに、参考動画の「Oromu（歩く山）」のエッセンスを加える（当たり判定・腕の動きは完全維持）：
- **両肩の苔キャップ上:** 小型の3段松の木を左右に計4本追加（高さ `1.8〜2.6`、すべて `addOutline` 付与）。
- **背中上部:** 壊れた古代石柱・石アーチの欠片（2〜3個、`addOutline` 付与）＋苔の塊を追加し、背負った遺跡感を演出。
- **胸コア・両目・肩クリスタル・手のクリスタル:** すべて `EMISSIVE_LAYER` にも登録し、選択的ブルームで際立たせる。

### 6.2 騎士の視認性強化（`src/entities/player.js`）

- 鎧の銀色 (`0xe2edf8`) に弱いリムライト (`rimStrength: 0.30`)、マントを鮮やかな深紅 (`0xe0283c`)、剣の刃と胸のルーン宝石に `EMISSIVE_LAYER` を軽く付与。
- 足元に丸いコンタクトシャドウ（`y = 0.03`, 半径 `0.95`）を追加。

### 6.3 カメラ調整（PC頭部見切れ解消 — `src/main.js`）

| 画面幅 | `fov` | `camTargetPos` | `camTargetLook` | 効果 |
|---|---:|---|---|---|
| **PC (`>= 768px`)** | **`38`** | `(px*0.48, 22.0, pz*0.48 + 25.5)` | `(px*0.35, 3.8, pz*0.35 - 5.2)` | 望遠寄りで参考動画のパースに近づき、**Vorhhunの頭部・角が上部 `#boss-hud` の下に完全収まる** |
| **スマホ縦 (`< 768px`)** | **`40`** | `(px*0.48, 23.8, pz*0.48 + 28.8)` | `(px*0.35, 3.8, pz*0.35 - 4.6)` | 騎士・両手・予告円・草原外周がバランスよく収まる |

---

## 7. HUD刷新＆画質切替UI仕様（`styles/hud.css`, `src/ui/hud.js`）

- **デザイン統一（Rune Hunters準拠）:**
  - 背景：`rgba(16, 19, 26, 0.80)`（引き締まった暗色半透明）
  - 枠線：`1.5px solid rgba(214, 180, 112, 0.60)`＋内側に細いダークライン、`border-radius: 4px`（ドット3Dと調和するシャープな角）
  - フォント：Google Fonts `DotGothic16` を追加読み込みし、見出し・数値・ラベルに適用（`font-family: 'DotGothic16', 'Noto Sans JP', sans-serif;` — ブロックされても即座にシステム日本語フォントへフォールバック）
- **画質切替ボタン追加:**
  - `#top-controls .toolbar-row` に `<button id="btn-quality" class="ctrl-btn" type="button">画質: 高</button>` を追加。
  - タップごとに `high → medium → low → high` を循環し、`ctx.pipeline.setQuality(q)` と `ctx.env.setQuality(q)` を即座に反映、`localStorage` に保存する。
- **スマホレイアウト維持:**
  - `#boss-hud` のモバイル配置（`top: 82px`）と左下スティック／右下スキルバーの安全余白を維持し、重なりゼロを保つ。

---

## 8. 低モデル向け 実装チケット一覧（順番に1つずつ実行）

各チケットは **1ターンで完結する独立単位**。前のチケットの受入条件を満たしてから次へ進む。

| チケット | マイルストーン | 編集・作成ファイル | 作業内容（要約） | 受入条件（Acceptance Criteria） |
|---|---|---|---|---|
| **T-01** | M0 | `index.html`, `styles/hud.css`, `src/config.js`, `src/data/*`, `src/core/audio.js`, `src/core/storage.js` | CSS外出し＋定数・データ定義・Audio・Storage の分離 | 動作・見た目が現行と完全一致。エラー0件 |
| **T-02** | M0 | `src/graphics/*`, `src/world/environment.js`, `src/entities/*`, `src/combat/*`, `src/ui/hud.js`, `src/core/*`, `src/main.js` | 残りの全ロジックを ES Modules 化、`index.html` は ~240行に整理 | PC/スマホで戦闘・部位破壊・スキル・SE・リザルトが完全動作。エラー0件。全ファイル600行未満 |
| **T-03** | M1 | `src/config.js`, `src/graphics/pipeline.js`, `src/ui/hud.js`, `index.html` | 綺麗め仮想解像度（`high/medium/low`）＋`画質`ボタン追加 | `1280×800` で `853×533`、`390×844` で `260×563`、画質切替がエラーなく動作 |
| **T-04** | M1 | `src/graphics/materials.js`, `src/graphics/pipeline.js` | 3段色付きトゥーンLUT＋リムライト＋`EMISSIVE_LAYER` 選択的2パスブルーム実装 | 発光物のみふんわり光り、空や白い鎧は白飛びしない。`low` でブルームOFF |
| **T-05** | M1 | `src/world/environment.js`, `src/entities/player.js`, `src/entities/boss_vorhhun.js` | 太陽左上配置＋青緑半球光＋騎士足元丸影＋発光パーツへ `EMISSIVE_LAYER` 登録 | 影が右下方向へ落ち、クリスタル・胸コア・目が光る |
| **T-06** | M2 | `src/graphics/textures.js`, `src/world/environment.js`, `src/data/biomes/mossy_ruins.js` | 雲海を廃止し、ドット絵風テクスチャ＋古代石畳祭壇（金同心円）＋苔むした草原＋外周岩崖を構築 | 戦闘半径 `16.0` 維持、南側視界がクリア、全テクスチャ `NearestFilter` |
| **T-07** | M2 | `src/world/environment.js` | `InstancedMesh` で草の束・野花・小石・松の木＋祭壇外周のたいまつ6本（光だまり＋炎＋PointLight）を配置 | ドローコール150以下、画質切替で本数変化、南側カメラ遮蔽なし |
| **T-08** | M2 | `src/world/barrier.js`, `src/world/environment.js`, `src/combat/combat.js` | 六角形エネルギー結界ドーム実装（開始演出・Phase2紫変化・撃破消滅・南側フェード） | 結界がプレイヤー視界を邪魔せず、エッジがブルーム発光する |
| **T-09** | M3 | `src/combat/vfx.js`, `src/graphics/textures.js` | 溶岩亀裂デカール・土煙パフ・四角ドット粒子・雷ブルーム・部位破壊＆撃破の光柱＋紙吹雪を実装 | 全VFX `depthWrite: false`、部位破壊・撃破時に光柱と紙吹雪が発動 |
| **T-10** | M4 | `src/entities/boss_vorhhun.js`, `src/entities/player.js`, `src/main.js` | Vorhhun背中の松＆古代遺跡追加、騎士色味＆リム強化、PC/スマホカメラFOV・角度修正 | PC `1280×800` で Vorhhun の頭部全体が `#boss-hud` の下に見える |
| **T-11** | M5 | `styles/hud.css`, `index.html`, `src/ui/hud.js` | HUDを暗色半透明＋シャープ枠＋ドットフォントへ刷新 | PC・スマホともにHUD重なりゼロ、Google Fonts遮断時でも崩れない |
| **T-12** | M5 | 全体確認＋`README.md` | PC/スマホ通しプレイ検証（勝利・敗北・リトライ・画質切替）＋GitHub Pages反映 | コンソールエラー0件、スマホ実機URLで快適にプレイ可能 |

> [!TIP]
> **進め方の提案:** この仕様書3点をリポジトリの `docs/` に保存したうえで、まず **M0（T-01〜T-02：モジュール分割）** と **M1（T-03〜T-05：綺麗め解像度＋色・光・ブルーム）** まで仕上げると、すぐにスマホで「綺麗めのピクセル3D＋光る演出」を体感できます。
