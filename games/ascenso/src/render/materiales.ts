// Shaders del juego. La Línea de Temple vive acá: una misma línea ondulada recorre todos los muros y dice cuánto tiempo queda.
import { AdditiveBlending, BackSide, Color, DoubleSide, MeshLambertMaterial, ShaderMaterial, Vector3, Vector4, type IUniform } from 'three';
import { P, col } from './paleta.ts';

/** Uniformes compartidos por todo el mundo; la escena los escribe una vez por cuadro. */
export const U = {
  uT: { value: 0 }, /** x fracción visible 0..1, y borde del mojado, z humedad, w ancho del revenido */ uLinea: { value: new Vector4(0.22, 0.22, 0, 1) },
  uNiebla: { value: new Color(P.noche) }, uCenit: { value: new Color(P.paja) }, uRango: { value: new Vector3(30, 420, 0.86) }, uSol: { value: new Vector3(0, 1, 0) }, uSolColor: { value: new Color(P.solInicio) },
} satisfies Record<string, IUniform>;

export const RUIDO = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
const TEMPLE = /* glsl */ `
uniform float uT; uniform vec4 uLinea; uniform vec3 uNiebla; uniform vec3 uCenit; uniform vec3 uRango;
varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato;
${RUIDO}
float hamon(float u){ return (ruido(vec2(u*.18,3.))-.5)*1.5 + (ruido(vec2(u*.85,9.))-.5)*.5 + abs(fract(u*.31)-.5)*.35; }
vec3 revenido(float h){ // azul, púrpura, bronce, paja: los colores reales del acero al calentarse
  vec3 c = mix(vec3(${rgb(P.azul)}), vec3(${rgb(P.purpura)}), smoothstep(.25,.75,h)); c = mix(c, vec3(${rgb(P.bronce)}), smoothstep(.9,1.6,h)); return mix(c, vec3(${rgb(P.paja)}), smoothstep(1.7,3.3,h)); }
`;
export function rgb(h: number): string { const c = new Color(h); return [c.r, c.g, c.b].map((x) => x.toFixed(4)).join(','); }

