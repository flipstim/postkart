// Menu, course et classement s'affichent sans débordement sur ordinateur et téléphone, en « cinéma » et en « fluide ».
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const o of[{w:1280,h:720,cinema:true},{w:390,h:844,tactile:true},{w:844,h:390,tactile:true}]){const{page,erreurs,fermer}=await ouvrir(o),nom=`${o.w}×${o.h}`;
  const dedans=s=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1},s);
  await page.evaluate(()=>{for(let i=0;i<20;i++)MK.tick(.033,false);MK.tick(.016)});
  for(const s of['#start','#tabs','#foot'])if(!await dedans(s))ko.push(`${nom} : ${s} sort de l'écran`);
  await page.evaluate(()=>{MK.start();endIntro();MK.auto=true;for(let i=0;i<200;i++)MK.tick(.033,false);MK.tick(.016)});
  for(const s of['#pos','#map','#bD'])if(!await dedans(s))ko.push(`${nom} : ${s} sort de l'écran`);
  await page.evaluate(()=>{for(let i=0;i<4000&&document.getElementById('end').hidden;i++)MK.tick(.033,false)});
  if(!await dedans('#end>div'))ko.push(`${nom} : le classement sort de l'écran`);
  ko.push(...erreurs.map(e=>nom+' : '+e));await fermer()}
bilan('écrans',ko);
