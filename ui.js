for(const el of document.querySelectorAll('[data-art]'))el.append(artImage(el.dataset.art));
const dialog=$('dialog');
let port=null,tab='market',soundOn=true,audio,toastTimer;
function setText(id,text){if($(id).textContent!==String(text))$(id).textContent=text}
function hud(){
  setText('gold',player.gold.toLocaleString('de-DE'));
  setText('fame',player.fame);
  setText('rank','Stufe '+rankLevel());
  setText('day',1+Math.floor(player.time/60));
  setText('cargo',cargo()+' / '+capacity());setText('hp',player.hp+' / '+maxHP());
  $('life').style.width=player.hp/maxHP()*100+'%';
  $('life').style.background=player.hp<35?'#f55432':'';
  const [title,goal]=currentGoal();
  setText('questTitle',title);
  setText('objective',goal);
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
  show('welcome','Kaperwind','<p class="welcome-lead">Ein Leben zwischen Handel, Sturm und Pulverdampf.</p><div class="welcome-controls"><span><kbd>WASD</kbd> Segeln</span><span><kbd>M</kbd> Seekarte</span><span><kbd>E</kbd> Anlegen</span><span><kbd>Leertaste</kbd> Feuern</span></div>'+primary('In See stechen','startgame'),'captain');
}
function show(mode,title,html,icon='logo'){
  held.clear();screenMode=mode;
  dialog.className=mode;
  dialog.scrollTop=0;
  dialog.setAttribute('aria-label',title);
  const closeButton=mode==='welcome'?'':button('<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5L15 15M15 5L5 15"/></svg>','close',false,'close');
  dialog.innerHTML=mode==='finale'?html:'<div class="spread heading"><h1>'+img(icon)+title+'</h1>'+closeButton+'</div>'+html;
  dialog.querySelector('.close')?.setAttribute('aria-label','Schließen');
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
  const lost=Math.floor(player.gold*(hasRelic(3)?.25:.5));
  player.gold-=lost;
  let demotion='';
  if(before>1){
    const previous=ranks[before-2];
    if(rankLevel()>=before)player.fame=previous[0];
    if(rankLevel()===before-1)demotion='Der Ruhm fällt auf den Rang „'+previous[1]+'“.';
    else if(rankLevel()<before-1)demotion='Der Ruhm sinkt um mehrere Ränge.';
  }else if(before===1&&player.fame>=0){
    player.fame=-1;
    demotion='Der Ruhm fällt unter Landratte.';
  }
  player.hp=maxHP();
  for(const s of player.ships){if(!s.respawn){Object.assign(s,s.home);s.cd=2}}
  show('defeat','Schiffbruch','<p>'+(cause?cause+'<br>':'')+'Die Hafenwache von '+ports[player.lastPort].name+' hat dich gerettet. Du verlierst '+lost+' Gold. '+(demotion||'Dein Ruhm sinkt um mindestens einen Rang.')+' Dein Rumpf ist wieder heil und '+(cargoLost?'deine gesamte Fracht ist verloren.':'dein Laderaum war leer.')+'</p>'+(failure?'<p class="penalty">'+failure+'</p>':'')+primary('Zurück auf See','close'),'anchor');
}
function openPort(i){
  moor(i);ashore=null;
  port=i;portNotice='';
  const c=player.career;
  if(i.id===0)c.sol=true;
  tab=c.sol&&player.sold>=5&&!player.level.some(Boolean)&&i.major?'yard':'market';
  const delivery=freight();
  if(delivery?.to===i.id&&!deliveryReady(delivery)){
    tab='market';
    const missing=shortfall(delivery)-player.goods[delivery.item];
    portNotice='Für die Übergabe fehlen noch '+missing+' × '+goods[delivery.item]+'.';
  }
  draw();sound('port');deliver();
  if(rankLevel()>=7&&trials[5].done(c)&&!c.seals.includes(i.id)){
    recordVisit(c.seals,i);
    portNotice=[portNotice,'Siegel von '+i.name+' erhalten · '+c.seals.length+'/'+ports.length].filter(Boolean).join(' · ');
  }
  progress();showPort();
}
const upgrades=[
  ['Geschütze','cannon','Schaden',20,10,[400,1100,2600]],
  ['Segel','ship','Tempo',baseSpeed,sailBoost,[400,1050,2500]],
  ['Laderaum','crate','Plätze',24,12,[450,1200,2800]],
  ['Rumpf','heart','Stärke',100,40,[450,1250,3000]]
];
function maxPurchase(i){
  return Math.min(player.markets[port.id][i],capacity()-cargo(),Math.floor(player.gold/port.prices[i]));
}
function showPort(noticeClass=''){
  const p=player;
  let html='<div class="summary"><span>'+img('gold')+p.gold+'</span><span>'+img('crate')+cargo()+' / '+capacity()+'</span><span>'+img('heart')+p.hp+' / '+maxHP()+'</span></div>';
  const tabs=port.major?{market:'Markt',yard:'Werft',governor:'Gouverneur'}:{market:'Markt',bar:'Bar'};
  if(!tabs[tab])tab='market';
  html+='<div class="tabs">'+Object.entries(tabs)
    .map(([id,name])=>button(name,id,false,tab===id?'active':'')).join('')+'</div>';
  if(portNotice)html+='<div class="notice '+noticeClass+'" role="status">'+portNotice+'</div>';
  if(tab==='governor'||tab==='bar')html+=jobsView();
  else if(tab==='market'){
    const job=freight();
    if(job)html+='<div class="seal">Versiegelt · '+job.loaded+'/'+job.amount+' × '+goods[job.item]+' für '+ports[job.to].name+'</div>';
    html+=goods.map((name,i)=>{
      const price=port.prices[i],count=p.goods[i],available=p.markets[port.id][i],disabled=maxPurchase(i)<=0;
      const stock='<span class="stock">Hafen <b class="'+(available<=2?'scarce':'')+'">'+available+'</b> · An Bord <b>'+count+'</b></span>';
      return '<div class="row">'+img(icons[i])+'<div class="item"><b>'+name+'</b>'+stock+'</div>'+
        button('Kaufen <b>'+price+'</b>','buy-'+i,disabled)+
        button('Max.','max-'+i,disabled)+
        button('Verkaufen <b>'+(price-2)+'</b>','sell-'+i,!count)+button('Alle','all-'+i,!count)+'</div>';
    }).join('');
  }else{
    html+=upgrades.map(([name,icon,unit,n,step,cost],i)=>{
      const level=p.level[i],fee=cost[level];
      if(i===2&&hasRelic(2))n+=5;
      return '<div class="row">'+img(icon)+'<div class="item"><b>'+name+' · '+level+'/3</b><span>'+unit+' '+(n+level*step)+(level<3?' → '+(n+(level+1)*step):'')+'</span></div>'+
        button(level<3?'Ausbauen <b>'+fee+'</b>':'Maximum','upgrade-'+i,level>=3||p.gold<fee)+'</div>';
    }).join('');
    const repair=Math.min(p.gold,maxHP()-p.hp);
    html+='<div class="row">'+img('anchor')+'<div class="item"><b>Reparatur</b><span>1 Gold je Rumpfpunkt</span></div>'+button('Reparieren <b>'+repair+'</b>','repair',!repair)+'</div>';
  }
  const goal=currentGoal();
  html+='<div class="spread footer"><span><small>'+goal[0]+'</small>'+goal[1]+'</span>'+primary('Ablegen','close')+'</div>';
  show('port',port.name,html,'anchor');
}
function trade(action,i){
  const p=player,cost=port.prices[i],stock=p.markets[port.id];
  if(!port.major&&(action==='upgrade'||action==='repair'))return;
  if(action==='buy'||action==='max'){
    const limit=maxPurchase(i);
    if(!limit)return;
    const n=action==='buy'?1:limit;
    stock[i]-=n;p.goods[i]+=n;p.gold-=cost*n;
  }else if(action==='sell'||action==='all'){
    if(!p.goods[i])return;
    const n=action==='all'?p.goods[i]:1;
    stock[i]+=n;p.goods[i]-=n;p.gold+=n*(cost-2);p.sold+=n;
    if(port.id===0&&i===2&&rankLevel()>=4)p.career.silk+=n;
  }else if(action==='upgrade'){
    const fee=upgrades[i][5][p.level[i]];
    if(p.gold<fee||p.level[i]>=3)return;
    p.gold-=fee;p.level[i]++;
    if(i===3)p.hp+=40;
  }else if(action==='repair'){
    const n=Math.min(p.gold,maxHP()-p.hp);p.gold-=n;p.hp+=n;
  }
  portNotice='';
  if(action==='buy'||action==='max')deliver();
  progress();showPort();sound('coin');
}
function mapView(isleMode=false){
  const search=!isleMode&&player.contract?.kind==='bounty'?searchAreas[player.contract.to]:null;
  const hint=isleMode?'Wähle eine Insel auf der Karte. Vor der Küste kannst du mit E an Land gehen.':
    search?'Das Suchgebiet von '+player.contract.name+' ist violett markiert.':'Wähle einen Hafen oder tippe ins Wasser, um Kurs zu setzen.';
  show('chart','Seekarte',atlasTabs(isleMode?'islands':'map')+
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
  show('pause','Pause','<p>'+(saving?'Deine Reise wird automatisch in diesem Browser gespeichert.':'Dieser Browser lässt kein Speichern zu.')+'</p><div class="stack">'+primary('Weitersegeln','close')+button('Spielhilfe','help')+(player.career.stage==='sailing'?button('Heimkehr ansehen','homecoming'):'')+button('Neue Reise','confirm')+'</div>');
}
function help(){
  show('help','Spielhilfe','<p><b>Segeln</b> · Tippe aufs Wasser oder steuere mit WASD und den Pfeiltasten. Kisten enthalten Gold oder Waren. Segle darüber, um sie zu bergen. Die Karte (M) zeigt alle Häfen.</p>'+
    '<p><b>Inseln</b> · Klicke auf eine Insel oder drücke in Küstennähe E. Auf der Karte (M) findest du alle Inselnamen.</p>'+
    '<p><b>Schätze</b> · Sammle ab Stufe 3 vier Kartenstücke. Öffne mit T die Schatzkarte und erkenne die Insel an der Küste. Grabe dort am Strand.</p>'+
    '<p><b>Häfen</b> · Klicke einen Hafen an oder drücke E für den nächsten Hafen. Jeder Markt hat eigene Preise und Vorräte. Die Bestände ändern sich langsam. Werften gibt es in Port Sol und Porto Verde.</p>'+
    '<p><b>Seekampf</b> · Klicke auf ein rotes Segel, um zu verfolgen und automatisch zu feuern. Beim freien Steuern schießt du mit der Leertaste auf den nächsten Piraten. Weiche den Kugeln aus!</p>'+
    '<p><b>Aufträge</b> · Ab Stufe '+contractLevel+' ('+contractFame+' Ruhm) bekommst du in der Bar einen Auftrag und beim Gouverneur einen oder zwei zur Auswahl. Die Übergabe erfolgt beim Anlegen.</p>'+
    '<p><b>Ruhm</b> · Erfülle Aufträge und besiege Piraten. Klicke auf die Medaille für deine Ränge. Angriffe auf weiße Handelsschiffe kosten Ruhm.</p>'+
    '<p><b>Sturm und Kraken</b> · Verlasse den markierten Kreis rechtzeitig, sonst drohen Rumpfschäden und Frachtverlust.</p>'+
    '<p><b>Logbuch</b> · Das Kapitänsbild zeigt deinen Auftrag und die Rangaufgaben. Sie laufen ab der jeweiligen Stufe nebenher. Erfülle alle sieben, um als Admiral das letzte Gefecht freizuschalten. Esc pausiert das Spiel.</p>'+primary('Verstanden','close'),'ship');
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
    case 'accept':takeContract(i);break;
    case 'canceljob':
      show('canceljob','Auftrag abbrechen?','<div class="spread footer">'+primary('Behalten',port.major?'governor':'bar')+button('Abbrechen','abandon')+'</div>',port.major?'governor':'tavern');break;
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
    case 'confirm':show('confirm','Neue Reise','<p>Deine bisherige Reise wird durch ein neues Spiel ersetzt.</p><div class="stack">'+button('Abbrechen',player.career.stage==='retired'?'homecoming':'pause')+primary('Neu starten','reset')+'</div>');break;
    case 'pause':pause();break;
    case 'reset':player=newGame();shots=[];effects=[];stop();cool=damageTime=0;welcomeScreen();break;
    case 'dock':resume();dock(ports[i]);break;
    case 'nearest':resume();dock(nearestPort());break;
    case 'shipyard':resume();dock(nearestPort(ports.filter(i=>i.major)));break;
    case 'hunt':{
      const s=closest(player.ships.filter(s=>hostile(s)&&s.type!=='bounty'&&s.type!=='guard'&&(player.career.stage!=='boss'||s.type==='boss')));
      resume();if(s)sailTo(s,null,s);else toast('Zurzeit sind keine Piraten in Sicht.');break;
    }
    case 'map':mapView();break;
    case 'islands':mapView(true);break;
    case 'land':resume();dock(islands[i]);break;
    case 'treasure':treasureView();break;
    case 'shore':showIsland();break;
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
  ocean.style.cursor=hoveredIsland||atPort(a)||atShip(a)||atLoot(a)?'pointer':'crosshair';
};
ocean.onpointerleave=()=>{hoveredIsland=null};
ocean.onclick=e=>{
  const a=pointAt(e),port=atPort(a)||islandAt(a),enemy=atShip(a),loot=atLoot(a);
  if(loot&&!enemy)sailTo(loot);
  else if(enemy?.type==='merchant')confirmRaid(enemy);
  else if(enemy)sailTo(enemy,null,enemy);
  else if(port)dock(port);
  else if(dist(a,player)<12)stop();
  else sailTo(a);
};
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(screenMode){
    if(k==='m'&&screenMode==='chart'&&!e.repeat)resume();
    if(k==='t'&&screenMode==='treasure'&&!e.repeat)resume();
    if(k==='e'&&['port','island'].includes(screenMode)&&!e.repeat)resume();
    return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if([' ','arrowleft','arrowup','arrowright','arrowdown','w','a','s','d'].includes(k)){
    e.preventDefault();held.add(k);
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

// Gouverneur, Logbuch und Rangliste
let portNotice='';
function jobsView(){
  const job=player.contract,list=job?[]:offers(port);
  const title=port.major?'Gouverneur '+port.governor:port.bar;
  let html='<div class="governor">'+img(port.major?'governor':'tavern')+'<div><small>'+title+'</small><h2>'+
    (job?'Laufender Auftrag':!list.length?'Keine Aufträge':list.length===1?'Verfügbarer Auftrag':'Verfügbare Aufträge')+'</h2></div></div>';
  html+=strangerOffer();
  if(job){
    html+='<div class="assignment"><small>'+jobTitles[job.kind]+' aus '+ports[job.from].name+'</small>'+
      '<p>'+jobDescription(job)+'</p><b>'+jobReward(job)+'</b></div>';
    return html+'<div class="spread">'+button('Auftrag abbrechen','canceljob')+(job.kind==='bounty'?primary('Suchgebiet ansehen','chartjob'):'')+'</div>';
  }
  if(!list.length){
    const missing=contractFame-player.fame;
    return html+'<div class="assignment"><small>Ab Stufe '+contractLevel+' · '+contractRank+'</small>'+
      '<p>Aufträge gibt es ab '+contractFame+' Ruhm. Jeder besiegte Pirat bringt dir 10 Ruhm.</p>'+
      '<b>Dir fehlen noch '+missing+' Ruhm.</b></div>';
  }
  return html+list.map((j,i)=>{
    const icon=islandJobs[j.kind]?.icon||(j.kind==='freight'?icons[j.item]:j.kind==='passage'?'ship':'wanted');
    const blocked=j.kind==='freight'&&cargo()+j.amount>capacity();
    return '<div class="offer">'+img(icon)+'<div><b>'+jobTitles[j.kind]+'</b><p>'+jobDescription(j)+'</p>'+
      '<strong>'+jobReward(j)+'</strong>'+(blocked?'<em>Es fehlen '+(cargo()+j.amount-capacity())+' freie Plätze.</em>':'')+
      '</div>'+button('Annehmen','accept-'+i,blocked)+'</div>';
  }).join('');
}
function jobLog(){
  const j=player.contract;
  show('logbook',jobTitles[j.kind],'<h2>'+ports[j.from].name+' · '+jobGoal(j)+'</h2><p>'+jobDescription(j)+'</p>'+
    '<p><b>'+jobReward(j)+'</b></p><div class="stack">'+(j.kind==='bounty'?primary('Suchgebiet ansehen','map'):'')+
    button('Rangaufgaben','story')+'</div>','map');
}
function reputation(){
  const level=rankLevel(),next=ranks[level];
  const info=next?'Noch '+(next[0]-player.fame)+' Ruhm bis zum Rang „'+next[1]+'“.':'Du hast den höchsten Rang erreicht.';
  const list=ranks.map(([n,name],i)=>'<li class="'+(level===i+1?'current':'')+'"><span>'+(i+1)+' · '+name+'<span class="unlock">'+discoveries[i]+'</span></span><b>'+n+'</b></li>').join('');
  show('ranks','Ruhm & Ränge','<h2>'+rankTitle()+' · '+player.fame+' Ruhm</h2><p>'+info+'</p>'+
    '<ol>'+list+'</ol><p>Ab Stufe '+contractLevel+' erhältst du Aufträge. Jede Stufe über 1 bringt 5 % mehr Gold für neue Aufträge. Aktueller Bonus <b>+'+
    Math.max(0,level-1)*5+' %</b>.</p><p>Pirat besiegt +10 · Roter Korsar +60<br>Handelsschiff angegriffen −15 · versenkt zusätzlich −25</p>'+
    '<div class="stack">'+button('Rangaufgaben','story')+primary('Weitersegeln','close')+'</div>','medal');
}
function confirmRaid(s){
  if(target===s)stop();
  const warning=s.raided?'Beim Versenken verlierst du 25 Ruhm.':'Der erste Schuss kostet 15 Ruhm. Beim Versenken verlierst du weitere 25.';
  show('raid','Handelsschiff','<p>Dieses Schiff ist friedlich. Treffer werfen Waren über Bord. '+warning+'</p><div class="spread">'+primary('Verschonen','close')+button('Angreifen','raid-'+s.id)+'</div>','ship');
}

if(['choice','retired'].includes(player.career.stage))homecoming();
else if(!player.introSeen)welcomeScreen();