/** Material del castillo: Lambert con sombras de three y la superficie de acero encima. */
export function matCastillo(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.uT, uLinea: U.uLinea, uNiebla: U.uNiebla, uCenit: U.uCenit, uRango: U.uRango });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cara; attribute vec3 dato; varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 mw = modelMatrix*vec4(position,1.); vMundo = mw.xyz; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); vCara = cara; vDato = dato;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${TEMPLE}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 brillo = vec3(0.); float lejos = distance(vMundo, cameraPosition), nitido = 1. - smoothstep(60.,170.,lejos);
        float esPiso = step(.7, vNorm.y), esMuro = step(abs(vNorm.y), .7), mat = vDato.z;
        float u = abs(vNorm.x) > abs(vNorm.z) ? vMundo.z : vMundo.x;
        vec3 base = diffuseColor.rgb;
        if (esMuro > .5 && mat < 3.5) {
          float yl = mix(vDato.x, vDato.y, uLinea.x) + hamon(u + vMundo.x*.13), d = vMundo.y - yl, h = d / uLinea.w;
          float dia = smoothstep(-.12,.12,d); vec3 alto = revenido(max(h,0.)) * (mat > .5 && mat < 1.5 ? .8 : 1.);
          base = mix(base, alto * mix(1., .82, step(1.5,mat)), dia);
          float hilo = 1. - smoothstep(0., max(.075, fwidth(d)*1.3), abs(d)); brillo += vec3(${rgb(P.hilo)}) * hilo * 1.5;
          float ashi = smoothstep(.72,.9,ruido(vec2(u*1.6,vMundo.y*.1))) * smoothstep(-1.5,-.1,d) * step(d,0.); base = mix(base, base*1.7, ashi*.5*nitido);
          float yb = mix(vDato.x, vDato.y, uLinea.y), moja = step(yl, vMundo.y) * step(vMundo.y, yb + .6) * uLinea.z; base *= 1. - .35*moja; brillo += vec3(${rgb(P.hilo)})*moja*.22;
          // hiladas de placas
          float fila = floor(vMundo.y/3.2), corr = h21(vec2(fila,7.))*4.; vec2 q = vec2(fract((u+corr)/5.4)*5.4, fract(vMundo.y/3.2)*3.2);
          float junta = min(min(q.x,5.4-q.x), min(q.y,3.2-q.y)), pieza = h21(vec2(floor((u+corr)/5.4),fila));
          base *= mix(1., .9 + .2*pieza, nitido); base *= 1. - .42*(1.-smoothstep(.03,.03+max(.03,fwidth(junta)*1.2),junta))*nitido; base *= 1. + .09*smoothstep(.06,.0,abs(junta-.1))*nitido;
          float prox = 1.-smoothstep(9.,24.,lejos); vec2 rq = vec2(min(q.x,5.4-q.x), min(q.y,3.2-q.y)); base *= 1. - prox*(.34*(1.-smoothstep(.012,.03,abs(junta-.36))) - .2*(1.-smoothstep(.012,.03,abs(junta-.395)))); // marco grabado
          base *= 1. - prox*.1*step(.36,junta)*step(.5,fract((q.x+q.y*(pieza > .5 ? 1. : -1.))/.62)); vec2 rv = vec2(min(rq.x, abs(rq.x-1.6)), rq.y); float rr = length(rv-vec2(rq.x < .8 ? .18 : 0., .18)); base = mix(base, base*(rr < .045 ? 1.7 : .5), prox*(1.-smoothstep(.06,.085,rr)));
        } else if (esPiso > .5 && mat < 3.5) {
          vec2 g = abs(fract(vMundo.xz/2.6)-.5)*2.6; float junta = 1.3 - max(g.x,g.y), pieza = h21(floor(vMundo.xz/2.6)); base *= mix(1., .88 + .24*pieza, nitido);
          base *= 1. - .4*(1.-smoothstep(.02,.02+max(.03,fwidth(junta)),junta))*nitido; base *= 1. - (1.-smoothstep(8.,22.,lejos))*.24*(1.-smoothstep(.012,.03,abs(junta-.2)));
        }
        base *= .94 + .12*ruido(vec2(u*.9, vMundo.y*7.)+vMundo.xz*.3)*nitido;
        float cerca = 1. - smoothstep(5.,17.,lejos); if (cerca > 0. && mat < 3.5) { // de cerca: cepillado, forja, remaches y rayones
          vec2 s = abs(vNorm.y) > .7 ? vMundo.xz : vec2(u + vMundo.y*.0, vMundo.y); float cep = ruido(vec2(s.x*3., s.y*58.))*.6 + ruido(vec2(s.x*11., s.y*140.))*.4, forja = ruido(s*2.3)*.6 + ruido(s*6.1)*.4;
          base *= mix(1., .76 + .26*cep + .3*forja, cerca);
        }
        // canto pulido de cada arista
        if (vCara.z > .01) {
          float e = min(min(vCara.x, vCara.z-vCara.x), min(vCara.y, vCara.w-vCara.y)), an = clamp(min(vCara.z,vCara.w)*.08,.03,.14), f = 1. - smoothstep(an*.5, an*.5+max(.02,fwidth(e)*1.2), e);
          base = mix(base, mix(vec3(${rgb(P.canto)}), vec3(${rgb(P.hilo)}), esPiso*.5), f*(mat > 1.5 ? .6 : .42)*(1.-smoothstep(50.,200.,lejos)));
        }
        if (mat > 3.5 && mat < 4.5) { // pared para correr: ranuras horizontales con pulso
          float r = abs(fract(vMundo.y/1.15)-.5), fil = 1.-smoothstep(.05,.05+fwidth(vMundo.y)*1.4,r); float pulso = .45 + .9*pow(max(.5+.5*sin(u*.8 - uT*7.),0.),6.);
          base = mix(vec3(.02,.024,.035), vec3(${rgb(P.correr)}), smoothstep(.36,.3,r)*esMuro); brillo += mix(vec3(${rgb(P.correr)})*.42*smoothstep(.36,.3,r), vec3(${rgb(P.correrF)})*pulso*1.3, fil)*esMuro;
        }
        float pie = smoothstep(0., 5., vMundo.y - (vDato.x - 5.)); base *= mix(.86, 1., pie);
        diffuseColor.rgb = base;`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        outgoingLight += brillo; float nk = smoothstep(uRango.x, uRango.y, lejos)*uRango.z; nk = max(nk, smoothstep(-30.,-95., vMundo.y - cameraPosition.y)*.55*smoothstep(20.,90.,lejos));
        outgoingLight = mix(outgoingLight, mix(uNiebla, uCenit, .22*smoothstep(-40.,90.,vMundo.y-cameraPosition.y)), nk);
        #include <opaque_fragment>`);
  };
  return m;
}

