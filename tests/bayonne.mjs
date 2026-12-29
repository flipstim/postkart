// Bayonne : la ruelle suit le lâcher de vaches, une vache renverse un kart, la banda ouvre les portes et écarte les bêtes.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir({circuit:'bayonne'}),ko=[];
const r=await page.evaluate(()=>{const o={},V=v=>{env.vent=v;cycI=v;cycT=1},pas=(n,v)=>{for(let i=0;i<n;i++){V(v);MK.tick(.0167,false)}},
  pret=()=>{MK.pick(6);MK.start();endIntro();MK.auto=true;while(cdn>0)MK.tick(.033,false)};
  pret();pas(120,0);o.ferme=!passe({l:0},0);o.vaches0=VA.filter(c=>c.on).length;pas(120,1);o.ouvert=!!passe({l:0},0);o.vaches=VA.filter(c=>c.on).length;o.portes=portes.every(e=>e.userData.a>.8);
  // un kart arrêté juste devant une vache de la ruelle
  const face=surf=>{pret();pas(200,1);const c=VA.find(c=>c.r&&c.on&&c.t>0&&c.u>70),u=c.u-16,k=me;k.def.id;let touche=0;
    for(let i=0;i<150&&!touche;i++){V(1);for(const q of VA)if(q!==c)q.on=0;Object.assign(k,{x:cutA.x+CUX*u-CUZ*c.d*(i?0:1)+(i?k.x-cutA.x-CUX*u:0),v:0,vx:0,vz:0,y:0,vy:0,inv:0,strip:1,shield:0,pwOn:0,plan:0,surf,ga:1});if(!i){k.x=cutA.x+CUX*u-CUZ*c.d;k.z=cutA.z+CUZ*u+CUX*c.d;k.g=sol(k.x,k.z)}MK.auto=false;souffle(.0167);if(k.sp>0)touche=1}return touche};
  o.choc=face(0);o.banda=face(1);
  // la foule reste hors de la piste
  let m=1e9;scene.traverse(e=>{if(e.isInstancedMesh&&e.material.customProgramCacheKey&&e.material.customProgramCacheKey()==='foule'){const a=e.instanceMatrix.array;for(let i=0;i<e.count;i++){const q=TRACK.near(a[i*16+12],a[i*16+14]);m=Math.min(m,Math.abs(q.d)-LIM)}}});o.foule=m;return o});
console.log(JSON.stringify(r));
if(!r.ferme||r.vaches0)ko.push('la ruelle devrait être fermée et sans vaches au départ');
if(!r.ouvert||r.vaches!==8||!r.portes)ko.push('le lâcher n’ouvre pas la ruelle');
if(!r.choc)ko.push('une vache traverse un kart sans effet');
if(r.banda)ko.push('la banda n’écarte pas les vaches');
if(!(r.foule>.9))ko.push(`un spectateur est à ${r.foule} m de la piste`);
await fermer();bilan('bayonne',[...ko,...erreurs]);
