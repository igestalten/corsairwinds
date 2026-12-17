// Unbewohnte Inseln benutzen eigene Ankerplätze, ohne den Heimathafen zu ändern.
const wilds=islands.slice(ports.length);
const islandNames=['Schlangeninsel','Mondriff','Möwenfels','Totenkopfinsel',
  'Muschelbucht','Isla Niebla','Rabenklippe','Sturmkap','Isla Esmeralda',
  'Perlenbank','Südwacht','Drachenzahn','Tortuga Chica','Krummer Sand','Windfels','Nadelöhr'];
wilds.forEach((i,n)=>{
  i.islet=true;
  i.name=islandNames[n];
  i.dock.y=Math.min(i.dock.y,983);
});
const relics=[
  ['Goldener Kompass','Warnt dich früher vor einem Sturm.','compass'],
  ['Verstärkte Planken','Senken jeden Rumpfschaden um 10 %.','heart'],
  ['Geheimes Ladefach','Bietet Platz für fünf weitere Waren.','crate'],
  ['Seemanns-Amulett','Halbiert den Goldverlust bei Schiffbruch.','medal']
];
const discoveries=['Strände erkunden','Schiffbrüchige retten','Schatzkarten sammeln','Geheime Überfahrten',
  'Piratenverstecke ausheben','Legendäre Schätze bergen','Expeditionen führen'];
function explorationState(){
  return {sites:{},pieces:0,treasures:0,treasureId:null,relics:[],boughtPiece:false};
}
const hasRelic=index=>player.exploration.relics.includes(index);
const hullDamage=amount=>hasRelic(1)?Math.round(amount*.9):amount;
function fragment(){
  const e=player.exploration;
  if(rankLevel()<3||e.pieces>=4)return '';
  if(!e.pieces){
    const choices=wilds.filter(i=>i.w>=38&&i.id!==e.treasureId);
    e.treasureId=choices[Math.floor(Math.random()*choices.length)].id;
  }
  e.pieces++;
  return e.pieces===4?' · Schatzkarte komplett!':' · Kartenstück '+e.pieces+'/4';
}
function strangerAvailable(){
  const e=player.exploration;
  return port.bar&&rankLevel()>=3&&!e.boughtPiece&&e.pieces<4;
}
const pieceCost=125;
function strangerOffer(){
  if(!strangerAvailable())return '';
  return '<div class="offer stranger">'+img('map')+'<div><b>Der Fremde am Fenster</b><p>„Diese Ecke einer alten Seekarte ist dein. Für '+pieceCost+' Gold.“</p></div>'+
    button('Kaufen','fragment',player.gold<pieceCost)+'</div>';
}
function buyPiece(){
  if(!port||!strangerAvailable()||player.gold<pieceCost)return;
  player.gold-=pieceCost;
  player.exploration.boughtPiece=true;
  portNotice='Der Fremde übergibt dir das Pergament'+fragment();
  sound('coin');showPort();
}

