// Motor de imagen de la fábrica: sombra del sol → escena a baja resolución (color + identidad y normal) → brillo → composición.
// Todo lo que se ve pasa por MATERIAL(): así un cuarto, un personaje y un efecto comparten luz, tinta y tramado.
import * as T from 'three';
import { VARIANTES } from './variantes.js';

export const MAT = { liso: 0, ladrillo: 1, losa: 2, madera: 3, tela: 4, vidrio: 5, metal: 6, llama: 7, sello: 8, tierra: 9, aviso: 10, damero: 11, adoquin: 12, pasto: 13, estatica: 14, agua: 15 };
const CIELOS = { degradado: 0, noche: 1, dia: 2, vortice: 3, papel: 4 };
const NL = 12, NM = 10, NP = 16;

const COMUN = /* glsl */`
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float bayer(vec2 q){ivec2 p=ivec2(q)&3;int x=p.x^p.y,y=p.y;return (float(((x&1)<<3)|((y&1)<<2)|((x&2))|((y&2)>>1))+.5)/16.;}
float trama(vec2 q,float t){return t<.5?bayer(q):.5+.25*(cos(1.2566*(q.x+q.y))+cos(1.2566*(q.x-q.y)));}
uniform mat4 uSolM;uniform highp sampler2D uSolZ;uniform vec3 uSolD;uniform float uVidPaso,uVitral;
float sol(vec3 w){vec4 s=uSolM*vec4(w,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;return step(q.z-.0016,texture(uSolZ,q.xy).r);}
// la luz sale teñida por el vitral que cruzó: se busca el punto del rayo en el plano x = 0
vec3 vitral(vec3 w){if(uVitral<.5)return vec3(1.);float k=w.x/uSolD.x;vec2 p=vec2(w.z-uSolD.z*k,w.y-uSolD.y*k)/uVidPaso;p.x+=.5*mod(floor(p.y),2.);float h=hash(floor(p)+7.);return h<.55?vec3(1.):h<.8?vec3(.62,.95,1.25):vec3(1.25,1.12,.62);}
`;

const VERT = /* glsl */`
#ifdef ACTOR
attribute vec3 cl,cd,posB,norB;attribute float pid;varying vec3 vOsc;uniform float uMez;
#else
attribute vec3 col;attribute vec4 dat;
#endif
uniform float uSnap,uT;uniform vec2 uRes;uniform mat4 uSolM;
varying vec3 vC,vW,vN;varying vec4 vD;
void main(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=M*instanceMatrix;
  #endif
  vec3 q=position,nor=normal;
  #ifdef ACTOR
  q=mix(q,posB,uMez);nor=mix(nor,norB,uMez);vC=cl;vOsc=cd;vD=vec4(0.,300.+pid,0.,0.);
  #else
  vC=col;vD=dat;
  if(dat.x>6.5&&dat.x<7.5)q.xz+=dat.w*.07*vec2(sin(floor(uT*10.)*2.1+position.x*9.),cos(floor(uT*10.)*1.7+position.z*9.)); // llama: la punta (w=1) baila en escalones
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  vec4 p=M*vec4(q,1.);vW=p.xyz;vN=normalize(mat3(M)*nor);
  gl_Position=projectionMatrix*viewMatrix*p;
  if(uSnap>.5){vec2 g=uRes*.5;gl_Position.xy=floor(gl_Position.xy/gl_Position.w*g+.5)/g*gl_Position.w;}
}`;

