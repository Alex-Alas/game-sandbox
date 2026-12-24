// Prueba de concepto: imagen de PlayStation a resolución completa. No es un filtro encima: cambia cómo se dibuja cada malla.
// Los vértices caen en una cuadrícula (tiemblan al moverse), la textura se estira sin corregir la perspectiva y viene en cuadros gruesos.
// Se compila como variante aparte: con el modo apagado, los sombreadores quedan idénticos a los de siempre.
import { Material, Vector2, type IUniform } from 'three';

export const PSX = { on: false, /** Alto de la cuadrícula donde caen los vértices; la imagen se dibuja entera. */ lineas: 640, /** Media cuadrícula. */ media: { value: new Vector2(160, 120) }, /** Cuadros de textura por metro. */ grano: 8, /** Cuánto se tuerce la textura, en metros. */ tuerce: 0.12 };
interface Fuente { vertexShader: string; fragmentShader: string; uniforms: Record<string, IUniform> }
const cierra = (s: string, mas: string): string => { const i = s.lastIndexOf('}'); return `${s.slice(0, i)}${mas}}${s.slice(i + 1)}`; };
export function aPsx(s: Fuente, castillo = false): void {
  const v = s.vertexShader; if (!PSX.on || !(v.includes('projectionMatrix') || v.includes('<project_vertex>')) || v.includes('vHighPrecisionZW')) return; s.uniforms.uPsx = PSX.media; const arma = s.fragmentShader.includes('texture2D(uMetal, tu)') && !s.fragmentShader.includes('uAlto'); // el arma va pegada a la cámara: si temblara, marearía
  s.vertexShader = `uniform vec2 uPsx;${castillo ? ' varying vec4 vAfin;' : ''}\n${cierra(v, `${castillo ? ' vAfin = vec4(vMundo*gl_Position.w, gl_Position.w);' : ''} if (${arma ? 'false' : 'gl_Position.w > .05'}) gl_Position.xy = floor(gl_Position.xy/gl_Position.w*uPsx+.5)/uPsx*gl_Position.w; `)}`;
  if (!castillo) { // enemigos y arma: el mismo cuadro para el metal y para el desgaste de los cantos
    let q = s.fragmentShader; if (!q.includes('texture2D(uMetal, tu)')) return; const k = q.includes('uAlto') ? '40.' : '70.', n = q.indexOf('void main(){') + 12;
    q = q.slice(0, n) + (q.includes('varying vec4 vCara') ? ` vec4 vC = vec4((floor(vCara.xy*${k})+.5)/${k}, vCara.zw);` : '') + (q.includes('varying vec4 vCara') ? q.slice(n).replaceAll('vCara', 'vC') : q.slice(n)); s.fragmentShader = q.replaceAll('texture2D(uMetal, tu)', `texture2D(uMetal, (floor(tu*${k})+.5)/${k})`); return;
  }
  const f = s.fragmentShader, i = f.indexOf('vec3 brillo = vec3(0.)'), m = f.lastIndexOf('void main()', i), T = PSX.tuerce.toFixed(2), G = PSX.grano.toFixed(1);
  const antes = `${f.slice(0, m)}varying vec4 vAfin; float FW(float x){ return max(${(1 / PSX.grano).toFixed(3)}, length(fwidth(vMundo))*.8); }\n${f.slice(m, i)}vec3 nP = abs(normalize(vNorm)), vM = vMundo + clamp(vAfin.xyz/vAfin.w - vMundo, -${T}, ${T})*(1.-nP); float fino = smoothstep(.6, 1.5, length(fwidth(vMundo))*${G}); vM = mix((floor((vM - normalize(vNorm)*.03)*${G})+.5)/${G}, vM, fino);\n        `;
  const dentro = f.slice(i).replaceAll('vMundo', 'vM').replaceAll('fwidth(', 'FW(').replace('vec2 dX = dFdx(sT), dY = dFdy(sT);', 'vec2 dX = vec2(length(dFdx(vMundo)),0.), dY = vec2(0.,length(dFdy(vMundo)));').replace('vNorm + relieve*', 'vNorm + relieve*.45*')
    .replace('diffuseColor.rgb = base;', `{ vec3 ce = floor(vM*${G}+.001); float az = h21(ce.xy + ce.z*7.31 + reg), az2 = h21(floor(ce.xz*.34)+floor(ce.y*.34)*3.7); vec3 to = base*(.8 + .3*az + .16*az2); to = pow(floor(pow(max(to,0.),vec3(.5))*20.+.5)/20., vec3(2.)); base = mix(to, base, fino); } diffuseColor.rgb = base;`);
  const borde = /float e = vCara\.z > \.01 \?[^;]*;/.exec(dentro)![0]; s.fragmentShader = antes + dentro.replace(borde, `${borde} if (e < 8.) e = mix((floor(e*${G})+.5)/${G}, e, fino);`);
}
Material.prototype.onBeforeCompile = (s) => { aPsx(s); };
Material.prototype.customProgramCacheKey = function (this: Material): string { return this.onBeforeCompile.toString() + (PSX.on ? '|psx' : ''); };
