// Shaders del juego. La Línea de Temple vive acá: una misma línea ondulada recorre todos los muros y dice cuánto tiempo queda.
import { AdditiveBlending, BackSide, Color, DoubleSide, MeshLambertMaterial, ShaderMaterial, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { P, col } from './paleta.ts';
import { aPsx } from './psx.ts';
import { metal, piedra } from './texturas.ts';

/** Relieve y desgaste compartidos: piedra labrada y metal martillado. */
export const TEX = { piedra: { value: piedra() }, metal: { value: metal() } };

/** Uniformes compartidos por todo el mundo; la escena los escribe una vez por cuadro. */
export const U = {
  uT: { value: 0 }, /** x fracción visible 0..1, y borde del mojado, z humedad, w ancho del revenido */ uLinea: { value: new Vector4(0.22, 0.22, 0, 1) },
  uNiebla: { value: new Color(P.noche) }, uCenit: { value: new Color(P.paja) }, uRango: { value: new Vector3(30, 420, 0.86) }, uSol: { value: new Vector3(0, 1, 0) }, uSolColor: { value: new Color(P.solInicio) },
  /** 1 de día, 0 con el reloj en cero */ uDia: { value: 1 }, /** Rango de estilo, 0..1, y por dónde va el jugador: de ahí nacen los pulsos de la línea. */ uEstilo: { value: 0 }, /** 1: imagen de consola vieja. */ uRetro: { value: 1 }, uPaso: { value: new Vector4() },
  /** Últimas ondas del agua (x, z, cuándo, fuerza) y la estela de quien la surca (rumbo x, z y fuerza). */ uOndas: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, -99, 0)) }, uEstela: { value: new Vector4(0, 1, 0, 0) },
} satisfies Record<string, IUniform>;

export const RUIDO = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
const TEMPLE = /* glsl */ `
uniform sampler2D uPiedra, uMetal; uniform float uT; uniform vec4 uLinea; uniform vec3 uNiebla; uniform vec3 uCenit; uniform vec3 uRango;
varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato;
${RUIDO}
// Los colores de la casa: cada región empapela distinto. De noche es el mismo muro, en añil.
vec3 papel(float r, float k){ // 0 fondo, 1 dibujo, 2 zócalo, 3 junta, 4 moldura
  if (r < .5) return k < .5 ? vec3(.40,.105,.065) : k < 1.5 ? vec3(.56,.185,.085) : k < 2.5 ? vec3(.60,.43,.24) : k < 3.5 ? vec3(.20,.04,.07) : vec3(.93,.60,.16);
  if (r < 1.5) return k < .5 ? vec3(.075,.20,.40) : k < 1.5 ? vec3(.14,.32,.53) : k < 2.5 ? vec3(.50,.25,.10) : k < 3.5 ? vec3(.04,.08,.26) : vec3(.93,.80,.52);
  if (r < 2.5) return k < .5 ? vec3(.05,.27,.24) : k < 1.5 ? vec3(.13,.42,.34) : k < 2.5 ? vec3(.10,.14,.38) : k < 3.5 ? vec3(.02,.13,.17) : vec3(.90,.86,.66);
  return k < .5 ? vec3(.24,.065,.25) : k < 1.5 ? vec3(.40,.12,.33) : k < 2.5 ? vec3(.33,.11,.07) : k < 3.5 ? vec3(.11,.02,.15) : vec3(.95,.62,.13); }
vec3 losa(float r, float k){
  if (r < .5) return k < .5 ? vec3(.15,.12,.22) : vec3(.42,.30,.21);
  if (r < 1.5) return k < .5 ? vec3(.10,.21,.26) : vec3(.42,.41,.34);
  if (r < 2.5) return k < .5 ? vec3(.045,.17,.23) : vec3(.24,.41,.35);
  return k < .5 ? vec3(.14,.06,.17) : vec3(.44,.28,.16); }
float hamon(float u){ return (ruido(vec2(u*.18,3.))-.5)*1.5 + (ruido(vec2(u*.85,9.))-.5)*.5 + abs(fract(u*.31)-.5)*.35; }
vec3 revenido(float h){ // azul, púrpura, bronce, paja: los colores reales del acero al calentarse
  vec3 c = mix(vec3(${rgb(P.azul)}), vec3(${rgb(P.purpura)}), smoothstep(.25,.75,h)); c = mix(c, vec3(${rgb(P.bronce)}), smoothstep(.9,1.6,h)); return mix(c, vec3(${rgb(P.paja)}), smoothstep(1.7,3.3,h)); }
`;
export function rgb(h: number): string { const c = new Color(h); return [c.r, c.g, c.b].map((x) => x.toFixed(4)).join(','); }

