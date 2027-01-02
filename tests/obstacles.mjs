// Règle commune : deux obstacles au plus par tour et par monde, au bord, du côté extérieur, jamais près du départ.
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const circuit of['bordeaux','pilat','hossegor','bayonne','landes','toulouse','pic','espelette']){const{page,erreurs,fermer}=await ouvrir({circuit});
  const l=await page.evaluate(()=>HAZ.map(h=>{const q=TRACK.near(h.x,h.z);return{w:h.w,f:q.s/TRACK.len,d:q.d,k:TRACK.at(q.s).k}}).filter(h=>Math.abs(h.d)<Math.min(LIM,HALF)));
  for(const w of new Set(l.map(h=>h.w)))if(l.filter(h=>h.w===w).length>2)ko.push(`${circuit} : plus de deux obstacles`);
  for(const h of l){if(Math.abs(h.d)<7)ko.push(`${circuit} : obstacle à ${h.d.toFixed(1)} m du milieu`);if(h.f<.08||h.f>.92)ko.push(`${circuit} : obstacle près du départ`);if(h.k*h.d>.09)ko.push(`${circuit} : obstacle à la corde`)}
  ko.push(...erreurs);await fermer()}
bilan('obstacles',ko);
