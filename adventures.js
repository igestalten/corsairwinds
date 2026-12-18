// Nebenaufträge und Ruhm laufen unabhängig von der Hauptgeschichte.
const ranks=[
  [0,'Landlubber'],[35,'Sailor'],[105,'Boatswain'],[250,'Helmsman'],
  [430,'Captain'],[675,'Commodore'],[1000,'Admiral']
];
const contractLevel=2,contractPenalty=10;
const captainGoldBonus=10;
const captainGoldBonusPercent=rank=>rank>=5?captainGoldBonus:0;
const contractGoldBonusPercent=rank=>Math.max(0,rank-1)*5+captainGoldBonusPercent(rank);
const [contractFame,contractRank]=ranks[contractLevel-1];
const rankLevel=()=>ranks.filter(([threshold])=>player.fame>=threshold).length;
const rankTitle=()=>ranks[rankLevel()-1]?.[1]??'Disgraced';
function adventureState(){
  return {
    exploration:explorationState(),fame:0,completed:0,contract:null,hazard:null,seaTimer:12+Math.random()*10,
    offerSeed:Math.floor(Math.random()*4294967296),
    markets:ports.map(port=>port.supply.map(stock=>{
      const spread=Math.max(1,Math.floor(stock*.16));
      return Math.max(1,stock+Math.floor(Math.random()*(2*spread+1))-spread);
    }))
  };
}
// Nur die Zeit auf See verändert die Hafenlager. Verkäufe dürfen den Normalbestand übersteigen.
function updateMarkets(){
  for(const port of ports){
    const stock=player.markets[port.id];
    port.supply.forEach((normal,i)=>{
      const step=normal>=16?2:1;
      const gap=normal-stock[i];
      if(gap){
        stock[i]+=Math.sign(gap)*Math.min(step,Math.abs(gap));
      }else{
        stock[i]=Math.max(0,stock[i]+Math.floor(Math.random()*3)-1);
      }
    });
  }
}
function fameChange(points){
  const before=rankLevel();
  player.fame+=points;
  const change=rankLevel()!==before?' · New rank '+rankTitle():'';
  return (points>0?'+':'')+points+' reputation'+change;
}
const passengers=['Dr. Vega','Isabel Marín','Tomás Vidal','Clara Font','Leon Duarte','Emilia Cruz'];
const pirates=['Inés Nachtwind','Käpt’n Moray','Lucía Sturm','Silas Schwarzflut','Bruno Riff','Ana Nebelklinge'];
const searchAreas=[
  {x:738,y:614,dir:'southeast of'},{x:1180,y:736,dir:'southeast of'},
  {x:150,y:830,dir:'west of'},{x:1045,y:225,dir:'west of'},{x:1480,y:828,dir:'east of'}
];
const jobTitles={freight:'Cargo Delivery',passage:'Passenger Passage',bounty:'Bounty'};
const freight=()=>player.contract?.kind==='freight'?player.contract:null;
const shortfall=job=>Math.max(0,job.amount-job.loaded);
const deliveryReady=job=>job.stage==='back'||job.kind==='passage'||(job.kind==='freight'&&shortfall(job)<=player.goods[job.item]);
function offers(from){
  if(rankLevel()<contractLevel)return [];
  // Pro Spieltag und to jeder Erledigung neue Angebote. Menüwechsel würfelt sie nicht neu.
  const day=Math.floor(player.time/60);
  const rand=randomSeed(player.offerSeed^Math.imul(day,0x9e3779b9)^Math.imul(from.id+1,0x85ebca6b)^Math.imul(player.completed,0x27d4eb2d));
  const pickIndex=n=>Math.floor(rand()*n);
  const first=pickIndex(ports.length-1);
  const bonus=1+contractGoldBonusPercent(rankLevel())/100;
  function job(kind,offset,gold,fame){
    const to=(from.id+1+(first+offset)%(ports.length-1))%ports.length;
    return {kind,from:from.id,to,gold:round((gold+dist(from,ports[to])*.05)*bonus),fame};
  }
  const trip=job('passage',1,50,20);
  trip.seconds=12+Math.ceil(dist(from.dock,ports[trip.to].dock)/55);
  trip.name=passengers[pickIndex(passengers.length)];
  const pool=[
    {...job('freight',0,40,15),item:pickIndex(goods.length),amount:6+2*pickIndex(4)},
    trip,
    {...job('bounty',2,75+rankLevel()*18,40),name:pirates[pickIndex(pirates.length)]},
    ...islandOffers(from,pickIndex)
  ];
  const result=pool.splice(pickIndex(pool.length),1);
  if(from.major&&rand()<.5)result.push(pool[pickIndex(pool.length)]);
  return result;
}
function takeContract(index){
  if(!port||player.contract)return;
  const job=offers(port)[index];
  if(!job)return;
  if(job.kind==='freight'){
    if(cargo()+job.amount>capacity())return;
    job.loaded=job.amount;
  }else if(job.kind==='passage'){
    job.deadline=player.time+job.seconds;
  }else if(job.kind==='bounty'){
    const area=searchAreas[job.to];
    const home={x:area.x+round(Math.random()*48)-24,y:area.y+round(Math.random()*40)-20};
    const hull=enemyHull(rankLevel());
    const hp=pirateStrength('bounty',rankLevel(),hull.shipClass,hull.shipRefit);
    player.ships.push({id:nextShipId(),type:'bounty',name:job.name,...home,home,...hull,
      hp,max:hp,face:-1,cd:.7,respawn:0});
  }
  player.contract=job;
  portNotice='Contract accepted';
  sound('port');showPort();
}
function clearContract(){
  const special=s=>s.type==='bounty'||s.type==='guard';
  player.ships=player.ships.filter(s=>!special(s));
  shots=shots.filter(s=>!special(s.b));
  if(target&&special(target))stop();
  player.contract=null;
}
function failContract(){
  if(!player.contract)return '';
  clearContract();
  fameChange(-contractPenalty);
  sound('alert');
  return '-'+contractPenalty+' reputation!';
}
function finishContract(){
  const job=player.contract;
  player.gold+=job.gold;
  player.completed++;
  clearContract();
  sound('coin');
  const reputationChange=fameChange(job.fame);
  const piece=job.kind==='bounty'||islandJobs[job.kind]?fragment():'';
  return jobTitles[job.kind]+' completed · +'+job.gold+' gold · '+reputationChange+piece;
}
function deliver(){
  const job=player.contract;
  if(!job||job.to!==port.id||!deliveryReady(job))return;
  if(job.kind==='freight')removeCargo(job.item,shortfall(job));
  portNotice=finishContract();
  tab=port.major?'governor':'bar';
}
function jobGoal(job){
  if(islandJobs[job.kind])return islandGoal(job);
  const town=ports[job.to].name;
  if(job.kind==='freight')return job.loaded+'/'+job.amount+' '+goods[job.item]+' to '+town;
  if(job.kind==='passage')return town;
  return 'Find '+job.name;
}
function jobDescription(job){
  if(islandJobs[job.kind])return islandStory(job);
  const town=ports[job.to].name;
  if(job.kind==='passage')return 'Bring '+job.name+' to '+town+'.';
  if(job.kind==='bounty')return 'Look for '+job.name+' '+searchAreas[job.to].dir+' '+town+'. Watch for purple sails.';
  let info='Bring '+job.amount+' × '+goods[job.item]+' to '+town+'. ';
  if(job.loaded==null)return info+'The cargo is provided.';
  const missing=shortfall(job);
  if(!missing)return info+'The cargo is sealed.';
  return info+'You need '+missing+' × '+goods[job.item]+' as replacements. You have '+player.goods[job.item]+'.';
}
function jobReward(job){return job.gold+' gold · '+job.fame+' reputation'}

