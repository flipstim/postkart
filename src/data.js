// Réglages du jeu : tout ce qui s'équilibre sans toucher au code.
const LAPS=3, S=1.7, HALF=12.2;
const PILOTS=[
 {id:'maite',name:'Maïté',full:"Maïté l'Échassière",txt:'Bergère landaise perchée sur ses échasses. Vive en virage, facile à bousculer.',
  pow:'Grandes enjambées',ptxt:'passe par-dessus les karts et les obstacles.',max:45,acc:21,turn:1.95,mass:.8,cd:15,col:'#3f8f5b',st:[62,70,95,35]},
 {id:'pack',name:'Gros Pack',full:'Gros Pack',txt:'Pilier de rugby. Lent à lancer, puis rien ne l’arrête.',
  pow:'Charge',ptxt:'fonce et renverse tout ce qu’il touche.',max:47.5,acc:15.5,turn:1.62,mass:1.7,cd:18,col:'#c22f3a',st:[82,42,50,95]},
 {id:'canele',name:'Canelé',full:'Canelé',txt:'Petit gâteau nerveux dans son moule en cuivre. Démarre au quart de tour.',
  pow:'Caramel collant',ptxt:'laisse une flaque qui englue les poursuivants.',max:44.6,acc:26,turn:1.85,mass:.7,cd:12,col:'#c9702e',st:[56,96,84,28]},
 {id:'bixente',name:'Bixente',full:'Bixente',txt:'Champion de pelote, txapela brodée sur la tête. Solide partout, mauvais perdant.',
  pow:'But à la chistera',ptxt:'la pelote ricoche d’un bord à l’autre et touche deux karts.',max:46.6,acc:19,turn:1.78,mass:1.15,cd:15,col:'#1d5a9c',st:[72,62,70,58]},
 {id:'merlot',name:'Merlot',full:'Merlot, maître de chai',txt:'Bourru, moustachu, perché sur son foudre de chêne. Très lourd, redoutable en ligne droite.',
  pow:'Trois barriques',ptxt:'elles roulent derrière lui et renversent les poursuivants.',max:49.2,acc:15.5,turn:1.6,mass:1.9,cd:17,col:'#6d2136',st:[94,34,40,98]},
 {id:'fanfare',name:'Fanfare',full:'Fanfare, soubassophone',txt:'Elle mène la banda des fêtes de Bayonne. Équilibrée, impossible à ignorer.',
  pow:'Coup de cuivre',ptxt:'une note énorme repousse tous les karts autour d’elle.',max:45.9,acc:20,turn:1.84,mass:1,cd:14,col:'#d9a441',st:[67,66,78,48]},
 {id:'festayre',name:'Festayre',full:'Festayre',txt:'Tout en blanc, foulard rouge au cou, enceintes à fond. Vif, jamais fatigué.',
  pow:'Lâcher de vachette',ptxt:'une vache landaise fonce sur la piste et bouscule tout devant lui.',max:45.4,acc:22.5,turn:1.9,mass:.9,cd:18,col:'#e9e2d2',st:[64,80,88,42]}];
const HY={maite:4.75,pack:3.85,canele:3.1,bixente:4.0,merlot:4.1,fanfare:4.15,festayre:3.95},MY={maite:3.1,pack:2.6,canele:2.1,bixente:2.6,merlot:2.6,fanfare:2.9,festayre:2.8};
const LEVELS=[{n:'Balade',k:.89},{n:'Course',k:.965},{n:'Furie',k:1.02}];
const CYCLE=[{id:'m',n:'Miroir',t:22,wet:1,fog:0},{id:'f',n:'Brume',t:9,wet:.8,fog:1},{id:'d',n:'Dalle sèche',t:9,wet:0,fog:0}];
// Tracé (avant échelle) : le long de la Garonne, puis tour de la fontaine sur la place.
const PTS=[[12,56],[42,50],[72,57],[97,45],[96,22],[74,13],[50,14],[36,-4],[34,-28],[38,-56],[30,-88],[0,-103],[-30,-88],[-38,-56],[-34,-28],[-36,-4],[-50,14],[-74,13],[-96,22],[-97,45],[-72,55],[-30,56]];
const CUT=[[36,-58],[-36,-58]];
const BASIN={x:110*S,z0:0,z1:70*S}, TRAMZ=-17*S;
const ICON={
 piment:'<svg viewBox="0 0 34 34"><path d="M22 9c4 7-2 18-16 19 6-4 6-10 9-16 2-4 5-5 7-3z" fill="#e8372c"/><path d="M20 10q1-6 6-6" stroke="#5fae4a" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
 bouchon:'<svg viewBox="0 0 34 34"><path d="M11 16h12l2 13H9z" fill="#d9a566"/><path d="M8 11q9-10 18 0l-3 6H11z" fill="#f0c98d"/></svg>',
 beret:'<svg viewBox="0 0 34 34"><path d="M3 20c0-8 8-11 15-11s13 4 13 9c0 6-28 9-28 2z" fill="#20242f"/><path d="M17 9V5" stroke="#20242f" stroke-width="3" stroke-linecap="round"/><path d="M7 23q10 4 19-1" stroke="#8e1f3c" stroke-width="3" fill="none"/></svg>',
 brebis:'<svg viewBox="0 0 34 34"><path d="M12 24v6M22 24v6" stroke="#2c2622" stroke-width="3"/><circle cx="12" cy="17" r="7" fill="#fff"/><circle cx="20" cy="15" r="8" fill="#fff"/><circle cx="19" cy="20" r="6" fill="#fff"/><ellipse cx="7" cy="15" rx="4" ry="5" fill="#2c2622"/></svg>'};
const ITEMN={piment:'Piment : turbo',bouchon:'Bouchon : projectile',beret:'Béret : aveugle le premier',brebis:'Brebis : bouclier'};