const FRAG = /* glsl */`
layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;
varying vec3 vC,vW,vN;varying vec4 vD;
#ifdef ACTOR
varying vec3 vOsc;uniform float uGolpe;uniform float uPiedra;uniform float uTapado;uniform float uVelo;
#endif
${COMUN}
uniform vec3 uSuelo,uCielo,uSol,uLPos[${NL}];uniform vec4 uLCol[${NL}];uniform vec4 uMancha[${NM}];
uniform float uBandas,uDet,uTrama,uT,uSnap,uFac,uLus,uAo;uniform vec3 uOjo;uniform vec3 uTinte;
// ladrillo o losa: x = tono, y = junta (1 = junta), z = filo iluminado
vec3 bloque(vec2 u,vec2 t,float tr){u/=t;float f=floor(u.y);u.x+=tr*mod(f,2.)+hash(vec2(f,3.))*.35*tr;vec2 c=floor(u),q=(u-c)*t;float h=hash(c+11.);
  if(h>.72){q.x=(u.x-c.x)*t.x;float m=t.x*.5;if(q.x>m)q.x-=m;float a=min(q.x,m-q.x),b=min(q.y,t.y-q.y);h=hash(c+floor((u.x-c.x)*2.)*5.3);return vec3(h,step(min(a,b),.034),step(t.y-.085,q.y)*step(q.y,t.y-.034));}
  float a=min(q.x,t.x-q.x),b=min(q.y,t.y-q.y);return vec3(h,step(min(a,b),.034),step(t.y-.085,q.y)*step(q.y,t.y-.034));}
void main(){
  #ifdef ACTOR
  if(uVelo>bayer(gl_FragCoord.xy))discard; // rejilla: deja ver a quien está detrás
  #endif
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 A=vC;float em=vD.z,m=vD.x;
  if(uSnap>.5||uFac>.5){
    #ifdef ACTOR
    if(uFac>.5)N=normalize(floor(N*1.9+.5)+N*.12);else
    #endif
    {vec3 F=normalize(cross(dFdx(vW),dFdy(vW)));N=dot(F,N)<0.?-F:F;}}
  float tr=trama(floor(gl_FragCoord.xy),uTrama);
  vec2 u=abs(N.y)>.6?vW.xz:abs(N.x)>.6?vW.zy:vW.xy;float n=ruido(u*1.3+m*9.),n2=ruido(u*6.);
  #ifndef ACTOR
  if(m>.5&&m<2.5){vec3 b=m<1.5?bloque(u,vec2(.78,.40),.5):bloque(u+vD.w*13.,vec2(1.15,.95),.5);
    float s=floor(b.x*4.)/3.;A*=mix(1.,.74+.42*s,uDet);A=mix(A,A*vec3(.86,.93,1.12),step(.8,b.x)*uDet);
    A*=1.-.28*uDet*step(.60,n*.7+n2*.4);A*=1.+.45*b.z*uDet;A=mix(A,A*(m<1.5?.32:.50),b.y);
    float g=abs(ruido(u*.9+31.)-.5);A=mix(A,A*.38,step(g,.012*step(.58,ruido(u*.33+3.)))*step(m,3.)); // grietas
    float mu=(m<1.5?smoothstep(1.5,0.,vW.y):.35)*ruido(u*.8+70.);if(m<1.5)A=mix(A,vec3(.20,.33,.27),step(.42+.2*n2,mu)*.75*uDet);
  }else if(m<3.5&&m>2.5){float g=ruido(vec2(u.x*1.4,u.y*15.));A*=1.-.30*uDet*step(.55,g);A*=1.-.4*step(fract(u.y*2.6),.08);}
  else if(m<4.5&&m>3.5){vec2 q=vD.w>1.5?vec2(0.):vec2(0.);float g=ruido(u*vec2(26.,5.));A*=1.-.16*uDet*step(.5,g);}
  else if(m<5.5&&m>4.5){vec2 q=vec2(vW.z,vW.y)/uVidPaso;q.x+=.5*mod(floor(q.y),2.);float h=hash(floor(q)+7.);vec2 f=fract(q);A*=(h<.55?vec3(1.):h<.8?vec3(.62,.95,1.25):vec3(1.25,1.12,.62))*(.7+.5*hash(floor(q)+2.));if(min(f.x,f.y)<.09)A*=.12;}
  else if(m<6.5&&m>5.5){A*=1.-.35*uDet*step(.62,n2);}
  else if(m<8.5&&m>7.5){vec2 q=vW.xz-uMancha[0].xy*0.-vec2(8.6,8.0);float r=length(q),a=atan(q.y,q.x),k=0.;
    k=max(k,step(abs(r-2.55),.07));k=max(k,step(abs(r-2.28),.03));k=max(k,step(abs(r-.95),.05));
    float z=6.2831/9.,b=abs(mod(a+z*.5,z)-z*.5);k=max(k,step(b*r,.045)*step(.95,r)*step(r,2.28));
    vec2 o=vec2(r*cos(b)-1.68,r*sin(b));k=max(k,step(abs(length(o)-.40),.045));
    vec2 h=q-vec2(0.,.12);k=max(k,step(length(h*vec2(1.,1.15)),.36));for(int i=0;i<4;i++){float c=-2.35+float(i)*.52;vec2 d=vec2(cos(c),sin(c))*.60;k=max(k,step(length(q-d),.145));}
    vec3 b2=bloque(vW.xz,vec2(1.15,.95),.5);A*=.80+.3*floor(b2.x*4.)/3.*uDet;A=mix(A,vec3(.075,.06,.13),k*(1.-.55*step(.66,n2)));A=mix(A,A*.35,b2.y);}
  else if(m<9.5&&m>8.5){A*=1.-.3*step(.5,n2);}
  else if(m<11.5&&m>10.5){vec2 q=floor(u/max(vD.w,.2)+.001);A*=mix(.07,1.,mod(q.x+q.y,2.))*(1.-.12*uDet*step(.6,n2));}
  else if(m<12.5&&m>11.5){vec2 q=u*vec2(1.75,2.1),c=floor(q);float a=9.,b=9.,h=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 e=c+vec2(i,j),o=e+.5+.34*(vec2(hash(e),hash(e+9.))-.5);float d=length((q-o)*vec2(1.,1.12));if(d<a){b=a;a=d;h=hash(e+3.);}else b=min(b,d);}
    float g=b-a;A*=.72+.42*h;A*=mix(.30,1.,step(.10,g));A*=1.+.5*smoothstep(.16,.6,g)*step(.3,h);}
  else if(m<13.5&&m>12.5){float g=ruido(u*17.)*.6+ruido(u*vec2(41.,29.))*.4,k=ruido(u*.7);A*=.62+.38*step(.38,g)+.22*step(.70,g);A=mix(A,A*vec3(1.25,1.05,.55),step(.62,k)*.6);}
  else if(m<14.5&&m>13.5){float g=hash(floor(u*26.)+floor(uT*14.));A*=.35+1.3*step(.45,g);em*=.5+g;}
  else if(m>14.5){float g=ruido(u*vec2(1.6,5.)+vec2(floor(uT*6.)*.22,0.));A*=.6+.4*step(.45,g)+1.5*step(.80,g);}
  #endif
  // --- luz
  vec3 P=vW+N*.05;float nl=dot(N,-uSolD),s=nl>0.?sol(P)*step(.02,nl)*(.62+.38*step(.45,nl)):0.;
  float ao=mix(1.,min(smoothstep(-.2,1.3,vW.x),smoothstep(-.2,1.3,vW.z)),.45*uAo);
  vec3 L=mix(uSuelo,uCielo,N.y*.5+.5)*(.55+.45*step(-.15+.3*tr,N.y+N.x*.35))*ao;
  vec3 pt=vec3(0.);for(int i=0;i<${NL};i++){float r=uLCol[i].w;if(r<=0.)continue;vec3 d=uLPos[i]-vW;float q=length(d);if(q>r)continue;float a=1.-q/r;pt+=uLCol[i].rgb*a*a*clamp(dot(N,d/q)*.75+.35,0.,1.);}
  float l=max(pt.r,max(pt.g,pt.b));if(l>.001)pt*=(floor(min(l,1.6)*uBandas+tr)/uBandas)/l;
  float mn=0.;if(N.y>.7)for(int i=0;i<${NM};i++){vec4 k=uMancha[i];if(k.w<=0.)continue;float dy=vW.y-k.y;if(abs(dy)<.35)mn=max(mn,step(length((vW.xz-k.xz)*vec2(1.,1.)),k.w*(.85+.15*tr)));}
  #ifdef ACTOR
  vec3 V=normalize(uOjo),B=vOsc;if(uPiedra>.5){float g=dot(A,vec3(.3,.6,.1));A=vec3(.46,.45,.56)*(.55+.45*g);B=vec3(.13,.12,.20);A*=1.-.3*step(.55,n2);}
  // personajes: dos tonos propios (luz y sombra) más el color de la sala; así nunca se pierden en lo oscuro
  float w=dot(N,normalize(vec3(-.35,.8,.55)));float k=step(tr*.34,w*.8+.12+s*.5);vec3 c=mix(B*1.25,A,k);
  vec3 amb=mix(vec3(1.),(uSuelo+uCielo)*2.2,.30);vec3 C=c*(amb*.92+s*uSol*.42+pt*.62);
  C+=step(.955,dot(N,normalize(vec3(-.5,1.2,1.))))*k*.14*(A+.25);
  float ri=pow(1.-max(dot(N,V),0.),2.);C+=uSol*step(.42+.12*tr,ri*max(0.,dot(N,normalize(vec3(-1.,.35,-.2)))))*.38*A+uSol*step(.42+.12*tr,ri*max(0.,dot(N,normalize(vec3(-1.,.35,-.2)))))*.10;
  if(uPiedra>.5)C=A*(L+s*uSol*.8+pt);
  if(uLus>0.){float e=max(0.,dot(N,normalize(V-uSolD)));C*=.80;C+=uLus*(uSol*.22+.12)*(pow(e,22.)+.3*step(.93,e));}
  C=mix(C,vec3(1.,.97,.9),uGolpe);
  #else
  vec3 C=A*(L*(1.-mn*.6)+s*uSol*vitral(vW)*(1.-mn*.45)+pt*(1.-mn*.35));
  if(uLus>0.&&em<.001){float e=max(0.,dot(N,normalize(normalize(uOjo)-uSolD)));C+=uLus*(uSol*s+uCielo*.35+pt*.5)*pow(e,m>5.5&&m<6.5?10.:24.)*(.4+.6*n2);}
  C=mix(C,A*uTinte,step(.001,em))+A*em*uTinte*step(.001,em);
  #endif
  float ident=vD.y;
  #ifndef ACTOR
  if(m>9.5&&m<10.5&&tr>.42)discard; // trama: aviso en el piso que deja ver las losas
  #else
  if(uTapado>.5){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5)discard;C=vec3(1.,.16,.24);ident=299.;}
  #endif
  #ifdef ACTOR
  if(uPiedra>.5)ident=250.;
  #endif
  oC=vec4(C,ident);oN=vec4(N,em);
}`;

