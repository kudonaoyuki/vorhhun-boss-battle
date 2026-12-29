// Toon shading helpers (3-step RGB tinted LUT + optional stepped rim light) & layer registry

export const OUTLINE_LAYER = 1;
export const EMISSIVE_LAYER = 2;

export function addOutline(mesh, _width = 0.06, _colorHex = 0x241812) {
  if (mesh && mesh.layers) {
    mesh.layers.enable(OUTLINE_LAYER);
  }
  return null;
}

export function addEmissive(mesh) {
  if (mesh && mesh.layers) {
    mesh.layers.enable(EMISSIVE_LAYER);
  }
  return null;
}

let cachedToonGradient = null;

export function getToonGradient(THREE) {
  if (cachedToonGradient) return cachedToonGradient;
  // 3-step linear RGB gradient (keep default NoColorSpace so shadows aren't gamma-crushed)
  const steps = [
    [ 96, 122, 138, 255], // Cool teal-tinted shadow
    [184, 190, 186, 255], // Neutral mid-tone
    [255, 248, 228, 255], // Warm cream sunlight highlight
  ];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    data[i * 4 + 0] = steps[i][0];
    data[i * 4 + 1] = steps[i][1];
    data[i * 4 + 2] = steps[i][2];
    data[i * 4 + 3] = steps[i][3];
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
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
    // 1. Read full .rgb tint from 3-step gradientMap (stock Three.js r170 reads only .r)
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

    // 2. Optional stepped upper rim light for hero & boss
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
