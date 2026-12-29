// Toulouse : l'écluse descend et remonte avec les karts dessus, le pont flottant fait l'inverse, la sirène remplit le sas.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'toulouse'}),ko=[];
const r=await page.evaluate(()=>{const o={},V=v=>{env.vent=v;cycI=v;cycT=1},u0=CTL/2,X=cutA.x+CUX*u0,Z=cutA.z+CUZ*u0;
  MK.pick(6);MK.start();endIntro();while(cdn>0)MK.tick(.033,false);// les adversaires n'ont pas de sirène pendant l'essai
  const muets=()=>{for(const k of K)if(k!==me){k.ga=0;k.surf=0}};
  const tenir=(n,v,surf)=>{let sous=0;for(let i=0;i<n;i++){V(v);muets();Object.assign(me,{x:X,z:Z,vx:0,vz:0,v:0,strip:1,sp:0,inv:9,ga:1,surf:surf||0});MK.tick(.0167,false);if(me.y<-.05)sous++}return sous};
  const pont=()=>sol(XB,TRACK.at(TRACK.near(XB,116).s).z);
  o.sous=tenir(60,0);o.haut=me.g;o.pont0=pont();o.ouvert=!!passe({l:0},0);o.sous+=tenir(330,1);o.bas=me.g;o.pont1=pont();o.ferme=!passe({l:0},0);o.dedans=!!passe({l:0},1);
  o.sous+=tenir(240,1,1);o.sirene=me.g;o.appel=!!passe({l:0},0);
  // sortir du sas vide : la rampe ramène le kart à hauteur des quais
  tenir(330,1);MK.auto=true;Object.assign(me,{h:Math.atan2(CUX,CUZ),v:30,vx:CUX*30,vz:CUZ*30,surf:0,ga:0});let i=0;for(;i<400&&(me.strip||me.z<cutB.z-16);i++){V(1);muets();MK.tick(.0167,false)}o.sortie=me.g;o.t=i*.0167;return o});
console.log(JSON.stringify(r));
if(r.haut-r.bas<4)ko.push('l’écluse ne descend pas avec le kart');
if(r.pont1-r.pont0<3)ko.push('le pont flottant ne monte pas');
if(r.sous)ko.push('le kart passe sous le tablier');
if(!r.ouvert||!r.ferme||!r.dedans)ko.push('les barrières ne suivent pas l’écluse');
if(r.sirene<r.haut-.5||!r.appel)ko.push('la sirène ne remplit pas l’écluse');
if(r.sortie<8||r.t>6)ko.push(`on reste coincé au fond : ${r.sortie}, ${r.t} s`);
await fermer();bilan('toulouse',[...ko,...erreurs]);