const COMP = /* glsl */`
layout(location=0) out vec4 o;
uniform sampler2D uC,uNo,uZ,uB;uniform vec2 uRes,uNF;uniform float uOrto,uTrama,uRayos,uGrosor,uHalo,uBrillo,uSat,uCon,uNiv,uGrano,uT,uDano,uNegro,uCie,uPez,uOleo,uCrt,uVin,uDuo,uExp;uniform vec4 uLuna;uniform vec3 uNeb,uDA,uDB,uDC,uPal[${NP}];uniform int uNP;
uniform vec3 uTinta,uF0,uF1,uSol,uMin,uMax;uniform vec4 uNie;uniform vec2 uBru;uniform mat4 uInv;
${COMUN}
float lz(float d){return uOrto>.5?mix(uNF.x,uNF.y,d):uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec4 C(ivec2 p){return texelFetch(uC,clamp(p,ivec2(0),ivec2(uRes)-1),0);}
float Z(ivec2 p){return lz(texelFetch(uZ,clamp(p,ivec2(0),ivec2(uRes)-1),0).r);}
float nube(vec2 p){return ruido(p)*.5+ruido(p*2.1+7.)*.27+ruido(p*4.3+3.)*.15+ruido(p*9.)*.08;}
vec3 cielo(vec2 uv,float tr){float as=uRes.x/uRes.y;vec2 q=vec2((uv.x-.5)*as,uv.y);float g=clamp(uv.y*1.1-abs(uv.x-.5)*.6,0.,1.);
  if(uCie<.5)return mix(uF0,uF1,floor(g*6.+tr)/6.);
  if(uCie<1.5){vec3 k=mix(uF0,uF1,smoothstep(.1,.95,uv.y));float n=nube(q*vec2(2.2,3.4)+vec2(floor(uT*4.)*.004,3.)),w=nube(q*3.+vec2(n*2.4,11.));k+=uNeb*smoothstep(.42,.78,w)*1.2;k*=1.-.55*smoothstep(.50,.66,n)*step(n,.9);
    vec2 c=floor(q*uRes.y/3.);float h=hash(c+5.);k+=step(.9965,h)*(.5+.5*hash(c+floor(uT*3.)))*vec3(1.,.95,1.1)*step(.25,uv.y);
    vec2 l=q-uLuna.xy;float d=length(l);if(uLuna.z>0.){k+=vec3(1.,.95,.85)*.35*exp(-max(0.,d-uLuna.z)*7.)*uLuna.w;if(d<uLuna.z)k=mix(vec3(1.02,.98,.86),vec3(.74,.70,.72),step(.56,nube(l/uLuna.z*2.2+4.)))*uLuna.w;}return k;}
  if(uCie<2.5){vec3 k=mix(uF0,uF1,smoothstep(.0,.9,uv.y));float n=nube(q*vec2(1.7,3.2)+vec2(uT*.01,2.));k=mix(k,vec3(1.02,1.03,1.05),step(.60,n));k=mix(k,vec3(.80,.90,1.02),step(.60,n)*step(nube(q*vec2(1.7,3.2)+vec2(uT*.01,2.06)),.60));return k;}
  if(uCie<3.5){vec2 c=q-uLuna.xy;float d=length(c)+.001,a=1.7/(d+.16)-uT*.05,s=sin(a),r=cos(a);vec2 g=vec2(c.x*r-c.y*s,c.x*s+c.y*r)/pow(d,.45);float n=nube(g*1.7+9.),w=nube(g*3.4+4.);vec3 k=mix(uF0,uF1,smoothstep(.35,.75,n));k+=uNeb*smoothstep(.5,.8,w)*.8;k+=vec3(1.1,1.,1.25)*(exp(-d*7.)*1.3+.18*step(.70,w)*exp(-d*1.6));vec2 e=floor(q*uRes.y/3.);k+=step(.997,hash(e))*.7;return k;}
  float a=nube(q*vec2(1.2,7.)+vec2(q.y*3.,0.)),b=nube(q*vec2(9.,26.));vec3 k=mix(uF0,uF1,step(.55,a));return mix(k,uNeb,step(.63,a)*step(.42,b));}
vec3 oleo(ivec2 p,float id){vec3 mj=vec3(0.);float v=9.;for(int c=0;c<4;c++){ivec2 g=ivec2((c&1)*2-1,(c&2)-1);vec3 s=vec3(0.);float s2=0.,n=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 q=C(p+g*ivec2(x,y));if(q.a<.5&&id>.5||q.a>.5&&id<.5)continue;vec3 e=min(q.rgb,vec3(2.));s+=e;s2+=dot(e,e);n+=1.;}s/=max(n,1.);float w=s2/max(n,1.)-dot(s,s);if(w<v){v=w;mj=s;}}return mj;}
vec3 mundo(vec2 uv,float d){vec4 w=uInv*vec4(uv*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;if(uPez>0.){vec2 a=vec2(max(1.,uRes.x/uRes.y),max(1.,uRes.y/uRes.x)),q=(uv-.5)*a;float r=length(q)*2.*mix(1.,.86,step(1.01,max(a.x,a.y)));if(r>1.12){o=vec4(0.,0.,0.,1.);return;}uv=.5+q*(1.+uPez*r*r)/(1.+uPez*.45)/a;}
  ivec2 p=ivec2(uv*uRes);vec4 c=C(p),nn=texelFetch(uNo,p,0);float z=Z(p),id=c.a,tr=trama(vec2(p),uTrama);vec3 k=c.rgb;
  bool act=id>=300.;
  if(uOleo>.5&&id>.5)k=oleo(p,id);
  if(id<.5)k=cielo(uv,tr);
  bool tin=false,sil=false;float hal=0.;
  int G=int(uGrosor);
  for(int q=0;q<8;q++){ivec2 d=q==0?ivec2(1,0):q==1?ivec2(-1,0):q==2?ivec2(0,1):q==3?ivec2(0,-1):q==4?ivec2(1,1):q==5?ivec2(-1,1):q==6?ivec2(1,-1):ivec2(-1,-1);
    if(G>0&&q<4){vec4 e=C(p+d);float ze=Z(p+d);
      if(e.a==299.||id==299.)continue; // 299 = silueta de un tapado: sin tinta ni halo
      if(act){if(e.a<300.&&z<ze+.6)tin=sil=true;else if(e.a>=300.&&(ze<z-.16||(e.a!=id&&ze<=z-(G>1?0.:.02))))tin=true;}
      if(!act&&id>.5&&e.a!=id&&e.a<300.&&(ze>z+.10||e.a<.5))tin=true;}
    if(G>1){ivec2 d2=d*2;vec4 e=C(p+d2);float ze=Z(p+d2);if(act&&e.a<299.&&z<ze+.6)tin=true;if(!act&&id!=299.&&id>.5&&e.a!=id&&q<4&&ze>z+.35)tin=true;}
    if(uHalo>0.&&!act&&id!=299.){vec4 e=C(p+d);if(e.a>=300.&&Z(p+d)<z+.1&&nn.a<.01)hal=1.;}
  }
  if(id>.5&&!act&&!tin&&G>0&&nn.a<.01){vec3 a=texelFetch(uNo,p+ivec2(0,1),0).xyz;float za=Z(p+ivec2(0,1));if(nn.y<.6&&a.y>.7&&abs(za-z)<.12)k=k*1.55+.035;} // filo de arriba de cada bloque
  if(tin)k=mix(uTinta,k*.18,act?(sil?.0:G>1?.0:.75):(nn.y>.7&&G<2?.62:.35));
  if(hal>.5&&uHalo>0.&&hash(floor(vec2(p)/vec2(9.,7.))+floor(uT*6.))>.14)k=mix(k,vec3(.96,.97,.92),uHalo);
  // --- polvo iluminado: se marcha el rayo dentro de la sala mirando la misma sombra del sol
  float d=texelFetch(uZ,p,0).r;vec3 a=mundo(uv,0.),b=mundo(uv,d),v=b-a;vec3 t0=(uMin-a)/v,t1=(uMax-a)/v,mi=min(t0,t1),ma=max(t0,t1);float e0=max(max(mi.x,mi.y),max(mi.z,0.)),e1=min(min(ma.x,ma.y),min(ma.z,1.));
  if(uRayos>0.&&e1>e0){vec3 s=vec3(0.);float L=length(v)*(e1-e0);for(int i=0;i<22;i++){vec3 q=a+v*mix(e0,e1,(float(i)+tr)/22.);s+=sol(q)*vitral(q);}s*=L/22.;float l=dot(s,vec3(.333));l=floor(min(l*.55,1.)*7.+tr*.9)/7.;k+=uSol*normalize(s+.001)*1.4*l*uRayos*.24*(1.-.4*float(act));}
  if(uNie.w>0.&&id>.5){float f=1.-exp(-max(0.,z-(uOrto>.5?37.:6.))*uNie.w*1.6);if(uBru.y>0.)f=max(f,clamp((uBru.x-mundo(uv,texture(uZ,uv).r).y)/uBru.y,0.,.92));k=mix(k,uNie.rgb,f);}
  k+=texture(uB,uv).rgb*uBrillo;k*=uExp;
  if(uDuo>0.){float l=dot(k,vec3(.3,.55,.15));vec3 g=l<.4?mix(uDA,uDB,l/.4):mix(uDB,uDC,min(1.,(l-.4)/.6));k=mix(k,g,uDuo*(1.-.55*smoothstep(.35,.8,(k.r-max(k.g,k.b))/max(.05,k.r))));}
  k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,uSat);k=max(k,0.);k=mix(k,.7+(k-.7)/(1.+(k-.7)*1.9),step(.7,k));k=mix(k,k*k*(3.-2.*k),uCon-1.);
  float vi=dot(uv-.5,uv-.5);k*=1.-vi*uVin;k=mix(k,vec3(.75,.03,.10),uDano*smoothstep(.12,.5,vi+tr*.06));
  k+=(hash(vec2(p)+floor(uT*12.))-.5)*uGrano;
  if(uNiv>0.)k=floor(k*uNiv+tr)/uNiv;
  if(uNP>0){vec3 q=k+(tr-.5)*.085,b=uPal[0];float d=9.;for(int i=0;i<uNP;i++){vec3 e=(uPal[i]-q)*vec3(.9,1.2,.75);float w=dot(e,e);if(w<d){d=w;b=uPal[i];}}k=mix(b,k,uDano*.5);}
  if(uCrt>0.){ivec2 e=ivec2(gl_FragCoord.xy);k*=1.-uCrt*.34*float(e.y&1);k*=mix(vec3(1.),vec3(e.x%3==0,e.x%3==1,e.x%3==2)*.9+.62,uCrt*.55);}
  o=vec4(k*(1.-uNegro),1.);
}`;

