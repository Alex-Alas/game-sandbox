// El tubo del Templo pixel (versión mínima del pipeline de GRISÚ, adaptada a la cámara ortográfica de BLUNDER!). Por cuadro:
//  1. la escena (sin los calcos) a la resolución interna (alto 260–360, factor entero sobre los píxeles físicos, ancho de la
//     pantalla, +1 px de margen por lado) → rtC, en HDR lineal, con textura de profundidad;
//  2. los calcos del piso (capa 3) a rtD con la MISMA profundidad (los esconden pilares y piezas, como siempre);
//  3. composición en baja: contorno de 1 px por profundidad (silueta = el vecino está lejos; selout: tinta mezclada con el tono
//     del propio material), aristas convexas aclaradas y pliegues oscurecidos (Laplaciano de la profundidad), tramado Bayer 4×4
//     y la LUT de paleta (OKLab). El alfa de la escena es la clase del píxel (materiales.ts, en pasos de 1/255): las superficies
//     sin encender y el héroe van con la LUT SIN señales (uLutS), lo encendido por un aviso, lo emisivo y las partículas con la
//     completa (uLut). Los calcos NO pasan por el tramado ni por la mezcla: su alfa se vuelve tramado de pantalla y su color es la
//     entrada exacta de la paleta (BLANCO, ROJO, MORADO… siempre reconocibles);
//  4. ampliación a factor entero con vecino más cercano (nada de medias tintas) y el corrimiento subpíxel de la cámara anclada.
// La cámara de píxeles (`cam`) es otra, copia de la de View anclada a la grilla de píxeles: View.cam sigue siendo la verdad
// para el HUD y el ratón, y la fracción que se perdió al anclar vuelve al ampliar (sin «shimmer» al seguir al héroe).
// Los búferes de la escena son HalfFloat; sin EXT_color_buffer_(half_)float (o con ?pixel=ldr) van en 8 bits: la luz pierde rango
// y los oscuros se escalonan más, pero la paleta y las clases (múltiplos de 1/255) siguen igual.
import * as THREE from 'three';
import type { View } from '../../render.ts';
import { construirLut, PALETA, PALETA_S, FONDO, TINTA } from './paleta.ts';

