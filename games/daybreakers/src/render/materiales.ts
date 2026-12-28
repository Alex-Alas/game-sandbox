// Los materiales del juego: colores planos pintados a cuadros, luz de caricatura y niebla de un solo color por región.
import { AdditiveBlending, BackSide, Color, DataTexture, DataUtils, DoubleSide, HalfFloatType, type IUniform, LinearFilter, MeshLambertMaterial, RedFormat, RepeatWrapping, ShaderMaterial, type Texture, Vector2, Vector3, Vector4 } from 'three';
import { L, LUCES, OBRA } from './estampa.ts';
import { P, col } from './paleta.ts';
import { pinturas } from './pintura.ts';

/** Uniformes compartidos por todo el mundo; la escena los escribe una vez por cuadro. */
export const U = {
  uT: { value: 0 }, /** x fracción de reloj gastada */ uLinea: { value: new Vector4(0.22, 0.22, 0, 1) },
  /** Color de la magia del lugar. */ uAlma: { value: new Color(P.peligro) }, uNiebla: { value: new Color(P.noche) }, uCenit: { value: new Color(P.paja) }, uRango: { value: new Vector3(30, 420, 0.86) }, /** Cuánto separa los planos el aire del lugar. */ uAire: { value: 1 }, /** Cuánta bruma tapa lo que queda muy abajo. */ uFondo: { value: 0.7 }, /** 1 en la portada: el cielo se dibuja liso, sin cuadros. */ uLiso: { value: 0 }, uGrano: { value: null as DataTexture | null }, uSol: { value: new Vector3(0, 1, 0) }, uSolColor: { value: new Color(P.solInicio) },
  /** 1 con reloj de sobra, 0 cuando la alarma está por sonar */ uDia: { value: 1 }, /** Rango de estilo, 0..1, y por dónde va el jugador. */ uEstilo: { value: 0 }, uRetro: { value: 0 }, uPaso: { value: new Vector4() },
  /** Últimas ondas del agua (x, z, cuándo, fuerza) y la estela de quien la surca (rumbo x, z y fuerza). */ uOndas: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, -99, 0)) }, uEstela: { value: new Vector4(0, 1, 0, 0) },
} satisfies Record<string, IUniform>;

export const RUIDO = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
export function rgb(h: number): string { const c = new Color(h); return [c.r, c.g, c.b].map((x) => x.toFixed(4)).join(','); }

