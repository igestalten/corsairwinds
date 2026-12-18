// Optional stories run alongside the regular contract and career.
const pearlIsland=wilds[9]; // Pearl Bank
const mermaidTitle='The Mermaid’s Pearl';
const distressRange=64;

function seaStories(){
  return player.seaStories??={pearl:'unheard',distress:null,nextDistress:70,rescuePort:null};
}
function mermaidOffer(){
  if(port.major||rankLevel()<5||seaStories().pearl!=='unheard')return '';
  return '<div class="assignment"><b>A Bottle at the Bar</b><p>A fisherman pulls a sealed bottle from his net and slides it across the table.</p>'+
    button('Read the Note','pearlstart')+'</div>';
}
function startPearlStory(){
  const story=seaStories();
  if(!port||port.major||tab!=='bar'||rankLevel()<5||story.pearl!=='unheard')return;
  story.pearl='meeting';
  portNotice='“Meet me at '+pearlIsland.name+'.” The note smells of salt and seaweed.';
  showPort();
}
function isPearlReturn(isle){
  return isle===pearlIsland&&player.seaStories?.pearl==='return';
}
function pearlShoreView(isle){
  if(isle!==pearlIsland)return '';
  const story=seaStories();
  if(story.pearl==='meeting'){
    return '<div class="assignment"><b>A Voice in the Surf</b><p>A mermaid rises from the shallows. “The Blue Heron stole my pearl. Bring it back, and I’ll show you a place the sea has kept secret.”</p>'+
      primary('Find the Blue Heron','pearlhunt')+'</div>';
  }
  if(story.pearl==='return'){
    return '<div class="assignment"><b>The Mermaid’s Pearl</b><p>She holds the pearl up to the sun. “Follow me. There’s a cove beyond the reef where you can stay as long as you like.”</p>'+
      primary('Follow Her','pearlcove')+'</div>';
  }
  if(story.pearl==='cove'){
    return '<div class="assignment"><b>The Hidden Cove</b><p>The quiet beach beyond the reef is waiting.</p>'+primary('Visit the Cove','pearlcove')+'</div>';
  }
  return '';
}
function storyWaterPoint(from,ranges){
  const first=Math.random()*2*PI;
  for(const distance of ranges){
    for(let i=0;i<16;i++){
      const angle=first+i*PI/8;
      const point={x:round(from.x+cos(angle)*distance),y:round(from.y+sin(angle)*distance)};
      if(navigable(point.x,point.y)&&clearPath(from,point)&&
         ports.every(p=>dist(p.dock,point)>70)&&player.ships.every(s=>s.respawn||dist(s,point)>65))return point;
    }
  }
  return null;
}
function launchPearlHunt(){
  const story=seaStories();
  if(ashore!==pearlIsland||story.pearl!=='meeting')return;
  const home=storyWaterPoint(pearlIsland.dock,[165,210,245]);
  if(!home){showIsland('The fog is thick. Look for the smuggler again.',false);return}
  const hp=Math.max(pirateStrength('enemy',rankLevel(),1,1),currentHull().damage*8);
  player.ships.push({id:nextShipId(),type:'enemy',storyShip:'pearl',name:'Blue Heron',...home,home,
    shipClass:1,shipRefit:1,hp,max:hp,face:-1,cd:1,respawn:0});
  story.pearl='hunt';
  showIsland('The Blue Heron is cruising off '+pearlIsland.name+'. Look for purple sails.',false);
}
function pearlRecovered(){
  seaStories().pearl='return';
  return 'Pearl recovered · Return to '+pearlIsland.name+' · '+fameChange(15);
}
function showPearlCove(){
  if(ashore!==pearlIsland||!['return','cove'].includes(seaStories().pearl))return;
  seaStories().pearl='cove';
  show('finale','The Hidden Cove',
    '<img class="sunset" src="island-ending.png" alt="The captain rests in a hammock between palms above a quiet beach.">'+
    '<h1>The Hidden Cove</h1><p style="margin-bottom:20px">Your ship lies at anchor. The crew has hung a hammock between two palms. You could get used to this.</p>'+
    '<div class="decisions">'+button('Stay on the Island','pearlretire')+primary('Keep Sailing','close')+'</div>');
}
function retireInTheCove(){
  if(ashore!==pearlIsland||seaStories().pearl!=='cove')return;
  player.career.ending='island';
  player.career.stage='retired';
  homecoming();
}
function seaStoryJournal(){
  const story=seaStories();
  const notes={
    meeting:'Meet the writer of the note at '+pearlIsland.name+'.',
    hunt:'Find the Blue Heron with purple sails off '+pearlIsland.name+'.',
    return:'Take the pearl back to '+pearlIsland.name+'.',
    cove:'The hidden cove is waiting at '+pearlIsland.name+'.'
  };
  let html=notes[story.pearl]?'<div class="assignment"><b>'+mermaidTitle+'</b><p>'+notes[story.pearl]+'</p></div>':'';
  if(story.rescuePort!=null)html+='<div class="assignment"><b>Shipwreck Survivors</b><p>Bring the survivors to '+ports[story.rescuePort].name+'.</p></div>';
  return html;
}

