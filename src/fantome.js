// Fantôme du contre-la-montre : relève le tour en cours, rejoue le meilleur en kart transparent que rien ne touche, et mesure l'écart au même endroit de la piste.
let FANT=null,FK=null,REL=null,TOURS=[],FANT0=0;
const fantM=new THREE.ShaderMaterial({transparent:true,uniforms:{o:{value:1}},
 vertexShader:`#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vV;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvN=normalize(transformedNormal);vV=-mvPosition.xyz;}`,
 fragmentShader:`uniform float o;varying vec3 vN,vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.5);gl_FragColor=vec4(mix(vec3(.26,.74,.95),vec3(1.5,2.1,2.2),f),(.34+.60*f)*o);}`});
// Un kart de plus, repeint d'une seule matière : le pilote peut être le même que celui du joueur
function kartFantome(id){if(FK&&FK.def.id===id)return;if(FK)scene.remove(FK.m.g);const def=PILOTS.find(p=>p.id===id),m=makeKart(def);m.g.traverse(e=>{if(e.isMesh){e.material=fantM;e.castShadow=e.receiveShadow=false}});m.sh.visible=false;FK={def,i:11,m,x:0,z:0,y:0,g:0,h:0,l:0,v:0,vx:0,vz:0,vy:0,st:0,dr:0,sf:0,sr:0,ft:1,sp:0,bo:0,bl:0,inv:0,stone:0,shield:0,pwOn:0,plan:0,surf:0,slow:0,fin:0,on:false};neuf(FK);m.g.visible=false;scene.add(m.g)}
function chronoDepart(){TOURS=[];REL=null;FANT=CHRONO.actif?CHRONO.lire(CIRC,lvl):null;FANT0=FANT?FANT.t:0;if(FANT)kartFantome(FANT.p);if(FK)FK.on=false}
// --- Relevé : dix points par seconde, ramenés à l'instant exact entre deux pas de calcul
const etatF=k=>[k.x,k.z,k.g+k.y+(k.flo||0),k.h,k.st||0,((k.prog%LEN)+LEN)%LEN,(k.l?1:0)|(k.dr>0?2:k.dr<0?4:0)|(k.plan?8:0)];
const ecritF=s=>REL.d.push(Math.round(s[0]*10),Math.round(s[1]*10),Math.round(s[2]*10),Math.round(s[3]*100),Math.round(s[4]*10),Math.round(s[5]*10),s[6]);
function releve(k){if(k.lap<1||k.fin)return;const s=etatF(k);if(!REL){REL={d:[],n:1,t:k.lapT,s};s[5]=Math.min(s[5],LEN*.1);ecritF(s);return}
 const a=REL.s,t0=REL.t,t1=k.lapT;while(REL.n*.1<=t1&&t1>t0){const u=cl((REL.n*.1-t0)/(t1-t0),0,1);ecritF(s.map((v,i)=>i===6?v:L(a[i],v,u)));REL.n++}REL.s=s;REL.t=t1}
// Fin d'un tour : garde le relevé s'il bat le fantôme, qui est remplacé aussitôt. Rend le texte à afficher
const ecartT=e=>(e<0?'−':'+')+Math.abs(e).toFixed(2).replace('.',',');
function chronoTour(k,t){const e=FANT?t-FANT.t:null,rec=!FANT||t<FANT.t;if(REL){const s=etatF(k);s[5]=LEN;ecritF(s);if(rec){FANT={t:Math.round(t*1000)/1000,p:k.def.id,d:REL.d};CHRONO.garder(CIRC,lvl,FANT);kartFantome(FANT.p)}}REL=null;TOURS.push({t,e,rec});return fmt(t)+(e===null?'':' ('+ecartT(e)+')')}
// --- Lecture
const lisF=(i,j)=>FANT.d[i*NF+j],nbF=()=>FANT.d.length/NF,tpsF=i=>i>=nbF()-1?FANT.t:i*.1;
// Temps du fantôme au même endroit de la piste : l'écart ne dépend pas de la trajectoire
function ecartF(k){if(!FANT||k.lap<1||k.fin)return null;const p=(((k.prog%LEN)+LEN)%LEN)*10;let a=0,b=nbF()-1;while(b-a>1){const m=a+b>>1;lisF(m,5)<=p?a=m:b=m}const u=cl((p-lisF(a,5))/((lisF(b,5)-lisF(a,5))||1),0,1);return k.lapT-L(tpsF(a),tpsF(b),u)}
function chronoPose(dt){if(!FK)return;const t=me.lapT,ok=CHRONO.actif&&FANT&&mode==='race'&&intro<=0&&me.lap>0&&!me.fin&&t<=FANT.t;FK.on=!!ok;if(!ok){FK.m.g.visible=false;return}
 const n=nbF(),i=Math.min(n-2,t/.1|0),j=i+1,T=(tpsF(j)-tpsF(i))||.1,u=cl((t-tpsF(i))/T,0,1),m=(c,k)=>L(lisF(i,c),lisF(j,c),u)/k,dx=(lisF(j,0)-lisF(i,0))/10,dz=(lisF(j,1)-lisF(i,1))/10,dy=(lisF(j,2)-lisF(i,2))/10,d=Math.hypot(dx,dz);
 let dh=(lisF(j,3)-lisF(i,3))/100;dh=Math.atan2(Math.sin(dh),Math.cos(dh));const f=lisF(i,6);
 Object.assign(FK,{x:m(0,10),z:m(1,10),g:m(2,10),y:0,h:lisF(i,3)/100+dh*u,st:m(4,10),l:f&1,dr:f&2?1:f&4?-1:0,plan:f&8?1:0,v:d/T,sf:d>.05?dy/d:0,sr:0});FK.vx=dx/T;FK.vz=dz/T;
 pose(FK,dt);FK.m.sh.visible=false;
 // s'efface quand il roule sur le kart du joueur, pour ne pas le cacher
 fantM.uniforms.o.value=.30+.70*ss0((Math.hypot(FK.x-me.x,FK.z-me.z)-1.5)/6)}
const ss0=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
// --- Arrivée
function chronoFin(){const m=TOURS.reduce((a,o,i)=>o.t<TOURS[a].t?i:a,0),rec=!FANT0||TOURS[m].t<FANT0;$('end').querySelector('h2').textContent=!FANT0?'Premier fantôme !':rec?'Fantôme battu !':'Le fantôme gagne';
 $('end').querySelector('ol').innerHTML=TOURS.map((o,i)=>`<li class="${i===m?'me':''}"><span>${i+1}</span><span>Tour ${i+1}</span><span>${fmt(o.t)}</span><b>${FANT0?ecartT(o.t-FANT0):''}</b></li>`).join('');
 $('end').querySelector('p').textContent=`Fantôme en ${LEVELS[lvl].n} : ${fmt(FANT?FANT.t:TOURS[m].t)}`+(FANT?`, avec ${PILOTS.find(p=>p.id===FANT.p).name}`:'')+(FANT0&&rec?`\nIl valait ${fmt(FANT0)}`:'')}