/** Materiales de `dato.z`: 0 muro, 1 piso, 2 pieza, 3 viga, 4 pared para correr, 5 filo, 6 ventana, 7 salsa viva, 8 liso (toma el color de la pieza), 9 llama. Sumar 10 por región. */
export const DE_REGION = { fragua: 0, viento: 10, temple: 20, filo: 30 } as const;
/** Material del castillo: Lambert con sombras de three y, encima, la textura pintada que le toca a cada superficie. */
export function matCastillo(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: U.uT, uNiebla: U.uNiebla, uCenit: U.uCenit, uRango: U.uRango, uAire: U.uAire, uFondo: U.uFondo, uLiso: U.uLiso, uSol: U.uSol, uDia: U.uDia, uPint: { value: pinturas() }, ...L });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cara; attribute vec3 dato; varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato; uniform vec2 uTiembla;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n if (uTiembla.x > 0. && dato.x > 9000. && gl_Position.w > .5) gl_Position.xy = floor(gl_Position.xy/gl_Position.w*uTiembla+.5)/uTiembla*gl_Position.w;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix*instanceMatrix;
        #endif
        vMundo = (mm*vec4(position,1.)).xyz; vNorm = normalize(mat3(mm)*normal+1e-5); vCara = cara; vDato = dato;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uPint; uniform float uT,uDia,uAire,uFondo,uLiso; uniform vec3 uNiebla,uCenit,uRango,uSol; varying vec3 vMundo; varying vec3 vNorm; varying vec4 vCara; varying vec3 vDato;\n${RUIDO}${OBRA}${LUCES}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 brillo = vec3(0.); float lejos = distance(cameraPosition, vMundo), reg = floor((vDato.z+.01)*.1), mat = floor(vDato.z - reg*10. + .5); vec3 aN = abs(vNorm); float arriba = step(.7, vNorm.y), abajo = step(vNorm.y, -.7), muro = 1.-arriba-abajo;
        float u = aN.x > aN.z ? vMundo.z : vMundo.x; vec2 sT = muro > .5 ? vec2(u, vMundo.y) : vMundo.xz, dX = dFdx(sT)*.25, dY = dFdy(sT)*.25; float R6 = reg*6., capa = 27., liso = 0.;
        float ce = h21(floor(sT*.25)+reg*3.), alto0 = vCara.z > .01 ? vCara.y : 9., alto1 = vCara.z > .01 ? vCara.w - vCara.y : 9., mide = vCara.z > .01 ? min(vCara.z, vCara.w) : 9., px = .0625; vec2 cl = sT;
        float e = vCara.z > .01 ? min(min(vCara.x, vCara.z-vCara.x), min(vCara.y, vCara.w-vCara.y)) : 9., ep = floor(e*16.);
        if (mat < .5) {
          if (muro > .5) { capa = ce > .62 ? 28.+reg : R6; float grande = step(4.5, vCara.w), dientes = reg > .5 && reg < 1.5 ? floor(h21(vec2(floor(u*8.),3.))*5.)*px : 0.; if (grande > .5 && alto0 < 2. - dientes) { capa = R6+1.; cl.y = alto0; } else if (grande > .5 && alto1 < .5) { capa = R6+5.; cl.y = alto1; } }
          else capa = abajo > .5 ? R6+3. : R6+4.;
        } else if (mat < 1.5) {
          if (arriba > .5) capa = ce > .7 ? 32.+reg : R6+2.; else if (abajo > .5) capa = R6+3.;
          else { float cae = (3.+floor(h21(vec2(floor(u*8.),7.+reg))*(reg > .5 && reg < 1.5 ? 6. : 1.)))*px; capa = alto1 < cae && vCara.w > .3 ? R6+2. : R6+4.; } // el piso asoma por el canto
        } else if (mat < 2.5) capa = R6+4.; else if (mat < 3.5) capa = R6+5.;
        else if (mat < 4.5) { capa = 24.; cl = vCara.z > .01 ? vec2(vCara.x, vCara.y/max(.1,vCara.w)*4.) : vec2(u, 1.+mod(vMundo.y,2.)); dX = dFdx(cl)*.25; dY = dFdy(cl)*.25; }
        else if (mat < 5.5) { capa = 25.; liso = .5; } else if (mat < 6.5) { capa = 26.; cl = vCara.xy; } else liso = 1.;
        vec3 base = textureGrad(uPint, vec3(cl*.25, capa), dX, dY).rgb; if (liso > .75) base *= diffuseColor.rgb;
        float espejo = 0.; bool pieza = mat > 1.5 && mat < 3.5; if (uTono > 0. && (mat < 3.5 || (mat > 7.5 && mat < 8.5))) { if (mat < 2.) base = obra(base, sT, muro, arriba, vCara.z > .01 ? vCara.w : 0., vCara.z > .01 ? vCara.y : 9., vMundo, espejo); else if (mat < 3.5) { float l0 = clamp(sqrt(max(dot(base,vec3(.35,.5,.15)),0.))*1.25,0.,1.); base = mix(base, uMotivo == 2 || uMotivo == 10 ? rampa(uPiso[0],uPiso[1],uPiso[2],.3+.4*floor(l0*2.)*.5) : uMotivo == 7 || uMotivo == 8 ? rampa(uRoca[0],uRoca[1],uRoca[2],l0*.85+.08) : rampa(uPiso[0],uPiso[1],uPiso[2],l0*.8+.05), uTono); espejo = .5; } else { float l0 = dot(base,vec3(.35,.5,.15)); base = mix(base, base*(.6+.8*mix(uRoca[1],uRoca[2],.5)/max(.05,dot(mix(uRoca[1],uRoca[2],.5),vec3(.35,.5,.15)))), .45*uTono); espejo = .5; } }
        if (vDato.x > 9000.) { vec3 dc = diffuseColor.rgb; float mx = max(dc.r,max(dc.g,dc.b)), mn = min(dc.r,min(dc.g,dc.b)), v = dot(base,vec3(.35,.5,.15)) / max(.01,dot(textureLod(uPint,vec3(.5,.5,capa),12.).rgb,vec3(.35,.5,.15))); base = mix(base, dc*clamp(v,.62,1.35), smoothstep(.3,.36,(mx-mn)/max(mx,.0001))); } // en los muebles, la cera, el paño, la madera y el hueso van de su color; la losa, del de la región
        float cerca = 1.-smoothstep(40.,90.,lejos); vec3 tin = vec3(${rgb(P.tinta)});
        if (mat > .5 && mat < 3.5 && mide > .35) { float orilla = vCara.y > vCara.w*.5 || arriba > .5 ? 1. : 0.; base = mix(base, mix(base,tin,.5), step(ep,.5)*cerca); base = mix(base, min(base*1.16+.02,1.), step(.5,ep)*step(ep,1.5)*orilla*cerca); } // línea de tinta y filo de luz, de un cuadro cada uno
        if (mat < .5 && muro > .5 && vCara.w > 4.5) { float dz = floor((alto0-2.)*16.), dc = floor((alto1-.5)*16.); if (reg < .5 || reg > 1.5) base = mix(base, dz < 1. ? base*1.25+.02 : base*.7, step(0.,dz)*step(dz,2.)*cerca); base = mix(base, base*.6, step(0.,dc)*step(dc,2.)*cerca); }
        if (mat > 3.5 && mat < 4.5) { float y = vCara.y/max(.1,vCara.w), pasa = step(.82, fract(vCara.x*.09 - uT*.35)); brillo += base*(.18+.5*pasa) + vec3(.5,.75,1.)*step(abs(y-.5),.5)*step(.965,max(y,1.-y))*.5; }
        else if (mat > 5.5 && mat < 6.5) { base *= .6; brillo += base*.3*uDia; } else if (mat > 6.5 && mat < 7.5) { vec2 g = floor(vMundo.xy*8.+vec2(vMundo.z*8.,-uT*6.)); float n = ruido(g*.22); base = vec3(.05); brillo += n > .62 ? vec3(1.3,.85,.2) : n > .4 ? vec3(1.2,.34,.06) : vec3(.75,.1,.05); }
        else if (mat > 8.5) { base = vec3(.1); brillo += mix(vec3(1.4,.5,.08), vec3(1.7,1.3,.5), step(.5, fract(uT*5.+vMundo.x*3.)))*.9; }
        float pie = smoothstep(-1., 7., vMundo.y - (vDato.x - 5.)); if (mat < 3.5 && vDato.x > -999.) base *= mix(vec3(.66,.55,.86), vec3(1.), muro > .5 ? pie : 1.); // el color se enfría hacia el piso
        base *= .94+.12*ruido(floor(vMundo.xz*2.)*.11+floor(vMundo.y*2.)*.07);
        diffuseColor.rgb = base;`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        outgoingLight = seca(outgoingLight, diffuseColor.rgb, 1.); if (uLustre > 0.) { vec3 vv = normalize(cameraPosition-vMundo), hn = normalize(vNorm), re = reflect(-vv,hn); float fr = pow(1.-max(dot(vv,hn),0.),4.), bs = pow(max(dot(re,uSol),0.),26.); outgoingLight += espejo*uLustre*(mix(uNiebla,uCenit,clamp(re.y,0.,1.))*(.10+.55*fr)*(.5+.5*ruido(re.xz*6.+vMundo.xz*.1)) + vec3(1.,.95,.9)*bs*.55*(dot(outgoingLight,vec3(.33))*2.)); }
        outgoingLight += brillo; float nk = smoothstep(uRango.x, uRango.y, lejos)*uRango.z; nk = max(nk, smoothstep(-30.,-95., vMundo.y - cameraPosition.y)*uFondo*smoothstep(20.,90.,lejos)); nk = max(nk, (1.-exp(-max(lejos-7.,0.)*.02))*.74*uAire); // el aire del lugar separa los planos
        outgoingLight = mix(outgoingLight, mix(uNiebla, uCenit, .22+.4*smoothstep(-20.,60.,vMundo.y-cameraPosition.y)), nk);
        if (uLiso > .5) { float g = dot(outgoingLight,vec3(.3,.5,.2)); vec3 v = normalize(vMundo-cameraPosition); float tras = pow(max(dot(v,uSol),0.),6.), canto = pow(1.-abs(dot(normalize(vNorm),v)),2.5); outgoingLight = mix(vec3(.010,.0012,.0025), vec3(.50,.075,.035), clamp(g*1.7,0.,1.))+vec3(1.,.30,.07)*canto*(.10+.75*tras)*smoothstep(-.2,.6,dot(normalize(vNorm),uSol)+.45); outgoingLight = mix(outgoingLight, vec3(.30,.035,.018), smoothstep(150.,520.,lejos)*.55); outgoingLight = mix(outgoingLight, vec3(.018,.0015,.004), smoothstep(-10.,-110., vMundo.y-cameraPosition.y)*.92); } // en la portada: a contraluz, con el canto encendido, y lo de abajo se pierde en sombra
        #include <opaque_fragment>`);
  };
  return m;
}

