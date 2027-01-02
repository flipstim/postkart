// Réglages du jeu : tout ce qui s'équilibre sans toucher au code.
const LAPS=3, HALF=12.2;
// max : vitesse de pointe, acc : accélération, turn : maniabilité, fr : freinage, mass : poids (élan, montée en régime), cd : recharge du pouvoir
const PILOTS=[
 {id:'maite',name:'Maïté',full:"Maïté l'Échassière",txt:'Bergère landaise perchée sur ses échasses. Vive en virage, facile à bousculer.',
  pow:'Grandes enjambées',ptxt:'passe par-dessus les karts et les obstacles.',max:45,acc:21,turn:1.95,fr:52,mass:.8,cd:15,col:'#3f8f5b',st:[62,70,95,35]},
 {id:'pack',name:'Gros Pack',full:'Gros Pack',txt:'Pilier de rugby. Lent à lancer, puis rien ne l’arrête.',
  pow:'Charge',ptxt:'fonce et renverse tout ce qu’il touche.',max:47.5,acc:15.5,turn:1.62,fr:35,mass:1.7,cd:18,col:'#c22f3a',st:[82,42,50,95]},
 {id:'bixente',name:'Bixente',full:'Bixente',txt:'Champion de pelote, txapela brodée sur la tête. Solide partout, mauvais perdant.',
  pow:'But à la chistera',ptxt:'la pelote ricoche d’un bord à l’autre et touche deux karts.',max:46.6,acc:19,turn:1.78,fr:46,mass:1.15,cd:15,col:'#1d5a9c',st:[72,62,70,58]},
 {id:'merlot',name:'Merlot',full:'Merlot, maître de chai',txt:'Bourru, moustachu, perché sur son foudre de chêne. Très lourd, redoutable en ligne droite.',
  pow:'Trois barriques',ptxt:'elles roulent derrière lui et renversent les poursuivants.',max:49.2,acc:15.5,turn:1.6,fr:31,mass:1.9,cd:17,col:'#6d2136',st:[94,34,40,98]},
 {id:'festayre',name:'Festayre',full:'Festayre',txt:'Tout en blanc, foulard rouge au cou, enceintes à fond. Vif, jamais fatigué.',
  pow:'Lâcher de vachette',ptxt:'une vache landaise fonce sur la piste et bouscule tout devant lui.',max:45.4,acc:22.5,turn:1.9,fr:48,mass:.9,cd:18,col:'#e9e2d2',st:[64,80,88,42]},
 {id:'oihana',name:'Oihana',full:'Oihana, surfeuse',txt:'Elle surfe la Gravière été comme hiver, cheveux salés et pieds nus. Glisse mieux que les autres, manque de poids.',
  pow:'La série',ptxt:'une vague la porte et rejette sur les côtés les karts devant elle.',max:45.7,acc:21.5,turn:1.93,fr:41,mass:.85,cd:16,col:'#1f8a93',st:[65,74,92,38]},
 {id:'maylis',name:'Maylis',full:'Maylis, parapentiste',txt:'Elle saute de la dune du Pilat comme d’autres prennent le bus. Vive et très légère : un choc l’envoie loin.',
  pow:'Thermique',ptxt:'elle plane au-dessus des karts et des obstacles, puis se pose avec un turbo.',max:45.2,acc:22.8,turn:1.97,fr:54,mass:.72,cd:17,col:'#e8682c',st:[60,84,97,28]},
 {id:'stella',name:'Stella',full:'Stella, astronome',txt:'Elle veille à l’observatoire du Pic du Midi, bonnet sur les oreilles et thermos à portée de main. Précise et régulière, jamais pressée au départ.',
  pow:'Pluie d’étoiles',ptxt:'une étoile filante tombe sur chacun des trois karts devant elle.',max:46.9,acc:18.6,turn:1.84,fr:47,mass:1.05,cd:18,col:'#e0b040',st:[76,58,78,52]}];
