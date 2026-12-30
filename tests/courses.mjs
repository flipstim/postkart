// Sur chaque circuit, huit courses complètes, une par pilote : tout le monde finit, personne ne reste coincé, les écarts restent serrés.
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const circuit of['bordeaux','pilat','biarritz','bayonne','landes','toulouse','pic','espelette']){const{page,erreurs,fermer}=await ouvrir({circuit});console.log(circuit);
const r=await page.evaluate(()=>{const o=[];for(let n=0;n<PILOTS.length;n++){MK.pick(n);MK.start();endIntro();MK.auto=true;for(let i=0;i<4000&&!MK.K.every(k=>k.fin);i++)MK.tick(.033,false);
  o.push([...MK.K].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)).map(k=>({id:k.def.id,t:k.fin})))}return o});
for(const c of r){console.log(c.map(k=>`${k.id} ${k.t.toFixed(1)}`).join('  '));
  if(c.length!==8)ko.push(`${circuit} : ${c.length} karts au lieu de 8`);
  for(const k of c)if(!k.t||k.t>({pilat:140,biarritz:150}[circuit]||110))ko.push(`${circuit} : ${k.id} n'a pas fini dans les temps`);
  if(c.at(-1).t-c[0].t>30)ko.push(`${circuit} : écart de ${(c.at(-1).t-c[0].t).toFixed(0)} s entre le premier et le dernier`)}
ko.push(...erreurs.map(e=>circuit+' : '+e));await fermer()}
bilan('courses',ko);
