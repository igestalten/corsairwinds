// Pixelwerkstatt – die Grafiken entstehen einmalig beim Laden.
const PI=Math.PI, sin=Math.sin, cos=Math.cos, round=Math.round;
function randomSeed(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function surface(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  return g;
}
function painter(g){
  function box(c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
  function line(c,x,y,u,v,s=1){
    const l=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    for(let i=0;i<=l;i++)box(c,x+(u-x)*i/l,y+(v-y)*i/l,s,s);
  }
  function oval(c,x,y,w,h){
    for(let i=-Math.floor(h);i<=h;i++){
      const n=round(w*Math.sqrt(1-i*i/(h+.25)**2));
      box(c,x-n,y+i,n*2+1);
    }
  }
  function poly(c,...p){
    const ys=p.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const a=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)!=(p[j+1]>y))a.push(round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])));
      }
      a.sort((a,b)=>a-b);
      for(let i=0;i<a.length;i+=2)box(c,a[i],y,a[i+1]-a[i]+1);
    }
  }
  return {box,line,oval,poly};
}
const ink='#1a1622', bone='#fff2c2', honey='#ffba40', shade='#85432a';
function skull(g,x,y,band=false){
  const {box:b,oval:o,line:l}=painter(g);
  for(const d of [-1,1]){
    l(ink,x+d*9-1,y-6,x-d*9-1,y+5,3);
    l(bone,x+d*9,y-5,x-d*9,y+6,2);
    for(const i of [-5,6]){b(bone,x+d*10-1,y+i,4,2);b(bone,x+d*10,y+i-1,2,4)}
  }
  o(ink,x,y,8,7);b(ink,x-5,y+3,11,6);
  o('#dfa66a',x,y,7,6);b('#dfa66a',x-4,y+3,9,5);
  o(bone,x,y-1,6,6);b(bone,x-4,y,8,7);
  for(const d of [-1,1]){o(ink,x+3*d,y+1,2,1.8);b(ink,x+d*2,y+6,1,2)}
  b(ink,x,y+3,1,2);
  if(band){
    o('#b52b23',x,y-5,7,4);b('#f1472f',x-7,y-6,13,3);b('#ff7345',x-4,y-8,8,2);
    b('#bb2521',x-10,y-4,4,4);l('#fa4229',x-9,y-1,x-13,y+1,2);b(honey,x+6,y+3,2,3);
  }
}
function sprite(kind){
  const g=surface(26,24),{box:b,line:l,oval:o,poly:p}=painter(g);
  const gold='#ffd554',white='#ffefb9',brown='#76371e',orange='#d77b21',dark='#101221',steel='#849ab1';
  function coin(x,y){
    o(brown,x,y+1,6,3);o(orange,x,y,6,3);b(gold,x-5,y,2,3);b(brown,x+3,y+1,1,2);
    o(gold,x,y-1,6,2);o('#ed9928',x,y-1,4,1);b(white,x-4,y-2,4);b(white,x-6,y,2);
  }
  switch(kind){
    case 'logo':skull(g,13,12,true);break;
    case 'gold':for(let i=0;i<4;i++)coin(9,18-i*4);coin(17,18);coin(17,14);break;
    case 'crate':
      b(brown,3,3,20,19);b(orange,4,4,18,17);b('#934825',6,7,14,12);
      for(let i=0;i<4;i++)b('#ba6329',7+i*3,7,2,12);
      l(brown,6,17,18,6,3);l('#f9ad46',5,16,18,4,3);b('#ffcf6a',4,4,18,2);b('#ffd073',4,4,2,16);
      b('#f9a547',5,18,17,2);for(let x of [4,20])for(let y of [5,18])b('#714433',x,y,2,2);
      break;
    case 'heart':
      p('#912134',2,6,6,3,10,3,13,6,16,3,20,3,24,7,24,12,13,23,2,12);
      p('#f64737',3,6,6,3,10,3,13,6,16,3,20,3,22,6,22,11,13,20,3,11);
      b('#ff8360',5,6,5,4);b(white,6,6,3,2);break;
    case 'sun':
      for(let i=0;i<8;i++){let x=cos(PI*i/4),y=sin(PI*i/4);l(gold,12+x*9,11+y*9,12+x*11,11+y*11,2)}
      o(orange,13,12,7,7);o(gold,13,11,6,6);o('#fff392',12,10,4,4);break;
    case 'anchor':
      o(gold,13,5,4,4);o(dark,13,5,2,2);b(orange,12,8,3,13);b(white,12,8,2,13);
      b(gold,6,9,15,2);
      for(const d of [-1,1]){
        l(gold,12,20,12+d*8,16,2);l(white,12,19,12+d*8,15);
        p(gold,13+d*11,12,13+d*5,15,13+d*10,19);
      }break;
    case 'map':
      for(let i=0;i<3;i++){
        const x=2+i*7,y=i===1?3:6,v=i===1?3:-3;
        p([white,'#d7984f','#ffdb84'][i],x,y,x+7,y+v,x+7,y+v+16,x,y+16);
      }
      for(let i=0;i<6;i++)b(brown,4+i*2,14+sin(i)*2,1,2);
      l('#c33120',16,8,20,12,2);l('#c33120',16,12,20,8,2);break;
    case 'cannon':
      b(brown,1,16,20,5);b('#ed9631',3,16,17,2);
      l('#333248',3,12,17,5,7);l(steel,3,12,18,5,4);l('#d0e7e9',5,11,18,5);
      l(dark,18,3,22,10,3);l(steel,17,3,21,11,2);l('#e8eff0',17,3,18,5,2);
      o(brown,9,17,6,6);o(orange,9,17,5,5);o(brown,9,17,3,3);b(gold,8,16,3,3);break;
    case 'ship':
      p(orange,1,16,24,16,20,21,6,21);b(gold,3,16,20,2);b(brown,12,2,2,15);
      p(bone,11,3,11,15,2,15);p('#ffdf8a',15,4,23,14,15,14);b('#e94526',12,2,6,3);break;
    case 'coffee':
      o('#d98c4c',10,10,7,8);o('#733623',10,11,6,7);l('#e59650',12,4,8,17,2);
      o('#a3532d',17,15,6,7);o('#673021',17,15,5,6);l('#e59650',15,10,19,19,2);break;
    case 'silk':
      b('#a43e6a',3,5,17,15);b('#e76684',3,5,16,7);b('#ffa093',3,6,16,2);b(gold,9,5,3,15);
      o('#ffae92',19,12,4,7);o('#863051',19,12,2,4);break;
    case 'rum':
      o(brown,13,12,9,10);b(orange,6,4,14,16);b('#ffb844',8,4,3,16);
      for(let y of [6,15]){b('#393444',4,y,18,3);b(steel,5,y,14,2);b(white,8,y,3)}
      o('#f4bf62',13,3,7,2);o(brown,13,3,5,1);break;
    case 'gem':
      p('#157b80',2,10,6,4,20,4,24,10,13,22);
      p('#44eac0',2,10,6,4,20,4,24,10);p('#21b399',8,10,18,10,13,22);p('#baffde',8,10,13,4,18,10);break;
  }
  return g.canvas;
}
const art={};
for(const name of ['logo','gold','crate','heart','sun','anchor','map','cannon','ship','coffee','rum','silk','gem'])art[name]=sprite(name);
function shipSprite(kind,frame,shipClass=0,stage=0){
  const g=surface(86,78),{box:b,line:l,poly:p,oval:o}=painter(g);
  const hostile=kind==='enemy'||kind==='boss'||kind==='bounty'||kind==='guard', distress=kind==='distress',merchant=kind==='merchant'||distress;
  const rope='#392634', wood='#a54b21',tan='#ed9437';
  const hullWidth=[.78,.94,1.1][shipClass],hullHeight=[.82,.96,1.08][shipClass];
  g.translate(43,39);g.scale(hullWidth,hullHeight);g.translate(-43,-39);
  const colors=kind==='guard'?['#09111e','#111b33','#253754','#52708e']:kind==='bounty'?['#481577','#822cce','#a94dec','#df93ff']:hostile?['#711c28','#b32527','#ef4030','#ff7951']:['#91614a','#e3ad6d','#ffdf9a','#fff6cd'];
  if(shipClass===0){
    // Flacher Rumpf, ein Mast mit Gaffelsegel und dreieckigem Vorsegel.
    const [rim,shadow,cloth,light]=colors;
    g.resetTransform();
    l(rope,16,61,44,21);l(rope,44,21,72,59);
    b(ink,43,17,3,49);b(tan,44,17,1,48);
    l(ink,16,31,44,26,2);l(tan,17,31,43,26);
    p(rim,17,33,42,28,42,59,12,57,18,47,19,40);
    p(shadow,19,33,41,29,41,57,15,56,20,45);
    p(cloth,20,34,41,30,41,54,18,54,22,44);
    p(light,22,34,40,30,40,51,21,52,24,44);
    l(rope,12,57,44,59,2);
    p(rim,47,29,70,58,47,61);p(shadow,48,32,68,57,48,59);
    p(cloth,49,35,65,56,49,57);p(light,50,38,61,54,50,55);
    if(distress){
      // Missing sections of canvas, snapped yard and red distress pennant.
      g.globalCompositeOperation='destination-out';
      p(bone,11,45,24,44,21,50,29,53,25,60,10,60);
      p(bone,57,38,72,48,74,60,63,59,61,53,55,49,60,47);
      g.globalCompositeOperation='source-over';
      l(rope,18,40,4,36,2);l(tan,18,39,4,35);
      b(ink,43,9,3,14);b(tan,44,9,1,14);
      const flap=round(sin(frame*PI/2)*2);
      p('#681827',46,9,73,11+flap,67,16+flap,72,20+flap,46,19);
      p('#ff513f',46,10,70,12+flap,65,16+flap,69,18+flap,46,17);
      b(bone,50,12,4,3);
    }
    if(!merchant){
      g.save();g.translate(31,43);g.scale(.67,.67);skull(g,0,0);g.restore();
    }
    for(let i=0;i<15;i++)if(!distress)b(merchant?'#137578':ink,43-i,17+sin(frame*PI/2+i*.4),1,7-(i>11?2:0));
    if(!merchant){o(bone,36,20,2,2);b(ink,35,20,3)}
    l(rope,58,64,74,57,2);l(tan,58,64,74,57);
    p(ink,14,60,26,61,31,64,55,64,70,60,63,69,55,74,25,74,17,70);
    p(wood,16,62,26,63,31,66,55,66,66,63,59,70,53,72,25,72,19,69);
    l(tan,17,62,31,65);b(tan,31,65,25);l(tan,55,65,66,62);
    b('#632d22',22,69,36,2);
    for(let i=0;i<2+stage;i++)b(ink,30+i*7,66,4,3);
    if(stage)b(honey,23,70,34);
    if(stage===2){b(ink,15,58,11,4);b(honey,16,59,9,2)}
    return g.canvas;
  }
  // Heck, Deck und Rumpf
  p(ink,7,52,24,52,30,58,59,58,81,52,70,62,64,71,53,75,20,74,10,67);
  p('#683123',9,55,23,54,30,60,61,60,76,55,64,69,55,72,21,72,12,65);
  p(wood,11,59,25,60,39,65,68,61,63,68,24,69,13,65);
  p(rope,10,58,24,58,30,61,56,62,72,59,66,65,28,66,12,62);
  for(let i=0;i<6;i++){b(ink,27+i*6,63,4,4);b(tan,27+i*6,67,4)}
  b(tan,10,54,14,2);b('#ffe188',10,54,14);b(ink,8,51,17,2);b(honey,9,52,15);
  for(let i=0;i<3;i++){b(ink,11+4*i,56,3,4);b(honey,12+4*i,56,2,3)}
  l(honey,11,61,27,66);l(tan,27,68,62,68);l(tan,62,68,74,57);
  l(rope,58,61,83,49,2);l(tan,58,61,83,49);
  const sideMasts=shipClass===1?[[59,20]]:[[17,18],[59,20]];
  if(shipClass===1)l(rope,7,52,39,9);
  else {l(rope,5,52,18,20);l(rope,18,20,39,9)}
  l(rope,39,10,60,23);l(rope,60,23,82,49);
  for(const [x,y] of [...sideMasts,[39,4]]){
    b(rope,x-1,y,3,60-y);b(tan,x,y,1,60-y);
    l(rope,x,y+7,x-11,58);l(rope,x,y+7,x+12,58);
    b(ink,x-4,y+7,9,3);b(honey,x-3,y+8,7);
  }
  function sail(x,y,w,h){
    const [a,d,c,f]=colors;
    l(rope,x-2,y,x+w+2,y-2,2);
    for(let j=0;j<h;j++){
      const t=j/h,k=round(sin(t*PI)*w*.15),z=x+k-round(2*t);
      const n=w+round(t*3);
      b(a,z-1,y+j,n+2);b(d,z,y+j,n);
      if(t<.88)b(c,z+2,y+j,n-3);
      if(t<.68)b(f,z+4,y+j,n-7);
      if(t>.55)b(d,z+2,y+j,1);
      if(t<.6)b(c,z+n-6,y+j);
    }
    l(rope,x-3,y+h,x+w+2,y+h-1);
  }
  p(colors[1],65,31,79,49,66,54);p(colors[3],66,34,77,48,68,51);
  sail(50,31,14,11);sail(49,44,17,11);
  if(shipClass===2){sail(8,29,15,10);sail(7,41,17,10)}
  sail(29,15,19,13);sail(26,31,25,24);
  if(!merchant){
    const emblem=hostile?'#fff1c8':'#352334';
    o(emblem,41,41,6,5);b(emblem,38,44,7,4);
    for(let j of [-3,2])b(colors[3],41+j,40,2,3);
    b(colors[3],41,43,1,2);
    for(let d of [-1,1]){l(emblem,41+d*8,45,41-d*8,51,2);b(emblem,41+d*8,50,2,3)}
  }
  for(let i=0;i<18;i++){
    const y=round(3+sin(i*.33+frame*PI/2));
    b(merchant?'#137578':ink,38-i,y,1,9-(i>13?round((i-13)/2):0));
  }
  if(!merchant){o(bone,30,6,2,2);b(ink,29,6,3);b(bone,29,8,3)}
  for(const [x,y] of sideMasts){b('#b71e26',x-10,y,11,4);b('#ff4933',x-7,y,8,2);b(honey,x,y-1,2,2)}
  // Ausbau zeigt sich an Kanonenpforten, verstärktem Deck und zusätzlicher Takelage.
  for(let i=0;i<2+stage*2;i++){
    const x=25+i*7;
    b('#251b24',x,63,3,3);b(stage>0?colors[3]:tan,x+1,63,1,1);
  }
  if(stage>0){
    p('#543224',9,55,18,55,18,59,10,59);p(tan,10,55,17,55,17,57,10,57);
    b(colors[2],38,5,4,2);b(colors[3],39,4,2,1);
  }
  if(stage>1){
    p('#543224',8,52,21,52,20,56,9,56);p(colors[2],9,52,20,52,19,54,10,54);
    if(shipClass===2){b(colors[3],15,17,2,5);b(colors[2],17,17,5,3);b(colors[3],17,20,4,2);
    l(honey,18,20,18,25)}
  }
  return g.canvas;
}
const fleet={};
for(const type of ['player','enemy','merchant','boss','bounty','guard'])
  fleet[type]=[0,1,2].map(shipClass=>[0,1,2].map(stage=>[0,1,2,3].map(frame=>shipSprite(type,frame,shipClass,stage))));
