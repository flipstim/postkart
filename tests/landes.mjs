// Landes : le train ferme la voie et renverse qui reste dessus, les adversaires l'attendent, les échasses enjambent les obstacles.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'landes'}),ko=[];
const r=await page.evaluate(()=>{const o={},pret=()=>{MK.pick(6);MK.start();endIntro();while(cdn>0)MK.tick(.033,false)},
  pose=(k,x,z,h,v,s)=>Object.assign(k,{x,z,h,v,vx:Math.sin(h)*v,vz:Math.cos(h)*v,g:sol(x,z),y:0,vy:0,sp:0,inv:0,surf:0,ga:1,strip:s||0,shield:0,plan:0,pwOn:0,stone:0});
  pret();MK.auto=true;for(let i=0;i<30;i++)MK.tick(.033,false);o.ouverte=!!passe({l:0},0);
  env.vent=1;cycI=1;cycT=0;for(let i=0;i<10;i++)MK.tick(.033,false);o.fermee=!passe({l:0},0);
  // un kart arrêté sur la voie
  let touche=0;for(let i=0;i<700&&!touche&&tr0;i++){env.vent=1;cycI=1;cycT=1;pose(me,cutA.x+VX*90,cutA.z+VZ*90,Math.atan2(VX,VZ),0,1);souffle(.0167);if(me.sp>0)touche=1}o.choc=touche;
  // un adversaire lancé vers le passage à niveau, train devant lui : il freine
  pret();const k=K[1];env.vent=1;cycI=1;cycT=0;MK.tick(.0167,false);tr0=1;trU=-12;k.strip=0;k.s=cutA.s-26;o.frein=consigne(k,34);k.s=cutA.s-150;o.loin=consigne(k,34);tr0=0;k.s=cutA.s-26;o.libre=consigne(k,34);
  // une souche : on bute dessus, sauf perché sur les échasses
  const h=HAZ[0],a=TRACK.near(h.x,h.z).p,ah=Math.atan2(a.tx,a.tz);
  const but=surf=>{pret();MK.auto=true;pose(me,h.x+.4,h.z,ah,20);me.surf=surf;MK.tick(.0167,false);return Math.hypot(me.x-h.x,me.z-h.z)};o.sans=but(0);o.avec=but(1);o.r=h.r;return o});
console.log(JSON.stringify(r));
if(!r.ouverte||!r.fermee)ko.push('la voie ne suit pas le train');
if(!r.choc)ko.push('le train traverse un kart sans effet');
if(r.frein!==-1||r.loin!==null||r.libre!==null)ko.push(`adversaires au passage à niveau : ${r.frein}, ${r.loin}, ${r.libre}`);
if(r.sans<r.r)ko.push('on traverse les souches sans échasses');
if(r.avec>r.r)ko.push('les échasses n’enjambent pas les souches');
await fermer();bilan('landes',[...ko,...erreurs]);