const HY={maite:4.75,pack:3.85,bixente:4.0,merlot:4.1,festayre:3.95,oihana:4.0,maylis:4.0,stella:4.0},MY={maite:3.1,pack:2.6,bixente:2.6,merlot:2.6,festayre:2.8,oihana:2.8,maylis:2.8,stella:2.8};
// Trois vitesses : v s'applique à tous les karts, k à l'allure des adversaires. Prioritaire est la vitesse de référence, celle pour laquelle les circuits sont dessinés.
const LEVELS=[{n:'Éco',v:.82,k:.92},{n:'Prioritaire',v:1,k:.965},{n:'Express',v:1.2,k:.985}];
// Un meilleur tour par circuit et par vitesse ; les noms sans suffixe, plus anciens, valent pour Prioritaire
const cleTour=(c,l)=>(c==='bordeaux'?'best':'best_'+c)+['_eco','','_express'][l];
// --- Circuits. pts : [x, z, hauteur, dévers], avant échelle s ; cut : entrée et sortie du raccourci ; lim : largeur roulable au-delà de la piste
const CIRCUITS={
 bordeaux:{n:1,nom:'Miroir d’eau',ville:'Bordeaux',script:'bordeaux',s:1.7,lim:0,eau:1,
  cachet:'BORDEAUX',sous:'Au lever du jour, devant la place de la Bourse. Quand le miroir est plein, on bascule dans le reflet de la ville.',film:'Bordeaux, place de la Bourse, au lever du soleil',astuce:'Dans le reflet, un raccourci passe devant la fontaine',jauge:['Reflet','Surface'],
  aide:'F : reflet.',
  // Tracé : le long de la Garonne, puis tour de la fontaine sur la place
  pts:[[12,56],[42,50],[72,57],[97,45],[96,22],[74,13],[50,14],[36,-4],[34,-28],[38,-56],[30,-88],[0,-103],[-30,-88],[-38,-56],[-34,-28],[-36,-4],[-50,14],[-74,13],[-96,22],[-97,45],[-72,55],[-30,56]],cut:[[36,-58],[-36,-58]],
  cycle:[{id:'m',n:'Miroir',t:22,wet:1,fog:0,vent:0,d:'Le miroir est plein : le reflet est ouvert'},{id:'f',n:'Brume',t:9,wet:.8,fog:1,vent:0,d:'La brume monte'},{id:'d',n:'Dalle sèche',t:9,wet:0,fog:0,vent:0,d:'Dalle sèche : ça accroche'}],
  sun:[.60,.47,.65],ombre:{r:[275,215],c:[0,0,-40]},
  pal:[{fog:[.62,.70,.80],mist:[.93,.90,.86],dir:[1,.80,.55],di:4.6,env:.62,night:0,gnd:[.36,.31,.24],k:.55149,su:.59519,st:1.55,sk:1.0,warm:[1.35,.66,.24],exp:1.12,riv:[.20,.145,.08]},
   {fog:[.34,.33,.46],mist:[.40,.42,.55],dir:[1,.42,.22],di:.75,env:.40,night:1,gnd:[.10,.09,.12],k:1.48814,su:.64045,st:1,sk:.42,warm:[1.0,.38,.12],exp:1.18,riv:[.10,.08,.07]}]},
 pilat:{n:2,nom:'Dune du Pilat',ville:'La Teste-de-Buch',script:'dune',s:.82,lim:6,eau:0,
  cachet:'LA DUNE',sous:'Du sable, des pentes et un vent qui déplace les bosses, entre l’océan et la forêt.',film:'Entre l’océan et la forêt des Landes, un jour de grand vent',astuce:'Surfe sur le sable pour couper tout droit vers la crête',jauge:['Surf','Surf'],
  aide:'F : surf de sable, pour couper hors piste sans ralentir.',
  // Plage, montée en lacets, crête, plongeon dans la forêt, remontée, grande descente vers l'océan
  pts:[[-40,-205,1.3,.055],[60,-207,1.25,.055],[150,-205,1.4,.05],[225,-190,2.7,.02],[268,-145,7],[262,-92,13],[215,-62,19],[150,-72,25],[92,-82,31],[48,-58,36],[42,-12,42],[80,22,48],[130,42,53],[172,72,50],[196,112,33],[186,152,19],[140,176,15],[80,166,14],[25,180,14.5],[-35,172,14],[-92,184,16],[-150,168,22],[-190,124,33],[-205,76,45],[-196,30,53],[-205,-20,46],[-228,-75,30],[-246,-130,13],[-228,-182,3.6,.02],[-170,-203,1.6,.045],[-105,-205,1.3,.055]],cut:[[158,-70],[116,38]],
  cycle:[{id:'d',n:'Calme',t:15,wet:0,fog:0,vent:0,d:'Le vent tombe'},{id:'f',n:'Vent de sable',t:11,wet:0,fog:.20,vent:1,d:'Le vent se lève : il te pousse et déplace les bosses'}],
  sun:[-.52,.56,.60],ombre:{r:[300,250],c:[10,20,-25]},
  pal:[{fog:[.56,.68,.82],mist:[.86,.74,.56],dir:[1,.90,.74],di:4.4,env:.74,night:0,gnd:[.44,.47,.50],k:.55149,su:.59519,st:1.35,sk:1.05,warm:[.55,.42,.26],exp:1.10,fd:.00062,bleu:1}]},
 hossegor:{n:3,nom:'Hossegor',ville:'Hossegor',script:'hossegor',s:1,lim:1.5,dur:1,entree:48,eau:0,dip:3.6,mer:-104,lagune:1,lac:[106,4,84,31],eaux:[[-178,-110,-152,120]],rac:'Par la plage',
  cachet:'HOSSEGOR',sous:'Le front de mer, la longue estacade de bois au-dessus des vagues, puis les villas et les pins autour du lac.',film:'Hossegor, un soir de grande marée',astuce:'À marée basse, coupe par la plage, devant le Sporting-Casino',jauge:['Surf','Surf'],
  aide:'F : surf, pour traverser la plage quand la mer est haute.',
  // Front de mer, place des Landais, estacade de Capbreton et son feu, pont du canal, pins, rive du lac, dune
  pts:[[104,-82,5.7],[76,-80,5.6],[40,-78,5.6],[10,-66,6],[-2,-34,6.6],[-22,-6,7],[-56,2,7.2],[-88,-12,7],[-102,-44,6.8],[-116,-80,7],[-150,-108,7.4],[-190,-128,7.5],[-224,-162,7.5],[-246,-204,7.5],[-264,-252,7.8],[-276,-292,8],[-306,-308,8],[-337,-293,8],[-345,-258,8],[-330,-210,7.6],[-306,-158,7.5],[-284,-112,7.4],[-262,-66,7.4],[-236,-18,8.4],[-190,26,9.2],[-126,50,10],[-60,64,13.5],[14,66,10],[84,70,13],[150,64,10.5],[202,44,14],[232,12,18],[240,-24,15],[222,-58,9.4],[188,-76,6.4],[146,-83,5.8]],cut:[[54,-79],[-119,-84]],
  ponts:[[-130,-93,-287,-118],[-187,28,-143,44]],
  cycle:[{id:'b',n:'Marée basse',t:17,wet:0,fog:0,vent:0,d:'La mer se retire : la plage est ouverte'},{id:'h',n:'Marée haute',t:15,wet:0,fog:0,vent:1,d:'La mer monte : il faut surfer pour traverser la plage'}],
  sun:[-.62,.50,-.60],ombre:{r:[355,245],c:[-45,15,-95]},
  pal:[{fog:[.70,.72,.76],mist:[.86,.80,.74],dir:[1,.78,.50],di:4.9,env:.70,night:0,gnd:[.40,.42,.44],k:.55149,su:.59519,st:1.35,sk:1.05,warm:[1.05,.60,.28],exp:1.08,fd:.00058,bleu:1}]}};