const VERT = /* glsl */ `varying vec3 vMundo; varying vec3 vNorm; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; }`;
/** Acero fundido: costra oscura que se abre sobre metal vivo. */
export const matFundido = (): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uNiebla; uniform vec3 uRango; varying vec3 vMundo; varying vec3 vNorm; ${RUIDO}
  void main(){ vec2 p = abs(vNorm.y) > .5 ? vMundo.xz : vec2(vMundo.x+vMundo.z, vMundo.y*2.+uT*3.); vec2 f = vec2(ruido(p*.22+uT*.09), ruido(p*.22+7.-uT*.07))*3.; float n = ruido(p*.45+f), g = 1.-abs(2.*ruido(p*.85+f*1.4+uT*.12)-1.);
    float c = smoothstep(.55,.98,g*.65+n*.5); vec3 k = mix(vec3(.16,.025,.02), vec3(${rgb(P.peligro)})*1.15, smoothstep(.1,.6,c)); k = mix(k, vec3(1.,.72,.3)*1.7, smoothstep(.6,1.,c)); k += vec3(.35,.07,.01)*(.6+.4*sin(uT*1.3+n*6.));
    float l = smoothstep(uRango.x, uRango.y, distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(k,uNiebla,l),1.); }` });
/** Corriente de aire: hebras que corren en la dirección del soplo. */
export const matViento = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: U.uT, uVel: { value: 1 }, uTam: { value: new Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT, uVel; uniform vec3 uTam; varying vec2 vUv; ${RUIDO}
  void main(){ float c = floor(vUv.x*uTam.x*1.7), r = h21(vec2(c,2.)), x = fract(vUv.x*uTam.x*1.7)-.5, y = vUv.y*uTam.y; float k = fract((y - uT*uVel*(.7+.6*r))/9. + r); float s = smoothstep(.0,.65,k)*smoothstep(1.,.93,k)*smoothstep(.13,.02,abs(x))*step(.45,r);
    float b = smoothstep(0.,.1,vUv.y)*smoothstep(1.,.8,vUv.y); gl_FragColor = vec4(vec3(${rgb(P.gancho)})*s*b*.5, s*b); }` });
