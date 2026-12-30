// Espelette : la pelote rebondit sur la piste et renverse, la pause arrête la partie et ouvre le fronton, l'irrintzina aussi.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'espelette'}),ko=[];
const r=await page.evaluate(()=>{const o={},V=v=>{env.vent=v;cycI=v;cycT=1};MK.pick(2);MK.start();endIntro();while(cdn>0)MK.tick(.033,false);raceT=9;MK.auto=true;
  // les autres loin de la place, sans cri
  const calme=()=>{for(const k of K){if(k===me)continue;const p=TRACK.at(LEN*.6+K.indexOf(k)*8);Object.assign(k,{x:p.x,z:p.z,s:LEN*.6,ga:0,surf:0,v:0,vx:0,vz:0})}};
  const tenir=(x,z,n,v,f)=>{for(let i=0;i<n;i++){V(v);calme();Object.assign(me,{x,z,v:0,vx:0,vz:0,y:0,ga:1,surf:0,...f});MK.tick(.0167,false);if(o.guet)o.guet()}};
  // la partie : deux échanges au moins, rebonds sur la piste, annoncés aux adversaires
  let sur=0,n=0,avert=0,ph=PEL.ph;o.guet=()=>{if(PEL.ph!==ph){ph=PEL.ph;if(ph===2){n++;if(Math.abs(TRACK.near(PEL.l,PEL.lz).d)<LIM)sur++}}if(PEL.ph===1&&BETES.length)avert++};
  tenir(200,18,900,0,{inv:9,sp:0});o.guet=0;o.n=n;o.sur=sur;o.avert=avert;o.ferme=!passe({l:0},0);
  // touché quand on reste sur le point de rebond
  let touche=0;for(let i=0;i<600&&!touche;i++){V(0);calme();if(PEL.ph===1)Object.assign(me,{x:PEL.l,z:PEL.lz,v:0,vx:0,vz:0,y:0,inv:0,shield:0,plan:0,pwOn:0});MK.tick(.0167,false);if(me.sp>0)touche=1}o.touche=touche;
  // pause : la partie s'arrête, le raccourci s'ouvre
  tenir(200,18,330,1,{inv:9,sp:0});o.pause=PEL.ph===3;o.ouvert=!!passe({l:0},0);
  tenir(200,18,200,0,{inv:9,sp:0});o.referme=!passe({l:0},0);
  // l'irrintzina ouvre pendant la partie
  tenir(200,18,120,0,{inv:9,sp:0,surf:1});o.cri=!!passe({l:0},0);
  // traverser la cour d'un bout à l'autre
  V(1);tenir(200,18,90,1,{inv:9,sp:0});Object.assign(me,{x:cutA.x+CUX*16,z:cutA.z+CUZ*16,h:Math.atan2(CUX,CUZ),v:36,vx:CUX*36,vz:CUZ*36,strip:1,surf:0,s:cutA.s});let i=0,arret=0;for(;i<900&&me.x<cutB.x+6;i++){V(1);calme();me.inv=9;MK.tick(.0167,false);if(me.v<12)arret++}o.t=i*.0167;o.arret=arret;return o});
console.log(JSON.stringify(r));
if(r.n<2||r.sur<r.n)ko.push(`la pelote ne rebondit pas sur la piste : ${r.sur} sur ${r.n}`);
if(!r.avert)ko.push('les adversaires ne voient pas venir la pelote');
if(!r.touche)ko.push('la pelote traverse le kart sans le renverser');
if(!r.pause)ko.push('la partie continue pendant la pause');
if(!r.ferme||!r.ouvert||!r.referme)ko.push('les barrières ne suivent pas la partie');
if(!r.cri)ko.push('l’irrintzina n’ouvre pas le fronton');
if(r.t>9||r.arret>5)ko.push(`traversée laborieuse : ${r.t} s, ${r.arret} images à l’arrêt`);
await fermer();bilan('espelette',[...ko,...erreurs]);