const VERT = /* glsl */ `varying vec3 vMundo; varying vec3 vNorm; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vMundo = w.xyz; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; }`;
/** El vacío: la noche que falta arriba quedó abajo, con estrellas de cuatro puntas que titilan. `uFase` distinta de cero es el velo de arriba. */
export const matBruma = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uTono: L.uTono, uRoca: L.uRoca, uAlfa: { value: 1 }, uFase: { value: 0 } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uAlfa,uFase; uniform float uTono; uniform vec3 uNiebla,uRango,uRoca[3]; varying vec3 vMundo; varying vec2 vUv; ${RUIDO}
  void main(){ vec2 w = floor(vMundo.xz*6.)/6., p = w*.17 + uFase; float f = ruido(p*1.6+vec2(ruido(p+uT*.12),ruido(p.yx+4.-uT*.14))*2.6);
    vec3 c = f > .66 ? vec3(.30,.10,.62) : f > .46 ? vec3(.16,.045,.40) : vec3(.075,.02,.22); if (uTono > 0.) c = f > .66 ? mix(uRoca[1],uNiebla,.45) : f > .46 ? mix(uRoca[0],uRoca[1],.45) : mix(uRoca[0],uNiebla,.12);
    if (uFase < .5) { vec2 g = w/3.4, id = floor(g), q = abs(floor(((fract(g)-.5)*3.4 - (vec2(h21(id),h21(id+9.))-.5)*1.6)*6.+.5)/6.); float s = (.3+.75*h21(id+7.))*(.6+.4*sin(uT*(.8+h21(id+2.))+h21(id+3.)*6.28)); if (h21(id+5.) > .42 && sqrt(q.x)+sqrt(q.y) < sqrt(s)) c = max(q.x,q.y) < .1 ? vec3(1.15,1.1,.95) : h21(id+4.) > .6 ? vec3(.55,.78,1.) : vec3(1.,.86,.55); }
    float l = smoothstep(uRango.x,uRango.y,distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(c,uNiebla,l*.8), uAlfa*(uFase < .5 ? 1. : step(.5,f)*.55)); }` });
/** Salsa picante: hierve a cuadros. */
export const matFundido = (): ShaderMaterial => new ShaderMaterial({ uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT; uniform vec3 uNiebla; uniform vec3 uRango; varying vec3 vMundo; varying vec3 vNorm; ${RUIDO}
  void main(){ vec2 p = abs(vNorm.y) > .5 ? vMundo.xz : vec2(vMundo.x+vMundo.z, vMundo.y*2.+uT*3.); p = floor(p*8.)/8.; vec2 f = vec2(ruido(p*.3+uT*.14), ruido(p*.3+7.-uT*.12))*2.4; float n = ruido(p*.7+f);
    vec3 k = n > .70 ? vec3(1.25,.80,.12) : n > .60 ? vec3(1.15,.42,.05) : n > .32 ? vec3(.92,.13,.03) : vec3(.62,.04,.05); vec2 g = p/2.4, id = floor(g), q = (fract(g)-.5)*2.4-(vec2(h21(id),h21(id+3.))-.5); float t = fract(uT*.5+h21(id+7.)), r = t*.62, d = length(q); if (h21(id+floor(uT*.5+h21(id+7.))) > .5 && t < .85) { if (d < r) k = d > r-.14 ? vec3(1.35,.95,.25) : q.x < 0. && q.y > 0. && d > r*.4 ? vec3(1.4,1.2,.7) : vec3(1.1,.3,.05); }
    float l = smoothstep(uRango.x, uRango.y, distance(vMundo,cameraPosition))*uRango.z; gl_FragColor = vec4(mix(k,uNiebla,l),1.); }` });