/** Materiales de `dato.z`: 0 muro, 1 piso, 2 pieza, 3 hierro con línea, 4 pared para correr, 5 hoja, 6 ventana, 7 brasa, 8 metal liso. Sumar 10 por región. */
export const DE_REGION = { fragua: 0, viento: 10, temple: 20, filo: 30 } as const;
/** Material del castillo: Lambert con sombras de three y, encima, sillares con relieve propio de cada región, la Línea de Temple y los filos pulidos. */
export function matCastillo(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.uT, uLinea: U.uLinea, uNiebla: U.uNiebla, uCenit: U.uCenit, uRango: U.uRango, uDia: U.uDia, uRetro: U.uRetro, uEstilo: U.uEstilo, uPaso: U.uPaso, uSol: U.uSol, uSolColor: U.uSolColor, uPiedra: TEX.piedra, uMetal: TEX.metal });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cara; attribute vec3 dato; varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix*instanceMatrix;
        #endif
        vMundo = (mm*vec4(position,1.)).xyz; vNorm = normalize(mat3(mm)*normal+1e-5); vCara = cara; vDato = dato;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDia,uEstilo,uRetro; uniform vec4 uPaso; uniform vec3 uSol,uSolColor;\n${TEMPLE}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 brillo = vec3(0.), relieve = vec3(0.); vec3 mira = cameraPosition - vMundo; float lejos = length(mira), nitido = 1. - smoothstep(60.,150.,lejos), cerca = 1. - smoothstep(4.,20.,lejos), noche = 1. - uDia;
        float reg = floor((vDato.z+.01)*.1), mat = vDato.z - reg*10., esPiso = step(.7, vNorm.y), esMuro = step(abs(vNorm.y), .7);
        float u = abs(vNorm.x) > abs(vNorm.z) ? vMundo.z : vMundo.x; vec3 eU = abs(vNorm.x) > abs(vNorm.z) ? vec3(0.,0.,1.) : vec3(1.,0.,0.), eV = vec3(0.,1.,0.);
        vec3 aN = abs(vNorm); vec2 sT = aN.y > .7 ? vMundo.xz : vec2(u, vMundo.y); vec3 tU = aN.y > .7 ? vec3(1.,0.,0.) : eU, tV = aN.y > .7 ? vec3(0.,0.,1.) : eV; float esMet = step(2.5,mat), esMetB = esMet;
        vec4 tG, tF; vec2 dX = dFdx(sT), dY = dFdy(sT); if (uRetro > .5) sT = (floor(sT*24.)+.5)/24.; /* grano a cuadros, de cuatro centímetros */ if (esMet > .5) { tG = textureGrad(uMetal, sT*.42, dX*.42, dY*.42); tF = textureGrad(uMetal, sT.yx*1.3, dX.yx*1.3, dY.yx*1.3); } else { tG = textureGrad(uPiedra, sT*.155 + reg*.37, dX*.155, dY*.155); tF = textureGrad(uPiedra, sT.yx*.61 + .3, dX.yx*.61, dY.yx*.61); } // el grano grande y el de cerca
        vec3 base = diffuseColor.rgb; float e = vCara.z > .01 ? min(min(vCara.x, vCara.z-vCara.x), min(vCara.y, vCara.w-vCara.y)) : 9.;
        if (mat < 3.5 && esMuro > .5) {
          float yl = mix(vDato.x, vDato.y, uLinea.x), z0 = vMundo.y - yl; if (z0 > -5. && z0 < 6.2*uLinea.w+2.) yl += hamon(u + vMundo.x*.13); float d = vMundo.y - yl, h = d / uLinea.w; // la ondulación solo se calcula donde se llega a ver
          // papel tapiz, ladrillo o azulejo, dibujado a cuadros gruesos; de lejos se funde en su color medio para que no titile
          vec2 tx = (floor(vec2(u,vMundo.y)*16.)+.5)/16.; float ve = 1. - smoothstep(.35,1.1,max(fwidth(u),fwidth(vMundo.y))*16.), dib = .35, som = 1.; vec2 S0 = reg < .5 ? vec2(1.5,.625) : reg < 1.5 ? vec2(1.5,2.) : reg < 2.5 ? vec2(1.,1.) : vec2(2.,2.5);
          float fi0 = floor(tx.y/S0.y), ux = tx.x + (reg < .5 ? mod(fi0,2.)*.75 : 0.); vec2 ce = vec2(floor(ux/S0.x),fi0), q0 = vec2(ux,tx.y)-ce*S0, bo = min(q0,S0-q0), ct = q0-S0*.5; float az = h21(ce+reg*7.), jn = 0.;
          if (reg < .5) { jn = step(min(bo.x,bo.y),.05); dib = floor(az*3.)/2.; som = 1.+.3*step(S0.y-q0.y,.125)-.3*step(q0.y,.125); }
          else if (reg < 1.5) { dib = step(.75,q0.x)*.8; float ro = abs(ct.x)+abs(ct.y)*.6; dib = mix(dib,1.7,step(ro,.24)*step(.08,ro)); }
          else if (reg < 2.5) { jn = step(min(bo.x,bo.y),.05); dib = step(.5,az)*.7+az*.3; som = 1.+.35*step(.7,q0.x)*step(.7,q0.y)*step(q0.x+q0.y,1.75); }
          else { vec2 k0 = abs(ct)/S0; float ro = k0.x+k0.y; dib = step(ro,.5)*.55; dib = mix(dib,1.75,step(ro,.15)); dib = mix(dib,1.4,step(abs(ro-.5),.035)); }
          vec3 pa = papel(reg,0.), pb = papel(reg,1.), pm = papel(reg,4.), dia = mix(mix(pa,pb,.4), mix(mix(mix(pa,pb,min(dib,1.)),pm,max(0.,dib-1.)),papel(reg,3.),jn)*som, ve);
          float ym = floor(vCara.y*16.)/16., alta = step(4.5,vCara.w)*step(mat,.5)*step(.01,vCara.z), zo = alta*step(ym,1.75); // zócalo y molduras: solo en los muros altos
          float ta = mod(tx.x,1.25), tab = step(ta,.07), pan = step(.2,ta)*step(ta,1.1)*step(.35,ym)*step(ym,1.4), luzP = step(1.3,ym)*step(ym,1.4)-step(.35,ym)*step(ym,.45);
          vec3 zc = papel(reg,2.)*(1.-.5*tab*ve)*(1.+.22*pan+.35*luzP*step(.2,ta)*step(ta,1.1)); dia = mix(dia,zc,zo); float mo = alta*(step(1.75,ym)*step(ym,1.99)+step(vCara.w-.56,ym)*step(ym,vCara.w-.2)); dia = mix(dia,pm*(ym < 2.2 ? (ym < 1.82 ? .6 : 1.) : (ym < vCara.w-.44 ? .6 : 1.)),min(1.,mo));
          if (mat > .5) dia = mat < 1.5 ? papel(reg,2.)*(.9+.2*az) : mix(papel(reg,4.)*vec3(.62,.60,.62), papel(reg,2.), .3)*(.5+1.6*dot(base,vec3(.333)));
          dia *= .86+.28*ruido(vec2(u,vMundo.y)*.21); vec3 osc = dot(dia,vec3(.3,.55,.15))*vec3(.50,.46,1.05)*.72+dia*vec3(.26,.24,.42);
          base = mix(osc, dia, smoothstep(-.12,.12,d)); base = mix(base, revenido(max(h,0.)), (1.-smoothstep(.3,1.5,h))*step(0.,d)*.75);
          float hilo = 1. - smoothstep(0., max(.075, fwidth(d)*1.3), abs(d)), onda = length(vMundo.xz-uPaso.xy), pasa = pow(.5+.5*sin(onda*.42 - uPaso.z), 10.)*uEstilo*smoothstep(90.,20.,onda);
          brillo += vec3(${rgb(P.hilo)}) * hilo * (1.35 + pasa*2.2); brillo += vec3(${rgb(P.bronce)}) * exp(-abs(d)*(2.6-1.2*pasa)) * (pasa*.55 + noche*.16);
          float yb = mix(vDato.x, vDato.y, uLinea.y), moja = step(yl, vMundo.y) * step(vMundo.y, yb + .6) * uLinea.z; base *= 1. - .35*moja; brillo += vec3(${rgb(P.hilo)})*moja*.22;
          if (nitido > 0. && mat > 1.5 && mat < 2.5) { // sillares: cada región corta y traba la piedra a su manera
            vec2 S = reg < .5 ? vec2(5.4,3.2) : reg < 1.5 ? vec2(2.3,4.8) : reg < 2.5 ? vec2(4.6,1.7) : vec2(6.6,2.6);
            float fila = floor(vMundo.y/S.y), us = u + h21(vec2(fila,7.+reg))*S.x*.8, col = floor(us/S.x); vec2 q = vec2(us-col*S.x, vMundo.y-fila*S.y); float pieza = h21(vec2(col,fila));
            if (reg > 2.5 && pieza > .45) { float cor = (q.x + (q.y-S.y*.5)*.55) - S.x*.5; q.x = cor < 0. ? S.x*.5 + cor + 1e-3 : cor; S.x = q.x > S.x*.5 ? S.x : S.x*.5; } // en EL FILO, sillares partidos al sesgo
            vec2 b = min(q, S-q), lado = sign(S*.5-q); float junta = min(b.x,b.y), af = max(.02, fwidth(junta)*1.2);
            base *= mix(1., .84 + .32*pieza, nitido); base *= 1. - .55*(1.-smoothstep(.02,.02+af,junta))*nitido;
            float bis = reg > 1.5 && reg < 2.5 ? .2 : .13; vec2 ch = lado*(1.-smoothstep(0.,bis,b)); relieve += (eU*-ch.x + eV*-ch.y)*.85*nitido;
            if (cerca > 0.) {
              float v = fract(pieza*7.3), m2 = min(b.x,b.y); // tres labras: marco hundido, cincelado y marca de herrero
              float marco = (1.-smoothstep(.015,.035,abs(m2-.36))) - .8*(1.-smoothstep(.015,.035,abs(m2-.41))); float usa = step(.3,v)*step(.8,S.y);
              base *= 1. - cerca*.42*marco*usa; relieve += (b.x < b.y ? eU*lado.x : eV*lado.y)*usa*cerca*.9*(1.-smoothstep(.0,.05,abs(m2-.385)));
              float cin = fract((q.x*(v > .5 ? 1. : -1.) + q.y)*2.6); base *= 1. - cerca*.2*step(v,.62)*step(.42,m2)*smoothstep(.62,.7,cin)*smoothstep(1.,.92,cin);
              vec2 rv = vec2(b.x-.2, abs(b.y-.2)); float rr = length(rv); if (reg < 1.5 || reg > 2.5) { base = mix(base, base*(rr < .05 ? 1.8 : .45), cerca*(1.-smoothstep(.07,.09,rr))); relieve += (eU*rv.x*lado.x+eV*(b.y-.2)*lado.y)*-9.*step(rr,.08)*cerca; }
              if (v > .86) { vec2 g = q-S*.5; float s1 = length(g); float gl = min(abs(s1-.42), max(abs(g.y+g.x*.18), s1-.62)); base *= 1. - .5*cerca*(1.-smoothstep(.02,.045,gl)); }
            }
            if (reg > 1.5 && reg < 2.5) { float chorro = smoothstep(.62,.9,ruido(vec2(u*1.9,vMundo.y*.13+3.))); base = mix(base, vec3(.2,.42,.36)*(.6+.5*pieza), chorro*.42*nitido); }
            else if (reg < .5) base *= 1. - .38*smoothstep(.5,.85,ruido(vec2(u*.5,vMundo.y*.16)))*smoothstep(9.,0.,vMundo.y-vDato.x+3.);
          }
          if (d < 0. && d > -1.5 && nitido > 0.) base = mix(base, base*1.7, smoothstep(.72,.9,ruido(vec2(u*1.6,vMundo.y*.1)))*smoothstep(-1.5,-.1,d)*.5*nitido);
        } else if (mat < 3.5 && esPiso > .5) {
          vec2 s = vMundo.xz; float L = reg < .5 ? 2.6 : reg < 1.5 ? 3.4 : reg < 2.5 ? 2. : 4.2; vec2 cel = floor(s/L), q = s - cel*L; float pieza = h21(cel+reg);
          if (reg > .5 && reg < 1.5 || pieza > .72) { q.x = mod(q.x, L*.5); } vec2 S = vec2(reg > .5 && reg < 1.5 || pieza > .72 ? L*.5 : L, L), b = min(q, S-q), lado = sign(S*.5-q); float junta = min(b.x,b.y);
          { vec2 c0 = floor((floor(s*16.)+.5)/16./(reg > 1.5 && reg < 2.5 ? 1. : 1.5)); float aj = mod(c0.x+c0.y,2.), vp = 1.-smoothstep(.5,1.4,max(fwidth(s.x),fwidth(s.y))*8.); vec3 cl = mix(losa(reg,0.),losa(reg,1.),mix(.42,aj,vp)); cl *= .9+.2*h21(c0+3.); base = mat > 1.5 ? mix(base*1.4, cl, .6) : cl; } base *= .8 + .4*ruido(vMundo.xz*.17); base *= 1. - .5*(1.-smoothstep(.02,.02+max(.03,fwidth(junta)),junta))*nitido; // manchado del paso, a otra escala que la losa
          brillo += mix(uNiebla,uCenit,.6)*pow(1.-clamp(mira.y/max(lejos,.01),0.,1.),4.)*(.1+.2*pieza)*(.25+.75*uDia)*nitido;
          vec2 ch = lado*(1.-smoothstep(0.,.12,b)); relieve -= vec3(ch.x,0.,ch.y)*.6*nitido;
          if (cerca > 0.) { float m2 = junta; base *= 1. - cerca*.32*(1.-smoothstep(.014,.034,abs(m2-.24))); float cin = fract((q.x+q.y*(pieza > .5 ? 1. : -1.))*2.2); base *= 1. - cerca*.13*step(.3,m2)*step(pieza,.5)*smoothstep(.6,.7,cin); }
          base *= 1. - .3*(1.-smoothstep(.0,.9,e)) ; // el borde gastado se oscurece antes del canto
        }
        if (mat < 1.5 && vNorm.y < -.7) { // techo: casetones hundidos entre vigas
          float L = reg < .5 ? 3.6 : reg < 1.5 ? 2.8 : reg < 2.5 ? 3.2 : 4.4; vec2 g = vMundo.xz; if (reg > 2.5) g = vec2(g.x+g.y, g.x-g.y)*.7071; vec2 q = mod(g, L), b = min(q, L-q), la = sign(L*.5-q); float j = min(b.x,b.y), v1 = smoothstep(.42,.5,j)-smoothstep(.62,.7,j), v2 = smoothstep(.78,.84,j)-smoothstep(.94,1.,j); vec2 ch = b.x < b.y ? vec2(la.x,0.) : vec2(0.,la.y);
          relieve += vec3(ch.x,0.,ch.y)*(v1*1.1 - v2*.7)*nitido; base = mix(papel(reg,2.), papel(reg,0.), step(.7,j))*1.1; base *= mix(1., mix(1.25,.7,smoothstep(.42,.9,j)), nitido); float fl = length(q-L*.5); base = mix(base, base*1.7, nitido*(1.-smoothstep(.03,.07,abs(fl-L*.13))));
        }
        if (mat < 3.5 || (mat > 7.5 && mat < 8.5)) { // piedra picada o metal martillado, a dos escalas
          float k = mix(.95, .8, esMet)*nitido; relieve *= 1.; relieve += (tU*(tG.x-.5) + tV*(tG.y-.5))*(esMet > .5 ? 2.1 : 1.)*k + (tU*(tF.y-.5) + tV*(tF.x-.5))*1.5*cerca; float gr = esMet > .5 ? 1. : .42; base *= mix(1., (.5+1.*tG.b), k*gr)*mix(1., .66+.68*tF.b, cerca*gr); if (mat > 1.5) { float lm = dot(base,vec3(.3,.55,.15)); base = max(mix(vec3(lm),base,1.35),0.)*1.2; } base = mix(base, base*mix(.62,1.55,esMet), tG.a*.55*nitido);
        }
        if (vCara.z > .01) { // canto pulido de cada arista; de noche es lo que dice por dónde se pisa
          float an = clamp(min(vCara.z,vCara.w)*.08,.03,.14), f = (1. - smoothstep(an*.5, an*.5+max(.02,fwidth(e)*1.2), e))*(1.-smoothstep(50.,200.,lejos)); f *= .3+.7*smoothstep(.34,.62,tG.b*.6+tF.b*.4); f *= smoothstep(.34,.1,fwidth(e)/min(vCara.z,vCara.w))*mix(.4,1.,smoothstep(.2,.9,min(vCara.z,vCara.w))); vec3 cc = mix(vec3(${rgb(P.canto)}), vec3(${rgb(P.hilo)}), esPiso*.5);
          base = mix(base, cc, f*(mat > 1.5 ? .6 : .42)); brillo += cc*f*noche*(esPiso > .5 ? .3 : .09);
        }
        if (mat > 3.5 && mat < 4.5) { // pared para correr: acero pavonado en azul, escamas de martillo y dos rieles de luz a la altura del pie
          float y = vCara.y/max(.1,vCara.w), bor = min(e,.5)*2.; vec2 g = vec2(vCara.x*1.5, vCara.y*2.4); float fi = floor(g.y); g.x += mod(fi,2.)*.5; vec2 c1 = vec2(fract(g.x)-.5, fract(g.y)); float es = length(c1*vec2(1.,.72)); relieve += (eU*c1.x + eV*(c1.y-.5))*-1.1*(1.-smoothstep(20.,50.,lejos));
          float onda = .5 + (ruido(vec2(vCara.x*.35,4.))-.5)*.3; base = mix(vec3(.035,.06,.16), vec3(.1,.2,.5), smoothstep(onda-.3,onda+.35,y)); base = mix(vec3(.2,.1,.24), base, smoothstep(.0,.55,bor)); base *= .72 + .5*smoothstep(.55,.2,es);
          float r = min(abs(y-.32),abs(y-.68))*vCara.w, fil = 1.-smoothstep(.05,.06+fwidth(r)*1.4,r), pulso = pow(.5+.5*sin(vCara.x*.55 - uT*5.),12.) + pow(.5+.5*sin(vCara.x*.55 + uT*5. + 2.),12.);
          base = mix(vec3(dot(base,vec3(.333))), base, .6)*.78; base *= 1. - .6*(1.-smoothstep(.07,.2,r)); brillo += (vec3(${rgb(P.correrF)})*fil*(.62 + 1.1*pulso) + vec3(${rgb(P.correr)})*(.025 + .2*exp(-r*5.)*(.4+pulso)))*esMuro;
        } else if (mat > 4.5 && mat < 5.5) { // hoja: lomo oscuro, filo claro y su propio hamon
          float k = vCara.x/max(.01,vCara.z), on = .42 + (ruido(vec2((vMundo.x+vMundo.y+vMundo.z)*.8,2.))-.5)*.3, dd = k-on; base = mix(vec3(.1,.11,.17), vec3(.62,.62,.58), smoothstep(-.03,.03,dd))*(.8+.3*ruido(vec2(vCara.x*40.,vCara.y*.7))); brillo += vec3(${rgb(P.hilo)})*(1.-smoothstep(.01,.03,abs(dd)))*.4;
          vec3 re = reflect(-normalize(mira), normalize(vNorm)); brillo += uSolColor*pow(max(dot(re,uSol),0.),20.)*.7*uDia + mix(uNiebla,uCenit,.5+.5*re.y)*.16;
        } else if (mat > 5.5 && mat < 6.5) { float rj = min(abs(fract(vCara.x*1.25)-.5), abs(fract(vCara.y*.8)-.5)); base = vec3(.03); brillo += mix(vec3(${rgb(P.purpura)})*.3, uSolColor*1.35, uDia)*smoothstep(.03,.06,rj)*smoothstep(0.,.1,e); }
        else if (mat > 6.5 && mat < 7.5) { float n = ruido(vMundo.xy*1.7+vMundo.z+vec2(0.,-uT*.8)); base = vec3(.05); brillo += mix(vec3(.5,.07,.01), vec3(1.5,.62,.16), smoothstep(.3,.85,n + .12*sin(uT*3.+vMundo.x))); }
        else if (mat > 8.5) { base = vec3(.04); brillo += mix(vec3(1.5,.62,.14), vec3(2.3,1.75,.95), smoothstep(.35,.9,abs(dot(normalize(vNorm),normalize(mira)))))*(.88+.12*sin(uT*13.+vMundo.x*7.+vMundo.z*5.)); } // llama de vela
        if (reg > 1.5 && reg < 2.5 && mat < 4.5) { float ya = vMundo.y - vDato.x + 3.4, k = smoothstep(6.,.5,ya)*smoothstep(70.,20.,lejos); if (k > 0.) { vec2 c = (esPiso > .5 ? vMundo.xz : vec2(u,vMundo.y*1.4))*.8; float n = ruido(c+vec2(uT*.55,-uT*.2)+ruido(c*1.7-uT*.3)); brillo += vec3(${rgb(P.cobre)})*k*(1.-smoothstep(.0,.06,abs(n-.5)))*.07*(.35+.65*uDia); } } // el agua mueve su luz en la piedra
        float pie = smoothstep(0., 5., vMundo.y - (vDato.x - 5.)); base *= mix(.74, 1., pie);
        diffuseColor.rgb = base;`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        vec3 nR = normalize(vNorm + relieve*(gl_FrontFacing ? 1. : -1.)); normal = normalize((viewMatrix*vec4(nR,0.)).xyz);
        brillo += diffuseColor.rgb*pow(max(dot(nR,normalize(mira)),0.),14.)*cerca*esMetB*(.2+.12*noche);
        if ((mat > 7.5 && mat < 8.5) || (mat > 1.5 && mat < 3.5)) { vec3 oj = -normalize(mira), rf = reflect(oj, nR); float fr = pow(1.-max(dot(-oj,nR),0.),4.), mt = step(7.5,mat); brillo += (mix(uNiebla*.6, mix(uNiebla,uCenit,.6)*(.35+.65*uDia), smoothstep(-.4,.7,rf.y))*(.05*mt+.34*fr) + uSolColor*pow(max(dot(rf,uSol),0.),22.)*(.1+.4*mt)*uDia)*(.3+tG.b)*(1.-smoothstep(60.,160.,lejos)); }`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        outgoingLight += brillo; float nk = smoothstep(uRango.x, uRango.y, lejos)*uRango.z; nk = max(nk, smoothstep(-30.,-95., vMundo.y - cameraPosition.y)*.55*smoothstep(20.,90.,lejos));
        outgoingLight = mix(outgoingLight, mix(uNiebla, uCenit, .22*smoothstep(-40.,90.,vMundo.y-cameraPosition.y)), nk);
        #include <opaque_fragment>`); aPsx(s, true);
  };
  return m;
}