const VERT = /* glsl */`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const COMP = /* glsl */`
precision highp float; precision highp sampler3D;
uniform sampler2D uC, uD, uDepth;
uniform sampler3D uLut, uLutS;
uniform vec2 uSize;
uniform float uNear, uFar, uSil, uCr, uDither, uDecalA;
uniform vec3 uInk, uRim;
in vec2 vUv;
layout(location = 0) out highp vec4 fragColor;
float bayer(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[q.x + q.y * 4]) + 0.5) / 16.0;
}
vec3 toSrgb(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 pal(vec3 s) { return texture(uLut, (clamp(s, 0.0, 1.0) * 31.0 + 0.5) / 32.0).rgb; }
vec3 palS(vec3 s) { return texture(uLutS, (clamp(s, 0.0, 1.0) * 31.0 + 0.5) / 32.0).rgb; }
float dep(vec2 uv) { return uNear + texture(uDepth, uv).r * (uFar - uNear); }
void main() {
  vec2 px = 1.0 / uSize;
  vec4 C = texture(uC, vUv);
  vec3 col = toSrgb(C.rgb);
  bool bg = texture(uDepth, vUv).r > 0.9999;
  int id = int(floor(C.a * 255.0 + 0.5));                   // 0 superficie · 1 héroe · +2 encendido · ≥ 4 emisivo o partícula
  bool heroe = id == 1 || id == 3, senal = id >= 2;
  if (!bg && id <= 3) {                                     // superficie con sombreado toon (lo emisivo y las partículas no llevan contorno)
    float d0 = dep(vUv), dl = dep(vUv - vec2(px.x, 0.0)), dr = dep(vUv + vec2(px.x, 0.0)), du = dep(vUv + vec2(0.0, px.y)), dd = dep(vUv - vec2(0.0, px.y));
    float far = max(max(dl, dr), max(du, dd)) - d0;
    if (far > uSil) {
      col = heroe ? mix(uRim, col, 0.2) : mix(uInk, col * vec3(0.45, 0.38, 0.52), 0.45);   // selout (el héroe, con borde claro)
    } else {
      float lx = dl + dr - 2.0 * d0, ly = du + dd - 2.0 * d0;
      bool cvx = (lx > uCr && d0 <= dl && d0 < dr) || (ly > uCr && d0 <= dd && d0 < du);
      bool ccv = (lx < -uCr && d0 >= dl && d0 > dr) || (ly < -uCr && d0 >= dd && d0 > du);
      if (cvx) col = col * 1.3 + 0.03; else if (ccv) col *= 0.62;
    }
  }
  float b = bayer(gl_FragCoord.xy);
  vec3 c2 = col + (b - 0.5) * uDither;
  vec3 q = senal ? pal(c2) : palS(c2);
  vec4 D = texture(uD, vUv);                                // calcos del piso: alfa → tramado; color → entrada exacta
  if (D.a > 0.03) {
    float a = clamp(D.a / uDecalA, 0.0, 1.0);
    if (a > b) q = pal(toSrgb(D.rgb / D.a));
  } else {                                                  // borde de tinta de 1 px alrededor del calco: se lee sobre cualquier tono de piso
    float na = max(max(texture(uD, vUv + vec2(px.x, 0.0)).a, texture(uD, vUv - vec2(px.x, 0.0)).a), max(texture(uD, vUv + vec2(0.0, px.y)).a, texture(uD, vUv - vec2(0.0, px.y)).a));
    if (na > 0.14) q = pal(uInk);
  }
  fragColor = vec4(q, 1.0);
}`;

const UP = /* glsl */`
precision highp float;
uniform sampler2D uLow;
uniform vec2 uSize, uScreen, uFrac;
uniform float uK;
in vec2 vUv;
layout(location = 0) out highp vec4 fragColor;
void main() {
  vec2 q = (gl_FragCoord.xy - uScreen * 0.5) / uK + uSize * 0.5 + uFrac;   // píxel interno (con margen) bajo este píxel físico
  fragColor = vec4(texture(uLow, (floor(q) + 0.5) / uSize).rgb, 1.0);
}`;

const ALTO_IDEAL = 315;
// Factor entero: el alto interno más cercano al ideal (260–360 en las pantallas de uso)
export function elegirK(sh: number): number {
  let best = 1, bd = 1e9;
  for (let k = 1; k <= 8; k++) { const h = sh / k; if (h < 200) break; const d = Math.abs(h - ALTO_IDEAL); if (d < bd) bd = d, best = k; }
  return best;
}

export class Tubo {
  k = 2; sw = 1; sh = 1; rw = 2; rh = 2;
  readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 110);
  frac = new THREE.Vector2();
  private rtC!: THREE.WebGLRenderTarget; private rtD!: THREE.WebGLRenderTarget; private rtLow!: THREE.WebGLRenderTarget; private dep!: THREE.DepthTexture;
  private quad: THREE.Mesh; private qScene = new THREE.Scene(); private qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private comp: THREE.ShaderMaterial; private up: THREE.ShaderMaterial;
  private bg = new THREE.Color(FONDO);
  private right = new THREE.Vector3(); private upv = new THREE.Vector3(); private tmp = new THREE.Vector3();
  dither = 0.035;

  private hdr: boolean;
  constructor(r: THREE.WebGLRenderer) {
    const gl = r.getContext();
    this.hdr = new URLSearchParams(location.search).get('pixel') !== 'ldr' && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!this.hdr) console.warn('[pixel] sin búfer HalfFloat: la escena va en 8 bits');
    const ink = new THREE.Color(TINTA).convertLinearToSRGB();   // los operadores del composite trabajan en sRGB
    this.comp = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: COMP, depthTest: false, depthWrite: false,
      uniforms: {
        uC: { value: null }, uD: { value: null }, uDepth: { value: null }, uLut: { value: construirLut(PALETA) }, uLutS: { value: construirLut(PALETA_S) }, uSize: { value: new THREE.Vector2() },
        uNear: { value: this.cam.near }, uFar: { value: this.cam.far }, uSil: { value: 0.3 }, uCr: { value: 0.03 }, uDither: { value: this.dither }, uDecalA: { value: 0.72 },
        uInk: { value: new THREE.Vector3(ink.r, ink.g, ink.b) }, uRim: { value: new THREE.Vector3(0.88, 0.85, 0.9) },
      },
    });
    this.up = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: UP, depthTest: false, depthWrite: false,
      uniforms: { uLow: { value: null }, uSize: { value: new THREE.Vector2() }, uScreen: { value: new THREE.Vector2() }, uFrac: { value: new THREE.Vector2() }, uK: { value: 1 } },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp);
    this.quad.frustumCulled = false;
    this.qScene.add(this.quad);
  }

  // Pantalla en px CSS: el búfer del canvas va a escala del dispositivo (tope 2), así el factor entero es de píxeles físicos
  tamano(v: View, w: number, h: number) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const sw = Math.max(1, Math.round(w * dpr)), sh = Math.max(1, Math.round(h * dpr));
    v.renderer.setPixelRatio(1);
    v.renderer.setSize(sw, sh, false);   // updateStyle = false: el CSS ya lo estira al 100 %
    const k = elegirK(sh), rw = Math.ceil(sw / k) + 2, rh = Math.ceil(sh / k) + 2;
    if (this.rtC && sw === this.sw && sh === this.sh && k === this.k) return;
    this.sw = sw, this.sh = sh, this.k = k, this.rw = rw, this.rh = rh;
    this.rtC?.dispose(), this.rtD?.dispose(), this.rtLow?.dispose(), this.dep?.dispose();
    const dep = this.dep = new THREE.DepthTexture(rw, rh);
    const op = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
    const type = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rtC = new THREE.WebGLRenderTarget(rw, rh, { ...op, type, depthBuffer: true, depthTexture: dep });
    this.rtD = new THREE.WebGLRenderTarget(rw, rh, { ...op, type, depthBuffer: true, depthTexture: dep });
    this.rtLow = new THREE.WebGLRenderTarget(rw, rh, { ...op, type: THREE.UnsignedByteType, depthBuffer: false });
    this.rtC.texture.colorSpace = this.rtD.texture.colorSpace = this.rtLow.texture.colorSpace = THREE.NoColorSpace;
    this.comp.uniforms.uSize.value.set(rw, rh), this.up.uniforms.uSize.value.set(rw, rh);
    this.up.uniforms.uScreen.value.set(sw, sh), this.up.uniforms.uK.value = k;
  }

  // Metros por píxel interno: sh píxeles físicos abarcan viewH metros y cada píxel interno son k físicos
  ps(v: View) { return v.viewH * this.k / this.sh; }

  dibujar(v: View) {
    if (!this.rtC) return;
    const r = v.renderer, cam = this.cam, ps = this.ps(v);
    // Cámara de píxeles: la de View, anclada a la grilla del plano de la cámara; la fracción vuelve al ampliar
    cam.position.copy(v.cam.position), cam.quaternion.copy(v.cam.quaternion);
    cam.updateMatrixWorld(true);
    const m = cam.matrixWorld.elements;
    this.right.set(m[0], m[1], m[2]), this.upv.set(m[4], m[5], m[6]);
    const cx = cam.position.dot(this.right), cy = cam.position.dot(this.upv);
    const sx = Math.round(cx / ps) * ps, sy = Math.round(cy / ps) * ps;
    cam.position.addScaledVector(this.right, sx - cx).addScaledVector(this.upv, sy - cy);
    this.frac.set((cx - sx) / ps, (cy - sy) / ps);
    cam.left = -this.rw * ps / 2, cam.right = this.rw * ps / 2, cam.top = this.rh * ps / 2, cam.bottom = -this.rh * ps / 2;
    cam.updateProjectionMatrix(), cam.updateMatrixWorld(true);
    // 1. escena
    r.autoClear = false;
    r.setRenderTarget(this.rtC);
    r.setClearColor(this.bg, 0);
    r.clear(true, true, true);
    cam.layers.set(0);
    r.render(v.scene, cam);
    // 2. calcos (capa 3), con la profundidad de la escena
    r.setRenderTarget(this.rtD);
    r.setClearColor(0x000000, 0);
    r.clear(true, false, false);
    cam.layers.set(3);
    r.render(v.scene, cam);
    cam.layers.set(0);
    // 3. composición en baja
    const u = this.comp.uniforms;
    u.uC.value = this.rtC.texture, u.uD.value = this.rtD.texture, u.uDepth.value = this.dep;
    u.uSil.value = ps * 8, u.uCr.value = ps * 0.8, u.uDither.value = this.dither;
    this.quad.material = this.comp;
    r.setRenderTarget(this.rtLow);
    r.render(this.qScene, this.qCam);
    // 4. ampliación
    const w = this.up.uniforms;
    w.uLow.value = this.rtLow.texture, w.uFrac.value.copy(this.frac);
    this.quad.material = this.up;
    r.setRenderTarget(null);
    r.setViewport(0, 0, this.sw, this.sh);
    r.render(this.qScene, this.qCam);
  }
}
