// Pic du Midi : l'aire d'envol suit le vent, le kart vole bien au-dessus du vide et se pose, l'aile retient la chute.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'pic'}),ko=[];
const r=await page.evaluate(()=>{const o={},V=v=>{env.vent=v;cycI=v?0:1;cycT=1},pret=()=>{MK.pick(6);MK.start();endIntro();while(cdn>0)MK.tick(.033,false)};
  pret();V(1);o.ouvert=!!passe({l:0},0);V(0);o.ferme=!passe({l:0},0);
  // un vol complet, lancé depuis l'aire d'envol, le vent tombant en route
  MK.auto=true;Object.assign(me,{x:cutA.x+CUX*20,z:cutA.z+CUZ*20,h:Math.atan2(CUX,CUZ),v:34,vx:CUX*34,vz:CUZ*34,strip:1,y:0,vy:0,sp:0,inv:9,surf:0});me.g=sol(me.x,me.z);const h0=me.g;let vide=0,haut=0,aile=0,i=0;
  for(;i<900&&(me.strip||i<5);i++){V(0);MK.tick(.0167,false);vide=Math.max(vide,me.g-fond(me.x,me.z));haut=Math.max(haut,me.y);aile=Math.max(aile,me.ouv||0)}o.vide=vide;o.haut=haut;o.aile=aile;o.t=i*.0167;o.chute=h0-me.g;for(let j=0;j<60;j++)MK.tick(.0167,false);o.y=me.y;
  // même saut dans la descente, avec et sans aile
  const saut=surf=>{pret();MK.auto=true;const p=TRACK.at(TRACK.len*.74);Object.assign(me,{x:p.x,z:p.z,h:p.h,s:TRACK.len*.74,v:34,vx:Math.sin(p.h)*34,vz:Math.cos(p.h)*34,y:.5,vy:6,sp:0,inv:9,strip:0,surf,ga:1});me.g=sol(me.x,me.z);me.gp=undefined;let n=0;for(;n<300&&(me.y>0||n<3);n++){me.ga=surf;V(0);MK.tick(.0167,false)}return n*.0167};o.sans=saut(0);o.avec=saut(1);return o});
console.log(JSON.stringify(r));
if(!r.ouvert||!r.ferme)ko.push('l’aire d’envol ne suit pas le vent');
if(r.vide<12)ko.push(`on ne survole presque rien : ${r.vide} m`);
if(r.haut>3)ko.push(`le kart décroche de sa ligne de vol : ${r.haut} m`);
if(r.aile<.9)ko.push('l’aile ne se déplie pas');
if(r.t>9||r.y>1.5||r.chute<45)ko.push(`vol mal terminé : ${r.t} s, ${r.y} m, ${r.chute} m descendus`);
if(r.avec<r.sans)ko.push(`l’aile n’allonge pas le saut : ${r.avec} contre ${r.sans}`);
await fermer();bilan('pic',[...ko,...erreurs]);