Object.assign(CIRCUITS,{bayonne:{n:4,nom:'Bayonne',ville:'Bayonne',script:'bayonne',s:1.25,lim:-1.7,eau:0,dip:.2,dur:1,nuit:1,entree:48,mer:-190,riv:27,rac:'Par la ruelle',
  cachet:'BAYONNE',sous:'En pleine nuit de fête, entre les maisons à colombages. Attention, les vaches sont lâchées.',film:'Les Fêtes, à la tombée de la nuit',astuce:'Quand on lâche les vaches, la ruelle s’ouvre : attention, elles arrivent en face',jauge:['Banda','Banda'],
  aide:'F : la banda, qui ouvre les portes de la ruelle et écarte les vaches.',vide:'Dérape pour rameuter la banda',fin:'La banda reprend son souffle',
  // Place de la Liberté, pont Mayou, Petit Bayonne, pont Pannecau, tour de la cathédrale, remparts
  pts:[[-100,-118,5.2],[-60,-118,5.3],[-24,-116,7.4],[18,-113,7.6],[60,-109,5.6],[108,-107,5.2],[152,-98,5.4],[186,-70,6],[197,-26,6.8],[184,16,7],[148,34,6.4],[106,38,6],[64,46,6.2],[24,48,8],[-20,50,8.2],[-56,47,7],[-92,61,10],[-130,73,14],[-168,62,17],[-188,28,18],[-184,-14,17.4],[-202,-54,14],[-196,-94,8.6],[-162,-116,5.8],[-132,-119,5.2]],cut:[[114,-106],[111,37.5]],
  ponts:[[-35,-145,33,-141.5],[34,60,-34,62]],
  cycle:[{id:'d',n:'La fête',t:16,wet:0,fog:0,vent:0,d:'Les portes de la ruelle se ferment'},{id:'h',n:'Vaches lâchées',t:16,wet:0,fog:0,vent:1,d:'Les vaches sont lâchées ! La ruelle est ouverte'}],
  sun:[.26,.93,-.24],ombre:{r:[300,215],c:[-5,8,-40]},
  pal:[{ciel:1,fog:[.105,.115,.20],mist:[.30,.26,.30],dir:[1,.66,.38],di:1.35,env:.62,night:1,gnd:[.05,.045,.06],k:1.48814,su:.64045,st:1,sk:.21,warm:[.30,.11,.06],exp:1.24,fd:.00135}]}});
