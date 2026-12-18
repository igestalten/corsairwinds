const $=id=>document.getElementById(id);
const ocean=$('ocean'),ctx=ocean.getContext('2d');
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Beta: Bei inkompatiblen Änderungen die Version im Speicherschlüssel erhöhen.
const testMode=new URLSearchParams(location.search).get('test');
const testCorsairMode=testMode==='corsair';
const seaStoryTestModes=['pearl-start','pearl-hunt','pearl-ending','distress-rescue','distress-cargo','distress-ambush'];
const isLocal=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const seaStoryTestMode=isLocal&&seaStoryTestModes.includes(testMode)?testMode:null;
const saveKey=seaStoryTestMode?'kaperwind.test-sea-stories':testCorsairMode?'kaperwind.test-corsair':'kaperwind.v1';
if(testCorsairMode){
  const cleanUrl=new URL(location.href);
  cleanUrl.searchParams.delete('test');
  history.replaceState(null,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
}
const silkItem=2;
const hulls=[
  {name:'Sloop',stages:[
    {hp:100,cargo:24,speed:64,damage:20},
    {hp:125,cargo:28,speed:66,damage:24},
    {hp:150,cargo:32,speed:68,damage:28},
    {hp:170,cargo:34,speed:70,damage:30}
  ]},
  {name:'Brig',stages:[
    {hp:175,cargo:36,speed:72,damage:30},
    {hp:205,cargo:41,speed:75,damage:35},
    {hp:235,cargo:46,speed:78,damage:40}
  ]},
  {name:'Galleon',stages:[
    {hp:270,cargo:52,speed:82,damage:42},
    {hp:305,cargo:59,speed:85,damage:47},
    {hp:350,cargo:66,speed:88,damage:52}
  ]}
];
function hullStats(shipClass,stage=0){const ship=hulls[clamp(shipClass,0,2)];return ship.stages[clamp(stage,0,ship.stages.length-1)]}
const baseSpeed=64,sailBoost=14;
const shipTypes=[
  {name:'Sloop',price:0,hp:0,cargo:0,speed:0,damage:0},
  {name:'Brig',price:3500,hp:25,cargo:6,speed:4,damage:5},
  {name:'Galleon',price:7000,hp:55,cargo:14,speed:-2,damage:10}
];
function shipStats(type=player.shipType,levels=player.level){
  const t=shipTypes[clamp(type,0,2)];
  return {hp:100+t.hp+levels[3]*40,cargo:24+t.cargo+levels[2]*12,
    speed:baseSpeed+t.speed+levels[1]*sailBoost,damage:20+t.damage+levels[0]*10};
}
function currentHull(){return shipStats()}
function enemyHull(rank=1,{strongest=false}={}){
  let galleonChance=0,brigChance=0;
  if(rank>=7){
    galleonChance=35;
    brigChance=45;
  }else if(rank>=5){
    galleonChance=15;
    brigChance=45;
  }else if(rank>=3){
    galleonChance=5;
    brigChance=20;
  }
  const roll=strongest?0:Math.random()*100;
  const shipClass=roll<galleonChance?2:roll<galleonChance+brigChance?1:0;
  return {shipClass,shipRefit:clamp(Math.floor((rank-1)/2),0,2)};
}
function pirateStrength(type,rank=1,shipClass=0,refit=0,captain=player){
  if(type==='merchant')return 75;
  const damage=shipStats(captain.shipType,captain.level).damage;
  if(type==='boss')return Math.max(570+Math.max(0,rank-7)*120,damage*20);
  // Nur ein Teil des Geschützbonus fließt in die gegnerische Panzerung ein.
  const power=damage-4*captain.level[0];
  const difficulty=5+captain.shipType+shipClass+Math.floor(Math.max(0,rank-1)/2);
  const hp=Math.max(hullStats(shipClass,refit).hp,power*difficulty);
  if(type==='bounty')return Math.round(hp*1.45);
  if(type==='guard')return Math.round(hp*1.7);
  return hp;
}
function newGame(){
  const starter={shipType:0,level:[0,0,0,0]};
  return {...adventureState(),x:800,y:540,face:1,gold:350,goods:[5,0,0,0],portSolSilk:0,hp:100,...starter,
    time:0,career:newCareer(),introSeen:false,kills:0,lastPort:0,sold:0,started:false,
    ships:[[934,448],[432,670],[699,228],[1260,650],[980,812],[328,550],[1360,350],
      [679,628,'merchant'],[524,257,'merchant'],[1225,768,'merchant']].map(([x,y,type='enemy'],id)=>{
        const hull=type==='merchant'?{shipClass:0,shipRefit:0}:enemyHull(1);
        const hp=pirateStrength(type,1,hull.shipClass,hull.shipRefit,starter);
        return {id,x,y,home:{x,y},type,...hull,face:-1,hp,max:hp,cd:.65,respawn:0};
      }),
    loot:[[862,635],[668,322],[1053,772],[423,432],[1454,381],[721,904],[165,747],[992,168]].map(([x,y])=>({x,y,respawn:0}))};
}
function corsairTestSave(){
  const p=newGame();
  p.introSeen=true;p.fame=ranks[ranks.length-1][0];p.gold=10000;p.level=[3,3,3,3];p.shipType=2;p.hp=275;
  p.goods=goods.map(()=>0);p.x=785;p.y=485;p.started=false;p.seaTimer=999;
  Object.assign(p.career,{stage:'boss',sol:true,isles:wilds.map(i=>i.id),silk:12,pirates:4,legend:true,seals:ports.map(i=>i.id)});
  const id=Math.max(...p.ships.map(s=>s.id))+1;
  const hp=1000,home={x:785,y:363};
  p.ships.push({id,type:'boss',...home,home,hp,max:hp,face:1,cd:1.55,respawn:0});
  return p;
}
function loadGame(){
  if(seaStoryTestMode)return newGame();
  if(testCorsairMode){
    localStorage.removeItem(saveKey);
    return corsairTestSave();
  }
  try{
    const p=JSON.parse(localStorage.getItem(saveKey));
    if(Array.isArray(p?.ships)&&Array.isArray(p.loot)&&p.level?.length===4&&
       p.goods?.length===goods.length&&p.markets?.length===ports.length&&
       p.markets.every(stock=>stock?.length===goods.length)&&'hazard' in p){
      p.portSolSilk=clamp(p.portSolSilk??0,0,p.goods[silkItem]);
      p.shipType??=(p.shipProgress>=7?2:p.shipProgress>=4?1:0);
      p.shipType=clamp(Math.floor(p.shipType),0,2);
      p.level=(p.level||[0,0,0,0]).slice(0,4);while(p.level.length<4)p.level.push(0);
      p.level=p.level.map(x=>clamp(Math.floor(x||0),0,3));
      p.hp=Math.min(p.hp,shipStats(p.shipType,p.level).hp);delete p.shipProgress;
      p.ships.forEach(s=>{
        s.shipClass??=0;
        s.shipRefit??=0;
        if(s.type==='guard'&&s.name==='Nachtwache')s.name='Night Watch';
      });
      p.exploration??=explorationState();
      p.exploration.treasureId??=null;
      p.exploration.pieces??=0;
      p.exploration.sites??={};
      p.exploration.relics??=[];
      p.exploration.treasures??=0;
      p.exploration.boughtPiece??=false;
      p.introSeen??=true;
      if(!p.career){
        p.career=newCareer();
        p.career.sol=p.mission>0;
        p.ships=p.ships.filter(s=>s.type!=='boss');
        delete p.mission;
      }
      return p;
    }
  }catch{}
  return newGame();
}
let player=loadGame(),screenMode='',route=[],destination=null,target=null,clock=0,shots=[],effects=[],cool=0,damageTime=0;
const held=new Set();
let saving=true;
if(new URLSearchParams(location.search).get('test')==='gold-7c41'){
  const redeemedKey='kaperwind.redeemed.gold-7c41';
  try{
    if(!player.testGoldRedeemed&&!localStorage.getItem(redeemedKey)){
      const credited={...player,gold:player.gold+50000,testGoldRedeemed:true};
      localStorage.setItem(saveKey,JSON.stringify(credited));
      player=credited;
    }
    localStorage.setItem(redeemedKey,'1');
    const cleanUrl=new URL(location.href);
    cleanUrl.searchParams.delete('test');
    history.replaceState(null,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
  }catch{saving=false}
}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify(player))}catch{saving=false}
}
const capacity=()=>currentHull().cargo+(hasRelic(2)?5:0);
const maxHP=()=>currentHull().hp;
const cargo=()=>player.goods.reduce((a,b)=>a+b,0)+(freight()?.loaded??0);
// Consume Port Sol silk first so it never counts as imported silk.
function removeCargo(item,amount){
  player.goods[item]-=amount;
  if(item!==silkItem)return amount;
  const localSilk=Math.min(amount,player.portSolSilk);
  player.portSolSilk-=localSilk;
  return amount-localSilk;
}
const speed=()=>currentHull().speed;
const closest=(list,from=player)=>list.reduce((a,b)=>!a||dist(from,b)<dist(from,a)?b:a,null);
const nextShipId=()=>1+Math.max(...player.ships.map(s=>s.id));
const hostile=s=>s.type!=='merchant'&&!s.respawn;
const bounds={left:38,top:86,right:W-38,bottom:H-92};
function navigable(x,y){
  if(x<bounds.left||y<bounds.top||x>bounds.right||y>bounds.bottom)return false;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    if(land[round(y+j*6)*W+round(x+i*10)])return false;
  }
  return true;
}
const dockRange=47;
function moor(port){
  stop();
  shots=[];player.hazard=null;
  Object.assign(player,port.dock,{moving:false,lastPort:port.id});
}
// Am Steg muss das Schiff beim Laden frei manövrieren können.
if(!navigable(player.x,player.y)){
  const nearby=ports.find(i=>dist(player,i.dock)<dockRange);
  if(nearby){moor(nearby);save()}
}
function clearPath(a,b){
  const n=Math.ceil(dist(a,b)/2);
  for(let i=1;i<=n;i++)if(!navigable(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true;
}
// Raster-Suche mit anschließender Glättung der Wegpunkte.
function pathTo(a,b){
  if(!navigable(b.x,b.y))return [];
  if(clearPath(a,b))return [b];
  const queue=[a],seen=new Set();
  for(let k=0;k<queue.length;k++){
    const c=queue[k];
    if(dist(c,b)<80&&clearPath(c,b)){
      const path=[b];
      for(let p=c;p!==a;p=p.prev)path.unshift(p);
      const result=[];
      let pos=a;
      while(path.length){
        let i=path.length-1;
        while(i>0&&!clearPath(pos,path[i]))i--;
        pos=path[i];result.push({x:pos.x,y:pos.y});path.splice(0,i+1);
      }
      return result;
    }
    for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const x=c.x+12*u,y=c.y+12*v,key=round(y)*W+round(x);
      if(!seen.has(key)&&clearPath(c,{x,y})){
        queue.push({x,y,prev:c});seen.add(key);
      }
    }
  }
  return [];
}
function stop(){route=[];target=destination=null}
function arrive(place){
  if(place.distress)showDistress(place);
  else if(place.islet)openIsland(place);
  else openPort(place);
}
function sailTo(point,port=null,enemy=null){
  stop();
  if(port&&dist(player,point)<dockRange){arrive(port);return}
  route=pathTo(player,{
    x:clamp(point.x,bounds.left,bounds.right),
    y:clamp(point.y,bounds.top,bounds.bottom)
  });
  if(!route.length){toast('Land ahead. Set a course over open water.');return}
  destination=port;target=enemy;player.started=true;sound('click');
}
function nearestPort(list=ports){
  return list.reduce((a,b)=>dist(player,a.dock)<=dist(player,b.dock)?a:b);
}
function dock(port=nearbyDistress()||nearShore()||nearestPort()){
  if(port.distress)return showDistress(port);
  sailTo(port.dock,port);
}
function move(obj,x,y,ds,onRoute=false){
  const length=Math.hypot(x,y)||1,dx=ds*x/length,dy=ds*y/length;
  const oldX=obj.x,oldY=obj.y;
  // Autopilot folgt dem geprüften Kurs. Bei Handsteuerung gleitet das Schiff am Ufer entlang.
  if(onRoute||navigable(obj.x+dx,obj.y))obj.x+=dx;
  if(onRoute||navigable(obj.x,obj.y+dy))obj.y+=dy;
  obj.moving=obj.x!==oldX||obj.y!==oldY;
  if(Math.abs(dx)>.01)obj.face=Math.sign(dx);
  if(obj.moving&&Math.random()<.58){
    effects.push({x:obj.x-obj.face*(obj===player?21:13),y:obj.y,dx:-dx*13,dy:-dy*13,t:.75,type:'wake'});
  }
}
function steer(dt){
  const p=player;
  p.moving=false;
  const key=(a,b)=>Number(held.has(a)||held.has(b));
  const x=key('d','arrowright')-key('a','arrowleft'),y=key('s','arrowdown')-key('w','arrowup');
  if(x||y){
    p.started=true;stop();
    const step=speed()*dt,unit=Math.hypot(x,y)||1;
    const nextX=p.x+step*x/unit;
    if(x&&nextX<bounds.left){
      if(navigable(bounds.right,p.y)){
        p.x=bounds.right;p.moving=true;p.face=-1;
        toast('You’ve reached the edge of the world!');
      }else move(p,x,y,step);
    }else if(x&&nextX>bounds.right){
      if(navigable(bounds.left,p.y)){
        p.x=bounds.left;p.moving=true;p.face=1;
        toast('You’ve reached the edge of the world!');
      }else move(p,x,y,step);
    }else move(p,x,y,step);
  }else if(target&&dist(p,target)<111&&clearPath(p,target)){
    route=[];fire(target);
  }else if(route.length){
    // Am Rand des Suchgebiets die Verfolgung dem Spieler überlassen.
    if(p.contract?.kind==='bounty'&&dist(route[route.length-1],searchAreas[p.contract.to])<1){
      const pirate=p.ships.find(s=>s.type==='bounty');
      if(pirate&&dist(p,pirate)<130&&clearPath(p,pirate)){
        stop();toast(pirate.name+' spotted! Click the purple sails.');
        return;
      }
    }
    const r=route[0];
    move(p,r.x-p.x,r.y-p.y,Math.min(speed()*dt,dist(p,r)),true);
    if(dist(p,r)<.001){
      route.shift();
      if(!route.length&&destination)arrive(destination);
    }
  }else if(target)route=pathTo(p,{x:target.x,y:target.y});
  if(held.has(' '))fire();
}
function fire(enemy){
  if(cool>0||screenMode)return;
  const inRange=s=>!s.respawn&&dist(player,s)<148&&clearPath(player,s);
  const victim=enemy||closest(player.ships.filter(s=>hostile(s)&&inRange(s)));
  if(!victim){
    if(target?.type==='merchant')return;
    const merchant=closest(player.ships.filter(s=>s.type==='merchant'&&inRange(s)));
    if(merchant)return confirmRaid(merchant);
    cool=.45;toast('No pirate in range.');return;
  }
  player.started=true;
  if(victim.type==='merchant'&&!victim.raided){
    victim.raided=true;
    toast('Merchant ship attacked · '+fameChange(-15));save();
  }
  cool=.72-player.level[0]*.05;
  shoot(player,victim,currentHull().damage);
}
function shoot(a,b,damage,spread=0,offset=0,fixedAngle=null){
  const aim=fixedAngle??Math.atan2(b.y-a.y+5,b.x-a.x);
  const originX=a.x-offset*Math.sin(aim),originY=a.y+offset*Math.cos(aim)-5;
  const dx=b.x-originX,dy=b.y-originY,len=Math.max(1,Math.hypot(dx,dy));
  const angle=aim+spread,v=a===player?280:123;
  shots.push({x:originX,y:originY,dx:v*Math.cos(angle),dy:v*Math.sin(angle),b,damage:b===player?hullDamage(damage):damage,t:1.8});
  burst(originX,originY-1,7);sound('boom');
}
function burst(x,y,n){
  for(let j=0;j<n;j++)effects.push({x,y,dx:Math.random()*65-32,dy:-Math.random()*45,t:.24+Math.random()*.42,type:'spark'});
}
function combat(dt){
  for(const s of shots){
    s.x+=s.dx*dt;s.y+=s.dy*dt;s.t-=dt;
    const b=s.b;
    if(b.respawn||land[round(s.y+5)*W+round(s.x)])s.t=0;
    if(s.t>0&&Math.hypot(b.x-s.x,b.y-5-s.y)<17){
      s.t=0;
      effects.push({x:b.x,y:b.y-26,dx:0,dy:-27,type:'damage',t:.82,value:Math.min(b.hp,s.damage)});
      b.hp=Math.max(0,b.hp-s.damage);burst(s.x,s.y,15);sound('hit');
      if(b===player){
        damageTime=.25;
        if(!b.hp){defeat();return}
      }else if(b.hp===0){
        sink(b);
        if(screenMode)return;
      }else if(b.type==='merchant'&&b.cargoItem==null){
        dropGoods(b,2);
        save();
      }
    }
  }
  shots=shots.filter(s=>s.t>0);
}
function dropGoods(ship,amount){
  ship.cargoItem??=Math.floor(Math.random()*goods.length);
  const old=player.loot.find(l=>l.source===ship.id&&l.item===ship.cargoItem&&dist(l,ship)<34);
  if(old){
    old.amount+=amount;old.expires=player.time+120;
  }else{
    player.loot.push({x:ship.x,y:ship.y,source:ship.id,item:ship.cargoItem,amount,expires:player.time+120});
  }
}
function dropPirateLoot(ship,boss=false){
  if(Math.random()<.45){
    const gold=boss?100+Math.floor(Math.random()*101):15+ship.shipClass*10+Math.floor(Math.random()*26);
    const reward=round(gold*(1+captainGoldBonusPercent(rankLevel())/100));
    player.loot.push({x:ship.x,y:ship.y,item:null,gold:reward});
  }else{
    const emerald=Math.random()<.08;
    const item=emerald?3:Math.floor(Math.random()*3);
    const amount=emerald?1:boss?5+Math.floor(Math.random()*4):2+ship.shipClass+Math.floor(Math.random()*3);
    player.loot.push({x:ship.x,y:ship.y,item,amount});
  }
}
function collectLoot(){
  const p=player;
  for(let i=p.loot.length-1;i>=0;i--){
    const l=p.loot[i];
    if(l.item!=null&&(!l.amount||l.expires<=p.time)){p.loot.splice(i,1);continue}
    if(l.respawn>0||dist(p,l)>34)continue;
    if(l.item==null){
      const gold=l.gold??15;
      if(l.gold!=null)p.loot.splice(i,1);
      else l.respawn=110;
      p.gold+=gold;progress();toast('Salvage recovered! +'+gold+' Gold');
    }else{
      const amount=Math.min(capacity()-cargo(),l.amount);
      if(!amount){
        if(!l.warned){toast('Cargo hold full · '+l.amount+' × '+goods[l.item]+' in the water');l.warned=true}
        continue;
      }
      p.goods[l.item]+=amount;l.amount-=amount;
      if(!l.amount)p.loot.splice(i,1);
      toast('Recovered · '+amount+' × '+goods[l.item]+(l.amount?' · '+l.amount+' left':''));
    }
    sound('coin');save();
  }
}
function sink(ship){
  const boss=ship.type==='boss',merchant=ship.type==='merchant';
  ship.respawn=boss||ship.type==='bounty'||ship.storyShip?-1:46;
  if(ship===target)stop();
  burst(ship.x,ship.y,42);
  if(!merchant){
    player.kills++;
    if(rankLevel()>=5&&!boss)player.career.pirates++;
  }
  let message;
  if(ship.storyShip==='pearl'){
    message=pearlRecovered();
  }else if(ship.type==='guard'){
    message=guardDefeated();
  }else if(ship.type==='bounty'){
    message=finishContract();
  }else if(merchant){
    dropGoods(ship,4+Math.floor(Math.random()*4));
    message='Merchant ship sunk · '+fameChange(-25)+' · Cargo overboard!';
  }else{
    dropPirateLoot(ship,boss);
    message='Pirate defeated · Salvage in the water · '+fameChange(boss?60:10);
    sound('coin');
  }
  if(boss)victory();
  else{progress();toast(message)}
  save();
}
function simulate(dt){
  const p=player;
  clock+=dt;cool-=dt;damageTime-=dt;
  for(const e of effects){e.t-=dt;e.x+=e.dx*dt;e.y+=e.dy*dt}
  effects=effects.filter(e=>e.t>0);
  const oldX=p.x,oldY=p.y;
  steer(dt);
  if(!p.started||screenMode)return;
  const before=p.time;
  p.time+=dt;
  if(Math.floor(before/20)!==Math.floor(p.time/20))updateMarkets();
  checkPassage();
  seaEncounter(dt,oldX,oldY);
  if(screenMode)return;
  updateSeaStories();
  for(const s of p.ships){
    const ambush=s.storyShip==='ambush';
    if(!s.respawn&&hostile(s)){
      const strength=pirateStrength(ambush?'bounty':s.type,rankLevel(),s.shipClass??0,s.shipRefit??0);
      if(strength>s.max||(s.type==='enemy'&&!s.storyShip&&strength<s.max)){
        s.hp=Math.ceil(s.hp*strength/s.max);
        s.max=strength;
      }
    }
    if(s.respawn){
      if(s.respawn>0&&((s.respawn-=dt)<=0)){
        const hull=s.type==='merchant'?{shipClass:0,shipRefit:0}:enemyHull(rankLevel());
        Object.assign(s,hull,s.home,{hp:pirateStrength(s.type,rankLevel(),hull.shipClass,hull.shipRefit),respawn:0,cd:.65,raided:false,cargoItem:null});
        s.max=s.hp;
      }
      continue;
    }
    const d=dist(s,p),boss=s.type==='boss',wanted=ambush||s.type==='bounty'||s.type==='guard',range=boss?165:wanted?150:129;
    const close=hostile(s)&&d<(boss?205:wanted?177:153)&&clearPath(s,p);
    s.moving=false;
    if(close){
      if(d>range*.74)move(s,p.x-s.x,p.y-s.y,dt*(boss?48:wanted?41:35));
      if(d<range&&(s.cd-=dt)<=0){
        const rank=rankLevel();
        const hull=hullStats(s.shipClass??0,s.shipRefit??0);
        const incoming=boss?27+Math.max(0,rank-5)*3:
          Math.round(hull.damage*(wanted?1.05:.75))+Math.max(0,rank-4)*2;
        if(boss){
          const angle=Math.atan2(p.y-s.y+5,p.x-s.x);
          for(const [offset,spread] of [[-13,-PI/36],[0,0],[13,PI/36]])
            shoot(s,p,Math.ceil(incoming*.6),spread,offset,angle);
        }else shoot(s,p,incoming);
        s.cd=boss?1.05:wanted?Math.max(.95,1.42-Math.max(0,rank-5)*.1):
          Math.max(1.05,1.75-Math.max(0,rank-4)*.1);
      }
    }else{
      const k=p.time*.21+s.id*2;
      const x=s.home.x+cos(k)*32,y=s.home.y+sin(k)*19;
      if(Math.hypot(s.x-x,s.y-y)>2)move(s,x-s.x,y-s.y,dt*11);
      s.cd=Math.max(s.cd,.75);
    }
  }
  for(const l of p.loot)if(l.respawn>0)l.respawn=Math.max(0,l.respawn-dt);
  collectLoot();
  combat(dt);
}
let vw,vh,cx,cy,scale;
const waves=Array.from({length:11200},()=>[rnd(W),rnd(H)]);
function resize(){
  const w=ocean.clientWidth,h=ocean.clientHeight;
  scale=clamp(Math.min(w/680,h/354),1.1,4);
  if(w<540&&h>w)scale=Math.max(h/H,w/462);
  vw=ocean.width=Math.min(W,round(w/scale));vh=ocean.height=Math.min(H,round(h/scale));
  ctx.imageSmoothingEnabled=false;
  if(screenMode)draw();
}
window.addEventListener('resize',resize);
resize();
const {box:pixel,line:drawLine,oval:ellipse}=painter(ctx);
const portButtons=ports.map(i=>{
  const btn=document.createElement('button');btn.className='place';
  btn.append(artImage('anchor'),i.name);
  btn.onclick=()=>dock(i);$('labels').append(btn);return btn;
});
function artImage(kind){
  const image=new Image();image.src=art[kind].toDataURL();image.alt='';return image;
}
function drawShip(s){
  const main=s===player,kind=main?'player':s.storyShip==='pearl'?'bounty':s.type;
  const shipClass=main?player.shipType:(s.shipClass??0);
  const size=(main?.84:kind==='boss'?1.04:kind==='guard'?.94:kind==='bounty'?.82:kind==='merchant'?.48:.59)*(1+shipClass*.12);
  const x=round(s.x),y=round(s.y);
  const swell=clock*1.35+(s.id??0)*.71;
  const wake=shipClass===0?size*.72:size;
  ellipse('#04244688',x,y,33*wake,6*wake);
  for(let j=0;j<28;j++){
    let t=(clock*.8+j*.071)%1;
    const a=cos(j*23)*(33+t*10)*wake,b=sin(j*23)*(5+t*4)*wake;
    pixel(t<.42?'#aceff4':'#48badf',x+a,y+b,1+round((1-t)*4));
  }
  ctx.save();
  ctx.translate(x,s.y+sin(swell)*.65);
  ctx.rotate(cos(swell)*.012);
  ctx.scale(s.face,1);
  const shipStage=main?Math.min(2,player.level[3]):Math.min(2,s.shipRefit??0);
  ctx.drawImage(fleet[kind][shipClass][shipStage][Math.floor(clock*6)%4],-round(43*size),-round(74*size),round(86*size),round(78*size));
  ctx.restore();
  if(!main&&(s===target||s.hp<s.max||(hostile(s)&&dist(player,s)<148))){
    pixel(ink,x-17,y+9,35,5);pixel('#fe4836',x-16,y+10,round(33*s.hp/s.max),3);
  }
}
function drawHazard(h){
  const storm=h.kind==='storm';
  if(storm)drawStorm(h);
  else drawKraken(h);
  if(!h.struck){
    for(let i=0;i<60;i++){
      const t=i*PI/30;
      pixel(i%3?'#ffc365':'#ff6238',h.x+cos(t)*strikeRadius,h.y+sin(t)*strikeRadius,3,2);
    }
  }
}
function drawStorm({x,y,age}){
  ctx.save();
  ctx.translate(round(x),round(y));
  ctx.globalAlpha=clamp(Math.min(age*6,(hazardDuration-age)*2),0,1);
  ellipse('#10193066',0,1,62,38);
  for(let i=0;i<52;i++){
    const t=(age*2.7+i*.618)%1;
    const u=(i*37)%95-46,v=sin(i*4.6)*26;
    const a=round(u+17*(1-t)),b=round(-53+t*(53+v));
    if(t<.88)drawLine(i%3?'#90bbeda':'#ddfbff',a,b,a-2,b+6);
    else pixel('#a6eaff',u-2,v,5);
  }
  // Ein heller Einschlag und zwei schwächere Blitze in der Wolke.
  const strike=Math.abs(age-strikeTime)<.14;
  if(strike||Math.abs(age-.58)<.10||Math.abs(age-2.1)<.10){
    const u=strike?0:age<1?-27:29;
    const bolt=[[u+9,-58],[u-5,-31],[u+6,-33],[u-6,strike?0:-14]];
    for(const [width,color] of [[6,'#89bfff88'],[3,'#ffec82'],[1,'#ffffff']]){
      for(let i=1;i<bolt.length;i++){
        const [a,b]=bolt[i-1],[c,d]=bolt[i],off=Math.floor(width/2);
        drawLine(color,a-off,b-off,c-off,d-off,width);
      }
    }
    if(strike)ellipse('#e9fcff',-6,0,9,2);
  }
  ctx.drawImage(art.storm,round(-58-age*4),round(-92+sin(age*4)*2));
  ctx.restore();
}
function drawKraken(k){
  const {x,y,age}=k;
  const phase=age*5;
  for(let i=0;i<60;i++){
    const t=i*PI/30;
    const r=10+i%6*7;
    pixel(i%2?'#bdfaff':'#1fbcc9',x+cos(t+phase)*r,y+sin(t+phase)*r*.49,5,2);
  }
  const h=round(76*clamp(Math.min((age-strikeTime+.5)*2,(hazardDuration-age)*1.8),0,1));
  if(h>0){
    const c=tentacles[Math.floor(phase*2)%8];
    ctx.drawImage(c,0,0,114,h,round(x)-57,round(y)+6-h,114,h);
    for(let i=0;i<17;i++)pixel(i%3?'#c5fbff':'#33dbec',x-48+i*6,y+5+sin(i+phase)*3,8,2);
  }
}
function draw(){
  const offset=clamp((595-vw)*.44,0,59);
  cx=clamp(round(player.x-vw*.5-offset),0,W-vw);cy=clamp(round(player.y-vh*.55),0,H-vh);
  ctx.drawImage(sea.canvas,cx,cy,vw,vh,0,0,vw,vh);
  ctx.save();ctx.translate(-cx,-cy);
  for(let j=0;j<waves.length;j++){
    const [x,y]=waves[j];
    if(x<cx||x>cx+vw||y<cy||y>cy+vh||land[y*W+x])continue;
    const t=(clock*.28+j*.719)%1;
    if(t>.55)continue;
    pixel(t<.3?'#7ce4fb79':'#3cc4ed55',x+t*8,y,round(6*sin(t*5.7)));
    if(j%7===0&&t<.22)pixel('#a2edffab',x+2+t*8,y-1,1,3);
  }
  for(const i of ports){
    const x=i.x-9,y=i.flagY;
    for(let j=0;j<15;j++){
      const v=y+sin(j*.32-clock*5)*j*.1;
      pixel(i.color,x+j,v,1,10);pixel('#ffffff66',x+j,v,1,2);
      if(j===5||j===6)pixel(bone,x+j,v,1,10);
      pixel(bone,x+j,v+4,1,2);
    }
    const btn=portButtons[i.id];
    const near=dist(player,i.dock)<65;
    const screenX=(i.x-cx)/vw;
    btn.hidden=screenX<0||screenX>1;
    const inset=i.id===0?54:69;
    btn.style.left='clamp('+inset+'px, '+screenX*100+'%, calc(100% - '+inset+'px))';
    btn.style.top=((near?i.y-Math.max(i.h,i.major?58:36)-8:i.y+i.h+13)-cy)/vh*100+'%';
    btn.style.transform=near?'translate(-50%,-100%)':'';
  }
  drawShoreLabel();
  for(const l of player.loot)if(!l.respawn){
    const x=l.x,y=l.y+round(sin(clock*2));
    ellipse('#08294c88',x,y,10,3);pixel('#72d6ec',x-12,y,5);pixel('#72d6ec',x+6,y+1,7);
    ctx.drawImage(art.crate,x-8,y-13,16,15);
    if(l.item!=null){
      ellipse('#061d31',x,y-20,9,8);
      ctx.drawImage(art[icons[l.item]],x-7,y-27,14,14);
    }
    const k=round(2+sin(clock*4)*2);pixel(bone,x+8-k,y-14,k*2+1);pixel(bone,x+8,y-14-k,1,k*2+1);
  }
  if(route.length){
    let a=player;
    for(const b of route){
      const n=dist(a,b)/9;
      for(let j=1;j<n;j++)pixel('#ffe596cd',a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n,2,2);
      a=b;
    }
    for(const d of [-1,1])drawLine(honey,a.x-4,a.y+d*4,a.x+4,a.y-d*4,2);
  }
  for(const e of effects)if(e.type==='wake')pixel(e.t<.3?'#4ed5fa77':'#a7f9ff',e.x,e.y+sin(e.t*9+e.x)*4,4,1);
  if(player.hazard)drawHazard(player.hazard);
  const distress=activeDistress();
  const vessels=distress?[...player.ships,player,distress]:[...player.ships,player];
  for(const s of vessels.sort((a,b)=>a.y-b.y)){
    if(s.distress)drawDistress(s);
    else if(!s.respawn)drawShip(s);
  }
  for(const s of player.ships)if(!s.respawn&&(s.type==='bounty'||s.type==='guard'||s.storyShip==='pearl')){
    ctx.font='bold 10px Georgia';ctx.textAlign='center';ctx.lineWidth=3;
    ctx.strokeStyle='#191030';ctx.fillStyle='#ffde9a';
    const top=s.y-(s.type==='guard'?76:66);
    ctx.strokeText(s.name,s.x,top);ctx.fillText(s.name,s.x,top);
  }
  for(const e of effects)if(e.type==='spark')ellipse(e.t>.4?'#ff8b23':e.t>.3?'#ffdc63':'#e0e7dcad',e.x,e.y,2,2);
  for(const e of effects)if(e.type==='damage'){
    ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.lineWidth=3;
    ctx.strokeStyle='#240f23';ctx.fillStyle='#ffecac';
    ctx.strokeText('-'+e.value,e.x,e.y);ctx.fillText('-'+e.value,e.x,e.y);
  }
  for(const s of shots){ellipse('#ff9f3b',s.x,s.y,3,3);ellipse(ink,s.x,s.y,2,2)}
  for(let j=0;j<25;j++){
    const k=j-22;
    const x=k<0?(j*609+clock*12)%W:805+sin(clock*.16)*72+k*13;
    const y=k<0?(j*239+sin(clock*.7+j)*6+280)%H:410+sin(k*5+clock*.6)*5+k*6;
    for(const d of [-1,1]){
      const dy=round(sin(clock*5+j)*2-1);
      drawLine('#263952',x,y+1,x+d*4,y+dy+1);
      drawLine('#fffdeb',x,y,x+d*4,y+dy);
    }
  }
  ctx.restore();
  if(damageTime>0)pixel('#ff331c35',0,0,vw,vh);
}
let last=performance.now(),saved=0;
function frame(now){
  const dt=clamp((now-last)/1000,0,.05);last=now;
  if(!screenMode&&!occasion.open){
    simulate(dt);draw();hud();
    if((saved+=dt)>2){saved=0;save()}
  }
  checkRankChange();
  requestAnimationFrame(frame);
}

