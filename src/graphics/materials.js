// Toon shading helpers & screen-space layer registry
// M0 parity: keeps current 4-step gradient (upgraded to 3-step RGB + rim light in T-04)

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
  const steps = [78, 146, 208, 255];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    data[i * 4 + 0] = steps[i];
    data[i * 4 + 1] = steps[i];
    data[i * 4 + 2] = steps[i];
    data[i * 4 + 3] = 255;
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
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradient(THREE),
    ...options,
  });
}
