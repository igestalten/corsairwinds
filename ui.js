for(const el of document.querySelectorAll('[data-art]'))el.append(artImage(el.dataset.art));
const dialog=$('dialog');
let port=null,tab='market',soundOn=true,audio,toastTimer;
function setText(id,text){if($(id).textContent!==String(text))$(id).textContent=text}
function hud(){
  setText('gold',player.gold.toLocaleString('en-US'));
  setText('fame',player.fame);
  setText('rank','Rank '+rankLevel());
  setText('day',1+Math.floor(player.time/60));
  setText('cargo',cargo()+' / '+capacity());setText('hp',player.hp+' / '+maxHP());
  $('life').style.width=player.hp/maxHP()*100+'%';
  $('life').style.background=player.hp<35?'#f55432':'';
  const [title,goal]=currentGoal();
  setText('questTitle',title);
  setText('objective',goal);
}
const occasion=$('occasion');
let lastRank=rankLevel();
function celebrate(event,title,label){
  held.clear();
  const picture=event==='launch'?launchScene():event==='up'?'rangaufstieg.png?v=pixel1':'rangabstieg.png?v=pixel1';
  occasion.innerHTML='<img src="'+picture+'" alt=""><small>'+label+'</small>'+
    '<h1 id="occasionTitle">'+title+'</h1>'+primary('Continue','dismiss');
  occasion.showModal();
}
occasion.onclick=e=>{if(e.target.closest('button'))occasion.close()};
occasion.onclose=()=>{last=performance.now()};
function checkRankChange(){
  const rank=rankLevel();
  if(rank===lastRank||occasion.open)return;
  const up=rank>lastRank;
  lastRank=rank;
  celebrate(up?'up':'down',rankTitle(),up?'Promotion':'Demotion');
}
requestAnimationFrame(frame);
function toast(text){
  $('toast').textContent=text;$('toast').classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2750);
}
function sound(kind){
  if(!soundOn||!audio||audio.state!=='running')return;
  const notes={alert:[220,165,110],coin:[660,880,1320],win:[440,554,659,880,1108],click:[440],boom:[100],hit:[160],port:[523,659,784]};
  notes[kind].forEach((freq,i)=>{
    const t=audio.currentTime+i*.09,o=audio.createOscillator(),gain=audio.createGain();
    const deep=kind==='boom'||kind==='hit',duration=deep?.22:.13;
    o.type=deep?'sawtooth':'triangle';o.frequency.setValueAtTime(freq,t);
    if(deep)o.frequency.exponentialRampToValueAtTime(27,t+duration);
    gain.gain.setValueAtTime(deep?.09:.12,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(gain);gain.connect(audio.destination);o.start(t);o.stop(t+duration);
  });
}
function unlock(){
  if(!soundOn||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
}
window.addEventListener('pointerdown',unlock);
window.addEventListener('keydown',unlock);
$('sound').onclick=()=>{
  soundOn=!soundOn;$('sound').classList.toggle('muted',!soundOn);
  $('sound').setAttribute('aria-pressed',String(soundOn));
  if(soundOn){unlock();sound('click')}
};
const img=name=>'<img alt="" src="'+art[name].toDataURL()+'">';
const button=(text,action,disabled=false,cls='')=>'<button class="'+cls+'" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
const primary=(text,action)=>button(text,action,false,'primary');
function welcomeScreen(){
  show('welcome','Corsair Winds','<p class="welcome-lead">A life of trade, storms, and gunpowder.</p><div class="welcome-controls"><span><kbd>WASD</kbd> Sail</span><span><kbd>M</kbd> Sea Chart</span><span><kbd>E</kbd> Dock</span><span><kbd>Space</kbd> Fire</span></div>'+primary('Set Sail','startgame'),'captain');
}
function show(mode,title,html,icon='logo'){
  held.clear();screenMode=mode;
  dialog.className=mode;
  dialog.scrollTop=0;
  dialog.setAttribute('aria-label',title);
  const closeButton=mode==='welcome'?'':button('<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5L15 15M15 5L5 15"/></svg>','close',false,'close');
  dialog.innerHTML=mode==='finale'?html:'<div class="spread heading"><h1>'+img(icon)+title+'</h1>'+closeButton+'</div>'+html;
  dialog.querySelector('.close')?.setAttribute('aria-label','Close');
  if(!dialog.open)dialog.showModal();
  hud();save();
}
function resume(){
  if(['choice','retired'].includes(player.career.stage)){homecoming();return}
  if(dialog.open)dialog.close();
  screenMode='';port=null;ashore=null;hoveredIsland=null;held.clear();last=performance.now();save();draw();hud();
}
function defeat(cause=''){
  moor(ports[player.lastPort]);
  const before=rankLevel();
  const failure=failContract();
  const cargoLost=player.goods.reduce((sum,n)=>sum+n,0);
  player.goods=player.goods.map(()=>0);
  player.portSolSilk=0;
  const lost=Math.floor(player.gold*(hasRelic(3)?.25:.5));
  player.gold-=lost;
  let demotion='';
  if(before>1){
    const previous=ranks[before-2];
    if(rankLevel()>=before)player.fame=previous[0];
    if(rankLevel()===before-1)demotion='You’ve been demoted to '+previous[1]+'.';
    else if(rankLevel()<before-1)demotion='You’ve lost several ranks.';
  }else if(before===1&&player.fame>=0){
    player.fame=-1;
    demotion='You’ve fallen below Landlubber.';
  }
  player.hp=maxHP();
  for(const s of player.ships){if(!s.respawn){Object.assign(s,s.home);s.cd=2}}
  show('defeat','Shipwreck','<p>'+(cause?cause+'<br>':'')+'The harbor watch from '+ports[player.lastPort].name+' rescued you. You lose '+lost+' gold. '+(demotion||'Your rank drops by at least one.')+' Your hull has been repaired. '+(cargoLost?'You lost all your cargo.':'Your hold was empty.')+'</p>'+(failure?'<p class="penalty">'+failure+'</p>':'')+primary('Back to Sea','close'),'anchor');
}
function openPort(i){
  moor(i);ashore=null;
  port=i;portNotice='';
  const c=player.career;
  if(i.id===0)c.sol=true;
  tab=c.sol&&player.sold>=5&&player.shipType===0&&!player.level.some(Boolean)&&i.major?'yard':'market';
  const delivery=freight();
  if(delivery?.to===i.id&&!deliveryReady(delivery)){
    tab='market';
    const missing=shortfall(delivery)-player.goods[delivery.item];
    portNotice='You still need '+missing+' × '+goods[delivery.item]+' to complete the delivery.';
  }
  draw();sound('port');deliver();
  portNotice=[portNotice,deliverSurvivors(i)].filter(Boolean).join(' · ');
  if(rankLevel()>=7&&trials[5].done(c)&&!c.seals.includes(i.id)){
    recordVisit(c.seals,i);
    portNotice=[portNotice,'Received the seal of '+i.name+' · '+c.seals.length+'/'+ports.length].filter(Boolean).join(' · ');
  }
  progress();showPort();
}
const upgrades=[
  ['Guns','cannon','Damage',20,10,[320,880,2100]],
  ['Sails','ship','Speed',baseSpeed,sailBoost,[320,850,2000]],
  ['Cargo Hold','crate','Slots',24,12,[360,960,2250]],
  ['Hull','heart','Strength',100,40,[360,1000,2400]]
];
function shipyardView(){
  const p=player,type=shipTypes[p.shipType],stats=shipStats(),frame=Math.floor(clock*6)%4;
  const preview=(type,stage)=>'<div class="shipyard-art"><img src="'+fleet.player[type][stage][frame].toDataURL()+'" alt=""></div>';
  let html='<div class="shipyard">'+preview(p.shipType,Math.min(2,p.level[3]))+
    '<small>Your Ship</small><h2>'+type.name+'</h2><p>Hull '+stats.hp+' · Cargo Hold '+stats.cargo+' · Speed '+stats.speed+' · Damage '+stats.damage+'</p></div>';
  html+=upgrades.map(([name,icon,unit,base,step,cost],i)=>{
    const level=p.level[i],fee=Math.round(cost[level]*(1+p.shipType*.4));
    const value=[stats.damage,stats.speed,stats.cargo,stats.hp][i];
    return '<div class="row">'+img(icon)+'<div class="item"><b>'+name+' · '+level+'/3</b><span>'+unit+' '+value+(level<3?' → '+(value+step):'')+'</span></div>'+button(level<3?'Upgrade <b>'+fee+'</b>':'Maximum','upgrade-'+i,level>=3||p.gold<fee)+'</div>';
  }).join('');
  if(p.shipType<2){
    const next=shipTypes[p.shipType+1],offer=shipStats(p.shipType+1,[0,0,0,0]);
    html+='<div class="assignment ship-offer">'+preview(p.shipType+1,0)+'<div><small>Next Ship</small> <b>'+next.name+'</b><p>Hull '+offer.hp+' · Cargo Hold '+offer.cargo+' · Speed '+offer.speed+' · Damage '+offer.damage+'</p>'+button('Buy · '+next.price+' gold','buyship',p.gold<next.price,'primary')+'</div></div>';
  }
  const repair=Math.min(p.gold,maxHP()-p.hp);
  html+='<div class="row">'+img('anchor')+'<div class="item"><b>Repairs</b><span>1 gold per hull point</span></div>'+button('Repair <b>'+repair+'</b>','repair',!repair)+'</div>';
  return html;
}
function maxPurchase(i){
  return Math.min(player.markets[port.id][i],capacity()-cargo(),Math.floor(player.gold/port.prices[i]));
}
function showPort(noticeClass=''){
  const p=player;
  let html='<div class="summary"><span>'+img('gold')+p.gold+'</span><span>'+img('crate')+cargo()+' / '+capacity()+'</span><span>'+img('heart')+p.hp+' / '+maxHP()+'</span></div>';
  const tabs=port.major?{market:'Market',yard:'Shipyard',governor:'Governor'}:{market:'Market',bar:'Bar'};
  if(!tabs[tab])tab='market';
  html+='<div class="tabs">'+Object.entries(tabs)
    .map(([id,name])=>button(name,id,false,tab===id?'active':'')).join('')+'</div>';
  if(portNotice)html+='<div class="notice '+noticeClass+'" role="status">'+portNotice+'</div>';
  if(tab==='governor'||tab==='bar')html+=jobsView();
  else if(tab==='market'){
    const job=freight();
    if(job)html+='<div class="seal">Sealed · '+job.loaded+'/'+job.amount+' × '+goods[job.item]+' for '+ports[job.to].name+'</div>';
    html+=goods.map((name,i)=>{
      const price=port.prices[i],count=p.goods[i],available=p.markets[port.id][i],disabled=maxPurchase(i)<=0;
      const stock='<span class="stock">In Stock <b class="'+(available<=2?'scarce':'')+'">'+available+'</b> · Aboard <b>'+count+'</b></span>';
      return '<div class="row">'+img(icons[i])+'<div class="item"><b>'+name+'</b>'+stock+'</div>'+
        button('Buy <b>'+price+'</b>','buy-'+i,disabled)+
        button('Max.','max-'+i,disabled)+
        button('Sell <b>'+(price-2)+'</b>','sell-'+i,!count)+button('All','all-'+i,!count)+'</div>';
    }).join('');
  }else if(tab==='yard'){
    html+=shipyardView();
  }else{
    const repair=Math.min(p.gold,maxHP()-p.hp);
    html+='<div class="row">'+img('anchor')+'<div class="item"><b>Repairs</b><span>1 gold per hull point</span></div>'+button('Repair <b>'+repair+'</b>','repair',!repair)+'</div>';
  }
  const goal=currentGoal();
  html+='<div class="spread footer"><span><small>'+goal[0]+'</small>'+goal[1]+'</span>'+primary('Set Sail','close')+'</div>';
  show('port',port.name,html,'anchor');
}
function buyShip(){
  if(!port?.major||player.shipType>=2)return;
  const next=shipTypes[player.shipType+1];
  if(player.gold<next.price)return;
  player.gold-=next.price;player.shipType++;player.level=[0,0,0,0];player.hp=maxHP();
  portNotice='';
  progress();showPort();sound('coin');
  celebrate('launch',next.name,'Launch');
}
function trade(action,i){
  const p=player,cost=port.prices[i],stock=p.markets[port.id];
  if(!port.major&&(action==='upgrade'||action==='repair'))return;
  if(action==='buy'||action==='max'){
    const limit=maxPurchase(i);
    if(!limit)return;
    const n=action==='buy'?1:limit;
    stock[i]-=n;p.goods[i]+=n;p.gold-=cost*n;
    if(port.id===0&&i===silkItem)p.portSolSilk+=n;
  }else if(action==='sell'||action==='all'){
    if(!p.goods[i])return;
    const n=action==='all'?p.goods[i]:1;
    const imported=removeCargo(i,n);
    stock[i]+=n;p.gold+=n*(cost-2);p.sold+=n;
    if(port.id===0&&i===silkItem&&rankLevel()>=4)p.career.silk+=imported;
  }else if(action==='upgrade'){
    const upgrade=upgrades[i],level=p.level[i],fee=Math.round(upgrade[5][level]*(1+p.shipType*.4));
    if(!port.major||level>=3||p.gold<fee)return;
    p.gold-=fee;p.level[i]++;if(i===3)p.hp=Math.min(maxHP(),p.hp+40);
  }else if(action==='repair'){
    const n=Math.min(p.gold,maxHP()-p.hp);p.gold-=n;p.hp+=n;
  }
  portNotice='';
  if(action==='buy'||action==='max')deliver();
  progress();showPort();sound('coin');
}
function mapView(isleMode=false){
  const search=!isleMode&&player.contract?.kind==='bounty'?searchAreas[player.contract.to]:null;
  const hint=isleMode?'Select an island on the map. Press E to go ashore when you reach its coast.':
    search?'The search area for '+player.contract.name+' is marked in purple.':'Select a port or tap the water to set a course.';
  show('chart','Sea Chart',atlasTabs(isleMode?'islands':'map')+
    '<div class="mapbox"><canvas width="800" height="540" id="chart"></canvas>'+(isleMode?islandPins():'')+'</div>'+
    (isleMode?islandIndex():'')+
    '<p>'+hint+'</p>','map');
  const g=$('chart').getContext('2d');
  g.drawImage(sea.canvas,0,0,800,540);
  const {oval:o}=painter(g);
  if(search){
    g.beginPath();g.arc(search.x/2,search.y/2,51,0,2*PI);
    g.fillStyle='#9f3bff38';g.fill();
    g.strokeStyle='#e49cff';g.lineWidth=4;g.stroke();
    g.font='bold 31px Georgia';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=4;g.strokeStyle='#071c2b';g.fillStyle='#ffe9a8';
    g.strokeText('?',search.x/2,search.y/2);g.fillText('?',search.x/2,search.y/2);
    g.textBaseline='alphabetic';
  }
  if(!isleMode)for(const i of ports){
    const x=i.x/2,y=i.y/2;
    g.font=i.major?'bold 25px Georgia':'bold 21px Georgia';g.textAlign='center';g.fillStyle=i.major?honey:bone;g.lineWidth=6;g.strokeStyle='#071c2b';
    g.strokeText(i.name,x,y-37);g.fillText(i.name,x,y-37);
    g.drawImage(i.major?art.anchor:art.tavern,x-14,y-14,28,28);
  }
  const x=player.x/2,y=player.y/2;
  o('#fff7c0',x,y,13,13);o('#102745',x,y,10,10);g.drawImage(art.ship,x-11,y-11,22,22);
  $('chart').onclick=e=>{
    const r=e.target.getBoundingClientRect(),a={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
    const shore=islandAt(a,12);
    const port=ports.find(i=>Math.abs(a.x-i.x)<129&&a.y-i.y>-128&&a.y-i.y<76);
    resume();
    if(shore)dock(shore);
    else if(search&&dist(search,a)<102)sailTo(search);
    else if(port)dock(port);
    else sailTo(a);
  };
}
function pause(){
  show('pause','Pause','<p>'+(saving?'Your voyage is saved automatically in this browser.':'Saving is unavailable in this browser.')+'</p><div class="stack">'+primary('Keep Sailing','close')+button('Help','help')+(player.career.stage==='sailing'?button('View Homecoming','homecoming'):'')+button('New Voyage','confirm')+'</div>');
}
function help(){
  show('help','Help','<p><b>Sailing</b> · Tap the water or steer with WASD or the arrow keys. Sail over floating crates to recover gold or cargo. Press M to see the ports on the map.</p>'+
    '<p><b>Islands</b> · Click an island or press E near its shore. Open the map with M to find the island names.</p>'+
    '<p><b>Treasures</b> · From rank 3, collect four map pieces. Press T to open the treasure map, match the coastline to an island, and dig on its beach.</p>'+
    '<p><b>Ports</b> · Click a port or press E to head to the nearest one. Each market has its own prices and stock, which changes over time. Port Sol and Porto Verde have shipyards.</p>'+
    '<p><b>Naval Combat</b> · Click a red sail to pursue and fire automatically. While steering manually, press Space to fire at the nearest pirate. Dodge incoming cannonballs!</p>'+
    '<p><b>Contracts</b> · From rank '+contractLevel+' ('+contractFame+' reputation), taverns offer one contract and governors offer one or two. Deliveries are handed over when you dock.</p>'+
    '<p><b>Reputation</b> · Complete contracts and defeat pirates. Click the medal to see your rank. Attacking white-sailed merchant ships costs reputation.</p>'+
    '<p><b>Storms and the Kraken</b> · Sail clear of the marked circle before it closes or risk hull damage and lost cargo.</p>'+
    '<p><b>Logbook</b> · Click the captain’s portrait to see your contract and rank challenges. Complete all seven as Admiral to unlock the final battle. Press Esc to pause.</p>'+primary('Got It','close'),'ship');
}
dialog.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const [action,n]=btn.dataset.action.split('-'),i=Number(n);
  switch(action){
    case 'close':resume();break;
    case 'startgame':player.introSeen=true;save();resume();break;
    case 'homecoming':homecoming();break;
    case 'retire':player.career.stage='retired';homecoming();break;
    case 'continue':player.career.stage='sailing';resume();break;
    case 'market':case 'yard':case 'governor':case 'bar':tab=action;portNotice='';showPort();break;
    case 'upgrade':trade('upgrade',i);break;
    case 'buyship':buyShip();break;
    case 'accept':takeContract(i);break;
    case 'canceljob':
      show('canceljob','Abandon contract?','<div class="spread footer">'+primary('Keep Contract',port.major?'governor':'bar')+button('Abandon','abandon')+'</div>',port.major?'governor':'tavern');break;
    case 'abandon':
      portNotice=failContract();
      draw();showPort('penalty');break;
    case 'chartjob':resume();mapView();break;
    case 'story':quest();break;
    case 'raid':{
      const merchant=player.ships.find(s=>s.id===i&&s.type==='merchant'&&!s.respawn);
      resume();if(merchant)sailTo(merchant,null,merchant);break;
    }
    case 'help':help();break;
    case 'confirm':show('confirm','New Voyage','<p>Starting over will replace your current voyage.</p><div class="stack">'+button('Cancel',player.career.stage==='retired'?'homecoming':'pause')+primary('Start Over','reset')+'</div>');break;
    case 'pause':pause();break;
    case 'reset':player=newGame();lastRank=rankLevel();shots=[];effects=[];stop();cool=damageTime=0;welcomeScreen();break;
    case 'dock':resume();dock(ports[i]);break;
    case 'nearest':resume();dock(nearestPort());break;
    case 'shipyard':resume();dock(nearestPort(ports.filter(i=>i.major)));break;
    case 'hunt':{
      const s=closest(player.ships.filter(s=>hostile(s)&&s.type!=='bounty'&&s.type!=='guard'&&(player.career.stage!=='boss'||s.type==='boss')));
      resume();if(s)sailTo(s,null,s);else toast('No pirates in sight.');break;
    }
    case 'map':mapView();break;
    case 'islands':mapView(true);break;
    case 'land':resume();dock(islands[i]);break;
    case 'treasure':treasureView();break;
    case 'shore':showIsland();break;
    case 'pearlstart':startPearlStory();break;
    case 'pearlhunt':launchPearlHunt();break;
    case 'pearlcove':showPearlCove();break;
    case 'pearlretire':retireInTheCove();break;
    case 'distressboard':resolveDistress(true);break;
    case 'distressskip':resolveDistress(false);break;
    case 'dig':digTreasure();break;
    case 'explore':exploreSite();break;
    case 'fragment':buyPiece();break;
    case 'islandjob':advanceIslandJob(ashore);break;
    default:if(port)trade(action,i);
  }
};
dialog.oncancel=e=>{e.preventDefault();if(screenMode!=='welcome')resume()};
$('fire').onclick=()=>fire();
$('dock').onclick=()=>dock();
$('map').onclick=$('rose').onclick=()=>mapView();
$('pause').onclick=pause;$('help').onclick=help;$('quest').onclick=()=>player.contract?jobLog():quest();
$('renown').onclick=reputation;
function pointAt(e){
  const r=ocean.getBoundingClientRect();
  return {x:cx+(e.clientX-r.left)*vw/r.width,y:cy+(e.clientY-r.top)*vh/r.height};
}
function atPort(a){
  return ports.find(i=>((a.x-i.x)/i.w)**2+((a.y-i.y)/i.h)**2<1.08||dist(a,i.dock)<26);
}
function atLoot(a){
  return player.loot.find(l=>!l.respawn&&Math.abs(l.x-a.x)<=13&&a.y>=l.y-(l.item==null?17:31)&&a.y<=l.y+5);
}
function atShip(a){
  return player.ships.find(s=>!s.respawn&&Math.abs(s.x-a.x)<(s.type==='merchant'?20:31)
    &&a.y>s.y-({boss:78,guard:74,bounty:65,merchant:38,enemy:49}[s.type])&&a.y<s.y+10);
}
ocean.onpointermove=e=>{
  const a=pointAt(e);hoveredIsland=e.pointerType==='touch'?null:islandAt(a);
  ocean.style.cursor=hoveredIsland||atPort(a)||atShip(a)||atLoot(a)||distressAt(a)?'pointer':'crosshair';
};
ocean.onpointerleave=()=>{hoveredIsland=null};
ocean.onclick=e=>{
  const a=pointAt(e),port=atPort(a)||islandAt(a),enemy=atShip(a),loot=atLoot(a);
  const distress=distressAt(a);
  if(distress)sailTo(distress,distress);
  else if(loot&&!enemy)sailTo(loot);
  else if(enemy?.type==='merchant')confirmRaid(enemy);
  else if(enemy)sailTo(enemy,null,enemy);
  else if(port)dock(port);
  else if(dist(a,player)<12)stop();
  else sailTo(a);
};
window.addEventListener('keydown',e=>{
  if(occasion.open)return;
  const k=e.key.toLowerCase();
  if(k===' '&&e.repeat){e.preventDefault();return}
  if(screenMode){
    if(k==='m'&&screenMode==='chart'&&!e.repeat)resume();
    if(k==='t'&&screenMode==='treasure'&&!e.repeat)resume();
    if(k==='e'&&['port','island'].includes(screenMode)&&!e.repeat)resume();
    return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if([' ','arrowleft','arrowup','arrowright','arrowdown','w','a','s','d'].includes(k)){
    e.preventDefault();held.add(k);
    if(k===' ')fire();
  }
  if(e.repeat)return;
  switch(k){
    case 'escape':case 'p':e.preventDefault();pause();break;
    case 'm':mapView();break;
    case 't':treasureView();break;
    case 'e':dock();break;
    case 'h':case '?':help();break;
  }
});
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&player.started&&!screenMode)pause();
});

