// Hybrid HD / Pixel 3D rendering pipeline: thin 1px ink outlines, selective 2-pass bloom, explicit sRGB & FXAA
import { OUTLINE_LAYER, EMISSIVE_LAYER } from './materials.js';
import { QUALITY_PRESETS, computeVirtualSize } from '../config.js';

export function createRenderPipeline(THREE, container, initialQuality = 'hd') {
  let preset = QUALITY_PRESETS[initialQuality] || QUALITY_PRESETS.hd;
  let quality = preset.key;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.imageRendering = preset.mode === 'pixel' ? 'pixelated' : 'auto';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xb9d6c8, 46, 126);

  function computeCameraFov(w, h) {
    if (w < 768 && h > w) return 44; // Portrait mobile
    if (w > h && h <= 520) return 42; // Landscape mobile
    return 40; // PC / tablet landscape
  }

  const initialFov = computeCameraFov(window.innerWidth, window.innerHeight);
  const camera = new THREE.PerspectiveCamera(initialFov, window.innerWidth / window.innerHeight, 0.5, 320);
  camera.position.set(0, 23.0, 30.2);
  camera.lookAt(0, 4.8, -5.2);

  // =========================================================================
  // RENDER TARGETS (Beauty + Outline + Half-res Bloom + sRGB FXAA)
  // =========================================================================
  const supportsHalfFloatRT =
    renderer.capabilities.isWebGL2 &&
    (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
  const beautyTexType = supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

  const initVirt = computeVirtualSize(window.innerWidth, window.innerHeight, preset);
  let bloomW = Math.max(64, initVirt.w >> 1);
  let bloomH = Math.max(64, initVirt.h >> 1);

  function createSceneRT(w, h, type, filter) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      minFilter: filter,
      magFilter: filter,
      type,
      depthBuffer: true,
      stencilBuffer: false,
    });
    rt.texture.generateMipmaps = false;
    rt.depthTexture = new THREE.DepthTexture(w, h);
    rt.depthTexture.minFilter = THREE.NearestFilter;
    rt.depthTexture.magFilter = THREE.NearestFilter;
    return rt;
  }

  function createColorRT(w, h, type, depthBuffer) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type,
      depthBuffer,
      stencilBuffer: false,
    });
    rt.texture.generateMipmaps = false;
    return rt;
  }

  const beautyFilter = preset.mode === 'pixel' ? THREE.NearestFilter : THREE.LinearFilter;
  const beautyRT = createSceneRT(initVirt.w, initVirt.h, beautyTexType, beautyFilter);
  const outlineRT = createSceneRT(initVirt.w, initVirt.h, THREE.UnsignedByteType, THREE.NearestFilter);
  const emissiveRT = createColorRT(bloomW, bloomH, beautyTexType, true);
  const bloomPingRT = createColorRT(bloomW, bloomH, beautyTexType, false);
  const bloomPongRT = createColorRT(bloomW, bloomH, beautyTexType, false);
  const compositeRT = createColorRT(initVirt.w, initVirt.h, THREE.UnsignedByteType, false);

  const outlineNormalMat = new THREE.MeshNormalMaterial();
  // polygonOffset prevents Z-fighting on meshes shared by OUTLINE_LAYER & EMISSIVE_LAYER
  const blackOccluderMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });

  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  // Separable 5-tap Gaussian blur scene
  const blurScene = new THREE.Scene();
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tInput: { value: emissiveRT.texture },
      uDirection: { value: new THREE.Vector2(1.35 / bloomW, 0) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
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
    `,
    depthTest: false,
    depthWrite: false,
  });
  blurScene.add(new THREE.Mesh(quadGeo, blurMat));

  // Composite: Beauty + selective bloom + explicit sRGB + thin 1px dark ink outlines
  const postScene = new THREE.Scene();
  const pixelCompositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tBeauty: { value: beautyRT.texture },
      tBeautyDepth: { value: beautyRT.depthTexture },
      tNormal: { value: outlineRT.texture },
      tOutlineDepth: { value: outlineRT.depthTexture },
      tBloom: { value: bloomPongRT.texture },
      uBloomStrength: { value: preset.bloom ? 0.68 : 0.0 },
      uPixelMode: { value: preset.mode === 'pixel' ? 1.0 : 0.0 },
      uResolution: { value: new THREE.Vector4(initVirt.w, initVirt.h, 1 / initVirt.w, 1 / initVirt.h) },
      uCameraNear: { value: camera.near },
      uCameraFar: { value: camera.far },
      uOutlineColorSRGB: { value: new THREE.Vector3(0.09, 0.08, 0.13) },
      uOutlineAlpha: { value: preset.mode === 'pixel' ? 0.80 : 0.72 },
      uBevelStrength: { value: 0.12 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;

      uniform sampler2D tBeauty;
      uniform sampler2D tBeautyDepth;
      uniform sampler2D tNormal;
      uniform sampler2D tOutlineDepth;
      uniform sampler2D tBloom;
      uniform float uBloomStrength;
      uniform float uPixelMode;
      uniform vec4 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform vec3 uOutlineColorSRGB;
      uniform float uOutlineAlpha;
      uniform float uBevelStrength;

      varying vec2 vUv;

      float linearizeDepth(float d) {
        float z = d * 2.0 - 1.0;
        return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
      }

      vec3 toSRGB(vec3 lin) {
        vec3 clamped = max(lin, vec3(0.0));
        return mix(clamped * 12.92, 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), clamped));
      }

      float sampleOutline(vec2 uv, out float linDepth, out vec3 viewNormal) {
        float bDepth = linearizeDepth(texture2D(tBeautyDepth, uv).r);
        vec4 nSamp = texture2D(tNormal, uv);
        linDepth = bDepth;
        if (nSamp.a < 0.5) {
          viewNormal = vec3(0.0, 0.0, 1.0);
          return 0.0;
        }
        float oDepth = linearizeDepth(texture2D(tOutlineDepth, uv).r);
        if (oDepth > bDepth * 1.008 + 0.08) {
          viewNormal = vec3(0.0, 0.0, 1.0);
          return 0.0;
        }
        linDepth = oDepth;
        viewNormal = normalize(nSamp.rgb * 2.0 - 1.0);
        return 1.0;
      }

      void main() {
        vec2 uv = uPixelMode > 0.5
          ? (floor(vUv * uResolution.xy) + 0.5) * uResolution.zw
          : vUv;
        vec2 texel = uResolution.zw;

        vec4 beauty = texture2D(tBeauty, uv);

        float dC;
        vec3 nC;
        float mC = sampleOutline(uv, dC, nC);

        float outerEdge = 0.0;
        float innerDepthEdge = 0.0;
        float bevelHighlight = 0.0;
        float nearestActorDepth = 999.0;

        vec2 offsets[4];
        offsets[0] = vec2( 1.0,  0.0);
        offsets[1] = vec2(-1.0,  0.0);
        offsets[2] = vec2( 0.0,  1.0);
        offsets[3] = vec2( 0.0, -1.0);

        vec3 bevelBias = normalize(vec3(0.8, 1.0, 0.4));

        for (int i = 0; i < 4; i++) {
          vec2 nUv = clamp(uv + offsets[i] * texel, texel * 0.5, 1.0 - texel * 0.5);
          float dN;
          vec3 nN;
          float mN = sampleOutline(nUv, dN, nN);

          if (mN > 0.5) {
            if (mC < 0.5 && dN <= dC + 0.45) {
              outerEdge = 1.0;
              nearestActorDepth = min(nearestActorDepth, dN);
            }
            if (mC > 0.5) {
              float relJump = (dC - dN) / max(dN, 0.5);
              if (relJump > 0.032) {
                innerDepthEdge = 1.0;
                nearestActorDepth = min(nearestActorDepth, dN);
              } else if (abs(dC - dN) < dC * 0.025) {
                float nDiff = dot(nC - nN, bevelBias);
                float nAngle = 1.0 - max(0.0, dot(nC, nN));
                if (nDiff > 0.05 && nAngle > 0.28) {
                  bevelHighlight = 1.0;
                }
              }
            }
          }
        }

        vec3 col = beauty.rgb;
        if (bevelHighlight > 0.5 && outerEdge < 0.5 && innerDepthEdge < 0.5) {
          col *= (1.0 + uBevelStrength);
        }
        if (uBloomStrength > 0.001) {
          col += texture2D(tBloom, vUv).rgb * uBloomStrength;
        }

        // Explicit linear->sRGB so FXAA RT path and direct screen path match bit-identically
        vec3 srgb = toSRGB(col);
        float edge = max(outerEdge, innerDepthEdge);
        if (edge > 0.5) {
          float distFade = 1.0 - smoothstep(42.0, 72.0, nearestActorDepth) * 0.65;
          float alpha = uOutlineAlpha * distFade;
          srgb = mix(srgb, uOutlineColorSRGB, alpha);
        }
        gl_FragColor = vec4(srgb, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
  postScene.add(new THREE.Mesh(quadGeo, pixelCompositeMat));

  // Timothy Lottes FXAA anti-aliasing pass (smooth HD mode only)
  const fxaaScene = new THREE.Scene();
  const fxaaMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: compositeRT.texture },
      uInvRes: { value: new THREE.Vector2(1 / initVirt.w, 1 / initVirt.h) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform vec2 uInvRes;
      varying vec2 vUv;
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec3 rgbM  = texture2D(tDiffuse, vUv).rgb;
        vec3 rgbNW = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * uInvRes).rgb;
        vec3 rgbNE = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * uInvRes).rgb;
        vec3 rgbSW = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * uInvRes).rgb;
        vec3 rgbSE = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * uInvRes).rgb;
        float lM = luma(rgbM), lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
        float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
        float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
        float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
        dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uInvRes;
        vec3 rgbA = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0/3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0/3.0 - 0.5)).rgb);
        vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tDiffuse, vUv + dir * -0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb);
        float lB = luma(rgbB);
        gl_FragColor = vec4((lB < lMin || lB > lMax) ? rgbA : rgbB, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
  fxaaScene.add(new THREE.Mesh(quadGeo, fxaaMat));

  const savedClearColor = new THREE.Color();
  function renderFrame() {
    // Pass 1: Scene beauty + depth (layer 0)
    camera.layers.set(0);
    renderer.setRenderTarget(beautyRT);
    renderer.render(scene, camera);

    // Pass 2: Normal + outline mask + depth (OUTLINE_LAYER)
    renderer.getClearColor(savedClearColor);
    const savedClearAlpha = renderer.getClearAlpha();
    const savedOverride = scene.overrideMaterial;

    camera.layers.set(OUTLINE_LAYER);
    scene.overrideMaterial = outlineNormalMat;
    renderer.setRenderTarget(outlineRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    scene.overrideMaterial = savedOverride;
    renderer.setClearColor(savedClearColor, savedClearAlpha);
    camera.layers.set(0);

    // Pass 3 & 4: Selective emissive extraction + 2-pass Gaussian blur
    if (preset.bloom) {
      const prevAutoClear = renderer.autoClear;
      const prevFog = scene.fog;
      const prevOverride = scene.overrideMaterial;
      renderer.getClearColor(savedClearColor);
      const prevAlpha = renderer.getClearAlpha();

      scene.fog = null;
      scene.overrideMaterial = blackOccluderMat;
      camera.layers.set(OUTLINE_LAYER);
      renderer.setRenderTarget(emissiveRT);
      renderer.setClearColor(0x000000, 1);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      renderer.autoClear = false;
      scene.overrideMaterial = null;
      camera.layers.set(EMISSIVE_LAYER);
      renderer.render(scene, camera);

      renderer.autoClear = prevAutoClear;
      scene.fog = prevFog;
      scene.overrideMaterial = prevOverride;
      renderer.setClearColor(savedClearColor, prevAlpha);
      camera.layers.set(0);

      blurMat.uniforms.tInput.value = emissiveRT.texture;
      blurMat.uniforms.uDirection.value.set(1.35 / bloomW, 0);
      renderer.setRenderTarget(bloomPingRT);
      renderer.render(blurScene, postCam);

      blurMat.uniforms.tInput.value = bloomPingRT.texture;
      blurMat.uniforms.uDirection.value.set(0, 1.35 / bloomH);
      renderer.setRenderTarget(bloomPongRT);
      renderer.render(blurScene, postCam);
    }

    // Pass 5: Composite (+ optional FXAA pass for silky smooth HD mode)
    if (preset.fxaa) {
      renderer.setRenderTarget(compositeRT);
      renderer.render(postScene, postCam);
      renderer.setRenderTarget(null);
      renderer.render(fxaaScene, postCam);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    }
  }

  function resizeTargets(cssW, cssH) {
    const { w, h } = computeVirtualSize(cssW, cssH, preset);
    beautyRT.setSize(w, h);
    outlineRT.setSize(w, h);
    compositeRT.setSize(w, h);
    pixelCompositeMat.uniforms.uResolution.value.set(w, h, 1 / w, 1 / h);
    fxaaMat.uniforms.uInvRes.value.set(1 / w, 1 / h);

    bloomW = Math.max(64, w >> 1);
    bloomH = Math.max(64, h >> 1);
    emissiveRT.setSize(bloomW, bloomH);
    bloomPingRT.setSize(bloomW, bloomH);
    bloomPongRT.setSize(bloomW, bloomH);
  }

  // East-West mythic sunlit sky dome
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x3674be) },
      midColor: { value: new THREE.Color(0x7cc0e6) },
      horizonColor: { value: new THREE.Color(0xf8deb0) },
      bottomColor: { value: new THREE.Color(0x5d8068) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, horizonColor, smoothstep(-0.18, 0.04, h));
        col = mix(col, midColor, smoothstep(0.03, 0.34, h));
        col = mix(col, topColor, smoothstep(0.32, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(190, 24, 16), skyMat));

  // Upper-left warm sun casting diagonal bottom-right shadows + cool-teal ground bounce
  const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.95);
  sunLight.position.set(-20, 36, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 110;
  const sh = 28;
  sunLight.shadow.camera.left = -sh;
  sunLight.shadow.camera.right = sh;
  sunLight.shadow.camera.top = sh;
  sunLight.shadow.camera.bottom = -sh;
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0x86c8e8, 0x4a6e64, 1.05);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xdceae6, 0.28);
  scene.add(ambientLight);

  return {
    renderer,
    scene,
    camera,
    lights: { skyMat, sunLight, hemiLight, ambientLight },
    render: renderFrame,
    resize() {
      camera.fov = computeCameraFov(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      resizeTargets(window.innerWidth, window.innerHeight);
    },
    setQuality(nextQuality) {
      preset = QUALITY_PRESETS[nextQuality] || QUALITY_PRESETS.hd;
      quality = preset.key;
      const isPixel = preset.mode === 'pixel';
      renderer.domElement.style.imageRendering = isPixel ? 'pixelated' : 'auto';
      pixelCompositeMat.uniforms.uPixelMode.value = isPixel ? 1.0 : 0.0;
      pixelCompositeMat.uniforms.uOutlineAlpha.value = isPixel ? 0.80 : 0.72;
      pixelCompositeMat.uniforms.uBloomStrength.value = preset.bloom ? 0.68 : 0.0;

      const f = isPixel ? THREE.NearestFilter : THREE.LinearFilter;
      beautyRT.texture.minFilter = f;
      beautyRT.texture.magFilter = f;
      beautyRT.texture.needsUpdate = true;

      const sz = preset.shadowMapSize;
      if (sunLight.shadow.mapSize.x !== sz || sunLight.shadow.mapSize.y !== sz) {
        sunLight.shadow.mapSize.set(sz, sz);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
      resizeTargets(window.innerWidth, window.innerHeight);
    },
    getQuality() {
      return quality;
    },
    getVirtualSize() {
      return computeVirtualSize(window.innerWidth, window.innerHeight, preset);
    },
  };
}
