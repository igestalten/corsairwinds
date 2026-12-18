// Unbewohnte Inseln benutzen eigene Ankerplätze, ohne den Heimathafen zu ändern.
const wilds=islands.slice(ports.length);
const islandNames=['Snake Island','Moon Reef','Gull Rock','Skull Island',
  'Shell Bay','Isla Niebla','Raven Cliff','Storm Cape','Isla Esmeralda',
  'Pearl Bank','Southwatch','Dragon’s Tooth','Tortuga Chica','Crooked Sands','Windrock','Needle’s Eye'];
wilds.forEach((i,n)=>{
  i.islet=true;
  i.name=islandNames[n];
  i.dock.y=Math.min(i.dock.y,983);
});
const relics=[
  ['Golden Compass','Warns you of storms sooner.','compass'],
  ['Reinforced Planking','Reduces all hull damage by 10%.','heart'],
  ['Hidden Hold','Adds room for five more units of cargo.','crate'],
  ['Sailor’s Amulet','Halves the gold you lose in a shipwreck.','medal']
];
const discoveries=['Explore beaches','Rescue castaways','Collect treasure maps','Smuggle passengers',
  'Raid pirate hideouts','Recover legendary treasures','Lead expeditions'];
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
  return e.pieces===4?' · Treasure map complete!':' · Map piece '+e.pieces+'/4';
}
function strangerAvailable(){
  const e=player.exploration;
  return port.bar&&rankLevel()>=3&&!e.boughtPiece&&e.pieces<4;
}
const pieceCost=125;
function strangerOffer(){
  if(!strangerAvailable())return '';
  return '<div class="offer stranger">'+img('map')+'<div><b>The Stranger by the Window</b><p>“This corner of an old chart is yours for '+pieceCost+' gold.”</p></div>'+
    button('Buy','fragment',player.gold<pieceCost)+'</div>';
}
function buyPiece(){
  if(!port||!strangerAvailable()||player.gold<pieceCost)return;
  player.gold-=pieceCost;
  player.exploration.boughtPiece=true;
  portNotice='The stranger hands you the parchment'+fragment();
  sound('coin');showPort();
}