// Inselaufträge behalten einen eigenen Fortschritt, auch nach einem Hafenbesuch.
const islandJobs={
  rescue:{title:'Seenot',level:2,gold:70,fame:25,icon:'ship'},
  secret:{title:'Geheime Passage',level:4,gold:90,fame:30,icon:'map'},
  raid:{title:'Piratenversteck',level:5,gold:150,fame:50,icon:'wanted'},
  voyage:{title:'Expedition',level:7,gold:260,fame:85,icon:'compass'}
};
for(const [kind,meta] of Object.entries(islandJobs))jobTitles[kind]=meta.title;
function islandJob(kind,from,site,name,second){
  const meta=islandJobs[kind];
  return {kind,from:from.id,to:from.id,site:site.id,second:second?.id,name,stage:'out',
    gold:round(meta.gold*(1+.05*Math.max(0,rankLevel()-1))),fame:meta.fame};
}
function islandOffers(from,pickIndex){
  const available=[];
  for(const [kind,meta] of Object.entries(islandJobs)){
    if(rankLevel()<meta.level)continue;
    const site=wilds[pickIndex(wilds.length)];
    const rest=wilds.filter(i=>i!==site);
    available.push(islandJob(kind,from,site,passengers[pickIndex(passengers.length)],rest[pickIndex(rest.length)]));
  }
  return available;
}
function jobSite(j){
  return islands[j.kind==='voyage'&&j.stage!=='out'?j.second:j.site];
}
function islandGoal(j){
  if(j.stage==='back')return 'Zurück nach '+ports[j.to].name;
  if(j.stage==='fight')return 'Besiege die Nachtwache.';
  return 'Lande auf '+jobSite(j).name+'.';
}
function islandStory(j){
  const isle=islands[j.site].name,home=ports[j.to].name;
  if(j.stage==='back'){
    const proof=j.kind==='rescue'?j.name:'Das Logbuch der Piraten';
    return proof+' ist an Bord. Kehre nach '+home+' zurück.';
  }
  if(j.stage==='fight')return 'Besiege die Nachtwache mit den dunklen Segeln vor '+jobSite(j).name+'. Bring ihr Logbuch nach '+home+'.';
  if(j.stage==='second')return 'Die Inschrift weist nach '+jobSite(j).name+'. Dort bewachen Piraten das verschollene Logbuch.';
  if(j.kind==='rescue')return '„Seit dem Sturm fehlt jede Spur von '+j.name+'. Suche auf '+isle+' und bring '+j.name+' nach '+home+' zurück.“';
  if(j.kind==='secret')return '„'+j.name+' muss unbemerkt nach '+isle+'. Setze unseren Gast direkt am Strand ab.“';
  if(j.kind==='raid')return '„Auf '+isle+' sitzt eine Piratenbande. Besiege ihr Wachschiff und bring das Logbuch als Beweis nach '+home+'.“';
  return '„Entziffere die Inschrift auf '+isle+', folge ihr zu einer zweiten Insel und erkämpfe das Logbuch. Wir erwarten dich in '+home+'.“';
}
function missionAshore(i){
  const j=player.contract;
  return j&&islandJobs[j.kind]&&j.stage!=='back'&&jobSite(j)===i?j:null;
}
// Auch auf dem Rückweg bleibt der besuchte Missionsort dem Auftrag vorbehalten.
function visitedForJob(i){
  const j=player.contract;
  return j&&islandJobs[j.kind]&&(j.site===i.id||jobSite(j)===i);
}
function advanceIslandJob(i){
  const j=missionAshore(i);
  if(!j)return;
  if(j.stage==='fight'){
    const guard=player.ships.find(s=>s.type==='guard');
    resume();
    if(guard)sailTo(guard,null,guard);
    return;
  }
  finishVisit(i);
  if(j.kind==='secret'){
    const notice=finishContract();
    progress();showIsland(notice);return;
  }
  if(j.kind==='rescue')j.stage='back';
  else if(j.kind==='voyage'&&j.stage==='out')j.stage='second';
  else{
    j.stage='fight';
    const home={x:i.dock.x-85,y:i.dock.y};
    const level=rankLevel();
    const base=pirateStrength('guard',level);
    const hits=10+Math.max(0,level-5)*2;
    const hp=Math.max(base,(20+player.level[0]*10)*hits)*
      (j.kind==='voyage'?1.45:1);
    player.ships.push({id:nextShipId(),type:'guard',name:'Nachtwache',...home,home,
      hp,max:hp,face:1,cd:.9,respawn:0});
    draw();
  }
  sound('port');showIsland();
}
function guardDefeated(){
  player.ships=player.ships.filter(s=>s.type!=='guard');
  player.contract.stage='back';
  sound('coin');
  return 'Logbuch erbeutet · Zurück nach '+ports[player.contract.to].name+' · '+fameChange(10);
}