Object.assign(CIRCUITS,{landes:{n:5,nom:'Landes',ville:'Forêt des Landes',script:'landes',s:1.25,lim:2.6,eau:0,dip:0,entree:44,mer:-1e4,lac:[6,-78,104,33],rac:'Par la voie ferrée',echasses:1,
  cachet:'LES LANDES',sous:'Les pins au petit matin, dans la brume. Gare au petit train, qui coupe la piste.',film:'La forêt au lever du jour, entre pins et bruyère',astuce:'La voie ferrée coupe tout droit : écoute la cloche avant de t’y engager',jauge:['Échasses','Échasses'],
  aide:'F : échasses, pour enjamber les fougères et les obstacles.',vide:'Dérape pour recharger les échasses',fin:'Tu redescends des échasses',
  // Bord de l'étang, dune boisée, passage à niveau, tour de l'airial, second passage, pare-feu
  pts:[[88,-126,6],[50,-125,6.2],[12,-131,7],[-26,-141,8.4],[-68,-139,11],[-108,-122,16],[-150,-111,19],[-188,-90,15],[-200,-58,10],[-176,-34,7],[-142,-17,6],[-110,0,6],[-82,22,6.4],[-68,54,7],[-62,88,8],[-34,110,9.4],[2,108,10],[28,84,8.4],[54,58,7],[82,26,6.2],[112,-1,6],[146,-24,6.6],[184,-38,9],[206,-68,11],[194,-102,9],[160,-121,7],[126,-126,6]],cut:[[-110,0],[112,-1]],
  cycle:[{id:'d',n:'Voie libre',t:15,wet:0,fog:0,vent:0,d:'Le train est passé : la voie est libre'},{id:'h',n:'Train',t:13,wet:0,fog:0,vent:1,d:'La cloche sonne : le train arrive !'},{id:'f',n:'Brume',t:11,wet:0,fog:.24,vent:0,d:'La brume se lève, la voie est libre'}],
  sun:[.62,.44,-.42],ombre:{r:[295,215],c:[0,8,-20]},
  pal:[{fog:[.80,.76,.66],mist:[.92,.86,.74],dir:[1,.76,.46],di:5.4,env:.60,night:0,gnd:[.42,.40,.34],k:.55149,su:.59519,st:1.35,sk:1.0,warm:[1.15,.72,.34],exp:1.06,fd:.0036,bleu:1}]}});