// Governor, Logbuch und Rangliste
let portNotice='';
function jobsView(){
  const job=player.contract,list=job?[]:offers(port);
  const title=port.major?'Governor '+port.governor:port.bar;
  let html='<div class="governor">'+img(port.major?'governor':'tavern')+'<div><small>'+title+'</small><h2>'+
    (job?'Active Contract':!list.length?'No Contracts':list.length===1?'Available Contract':'Available Contracts')+'</h2></div></div>';
  html+=mermaidOffer()+strangerOffer();
  if(job){
    html+='<div class="assignment"><small>'+jobTitles[job.kind]+' from '+ports[job.from].name+'</small>'+
      '<p>'+jobDescription(job)+'</p><b>'+jobReward(job)+'</b></div>';
    return html+'<div class="spread">'+button('Abandon Contract','canceljob')+(job.kind==='bounty'?primary('View Search Area','chartjob'):'')+'</div>';
  }
  if(!list.length){
    const missing=contractFame-player.fame;
    return html+'<div class="assignment"><small>From rank '+contractLevel+' · '+contractRank+'</small>'+
      '<p>Contracts unlock at '+contractFame+' reputation. Each pirate you defeat earns you 10 reputation.</p>'+
      '<b>You need '+missing+' more reputation.</b></div>';
  }
  return html+list.map((j,i)=>{
    const icon=islandJobs[j.kind]?.icon||(j.kind==='freight'?icons[j.item]:j.kind==='passage'?'ship':'wanted');
    const blocked=j.kind==='freight'&&cargo()+j.amount>capacity();
    return '<div class="offer">'+img(icon)+'<div><b>'+jobTitles[j.kind]+'</b><p>'+jobDescription(j)+'</p>'+
      '<strong>'+jobReward(j)+'</strong>'+(blocked?'<em>You need '+(cargo()+j.amount-capacity())+' more cargo slots.</em>':'')+
      '</div>'+button('Accept','accept-'+i,blocked)+'</div>';
  }).join('');
}
function jobLog(){
  const j=player.contract;
  show('logbook',jobTitles[j.kind],'<h2>'+ports[j.from].name+' · '+jobGoal(j)+'</h2><p>'+jobDescription(j)+'</p>'+seaStoryJournal()+
    '<p><b>'+jobReward(j)+'</b></p><div class="stack">'+(j.kind==='bounty'?primary('View Search Area','map'):'')+
    button('Rank Challenges','story')+'</div>','map');
}
function reputation(){
  const level=rankLevel(),next=ranks[level];
  const info=next?(next[0]-player.fame)+' more reputation to reach '+next[1]+'.':'You’ve reached the highest rank.';
  const list=ranks.map(([n,name],i)=>'<li class="'+(level===i+1?'current':'')+'"><span>'+(i+1)+' · '+name+'<span class="unlock">'+discoveries[i]+'</span></span><b>'+n+'</b></li>').join('');
  show('ranks','Reputation & Ranks','<h2>'+rankTitle()+' · '+player.fame+' reputation</h2><p>'+info+'</p>'+
    '<ol>'+list+'</ol><p>From rank '+contractLevel+', you can take contracts. Each rank above 1 adds 5% more gold to new contracts. From Captain onward, the bonus gains another '+captainGoldBonus+' percentage points. Current bonus <b>+'+
    contractGoldBonusPercent(level)+' %</b>.</p><p>Pirate defeated +10 · Red Corsair +60<br>Merchant attacked −15 · sinking it −25 more</p>'+
    '<div class="stack">'+button('Rank Challenges','story')+primary('Keep Sailing','close')+'</div>','medal');
}
function confirmRaid(s){
  if(target===s)stop();
  show('raid','Merchant Ship','<p>A merchant ship, Captain! Shall we take her?</p><div class="spread">'+primary('Spare','close')+button('Attack','raid-'+s.id)+'</div>','ship');
}

if(seaStoryTestMode)startSeaStoryTest(seaStoryTestMode);
else if(['choice','retired'].includes(player.career.stage))homecoming();
else if(!player.introSeen)welcomeScreen();