const distressFleet=[0,1,2,3].map(frame=>shipSprite('distress',frame));
function portrait(){
  const g=surface(44,44),{box:b,line:l,oval:o,poly:p}=painter(g);
  const skin='#e99150',light='#ffca79',red='#cc3222',hair='#55241e';
  b('#126881',0,0,44,44);o('#34a8b1',21,24,20,20);
  o(ink,22,44,23,11);o('#b82a1a',22,45,20,11);
  p(honey,6,30,18,37,29,37,38,30,34,44,12,44);
  p('#5f151d',7,32,21,41,38,32,33,44,11,44);
  o(ink,21,25,15,14);o(hair,21,24,14,14);o(ink,24,32,10,9);
  o(skin,24,21,10,12);o(light,26,21,8,9);o(skin,13,24,3,3);
  o(honey,12,28,2,2);b(hair,12,27,1,2);
  o(ink,19,22,5,4);l(ink,20,22,32,14,2);b(ink,28,20,5,2);b(ink,29,22,2,2);
  b(skin,25,22,2,5);b('#bb5231',25,26,4,2);
  o(hair,22,29,4,2);o(hair,30,29,4,2);b(bone,23,31,8,1);b(bone,25,32,5);
  b(hair,22,35,7,3);b('#883c1e',24,35,3,2);
  o(red,23,15,14,4);l(red,12,15,5,26,3);
  p(ink,1,9,10,11,14,4,22,1,30,3,35,11,43,9,37,17,7,18);
  l(honey,2,10,7,16,2);l(honey,42,10,37,16,2);l(honey,8,17,37,16);
  l('#754226',13,9,17,5);l('#754226',17,5,23,3);
  o(bone,23,9,4,3);b(bone,21,11,5,3);b(ink,21,9,2,2);b(ink,25,9,2,2);
  return g.canvas;
}
art.captain=portrait();
function compass(){
  const g=surface(68,68),{box:b,oval:o,poly:p}=painter(g);
  o('#071528aa',34,35,26,26);o('#613c21',34,34,26,26);o(honey,34,34,25,25);o('#091f36',34,34,24,24);o('#c1843e',34,34,22,22);o('#113551',34,34,21,21);
  for(let i=0;i<32;i++){
    const x=cos(i*PI/16),y=sin(i*PI/16);
    b('#fdda86',34+22*x,34+22*y);
    if(!(i%2))b('#cca76a',34+21*x,34+21*y);
  }
  for(let i=0;i<4;i++){
    g.translate(34,34);g.rotate(PI/2);g.translate(-34,-34);
    p('#cc8e43',34,34,47,21,39,34);p('#ffdf84',34,34,47,21,34,29);
  }
  for(let i=0;i<4;i++){
    g.translate(34,34);g.rotate(PI/2);g.translate(-34,-34);
    p('#492b20',34,4,41,34,27,34);p(i===3?'#ff5740':bone,34,5,34,34,28,34);
    p(i===3?'#bb2824':'#d18b36',34,5,40,34,34,34);
  }
  o(ink,34,34,5,5);o(honey,34,34,4,4);o('#a64221',34,34,2,2);b(bone,33,32,2,2);
  return g.canvas;
}
art.compass=compass();
function medal(){
  const g=surface(26,26),{box:b,oval:o,poly:p}=painter(g);
  p('#b63027',6,11,13,13,9,26,6,22,2,23);
  p('#f14b30',19,11,13,13,17,26,20,22,24,23);
  o('#8d4919',13,10,10,10);o('#ffcb48',13,9,9,9);o('#af571d',13,9,7,7);
  p('#fff4ab',13,2,15,7,20,7,16,11,17,16,13,13,9,16,10,11,6,7,11,7);
  b('#fff8d8',7,2,4);b('#ff9931',12,10,3,2);
  return g.canvas;
}
art.medal=medal();
function governorPortrait(){
  const g=surface(48,48),{box:b,oval:o,line:l,poly:p}=painter(g);
  b('#763744',0,0,48,48);o('#ac5544',24,23,22,22);
  o(ink,24,47,24,13);o('#204374',24,47,23,11);
  for(const d of [-1,1]){
    o(honey,24+17*d,39,6,3);b('#fff3a1',21+17*d,37,6,2);
    for(let i=0;i<5;i++)b('#dc8f27',20+17*d+2*i,41,1,4);
    l(honey,23+11*d,34,23+5*d,47,2);
  }
  b('#e1c399',19,31,10,14);b(bone,21,32,6,10);b('#fff9dc',20,39,8);
  o('#cc6941',24,24,12,12);o('#ffb86b',24,24,10,11);
  for(const d of [-1,1]){
    for(let j=0;j<3;j++){
      o('#b99778',24+d*(11+j),20+j*6,5,5);o(bone,24+d*(11+j),19+j*6,4,4);
      b('#f0c383',23+d*(11+j),18+j*6,2,2);
    }
    b('#603927',22+d*5,21,5,2);b(ink,23+d*5,24,2,2);
    o(bone,24+4*d,30,4,2);b('#fff9dc',23+7*d,28,2,2);
  }
  b('#bd5730',22,27,4,2);
  p('#111f3d',1,9,9,12,16,3,31,3,39,12,47,9,39,20,8,20);
  l(honey,2,10,8,18,2);l(honey,45,10,39,18,2);b(honey,8,18,32,2);
  o(honey,24,11,4,4);o('#e54621',24,11,2,2);
  l(bone,34,8,39,1,3);l('#fff2bc',36,10,45,4,2);
  return g.canvas;
}
art.governor=governorPortrait();
art.wanted=fleet.bounty[0][0][1];
function krakenSprite(phase){
  const g=surface(114,76),{box:b,oval:o,line:l}=painter(g);
  const dark='#29132c',shadow='#70203e',red='#c23146',pink='#ff725c';
  function arm(x,y,dx,height){
    const path=[];
    for(let i=0;i<=height;i++){
      const t=i/height;
      const a=x+dx*(sin(t*4.3)*10+sin(phase+t*4)*5+10*t);
      const h=y-i+4*sin(phase)*t;
      path.push([a,h,round(7-5.8*t)]);
    }
    for(const [a,h,r] of path)o(dark,a,h,r+1,r+1);
    for(const [a,h,r] of path){o(shadow,a,h,r,r);o(red,a-dx*r*.35,h,r*.65,r*.75)}
    path.forEach(([a,h,r],i)=>{if(i%5===0)o('#ffac78',a+dx*r*.6,h,1.5,1.5)});
    for(const [a,h,r] of path)b(pink,a-dx*(r-1),h);
  }
  for(const d of [-1,1]){
    arm(57+d*32,65,d,42+7*d);arm(57+d*17,57,d,47-4*d);
  }
  o(dark,57,41,24,27);o(shadow,57,41,22,26);o(red,55,37,19,21);
  o('#ed514d',53,30,15,13);o(pink,49,26,7,6);
  for(const d of [-1,1]){
    const x=57+d*11;
    o(dark,x,45,10,9);o('#ff9c14',x,45,8,7);o('#ffed5f',x,44,6,6);
    o(ink,x-d*2,45,2,6);b(bone,x-d*2,42,2,2);
    l(dark,57+d*2,44,57+d*20,34,3);l(red,57+d*2,41,57+d*20,31,3);
    arm(57+d*19,67,d,16+d*3);
  }
  o(ink,57,60,10,6);
  for(let i=0;i<4;i++)b(bone,50+i*4,55,3,4);
  return g.canvas;
}
const tentacles=Array.from({length:8},(_,i)=>krakenSprite(i*PI/4));
function tavernSign(){
  const g=surface(36,36),{box:b,oval:o,line:l}=painter(g);
  o('#42202b',18,18,17,17);o('#df9e48',18,18,16,16);o('#653529',18,18,14,14);
  for(let j=0;j<4;j++)b('#84462b',8+j*6,10,2,17);
  o('#ffbe43',24,20,6,6);o('#683329',24,20,4,4);
  b(ink,8,12,17,17);b('#d46a17',9,12,14,16);b('#ffbc28',10,13,10,15);
  b('#fff67f',11,14,2,11);b('#fff7ca',9,26,14,2);
  for(const [x,y,r] of [[11,12,4],[16,10,5],[21,12,4]])o(bone,x,y,r,r);
  b(bone,18,12,3,7);b('#fff',13,8,5,2);
  l('#ffec93',5,9,10,4);
  return g.canvas;
}
art.tavern=tavernSign();