const VERT = /* glsl */ `varying vec3 vMundo; varying vec3 vNorm; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; }`;
/** Acero fundido: costra oscura que se abre sobre metal vivo. */
/** La noche enterrada: donde no hay piso, niebla que se arremolina, y ojos que se abren a mirar quién viene. Tocarla es caer. */
export const matBruma = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uAlfa: { value: 1 }, uFase: { value: 0 } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uAlfa,uFase; uniform vec3 uNiebla,uRango; varying vec3 vMundo; varying vec2 vUv; float hb(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  float nb(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hb(i),hb(i+vec2(1.,0.)),f.x),mix(hb(i+vec2(0.,1.)),hb(i+vec2(1.,1.)),f.x),f.y); }
  void main(){ vec2 p = vMundo.xz*.17 + uFase; vec2 w = vec2(nb(p+uT*.09),nb(p.yx+4.-uT*.11)); float f = nb(p*1.6+w*2.6-uT*.06)*.62 + nb(p*4.3-w*3.2+uT*.14)*.38;
    vec3 c = mix(vec3(.010,.006,.026), vec3(.17,.075,.30), smoothstep(.34,.72,f)); c += vec3(.40,.22,.80)*smoothstep(.62,.86,f)*.34;
    if (uFase < .5) { vec2 g = vMundo.xz/6.5, id = floor(g), q = (fract(g)-.5)*6.5 - (vec2(hb(id),hb(id+9.))-.5)*2.6; float ab = smoothstep(.35,.8,sin(uT*.55+hb(id+3.)*40.)), b = ab*.34*(1.-q.x*q.x/.95), ojo = step(abs(q.y),b)*step(abs(q.x),.97)*step(.35,hb(id+5.)); c = mix(c, vec3(1.5,1.0,.42)*(1.-step(length(q),.2)*.97), ojo); }
    float l = smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(c,uNiebla,l*.7), uAlfa*(uFase < .5 ? .97 : smoothstep(.38,.8,f)*.7)); }` });
export const matFundido = (): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uNiebla; uniform vec3 uRango; varying vec3 vMundo; varying vec3 vNorm; ${RUIDO}
  void main(){ vec2 p = abs(vNorm.y) > .5 ? vMundo.xz : vec2(vMundo.x+vMundo.z, vMundo.y*2.+uT*3.); vec2 f = vec2(ruido(p*.22+uT*.09), ruido(p*.22+7.-uT*.07))*3.; float n = ruido(p*.45+f), g = 1.-abs(2.*ruido(p*.85+f*1.4+uT*.12)-1.);
    float c = smoothstep(.55,.98,g*.65+n*.5); vec3 k = mix(vec3(.16,.025,.02), vec3(${rgb(P.peligro)})*1.15, smoothstep(.1,.6,c)); k = mix(k, vec3(1.,.72,.3)*1.7, smoothstep(.6,1.,c)); k += vec3(.35,.07,.01)*(.6+.4*sin(uT*1.3+n*6.));
    float l = smoothstep(uRango.x, uRango.y, distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(k,uNiebla,l),1.); }` });
