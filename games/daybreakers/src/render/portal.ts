// El portal: una membrana en cada puerta con los colores y el dibujo del mundo que espera del otro lado. Del revés muestra el que se deja.
import { Color, DoubleSide, ShaderMaterial, Vector2 } from 'three';
import type { LienzoId } from '../sim/lienzos.ts';
import { ESTAMPA } from './estampa.ts';
import { RUIDO, U } from './materiales.ts';

const colores = (l: LienzoId): Color[] => ESTAMPA[l].portal.map((h) => new Color(h));
/** `uCierra` 1 es la sala trabada: el portal duerme, sin color y casi quieto. */
export const matPortal = (hacia: LienzoId, desde: LienzoId, w: number, h: number): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: true, side: DoubleSide, uniforms: { uT: U.uT, uA: { value: colores(hacia) }, uB: { value: colores(desde) }, uMA: { value: ESTAMPA[hacia].motivo }, uMB: { value: ESTAMPA[desde].motivo }, uCierra: { value: 0 }, uTam: { value: new Vector2(w, h) } },
  vertexShader: 'varying vec2 vUv; varying vec3 vMundo; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: /* glsl */ `uniform float uT,uCierra; uniform vec3 uA[3],uB[3]; uniform int uMA,uMB; uniform vec2 uTam; varying vec2 vUv; varying vec3 vMundo; ${RUIDO}
  float dibujo(int m, vec2 q, float a, float r, float t){ float z = .9/(r+.12), s = a*.159155; vec2 tu = vec2(s*8.+z*.35, z*1.2+t*.9);
    if (m == 6) return mod(floor(tu.x)+floor(tu.y),2.);
    if (m == 2) return step(length(fract(q*7.+vec2(t*.4,0.))-.5), .62-.5*r+.18*sin(tu.y*2.5+a*2.));
    if (m == 3) return floor(ruido(floor(q*9.)*.7+vec2(0.,floor(t*7.)))*4.)/3.;
    if (m == 4) { float p = abs(fract(s*8.)-.5); return step(abs(r-.72),.05)+step(p*r,.045)+.55*step(.5,fract(s*4.+.25))*step(r,.72)+step(r,.13); }
    if (m == 5) { vec2 g = floor(q*16.); return .30*ruido(q*2.5+t*.3)+step(.965,h21(g))*(.5+.5*sin(t*3.+h21(g+3.)*6.3))+.9*step(length(q-vec2(.25,.2)),.26); }
    if (m == 7) { float n = ruido(vec2(tu.x*1.2+sin(tu.y),tu.y*.8)); return floor(n*4.)/3.; }
    if (m == 8) { float y = q.y*.7+.5; return floor((1.-y)*6.+h21(floor(q*22.))*.7)/6.+.8*step(length(q-vec2(0.,.05)),.34)*step(.25,fract(q.y*9.+t*.3)); }
    if (m == 9) { float d = ruido(vec2(q.x*4.,3.))*.9; return .35+.65*step(fract(q.y*.5+t*.12+d),.4)-.3*step(.9,max(abs(fract(q.x*3.)-.5),abs(fract(q.y*3.)-.5))*2.); }
    if (m == 10) return step(.5,fract(s*10.+t*.12))*.75+.9*step(r,.34);
    if (m == 11) { vec2 g = q*2.6+vec2(t*.15,0.), f = fract(g); return .15+.85*h21(floor(g)*2.+step(f.x,f.y)*5.3); }
    if (m == 1) return .25+.35*step(.5,fract(q.x*4.))+.6*step(abs(abs(fract(q.x*2.)-.5)+abs(fract(q.y*1.6+t*.15)-.5)-.3),.05);
    return .5+.5*sin(tu.y*2.+a*3.); }
  void main(){ vec2 q = (vUv-.5)*uTam*.36; float r = length(q*vec2(.92,1.)), a = atan(q.y,q.x), t = uT*(1.-.85*uCierra); bool cara = gl_FrontFacing; vec3 c0 = cara ? uA[0] : uB[0], c1 = cara ? uA[1] : uB[1], c2 = cara ? uA[2] : uB[2];
    vec2 b = min(vUv,1.-vUv)*uTam; float borde = min(b.x,b.y), on = ruido(vec2(a*3.+t*.8,r*2.-t))*.34, lejos = distance(vMundo,cameraPosition);
    float k = clamp(dibujo(cara ? uMA : uMB, q+.05*vec2(sin(q.y*5.+t*1.7),cos(q.x*5.+t*1.3)), a, r, t),0.,1.4); vec3 c = k < .5 ? mix(c0,c1,k*2.) : mix(c1,c2,min(k*2.-1.,1.)*.6); c *= .75+.5*smoothstep(1.3,.1,r);
    float aro = smoothstep(.34,.0,abs(borde-.16-on*.6)); c = mix(c, mix(c1,c2,.55)*1.7, aro); float gris = dot(c,vec3(.3,.55,.15)); c = mix(c, vec3(gris)*vec3(.42,.38,.55), uCierra*.85);
    if (!cara) { c = mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(.5,.45,.6), .82); vec2 xq = vUv*uTam-uTam*.5; c = mix(c, vec3(.9,.86,.78), step(min(abs(xq.x-xq.y),abs(xq.x+xq.y)),.2)*step(max(abs(xq.x),abs(xq.y)),1.25)*.8); } // el que ya se cruzó: gris y tachado
    float al = mix(.30+.45*aro, .97, smoothstep(2.2,7.,lejos)); gl_FragColor = vec4(c, max(al,uCierra*.94)); }` });
