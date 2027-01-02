// Dune du Pilat : relief, surf de sable, vent et vagues ont un effet réel sur la course.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'pilat'}),ko=[];
const r=await page.evaluate(()=>{const o={},seul=()=>{MK.pick(6);MK.start();endIntro();while(cdn>0)MK.tick(.033,false);const k=me;for(const q of K)if(q!==k)Object.assign(q,{x:q.x+4000,v:0,vx:0,vz:0,off:1});return k},
  pose=(k,f,d=0)=>{const p=TRACK.at(f*LEN,d);Object.assign(k,{x:p.x,z:p.z,h:p.h,v:0,vx:0,vz:0,y:0,vy:0,s:f*LEN,g:sol(p.x,p.z),surf:0,sp:0})};
  // Une course entière : sauts, réceptions, surf, sable mou, vagues
  MK.pick(6);MK.start();endIntro();MK.auto=true;Object.assign(o,{saut:0,surf:0,mou:0,eau:0,sous:0,h0:1e9,h1:-1e9});
  for(let i=0;i<6000&&!K.every(k=>k.fin);i++){MK.tick(.033,false);for(const k of K){o.saut=Math.max(o.saut,k.y);if(k.surf)o.surf++;if(k.mou)o.mou++;if(mouille(k.x,k.z)>.5)o.eau++;if(k.y<-.01)o.sous++;o.h0=Math.min(o.h0,k.g);o.h1=Math.max(o.h1,k.g)}}
  o.finis=K.filter(k=>k.fin).length;o.pilotes=K.length;MK.auto=false;
  // Vent : à l'arrêt, cinq secondes de rafales poussent le kart sur la dune
  const der=v=>{const k=seul();pose(k,.36);env.vent=v;let t=0;for(let i=0;i<150;i++){k.vx=k.vz=0;souffle(1/30);t+=Math.hypot(k.vx,k.vz)}return t/150};o.calme=der(0);o.rafale=der(1);env.vent=0;
  return o});
console.log(JSON.stringify(r));
if(r.finis!==r.pilotes)ko.push(`${r.finis} pilotes sur ${r.pilotes} à l'arrivée`);
if(r.h1-r.h0<25)ko.push('pas assez de relief');
if(r.saut<2)ko.push('aucun saut sur les crêtes');
if(!r.surf)ko.push('personne ne surfe');
if(!r.mou)ko.push('le sable mou ne ralentit personne');
if(!r.eau)ko.push('les vagues ne touchent jamais la piste');
if(r.sous)ko.push('un kart est passé sous le sable');
if(r.calme>.001||r.rafale<.1)ko.push(`vent sans effet : ${r.calme} puis ${r.rafale}`);
await fermer();bilan('dune',[...ko,...erreurs]);
