// Menu, course et classement s'affichent sans débordement sur ordinateur et téléphone, en « cinéma » et en « fluide ».
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const o of[{w:1280,h:720,cinema:true},{w:390,h:844,tactile:true},{w:844,h:390,tactile:true},{w:1280,h:720,cinema:true,circuit:'pilat'},{w:360,h:640,tactile:true,circuit:'pilat'},{w:844,h:390,tactile:true,circuit:'pilat'},{w:1280,h:720,cinema:true,circuit:'biarritz'},{w:360,h:640,tactile:true,circuit:'biarritz'},{w:1280,h:720,cinema:true,circuit:'bayonne'},{w:360,h:640,tactile:true,circuit:'bayonne'},{w:1280,h:720,cinema:true,circuit:'landes'},{w:360,h:640,tactile:true,circuit:'landes'},{w:1280,h:720,cinema:true,circuit:'toulouse'},{w:360,h:640,tactile:true,circuit:'toulouse'},{w:844,h:390,tactile:true,circuit:'toulouse'},{w:1280,h:720,cinema:true,circuit:'pic'},{w:360,h:640,tactile:true,circuit:'pic'},{w:844,h:390,tactile:true,circuit:'pic'}]){const{page,erreurs,fermer}=await ouvrir(o),nom=`${o.circuit||'bordeaux'} ${o.w}×${o.h}`;
  const dedans=s=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1},s);
  await page.evaluate(()=>{for(let i=0;i<20;i++)MK.tick(.033,false);MK.tick(.016)});
  for(const s of['#start','#circ','#tabs','#foot'])if(!await dedans(s))ko.push(`${nom} : ${s} sort de l'écran`);
  if(!await dedans('#circ [aria-pressed=true]'))ko.push(`${nom} : le circuit choisi n'est pas visible`);
  await page.evaluate(()=>{MK.start();endIntro();MK.auto=true;for(let i=0;i<200;i++)MK.tick(.033,false);MK.tick(.016)});
  for(const s of['#pos','#map','#bD','#bG','#bB','#bI','#vit'])if(!await dedans(s))ko.push(`${nom} : ${s} sort de l'écran`);
  await page.evaluate(()=>{for(let i=0;i<4000&&document.getElementById('end').hidden;i++)MK.tick(.033,false)});
  if(!await dedans('#end>div'))ko.push(`${nom} : le classement sort de l'écran`);
  ko.push(...erreurs.map(e=>nom+' : '+e));await fermer()}
// Choisir l'autre circuit recharge la page avec son décor, et le choix est retenu
{const{page,erreurs,fermer}=await ouvrir();await Promise.all([page.waitForEvent('load'),page.evaluate(()=>document.querySelector('#circ [data-i=pilat]').click())]);await page.waitForFunction('window.MK',null,{polling:200});
  const r=await page.evaluate(()=>[CIRC,document.querySelector('#circ [aria-pressed=true]').textContent,localStorage.getItem('mk_circ')]);if(r.join()!=='pilat,Dune du Pilat,"pilat"')ko.push('choix du circuit : '+r);ko.push(...erreurs);await fermer()}
bilan('écrans',ko);
