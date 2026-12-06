// Post-proceso del estilo «pintado»: UNA sola pasada barata, un cuadrado a pantalla completa que MULTIPLICA el cuadro (viñeta fría
// elíptica y grano de pintura que solo oscurece, a 12 cuadros por segundo). Sin lectura del cuadro, sin resolución interna, sin
// mapa de tonos: los calcos de señal del piso salen con su color exacto (menos la viñeta, que en el centro vale 1).
import * as THREE from 'three';
import type { View } from '../../render.ts';

let q: { scene: THREE.Scene, cam: THREE.OrthographicCamera, mat: THREE.ShaderMaterial } | null = null;

export function crearPost(barato: boolean) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uGrano: { value: barato ? 0 : 0.075 }, uPx: { value: 1 }, uFuerza: { value: barato ? 0.46 : 0.5 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uGrano, uPx, uFuerza;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float d = length(c) * 0.7071;                       // 0 en el centro, 1 en la esquina
        float vig = smoothstep(0.36, 1.0, d);
        vec3 m = vec3(1.0) - vig * vec3(uFuerza, uFuerza * 0.9, uFuerza * 0.74);   // las esquinas se enfrían hacia el azul
        if (uGrano > 0.0) m *= 1.0 - uGrano * h(floor(gl_FragCoord.xy / uPx) + floor(uT * 12.0) * 17.0);
        gl_FragColor = vec4(m, 1.0);
      }`,
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  q = { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat };
}

export function dibujarPost(v: View) {
  const r = v.renderer;
  r.render(v.scene, v.cam);
  if (!q) return;
  q.mat.uniforms.uT.value = performance.now() / 1000, q.mat.uniforms.uPx.value = Math.max(1, Math.round(r.getPixelRatio()));
  const ac = r.autoClear;
  r.autoClear = false, r.render(q.scene, q.cam), r.autoClear = ac;
}