/** Cuerpo de enemigo: hierro negro, canto claro, relleno de aviso de pies a cabeza y corte plano al morir. */
export function matEnemigo(alto: number): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, uniforms: { uAviso: { value: 0 }, uGolpe: { value: 0 }, uAlto: { value: alto }, uCanto: { value: new Color(P.canto) }, uPlano: { value: new Vector4(0, 1, 0, 1e6) }, uNace: { value: 1 }, /** 1 al rojo, -1 quebrado por el agua. */ uTemple: { value: 0 }, uNiebla: U.uNiebla, uRango: U.uRango, uSol: U.uSol, uT: U.uT, uY: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm; varying float vAlto; uniform float uY; void main(){ vCara = cara; vDato = dato; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vAlto = w.y - uY; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform float uAviso,uGolpe,uAlto,uNace,uT,uTemple; uniform vec4 uPlano; uniform vec3 uCanto,uNiebla,uRango,uSol; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm; varying float vAlto;
    float gr(vec2 p){ return fract(52.9829*fract(dot(floor(p),vec2(.06711,.00584)))); }
    void main(){ if (dot(uPlano.xyz,vMundo)-uPlano.w > 0.) discard; float lejos = distance(vMundo,cameraPosition); if (smoothstep(.7,1.5,lejos) < gr(gl_FragCoord.xy)) discard; // lo que toca la cámara se deshace
      if (!gl_FrontFacing && uPlano.w < 1e5) { gl_FragColor = vec4(vec3(${rgb(P.paja)})*1.25,1.); return; }
      vec3 v = normalize(cameraPosition-vMundo); float luz = max(dot(vNorm,uSol),0.); vec3 c = vec3(.022,.024,.032)*(1.+2.2*luz) + vec3(.03,.035,.06)*max(vNorm.y,0.);
      float e = vCara.z > .001 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1., w = max(.022, fwidth(e)*1.35), f = 1.-smoothstep(w*.5,w*1.2,e); float rim = pow(clamp(1.-dot(v,vNorm),0.,1.),3.);
      c += mix(uCanto, vec3(${rgb(P.peligro)})*1.5, max(uTemple,0.)*.75)*(f*.85 + rim*.34); c += vec3(${rgb(P.peligro)})*max(uTemple,0.)*(.42+.14*sin(uT*3.+vAlto*4.))*smoothstep(1.05,.05,vAlto/uAlto);
      if (uTemple < -.02) { float g1 = abs(fract(dot(vMundo,vec3(1.7,1.1,-.9)) + .35*sin(vMundo.y*7.))-.5), g2 = abs(fract(dot(vMundo,vec3(-.8,2.3,1.5)))-.5), gr2 = smoothstep(.06,.0,min(g1,g2)); c = mix(c, vec3(${rgb(P.cobre)})*.34 + vec3(${rgb(P.hilo)})*gr2, -uTemple*.85); }
      if (vDato.x > .5 && vDato.x < 1.5) c = vec3(${rgb(P.paja)})*(.58+.42*luz+.18*vNorm.y+.5*uGolpe); if (vDato.x > 1.5) c = mix(c, vec3(${rgb(P.peligro)})*1.7, .35+.65*uAviso);
      float lleno = step(vAlto, uAviso*uAlto*1.02)*step(.01,uAviso); c = mix(c, vec3(${rgb(P.aviso)})*(.86+.3*step(.92,uAviso)), lleno*(.82 - .5*f)); c = mix(c, vec3(1.6,1.5,1.3), uGolpe*.7);
      c = mix(vec3(${rgb(P.canto)})*1.6, c, smoothstep(.0,.9,uNace)); c = mix(c, uNiebla, smoothstep(uRango.x,uRango.y,lejos)*uRango.z*.75); gl_FragColor = vec4(c,1.); }` });
}
/** Arma en primera persona: la hoja lleva la misma línea que los muros. */
export function matArma(): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, uniforms: { uSol: { value: new Vector3(0.4, 0.8, 0.4) }, uAmb: { value: new Color(P.ambiente) }, uFrac: { value: 0.2 }, uBrillo: { value: 0 }, uT: U.uT },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista; void main(){ vCara = cara; vDato = dato; vPos = position; vCol = color; vec4 w = modelViewMatrix*vec4(position,1.); vVista = -w.xyz; vNorm = normalize(normalMatrix*normal+1e-5); gl_Position = projectionMatrix*w; }`, vertexColors: true,
    fragmentShader: /* glsl */ `uniform vec3 uSol,uAmb; uniform float uFrac,uBrillo,uT; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista; ${RUIDO}
    void main(){ vec3 n = normalize(vNorm)*(gl_FrontFacing?1.:-1.), v = normalize(vVista); float l = max(dot(n,uSol),0.), s = pow(max(dot(reflect(-uSol,n),v),0.),28.); vec3 c = vCol*(uAmb*1.1 + vec3(1.,.93,.78)*l*1.15);
      if (vDato.x > .5 && vDato.x < 1.5) { float k = vDato.y, on = (ruido(vec2(k*26.,1.))-.5)*.35, z = vDato.z + on; vec3 no = vec3(.12,.13,.22), di = mix(vec3(${rgb(P.paja)}), vec3(.95,.93,.86), .45); float cam = smoothstep(-.06,.06,z-.45); vec3 h = mix(no, di, cam*step(uFrac,k) + step(k,uFrac)*.12*cam);
        float corte = 1.-smoothstep(.004,.016,abs(k-uFrac)); c = h*(.45+.7*l) + s*.9 + vec3(${rgb(P.hilo)})*corte*1.4; vec3 rev = k < .35 ? vec3(${rgb(P.azul)}) : k < .7 ? vec3(${rgb(P.purpura)}) : vec3(${rgb(P.bronce)}); c = mix(c, rev*2.4, uBrillo*.75); }
      if (vDato.x > 1.5) c = vCol*(1.1+uBrillo*1.4);
      float e = vCara.z > .0005 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1.; if (vDato.x < .5) c += vec3(${rgb(P.canto)})*(1.-smoothstep(.0008,.0032,e))*(.18+.5*l) + s*.18; gl_FragColor = vec4(c,1.); }` });
}
/** Cielo: la noche sube desde abajo con el mismo borde que los muros, y el sol está cortado por una hendidura. */
export const matCielo = (): ShaderMaterial => new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { ...U, uCorte: { value: 0 } }, vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww; }`, fragmentShader: /* glsl */ `
  uniform float uT,uCorte; uniform vec4 uLinea; uniform vec3 uNiebla,uCenit,uSol,uSolColor; varying vec3 vD; ${RUIDO}
  void main(){ vec3 d = normalize(vD); float az = atan(d.x,d.z), el = asin(clamp(d.y,-1.,1.)); float solEl = asin(uSol.y), borde = mix(-.12, solEl*.9, smoothstep(.05,1.,uLinea.x)) + (ruido(vec2(az*7.,2.))-.5)*.09 + (ruido(vec2(az*31.,5.))-.5)*.025; float h = el - borde;
    vec3 noche = mix(uNiebla*.62, uNiebla, smoothstep(-.7,.05,el)); vec3 c = mix(uNiebla*1.25, uCenit, smoothstep(0.,.75,h)); c = mix(vec3(${rgb(P.purpura)}), c, smoothstep(.02,.16,h)); c = mix(vec3(${rgb(P.azul)}), c, smoothstep(0.,.055,h)); c = mix(noche, c, smoothstep(-.004,.004,h)); c += vec3(${rgb(P.hilo)})*(1.-smoothstep(.0,.0042,abs(h)))*.8;
    c *= 1. + .012*sin(el*170. + ruido(vec2(az*3.,el*8.))*6.)*smoothstep(0.,.1,h);
    vec3 r = normalize(cross(uSol,vec3(0.,1.,0.))), up = cross(r,uSol); vec2 q = vec2(dot(d,r),dot(d,up)); float del = step(0.,dot(d,uSol)); q.y -= sign(q.y)*uCorte*.05; float a = length(q);
    float disco = (1.-smoothstep(.062,.0635,a))*del, hend = smoothstep(.0026,.0036,abs(q.y+q.x*.18)); c += uSolColor*(exp(-a*7.)*.5 + exp(-a*26.)*.55)*del*smoothstep(-.05,.02,h); c = mix(c, uSolColor*2.6, disco*hend*step(0.,h+.02));
    float nube = ruido(vec2(az*9.+uT*.01, el*26.))*ruido(vec2(az*23.,el*60.)); c = mix(c, uNiebla*1.5, smoothstep(.25,.6,nube)*smoothstep(-.02,-.3,el)*.5); gl_FragColor = vec4(c,1.); }` });
/** Agua de temple: azul hondo, vetas de cobre que corren con la corriente y reflejos de paja. */
export const matAgua = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uCorre: { value: new Vector3() } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uNiebla,uRango,uCorre; varying vec3 vMundo,vNorm; ${RUIDO}
  void main(){ float v = length(uCorre.xz); vec2 d = v > .1 ? uCorre.xz/v : vec2(.6,.8), l = vec2(-d.y,d.x), p = vMundo.xz, q = vec2(dot(p,l), dot(p,d) - uT*(v > .1 ? v*.55 : .5));
    float a = ruido(vec2(q.x*(v > .1 ? 1.3 : .5), q.y*(v > .1 ? .16 : .42)) + ruido(p*.3 + uT*.1)*1.2), b = ruido(q*.23+9.), veta = smoothstep(.045,.0,abs(a-.52)), paja = smoothstep(.68,.86,a*.6+b*.5);
    vec3 ojo = normalize(cameraPosition-vMundo); float canto = pow(1.-abs(ojo.y),3.); vec3 c = mix(vec3(${rgb(P.agua)})*.62, vec3(${rgb(P.cobre)})*.55, canto*.7+b*.18); c += vec3(${rgb(P.cobre)})*veta*(v > .1 ? .75 : .4) + vec3(${rgb(P.paja)})*paja*(.25+.6*canto);
    float n = smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(c,uNiebla,n), mix(.74,.95,max(canto,veta*.6))); }` });