/** Corriente de aire: hebras que corren en la dirección del soplo. */
export const matViento = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: U.uT, uVel: { value: 1 }, uTam: { value: new Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT, uVel; uniform vec3 uTam; varying vec2 vUv; ${RUIDO}
  void main(){ float c = floor(vUv.x*uTam.x*1.7), r = h21(vec2(c,2.)), x = fract(vUv.x*uTam.x*1.7)-.5, y = vUv.y*uTam.y; float k = fract((y - uT*uVel*(.7+.6*r))/9. + r); float s = smoothstep(.0,.65,k)*smoothstep(1.,.93,k)*smoothstep(.1,.015,abs(x))*step(.74,r)*smoothstep(5.,17.,1./gl_FragCoord.w); // pocas hebras, y ninguna encima de los ojos
    float b = smoothstep(0.,.1,vUv.y)*smoothstep(1.,.8,vUv.y); gl_FragColor = vec4(vec3(${rgb(P.gancho)})*s*b*.24, s*b); }` });
/** Haz de luz que se deshace al acercarse a la cámara: avisa por dónde pasa sin tapar la pantalla. */
export const matHaz = (h: number, k: number): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uC: { value: new Color(h).multiplyScalar(k) } }, vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC*smoothstep(1.5,7.,1./gl_FragCoord.w),1.); }' });
/** Cuerpo de enemigo: hierro negro, canto claro, relleno de aviso de pies a cabeza y corte plano al morir. */
export function matEnemigo(alto: number): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, vertexColors: true, uniforms: { uMetal: TEX.metal, uCenit: U.uCenit, uSolColor: U.uSolColor, uAviso: { value: 0 }, uGolpe: { value: 0 }, uAlto: { value: alto }, uCanto: { value: new Color(P.canto) }, uPlano: { value: new Vector4(0, 1, 0, 1e6) }, /** Calor del corte: 1 recién partido, 0 frío. */ uCalor: { value: 0 }, uNace: { value: 1 }, /** 1 al rojo, -1 quebrado por el agua. */ uTemple: { value: 0 }, uNiebla: U.uNiebla, uRango: U.uRango, uSol: U.uSol, uDia: U.uDia, uT: U.uT, uY: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm, vPos, vCol, vLocal; varying float vAlto; uniform float uY; void main(){ vPos = position; vCol = color; vLocal = normal; vCara = cara; vDato = dato; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vAlto = w.y - uY; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform float uAviso,uGolpe,uAlto,uNace,uT,uTemple,uDia,uCalor; uniform vec4 uPlano; uniform vec3 uCanto,uNiebla,uRango,uSol,uCenit,uSolColor; uniform sampler2D uMetal; uniform mat4 modelMatrix; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm, vPos, vCol, vLocal; varying float vAlto;
    float gr(vec2 p){ return fract(52.9829*fract(dot(floor(p),vec2(.06711,.00584)))); }
    void main(){ if (dot(uPlano.xyz,vMundo)-uPlano.w > 0.) discard; float lejos = distance(vMundo,cameraPosition); if (smoothstep(.16,.42,lejos) < gr(gl_FragCoord.xy)) discard; // lo que toca la cámara se deshace
      if (!gl_FrontFacing && uPlano.w < 1e5) { gl_FragColor = vec4(mix(vec3(${rgb(P.paja)})*.42, mix(vec3(${rgb(P.peligro)})*1.5, vec3(2.1,1.6,.8), smoothstep(.45,1.,uCalor)), smoothstep(0.,.35,uCalor)),1.); return; }
      // chapa martillada: relieve y desgaste por el eje dominante de la pieza, brillo de sol y reflejo del cielo de la sala
      vec3 v = normalize(cameraPosition-vMundo), al = abs(vLocal), pt = vPos*(uAlto > 3.5 ? .42 : .95); vec2 tu = al.x > al.y && al.x > al.z ? pt.zy : al.y > al.z ? pt.xz : pt.xy; vec4 mt = texture2D(uMetal, tu); vec2 g = (mt.xy-.5)*(1.-smoothstep(9.,26.,lejos)*.7);
      vec3 gl = al.x > al.y && al.x > al.z ? vec3(0.,g.y,g.x) : al.y > al.z ? vec3(g.x,0.,g.y) : vec3(g,0.); vec3 n = normalize(normalize(vNorm)*(gl_FrontFacing ? 1. : -1.) + mat3(modelMatrix)*gl*(1.5-.95*step(.5,vDato.y)));
      float nl = dot(n,uSol), luz = max(nl,0.), hemi = .5+.5*n.y, nv = max(dot(n,v),0.); vec3 re = reflect(-v,n), cielo = mix(uNiebla*.55, mix(uNiebla,uCenit,.6)*(.35+.65*uDia), smoothstep(-.35,.65,re.y));
      float bo = vCara.z > .001 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1., esc = uAlto > 3.5 ? 2.6 : 1.; float esm = step(.5,vDato.y), gasta = esm*smoothstep(.52,.7,mt.a*.75+.5*smoothstep(.035*esc,.0,bo)*(.4+mt.b)); // la pintura se come primero en los cantos
      vec3 vivo = max(mix(vec3(dot(vCol,vec3(.3,.55,.15))),vCol,1.4),0.)*1.3, pinta = mix(vivo*mix(1.,.8,esm), vec3(.2,.215,.25), gasta*.85); if (vDato.x > 1.5) { float q = clamp(bo/(.075*esc)+(mt.b-.5)*1.1,0.,1.); pinta = mix(vec3(${rgb(P.paja)}), vec3(${rgb(P.bronce)}), smoothstep(.0,.22,q)); pinta = mix(pinta, vec3(${rgb(P.purpura)}), smoothstep(.2,.45,q)); pinta = mix(pinta, vec3(${rgb(P.azul)}), smoothstep(.45,.75,q)); pinta = mix(pinta, vec3(.42,.46,.54), smoothstep(.75,1.,q))*.85; } // acero revenido: del filo de paja al azul
      vec3 c = pinta*mix(.6+.7*mt.b, .82+.28*mt.b, esm)*(mix(uSolColor,vec3(1.),.5)*luz*1.9*(.3+.7*uDia) + mix(uNiebla,uCenit,hemi)*(.55+.9*hemi)); c = mix(c, c*1.5+.02, mt.a*.4*(1.-esm)); c += cielo*(.05+.55*pow(1.-nv,4.))*(.5+mt.b*.7); c += uSolColor*pow(max(dot(re,uSol),0.),26.)*(.25+.75*mt.b)*.75*uDia;
      float e = vCara.z > .001 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1., w = max(uAlto > 3.5 ? .04 : .016, fwidth(e)*1.2), f = (1.-smoothstep(w*.4,w*(.7+.9*mt.b),e))*(.45+.55*smoothstep(.3,.6,mt.b)); float rim = pow(clamp(1.-dot(v,normalize(vNorm)),0.,1.),3.);
      c += mix(uCanto, vec3(${rgb(P.peligro)})*1.5, max(uTemple,0.)*.75)*(f*(.22+.5*(1.-uDia))*(1.-.6*esm) + rim*(.12+.4*(1.-uDia))); c += vec3(${rgb(P.peligro)})*max(uTemple,0.)*(.42+.14*sin(uT*3.+vAlto*4.))*smoothstep(1.05,.05,vAlto/uAlto);
      if (vDato.x > 2.5) c = mix(vec3(${rgb(P.solBajo)})*1.3, vec3(${rgb(P.solInicio)})*2.1, .6+.4*sin(uT*17.+vMundo.y*9.)*.5+.2); // llama: siempre encendida
      if (uTemple < -.02) { float g1 = abs(fract(dot(vMundo,vec3(1.7,1.1,-.9)) + .35*sin(vMundo.y*7.))-.5), g2 = abs(fract(dot(vMundo,vec3(-.8,2.3,1.5)))-.5), gr2 = smoothstep(.06,.0,min(g1,g2)); c = mix(c, vec3(${rgb(P.cobre)})*.34 + vec3(${rgb(P.hilo)})*gr2, -uTemple*.85); }
      if (vDato.x > .5 && vDato.x < 1.5) c = vec3(${rgb(P.paja)})*(.42+.5*luz+.2*n.y+.32*nv*mt.b+.5*uGolpe) + vec3(${rgb(P.hilo)})*(.35*f+.5*pow(max(dot(re,uSol),0.),18.)); if (vDato.x > 1.5) c = mix(c, mix(vec3(.75,.27,.07), vec3(1.25,.86,.42), smoothstep(.35,1.,uAviso))*(.6+.55*nv*mt.b+.4*f), smoothstep(.02,.45,uAviso)); // solo se enciende cuando va a pegar
      float sube = uAviso*uAlto*1.02 - vAlto, lleno = step(0.,sube)*step(.01,uAviso); c = mix(c, c*.55+mix(vec3(${rgb(P.bronce)}), vec3(${rgb(P.hilo)}), smoothstep(.35,1.,uAviso))*(.5+.35*nv*mt.b+.35*luz), lleno*(.62+.25*step(.92,uAviso))*(1.-.4*f)); c += vec3(${rgb(P.hilo)})*1.1*exp(-abs(sube)*(uAlto > 3.5 ? 9. : 22.))*step(.01,uAviso)*step(uAviso,.97); // el calor sube por el cuerpo con una línea viva al frente
      c = mix(c, vec3(1.35,1.2,1.), uGolpe*(uAlto > 3.5 ? .2 : .5)); // en un jefe el golpe se nota sin encandilar
      if (uCalor > 0.) c += mix(vec3(${rgb(P.peligro)})*1.7, vec3(2.2,1.5,.6), uCalor*uCalor)*uCalor*exp(-max(uPlano.w-dot(uPlano.xyz,vMundo),0.)*9.); c = mix(vec3(${rgb(P.canto)})*1.6, c, smoothstep(.0,.9,uNace)); c = mix(c, uNiebla, smoothstep(uRango.x,uRango.y,lejos)*uRango.z*.75); gl_FragColor = vec4(c,1.); }` });
}
/** Arma en primera persona: la hoja lleva la misma línea que los muros. */
export function matArma(): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, uniforms: { uMetal: TEX.metal, uCenit: U.uCenit, uNiebla: U.uNiebla, uSol: { value: new Vector3(0.4, 0.8, 0.4) }, uAmb: { value: new Color(P.ambiente) }, uFrac: { value: 0.2 }, uBrillo: { value: 0 }, uT: U.uT },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista, vLocal; void main(){ vLocal = normal; vCara = cara; vDato = dato; vPos = position; vCol = color; vec4 w = modelViewMatrix*vec4(position,1.); vVista = -w.xyz; vNorm = normalize(normalMatrix*normal+1e-5); gl_Position = projectionMatrix*w; }`, vertexColors: true,
    fragmentShader: /* glsl */ `uniform vec3 uSol,uAmb; uniform float uFrac,uBrillo,uT; uniform vec3 uCenit,uNiebla; uniform sampler2D uMetal; uniform mat4 modelViewMatrix; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista, vLocal; ${RUIDO}
    void main(){ vec3 al = abs(vLocal), pt = vPos*3.1; vec2 tu = al.x > al.y && al.x > al.z ? pt.zy : al.y > al.z ? pt.xz : pt.xy; vec4 mt = texture2D(uMetal, tu); vec2 g = mt.xy-.5; float hoja = step(.5,vDato.x)*step(vDato.x,1.5); vec3 gl = (al.x > al.y && al.x > al.z ? vec3(0.,g.y,g.x) : al.y > al.z ? vec3(g.x,0.,g.y) : vec3(g,0.))*(1.-hoja*.85);
      vec3 n = normalize(normalize(vNorm)*(gl_FrontFacing?1.:-1.) + mat3(modelViewMatrix)*gl*1.15), v = normalize(vVista), re = reflect(-v,n); float l = max(dot(n,uSol),0.), s = pow(max(dot(reflect(-uSol,n),v),0.),28.); float fr = pow(1.-max(dot(n,v),0.),4.), hemi = .5+.5*n.y; vec3 cielo = mix(uNiebla*.5, mix(uNiebla,uCenit,.55), smoothstep(-.4,.7,re.y)); vec3 c = vCol*(.6+.7*mt.b)*(uAmb*(.55+1.*hemi) + vec3(1.,.93,.78)*l*1.35); c = mix(c, c*1.7+.012, mt.a*.6); c += cielo*(.06+.5*fr)*(.4+.8*mt.b)*(vCol*2.+.25);
      if (vDato.x > .5 && vDato.x < 1.5) { float k = vDato.y, on = (ruido(vec2(k*26.,1.))-.5)*.35, z = vDato.z + on; vec3 no = vec3(.12,.13,.22), di = mix(vec3(${rgb(P.paja)}), vec3(.95,.93,.86), .45); float cam = smoothstep(-.06,.06,z-.45); vec3 h = mix(no, di, cam*step(uFrac,k) + step(k,uFrac)*.12*cam);
        float corte = 1.-smoothstep(.004,.016,abs(k-uFrac)); c = h*(.45+.7*l) + s*.9 + vec3(${rgb(P.hilo)})*corte*1.4; vec3 rev = k < .35 ? vec3(${rgb(P.azul)}) : k < .7 ? vec3(${rgb(P.purpura)}) : vec3(${rgb(P.bronce)}); c = mix(c, rev*2.4, uBrillo*.75); }
      if (vDato.x > 1.5) c = vCol*(1.1+uBrillo*1.4);
      float e = vCara.z > .0005 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1.; if (vDato.x < .5) c += vec3(${rgb(P.canto)})*(1.-smoothstep(.0004,.0016,e))*smoothstep(.25,.6,mt.b)*(.1+.42*l) + s*(.2+.5*mt.b)*(vCol+.15); gl_FragColor = vec4(c,1.); }` });
}
/** Cielo: la noche sube desde abajo con el mismo borde que los muros, y el sol está cortado por una hendidura. */
export const matCielo = (): ShaderMaterial => new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { ...U, uCorte: { value: 0 } }, vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww; }`, fragmentShader: /* glsl */ `
  uniform float uT,uCorte,uDia; uniform vec4 uLinea; uniform vec3 uNiebla,uCenit,uSol,uSolColor; varying vec3 vD; ${RUIDO}
  void main(){ vec3 d = normalize(vD); float az = atan(d.x,d.z), el = asin(clamp(d.y,-1.,1.)); float solEl = asin(uSol.y), borde = mix(-.12, solEl*.9, smoothstep(.05,1.,uLinea.x)) + (ruido(vec2(az*7.,2.))-.5)*.09 + (ruido(vec2(az*31.,5.))-.5)*.025; float h = el - borde;
    vec3 noche = mix(uNiebla*.62, uNiebla, smoothstep(-.7,.05,el)); vec3 c = mix(uNiebla*1.25, uCenit, smoothstep(0.,.75,h)); c = mix(vec3(${rgb(P.purpura)}), c, smoothstep(.02,.16,h)); c = mix(vec3(${rgb(P.azul)}), c, smoothstep(0.,.055,h)); c = mix(noche, c, smoothstep(-.004,.004,h)); c += vec3(${rgb(P.hilo)})*(1.-smoothstep(.0,.0042,abs(h)))*.8;
    c *= 1. + .012*sin(el*170. + ruido(vec2(az*3.,el*8.))*6.)*smoothstep(0.,.1,h);
    vec3 r = normalize(cross(uSol,vec3(0.,1.,0.))), up = cross(r,uSol); vec2 q = vec2(dot(d,r),dot(d,up)); float del = step(0.,dot(d,uSol)); q.y -= sign(q.y)*uCorte*.05; float a = length(q);
    float tam = mix(1.5,1.,uDia); a /= tam; q /= tam; float disco = (1.-smoothstep(.062,.0635,a))*del, hend = smoothstep(.0026,.0036,abs(q.y+q.x*.18)); c += uSolColor*(exp(-a*7.)*.5 + exp(-a*26.)*.55)*del*smoothstep(-.05,.02,h); c = mix(c, uSolColor*2.6, disco*hend*step(0.,h+.02));
    float nube = ruido(vec2(az*9.+uT*.01, el*26.))*ruido(vec2(az*23.,el*60.)); c = mix(c, uNiebla*1.5, smoothstep(.25,.6,nube)*smoothstep(-.02,-.3,el)*.5); float es = h21(floor(vec2(az*160.,el*160.))); vec2 ef = fract(vec2(az*160.,el*160.))-.5; c += vec3(.8,.85,1.)*step(.985,es)*(1.-smoothstep(.05,.2,length(ef)))*(1.-uDia)*smoothstep(.05,.4,el)*.7; gl_FragColor = vec4(c,1.); }` });