Object.assign(CIRCUITS,{toulouse:{n:6,nom:'Toulouse',ville:'Toulouse',script:'toulouse',s:1.25,lim:-.4,eau:0,dip:.01,dur:1,entree:15,mer:-1e4,canal:1,son:'brass',eaux:[[-340,-400,-198,400],[138,-400,162,400],[4,85,31,400]],rac:'Par l’écluse',
  cachet:'TOULOUSE',sous:'La ville rose, du Capitole au canal. L’écluse monte et descend avec les karts dedans.',film:'La ville rose, en fin d’après-midi',astuce:'Écluse pleine : traverse tout droit. Écluse vide : les barrières se ferment',jauge:['Sirène','Sirène'],
  aide:'F : la sirène, qui fait remplir l’écluse et lever les barrières.',vide:'Dérape pour recharger la sirène',fin:'La sirène se tait',
  // Capitole, pont du canal, tour du stade, second pont, pont flottant, quais de la Garonne
  pts:[[-40,-110,10],[0,-110,10],[36,-107,10],[66,-92,9.6],[92,-76,9.2],[120,-70,9],[162,-67,9],[196,-46,9],[211,-6,9.2],[200,32,9.2],[168,60,9],[120,70,9],[82,82,9],[44,92,9],[14,94,9],[-18,92,9],[-54,84,8.6],[-92,66,7.4],[-122,38,5.8],[-136,0,5.4],[-136,-44,5.6],[-120,-82,7.4],[-82,-105,9.6]],cut:[[120,-70],[120,70]],
  ponts:[[132,-87.5,169,-86],[170,83,131,88],[36,116,-2,116.5]],
  cycle:[{id:'d',n:'Écluse pleine',t:16,wet:0,fog:0,vent:0,d:'L’écluse est pleine : la voie est ouverte'},{id:'h',n:'Écluse vide',t:13,wet:0,fog:0,vent:1,d:'L’écluse se vide : les barrières se ferment'}],
  sun:[-.66,.46,.42],ombre:{r:[325,225],c:[20,8,-10]},
  pal:[{fog:[.80,.72,.68],mist:[.92,.82,.74],dir:[1,.74,.47],di:5.0,env:.70,night:0,gnd:[.46,.38,.33],k:.55149,su:.59519,st:1.35,sk:1.02,warm:[1.15,.62,.32],exp:1.08,fd:.0014,bleu:1}]}});