/** Corriente de aire: hebras que corren en la dirección del soplo. */
export const matViento = (): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: U.uT, uVel: { value: 1 }, uTam: { value: new Vector3(1, 1, 1) } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT, uVel; uniform vec3 uTam; varying vec2 vUv; ${RUIDO}
  void main(){ float c = floor(vUv.x*uTam.x*1.7), r = h21(vec2(c,2.)), x = fract(vUv.x*uTam.x*1.7)-.5, y = vUv.y*uTam.y; float k = fract((y - uT*uVel*(.7+.6*r))/9. + r); float s = smoothstep(.0,.65,k)*smoothstep(1.,.93,k)*smoothstep(.15,.03,abs(x))*step(.5,r)*smoothstep(1.2,4.5,1./gl_FragCoord.w); // hebras anchas que suben: tiene que verse antes de pisarlo, y ninguna queda encima de los ojos
    float b = smoothstep(0.,.1,vUv.y)*smoothstep(1.,.8,vUv.y); gl_FragColor = vec4(vec3(.92,1.,1.)*(s*.95+.05)*b, s*b); }` });
/** Haz de luz que se deshace al acercarse a la cámara: avisa por dónde pasa sin tapar la pantalla. */
export const matHaz = (h: number, k: number): ShaderMaterial => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uC: { value: new Color(h).multiplyScalar(k) } }, vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC*smoothstep(1.5,7.,1./gl_FragCoord.w),1.); }' });
/** Cuerpo de personaje: color por vértice pintado a cuadros, luz en dos tonos, sombra violeta. `dato.x`: 1 punto débil, 2 lo que daña, 3 encendido. Al avisar se pone colorado de los pies a la cabeza. */
/** Con `piel`, el color sale de una textura pintada cuadro por cuadro en vez del color de cada vértice. */
export function matEnemigo(alto: number, piel: Texture | null = null): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, vertexColors: true, defines: piel ? { PINTADO: 1 } : {}, uniforms: { ...L, uPiel: { value: piel }, uAlma: U.uAlma, uCenit: U.uCenit, uSolColor: U.uSolColor, uAviso: { value: 0 }, uGolpe: { value: 0 }, /** Cuánto falla el dibujo, de 0 a 1. */ uFalla: { value: 0 }, uAlto: { value: alto }, uCanto: { value: new Color(P.canto) }, uPlano: { value: new Vector4(0, 1, 0, 1e6) }, /** Recién partido: 1, después 0. */ uCalor: { value: 0 }, uNace: { value: 1 }, /** 1 al rojo, -1 quebrado por el agua. */ uTemple: { value: 0 }, uNiebla: U.uNiebla, uRango: U.uRango, uSol: U.uSol, uDia: U.uDia, uT: U.uT, uY: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm, vPos, vCol, vLocal; varying float vAlto; varying vec2 vPiel; uniform float uY,uFalla,uT; uniform vec2 uTiembla; void main(){ vPos = position; vPiel = uv; vCol = color; vLocal = normal; vCara = cara; vDato = dato; vec4 w = modelMatrix*vec4(position,1.); if (uFalla > 0.) { float n = floor(uT*12.), s = fract(sin(floor((w.y-uY)*5.5)*17.3+n*7.1)*4375.5); vec3 la = normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])); w.xyz += la*(s-.5)*.75*uFalla*step(.45,fract(s*7.)); } vMundo = w.xyz; vAlto = w.y - uY; vNorm = normalize(mat3(modelMatrix)*normal+1e-5); gl_Position = projectionMatrix*viewMatrix*w; if (uTiembla.x > 0. && gl_Position.w > .5) gl_Position.xy = floor(gl_Position.xy/gl_Position.w*uTiembla+.5)/uTiembla*gl_Position.w; }`,
    fragmentShader: /* glsl */ `uniform float uBan,uLustre,uFac; uniform sampler2D uPiel; varying vec2 vPiel; uniform float uFalla,uAviso,uGolpe,uAlto,uNace,uT,uTemple,uDia,uCalor; uniform vec4 uPlano; uniform vec3 uAlma,uCanto,uNiebla,uRango,uSol,uCenit,uSolColor; varying vec4 vCara; varying vec3 vDato, vMundo, vNorm, vPos, vCol, vLocal; varying float vAlto;
    float gr(vec2 p){ return fract(52.9829*fract(dot(floor(p),vec2(.06711,.00584)))); } float h3(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55); }
    void main(){ if (dot(uPlano.xyz,vMundo)-uPlano.w > 0.) discard; float lejos = distance(vMundo,cameraPosition); if (smoothstep(.16,.42,lejos) < gr(gl_FragCoord.xy)) discard; vec4 px = vec4(1.);
      #ifdef PINTADO
      px = texture2D(uPiel,vPiel); if (px.a < .5) discard;
      #endif
      if (!gl_FrontFacing && uPlano.w < 1e5) { float an = fract(dot(vMundo,vec3(1.3,2.1,1.7))*2.); gl_FragColor = vec4(uAlma*(an > .5 ? 1.2 : .6),1.); return; } // por dentro, pura magia
      float k = uAlto > 3.5 ? 10. : 26.; vec3 v = normalize(cameraPosition-vMundo), n = uFac > .5 ? normalize(cross(dFdx(vMundo),dFdy(vMundo))) : normalize(vNorm)*(gl_FrontFacing ? 1. : -1.), q = floor(vPos*k + vLocal*.02); float m = h3(floor(q*.5))*.55 + h3(q)*.25 + h3(floor(q*.2)+7.)*.4, nl = dot(n,uSol);
      vec3 st = floor(vec3(vPos.x*k, vPos.y*k*.34, vPos.z*k)); float br = h3(floor(st*.5))*.6 + h3(st+3.)*.4, sucio = h3(floor(q*.125)+11.); vec3 c = vCol*(m > .82 ? 1.14 : m > .45 ? 1. : .84)*(br > .7 ? 1.14 : br < .28 ? .72 : 1.)*(.74+.34*sucio); float fil = vCara.z > .001 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1.; { float gr = step(6.,min(vCara.z,vCara.w)*k), bo = fil*k; c = mix(c, min(c*1.5+.03,vec3(1.)), step(bo,1.)*step(-.2,n.y)*gr); c *= 1.-.3*gr*step(1.,bo)*step(bo,2.6)*step(h3(q+5.),.75); c *= 1.-.34*gr*step(bo,1.)*step(n.y,-.2); }
      float luz = nl > .5 ? 1.12 : nl > .14 ? .74 : nl > -.25 ? .36 : .16;
      #ifdef PINTADO
      c = px.rgb; luz = mix(luz, 1.02, .42);
      #endif
      if (uBan > .5) luz = nl > .08 ? 1.16 : .34; if (uFac > .5) luz = .30+.86*smoothstep(-.5,.9,nl);
      vec3 som = mix(vec3(.55,.40,.95), vec3(1.), min(luz,1.)), amb = mix(uNiebla,uCenit,.5+.5*n.y); c = c*som*(.22+.82*luz)*mix(vec3(1.),uSolColor,.3*luz) + c*amb*.16; c *= uAlto > 0. ? mix(.42, .72, step(3.5,uAlto)) + mix(.58, .28, step(3.5,uAlto))*smoothstep(0.,.62,vAlto/uAlto) : .92;
      #ifdef PINTADO
      c *= uAlto > 0. ? 1. + .45*(1.-smoothstep(0.,.62,vAlto/uAlto)) : 1.; // la pintura ya trae su sombra
      #endif

      float rim = pow(1.-clamp(dot(v,n),0.,1.),3.); c += mix(uCenit,vec3(1.),.5)*step(.42,rim)*.16*step(-.1,n.y); if (uLustre > 0.) c += uLustre*(vec3(1.,.96,.9)*pow(max(dot(reflect(-v,n),uSol),0.),20.)*.6+mix(uNiebla,uCenit,.6)*rim*.8);
      if (vDato.x > .5 && vDato.x < 1.5) { vec3 g = floor(vPos*k*.6); float s = h3(floor(vec3(g.x*.5+floor(uT*3.),g.y*.5,g.z*.5)))*.55+h3(g+floor(uT*5.))*.45, la = .5+.5*sin(uT*6.); vec3 b = s > .72 ? vec3(1.35,1.15,.62) : s > .34 ? vec3(1.22,.74,.12) : vec3(.92,.40,.05); c = mix(c*1.15, b*(nl > .1 ? 1. : .72), .68+.2*la); } if (vDato.x > 2.5) c = vCol*(nl > .3 ? 1.35 : nl > -.2 ? 1.12 : .86)*(m > .8 ? 1.1 : 1.); // el punto débil arde en oro; lo encendido guarda sus caras
      if (vDato.x > 3.5) { vec3 g = floor(vMundo*k*.6); float s = h3(floor(vec3(g.x*.5, g.y*.34-uT*5., g.z*.5)))*.6 + h3(vec3(g.x, g.y-floor(uT*9.), g.z))*.4 + max(dot(v,n),0.)*.5 - .2; vec3 b = mix(uAlma, vec3(1.,.96,.82), step(.86-.12*uAviso,s)); c = (s < .34 ? uAlma*vec3(.42,.2,.36) : s > .66 ? mix(b,vec3(1.,.96,.82),.14) : b)*(1.15+.5*uAviso)*(uTemple < -.02 ? .5 : 1.); gl_FragColor = vec4(mix(mix(c, vec3(1.4,1.3,1.1), uGolpe*.5), uNiebla, smoothstep(uRango.x,uRango.y,lejos)*uRango.z*.5),1.); return; }
      if (vDato.x > 1.5 && vDato.x < 2.5 && h3(floor(q*.5)+3.) < uAviso*2.4-.1) c = vec3(.80,.035,.012)*(.75+.5*luz)*(m > .82 ? 1.5 : 1.); // el filo se pone al rojo cuadro por cuadro: nunca pasa por el rosado
      float sube = uAviso*uAlto*1.06 - vAlto; float hierro = dot(c,vec3(.35,.5,.15)), cuerpo = vDato.x < .5 || (vDato.x > 1.5 && vDato.x < 2.5) ? 1. : 0.; c = mix(c, vec3(1.05,.17,.035)*(.12+1.1*hierro), cuerpo*step(0.,sube)*step(.01,uAviso)*(.6+(uAlto > 3.5 ? 0. : .22)*step(.85,uAviso)*step(.5,fract(uT*8.)))); c = mix(c, vec3(1.15,.5,.09), .8*step(abs(sube),uAlto*.012)*step(.01,uAviso)*step(uAviso,.97));
      if (uTemple > .02) { float br2 = h3(floor(q*.5)+floor(uT*2.5)), bajo = 1.-smoothstep(.1,.9,vAlto/abs(uAlto)); vec3 al = vec3(1.1,.20,.03)*(.12+1.25*dot(c,vec3(.35,.5,.15))); al = mix(al, vec3(1.3,.62,.10), .8*step(1.28-.42*bajo, br2+.25)); c = mix(c, al, uTemple*(vDato.x < .5 ? .66 : .25)); } // al rojo: brasas que se encienden cuadro por cuadro, más abajo que arriba if (uTemple < -.02) c = mix(c, vec3(.45,.85,1.)*(.7+.4*m), -uTemple*.8);
      c = mix(c, vec3(1.25,1.2,1.1), uGolpe*(uAlto > 3.5 ? .28 : .7)); c = mix(c, c*1.4+.1, uCalor*.5);
      if (uFalla > 0.) { float fn = floor(uT*12.), fs = fract(sin(floor(vAlto*5.5)*17.3+fn*7.1)*4375.5); if (fs < uFalla*.6) { vec2 dp = fract(mat2(.707,.707,-.707,.707)*gl_FragCoord.xy/7.)-.5; c = mix(vec3(.02,.008,.05), fs < .16 ? vec3(1.1,.02,.24) : fs < .34 ? vec3(.02,.72,.95) : vec3(1.1,.7,.02), step(length(dp), .3+.55*dot(c,vec3(.35,.5,.15)))); } } // tajadas de otra imprenta: dos tintas y trama
      float grande = step(3.5,uAlto); c = mix(c, max(mix(vec3(dot(c,vec3(.35,.5,.15))), c, 1.18),0.)*1.3, grande); // un jefe se lee desde la otra punta de la sala: más color y menos aire de por medio
      c = mix(c, mix(uNiebla,uCenit,.25), max(smoothstep(uRango.x,uRango.y,lejos)*uRango.z*.8, (1.-exp(-max(lejos-12.,0.)*.012))*.6)*(1.-.7*grande)); gl_FragColor = vec4(c,1.); }` });
}
/** Arma y manos en primera persona: lo mismo, con cuadros más chicos. `dato.x`: 1 filo (y a lo largo, z a lo ancho), 2 encendido. */
export function matArma(): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, uniforms: { ...L, uCenit: U.uCenit, uNiebla: U.uNiebla, uSol: { value: new Vector3(0.4, 0.8, 0.4) }, uAmb: { value: new Color(P.ambiente) }, uFrac: { value: 0.2 }, uBrillo: { value: 0 }, uT: U.uT, uGrano: { value: 170 } },
    vertexShader: /* glsl */ `attribute vec4 cara; attribute vec3 dato; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista, vLocal; void main(){ vLocal = normal; vCara = cara; vDato = dato; vPos = position; vCol = color; vec4 w = modelViewMatrix*vec4(position,1.); vVista = -w.xyz; vNorm = normalize(normalMatrix*normal+1e-5); gl_Position = projectionMatrix*w; }`, vertexColors: true,
    fragmentShader: /* glsl */ `uniform float uBan,uLustre,uFac; uniform vec3 uSol,uAmb; uniform float uFrac,uBrillo,uT,uGrano; uniform vec3 uCenit,uNiebla; varying vec4 vCara; varying vec3 vDato, vPos, vNorm, vCol, vVista, vLocal; float h3(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55); }
    void main(){ vec3 n = uFac > .5 ? normalize(cross(dFdx(-vVista),dFdy(-vVista))) : normalize(vNorm)*(gl_FrontFacing?1.:-1.), v = normalize(vVista), q = floor(vPos*uGrano+vLocal*.02); float m = h3(floor(q*.5))*.55 + h3(q)*.25 + h3(floor(q*.2)+7.)*.4, nl = dot(n,normalize(uSol+vec3(.0,.35,.5)));
      vec3 st = floor(vec3(vPos.x, vPos.y*.34, vPos.z)*uGrano*.6); float br = h3(floor(st*.5))*.6+h3(st+3.)*.4, fil = vCara.z > .0005 ? min(min(vCara.x,vCara.z-vCara.x),min(vCara.y,vCara.w-vCara.y)) : 1., gr = step(4.,min(vCara.z,vCara.w)*uGrano), bo = fil*uGrano;
      vec3 c = vCol*(m > .84 ? 1.12 : m > .45 ? 1. : .86)*(br > .72 ? 1.12 : br < .28 ? .78 : 1.); c = mix(c, min(c*1.55+.03,vec3(1.)), step(bo,1.)*step(-.2,n.y)*gr); c *= 1.-.28*gr*step(1.,bo)*step(bo,2.6)*step(h3(q+5.),.75); // canto gastado y mugre al lado
      float luz = nl > .5 ? 1.08 : nl > .16 ? .74 : nl > -.15 ? .42 : .2; if (uBan > .5) luz = nl > .08 ? 1.12 : .36; c = c*mix(vec3(.55,.40,.95),vec3(1.),min(luz,1.))*(.24+.84*luz) + c*mix(uNiebla,uCenit,.5+.5*n.y)*.2; float rim = pow(1.-clamp(dot(v,n),0.,1.),3.); c += mix(uCenit,vec3(1.),.5)*step(.45,rim)*.13*step(-.1,n.y); if (uLustre > 0.) c += uLustre*vec3(1.,.96,.9)*pow(max(dot(reflect(-v,n),normalize(uSol+vec3(.0,.35,.5))),0.),24.)*.7;
      if (vDato.x > .5 && vDato.x < 1.5) { float z = floor(vDato.z*14.)/14., y = floor(vDato.y*60.)/60., f = step(.62,z), cr = step(.5,fract(y*3.2+z*.55-.1)); c = mix(vec3(.56,.62,.80), vec3(.95,.98,1.), f)*mix(.86,1.,cr)*(.7+.4*luz); c = mix(c, vec3(1.4,.75,.2), uBrillo*.6*f); }
      if (vDato.x > 1.5) c = vCol*(1.15+uBrillo*1.1); gl_FragColor = vec4(c,1.); }` });
}
/** Ruido de cuatro capas que se repite sin costura cada 16 unidades. Se calcula una vez: pedirlo por píxel era lo más caro de la portada. */
export function grano(): DataTexture {
  const L = 512, d = new Uint16Array(L * L), v = (x: number, y: number, n: number, s: number): number => { const a = Math.sin((((x % n) + n) % n) * 127.1 + (((y % n) + n) % n) * 311.7 + s * 74.7) * 43758.5453; return a - Math.floor(a); };
  const o = [[16, 0.5], [32, 0.27], [64, 0.15], [128, 0.08]];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { let t = 0; for (const [n, k] of o) { const X = (x / L) * n, Y = (y / L) * n, i = Math.floor(X), j = Math.floor(Y); let f = X - i, g = Y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = v(i, j, n, n), b = v(i + 1, j, n, n), c = v(i, j + 1, n, n), e = v(i + 1, j + 1, n, n); t += k * (a + (b - a) * f + (c - a) * g + (a - b - c + e) * f * g); } d[y * L + x] = DataUtils.toHalfFloat(t); }
  const t = new DataTexture(d, L, L, RedFormat, HalfFloatType); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t;
}
/** El cielo de la portada: un eclipse que ocupa medio horizonte. La luna, partida y negra, tapa un sol en llamas; por la grieta y por el borde se le escapa el fuego. Todo se mueve despacio. */
const LISO = /* glsl */ `
  uniform sampler2D uGrano; float capas(vec2 p){ return textureLod(uGrano,p*.0625,0.).r; }
  float grieta(float s){ return (capas(vec2(s*2.6+4.,2.))-.5)*.62+(capas(vec2(s*13.,5.))-.5)*.09; }
  vec3 lamina(vec3 d){ float el = asin(clamp(d.y,-1.,1.)); vec3 r = normalize(cross(uSol,vec3(0.,1.,0.))), up = cross(r,uSol); vec2 q = vec2(-dot(d,r),dot(d,up))/.30; if (dot(d,uSol) < 0.) q = vec2(9.); float a = length(q); vec2 u = q/max(a,1e-4);
    float nb = capas(vec2(atan(d.x,d.z)*5.+uT*.006, el*26.))*.65+capas(vec2(atan(d.x,d.z)*11.-uT*.01, el*60.+3.))*.35, tira = smoothstep(.44,.66,nb)*smoothstep(.75,.05,abs(el-.08)); // estratos largos, a contraluz
    vec3 c = mix(vec3(.50,.062,.022),vec3(.27,.020,.016),smoothstep(0.,.2,el)); c = mix(c,vec3(.075,.004,.010),smoothstep(.14,.55,el)); c = mix(c,vec3(.035,.002,.005),smoothstep(-.02,-.34,el));
    float luz = exp(-max(a-1.,0.)*1.15); c += vec3(1.,.17,.030)*luz*.72+vec3(1.,.36,.08)*exp(-max(a-1.,0.)*4.2)*.9;
    float rayo = capas(u*3.1+uT*.012)*.6+capas(u*8.-uT*.02)*.4; c *= mix(1.,.55+.95*smoothstep(.34,.66,rayo),smoothstep(5.,1.2,a)*.75); c = mix(c,c*vec3(.30,.16,.18),tira*(1.-.45*luz)); c += vec3(.95,.24,.05)*tira*luz*.28;
    if (a < 3.6) { float t = uT*.045, k = max(a-1.,0.), f = capas(u*2.3+vec2(t,-t*.7))*.55+capas(u*5.7+vec2(-t*1.6,t)+k*1.4)*.45, lengua = .10+1.05*pow(smoothstep(.30,.78,f),2.2), fino = capas(vec2(dot(u,vec2(.6,.8))*17.,dot(u,vec2(-.8,.6))*17.)+k*2.6-t*3.), llama = exp(-k/lengua*2.5)*(.55+.9*fino); // corona: lenguas desparejas
    c += vec3(1.,.30,.05)*llama*1.25+vec3(1.,.66,.26)*pow(llama,2.4)*1.3+vec3(1.,.93,.76)*exp(-k*34.)*1.7; }
    if (a < 1.06) {
    float s = q.x*.90-q.y*.44, z = q.x*.44+q.y*.90, co = z-grieta(s)-.06, w = .012+.075*smoothstep(-.9,1.,s)+.02*capas(vec2(s*7.,9.)); vec2 g = co > 0. ? q-vec2(.028,.050) : q+vec2(.012,.018); float o = length(g), tapa = smoothstep(.006,-.006,o-1.)*smoothstep(0.,.008,abs(co)-w*.5);
    float rel = capas(g*3.2+11.), crat = capas(g*7.+2.); vec3 lu = vec3(.022,.004,.007)+vec3(.050,.010,.009)*smoothstep(.42,.62,rel)*crat; lu += vec3(.55,.075,.015)*pow(smoothstep(.55,1.,o),7.); lu += vec3(1.,.24,.04)*exp(-max(abs(co)-w*.5,0.)*16.)*.55+vec3(.75,.12,.02)*smoothstep(.018,.0,abs(capas(g*2.1+20.)-.5))*exp(-abs(co)*3.2)*.8; // la grieta enciende la piedra a los costados
    vec3 nuc = mix(vec3(1.,.50,.12),vec3(1.,.95,.80),smoothstep(.0,.055,w*.5-abs(co)+.03)); if (a < 1.02) c = mix(c,nuc*1.55,smoothstep(1.02,.98,a)); c = mix(c,lu,tapa); }
    vec2 dm = q-vec2(.80,.60); float ld = length(dm); c += vec3(1.,.82,.56)*exp(-ld*ld*150.)*2.2+vec3(1.,.34,.07)*exp(-ld*7.)*.75+vec3(1.,.62,.28)*exp(-abs(dm.y)*70.-abs(dm.x)*2.4)*.55; return c; }`; // el último pedazo de sol que la luna no alcanza a tapar