/** Agua de temple: azul hondo, vetas de cobre que corren con la corriente y reflejos de paja. */
/** Lo que el agua sabe de su sala: hasta dónde llega, los muros y techo que refleja, la altura de la línea y los sólidos que la cortan. */
export interface Cuenca { borde: Vector4; techo: number; linea: Vector2; cajas: { c: Vector4; y: Vector2 }[] }
const CAJAS = 8;
/** Agua de temple: honda y fría, con espuma recortada en las orillas, ondas donde algo la toca y el reflejo de los muros con su línea. */
export function matAgua(q: Cuenca): ShaderMaterial {
  const cajas = Array.from({ length: CAJAS }, (_, i) => q.cajas[i]?.c ?? new Vector4(1e6, 1e6, 0, 0)), altos = Array.from({ length: CAJAS }, (_, i) => q.cajas[i]?.y ?? new Vector2());
  return new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uCenit: U.uCenit, uSol: U.uSol, uSolColor: U.uSolColor, uDia: U.uDia, uLinea: U.uLinea, uPaso: U.uPaso, uEstela: U.uEstela, uOndas: U.uOndas, uCorre: { value: new Vector3() }, uBorde: { value: q.borde }, uTecho: { value: q.techo }, uYY: { value: q.linea }, uCajas: { value: cajas }, uAltos: { value: altos } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uDia,uTecho; uniform vec3 uNiebla,uRango,uCorre,uCenit,uSol,uSolColor; uniform vec4 uLinea,uPaso,uEstela,uBorde,uOndas[6],uCajas[${CAJAS}]; uniform vec2 uYY,uAltos[${CAJAS}]; varying vec3 vMundo,vNorm; ${RUIDO}
  void main(){ float v = length(uCorre.xz), lejos = distance(vMundo,cameraPosition); vec2 d = v > .1 ? uCorre.xz/v : vec2(.6,.8), l = vec2(-d.y,d.x), p = vMundo.xz, q = vec2(dot(p,l), dot(p,d) - uT*(v > .1 ? v*.55 : .5));
    float a = ruido(vec2(q.x*(v > .1 ? 1.3 : .5), q.y*(v > .1 ? .16 : .42)) + ruido(p*.3 + uT*.1)*1.2), b = ruido(q*.23+9.), cerca = 1.-smoothstep(30.,70.,lejos);
    float e = min(min(p.x-uBorde.x,uBorde.z-p.x),min(p.y-uBorde.y,uBorde.w-p.y)); for (int i = 0; i < ${CAJAS}; i++) { vec2 k = abs(p-uCajas[i].xy)-uCajas[i].zw; float s = length(max(k,0.))+min(max(k.x,k.y),0.); if (vMundo.y > uAltos[i].x-.1 && vMundo.y < uAltos[i].y) e = min(e, max(s,0.)); }
    float rz = ruido(p*1.3+uT*.4), espuma = step(e, .1+.34*rz) + .55*smoothstep(.07,.03,abs(e-(.62+.5*rz+.22*sin(uT*.8+p.x*.2+p.y*.2)))), aro = 0.;
    for (int i = 0; i < 6; i++) { float t = uT-uOndas[i].z; if (t < 2.4) { float r = distance(p,uOndas[i].xy), f = .3+t*5.; aro += (smoothstep(.5,.0,abs(r-f)) + .6*smoothstep(.35,0.,abs(r-f*.6)))*uOndas[i].w*(1.-t/2.4); } }
    if (uEstela.z > .01) { vec2 r = p-uPaso.xy; float at = -dot(r,uEstela.xy), la = abs(dot(r,vec2(-uEstela.y,uEstela.x))); if (at > -.4 && at < 15.) { float m = 1.-max(at,0.)/15.; aro += uEstela.z*m*smoothstep(.3+at*.03,0.,abs(la-max(at,0.)*.3-.25))*1.4; espuma += uEstela.z*m*step(la,.25+at*.09)*step(.5,ruido(vec2(la*4.,at*.8+uT*9.))); } }
    aro *= cerca; espuma *= cerca; float veta = smoothstep(.05,.0,abs(a-.52));
    if (!gl_FrontFacing) { gl_FragColor = vec4(mix(vec3(.03,.2,.26), vec3(${rgb(P.vapor)})*.8, clamp(veta*.7+espuma*.5+aro*.6,0.,1.))*(.35+.65*uDia), .86); return; }
    vec3 n = normalize(vec3((a-.5)*.2+aro*.12, 1., (b-.5)*.24-aro*.1)), o = normalize(vMundo-cameraPosition), r = reflect(o,n); r.y = max(r.y,.015); float roza = pow(1.-clamp(-o.y,0.,1.),2.6);
    vec2 t2 = vec2(((r.x > 0. ? uBorde.z : uBorde.x)-vMundo.x)/r.x, ((r.z > 0. ? uBorde.w : uBorde.y)-vMundo.z)/r.z); float tt = min(t2.x,t2.y), y = vMundo.y + r.y*tt; vec3 refl = mix(uNiebla,uCenit,smoothstep(0.,.55,r.y))*vec3(.42,.68,.74); // el agua enfría todo lo que devuelve
    if (y < uTecho) { vec2 h = p+r.xz*tt; float yl = mix(uYY.x,uYY.y,uLinea.x) + (ruido(vec2((h.x+h.y)*.18,3.))-.5)*1.5, k = y-yl; refl = mix(vec3(.02,.085,.13), mix(vec3(.1,.3,.36), vec3(${rgb(P.paja)})*vec3(.5,.62,.6), smoothstep(.1,.7,k)*smoothstep(2.6,.8,k)), smoothstep(-.2,.2,k))*(.25+.75*uDia); refl += vec3(${rgb(P.hilo)})*smoothstep(.34,.0,abs(k))*.9; }
    else { float s = dot(r,uSol); refl += uSolColor*(step(.972,s)*step(.018,abs(r.y-uSol.y+(r.x-uSol.x)*.3))*1.3 + pow(max(s,0.),40.)*.35)*uDia; }
    vec3 c = mix(vec3(.012,.075,.115), vec3(.05,.27,.31), smoothstep(2.6,.0,e)*.7+b*.16)*(.4+.6*uDia); c = mix(c, refl, .1+.66*roza); c += vec3(${rgb(P.cobre)})*veta*(v > .1 ? .5 : .16)*(.35+.65*uDia); c = mix(c, vec3(${rgb(P.vapor)})*(.42+.5*uDia), clamp(espuma*.85+aro*.55,0.,.92));
    float vaho = smoothstep(.45,.85,ruido(p*.11+uT*.06)*.65+ruido(p*.27-uT*.09)*.45)*smoothstep(5.,26.,lejos); c = mix(c, vec3(${rgb(P.vapor)})*(.2+.42*uDia), vaho*.34); gl_FragColor = vec4(mix(c,uNiebla,smoothstep(uRango.x,uRango.y,lejos)*uRango.z), mix(.84,.97,max(roza,min(1.,espuma)))); }` });
}
/** Lo que se junta: disco de tiempo y gema de vida, con canto, brillo de metal y un destello que los recorre. `dato.x` = 1: aro de acero. */
export const matJoya = (h: number): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uSol: U.uSol, uNiebla: U.uNiebla, uRango: U.uRango, uC: { value: col(h) } }, vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato,vMundo,vNorm,vLocal; void main(){ vCara = cara; vDato = dato; vLocal = position; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vNorm = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uSol,uNiebla,uRango,uC; varying vec4 vCara; varying vec3 vDato,vMundo,vNorm,vLocal;
  void main(){ vec3 v = normalize(cameraPosition-vMundo), n = normalize(vNorm); float luz = max(dot(n,uSol),0.), rim = pow(1.-abs(dot(n,v)),2.), br = pow(max(dot(reflect(-v,n),normalize(uSol+vec3(0.,.4,0.))),0.),18.), e = vCara.z > .001 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1., pasa = smoothstep(.09,.0,abs(fract(dot(vLocal,vec3(.5,.7,.3))*.45-uT*.35)-.5));
    vec3 c = vDato.x > .5 ? vec3(.07,.075,.12)*(1.+3.*luz)+uC*.35*rim : uC*(.5+.5*luz+.18*n.y)+vec3(${rgb(P.hilo)})*(pasa*.7+rim*.35); c += vec3(${rgb(P.hilo)})*(br*.9+.55*smoothstep(.035,.015,e)*step(.001,vCara.z)); gl_FragColor = vec4(mix(c,uNiebla,smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z*.6),1.); }` });
