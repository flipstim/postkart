// Menu en deux écrans : la course, avec sa carte postale, puis le pilote. Utilisable dès l'ouverture, pendant que la 3D se charge.
const ECR=(()=>{const $=i=>document.getElementById(i),ids=Object.keys(CIRCUITS),IMG='assets/',body=document.body,
  lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('mk_'+k))??d}catch(e){return d}},ecrire=(k,v)=>{try{localStorage.setItem('mk_'+k,JSON.stringify(v))}catch(e){}},
  temps=t=>(t/60|0)+':'+(t%60<10?'0':'')+(t%60).toFixed(2).replace('.',','),
  // Sur téléphone la bande défile : la vignette choisie reste au milieu
  centrer=c=>{const b=c.querySelector('[aria-pressed=true]');if(!b||c.scrollWidth<=c.clientWidth)return;const r=b.getBoundingClientRect(),q=c.getBoundingClientRect();c.scrollLeft+=r.left+r.width/2-q.left-q.width/2};
 let id=CIRC,sel=Math.max(0,lire('sel',0))%PILOTS.length||0,ecran='',pret=false;
 // Après un changement de décor, la page revient directement au choix du pilote
 let suite=false;try{suite=sessionStorage.getItem('mk_ecran')==='pilote';sessionStorage.removeItem('mk_ecran')}catch(e){}
 const reprendre=()=>{try{sessionStorage.setItem('mk_ecran','pilote')}catch(e){}};
 $('circ').innerHTML=ids.map(i=>`<button data-i="${i}"><img src="${IMG}mini_${i}.webp" alt="" draggable="false"><span>${CIRCUITS[i].nom}</span></button>`).join('');
 $('tabs').innerHTML=PILOTS.map((p,j)=>`<button data-i="${j}" aria-label="${p.name}"><img src="${IMG}portrait_${p.id}.webp" alt="" draggable="false"><span>${p.name}</span></button>`).join('');
 function course(i,sens=0){id=i;const c=CIRCUITS[i],l=Math.min(2,Math.max(0,lire('lvl',1)|0)),best=lire(cleTour(i,l),null),ph=$('photo');
  if(!ph.src.endsWith('carte_'+i+'.webp')){ph.src=IMG+'carte_'+i+'.webp';ph.alt='Photo du circuit '+c.nom;$('fond').style.backgroundImage=`url(${IMG}mini_${i}.webp)`;if(sens&&ph.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('carte').animate([{transform:`translateX(${sens*46}px) rotate(${sens*1.6}deg)`,opacity:.25},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'})}
  $('cnom').textContent=c.nom;$('cville').textContent=`Course ${c.n} sur ${ids.length}`+(c.ville===c.nom?'':', '+c.ville);$('cmot').textContent=c.sous;$('cast').lastElementChild.textContent=c.astuce+'.';$('cbest').firstElementChild.textContent=`Ton meilleur tour en ${LEVELS[l].n} :`;$('cbest').lastElementChild.textContent=best?temps(best):'pas encore de temps';
  $('tn').textContent='N° '+c.n;$('tv').textContent=c.cachet;document.querySelectorAll('[data-c]').forEach(e=>e.style.display=e.dataset.c===i?'':'none');
  for(const b of $('circ').children)b.setAttribute('aria-pressed',b.dataset.i===i);centrer($('circ'))}
 function fiche(i){sel=i;const d=PILOTS[i];for(const b of $('tabs').children)b.setAttribute('aria-pressed',+b.dataset.i===i);$('who').firstElementChild.textContent=d.full;$('who').lastElementChild.innerHTML=`${d.txt} <b>${d.pow} :</b> ${d.ptxt}`;
  $('stats').innerHTML=[['Vitesse',d.st[0]],['Accélération',d.st[1]],['Freinage',(d.fr-26)*3.5],['Maniabilité',d.st[2]],['Poids',d.st[3]]].map(([n,v])=>`<div class="st"><span>${n}</span><i style="--v:${v}%"></i></div>`).join('')}
 const choix=i=>{if(pret)MK.pick(i);else{ecrire('sel',i);fiche(i)}};
 function aller(e){ecran=e;$('course').hidden=e!=='course';$('menu').hidden=e!=='pilote';if(e==='course')course(id);if(document.activeElement&&document.activeElement!==body)document.activeElement.blur()}
 function continuer(){if(id===CIRC)return aller('pilote');$('go1').disabled=true;$('go1').textContent='En route…';reprendre();ecrire('circ',id);if(lire('circ')===id&&location.hash.length<2)location.reload();else{location.hash=id;location.reload()}}
 const voisin=s=>course(ids[(ids.indexOf(id)+s+ids.length)%ids.length],s);
 $('circ').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.i!==id)course(b.dataset.i,ids.indexOf(b.dataset.i)>ids.indexOf(id)?1:-1)};
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(b)choix(+b.dataset.i)};
 $('bH').onclick=()=>{let i;do i=Math.random()*PILOTS.length|0;while(i===sel);choix(i)};
 $('go1').onclick=continuer;$('retour').onclick=()=>aller('course');
 $('retour').firstElementChild.src=IMG+'mini_'+CIRC+'.webp';$('retour').querySelector('b').textContent=CIR.nom;$('voile').style.backgroundImage=`url(${IMG}carte_${CIRC}.webp)`;
 {let x0=null;const c=$('carte');c.onpointerdown=e=>x0=e.clientX;addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>36)voisin(d<0?1:-1)});addEventListener('pointercancel',()=>x0=null)}
 addEventListener('keydown',e=>{if(!ecran||e.ctrlKey||e.metaKey||e.altKey)return;const s=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,c=ecran==='course';
  if(s){e.preventDefault();c?voisin(s):choix((sel+s+PILOTS.length)%PILOTS.length)}
  else if(e.code==='Enter'&&!e.repeat&&(!e.target.closest('button,a')||e.target.closest('#circ,#tabs'))){e.preventDefault();e.stopImmediatePropagation();c?continuer():pret&&$('start').click()}
  else if(e.code==='Escape'&&!c)aller('course')});
 addEventListener('resize',()=>centrer($('circ')));
 course(CIRC);fiche(sel);aller(suite?'pilote':'course');
 return{aller,fiche,reprendre,get id(){return id},get ecran(){return ecran},get sel(){return sel},
  quitter(){ecran='';$('course').hidden=true},pret(){pret=true;body.classList.add('pret')}}})();
