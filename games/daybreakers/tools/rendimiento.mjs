// Cuánto cuesta cada cuadro según avanza la partida: juega el bot y se mide cada dos salas. Necesita npm run dev.
// SEG=170 node tools/rendimiento.mjs <calidad 0-3> <semilla> <personaje> <puerto> [url]. Sin placa de video valen los triángulos, los dibujos, las geometrías y el tiempo de JS, no los fps.
import { abre, dormir } from './cdp.mjs'; const [q='0',s='7',c='cazador',port='9970',url='http://localhost:5173/games/drawn-apart/']=process.argv.slice(2); const d='window.__daybreakers';
const p=await abre({w:1600,h:900,port:+port}); await p.ir(url); for(let i=0;i<100;i++){await dormir(300); if(await p.js(`!!(${d}&&${d}.progreso)`).catch(()=>0))break;} await dormir(1200);
await p.js(`(()=>{const D=${d};D.progreso.opciones.fichas=2;D.progreso.opciones.calidad=${q};D.progreso.cuaderno.push('prologo');D.progreso.aprendido.push('gira');D.jugar('${c}',${s},{dificultad:1});D.activar();D.bot(true);const g=D.partida;g.conReloj=false;g.herir=()=>false;
const V=D.vista,M=window.__m={};const w=(o,k,n)=>{const f=o[k].bind(o);o[k]=(...a)=>{const t=performance.now(),r=f(...a);const m=M[n]??=[0,0,0];const x=performance.now()-t;m[0]+=x;m[1]++;m[2]=Math.max(m[2],x);return r;};};
V.ajustar({...V.ajustes,calidad:${q}});V.adaptar=()=>{};
w(g,'tick','tick');w(V,'dibujar','dibujar');w(V.castillo,'actualizar','cast');w(V.efectos,'actualizar','efec');w(V.rev,'dibujar','rev');
let u=performance.now();const F=window.__f=[];(function r(t){F.push(t-u);u=t;requestAnimationFrame(r)})(u);return 1})()`);
for(let i=0;i<120;i++){await dormir(400); if(await p.js(`${d}.vista.lista`))break;}
const fin=Date.now()+Number(process.env.SEG??100)*1000; let ant=-1;
while(Date.now()<fin){ const r=await p.js(`(async()=>{const D=${d},g=D.partida;if(g.fin)return{fin:g.fin};const k=g.paso;for(let i=0;i<40&&g.paso<k+2&&!g.fin;i++){D.avanzar(3);g.jugador.vida=g.jugador.vidaMax??g.jugador.vida;await new Promise(r=>setTimeout(r,20));}
await new Promise(r=>setTimeout(r,1200));for(const k in window.__m)window.__m[k]=[0,0,0];window.__f.length=0;await new Promise(r=>setTimeout(r,2500));
const M=window.__m,f=[...window.__f].sort((a,b)=>a-b),i=D.vista.r.info,gl=D.vista.r.getContext();const n=M.dibujar[1]||1;const x=(k)=>M[k]?+(M[k][0]/n).toFixed(2):0;
const t0=performance.now();const px=new Uint8Array(4);let gp=[];for(let j=0;j<6;j++){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();D.vista.rev.dibujar(D.vista.escena,D.vista.camara,D.vista.arma);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gp.push(performance.now()-t);}gp.sort((a,b)=>a-b);
return{paso:g.paso,id:g.castillo.tramos[g.tramo].id,mundo:g.lienzo,en:g.enemigos.length,fps:(f.length/2.5).toFixed(0),p95:+f[Math.floor(f.length*.95)]?.toFixed(1),max:+f.at(-1)?.toFixed(0),tick:x('tick'),dib:x('dibujar'),cast:x('cast'),efec:x('efec'),rev:x('rev'),gpu:+gp[2].toFixed(1),tri:Math.round(i.render.triangles/1000)+'k',dc:i.render.calls,geo:i.memory.geometries,tex:i.memory.textures,prog:i.programs.length,mb:Math.round(performance.memory.usedJSHeapSize/1e6)}})()`).catch(e=>({err:String(e).slice(0,200)})); console.log(JSON.stringify(r).replace(/"/g,'')); if(r.fin||r.err)break; if(r.paso===ant)break; ant=r.paso; }
console.log('gpu',await p.js(`(()=>{const g=${d}.vista.r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''})()`),p.errs.slice(0,2)); p.fin();
