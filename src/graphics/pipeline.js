// Pixel 3D rendering pipeline, sky dome & lighting (M0 parity: 360p + 1px outline)
import { OUTLINE_LAYER } from './materials.js';
import { VIRTUAL_HEIGHT } from '../config.js';

export function createRenderPipeline(THREE, container, initialQuality = 'high') {
  let quality = initialQuality;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd8e6f0, 50, 148);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 320);
  camera.position.set(0, 17.5, 22.8);
  camera.lookAt(0, 1.8, -4.0);

  // =========================================================================
  // PIXEL 3D PIPELINE (360p NearestFilter + 1-virtual-pixel outlines)
  // =========================================================================
  function computeVirtualSize(cssW, cssH) {
    const h = Math.max(180, Math.min(VIRTUAL_HEIGHT, Math.round(cssH)));
    const w = Math.max(160, Math.round(h * (cssW / Math.max(1, cssH))));
    return { w, h };
  }

  const supportsHalfFloatRT =
    renderer.capabilities.isWebGL2 &&
    (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
  const beautyTexType = supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

  const initVirt = computeVirtualSize(window.innerWidth, window.innerHeight);

  function createPixelRenderTarget(w, h, type) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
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

  const beautyRT = createPixelRenderTarget(initVirt.w, initVirt.h, beautyTexType);
  const outlineRT = createPixelRenderTarget(initVirt.w, initVirt.h, THREE.UnsignedByteType);
  const outlineNormalMat = new THREE.MeshNormalMaterial();

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pixelCompositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tBeauty: { value: beautyRT.texture },
      tBeautyDepth: { value: beautyRT.depthTexture },
      tNormal: { value: outlineRT.texture },
      tOutlineDepth: { value: outlineRT.depthTexture },
      uResolution: { value: new THREE.Vector4(initVirt.w, initVirt.h, 1 / initVirt.w, 1 / initVirt.h) },
      uCameraNear: { value: camera.near },
      uCameraFar: { value: camera.far },
      uOutlineColorSRGB: { value: new THREE.Vector3(0.10, 0.08, 0.12) },
      uOutlineAlpha: { value: 0.78 },
      uBevelStrength: { value: 0.14 },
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
        vec2 pixelCoord = floor(vUv * uResolution.xy);
        vec2 uv = (pixelCoord + 0.5) * uResolution.zw;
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

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

        float edge = max(outerEdge, innerDepthEdge);
        if (edge > 0.5) {
          float distFade = 1.0 - smoothstep(42.0, 72.0, nearestActorDepth) * 0.65;
          float alpha = uOutlineAlpha * distFade;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uOutlineColorSRGB, alpha);
        }
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixelCompositeMat);
  postScene.add(postQuad);

  const savedClearColor = new THREE.Color();
  function renderPixelatedFrame() {
    // Pass 1: Low-res beauty + depth (full scene on layer 0)
    camera.layers.set(0);
    renderer.setRenderTarget(beautyRT);
    renderer.render(scene, camera);

    // Pass 2: Low-res normal + outline mask + depth (OUTLINE_LAYER only)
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

    // Pass 3: Upscale nearest + crisp 1-virtual-pixel outline composite to screen
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  function resizePixelTargets(cssW, cssH) {
    const { w, h } = computeVirtualSize(cssW, cssH);
    beautyRT.setSize(w, h);
    outlineRT.setSize(w, h);
    pixelCompositeMat.uniforms.uResolution.value.set(w, h, 1 / w, 1 / h);
  }

  // Warm sunlit sky dome
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x2876d4) },
      midColor: { value: new THREE.Color(0x6bbcf2) },
      horizonColor: { value: new THREE.Color(0xfce3b8) },
      bottomColor: { value: new THREE.Color(0xd9e6f0) },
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
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 16), skyMat);
  scene.add(skyDome);

  // Bright warm fantasy lighting
  const sunLight = new THREE.DirectionalLight(0xfff1d0, 1.88);
  sunLight.position.set(22, 38, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 110;
  const sh = 26;
  sunLight.shadow.camera.left = -sh;
  sunLight.shadow.camera.right = sh;
  sunLight.shadow.camera.top = sh;
  sunLight.shadow.camera.bottom = -sh;
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0x88ccff, 0xd89d65, 1.05);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xfff5e4, 0.34);
  scene.add(ambientLight);

  return {
    renderer,
    scene,
    camera,
    lights: { skyDome, skyMat, sunLight, hemiLight, ambientLight },
    render: renderPixelatedFrame,
    resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      resizePixelTargets(window.innerWidth, window.innerHeight);
    },
    setQuality(nextQuality) {
      quality = nextQuality;
    },
    getQuality() {
      return quality;
    },
    getVirtualSize() {
      return computeVirtualSize(window.innerWidth, window.innerHeight);
    },
  };
}
