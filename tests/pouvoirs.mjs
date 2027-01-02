// Chaque pouvoir se déclenche, vide sa jauge et produit son effet.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir(),ko=[];
const effet={maite:'pwOn',pack:'pwOn',bixente:'pel',merlot:'fut',festayre:'vache',oihana:'ecarte',maylis:'vol',stella:'etoile'};
for(const[id,att]of Object.entries(effet)){const r=await page.evaluate(id=>{MK.pick(PILOTS.findIndex(p=>p.id===id));MK.start();endIntro();MK.auto=true;for(let i=0;i<300;i++)MK.tick(.033,false);
    const me=MK.me,o=MK.K.find(k=>k!==me);SHOTS.length=0;tramT=99;tramV=0;tram.position.x=3000;
    // tout le monde au milieu de la piste, sur la ligne droite des quais, les autres karts loin devant
    MK.K.forEach((k,i)=>{const p=TRACK.at(k===me?0:60+i*9,0),v=k===me?30:0;Object.assign(k,{x:p.x,z:p.z,h:p.h,s:p.s??(k===me?0:60+i*9),vx:Math.sin(p.h)*v,vz:Math.cos(p.h)*v,v,y:0,vy:0,l:0,sp:0,stone:0,slow:0,bl:0,inv:0,shield:0,fin:0,it:null,itT:9,dr:0,pw:0,prog:k===me?0:60+i*9})});
    me.pw=1;Object.assign(o,{x:me.x+Math.cos(me.h)*6,z:me.z-Math.sin(me.h)*6});
    if(id==='oihana')Object.assign(o,{x:me.x+Math.sin(me.h)*8+Math.cos(me.h),z:me.z+Math.cos(me.h)*8-Math.sin(me.h),inv:0});const v0={x:o.vx,z:o.vz};MK.power(me);const jauge=me.pw;
    if(id==='oihana')step(.033);
    // Maylis : monte, passe au-dessus du voisin sans le toucher, puis se pose avec un turbo
    let vol=0;if(id==='maylis'){let h=0,choc=0,t=0;for(;t<6&&(me.plan||t<.1);t+=.0167){MK.tick(.0167,false);h=Math.max(h,me.y);if(me.sp>0)choc=1}vol=h>2.8&&h<5&&!choc&&t>2.5&&t<5&&me.bo>.5&&me.y===0}
    return{vol,jauge,ecarte:o.slow>0&&Math.hypot(o.vx-v0.x,o.vz-v0.z)>1,pwOn:me.pwOn>0,repousse:o.slow>0,[SHOTS[0]?.kind]:SHOTS.length}},id);
  if(r.jauge>0)ko.push(`${id} : la jauge n'est pas vidée`);if(!r[att])ko.push(`${id} : effet « ${att} » absent`);if(id==='merlot'&&r.fut!==3)ko.push('merlot : trois barriques attendues');if(id==='stella'&&r.etoile!==3)ko.push('stella : trois étoiles attendues')}
// Stella : l'étoile touche un kart qui file droit, manque celui qui s'écarte au dernier moment
{const r=await page.evaluate(()=>[0,1].map(ecart=>{MK.pick(PILOTS.findIndex(p=>p.id==='stella'));MK.start();endIntro();MK.auto=true;for(let i=0;i<200;i++)MK.tick(.033,false);const k=MK.me,c=MK.K.find(o=>o!==k);SHOTS.length=0;K=[k,c];tramT=99;tramV=0;tram.position.x=3000;
  let d=-5,touche=0;const pose=()=>{const p=TRACK.at(70,d),q=TRACK.at(0,0);Object.assign(c,{x:p.x,z:p.z,vx:0,vz:0,l:0,y:0,vy:0,inv:0,sp:0,shield:0,fin:0,stone:0,pw:0,it:null,itT:9});Object.assign(k,{x:q.x,z:q.z,vx:0,vz:0,l:0,sp:0,pw:0,it:null,itT:9})};
  const h0=hit;hit=(a,b,...r)=>{const v=h0(a,b,...r);if(v&&a===c&&b===k)touche=1;return v};pose();pluie(k,c,1.25);for(let i=0;i<60&&SHOTS.length;i++){if(ecart&&SHOTS[0].t<.4)d=5;pose();step(.033)}hit=h0;return{touche,reste:SHOTS.length}}));
  if(!r[0].touche)ko.push('stella : l’étoile manque une cible immobile');if(r[1].touche)ko.push('stella : l’étoile touche un kart qui s’est écarté');if(r.some(x=>x.reste))ko.push('stella : une étoile reste en l’air')}
await fermer();bilan('pouvoirs',[...ko,...erreurs]);