/** Chorro de vapor: columna que sube a jirones. `uK`: 0 callado, hasta 1 reventando. */
export const matVapor = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uK: { value: 0 }, uTam: { value: new Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uK; uniform vec3 uTam; varying vec2 vUv; ${RUIDO}
  void main(){ float x = abs(vUv.x-.5)*2., y = vUv.y, n = ruido(vec2(vUv.x*uTam.x*1.4, y*uTam.y*.45 - uT*7.)), m = ruido(vec2(vUv.x*uTam.x*3., y*uTam.y*.9 - uT*11.)); float s = smoothstep(.35,.62,n*.65+m*.45 - x*.32 - y*.12)*smoothstep(1.,.7,x)*smoothstep(1.,.72,y)*smoothstep(uK*1.15,uK*1.15-.2,y); gl_FragColor = vec4(vec3(${rgb(P.vapor)})*(.72+.4*m), s*.62*step(.01,uK)); }` });
/** Riel: acero oscuro con dos filos claros. `dato.x` son los metros desde el comienzo: por ahí corre la vibración de quien lo pisa. */
export const matRiel = (h: number): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uC: { value: col(h) }, /** metros, velocidad, segundos desde que lo pisaron y brillo */ uVibra: { value: new Vector4(0, 0, 9, 1) } }, vertexShader: /* glsl */ `
  uniform float uT; uniform vec4 uVibra; attribute vec3 dato; varying vec3 vMundo, vNorm; varying float vS, vLuz;
  void main(){ vS = dato.x; vLuz = dato.y; vNorm = normal; vec3 p = position; float d = abs(dato.x - uVibra.x), k = exp(-d*.16 - uVibra.z*2.6)*min(1., abs(uVibra.y)/14.); p.y += sin(d*2.4 - uVibra.z*46.)*.1*k; vec4 w = modelMatrix*vec4(p,1.); vMundo = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uC,uNiebla,uRango; uniform vec4 uVibra; varying vec3 vMundo,vNorm; varying float vS,vLuz;
  void main(){ float onda = exp(-abs(vS-uVibra.x)*.12 - uVibra.z*2.2), pasa = pow(.5+.5*sin(vS*.55-uT*5.), 14.); vec3 c = vLuz > .5 ? uC*(.85+.5*pasa+.45*onda)*uVibra.w : vec3(.055,.06,.09)*(1.+1.2*max(vNorm.y,0.)); c = mix(c, uNiebla, smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z*.7); gl_FragColor = vec4(c,1.); }` });
export const matLuz = (h: number, k = 1.4): ShaderMaterial => new ShaderMaterial({ uniforms: { uC: { value: col(h).multiplyScalar(k) }, uNiebla: U.uNiebla, uRango: U.uRango }, vertexShader: VERT, fragmentShader: /* glsl */ `uniform vec3 uC,uNiebla,uRango; varying vec3 vMundo,vNorm; void main(){ float l = smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z*.7; gl_FragColor = vec4(mix(uC*(.75+.25*abs(vNorm.y)),uNiebla,l),1.); }` });