export function creaMotor(lienzo, { sol = [.80, -.50, .20], sala = [[0, 0, 0], [18, 7, 14]], vidrio = .46 } = {}) {
  const R = new T.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false;
  const D = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), med = new T.Vector3(), solM = new T.Matrix4(), sc = new T.OrthographicCamera(-15, 15, 11, -11, 1, 60); sc.layers.enable(1);
  const alumbra = (dir, caja, ancho = 15) => { D.set(...dir).normalize(); a.set(...caja[0]); b.set(...caja[1]); med.copy(a).add(b).multiplyScalar(.5); Object.assign(sc, { left: -ancho, right: ancho, top: ancho * .74, bottom: -ancho * .74 }); sc.updateProjectionMatrix(); sc.position.copy(med).addScaledVector(D, -28); sc.lookAt(med); sc.updateMatrixWorld(); solM.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse); }; alumbra(sol, sala);
  const sz = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const U = {
    uSolM: { value: solM }, uSolZ: { value: sz.depthTexture }, uSolD: { value: D }, uVidPaso: { value: vidrio }, uVitral: { value: 1 },
    uRes: { value: new T.Vector2(2, 2) }, uT: { value: 0 }, uSnap: { value: 0 }, uBandas: { value: 5 }, uDet: { value: 1 }, uTrama: { value: 0 }, uFac: { value: 0 }, uLus: { value: 0 }, uAo: { value: 1 }, uOjo: { value: new T.Vector3() }, uTinte: { value: new T.Vector3(1, 1, 1) },
    uSuelo: { value: new T.Vector3() }, uCielo: { value: new T.Vector3() }, uSol: { value: new T.Vector3() },
    uLPos: { value: Array.from({ length: NL }, () => new T.Vector3()) }, uLCol: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uMancha: { value: Array.from({ length: NM }, () => new T.Vector4()) },
  };
  const material = (extra = {}, actor = false) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...extra }, defines: actor ? { ACTOR: 1 } : {}, side: T.DoubleSide, blending: T.NoBlending });
  // GLSL3 en three: varying/attribute se siguen escribiendo a la antigua gracias a los #define que agrega el propio three
  const mundo = new T.Scene(), raiz = new T.Group(), sombra = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); mundo.add(raiz);
  const orto = new T.OrthographicCamera(-1, 1, 1, -1, .5, 90), pers = new T.PerspectiveCamera(50, 1, .3, 90); let cam = orto;
  const rt = new T.WebGLRenderTarget(4, 4, { count: 2, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
  const mk = () => new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false }), b1 = mk(), b2 = mk();
  const pase = (fragmentShader, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader, uniforms });
  const P = pase(COMP, { ...U, uC: { value: rt.textures[0] }, uNo: { value: rt.textures[1] }, uZ: { value: rt.depthTexture }, uB: { value: b2.texture }, uNF: { value: new T.Vector2(.5, 90) }, uInv: { value: new T.Matrix4() }, uMin: { value: a }, uMax: { value: b }, uTinta: { value: new T.Vector3() }, uF0: { value: new T.Vector3() }, uF1: { value: new T.Vector3() }, uNie: { value: new T.Vector4() }, uBru: { value: new T.Vector2() }, uLuna: { value: new T.Vector4() }, uNP: { value: 0 }, uPal: { value: Array.from({ length: NP }, () => new T.Vector3()) }, ...Object.fromEntries(['uNeb', 'uDA', 'uDB', 'uDC'].map(k => [k, { value: new T.Vector3() }])),
    ...Object.fromEntries(['uOrto', 'uRayos', 'uGrosor', 'uHalo', 'uBrillo', 'uSat', 'uCon', 'uNiv', 'uGrano', 'uDano', 'uNegro', 'uCie', 'uPez', 'uOleo', 'uCrt', 'uVin', 'uDuo', 'uExp'].map(k => [k, { value: 0 }])) });
  const BL = pase('layout(location=0) out vec4 o;uniform sampler2D t;uniform vec2 d;uniform float u;void main(){vec2 r=vec2(textureSize(t,0)),q=gl_FragCoord.xy/vec2(u>.5?r*.5:r);if(u>.5)q=gl_FragCoord.xy*2./r;vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=texture(t,q+d*float(i)/r).rgb;if(u>.5)c=max(c-.92,0.)*1.1;s+=min(c,vec3(3.))*g;w+=g;}o=vec4(s/w,1.);}', { t: { value: null }, d: { value: new T.Vector2() }, u: { value: 0 } });
  const pant = new T.Mesh(new T.PlaneGeometry(2, 2), P); pant.frustumCulled = false; const PE = new T.Scene().add(pant), pc = new T.Camera();
  const conj = [{ g: raiz, luces: [], sol, sala }];
  const M = { T, R, U, P, escena: raiz, material, rt, luces: conj[0].luces, manchas: [], variante: null, lente: null, marco: null, W: 2, H: 2, cw: 1, ch: 1, esc: 1, mira: med.clone(), zoom: 1, azimut: Math.PI / 4, altura: .62,
    /** Construye una escena aparte: lo que fn agregue a motor.escena y motor.luces queda en ella. Se muestra con muestra(). */
    conjunto(o, fn) { const c = { g: new T.Group(), luces: [], sol, sala, ancho: 15, ...o }, e = M.escena, l = M.luces; c.g.visible = false; mundo.add(c.g); conj.push(c); M.escena = c.g; M.luces = c.luces; try { c.dato = fn(M); } finally { M.escena = e; M.luces = l; } return c; },
    muestra(c = conj[0]) { for (const q of conj) q.g.visible = q === c; M.escena = c.g; M.luces = c.luces; M.manchas = []; U.uAo.value = c.ao ?? 1; U.uVitral.value = c.vitral ?? 1; if (c === conj[0]) { M.lente = null; M.azimut = Math.PI / 4; M.altura = .62; } alumbra(c.solDe?.(M.variante) ?? c.sol, c.sala, c.ancho); },
    ponVariante(n) { const v = M.variante = { id: n, ...VARIANTES[n] }, s = (u, x) => u.value.set(...x);
      U.uSnap.value = v.snap; U.uTrama.value = v.trama; U.uBandas.value = v.bandas; U.uDet.value = v.detalle; s(U.uSuelo, v.suelo); s(U.uCielo, v.cielo); s(U.uSol, v.sol);
      const q = P.uniforms; s(q.uTinta, v.tinta); s(q.uF0, v.fondo[0]); s(q.uF1, v.fondo[1]); s(q.uNie, v.niebla); s(q.uBru, v.bruma); q.uRayos.value = v.rayos; q.uGrosor.value = v.grosor; q.uHalo.value = v.halo; q.uBrillo.value = v.brillo; q.uSat.value = v.sat; q.uCon.value = v.contraste; q.uNiv.value = v.niveles; q.uGrano.value = v.grano; q.uCie.value = CIELOS[v.cie]; s(q.uLuna, v.luna); s(q.uNeb, v.nebulosa); q.uPez.value = v.pez; q.uOleo.value = v.oleo; q.uCrt.value = v.crt; q.uVin.value = v.vineta; q.uExp.value = v.expo; q.uDuo.value = v.duo ? v.duo[3] : 0; if (v.duo) { s(q.uDA, v.duo[0]); s(q.uDB, v.duo[1]); s(q.uDC, v.duo[2]); }
      U.uFac.value = v.facetas; U.uLus.value = v.lustre; q.uNP.value = v.paleta.length; v.paleta.forEach((h, i) => q.uPal.value[i].set((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)); M.talla(); },
    talla() { const [w, h] = M.marco?.() ?? [innerWidth, innerHeight], dpr = Math.min(devicePixelRatio || 1, 3), corto = Math.min(w, h) * dpr, e = Math.max(1, Math.round(corto / M.variante.alto)); M.cw = w; M.ch = h; M.W = Math.ceil(w * dpr / e); M.H = Math.ceil(h * dpr / e); M.esc = e / dpr;
      R.setSize(M.W, M.H, false); lienzo.style.width = M.W * M.esc + 'px'; lienzo.style.height = M.H * M.esc + 'px'; rt.setSize(M.W, M.H); b1.setSize(M.W >> 1, M.H >> 1); b2.setSize(M.W >> 1, M.H >> 1); U.uRes.value.set(M.W, M.H); },
    camara() { const v = { ...M.variante, ...M.lente }; cam = v.persp ? pers : orto; P.uniforms.uOrto.value = +!v.persp; const el = M.altura - (v.persp ? .12 : 0), dir = new T.Vector3(Math.sin(M.azimut) * Math.cos(el), Math.sin(el), Math.cos(M.azimut) * Math.cos(el)), vista = v.vista / M.zoom * Math.max(1, Math.min(1.45, .8 * M.H / M.W + .35)); U.uOjo.value.copy(dir);
      if (v.persp) { const d = vista * .5 / Math.tan(v.persp * Math.PI / 360) * 1.05; pers.fov = v.persp; pers.aspect = M.W / M.H; pers.updateProjectionMatrix(); cam.position.copy(M.mira).addScaledVector(dir, d); cam.lookAt(M.mira); }
      else { const h = vista / 2, r = M.W / M.H; Object.assign(orto, { left: -h * r, right: h * r, top: h, bottom: -h }); orto.updateProjectionMatrix(); cam.position.copy(M.mira).addScaledVector(dir, 34); cam.lookAt(M.mira);
        const px = vista / M.H, x = new T.Vector3().setFromMatrixColumn(cam.matrix, 0), y = new T.Vector3().setFromMatrixColumn(cam.matrix, 1), qx = cam.position.dot(x), qy = cam.position.dot(y); cam.position.addScaledVector(x, Math.round(qx / px) * px - qx).addScaledVector(y, Math.round(qy / px) * px - qy); } // a la rejilla: la piedra no hierve al mover la cámara
      cam.updateMatrixWorld(); },
    proyecta(v) { const q = v.clone().project(cam); return [(q.x + 1) / 2 * M.W * M.esc, (1 - q.y) / 2 * M.H * M.esc, q.z]; },
    pinta(t) { U.uT.value = t; M.camara();
      const L = M.luces.filter(l => l.r > 0).sort((p, q) => p.p.distanceToSquared(M.mira) - q.p.distanceToSquared(M.mira)); const v = M.variante.vela;
      for (let i = 0; i < NL; i++) { const l = L[i], c = U.uLCol.value[i]; if (!l) { c.w = 0; continue; } const f = l.fija ? 1 : .88 + .12 * Math.sin(Math.floor(t * 10) * 12.9898 + i * 4.1); U.uLPos.value[i].copy(l.p); c.set(...(l.c || v), l.r); c.x *= f; c.y *= f; c.z *= f; }
      for (let i = 0; i < NM; i++) U.uMancha.value[i].set(...(M.manchas[i] || [0, 0, 0, 0]));
      R.setRenderTarget(sz); R.setClearColor(0, 0); R.clear(); mundo.overrideMaterial = sombra; const oc = []; mundo.traverseVisible(q => { if (q.userData.sinSombra && q.visible) { q.visible = false; oc.push(q); } }); R.render(mundo, sc); oc.forEach(q => q.visible = true); mundo.overrideMaterial = null;
      R.setRenderTarget(rt); R.clear(); R.render(mundo, cam);
      const u = BL.uniforms; pant.material = BL; u.t.value = rt.textures[0]; u.u.value = 1; u.d.value.set(1.6, 0); R.setRenderTarget(b1); R.render(PE, pc); u.t.value = b1.texture; u.u.value = 0; u.d.value.set(0, 1); R.setRenderTarget(b2); R.render(PE, pc);
      pant.material = P; P.uniforms.uNF.value.set(cam.near, cam.far); P.uniforms.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); R.setRenderTarget(null); R.render(PE, pc); },
  };
  addEventListener('resize', () => M.variante && M.talla());
  return M;
}