Object.assign(CIRCUITS,{pic:{n:7,nom:'Pic du Midi',ville:'Pic du Midi',script:'pic',s:1,lim:-1,eau:0,dip:-7,dur:1,entree:15,mer:-1e4,canal:1,vol:1,rac:'En deltaplane',
  cachet:'PIC DU MIDI',sous:'Des lacets jusqu’à l’observatoire, puis la descente en deltaplane, au-dessus des nuages.',film:'Le Pic du Midi, un matin d’été',astuce:'Au sommet, quand le vent porte, saute : l’aile se déplie toute seule',jauge:['Aile','Aile'],
  aide:'F : l’aile, qui allonge les sauts et permet de quitter le sommet même sans vent.',vide:'Dérape pour regonfler l’aile',fin:'L’aile se replie',
  // Col, lacets du versant sud, terrasse de l'observatoire, descente par l'ouest
  pts:[[-60,150,12],[0,152,12],[60,146,13],[112,124,16.5],[140,86,21.5],[128,48,27],[88,32,31.5],[40,40,36],[-2,30,40.5],[-18,2,44.5],[10,-24,49.5],[56,-24,54.5],[100,-30,59.5],[128,-62,65],[108,-98,70],[62,-112,73.5],[10,-113,75],[-40,-108,74],[-92,-110,67.5],[-138,-90,59.5],[-160,-46,50.5],[-148,0,42],[-170,44,33],[-172,92,24],[-140,132,16],[-100,148,12.8]],cut:[[-42,-108],[-138,133]],
  cycle:[{id:'d',n:'Vent portant',t:15,wet:0,fog:0,vent:1,d:'Le vent porte : on peut voler depuis le sommet'},{id:'h',n:'Vent tombé',t:11,wet:0,fog:0,vent:0,d:'Le vent tombe : le tremplin du sommet ferme'},{id:'f',n:'Nuages',t:8,wet:0,fog:.22,vent:0,d:'Les nuages montent dans les lacets'}],
  sun:[.56,.60,.58],ombre:{r:[275,245],c:[-15,40,15]},
  pal:[{fog:[.66,.76,.88],mist:[.90,.93,.97],dir:[1,.93,.80],di:4.7,env:.72,night:0,gnd:[.50,.60,.72],k:.55149,su:.59519,st:1.45,sk:1.12,warm:[.42,.36,.26],exp:1.08,fd:.00105,bleu:1}]}});
Object.assign(CIRCUITS,{espelette:{n:8,nom:'Espelette',ville:'Espelette',script:'espelette',s:1,lim:-.6,eau:0,dip:.01,dur:1,entree:15,mer:-1e4,son:'cri',rac:'Par le fronton',
  // demi-largeur du raccourci selon la distance au bout le plus proche : étroit aux entrées, large dans la cour
  couloir:e=>8+9*Math.max(0,Math.min(1,(e-.12)/.10)),
  cachet:'ESPELETTE',sous:'Le village et ses façades couvertes de piments. Sur la place, une partie de pelote déborde sur la piste.',film:'Espelette, un soir d’automne, à l’heure de la pelote',astuce:'Quand la partie s’arrête, coupe tout droit devant le fronton',jauge:['Cri','Cri'],
  aide:'F : l’irrintzina, le cri basque qui arrête la partie et ouvre le fronton.',vide:'Dérape pour reprendre ton souffle',fin:'Tu reprends ton souffle',
  // Place du fronton, rue de l'église, bas du village, colline des piments, retour par les champs
  pts:[[44,66,10.4],[4,66,10.4],[-38,66,10.4],[-78,62,10.4],[-108,40,10.4],[-118,4,10.4],[-122,-36,12],[-112,-78,15],[-78,-104,17.4],[-36,-104,18],[4,-92,17],[44,-98,15.6],[82,-106,14],[105,-84,12.4],[107,-50,11],[110,-22,10.4],[124,6,10.5],[144,30,12],[172,38,15],[198,18,18.6],[214,-18,22],[246,-44,24],[284,-34,22.4],[302,4,19],[296,50,15],[268,88,13],[224,106,12],[180,104,11.4],[140,108,10.8],[106,88,10.5],[78,70,10.4]],cut:[[-118,2],[122,2]],
  cycle:[{id:'d',n:'Partie',t:17,wet:0,fog:0,vent:0,d:'La partie reprend : gare à la pelote !'},{id:'h',n:'Pause',t:14,wet:0,fog:0,vent:1,d:'Pause : le fronton est ouvert'}],
  sun:[-.60,.44,.56],ombre:{r:[325,225],c:[95,8,-10]},
  pal:[{fog:[.80,.70,.58],mist:[.92,.80,.64],dir:[1,.72,.42],di:5.2,env:.66,night:0,gnd:[.42,.36,.28],k:.55149,su:.59519,st:1.35,sk:1.02,warm:[1.2,.66,.30],exp:1.08,fd:.00115,bleu:1}]}});