// Nicht freigeschaltete Begegnungen zählen als leere Bucht.
const encounterChances=[
  ['beach',5,0],['hut',14,0],['rescue',10,2],['smugglers',10,2],
  ['ruins',10,3],['raid',10,5],['empty',41,0]
];
function rollEncounter(roll,tier,chances=encounterChances){
  for(const [kind,chance,minLevel] of chances){
    if(roll<chance)return tier>=minLevel?kind:'empty';
    roll-=chance;
  }
}
// Die Wartezeit beginnt beim Fund einer leeren Bucht oder nach der Aktion.
function nextVisitTime(){
  return player.time+60*(7+Math.floor(Math.random()*8));
}
const encounters={
  beach:['Verlassener Strand','Im angespülten Tang glitzert etwas.','Strand absuchen','sun'],
  hut:['Verlassene Hütte','Unter dem morschen Boden findest du eine verschlossene Kiste.','Kiste öffnen','crate'],
  empty:['Einsame Bucht','Außer Muscheln und alten Fußspuren findest du hier nichts.','Weitersegeln','anchor'],
  ruins:['Versunkener Tempel','Zwischen den Steinen steckt eine wasserdichte Kupferrolle.','Rolle öffnen','map'],
  smugglers:['Schmugglerlager','','Handeln','rum'],
  rescue:['Schiffbrüchige','','An Bord nehmen','ship'],
  raid:['Piratenversteck','','Auftrag annehmen','wanted']
};
function siteState(i){
  const sites=player.exploration.sites;
  const previous=sites[i.id];
  const treasureTask=rankLevel()>=6&&!player.career.legend;
  if(previous&&(!previous.until||previous.until>player.time)&&
    !(treasureTask&&(previous.tier??0)<6))return previous;
  const tier=rankLevel();
  const turn=(previous?.turn??-1)+1;
  const rand=randomSeed(player.offerSeed^Math.imul(i.id,0x9e3779b9)^Math.imul(turn,0x85ebca6b));
  const choose=n=>Math.floor(rand()*n);
  const chances=treasureTask?
    [['beach',5,0],['hut',22,0],['rescue',10,2],['smugglers',10,2],['ruins',22,3],['raid',10,5],['empty',21,0]]:
    encounterChances;
  const kind=rollEncounter(choose(100),tier,chances);
  const site={kind,turn,tier,item:choose(goods.length),amount:2+choose(3),gold:10+choose(21)};
  if(kind==='rescue'||kind==='raid'){
    site.job=islandJob(kind,ports[choose(ports.length)],i,passengers[choose(passengers.length)]);
    if(kind==='rescue')site.job.stage='back';
  }
  if(kind==='empty')site.until=nextVisitTime();
  return sites[i.id]=site;
}
function encounterView(i){
  const s=siteState(i);
  if(s.until&&s.kind!=='empty')return '<p>Du hast diese Insel bereits erkundet.</p>';
  let [title,text,label,icon]=encounters[s.kind];
  if(s.kind==='empty')return '<h2>'+title+'</h2><p>'+text+'</p>';
  let disabled=false;

  if(s.job){
    text=s.kind==='rescue'?'„Ich bin '+s.job.name+'. Mein Schiff ist am Riff zerschellt. Bring mich nach '+ports[s.job.to].name+'!“':islandStory(s.job);
    text+='<br><b>'+jobReward(s.job)+'</b>';
    if(player.contract){text+='<br>Schließe zuerst deinen laufenden Auftrag ab.';disabled=true}
    else if(rankLevel()<islandJobs[s.kind].level){text+='<br>Ab Stufe '+islandJobs[s.kind].level+'.';disabled=true}
  }
  if(s.kind==='smugglers'){
    const unit=s.item===3?Math.max(28,Math.round(ports[4].prices[3]*.68)):8;
    s.unitPrice=unit;
    text='„'+s.amount+' × '+goods[s.item]+' für '+s.amount*unit+' Gold. Kein Wort zur Hafenwache!“<br><b>Der Handel kostet 5 Ruhm.</b>';
    if(cargo()+s.amount>capacity()){text+='<br>Zu wenig Platz im Laderaum.';disabled=true}
    if(player.gold<s.amount*unit){text+='<br>Zu wenig Gold.';disabled=true}
  }
  return '<div class="shore">'+img(icon)+'<div><h2>'+title+'</h2><p>'+text+'</p></div></div>'+button(label,'explore',disabled,'primary');
}
function exploreSite(){
  const i=ashore;
  if(!i||visitUsed||visitedForJob(i))return;
  const s=siteState(i);
  if(s.until)return;
  let notice='';
  if(s.job){
    if(player.contract||rankLevel()<islandJobs[s.kind].level)return;
    player.contract=s.job;
    notice='Auftrag angenommen';
  }else if(s.kind==='smugglers'){
    const unit=s.unitPrice??(s.item===3?Math.max(28,Math.round(ports[4].prices[3]*.68)):8);
    if(player.gold<s.amount*unit||cargo()+s.amount>capacity())return;
    player.goods[s.item]+=s.amount;player.gold-=s.amount*unit;
    notice='+'+s.amount+' × '+goods[s.item]+' · '+fameChange(-5);
  }else{
    const n=s.kind==='hut'?Math.min(s.amount,capacity()-cargo()):0;
    player.gold+=s.gold;player.goods[s.item]+=n;
    notice='+'+s.gold+' Gold'+(n?' · +'+n+' × '+goods[s.item]:'');
    if(s.kind==='ruins'||(s.kind==='hut'&&(s.gold%2===0||(rankLevel()>=6&&!player.career.legend))))notice+=fragment();
  }
  finishVisit(i);
  sound('coin');progress();showIsland(notice);
}
let ashore=null,visitUsed=false;
function finishVisit(i){
  visitUsed=true;
  const sites=player.exploration.sites;
  sites[i.id]={turn:sites[i.id]?.turn??0,until:nextVisitTime()};
}
function canDig(){
  return ashore&&!visitUsed&&!visitedForJob(ashore)&&player.exploration.pieces===4;
}
function openIsland(i){
  stop();shots=[];player.hazard=null;player.moving=false;
  Object.assign(player,i.dock);
  ashore=i;port=null;visitUsed=false;
  if(rankLevel()>=3)recordVisit(player.career.isles,i);
  progress();
  draw();sound('port');showIsland();
}
function showIsland(notice='',showEncounter=!notice){
  const i=ashore,j=missionAshore(i);
  let html='<div class="coast"><canvas id="coastline" width="300" height="116"></canvas></div>';
  if(notice)html+='<div class="notice" role="status">'+notice+'</div>';
  if(j){
    const label=j.stage==='fight'?'Wachschiff angreifen':j.kind==='rescue'?'An Bord nehmen':j.kind==='secret'?'Gast absetzen':
      j.kind==='voyage'&&j.stage==='out'?'Inschrift lesen':'Versteck aufspüren';
    html+='<h2>'+jobTitles[j.kind]+'</h2><p>'+islandStory(j)+'</p>'+primary(label,'islandjob');
  }else if(visitedForJob(i)){
    html+='<p>'+islandStory(player.contract)+'</p>';
  }else if(showEncounter)html+=encounterView(i);
  const e=player.exploration;
  if(canDig())html+=' '+button('Nach Schatz graben','dig');
  html+='<div class="spread footer">'+button('Schatzkarte · '+e.pieces+'/4','treasure')+button('Ablegen','close')+'</div>';
  show('island',i.name,html,'palm');
  drawCoast(i);
}
function digTreasure(){
  const e=player.exploration;
  if(!canDig())return;
  if(e.treasureId!==ashore.id){showIsland('Nur Sand. Vergleiche die Küste noch einmal mit deiner Karte.',true);return}
  finishVisit(ashore);
  const rare=rankLevel()>=6;
  if(rare)player.career.legend=true;
  const gold=rare?250:120;
  const remaining=relics.map((_,n)=>n).filter(n=>!hasRelic(n));
  const prize=remaining[Math.floor(Math.random()*remaining.length)];
  if(prize!=null)e.relics.push(prize);
  e.pieces=0;e.boughtPiece=false;e.treasureId=null;e.treasures++;
  player.gold+=gold;
  const fame=fameChange(rare?80:45);
  progress();sound('win');
  show('island',rare?'Legendärer Schatz':'Schatz gehoben!',
    '<div class="summary">+'+gold+' Gold · '+fame+'</div>'+
    (prize!=null?'<div class="shore">'+img(relics[prize][2])+'<div><h2>'+relics[prize][0]+'</h2><p>'+relics[prize][1]+' Der Fund bleibt dauerhaft an Bord.</p></div></div>':'')+
    '<p>Die nächste Suche beginnt mit einem neuen Kartenstück.</p>'+primary('Zurück zum Strand','shore'),'chest');
}