// Separate Wolkenbänke für die vorbeiziehende Gewitterfront.
function stormCloud(){
  const g=surface(128,55),{oval:o,box:b}=painter(g);
  const lobes=[[18,36,14],[33,28,17],[53,24,22],[74,28,17],[92,26,15],[108,36,14],[62,37,17],[86,38,12],[39,39,12]];
  for(const [x,y,r] of lobes)o('#122039',x,y,r+2,r*.81+2);
  for(const [x,y,r] of lobes){
    o('#b4cbe0',x,y-2,r,r*.79);
    o('#7287ac',x-1,y,r,r*.79);
    o('#465783',x-2,y+3,r-1,r*.69);
    o('#283758',x-2,y+6,r-3,r*.56);
  }
  for(const [x,y,r] of [[31,39,10],[47,34,13],[60,37,12],[75,32,14],[92,37,13]]){
    o('#48547b',x,y,r,r*.78);o('#253252',x,y+3,r,r*.76);
    o('#162643',x-1,y+6,r-2,r*.5);
  }
  for(let i=0;i<6;i++)b('#253252',i*15+13,45+i%3,14,2);
  return g.canvas;
}
art.storm=stormCloud();

// Hafenpanorama für den Stapellauf.
function launchScene(){
  const g=surface(320,144),{box:b,line:l,oval:o,poly:p}=painter(g);
  const rand=randomSeed(875);
  const sky=['#263777','#4e79ae','#70bebf','#ffca83','#fff0ad'];
  const seaColors=['#409ca8','#217792','#17517b','#112d53'];
  [0,19,43,64,78].forEach((y,i)=>b(sky[i],0,y,320,92-y));
  const sun=78;
  o(sky[4],sun,66,26,26);o('#fffad3',sun,66,21,21);
  for(let i=0;i<34;i++){
    const x=rand()*320,y=rand()*68,w=6+rand()*32;
    o(sky[Math.floor(y/24)],x,y,w,1+rand()*4);b(sky[3],x-w,y+3,w*1.6);
  }
  for(let x=0;x<320;x++){
    const y=round(81+sin(x*.06)*5+sin(x*.15)*3+rand()*2);
    b('#995069',x,y,1,93-y);
  }
  for(let i=0;i<30;i++){
    const x=i<15?i*6:222+i*3,y=68+rand()*18;
    b('#412e4a',x,y,12,93-y);p('#241f3d',x-2,y,x+5,y-6,x+13,y);
    for(let j=0;j<3;j++)b(honey,x+2+j*3,y+2,1,3);
  }
  p('#1b1b38',21,92,26,51,34,51,39,92);b('#ffe691',26,44,8,7);
  b(ink,23,50,14,2);p(ink,22,44,30,36,38,44);
  b('#1c203c',0,89,320,4);
  for(let i=0;i<4;i++)b(seaColors[i],0,93+i*13,320,13);
  for(let i=0;i<510;i++){
    const x=rand()*320,y=rand()*51;
    b(Math.abs(x-sun)<rand()*(15+y*.6)?sky[3]:seaColors[Math.floor(rand()*4)],x,93+y,2+rand()*11);
  }
  for(let i=0;i<7;i++){
    const x=98+i*9,y=27+sin(i)*7;
    l(ink,x-3,y,x,y+2);l(ink,x,y+2,x+3,y-1);
  }
  const w=[78,108,132][player.shipType],h=round(w*.9),x=172;
  o('#10273e',x,118,w*.4,3);
  g.drawImage(fleet.player[player.shipType][Math.min(2,player.level[3])][1],x-w/2,123-h,w,h);
  for(let i=0;i<32;i++)b('#b2ece3',x+(rand()-.5)*w,118+rand()*5,rand()*8+1);
  for(const left of [true,false]){
    g.save();if(!left){g.translate(320,0);g.scale(-1,1)}
    p('#15152c',0,105,66,144,0,144);
    for(let i=0;i<5;i++){b('#17172d',i*13,98+i*8,7,48);b('#965037',i*13,98+i*8,7,2)}
    l('#231b2e',0,99,65,139,3);g.restore();
  }

    for(const [a,y] of [[56,30],[273,38],[197,24]]){
      for(let j=0;j<16;j++){
        const t=j*PI/8,r=9+rand()*12;
        l(j%2?bone:honey,a+cos(t)*6,y+sin(t)*6,a+cos(t)*r,y+sin(t)*r);
        b(bone,a+cos(t)*(r+3),y+sin(t)*(r+3),2,2);
      }
    }

    for(let i=0;i<3;i++){const a=i*24;b(ink,a,116-i*5,25,30);o(ink,a+11,111-i*5,9,10);l(ink,a+20,122-i*5,a+29,103-i*5,4)}
  return g.canvas.toDataURL();
}
