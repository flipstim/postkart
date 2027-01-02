// Menu en deux écrans : la course, la coupe ou le contre-la-montre, avec sa carte postale, puis le pilote. Entre les courses d'une coupe, un troisième écran montre le classement. S'ouvre quand la page de chargement a fini.
const ECR=(()=>{const $=i=>document.getElementById(i),ids=Object.keys(CIRCUITS),IMG='assets/',body=document.body,
  lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('mk_'+k))??d}catch(e){return d}},ecrire=(k,v)=>{try{localStorage.setItem('mk_'+k,JSON.stringify(v))}catch(e){}},
  temps=t=>(t/60|0)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',','),
  // Sur téléphone la bande défile : la vignette choisie reste au milieu
  centrer=c=>{const b=c.querySelector('[aria-pressed=true]');if(!b||c.scrollWidth<=c.clientWidth)return;const r=b.getBoundingClientRect(),q=c.getBoundingClientRect();c.scrollLeft+=r.left+r.width/2-q.left-q.width/2};
 const hote=i=>PILOTS.findIndex(p=>p.id===CHEZ[i]);
 let id=CIRC,sel=Math.max(0,COUPE.enCours?PILOTS.findIndex(p=>p.id===COUPE.pilote):lire('sel',0))%PILOTS.length||0,ecran='',genre=COUPE.phase==='pilote'?'coupe':CHRONO.actif?'chrono':'course',cup=COUPE.c;
 // Après un changement de décor, la page revient directement au choix du pilote
 let suite=false;try{const e=sessionStorage.getItem('mk_ecran');suite=e==='pilote'||e==='chrono';sessionStorage.removeItem('mk_ecran')}catch(e){}
 // Le pilote du circuit est proposé une fois par course choisie ; ensuite on garde celui que le joueur a pris
 let propose=suite?CIRC:'';
 const reprendre=()=>{try{sessionStorage.setItem('mk_ecran',genre==='chrono'?'chrono':'pilote')}catch(e){}};
 const place=n=>n===1?'1er':n+'e',quatre=c=>COUPES[c].c.map(i=>`<img src="${IMG}mini_${i}.webp" alt="" draggable="false">`).join('');
 // Une course ou une coupe : même écran, la bande et la carte changent
 function bande(){const g=genre==='coupe';$('circ').classList.toggle('cp',g);$('course').classList.toggle('cp',g);$('circ').setAttribute('aria-label',g?'Coupe':'Course');for(const b of $('genre').children)b.setAttribute('aria-pressed',b.dataset.g===genre);
  $('circ').innerHTML=g?COUPES.map((c,j)=>`<button data-i="${j}"><i>${quatre(j)}</i><span>${c.n}</span></button>`).join(''):ids.map(i=>`<button data-i="${i}"><img src="${IMG}mini_${i}.webp" alt="" draggable="false"><span>${CIRCUITS[i].nom}</span></button>`).join('')}
 const glisse=sens=>{if(sens&&$('photo').animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('carte').animate([{transform:`translateX(${sens*46}px) rotate(${sens*1.6}deg)`,opacity:.25},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'})};
 function coupe(j,sens=0){cup=j;const c=COUPES[j],l=Math.min(2,Math.max(0,lire('lvl',1)|0)),m=COUPE.meilleur(j,l),n=c.c.map(i=>CIRCUITS[i].nom);glisse(sens);$('mos').innerHTML=quatre(j);$('fond').style.backgroundImage=`url(${IMG}mini_${c.c[0]}.webp)`;
  $('cnom').textContent=c.n;$('cville').textContent='Quatre courses d’affilée';$('cmot').textContent=n.slice(0,3).join(', ')+', puis '+n[3]+'.';$('cast').firstElementChild.textContent='Points :';$('cast').lastElementChild.textContent=`${BAREME[0]} pour le premier, ${BAREME[7]} pour le dernier.`;
  $('cbest').firstElementChild.textContent=`Ton meilleur résultat en ${LEVELS[l].n} :`;$('cbest').lastElementChild.textContent=m?`${place(m.place)}, ${m.pts} points`:'pas encore de coupe';for(const b of $('circ').children)b.setAttribute('aria-pressed',+b.dataset.i===j)}
 const montrer=()=>{bande();genre==='coupe'?coupe(cup):course(id)};
 $('tabs').innerHTML=PILOTS.map((p,j)=>`<button data-i="${j}" aria-label="${p.name}"><img src="${IMG}portrait_${p.id}.webp" alt="" draggable="false"><span>${p.name}</span></button>`).join('');
 function course(i,sens=0){id=i;const c=CIRCUITS[i],l=Math.min(2,Math.max(0,lire('lvl',1)|0)),best=lire(cleTour(i,l),null),ph=$('photo');
  if(!ph.src.endsWith('carte_'+i+'.webp')){ph.src=IMG+'carte_'+i+'.webp';ph.alt='Photo du circuit '+c.nom;$('fond').style.backgroundImage=`url(${IMG}mini_${i}.webp)`;glisse(sens)}
  $('cnom').textContent=c.nom;$('cville').textContent=`Course ${c.n} sur ${ids.length}`+(c.ville===c.nom?'':', '+c.ville);$('cmot').textContent=c.sous;if(genre==='chrono'){const f=CHRONO.lire(i,l);$('cast').firstElementChild.textContent='Chrono :';$('cast').lastElementChild.textContent='seul en piste, contre le fantôme de ton meilleur tour.';$('cbest').firstElementChild.textContent=`Ton fantôme en ${LEVELS[l].n} :`;$('cbest').lastElementChild.textContent=f?`${temps(f.t)}, avec ${PILOTS.find(p=>p.id===f.p).name}`:'pas encore de tour'}else{$('cast').firstElementChild.textContent='Raccourci :';$('cast').lastElementChild.textContent=c.astuce+'.';$('cbest').firstElementChild.textContent=`Ton meilleur tour en ${LEVELS[l].n} :`;$('cbest').lastElementChild.textContent=best?temps(best):'pas encore de temps'}
  {const h=PILOTS[hote(i)];$('chez').firstElementChild.src=IMG+'portrait_'+h.id+'.webp';$('chez').lastElementChild.textContent='Chez '+h.name}$('tn').textContent='N° '+c.n;$('tv').textContent=c.cachet;document.querySelectorAll('[data-c]').forEach(e=>e.style.display=e.dataset.c===i?'':'none');
  for(const b of $('circ').children)b.setAttribute('aria-pressed',b.dataset.i===i);centrer($('circ'))}
 function fiche(i){sel=i;const d=PILOTS[i];for(const b of $('tabs').children)b.setAttribute('aria-pressed',+b.dataset.i===i);$('who').firstElementChild.textContent=d.full;$('who').firstElementChild.classList.toggle('ici',d.id===CHEZ[CIRC]);$('who').lastElementChild.innerHTML=`${d.txt} <b>${d.pow} :</b> ${d.ptxt}`;
  $('stats').innerHTML=[['Vitesse',d.st[0]],['Accélération',d.st[1]],['Freinage',(d.fr-26)*3.5],['Maniabilité',d.st[2]],['Poids',d.st[3]]].map(([n,v])=>`<div class="st"><span>${n}</span><i style="--v:${v}%"></i></div>`).join('')}
 const choix=i=>MK.pick(i);
 // Écran de coupe : étapes, classement général, course à venir ; à la fin, le résultat
 function tableau(){const c=COUPE.def,fin=COUPE.phase==='fini',t=COUPE.classement(),r=COUPE.res,pl=COUPE.place;
  $('cptitre').textContent=fin?(pl===1?'Coupe gagnée !':`${place(pl)} de la ${c.n}`):c.n;$('cpsous').textContent=fin?`${pl===1?c.n+' en ':'En '}${LEVELS[COUPE.vitesse].n}, ${t[pl-1].pts} points${COUPE.record?' : ton meilleur résultat':''}`:`Course ${COUPE.num+1} sur 4 : ${CIRCUITS[c.c[COUPE.num]].nom}`;
  $('cpet').innerHTML=c.c.map((i,j)=>`<li class="${!fin&&j===COUPE.num?'ici':j<r.length?'':'plus'}"><img src="${IMG}mini_${i}.webp" alt="${CIRCUITS[i].nom}"><b>${j<r.length?place(r[j].indexOf(COUPE.pilote)+1):j+1}</b></li>`).join('');
  $('cpcl').innerHTML=t.map((o,j)=>{const p=PILOTS.find(p=>p.id===o.id);return`<li class="${o.id===COUPE.pilote?'me':''}"><span>${j+1}</span><img src="${IMG}portrait_${o.id}.webp" alt=""><span>${p.name}</span><i>${r.length?'+'+o.plus:''}</i><b>${o.pts}</b></li>`}).join('');
  $('cpgo').textContent=fin?'Rejouer la coupe':'Courir';$('cpgo').disabled=false;$('cpfin').textContent=fin?'Choisir une autre course':'Arrêter la coupe';sur=0}
 let sur=0;
 function aller(e){if(ecran==='pilote'&&e==='course'&&COUPE.phase==='pilote')COUPE.arreter();ecran=e;$('course').hidden=e!=='course';$('menu').hidden=e!=='pilote';$('coupe').hidden=e!=='coupe';if(e==='course')montrer();if(e==='coupe')tableau();if(e==='pilote'){const g=COUPE.phase==='pilote';$('retour').querySelector('b').textContent=g?COUPE.def.n:CIR.nom;$('menu').querySelector('h2').textContent=CHRONO.actif?'Chrono : ton pilote':'Choisis ton pilote'}if(document.activeElement&&document.activeElement!==body)document.activeElement.blur()}
 const partir=()=>{$('go1').disabled=true;$('go1').textContent='En route…';location.reload()};
 function continuer(){CHRONO.actif=genre==='chrono';if(genre==='coupe'){if(!COUPE.preparer(cup))return;return COUPES[cup].c[0]===CIRC?aller('pilote'):partir()}if(id===CIRC){if(propose!==id){propose=id;choix(hote(id))}return aller('pilote')}$('go1').disabled=true;$('go1').textContent='En route…';reprendre();ecrire('sel',hote(id));ecrire('circ',id);if(lire('circ')===id&&location.hash.length<2)location.reload();else{location.hash=id;location.reload()}}
 const voisin=s=>genre==='coupe'?coupe((cup+s+COUPES.length)%COUPES.length,s):course(ids[(ids.indexOf(id)+s+ids.length)%ids.length],s);
 $('genre').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.g!==genre){genre=b.dataset.g;montrer()}};$('genre').hidden=!COUPE.possible;
 $('circ').onclick=e=>{const b=e.target.closest('button');if(b&&genre==='coupe'){if(+b.dataset.i!==cup)coupe(+b.dataset.i,+b.dataset.i>cup?1:-1)}else if(b&&b.dataset.i!==id)course(b.dataset.i,ids.indexOf(b.dataset.i)>ids.indexOf(id)?1:-1)};
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(b)choix(+b.dataset.i)};
 $('bH').onclick=()=>{let i;do i=Math.random()*PILOTS.length|0;while(i===sel);choix(i)};
 $('go1').onclick=continuer;$('retour').onclick=()=>aller('course');
 $('cpgo').onclick=()=>{if(COUPE.phase!=='fini')return MK.start();COUPE.rejouer();$('cpgo').disabled=true;$('cpgo').textContent='En route…';location.reload()};
 // Arrêter en pleine coupe demande un second appui
 $('cpfin').onclick=()=>{if(COUPE.phase!=='fini'&&!sur){sur=1;$('cpfin').textContent='Appuie encore pour tout arrêter';return}const p=PILOTS.findIndex(p=>p.id===COUPE.pilote);genre='coupe';cup=COUPE.c;COUPE.arreter();MK.pick(p);aller('course')};
 $('retour').firstElementChild.src=IMG+'mini_'+CIRC+'.webp';$('retour').querySelector('b').textContent=CIR.nom;
 {let x0=null;const c=$('carte');c.onpointerdown=e=>x0=e.clientX;addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>36)voisin(d<0?1:-1)});addEventListener('pointercancel',()=>x0=null)}
 addEventListener('keydown',e=>{if(!ecran||e.ctrlKey||e.metaKey||e.altKey)return;const s=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,c=ecran==='course';
  if(s&&ecran!=='coupe'){e.preventDefault();c?voisin(s):choix((sel+s+PILOTS.length)%PILOTS.length)}
  else if(ecran==='coupe'){if(e.code==='Enter'&&!e.repeat&&!e.target.closest('button,a')){e.preventDefault();e.stopImmediatePropagation();$('cpgo').click()}}
  else if(e.code==='Enter'&&!e.repeat&&(!e.target.closest('button,a')||e.target.closest('#circ,#tabs'))){e.preventDefault();e.stopImmediatePropagation();c?continuer():$('start').click()}
  else if(e.code==='Escape'&&ecran==='pilote')aller('course')});
 addEventListener('resize',()=>centrer($('circ')));
 montrer();fiche(sel);if(COUPE.phase==='grille')CHARGE.vers(CIRC,`Course ${COUPE.num+1} sur 4`);else if(suite||COUPE.phase==='pilote')CHARGE.vers(CIRC);
 return{aller,fiche,reprendre,get id(){return id},get ecran(){return ecran},get sel(){return sel},
  quitter(){ecran='';$('course').hidden=$('coupe').hidden=true},ouvrir(){aller(COUPE.enCours?'coupe':suite||COUPE.phase==='pilote'?'pilote':'course')}}})();