function checkPassage(){
  const p=player;
  if(p.contract?.kind==='passage'&&p.time>=p.contract.deadline){
    toast('Mission failed: time ran out. '+failContract());
    save();
  }
}
// Beide Gefahren teilen sich Vorwarnzeit, Trefferzone und Schadensregeln.
const strikeRadius=63,strikeTime=1.35,hazardDuration=3.1;
function seaEncounter(dt,oldX,oldY){
  const p=player,hazard=p.hazard;
  if(!hazard){
    if(!p.moving||ports.some(i=>dist(p,i.dock)<85))return;
    p.seaTimer-=dt;
    if(p.seaTimer>0)return;
    const dx=p.x-oldX,dy=p.y-oldY;
    const len=Math.hypot(dx,dy);
    if(!len)return;
    const kind=Math.random()<.5?'kraken':'storm';
    const extra=kind==='storm'&&hasRelic(0)?.6:0;
    const lead=speed()*(1.25+extra);
    const spot={x:p.x+dx/len*lead,y:p.y+dy/len*lead};
    if(!clearPath(p,spot)||ports.some(i=>dist(spot,i.dock)<95))return;
    p.hazard={kind,...spot,age:-extra,struck:false};
    p.seaTimer=16+Math.random()*22;
    toast(kind==='storm'?'Storm ahead!':'Kraken ahead! Steer clear of the whirlpool.');
    sound('alert');
    return;
  }
  hazard.age+=dt;
  if(hazard.age>=strikeTime&&!hazard.struck){
    hazard.struck=true;
    const storm=hazard.kind==='storm';
    if(dist(p,hazard)<=strikeRadius){
      const lost=loseCargo(1+Math.floor(Math.random()*3));
      const damage=hullDamage(Math.round(maxHP()*(.25+Math.random()*.1)));
      p.hp=Math.max(0,p.hp-damage);
      burst(p.x,p.y,25);sound('hit');damageTime=.38;
      const message=(storm?'Storm damage':'Kraken attack')+' · −'+damage+' hull'+(lost?' · −'+lost+' cargo':'');
      if(!p.hp){defeat(message);return}
      toast(message);
    }else toast(storm?'You escaped the storm!':'You escaped the kraken!');
    save();
  }
  if(hazard.age>hazardDuration)p.hazard=null;
}
function loseCargo(amount){
  const job=freight();
  const lost=Math.min(amount,cargo());
  for(let n=0;n<lost;n++){
    let idx=Math.floor(Math.random()*cargo());
    const item=player.goods.findIndex(count=>(idx-=count)<0);
    if(item<0)job.loaded--;
    else removeCargo(item,1);
  }
  return lost;
}
