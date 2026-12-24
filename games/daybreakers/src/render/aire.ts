// Lo que flota en el castillo: haces de sol, polvo y telas que mueve el viento. Todo se dibuja con pocas mallas y se mueve en la tarjeta gráfica.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, PlaneGeometry, Points, ShaderMaterial, Vector3 } from 'three';
import type { Region } from '../sim/obra.ts';
import type { V3 } from '../sim/vec.ts';
import { RUIDO, U, rgb } from './materiales.ts';
import { P } from './paleta.ts';

/** Un haz por hueco del techo: dos láminas cruzadas que se inclinan solas con el sol de cada momento. */
export function tallarHaces(hs: { p: V3; ax: number; az: number; alto: number }[]): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], cae: number[] = [];
  for (const h of hs) for (const [x, z] of [[h.ax, 0], [0, h.az]]) for (const [s, k] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { pos.push(h.p.x + (x * s) / 2, h.p.y, h.p.z + (z * s) / 2); uv.push((s + 1) / 2, k); cae.push(k * h.alto); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('cae', new BufferAttribute(new Float32Array(cae), 1)); g.computeBoundingSphere(); g.boundingSphere!.radius += 30; return g;
}
export const matHaz = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: U.uT, uSol: U.uSol, uSolColor: U.uSolColor, uDia: U.uDia, uLiso: U.uLiso },
  vertexShader: /* glsl */ `attribute float cae; uniform vec3 uSol; varying vec2 vUv; varying vec3 vM; void main(){ vUv = uv; vec3 p = position; p.xz -= uSol.xz/max(uSol.y,.35)*cae; p.y -= cae; vM = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */ `uniform float uT,uDia,uLiso; uniform vec3 uSolColor; varying vec2 vUv; varying vec3 vM; ${RUIDO}
  void main(){ if (uLiso > .5) discard; float b = smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x)*(1.-vUv.y*.85)*smoothstep(0.,.04,vUv.y); float n = .55+.6*ruido(vec2(vUv.x*7.+uT*.05, vUv.y*1.3)); gl_FragColor = vec4(uSolColor*b*n*uDia*.17*smoothstep(1.,7.,distance(vM,cameraPosition)), 1.); }` });

/** Cómo flota el polvo en cada región: velocidad, color y tamaño. */
const POLVO: Record<Region, [number, number, number, number, number]> = { fragua: [0.5, 1.5, 0.2, P.peligro, 1.1], viento: [5, 0.4, 2.2, P.hilo, 0.8], temple: [0.3, 0.35, 0.1, P.vapor, 1.5], filo: [0.5, -1.1, 0.3, P.solCima, 1.35] };
export class Polvo {
  o: Points; private m: ShaderMaterial; private vel = new Vector3(); private meta = new Vector3(); private color = new Color();
  constructor(n = 240) {
    const g = new BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = Math.random() * 30; r[i] = Math.random(); } g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('r', new BufferAttribute(r, 1));
    this.m = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT: U.uT, uDia: U.uDia, uCorre: { value: new Vector3() }, uC: { value: new Color() }, uS: { value: 1 }, uAlto: { value: 720 } },
      vertexShader: /* glsl */ `attribute float r; uniform float uT,uS,uAlto; uniform vec3 uCorre; varying float vA; void main(){ vec3 p = position + uCorre*(.6+.8*r) + vec3(sin(uT*.7+r*40.),sin(uT*.5+r*20.),cos(uT*.6+r*60.))*.5; p = mod(p-cameraPosition, 30.)-15.+cameraPosition; vec4 v = viewMatrix*vec4(p,1.); float d = -v.z; vA = smoothstep(.8,3.,d)*smoothstep(15.,9.,d)*(.35+.65*pow(.5+.5*sin(uT*(1.+3.*r)+r*50.),3.)); gl_PointSize = max(1.2, uS*uAlto*.018*(.5+r)/max(d,.5)); gl_Position = projectionMatrix*v; }`,
      fragmentShader: /* glsl */ `uniform vec3 uC; uniform float uDia; varying float vA; void main(){ vec2 q = abs(gl_PointCoord-.5); float a = step(q.x+q.y*2., .5); gl_FragColor = vec4(uC*vA*a*(.45+.55*uDia), 1.); }` });
    this.o = new Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 5;
  }
  actualizar(reg: Region, dt: number, alto: number): void { const [x, y, z, h, s] = POLVO[reg], u = this.m.uniforms, k = Math.min(1, dt * 1.5), c = u.uC.value as Color; this.vel.lerp(this.meta.set(x, y, z), k); c.lerp(this.color.set(h).multiplyScalar(0.8), k); u.uCorre.value.addScaledVector(this.vel, dt); u.uS.value += (s - u.uS.value) * k; u.uAlto.value = alto; }
}

const TELA: Record<Region, [number, number]> = { fragua: [0xb42434, P.solCima], viento: [0x2c5cc8, P.hilo], temple: [0x0f8490, P.paja], filo: [0x7430b4, P.solCima] }, SELLO: Record<Region, number> = { fragua: 0, viento: 1, temple: 2, filo: 3 };
/** Estandarte: cuelga de su borde de arriba, lo mueve el aire y lo aparta quien pasa corriendo. */
export const geoTela = (): BufferGeometry => new PlaneGeometry(1, 1, 3, 9).translate(0, -0.5, 0);
export function matTela(r: Region): ShaderMaterial {
  const [a, b] = TELA[r];
  return new ShaderMaterial({ side: DoubleSide, uniforms: { uT: U.uT, uDia: U.uDia, uSol: U.uSol, uSolColor: U.uSolColor, uNiebla: U.uNiebla, uRango: U.uRango, uPaso: U.uPaso, uA: { value: new Color(a) }, uB: { value: new Color(b) }, uSello: { value: SELLO[r] }, uAire: { value: r === 'viento' ? 1 : 0.35 } },
    vertexShader: /* glsl */ `uniform float uT,uAire; uniform vec4 uPaso; varying vec2 vUv; varying vec3 vMundo; varying float vP;
    void main(){ vUv = uv; vec4 w = modelMatrix*instanceMatrix*vec4(position,1.); vec3 n = normalize((modelMatrix*instanceMatrix*vec4(0.,0.,1.,0.)).xyz); float c = 1.-uv.y, f = w.x*.6+w.z*.6; float o = sin(c*5. - uT*(2.+2.*uAire) + f)*.5 + sin(c*9. - uT*4.3 + uv.x*2. + f*2.)*.2; vec2 d = w.xz-uPaso.xy; float cerca = exp(-dot(d,d)*.05)*min(1.,uPaso.w/16.); w.xyz += n*c*(o*(.12+.5*uAire) + .3*uAire + cerca*1.3); vP = cos(c*5. - uT*(2.+2.*uAire) + f); vMundo = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uA,uB,uSolColor,uNiebla,uRango; uniform float uDia,uSello; varying vec2 vUv; varying vec3 vMundo; varying float vP;
    void main(){ if (vUv.y < .1-.2*abs(vUv.x-.5) || distance(vMundo,cameraPosition) < 1.2+2.*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))) discard; // de cerca se deshace: nunca tapa la vista
      vec2 t = (floor(vUv*vec2(34.,110.))+.5)/vec2(34.,110.), q = vec2(t.x-.5, (t.y-.62)*3.2); float r = length(q), an = atan(q.x,q.y), s; // cada región borda lo suyo: sol, luna con estrella, sol que se hunde, eclipse
      if (uSello < .5) s = max(step(r,.17), step(.21,r)*step(r,.21+.13*(1.-abs(fract(an*1.2732+.5)-.5)*2.)));
      else if (uSello < 1.5) { vec2 e = abs(q-vec2(.13,.12)); s = max(step(r,.29)*step(.235,length(q-vec2(.1,.07))), step(sqrt(e.x)+sqrt(e.y),.36)); }
      else if (uSello < 2.5) { float o = q.y + .03*sin(q.x*30.); s = max(step(r,.24)*step(-.02,o), step(abs(q.x),.3)*max(step(abs(o+.09),.022), step(abs(o+.17),.022)*step(abs(q.x),.22))); }
      else s = max(step(r,.28)*step(.2,length(q-vec2(.045,.03))), step(.31,r)*step(r,.37)*step(.5,fract(an*1.2732)));
      float bor = step(.43,abs(t.x-.5)), ham = .22 + .03*sin(t.x*14.) + .015*sin(t.x*31.); vec3 c = uA*(.75+.3*vP); c = mix(c, uB*.8, max(s,bor*.6)); c = mix(c, uB*.55, step(t.y,ham)*.75); c = mix(c, vec3(${rgb(P.hilo)}), step(abs(t.y-ham),.009));
      c *= .22+.2*uDia + uSolColor*(.55+.35*vP)*uDia*.75; float l = smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(c,uNiebla,l),1.); }` });
}
