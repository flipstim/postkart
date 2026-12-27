// Chaque pouvoir se déclenche, vide sa jauge et produit son effet.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir(),ko=[];
const effet={maite:'pwOn',pack:'pwOn',canele:'flaque',bixente:'pel',merlot:'fut',fanfare:'repousse',festayre:'vache'};
for(const[id,att]of Object.entries(effet)){const r=await page.evaluate(id=>{MK.pick(PILOTS.findIndex(p=>p.id===id));MK.start();endIntro();MK.auto=true;for(let i=0;i<300;i++)MK.tick(.033,false);
    const me=MK.me,o=MK.K.find(k=>k!==me);Object.assign(me,{sp:0,stone:0,pw:1,l:0});Object.assign(o,{x:me.x+6,z:me.z,l:0,slow:0,shield:0,fin:0});SHOTS.length=0;GOO.length=0;MK.power(me);
    return{jauge:me.pw,pwOn:me.pwOn>0,flaque:GOO.length===1,repousse:o.slow>0,[SHOTS[0]?.kind]:SHOTS.length}},id);
  if(r.jauge>0)ko.push(`${id} : la jauge n'est pas vidée`);if(!r[att])ko.push(`${id} : effet « ${att} » absent`);if(id==='merlot'&&r.fut!==3)ko.push('merlot : trois barriques attendues')}
await fermer();bilan('pouvoirs',[...ko,...erreurs]);