for(const c of['pilat','hossegor','bayonne','landes','toulouse','pic','espelette'])CIRCUITS[c].pal[1]=CIRCUITS[c].pal[0];
// À chaque circuit son pilote : proposé d'office quand on choisit la course, et adversaire le plus coriace quand on ne le prend pas
const CHEZ={bordeaux:'merlot',pilat:'maylis',hossegor:'oihana',bayonne:'festayre',landes:'maite',toulouse:'pack',pic:'stella',espelette:'bixente'};
// Coupes : deux fois quatre courses, dans l'ordre du voyage. BAREME : points de la première à la dernière place
const COUPES=[{id:'ocean',n:'Coupe de l’Océan',c:['bordeaux','pilat','hossegor','bayonne']},{id:'terres',n:'Coupe des Terres',c:['landes','toulouse','pic','espelette']}],BAREME=[10,8,6,5,4,3,2,1];
// Coupe en cours, si elle est lisible et complète ; elle décide alors du circuit (coupe.js s'occupe du reste)
const coupeLue=(()=>{try{const e=JSON.parse(sessionStorage.getItem('mk_coupe')),ids=PILOTS.map(p=>p.id);return e&&COUPES[e.c]&&['pilote','grille','fini'].includes(e.ph)&&[0,1,2,3].includes(e.i)&&Array.isArray(e.res)&&e.res.every(o=>Array.isArray(o)&&o.length===ids.length&&ids.every(i=>o.includes(i)))&&(e.ph==='pilote'||ids.includes(e.p)&&LEVELS[e.l]&&e.res.length===(e.ph==='fini'?4:e.i))?e:null}catch(x){return null}})();
const CIRC=(()=>{if(coupeLue)return COUPES[coupeLue.c].c[coupeLue.i];let c=location.hash.slice(1);try{c=CIRCUITS[c]?c:JSON.parse(localStorage.getItem('mk_circ'))}catch(e){}return CIRCUITS[c]?c:'bordeaux'})(),CIR=CIRCUITS[CIRC];
const S=CIR.s,PTS=CIR.pts,CUT=CIR.cut,CYCLE=CIR.cycle,LIM=HALF+CIR.lim;
const BASIN={x:110*S,z0:0,z1:70*S}, TRAMZ=CIRC==='bordeaux'?-17*S:1e6;
const ICON={
 piment:'<svg viewBox="0 0 34 34"><path d="M22 9c4 7-2 18-16 19 6-4 6-10 9-16 2-4 5-5 7-3z" fill="#e8372c"/><path d="M20 10q1-6 6-6" stroke="#5fae4a" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
 bouchon:'<svg viewBox="0 0 34 34"><path d="M11 16h12l2 13H9z" fill="#d9a566"/><path d="M8 11q9-10 18 0l-3 6H11z" fill="#f0c98d"/></svg>',
 beret:'<svg viewBox="0 0 34 34"><path d="M3 20c0-8 8-11 15-11s13 4 13 9c0 6-28 9-28 2z" fill="#20242f"/><path d="M17 9V5" stroke="#20242f" stroke-width="3" stroke-linecap="round"/><path d="M7 23q10 4 19-1" stroke="#8e1f3c" stroke-width="3" fill="none"/></svg>',
 brebis:'<svg viewBox="0 0 34 34"><path d="M12 24v6M22 24v6" stroke="#2c2622" stroke-width="3"/><circle cx="12" cy="17" r="7" fill="#fff"/><circle cx="20" cy="15" r="8" fill="#fff"/><circle cx="19" cy="20" r="6" fill="#fff"/><ellipse cx="7" cy="15" rx="4" ry="5" fill="#2c2622"/></svg>'};
const ITEMN={piment:'Piment : turbo',bouchon:'Bouchon : projectile',beret:'Béret : aveugle le premier',brebis:'Brebis : bouclier'};
