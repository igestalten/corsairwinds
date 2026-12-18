function atlasIcons(){
  const palm=surface(32,32),{oval:o,line:l,box:b}=painter(palm);
  o('#1abcbe',16,27,15,3);o('#ffe295',16,25,11,3);
  l('#7f3622',9,23,14,9,4);l('#ec9743',9,23,14,9,2);
  for(const [dx,dy] of [[-13,2],[13,3],[-9,-5],[9,-4],[-5,8],[6,9]]){
    for(let i=0;i<11;i++){
      const t=i/10,x=15+dx*t,y=10+dy*t-sin(PI*t)*4;
      b('#158744',x,y,3,4);b('#a7dd36',x,y-1,2,2);
    }
  }
  o('#844123',15,12,2,2);art.palm=palm.canvas;
  const g=surface(32,32),{box:box,oval:oval}=painter(g);
  box(ink,2,10,28,18);box('#9b471b',4,10,24,16);
  box('#e38526',4,8,24,6);box(honey,5,7,22,2);
  for(const x of [6,23]){box(honey,x,8,3,18);box(bone,x,8,1,16)}
  box(ink,3,15,26,2);box(honey,13,14,6,7);box(ink,15,16,2,3);
  for(const x of [7,20,27]){box(bone,x,1+x%4,1,5);box(bone,x-2,3+x%4,5)}
  art.chest=g.canvas;
}
atlasIcons();
function drawCoast(i){
  const c=$('coastline'),g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  const scale=Math.min(2.1,116/(i.h*2+65));
  g.drawImage(sea.canvas,round(i.x-150/scale),round(i.y-58/scale-9),round(300/scale),round(116/scale),0,0,300,116);
  const j=missionAshore(i),s=player.exploration.sites[i.id];
  const kind=j?.kind==='voyage'?(j.stage==='out'?'ruins':'raid'):j?.kind||(!s?.until&&s?.kind);
  if(!isPearlReturn(i))drawLandmark(g,kind);
  g.drawImage(fleet.player[player.shipType][Math.min(2,player.level[3])][0],232,58,50,45);
}
function drawLandmark(g,kind){
  if(!kind||kind==='beach')return;
  const {box:b,oval:o,line:l,poly:p}=painter(g);
  o('#3f5426',151,73,18,4);
  if(kind==='raid'){
    b(ink,136,35,4,39);b(honey,137,35,1,39);
    b(ink,139,36,32,21);b('#392941',142,36,28,2);
    skull(g,155,46);
  }else if(kind==='ruins'){
    for(let n=0;n<4;n++){
      const x=131+n*5,y=69-n*6,w=39-n*10;
      b('#41474a',x,y,w,6);b('#b59364',x,y,w,3);b('#f1d78e',x,y,w-6,1);
      b('#777d45',x+3,y,4,4);
    }
    b('#393132',146,55,9,18);b(honey,149,58,3,7);
    for(let n=0;n<4;n++)b('#efcd89',145-n,66+n*2,11+2*n);
  }else if(kind==='rescue'){
    b(shade,139,44,3,30);p(bone,141,44,163,50,141,56);
    for(const d of [-1,1])l('#bc3520',146,50+3*d,152,50-3*d,2);
    l(shade,149,73,165,69,3);l(shade,150,69,164,73,3);
    p('#ee4316',150,70,153,59,157,63,160,52,164,70);
    p('#ffe75a',153,70,158,62,161,70);
    o('#efe4cb',156,50,3,2);o(bone,162,43,4,3);
  }else{
    b(shade,136,57,28,17);b('#dc9144',138,59,22,13);b(ink,147,61,8,13);
    p(ink,130,60,150,41,170,60);
    p(kind==='hut'?honey:'#c63d2a',133,58,150,43,167,58);
    l(bone,134,56,149,43,2);
    if(kind==='smugglers')g.drawImage(art.crate,155,60,20,18);
  }
}
function atlasTabs(active){
  return '<div class="tabs atlas">'+[['map','Ports'],['islands','Islands'],['treasure','Treasure Map · '+player.exploration.pieces+'/4']]
    .map(([id,label])=>button(label,id,false,id===active?'active':'')).join('')+'</div>';
}
function nearShore(){
  const island=closest(wilds.filter(i=>Math.hypot((player.x-i.x)/(i.w+39),(player.y-i.y)/(i.h+39))<=1));
  if(island&&dist(player,nearestPort().dock)<dockRange)return null;
  return island;
}
function islandAt(a,pad=4){
  return wilds.find(i=>Math.hypot((a.x-i.x)/(i.w+pad),(a.y-i.y)/(i.h+pad))<=1);
}
function islandPins(){
  return wilds.map((i,n)=>{
    const x=clamp(i.x/W*100,10,90);
    const y=(i.y-i.h-28)/H*100;
    return '<button class="islePin" style="left:'+x+'%;top:'+y+'%" data-action="land-'+i.id+'" aria-label="'+i.name+'">'+
      '<span>'+i.name+'</span><b>'+(n+1)+'</b></button>';
  }).join('');
}
function islandIndex(){
  return '<div class="isleIndex">'+wilds.map((i,n)=>button('<b>'+(n+1)+'</b> '+i.name,'land-'+i.id)).join('')+'</div>';
}
function treasureView(){
  const e=player.exploration;
  let info='Search ruins and huts, talk to strangers in taverns, or hunt bounties. Island contracts can also earn you map pieces.';
  if(e.pieces===4)info='Match the coastline to the sea chart. Go ashore on the right island and dig for treasure.';
  else if(rankLevel()<3)info='You can find map pieces from rank 3 (Boatswain).';
  const equipment=e.relics.map(n=>'<div class="shore">'+img(relics[n][2])+'<div><b>'+relics[n][0]+'</b><p>'+relics[n][1]+'</p></div></div>').join('');
  show('treasure','Treasure Map',atlasTabs('treasure')+
    '<canvas id="parchment" width="360" height="200" aria-label="Treasure map in four pieces"></canvas>'+
    '<p>'+info+'</p><div class="spread"><small>Treasures recovered · '+e.treasures+'</small>'+
    (ashore?button('To the Beach','shore'):button('Keep Sailing','close'))+'</div>'+equipment,'chest');
  drawParchment(e);
}
function drawParchment(e){
  const g=$('parchment').getContext('2d'),{box:b,line:l,oval:o}=painter(g);
  const brown='#70431f',ochre='#a06830',red='#af321b',rand=randomSeed(4738);
  const parchment=g.createRadialGradient(170,95,24,180,90,197);
  parchment.addColorStop(0,'#ffecb3');parchment.addColorStop(.8,'#e9b964');parchment.addColorStop(1,'#b9753c');
  g.fillStyle=parchment;g.fillRect(0,0,360,200);
  for(let n=0;n<2500;n++)b(n%2?'#b2652333':'#ffeba955',rand()*360,rand()*200,1+rand()*2);
  for(let x=14;x<355;x+=33)l('#6a43212b',x,0,x,200);
  for(let y=10;y<196;y+=30)l('#6a43212b',0,y,360,y);
  // Die Kontur wird direkt aus demselben Landraster wie die Seekarte abgezeichnet.
  if(e.pieces){
    const i=islands[e.treasureId],z=Math.min(117/(i.w+6),69/(i.h+7));
    const shore=(u,v)=>land[(i.y+round((v-100)/z))*W+i.x+round((u-180)/z)];
    for(let y=9;y<192;y++)for(let x=36;x<326;x++){
      const inside=shore(x,y);
      if(!inside&&(x+y)%4)continue;
      let c=null;
      for(const r of [2,6,11]){
        if(shore(x-r,y)!==inside||shore(x+r,y)!==inside||shore(x,y-r)!==inside||shore(x,y+r)!==inside){
          c=inside?(r===2?brown:r===6?'#bd8743':'#e5bf74'):'#c59a55';break;
        }
      }
      if(inside||c)b(c||(rand()<.11?'#c2984f':'#e3bf76'),x,y);
    }
    for(let n=0;n<21;n++){
      const x=round(84+rand()*193),y=round(51+rand()*96);
      if(!shore(x,y)||!shore(x,y-14))continue;
      if(n%2){
        l(brown,x-6,y,x,y-9);l(brown,x,y-9,x+7,y);l(ochre,x,y-6,x+4,y);
      }else{
        l(brown,x,y,x+2,y-9);for(let d=-1;d<=1;d+=2){l(brown,x+2,y-9,x+2+d*6,y-6);l(brown,x+2,y-9,x+2+d*4,y-12)}
      }
    }
    for(let n=0;n<28;n++){
      const x=53+n*5,y=145+sin(n*.31)*18-n*1.1;
      l(red,x,y,x+2,y+cos(n*.31)*2,2);
    }
    if(e.pieces===4){
      for(const d of [-1,1]){l('#ffe9a8',177,122+d*11,199,122-d*11,6);l(red,178,123+d*11,200,123-d*11,4)}
    }
  }
  for(const r of [19,21])for(let n=0;n<135;n++)b(brown,314+r*cos(n*.047),43+r*sin(n*.047));
  for(let n=0;n<8;n++){
    const a=PI*n/4,r=n%2?14:24;
    l(brown,314,43,314+cos(a)*r,43+sin(a)*r,2);
  }
  o(ochre,315,44,4,4);
  g.fillStyle=brown;g.textAlign='center';g.font='bold 11px Georgia';g.fillText('N',315,16);
  const sheet=g.getImageData(0,0,360,200),d=sheet.data;
  for(let y=0;y<200;y++)for(let x=0;x<360;x++){
    const u=x-180+round(sin(y*.16)*2+sin(y*.35)*2);
    const v=y-100+round(sin(x*.22)*2+sin(x*.48));
    const quadrant=(u>=0?1:0)+(v>=0?2:0);
    const edge=Math.min(x,359-x,y,199-y)-round(2+rand()*3+sin((x+y)*.29));
    const k=(y*360+x)*4;
    if(edge<=0||Math.abs(u)<1||Math.abs(v)<1){d[k+3]=0;continue}
    if(quadrant>=e.pieces){
      d[k]=38;d[k+1]=57;d[k+2]=72;d[k+3]=180;
    }else if(edge<3||Math.abs(u)<3||Math.abs(v)<3){
      d[k]*=.75;d[k+1]*=.68;d[k+2]*=.6;
    }
  }
  g.putImageData(sheet,0,0);
  g.font='bold 24px Georgia';g.fillStyle='#8095a5';
  for(let n=e.pieces;n<4;n++)g.fillText('?',90+180*(n%2),59+100*Math.floor(n/2));
}

let hoveredIsland=null;
function drawShoreLabel(){
  const near=nearShore(),i=hoveredIsland||near;
  setText('dockText',nearbyDistress()?'Board':near?'Go Ashore':'Dock');
  if(!i)return;
  ctx.font='bold 11px Georgia';ctx.textAlign='center';ctx.lineWidth=3;
  const x=clamp(i.x,cx+53,cx+vw-53),y=Math.max(cy+18,i.y-i.h-25);
  ctx.strokeStyle='#071c2b';ctx.fillStyle=bone;
  ctx.strokeText(i.name,x,y);ctx.fillText(i.name,x,y);
}
