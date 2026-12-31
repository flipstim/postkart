// Menu, course et classement s'affichent sans débordement sur ordinateur et téléphone, en « cinéma » et en « fluide ».
import {ouvrir,bilan} from './page.mjs';
const ko=[];
for(const o of[{w:1280,h:720,cinema:true},{w:390,h:844,tactile:true},{w:844,h:390,tactile:true},{w:1280,h:720,cinema:true,circuit:'pilat'},{w:360,h:640,tactile:true,circuit:'pilat'},{w:844,h:390,tactile:true,circuit:'pilat'},{w:1280,h:720,cinema:true,circuit:'biarritz'},{w:360,h:640,tactile:true,circuit:'biarritz'},{w:1280,h:720,cinema:true,circuit:'bayonne'},{w:360,h:640,tactile:true,circuit:'bayonne'},{w:1280,h:720,cinema:true,circuit:'landes'},{w:360,h:640,tactile:true,circuit:'landes'},{w:1280,h:720,cinema:true,circuit:'toulouse'},{w:360,h:640,tactile:true,circuit:'toulouse'},{w:844,h:390,tactile:true,circuit:'toulouse'},{w:1280,h:720,cinema:true,circuit:'pic'},{w:360,h:640,tactile:true,circuit:'pic'},{w:844,h:390,tactile:true,circuit:'pic'}]){const{page,erreurs,fermer}=await ouvrir(o),nom=`${o.circuit||'bordeaux'} ${o.w}×${o.h}`;
  const dedans=s=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1},s);
  // Premier écran : la course et sa photo, pour tous les circuits
  for(const id of await page.evaluate(()=>Object.keys(CIRCUITS))){await page.evaluate(id=>document.querySelector(`#circ [data-i=${id}]`).click(),id);await page.waitForFunction(id=>{const i=document.getElementById('photo');return i.complete&&i.naturalWidth===1280&&i.src.includes('carte_'+id)},id,{polling:50});await page.evaluate(()=>document.getElementById('carte').getAnimations().forEach(a=>a.finish()));
    for(const s of['#carte','#cnom','#cbest','#go1','#circ [aria-pressed=true]'])if(!await dedans(s))ko.push(`${nom}, carte ${id} : ${s} sort de l'écran`);
    const c=await page.evaluate(()=>{const b=i=>document.getElementById(i).getBoundingClientRect();return[b('cbest').bottom<=b('go1').top+1,b('circ').top>=b('go1').bottom-1||b('circ').bottom<=b('carte').top+1]});if(c.includes(false))ko.push(`${nom}, carte ${id} : des textes se chevauchent`)}
  await page.evaluate(()=>document.querySelector(`#circ [data-i=${CIRC}]`).click());await page.click('#go1');
  // Second écran : les pilotes
  for(let i=0;i<8;i++){await page.evaluate(i=>{document.querySelectorAll('#tabs button')[i].click();for(let i=0;i<20;i++)MK.tick(.033,false)},i);
    if(!i&&await page.evaluate(()=>[...document.querySelectorAll('#lvl button')].some(b=>b.scrollWidth>b.clientWidth)))ko.push(`${nom} : un nom de vitesse déborde`);
    for(const s of['#start','#retour','#tabs','#foot','#stats'])if(!await dedans(s))ko.push(`${nom}, pilote ${i} : ${s} sort de l'écran`);
    if(await page.evaluate(()=>document.querySelector('#menu header').getBoundingClientRect().bottom>document.getElementById('tabs').getBoundingClientRect().top))ko.push(`${nom}, pilote ${i} : le titre touche les portraits`)}
  await page.evaluate(()=>{MK.start();endIntro();MK.auto=true;for(let i=0;i<200;i++)MK.tick(.033,false);MK.tick(.016)});
  for(const s of['#pos','#map','#bD','#bG','#bB','#bI','#vit'])if(!await dedans(s))ko.push(`${nom} : ${s} sort de l'écran`);
  await page.evaluate(()=>{for(let i=0;i<4000&&document.getElementById('end').hidden;i++)MK.tick(.033,false)});
  if(!await dedans('#end>div'))ko.push(`${nom} : le classement sort de l'écran`);
  ko.push(...erreurs.map(e=>nom+' : '+e));await fermer()}
// Au clavier : flèche, Entrée. La page se recharge avec le décor demandé et s'ouvre sur les pilotes ; le choix est retenu
{const{page,erreurs,fermer}=await ouvrir();await page.keyboard.press('ArrowRight');await Promise.all([page.waitForEvent('load'),page.keyboard.press('Enter')]);
  if(await page.evaluate(()=>document.getElementById('menu').hidden||!document.querySelectorAll('#tabs img').length))ko.push('les pilotes ne sont pas affichés pendant le chargement');
  await page.keyboard.press('ArrowRight');const s=await page.evaluate(()=>ECR.sel);await page.waitForFunction('window.MK',null,{polling:200});
  const r=await page.evaluate(()=>[CIRC,ECR.ecran,document.querySelector('#retour b').textContent,localStorage.getItem('mk_circ'),MK.ALL.indexOf(MK.me)===ECR.sel]);if(r.join()!=='pilat,pilote,Dune du Pilat,"pilat",true')ko.push('choix de la course : '+r);if(s!==1)ko.push('pilote choisi pendant le chargement : '+s);
  await page.keyboard.press('Escape');if(await page.evaluate(()=>ECR.ecran)!=='course')ko.push('Échap ne revient pas aux courses');await page.keyboard.press('Enter');await page.keyboard.press('Enter');
  if(await page.evaluate(()=>!document.getElementById('menu').hidden||!document.getElementById('course').hidden))ko.push('le menu reste affiché en course');
  // Fin de course : on revient aux courses ou aux pilotes
  await page.evaluate(()=>{endIntro();MK.auto=true;for(let i=0;i<9000&&document.getElementById('end').hidden;i++)MK.tick(.033,false)});await page.click('#autre');if(await page.evaluate(()=>ECR.ecran+document.getElementById('end').hidden)!=='coursetrue')ko.push('Changer de course après l’arrivée');
  if(/pas encore/.test(await page.textContent('#cbest')))ko.push('le meilleur tour ne s’affiche pas');
  ko.push(...erreurs);await fermer()}
bilan('écrans',ko);