/** Los otros cielos. En todos, el astro que se apaga es el reloj: `uDia` va de 1 a 0. */
const BOVEDA = /* glsl */ `
  float nube(vec2 p){ return ruido(p)*.5+ruido(p*2.1+7.)*.27+ruido(p*4.3+3.)*.15+ruido(p*9.)*.08; }
  vec3 boveda(vec3 d, float az){ float el = asin(clamp(d.y,-1.,1.)); vec3 r = normalize(cross(uSol,vec3(0.,1.,0.))), up = cross(r,uSol); vec2 q = dot(d,uSol) > 0. ? vec2(-dot(d,r),dot(d,up)) : vec2(9.); float a = length(q), h = clamp(el*.9+.12,0.,1.), gi = 1.-uDia; vec2 w = vec2(az*1.6,el*2.4);
    vec3 c = mix(uNiebla,uCenit,smoothstep(0.,.75,h));
    if (uCie == 1) { float n = nube(w*1.5+vec2(uT*.01,3.)), k = nube(w*2.+vec2(n*2.4,11.)); c = mix(uNiebla*1.25,uCenit*.5,smoothstep(0.,.8,h)); c += uNeb*smoothstep(.42,.78,k)*1.1; c *= 1.-.55*smoothstep(.50,.66,n); vec2 g = floor(vec2(az*cos(el),el)*150.); float s = h21(g+5.); c += step(.9955,s)*(.5+.5*h21(g+floor(uT*3.)))*vec3(1.,.95,1.1); float R = .20; c += vec3(1.,.95,.85)*.30*exp(-max(0.,a-R)*7.); if (a < R) { float som = length(q-vec2(.34,.10)*uDia-vec2(.02)); c = mix(vec3(1.02,.98,.86),vec3(.62,.58,.66),step(.56,nube(q/R*2.2+4.))); if (som < R*1.02) c = mix(vec3(.10,.05,.22),c,.12); } }
    else if (uCie == 2) { float n = nube(w*vec2(1.1,2.1)+vec2(uT*.012,2.)), m = nube(w*vec2(1.1,2.1)+vec2(uT*.012,2.09)); c = mix(uNiebla,uCenit,smoothstep(-.02,.62,h)); vec3 nu = mix(uNeb,vec3(1.),.4); c = mix(c,nu,step(.56,n)*smoothstep(0.,.12,h)); c = mix(c,nu*mix(vec3(.72,.84,.98),vec3(1.),0.),step(.56,n)*step(m,.56)*smoothstep(0.,.12,h)); float ra = step(.5,fract(atan(q.y,q.x)*2.546+uT*.03)); c = mix(c,mix(vec3(1.,.95,.6),vec3(1.,.4,.2),gi),step(a,.24+.05*ra)*.35); if (a < .15) c = mix(vec3(1.3,1.2,.75),vec3(1.2,.35,.12),gi); }
    else if (uCie == 3) { vec3 ej = normalize(vec3(uSol.x,.75,uSol.z)); vec3 r2 = normalize(cross(ej,vec3(0.,1.,0.))), u2 = cross(r2,ej); vec2 z = vec2(dot(d,r2),dot(d,u2)); float o = length(z)+.001+max(0.,-dot(d,ej))*2., t = 1.7/(o+.16)-uT*.10, s = sin(t), k = cos(t); vec2 g = vec2(z.x*k-z.y*s,z.x*s+z.y*k)/pow(o,.45); float n = nube(g*1.7+9.), v = nube(g*3.4+4.); c = mix(uNiebla*.5,uCenit,smoothstep(.35,.75,n)); c += uNeb*smoothstep(.5,.8,v)*.8; c += mix(vec3(1.1,1.,1.25),vec3(1.2,.2,.2),gi)*(exp(-o*7.)*1.3+.18*step(.70,v)*exp(-o*1.6)); c += step(.996,h21(floor(vec2(az,el)*130.)))*.6; }
    else if (uCie == 4) { c = mix(uNiebla,uCenit,smoothstep(-.1,1.1,h)*.8); float o = a/.16; c += uCenit*exp(-max(o-1.,0.)*1.1)*.5; if (o < 1.) { float ce = length(q-vec2(.29,.08)*uDia-.01)/.16; c = ce < 1. ? uNiebla*.6 : mix(vec3(1.05,1.,.86),vec3(1.1,.3,.15),gi); } }
    else if (uCie == 5) { float b = floor(h*9.+h21(floor(w*40.))*.6)/9.; c = mix(uNeb,uCenit,smoothstep(0.,.22,b)); c = mix(c,uNiebla,smoothstep(.2,.55,b)); c = mix(c,uNiebla*vec3(.55,.55,.72),smoothstep(.5,1.,b)); float n = nube(vec2(w.x*1.2,w.y*5.)); c = mix(c,uCenit*1.05,step(.58,n)*.8*smoothstep(.02,.1,h)); if (a < .17) c = mix(vec3(1.05,.86,.58),vec3(.95,.35,.30),gi)*(1.-.22*step(.5,fract(q.y*26.))*step(q.y,.02)); }
    else { c = mix(uNiebla*1.6,uNiebla*.25,smoothstep(.05,.9,h)); float o = a/.42, an = atan(q.y,q.x), ra = abs(fract(an*1.909859)-.5); c += uCenit*exp(-max(o-1.,0.)*1.6)*.7; float n = nube(vec2(w.x*2.,w.y*4.+uT*.01)); c *= 1.-.45*smoothstep(.5,.7,n); if (o < 1.) { float pl = step(.93,o)+step(abs(o-.62),.03)+step(ra*o,.035)+step(o,.10); vec3 vi = mod(floor(an*1.909859)+step(.62,o)*1.,2.) > .5 ? vec3(1.25,.16,.10) : vec3(1.2,.62,.28); c = pl > .5 ? vec3(.02,0.,.01) : vi*(.35+.75*uDia)*(.8+.4*h21(floor(q*70.))); } }
    if (el < 0.) c = mix(c,uNiebla*vec3(.6,.55,.75),smoothstep(0.,-.7,el)); return c; }`;