function distressBlocked(){
  return Boolean(player.contract)||['meeting','hunt','return'].includes(player.seaStories?.pearl);
}
function activeDistress(){
  return distressBlocked()?null:player.seaStories?.distress;
}
function updateSeaStories(){
  const story=seaStories(),now=player.time;
  if(player.ships.some(s=>s.storyShip&&(s.respawn||s.expires<=now))){
    player.ships=player.ships.filter(s=>{
      if(!s.storyShip||(!s.respawn&&!(s.expires<=now)))return true;
      if(target===s)stop();
      return false;
    });
  }
  let ship=story.distress;
  if(distressBlocked()){
    if(ship)clearDistress(ship);
    return;
  }
  if(ship&&now>=ship.expires){
    clearDistress(ship);
    return;
  }
  if(!ship&&now>=story.nextDistress&&!player.hazard&&player.moving&&story.rescuePort==null){
    const point=storyWaterPoint(player,[185,215,155]);
    if(!point){story.nextDistress=now+12;return}
    ship=story.distress={...point,distress:true,expires:now+55,spotted:false,outcome:Math.floor(Math.random()*3)};
  }
  if(ship&&!ship.spotted&&dist(ship,player)<205&&clearPath(player,ship)){
    ship.spotted=true;
    toast('Captain! A merchantman is flying a distress flag.');
    sound('alert');
    save();
  }
}
function nearbyDistress(){
  const ship=activeDistress();
  return ship&&dist(ship,player)<distressRange&&clearPath(player,ship)?ship:null;
}
function distressAt(point){
  const ship=activeDistress();
  return ship&&Math.abs(ship.x-point.x)<32&&point.y>ship.y-61&&point.y<ship.y+10?ship:null;
}
function drawDistress(ship){
  const x=round(ship.x),y=round(ship.y);
  ellipse('#04244688',x,y,25,5);
  ctx.save();
  ctx.translate(x,y+sin(clock*1.35)*.7);
  ctx.rotate(-.07+sin(clock*1.6)*.025);
  ctx.drawImage(distressFleet[Math.floor(clock*6)%4],-34,-59,68,62);
  ctx.restore();
}
function showDistress(ship){
  if(!ship||ship!==nearbyDistress())return;
  stop();player.moving=false;
  show('distress','A Ship in Distress','<p>A torn sail hangs limp. A red flag flutters above the deck.</p><div class="stack">'+
    button('Sail On','distressskip')+primary('Board the Ship','distressboard')+'</div>','ship');
}
function clearDistress(ship){
  const story=seaStories();
  story.distress=null;
  story.nextDistress=player.time+105+Math.random()*65;
  if(destination===ship)stop();
}
function resolveDistress(board){
  const story=seaStories(),ship=nearbyDistress();
  if(!ship||screenMode!=='distress')return;
  clearDistress(ship);
  resume();
  if(!board)return;
  if(ship.outcome===0){
    const home=nearestPort();
    story.rescuePort=home.id;
    show('rescue','Survivors Aboard','<p>You pull the crew aboard. They ask to be taken to '+home.name+'.</p>'+primary('Set Sail','close'),'ship');
  }else if(ship.outcome===1){
    const gold=35+Math.floor(Math.random()*21);
    const gems=Math.min(1,capacity()-cargo());
    player.gold+=gold;
    player.goods[3]+=gems;
    show('rescue','An Abandoned Cargo','<p>You recover '+gold+' gold'+(gems?' and an emerald':'')+' from a dry locker below deck.</p>'+primary('Set Sail','close'),'crate');
  }else{
    const home=storyWaterPoint(player,[105,90,120,75]);
    if(!home){
      toast('A pirate flag rises on deck. Your crew casts off just in time!');
    }else{
      const rank=rankLevel(),hull=enemyHull(rank,{strongest:true});
      const hp=pirateStrength('bounty',rank,hull.shipClass,hull.shipRefit);
      player.ships.push({id:nextShipId(),type:'enemy',storyShip:'ambush',expires:player.time+75,...home,home,...hull,
        hp,max:hp,face:player.x<home.x?-1:1,cd:.3,respawn:0});
      toast('It’s a trap! A pirate ship is closing in.');
      sound('alert');
    }
  }
  draw();save();
}
function deliverSurvivors(place){
  const story=seaStories();
  if(story.rescuePort!==place.id)return '';
  story.rescuePort=null;
  const gold=45+5*rankLevel();
  player.gold+=gold;
  return 'Survivors ashore · +'+gold+' gold · '+fameChange(12);
}

// Local links exercise each story without touching the normal voyage.
function startSeaStoryTest(mode){
  player.introSeen=true;
  player.fame=ranks[4][0];
  player.shipType=1;
  player.level=[2,2,2,2];
  player.hp=maxHP();
  player.seaTimer=999;
  player.ships=player.ships.filter(ship=>ship.type==='merchant');
  lastRank=rankLevel();
  const story=seaStories();

  if(mode==='pearl-start'){
    openPort(ports[1]);
    tab='bar';
    showPort();
    return;
  }
  if(mode==='pearl-hunt'||mode==='pearl-ending'){
    story.pearl=mode==='pearl-hunt'?'meeting':'return';
    openIsland(pearlIsland);
    if(mode==='pearl-hunt')launchPearlHunt();
    else showPearlCove();
    return;
  }

  const point=storyWaterPoint(player,[110,90,135,160]);
  if(!point){
    toast('Could not place the distress ship. Reload the test link to try again.');
    return;
  }
  const outcomes={'distress-rescue':0,'distress-cargo':1,'distress-ambush':2};
  story.distress={...point,distress:true,expires:999,spotted:true,outcome:outcomes[mode]};
  draw();
  hud();
  toast('Captain! A merchantman is flying a distress flag.');
  save();
}
