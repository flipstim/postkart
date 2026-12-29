// Chaque pouvoir se déclenche, vide sa jauge et produit son effet.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir(),ko=[];
const effet={maite:'pwOn',pack:'pwOn',bixente:'pel',merlot:'fut',fanfare:'repousse',festayre:'vache',oihana:'ecarte',maylis:'vol'};
for(const[id,att]of Object.entries(effet)){const r=await page.evaluate(id=>{MK.pick(PILOTS.findIndex(p=>p.id===id));MK.start();endIntro();MK.auto=true;for(let i=0;i<300;i++)MK.tick(.033,false);
    const me=MK.me,o=MK.K.find(k=>k!==me);Object.assign(me,{sp:0,stone:0,pw:1,l:0});Object.assign(o,{x:me.x+6,z:me.z,l:0,slow:0,shield:0,fin:0});SHOTS.length=0;
    if(id==='oihana')Object.assign(o,{x:me.x+Math.sin(me.h)*8+Math.cos(me.h),z:me.z+Math.cos(me.h)*8-Math.sin(me.h),inv:0});const v0={x:o.vx,z:o.vz};MK.power(me);const jauge=me.pw;
    if(id==='oihana')MK.tick(.033,false);
    // Maylis : monte, passe au-dessus du voisin sans le toucher, puis se pose avec un turbo
    let vol=0;if(id==='maylis'){let h=0,choc=0,t=0;for(;t<6&&(me.plan||t<.1);t+=.0167){MK.tick(.0167,false);h=Math.max(h,me.y);if(me.sp>0)choc=1}vol=h>2.8&&h<5&&!choc&&t>2.5&&t<5&&me.bo>.5&&me.y===0}
    return{vol,jauge,ecarte:o.slow>0&&Math.hypot(o.vx-v0.x,o.vz-v0.z)>1,pwOn:me.pwOn>0,repousse:o.slow>0,[SHOTS[0]?.kind]:SHOTS.length}},id);
  if(r.jauge>0)ko.push(`${id} : la jauge n'est pas vidée`);if(!r[att])ko.push(`${id} : effet « ${att} » absent`);if(id==='merlot'&&r.fut!==3)ko.push('merlot : trois barriques attendues')}
await fermer();bilan('pouvoirs',[...ko,...erreurs]);