/** Cielo pintado a cuadros: un color dueño, nubes gordas y un sol de corona partida. La luna se le va echando encima: el eclipse es el reloj. */
export const matCielo = (): ShaderMaterial => new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { ...U, uCie: L.uCie, uNeb: L.uNeb, uCorte: { value: 0 } }, vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww; }`, fragmentShader: /* glsl */ `
  uniform float uT,uCorte,uDia,uLiso; uniform int uCie; uniform vec3 uNeb; uniform vec3 uNiebla,uCenit,uSol,uSolColor,uAlma; varying vec3 vD; ${RUIDO} ${LISO} ${BOVEDA}
  float cumulo(vec2 p, float s){ float y = p.y, b = 0.; for (int i = 0; i < 3; i++) { float k = float(i)-1.; b = max(b, 1.-length((p-vec2(k*.42, .1*(1.-abs(k))+(h21(vec2(s,k))-.5)*.12))*vec2(1.,1.25))/(.34+.1*h21(vec2(k,s)))); } return b*step(-.06,y); }
  void main(){ vec3 d = normalize(vD); if (uLiso > .5) { gl_FragColor = vec4(lamina(d),1.); return; } if (uCie > 0) { float a0 = atan(d.x,d.z), kc = smoothstep(2.5,3.14159,abs(a0))*.5; vec3 bo = boveda(d,a0); if (kc > 0.) bo = mix(bo,boveda(d,a0-sign(a0)*6.283185),kc); gl_FragColor = vec4(bo,1.); return; } float az = atan(d.x,d.z), el = asin(clamp(d.y,-1.,1.)); float K = 90.; vec2 g = floor(vec2(az,el)*K)/K;
    float t = floor(clamp(g.y*1.15+.1,0.,1.)*9.+h21(g*7.)*.9)/9.; vec3 c = mix(uNiebla*1.06, uCenit, t); if (g.y < 0.) c = mix(uNiebla, uNiebla*vec3(.62,.5,.86), smoothstep(0.,-.8,g.y));
    for (int i = 0; i < 2; i++) { float f = float(i), es = i == 0 ? 2.1 : 3.4; vec2 p = vec2(g.x*es + uT*(.008+.006*f) + f*3.7, (g.y-.16-.30*f)*es*1.25); float id = floor(p.x), s = h21(vec2(id,f+2.)); p = vec2(fract(p.x)-.5, p.y-(s-.5)*.7)*1.5; float n = cumulo(p,s*9.+f), n2 = cumulo(p-vec2(.05,.09),s*9.+f); if (s > .22 && n > 0.) c = n2 > .08 ? mix(uCenit,vec3(1.),.82) : mix(uCenit,vec3(.80,.74,1.),.6); }
    vec3 r = normalize(cross(uSol,vec3(0.,1.,0.))), up = cross(r,uSol); float del = step(0.,dot(d,uSol)), tam = mix(.30,.21,uDia); vec2 q = vec2(-dot(d,r),dot(d,up))/tam; q = floor(q*17.)/17.+.029; float a = length(q), an = atan(q.y,q.x); vec3 tin = vec3(${rgb(P.tinta)});
    if (del > .5) { float gi = 1.-uDia, cl = an/6.28318*16.+floor(uT*4.)*.05, w = abs(fract(cl)-.5)*2., lg = mod(floor(cl),2.); vec3 oro = mix(vec3(1.,.56,.06), vec3(1.,.07,.05), gi), luz = mix(vec3(1.,.86,.36), vec3(1.,.30,.08), gi);
      float pt = 1.16+(1.-w)*(lg > .5 ? .62 : .26); if (a > 1.16 && a < pt) c = a > pt-.07-.05*lg ? tin : oro; if (a > 1.04 && a < 1.16) c = luz; if (a < .94) c = a > .87 ? tin : q.y-q.x*.4 > .5 ? luz : q.y-q.x*.4 > -.35 ? mix(oro,luz,.45) : oro;
      vec2 k = q-vec2(1.95,.7)*uDia; float o = length(k); if (o < .9 && gi > .06) c = o > .83 ? mix(uAlma,vec3(1.),.4) : length(k-vec2(-.25,.2)) < .16 || length(k-vec2(.3,-.28)) < .22 ? vec3(.10,.04,.22) : vec3(.045,.018,.13); }
    gl_FragColor = vec4(c,1.); }` });
/** Lo que el agua sabe de su sala: hasta dónde llega y los sólidos que la cortan. */
export interface Cuenca { borde: Vector4; techo: number; linea: Vector2; cajas: { c: Vector4; y: Vector2 }[] }
const CAJAS = 8;
/** Agua de tina: turquesa plana, red de luz a cuadros, espuma blanca en las orillas y anillos donde algo la toca. */
export function matAgua(q: Cuenca): ShaderMaterial {
  const cajas = Array.from({ length: CAJAS }, (_, i) => q.cajas[i]?.c ?? new Vector4(1e6, 1e6, 0, 0)), altos = Array.from({ length: CAJAS }, (_, i) => q.cajas[i]?.y ?? new Vector2());
  return new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uT: U.uT, uNiebla: U.uNiebla, uRango: U.uRango, uCenit: U.uCenit, uSol: U.uSol, uDia: U.uDia, uPaso: U.uPaso, uEstela: U.uEstela, uOndas: U.uOndas, uAgua: L.uAgua, uCorre: { value: new Vector3() }, uBorde: { value: q.borde }, uTecho: { value: q.techo }, uYY: { value: q.linea }, uCajas: { value: cajas }, uAltos: { value: altos } }, vertexShader: VERT, fragmentShader: /* glsl */ `
  uniform float uT,uDia,uTecho; uniform vec3 uAgua[3],uNiebla,uRango,uCorre,uCenit,uSol; uniform vec4 uPaso,uEstela,uBorde,uOndas[6],uCajas[${CAJAS}]; uniform vec2 uYY,uAltos[${CAJAS}]; varying vec3 vMundo,vNorm; ${RUIDO}
  float red(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x),float(y)), o = vec2(h21(i+g),h21(i+g+17.)); o = .5+.4*sin(uT*.9+6.28*o); float d = length(g+o-f); if (d < a) { b = a; a = d; } else b = min(b,d); } return b-a; }
  void main(){ float lejos = distance(vMundo,cameraPosition), v = length(uCorre.xz); vec2 p = floor(vMundo.xz*10.)/10., d = v > .1 ? uCorre.xz/v : vec2(0.); float cerca = 1.-smoothstep(35.,80.,lejos);
    float e = min(min(p.x-uBorde.x,uBorde.z-p.x),min(p.y-uBorde.y,uBorde.w-p.y)); for (int i = 0; i < ${CAJAS}; i++) { vec2 k = abs(p-uCajas[i].xy)-uCajas[i].zw; float s = length(max(k,0.))+min(max(k.x,k.y),0.); if (vMundo.y > uAltos[i].x-.1 && vMundo.y < uAltos[i].y) e = min(e, max(s,0.)); }
    float on = .16*sin(uT*1.6+(p.x+p.y)*1.1), blanco = step(e,.32+on)+step(abs(e-.95-on),.07);
    for (int i = 0; i < 6; i++) { float t = uT-uOndas[i].z; if (t < 1.8) { float r = distance(p,uOndas[i].xy), f = .3+t*5.; blanco += step(abs(r-f),.2*(1.-t/1.8)+.04)*step(.12,uOndas[i].w*(1.-t/1.8)); } }
    if (uEstela.z > .01) { vec2 r = p-uPaso.xy; float at = -dot(r,uEstela.xy), la = abs(dot(r,vec2(-uEstela.y,uEstela.x))); if (at > -.4 && at < 12.) blanco += step(abs(la-max(at,0.)*.28-.2),.16*(1.-at/12.)) + step(la,.3)*step(.45,ruido(vec2(la*4.,at*.9+uT*9.)))*step(at,6.); }
    vec2 w = p*.5 - d*uT*v*.28; float n = red(w); vec3 c = n < .07 ? uAgua[1] : n < .16 ? mix(uAgua[0],uAgua[1],.45) : ruido(w*.6) > .55 ? uAgua[0]*1.14 : uAgua[0]; if (v > .1) { float ra = step(.93,ruido(vec2(dot(p,vec2(-d.y,d.x))*2.2, dot(p,d)*.22-uT*v*.16))); c = mix(c,vec3(.9,1.,1.),ra); }
    c = mix(mix(c,mix(uAgua[0],uAgua[1],.16),1.-cerca), uAgua[2], min(blanco,1.)*cerca); if (!gl_FrontFacing) c = mix(c,uAgua[0]*.8,.4); gl_FragColor = vec4(mix(c,uNiebla,smoothstep(uRango.x,uRango.y,lejos)*uRango.z), min(blanco,1.)*cerca > .5 ? .97 : .84); }` });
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
