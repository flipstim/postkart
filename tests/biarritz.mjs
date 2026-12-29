// Biarritz : la marée ouvre et ferme la plage, freine qui n'a pas de planche, et frappe la passerelle.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'biarritz'}),ko=[];
const r=await page.evaluate(()=>{const o={},
  pose=(k,s,v)=>{const p=TRACK.at(s);Object.assign(k,{x:p.x,z:p.z,h:p.h,s,g:sol(p.x,p.z),y:0,vy:0,vx:Math.sin(p.h)*v,vz:Math.cos(p.h)*v,v,sp:0,inv:0,surf:0,ga:1,strip:0,plan:0,it:null,shield:0})},
  fixe=m=>{mar=m;env.vent=m;cycI=m?1:0;cycT=1},
  essai=(m,surf)=>{MK.pick(6);MK.start();endIntro();MK.auto=true;while(cdn>0)MK.tick(.033,false);for(let i=0;i<20;i++){fixe(m);MK.tick(.033,false)}
    // un kart posé au milieu du passage, lancé à 35 m/s
    const k=me,r=RAC[8];Object.assign(k,{x:r.x,z:r.z,g:sol(r.x,r.z),y:0,vy:0,h:Math.atan2(CUX,CUZ),vx:CUX*35,vz:CUZ*35,v:35,sp:0,inv:0,surf,ga:1,strip:1,pwOn:0,plan:0,bo:0});
    for(let i=0;i<30;i++){fixe(m);if(surf)k.ga=1;MK.tick(.033,false)}return{strip:k.strip,v:k.v,eau:uMer.value-k.g}};
  o.basse=essai(0,0);o.haute=essai(1,0);o.surf=essai(1,1);
  // depuis la piste, à marée haute et sans planche, l'entrée du passage est fermée
  fixe(1);o.ferme=!passe({l:0},0);fixe(0);o.ouvert=!!passe({l:0},0);
  // la lame pousse un kart posé sur la passerelle
  MK.start();endIntro();while(cdn>0)MK.tick(.033,false);let mx=0;for(let n=0;n<900&&!mx;n++){fixe(1);MK.tick(.033,false);if(paq&&!paq.f&&paq.t>.9){pose(me,paq.s,0);const p=paq.p;me.vx=me.vz=0;const t=paq;while(paq===t&&!t.f)MK.tick(.016,false);mx=Math.abs(me.vx*p.rx+me.vz*p.rz)}}o.lame=mx;
  return o});
console.log(JSON.stringify(r));
if(!r.basse.strip&&r.basse.v<25)ko.push('la plage ne se traverse pas à marée basse');
if(r.basse.eau>0)ko.push('la plage est sous l’eau à marée basse');
if(r.haute.eau<.3)ko.push('la plage reste sèche à marée haute');
if(r.haute.v>r.basse.v-6)ko.push(`la mer ne freine pas assez : ${r.haute.v} contre ${r.basse.v}`);
if(r.surf.v<r.haute.v+5)ko.push('la planche n’aide pas à marée haute');
if(!r.ferme||!r.ouvert)ko.push('le passage ne suit pas la marée');
if(r.lame<4)ko.push(`la lame ne pousse personne : ${r.lame}`);
await fermer();bilan('biarritz',[...ko,...erreurs]);