/** Chorro de vapor: columna que sube a jirones. `uK`: 0 callado, hasta 1 reventando. */
export const matVapor = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uK: { value: 0 }, uTam: { value: new Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uK; uniform vec3 uTam; varying vec2 vUv; varying vec3 vMundo; ${RUIDO}
  void main(){ float x = abs(vUv.x-.5)*2., y = vUv.y, n = ruido(vec2(vUv.x*uTam.x*1.4, y*uTam.y*.45 - uT*7.)), m = ruido(vec2(vUv.x*uTam.x*3., y*uTam.y*.9 - uT*11.)); float s = smoothstep(.35,.62,n*.65+m*.45 - x*.32 - y*.12)*smoothstep(1.,.7,x)*smoothstep(1.,.72,y)*smoothstep(uK*1.15,uK*1.15-.2,y); gl_FragColor = vec4(vec3(${rgb(P.vapor)})*(.72+.4*m), s*.5*step(.01,uK)*smoothstep(1.,6.,distance(vMundo,cameraPosition))); }` });
/** Riel: acero oscuro con dos filos claros. `dato.x` son los metros desde el comienzo: por ahí corre la vibración de quien lo pisa. */
export const matRiel = (h: number): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uC: { value: col(h) }, /** metros, velocidad, segundos desde que lo pisaron y brillo */ uVibra: { value: new Vector4(0, 0, 9, 1) } }, vertexShader: /* glsl */ `
  uniform float uT; uniform vec4 uVibra; attribute vec3 dato; varying vec3 vMundo, vNorm; varying float vS, vLuz;
  void main(){ vS = dato.x; vLuz = dato.y; vNorm = normal; vec3 p = position; float d = abs(dato.x - uVibra.x), k = exp(-d*.16 - uVibra.z*2.6)*min(1., abs(uVibra.y)/14.); p.y += sin(d*2.4 - uVibra.z*46.)*.1*k; vec4 w = modelMatrix*vec4(p,1.); vMundo = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uC,uNiebla,uRango; uniform vec4 uVibra; varying vec3 vMundo,vNorm; varying float vS,vLuz;
  void main(){ float onda = exp(-abs(vS-uVibra.x)*.12 - uVibra.z*2.2), pasa = pow(.5+.5*sin(vS*.55-uT*5.), 14.); vec3 c = vLuz > .5 ? uC*(.85+.5*pasa+.45*onda)*uVibra.w : vec3(.055,.06,.09)*(1.+1.2*max(vNorm.y,0.)); c += vec3(${rgb(P.peligro)})*1.6*exp(-abs(vS-uVibra.x)*.55-uVibra.z*1.7)*min(1.,abs(uVibra.y)/18.); // el acero se calienta por donde pasaste
    c = mix(c, uNiebla, smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z*.7); gl_FragColor = vec4(c,1.); }` });
export const matLuz = (h: number, k = 1.4): ShaderMaterial => new ShaderMaterial({ uniforms: { uC: { value: col(h).multiplyScalar(k) }, uNiebla: U.uNiebla, uRango: U.uRango }, vertexShader: VERT, fragmentShader: /* glsl */ `uniform vec3 uC,uNiebla,uRango; varying vec3 vMundo,vNorm; void main(){ float cam = distance(vMundo,cameraPosition); if (smoothstep(.9,3.2,cam) < fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))) discard; float l = smoothstep(uRango.x,uRango.y,cam)*uRango.z*.7; gl_FragColor = vec4(mix(uC*(.75+.25*abs(vNorm.y)),uNiebla,l),1.); }` });
