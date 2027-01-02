// Une coupe entière, sur ordinateur puis sur téléphone : choix au menu, quatre courses, reprise après rechargement, points, classement et meilleur résultat.
import {ouvrir,bilan,charge} from './page.mjs';
const ko=[],ok=(c,m)=>{if(!c)ko.push(m)};
for(const o of[{w:1280,h:720,coupe:1},{w:360,h:640,tactile:true,coupe:0},{w:844,h:390,tactile:true,coupe:1,rapide:1}]){const nom=`${o.w}×${o.h}`,{page,erreurs,fermer}=await ouvrir(o);
  const dedans=async(...l)=>{for(const s of l)ok(await page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&document.querySelector(s).scrollWidth<=document.querySelector(s).clientWidth+1},s),`${nom} : ${s} déborde`)},
    lit=s=>page.textContent(s),recharge=async f=>{await Promise.all([page.waitForEvent('load'),f()]);await charge(page)};
  await dedans('#genre');await page.click('#genre [data-g=coupe]');ok(await page.evaluate(()=>document.querySelectorAll('#circ button').length===COUPES.length),`${nom} : les coupes ne s'affichent pas`);
  await page.click(`#circ [data-i="${o.coupe}"]`);await page.evaluate(()=>document.getElementById('carte').getAnimations().forEach(a=>a.finish()));await dedans('#genre','#carte','#mos','#cnom','#cbest','#go1');
  const c=await page.evaluate(i=>COUPES[i],o.coupe),vers=()=>page.click('#go1');
  if(c.c[0]===await page.evaluate(()=>CIRC))await vers();else await recharge(vers);
  ok(await page.evaluate(()=>ECR.ecran)==='pilote'&&await lit('#retour b')===c.n,`${nom} : le choix du pilote ne suit pas`);
  // « Changer » abandonne la coupe préparée, sans quitter l'écran des coupes
  await page.click('#retour');ok(await page.evaluate(()=>ECR.ecran+COUPE.phase+sessionStorage.getItem('mk_coupe'))==='coursenull',`${nom} : la coupe préparée reste après un retour`);await vers();
  await page.evaluate(()=>{document.querySelectorAll('#tabs button')[2].click();document.querySelectorAll('#lvl button')[2].click()});
  const attendu={};let n=0;
  for(const circuit of c.c){
    const e=await page.evaluate(()=>({circ:CIRC,ecran:ECR.ecran,pilote:PILOTS[ECR.sel].id}));ok(e.circ===circuit&&e.pilote==='bixente'&&e.ecran===(n?'coupe':'pilote'),`${nom}, course ${n+1} : ${JSON.stringify(e)}`);
    if(n){await dedans('#cptitre','#cpsous','#cpet','#cpcl','#cpgo','#cpfin');ok((await lit('#cpsous')).startsWith(`Course ${n+1} sur 4`),`${nom} : ${await lit('#cpsous')}`);
      ok(await page.evaluate(()=>{const b=i=>document.getElementById(i).getBoundingClientRect();return b('cpsous').bottom<=b('cpet').top+1&&b('cpcl').bottom<=b('cpgo').top+1}),`${nom} : des blocs de l'écran de coupe se chevauchent`)}
    await page.click(n?'#cpgo':'#start');
    // au milieu de la deuxième course, la page est rechargée : on revient à la même course, points intacts
    if(n===1){await page.evaluate(()=>{endIntro();for(let i=0;i<300;i++)MK.tick(.033,false)});await recharge(()=>page.reload());ok(await page.evaluate(()=>CIRC+COUPE.num+ECR.ecran)===circuit+'1coupe',`${nom} : la coupe ne reprend pas après un rechargement`);await page.keyboard.press('Enter')}
    // quitter la troisième course ramène au classement, sans rien perdre ni compter
    if(n===2){await page.evaluate(()=>{endIntro();for(let i=0;i<200;i++)MK.tick(.033,false);document.getElementById('bPause').click()});await page.click('#quit');ok(await page.evaluate(()=>ECR.ecran+COUPE.num+COUPE.res.length+document.getElementById('menu').hidden)==='coupe22true',`${nom} : quitter la course dérange la coupe`);await page.click('#cpgo')}
    const l=await page.evaluate(()=>{endIntro();const v=[LEVELS[lvl].n,MK.me.def.id];MK.auto=true;for(let i=0;i<9000&&document.getElementById('end').hidden;i++)MK.tick(.033,false);return{v,ordre:COUPE.res.at(-1)||[],texte:[...document.querySelectorAll('#end li')].map(e=>e.textContent),boutons:[...document.querySelectorAll('#end button')].filter(b=>!b.hidden).map(b=>b.textContent).join()}});
    ok(l.v.join()==='Express,bixente',`${nom} : vitesse ou pilote perdus, ${l.v}`);ok(l.ordre.length===8&&new Set(l.ordre).size===8,`${nom} : arrivée incomplète`);l.ordre.forEach((id,i)=>attendu[id]=(attendu[id]||0)+[10,8,6,5,4,3,2,1][i]);
    ok(l.texte[0]?.endsWith('+10')&&l.texte[7]?.endsWith('+1'),`${nom} : points absents de l'arrivée`);ok(l.boutons===(n<3?'Course suivante':'Classement final'),`${nom} : boutons ${l.boutons}`);await dedans('#end>div');
    n++;if(n<4)await recharge(()=>page.click('#again'));else await page.click('#again');
    const t=await page.evaluate(()=>COUPE.classement());for(const x of t)ok(x.pts===attendu[x.id],`${nom} : ${x.id} a ${x.pts} points au lieu de ${attendu[x.id]}`);ok(t.every((x,i)=>!i||t[i-1].pts>=x.pts),`${nom} : classement mal trié`);
    if(o.rapide&&n===2){ // arrêt en cours de coupe : deux appuis
      await page.click('#cpfin');ok(await page.evaluate(()=>ECR.ecran)==='coupe',`${nom} : un seul appui arrête la coupe`);await page.click('#cpfin');ok(await page.evaluate(()=>ECR.ecran+COUPE.phase)==='course',`${nom} : la coupe ne s'arrête pas`);break}}
  if(!o.rapide){await dedans('#cptitre','#cpsous','#cpet','#cpcl','#cpgo','#cpfin');
    const f=await page.evaluate(()=>({place:COUPE.place,garde:JSON.parse(localStorage.getItem('mk_coupe_'+COUPE.def.id+'_express')),titre:document.getElementById('cptitre').textContent,vu:MK.me.def.id===COUPE.classement()[0].id}));
    ok(f.garde?.place===f.place&&f.garde.pts===attendu.bixente,`${nom} : meilleur résultat mal gardé, ${JSON.stringify(f)}`);ok(f.vu,`${nom} : le vainqueur n'est pas à l'image`);ok(f.place===1?f.titre==='Coupe gagnée !':f.titre.startsWith(f.place+'e de la'),`${nom} : ${f.titre}`);
    await page.click('#cpfin');ok(/points/.test(await lit('#cbest')),`${nom} : le résultat ne s'affiche pas au menu`);ok(await page.evaluate(()=>PILOTS[ECR.sel].id)==='bixente',`${nom} : le pilote n'est plus le bon`)}
  ko.push(...erreurs.map(e=>nom+' : '+e));await fermer()}
bilan('coupes',ko);