// Inselaufträge behalten einen eigenen Fortschritt, auch nach einem Hafenbesuch.
const islandJobs={
  rescue:{title:'Distress at Sea',level:2,gold:70,fame:25,icon:'ship'},
  secret:{title:'Secret Passage',level:4,gold:90,fame:30,icon:'map'},
  raid:{title:'Pirate Hideout',level:5,gold:150,fame:50,icon:'wanted'},
  voyage:{title:'Expedition',level:7,gold:260,fame:85,icon:'compass'}
};
for(const [kind,meta] of Object.entries(islandJobs))jobTitles[kind]=meta.title;
function islandJob(kind,from,site,name,second){
  const meta=islandJobs[kind];
  return {kind,from:from.id,to:from.id,site:site.id,second:second?.id,name,stage:'out',
    gold:round(meta.gold*(1+contractGoldBonusPercent(rankLevel())/100)),fame:meta.fame};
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
  if(j.stage==='back')return 'Return to '+ports[j.to].name;
  if(j.stage==='fight')return 'Defeat the Night Watch.';
  return 'Land on '+jobSite(j).name+'.';
}
function islandStory(j){
  const isle=islands[j.site].name,home=ports[j.to].name;
  if(j.stage==='back'){
    const proof=j.kind==='rescue'?j.name:'The pirates’ logbook';
    return proof+' is aboard. Return to '+home+'.';
  }
  if(j.stage==='fight')return 'Defeat the Night Watch off '+jobSite(j).name+'. Look for dark sails. Bring its logbook to '+home+'.';
  if(j.stage==='second')return 'The inscription points to '+jobSite(j).name+', where pirates guard the missing logbook.';
  if(j.kind==='rescue')return '“There’s been no sign of '+j.name+' since the storm. Search '+isle+' and bring '+j.name+' back to '+home+'.”';
  if(j.kind==='secret')return '“Get '+j.name+' to '+isle+' without being seen. Drop our guest off on the beach.”';
  if(j.kind==='raid')return '“A gang of pirates is holed up on '+isle+'. Defeat their patrol ship and bring its logbook to '+home+' as proof.”';
  return '“Decipher the inscription on '+isle+', follow its clues to a second island, and fight for the logbook. We’ll be waiting in '+home+'.”';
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
  if(isPearlReturn(i))return;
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
    const level=rankLevel(),hull=enemyHull(level);
    const base=pirateStrength('guard',level,hull.shipClass,hull.shipRefit);
    const hits=10+Math.max(0,level-5)*2;
    const hp=Math.max(base,currentHull().damage*hits)*
      (j.kind==='voyage'?1.45:1);
    player.ships.push({id:nextShipId(),type:'guard',name:'Night Watch',...home,home,...hull,
      hp,max:hp,face:1,cd:.9,respawn:0});
    draw();
  }
  sound('port');showIsland();
}
function guardDefeated(){
  player.ships=player.ships.filter(s=>s.type!=='guard');
  player.contract.stage='back';
  sound('coin');
  return 'Logbook captured · Return to '+ports[player.contract.to].name+' · '+fameChange(10);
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
  beach:['Deserted Beach','Something glints in the washed-up seaweed.','Search the Beach','sun'],
  hut:['Abandoned Hut','You find a locked chest beneath the rotting floorboards.','Open Chest','crate'],
  empty:['Lonely Cove','You find nothing but shells and old footprints.','Keep Sailing','anchor'],
  ruins:['Sunken Temple','A sealed copper scroll case lies between the stones.','Open Scroll Case','map'],
  smugglers:['Smugglers’ Camp','','Trade','rum'],
  rescue:['Castaways','','Take Aboard','ship'],
  raid:['Pirate Hideout','','Accept Contract','wanted']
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
  if(s.until&&s.kind!=='empty')return '<p>You’ve already explored this island.</p>';
  let [title,text,label,icon]=encounters[s.kind];
  if(s.kind==='empty')return '<h2>'+title+'</h2><p>'+text+'</p>';
  let disabled=false;

  if(s.job){
    text=s.kind==='rescue'?'“I’m '+s.job.name+'. My ship broke up on the reef. Take me to '+ports[s.job.to].name+'!”':islandStory(s.job);
    text+='<br><b>'+jobReward(s.job)+'</b>';
    if(player.contract){text+='<br>Finish your current contract first.';disabled=true}
    else if(rankLevel()<islandJobs[s.kind].level){text+='<br>Available from rank '+islandJobs[s.kind].level+'.';disabled=true}
  }
  if(s.kind==='smugglers'){
    const unit=s.item===3?Math.max(28,Math.round(ports[4].prices[3]*.68)):8;
    s.unitPrice=unit;
    text='“'+s.amount+' × '+goods[s.item]+' for '+s.amount*unit+' gold. Not a word to the harbor watch!”<br><b>This deal costs 5 reputation.</b>';
    if(cargo()+s.amount>capacity()){text+='<br>Not enough cargo space.';disabled=true}
    if(player.gold<s.amount*unit){text+='<br>Not enough gold.';disabled=true}
  }
  return '<div class="shore">'+img(icon)+'<div><h2>'+title+'</h2><p>'+text+'</p></div></div>'+button(label,'explore',disabled,'primary');
}
function exploreSite(){
  const i=ashore;
  if(!i||visitUsed||visitedForJob(i)||isPearlReturn(i))return;
  const s=siteState(i);
  if(s.until)return;
  let notice='';
  if(s.job){
    if(player.contract||rankLevel()<islandJobs[s.kind].level)return;
    player.contract=s.job;
    notice='Contract accepted';
  }else if(s.kind==='smugglers'){
    const unit=s.unitPrice??(s.item===3?Math.max(28,Math.round(ports[4].prices[3]*.68)):8);
    if(player.gold<s.amount*unit||cargo()+s.amount>capacity())return;
    player.goods[s.item]+=s.amount;player.gold-=s.amount*unit;
    notice='+'+s.amount+' × '+goods[s.item]+' · '+fameChange(-5);
  }else{
    const n=s.kind==='hut'?Math.min(s.amount,capacity()-cargo()):0;
    player.gold+=s.gold;player.goods[s.item]+=n;
    notice='+'+s.gold+' gold'+(n?' · +'+n+' × '+goods[s.item]:'');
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
  return ashore&&!visitUsed&&!visitedForJob(ashore)&&!isPearlReturn(ashore)&&player.exploration.pieces===4;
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
  if(isPearlReturn(i)){
    html+=pearlShoreView(i)+'<div class="stack">'+button('Set Sail','close')+'</div>';
    show('island',i.name,html,'palm');
    drawCoast(i);
    return;
  }
  if(notice)html+='<div class="notice" role="status">'+notice+'</div>';
  if(j){
    const label=j.stage==='fight'?'Attack Patrol Ship':j.kind==='rescue'?'Take Aboard':j.kind==='secret'?'Drop Off Passenger':
      j.kind==='voyage'&&j.stage==='out'?'Read Inscription':'Find the Hideout';
    html+='<h2>'+jobTitles[j.kind]+'</h2><p>'+islandStory(j)+'</p>'+primary(label,'islandjob');
  }else if(visitedForJob(i)){
    html+='<p>'+islandStory(player.contract)+'</p>';
  }else if(showEncounter)html+=encounterView(i);
  html+=pearlShoreView(i);
  const e=player.exploration;
  if(canDig())html+=' '+button('Dig for Treasure','dig');
  html+='<div class="spread footer">'+button('Treasure Map · '+e.pieces+'/4','treasure')+button('Set Sail','close')+'</div>';
  show('island',i.name,html,'palm');
  drawCoast(i);
}
function digTreasure(){
  const e=player.exploration;
  if(!canDig())return;
  if(e.treasureId!==ashore.id){showIsland('Just sand. Compare the coastline with your map again.',true);return}
  finishVisit(ashore);
  const rare=rankLevel()>=6;
  if(rare)player.career.legend=true;
  const gold=round((rare?250:120)*(1+captainGoldBonusPercent(rankLevel())/100));
  const remaining=relics.map((_,n)=>n).filter(n=>!hasRelic(n));
  const prize=remaining[Math.floor(Math.random()*remaining.length)];
  if(prize!=null)e.relics.push(prize);
  e.pieces=0;e.boughtPiece=false;e.treasureId=null;e.treasures++;
  player.gold+=gold;
  const fame=fameChange(rare?80:45);
  progress();sound('win');
  show('island',rare?'Legendary Treasure':'Treasure recovered!',
    '<div class="summary">+'+gold+' gold · '+fame+'</div>'+
    (prize!=null?'<div class="shore">'+img(relics[prize][2])+'<div><h2>'+relics[prize][0]+'</h2><p>'+relics[prize][1]+' This relic stays aboard permanently.</p></div></div>':'')+
    '<p>Find a new map piece to start the next treasure hunt.</p>'+primary('Back to the Beach','shore'),'chest');
}
