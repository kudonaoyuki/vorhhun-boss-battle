// Hexagonal energy barrier dome framing the boss sanctuary (faded on south camera side)

export function createBarrierDome(THREE, cfg = {}) {
  const radius = cfg.radius ?? 17.4;
  const geo = new THREE.SphereGeometry(radius, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(cfg.colorHex ?? 0x72c2ff) },
      uOpacity: { value: 0.18 },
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
        return 1.0 - smoothstep(0.013, 0.040, d);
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

        float alpha = (line * 0.70 + groundRim * 0.52 + scan * 0.12 + 0.018) * topFade * southFade;
        alpha *= (uOpacity + uPulse * 0.32);
        if (alpha < 0.015) discard;

        vec3 col = mix(uColor, vec3(1.0), line * 0.38 + groundRim * 0.3 + uPulse * 0.25);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.25, 0);
  // Enable EMISSIVE_LAYER (2) only; never call addOutline on barrier
  mesh.layers.enable(2);

  const targetColor = new THREE.Color(cfg.colorHex ?? 0x72c2ff);
  let targetOpacity = 0.18;
  let targetReveal = 1.0;
  let mode = 'title';

  return {
    mesh,
    setState(nextMode) {
      mode = nextMode;
      if (nextMode === 'title') {
        targetColor.setHex(cfg.colorHex ?? 0x72c2ff);
        targetOpacity = 0.18;
        targetReveal = 1.0;
        mesh.scale.setScalar(1.0);
        mesh.visible = true;
      } else if (nextMode === 'phase1') {
        targetColor.setHex(cfg.colorHex ?? 0x72c2ff);
        targetOpacity = 0.28;
        mat.uniforms.uReveal.value = 0.05;
        targetReveal = 1.0;
        mat.uniforms.uPulse.value = 0.72;
        mesh.scale.setScalar(1.0);
        mesh.visible = true;
      } else if (nextMode === 'phase2') {
        targetColor.setHex(cfg.phase2ColorHex ?? 0xc88cff);
        targetOpacity = 0.44;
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
