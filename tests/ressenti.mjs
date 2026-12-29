// Ressenti : chaque effet suit la force du choc, les pilotes éjectés reviennent à leur place, les combos se gagnent et se perdent.
import {ouvrir,bilan} from './page.mjs';
const{page,erreurs,fermer}=await ouvrir(),ko=[],ok=(c,m)=>{if(!c)ko.push(m)};
const r=await page.evaluate(()=>{const o={},depart=(n=1)=>{MK.pick(n);MK.start();endIntro();MK.auto=true;for(let i=0;i<150;i++)MK.tick(.033,false);const k=MK.me;Object.assign(k,{sp:0,stone:0,inv:0,shield:0,y:0,vy:0,l:0});return k};
  // proportionnalité
  o.chocs=[8,18,38].map(dv=>{const k=depart();k.S.fill(0);CAM.tr=0;TPS.cd=TPS.stop=0;choc(k,1,0,dv);return{buste:Math.hypot(k.S[1],k.S[5]),camera:CAM.tr,arret:Math.max(0,TPS.stop)}});
  // éjection et retour, durée du tête-à-queue inchangée
  o.chutes=PILOTS.map((p,n)=>{const k=depart(n);hit(k,null,1);const rd=k.m.os.rd,on=rd.on;let t=0,far=0,bad=0;while(rd.on&&t<4){MK.tick(.0167,false);t+=.0167;far=Math.max(far,Math.hypot(rd.p[0]-k.x,rd.p[2]-k.z));for(const v of rd.p)if(!isFinite(v)||Math.abs(v)>1e4)bad++}const q=k.m.os.b[0].position;return{id:p.id,on,t,far,bad,siege:q.distanceTo(k.m.os.V[0])}});
  // combo : multiplicateur, encaissement, perte
  {const k=depart();CB.pts=CB.mul=0;figure('a','A',100);figure('b','B',100);figure('c','C',100);o.mul=CB.mul;const t0=CB.tot,p=CB.pts;k.ga=.2;encaisse();o.gain=CB.tot-t0;o.attendu=p*3;o.ga=k.ga;figure('a','A',100);figure('b','B',100);const t1=CB.tot;choc(k,1,0,40);o.perdu=CB.pts===0&&CB.tot===t1}
  // répéter la même figure rapporte de moins en moins
  {depart();CB.pts=CB.mul=0;CB.ser={};const g=[];for(let i=0;i<4;i++){const a=CB.pts;figure('a','A',100);g.push(CB.pts-a)}o.repet=g}
  // figure en l'air réussie, puis ratée
  o.air=[[.8,1],[.2,0]].map(([t,bon])=>{const k=depart();k.saut=1;k.trk=.52;k.trT=t;k.trY='Vrille';k.bo=0;const v=Math.hypot(k.vx,k.vz);atterrit(k,11,1);return bon?k.bo>=.9:Math.hypot(k.vx,k.vz)<v*.8});
  // départ canon
  {MK.pick(1);MK.start();endIntro();MK.auto=true;while(cdn>.2)MK.tick(.0167,false);depart0();while(cdn>0)MK.tick(.0167,false);o.canon=MK.me.bo}
  // nombre de particules borné, aucune valeur invalide
  o.parts=PN;o.sain=[...pp].every(isFinite);return o;function depart0(){window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp'}))}});
for(const c of['buste','camera'])ok(r.chocs[0][c]<r.chocs[1][c]&&r.chocs[1][c]<r.chocs[2][c],`${c} : l'effet ne suit pas la force du choc`);
ok(r.chocs[0].arret===0&&r.chocs[2].arret>.04&&r.chocs[2].arret<.13,'arrêt à l’impact hors limites');
for(const c of r.chutes){ok(c.on===1,`${c.id} : pas de chute`);ok(c.t<1.8,`${c.id} : ${c.t.toFixed(1)} s avant de remonter`);ok(c.far<6,`${c.id} : tombe trop loin (${c.far.toFixed(1)} m)`);ok(!c.bad,`${c.id} : chute instable`);ok(c.siege<.25,`${c.id} : ne revient pas sur son siège`)}
ok(r.mul===3,'multiplicateur attendu : 3');ok(r.gain===r.attendu,'gain du combo');ok(r.ga>.2,'le combo ne recharge pas le reflet');ok(r.perdu,'un choc doit faire perdre le combo');
ok(r.repet[3]<r.repet[1]&&r.repet[1]<r.repet[0],'la répétition doit rapporter moins');ok(r.air[0],'figure réussie sans turbo');ok(r.air[1],'figure ratée sans pénalité');ok(r.canon>.8,'départ canon sans effet');ok(r.sain,'particules invalides');
await fermer();bilan('ressenti',[...ko,...erreurs]);
