// Sur chaque circuit, huit courses complètes en Prioritaire, une par pilote, puis une en Éco et une en Express : tout le monde finit, personne ne reste coincé, les écarts restent serrés.
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const circuit of['bordeaux','pilat','hossegor','bayonne','landes','toulouse','pic','espelette']){const{page,erreurs,fermer}=await ouvrir({circuit});console.log(circuit);
const r=await page.evaluate(()=>{const o=[];for(let n=0;n<PILOTS.length+2;n++){const l=[0,2][n-PILOTS.length]??1;document.querySelectorAll('#lvl button')[l].click();MK.pick(n%PILOTS.length);MK.start();endIntro();MK.auto=true;for(let i=0;i<6000&&!MK.K.every(k=>k.fin);i++)MK.tick(.033,false);
  o.push([...MK.K].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)).map(k=>({id:k.def.id,t:k.fin,v:LEVELS[l].v})))}return o});
for(const c of r){console.log({.82:'Éco     ',1:'',1.2:'Express '}[c[0].v]+c.map(k=>`${k.id} ${k.t.toFixed(1)}`).join('  '));
  if(c.length!==8)ko.push(`${circuit} : ${c.length} karts au lieu de 8`);
  for(const k of c)if(!k.t||k.t>({pilat:140,hossegor:150}[circuit]||110)/k.v)ko.push(`${circuit} : ${k.id} n'a pas fini dans les temps`);
  if(c.at(-1).t-c[0].t>30/c[0].v)ko.push(`${circuit} : écart de ${(c.at(-1).t-c[0].t).toFixed(0)} s entre le premier et le dernier`)}
ko.push(...erreurs.map(e=>circuit+' : '+e));await fermer()}
bilan('courses',ko);
