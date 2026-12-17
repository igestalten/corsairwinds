const W=1600,H=1080;
const goods=['Kaffee','Rum','Seide','Smaragde'], icons=['coffee','rum','silk','gem'];
// Mittelpunkt, Radien, Name, Flagge, Stückpreise, typische Vorräte und örtliche Anlaufstelle.
const islands=[
  [589,450,98,53,'Port Sol','#e43c29',[32,12,39,155],[21,40,17,2],'Salazar'],
  [1027,573,77,43,'Santa Clara','#2373df',[17,23,48,225],[13,10,3,1],null,'Zum blauen Anker'],
  [312,800,102,67,'Las Palmas','#ffb520',[24,21,24,260],[6,7,16,1],null,'Zur goldenen Palme'],
  [1202,219,92,55,'Bellevue','#af4ee4',[12,27,60,185],[19,4,3,1],null,'Zur Meerjungfrau'],
  [1312,856,94,58,'Porto Verde','#21b274',[26,33,49,115],[27,16,20,4],'Costa'],
  [602,713,82,47],[1066,349,67,38],[481,549,28,17],[855,254,90,54],
  [310,351,55,34],[231,227,71,41],[169,591,46,26],[1352,457,86,63],
  [880,864,82,52],[1087,937,41,20],[518,928,47,37],[1445,624,30,18],
  [543,175,53,28],[408,231,20,13],[1481,285,38,27],[742,765,20,13]
].map(([x,y,w,h,name,color,prices,supply,governor,bar],id)=>({
  x,y,w,h,name,color,prices,supply,governor,bar,id,major:!!governor,
  flagY:y-(governor?55:33),dock:{x:x+12,y:y+h+28}
}));
const ports=islands.filter(i=>i.name);
const sea=surface(W,H), {box:dot,line:stroke,oval:disc,poly:shape}=painter(sea);
const landscapeSeed=20261217;
const rng=randomSeed(landscapeSeed),rnd=n=>Math.floor(rng()*n),pick=a=>a[rnd(a.length)];
const land=new Uint8Array(W*H);
function noise(x,y){
  let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(landscapeSeed,1442695041))|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function field(x,y){
  const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v;
  return (noise(u,v)*(1-a)+noise(u+1,v)*a)*(1-b)+(noise(u,v+1)*(1-a)+noise(u+1,v+1)*a)*b;
}
function water(){
  const data=sea.createImageData(W,H),d=data.data;
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
    const t=Math.floor(field(x/85,y/55)*6+field(x/21,y/9)*3+field(x/6,y/2)*1.6);
    d[k]=6;d[k+1]=65+t*5;d[k+2]=120+t*5;d[k+3]=255;
  }
  sea.putImageData(data,0,0);
  for(let i=0;i<48000;i++){
    const x=rnd(W),y=rnd(H),c=pick(['#03457a52','#36bcdf3a','#0d416c49','#4bc4e033']);
    dot(c,x,y,2+rnd(7));dot(c,x+3,y-1,2+rnd(5));
  }
}
function palm(x,y,h,lean){
  const u=x+lean,v=y-h;
  disc('#62481866',x+3,y,7,2);
  for(let i=0;i<h;i++){
    const a=round(x+lean*i/h-sin(i/h*PI)*2);
    dot('#552e20',a-1,y-i,4);dot(i%4?'#a55521':'#6d381d',a-1,y-i,3);
    if(i%4)dot('#ea9945',a-1,y-i);
  }
  const f=h/21;
  for(let j=0;j<8;j++){
    const dir=j%2?1:-1,w=[14,13,10,9,13,15,7,7][j]*f,dy=[-1,-1,-6,-5,6,6,11,12][j]*f;
    const c=['#064a39','#098137','#249a26','#6abd28','#8ed924','#c1ed39'];
    for(let i=0;i<=w;i++){
      const t=i/w,a=u+dir*i,b=v+t*dy-sin(t*PI)*5*f;
      const len=round(sin(t*PI)*3.2)+1;
      if(rng()<.8)dot(c[0],a,b+1,1,len+1);
      dot(c[1+j%2],a,b,1,len);dot(c[j<4?5:3],a,b,1,1+(i%3===0));
    }
  }
  disc('#71351d',u+1,v+2,2,2);dot('#ed932a',u,v+1,2);
}
function shrub(x,y,r){
  const cs=pick([['#04483c','#077039','#179831','#67be24','#b2da36'],['#054438','#086033','#0a812d','#399f23','#80cb28']]);
  disc(cs[0],x,y,r+1,r*.68);
  for(let j=1;j<=4;j++)for(let i=0;i<8;i++){
    const a=rng()*PI*2,t=r*(1-j*.1);
    disc(cs[j],x+cos(a)*t-j*.46,y+sin(a)*t*.55-j*r*.14,Math.max(1,r*.52-j*.4),Math.max(1,r*.38-j*.3));
  }
}
function rock(x,y,s){
  disc('#07344788',x,y,s+1,s*.38);
  const a=round(s*.65),h=round(s*1.35);
  shape('#393645',x-s,y,x-a,y-s,x,y-h,x+a,y-s,x+s,y,x,y+2);
  shape('#716258',x-s,y,x-a,y-s,x,y-h,x+a,y-s,x+1,y-2);
  shape('#b09474',x-s,y,x-a,y-s,x,y-h,x+1,y-s,x-a,y-1);
  stroke('#efcb86',x-a,y-s,x,y-h);
}
function building(x,y,w,h,tower=false){
  const a=round(w/2),r=x+a,z=y-h;
  disc('#713c2466',x+3,y,w*.8,3);
  dot('#63352c',x-a-1,z,w+2,h+1);dot('#ffe6a0',x-a,z,w,h-1);
  dot('#be7742',x+2,z,a-2,h);dot('#955232',x+3,z,a-4,h);
  dot('#d8a256',x-a,z,w,2);
  for(let j=z+4;j<y-3;j+=6){
    for(let i=x-a+2;i<r-1;i+=4){dot('#72362a',i,j,2,3);dot('#291e29',i,j,2,2)}
  }
  dot('#562b22',x-3,y-5,4,5);dot('#271f27',x-2,y-5,3,5);
  if(tower){
    dot('#8e4529',x-a-2,z-3,w+4,4);dot('#ffdf93',x-a-2,z-4,w+4,4);
    for(let i=x-a-2;i<r+2;i+=5)dot('#ffe6a9',i,z-7,3,4);
    dot('#cc8b4f',x+1,z-3,a+1,3);
  }else{
    shape('#86211d',x-a-3,z+1,x-a+2,z-6,r-3,z-6,r+2,z+2);
    shape('#f14b1e',x-a-2,z,x-a+2,z-7,r-4,z-7,x+2,z);
    for(let i=x-a+3;i<r-4;i+=3)stroke('#ff8430',i,z-6,i-4,z-1);
    dot('#ffc061',x-a+2,z-7,w-5);
  }
}
function village(I){
  const {x,y,id,color,flagY}=I;
  // Ein Wohnhaus, die Schenke mit Vordach und ein kleiner Umschlagplatz.
  disc('#ae702e66',x+2,y+13,26,6);
  building(x-16,y+5,12,10);
  if(id===1)building(x+18,y+3,11,8);
  if(id===2)building(x-22,y+15,11,7);
  const u=x+2;
  building(u,y+13,20,16);
  dot('#653628',u-12,y+4,26,3);
  for(let j=0;j<6;j++){
    const c=j%2?'#fff1c1':color;
    dot(c,u-11+j*4,y+1,4,4);
    dot(c,u-10+j*4,y+5,2);
  }
  for(const d of [-11,12])dot('#6f371f',u+d,y+6,2,9);
  dot('#462027',u+11,y-3,10,2);
  dot('#462027',u+15,y-2,2,8);
  sea.drawImage(art.tavern,u+11,y,11,11);
  for(let j=0;j<3;j++)sea.drawImage(art[icons[[0,1,2,0][id]]],x-8+j*4,y+14+j%2*4,7,7);
  dot(ink,x-10,flagY-1,2,27);dot(honey,x-10,flagY-2,2,2);
}
function portTown(I){
  const {x,y,h,id}=I,dx=x+12,dy=y+h+9;
  for(let i=y+13;i<dy;i++){
    dot('#623528',dx-6,i,15,3);dot(i%3?'#bd6d30':'#754122',dx-6,i,14);
    if(i%3===1)dot('#eca448',dx-6,i,12);
  }
  for(let i=dy-6;i>=y+13;i-=10)for(let d of [-7,6]){
    dot('#4e2d27',dx+d,i-3,3,7);dot('#feb253',dx+d,i-3,3,2);
  }
  if(!I.major){village(I);return}
  for(let i=-2;i<=2;i++)building(x+i*15,y+2+rnd(5),14,11+rnd(7));
  building(x-9,y+6,21,32+id%2*4,true);building(x+12,y+5,14,24);
  building(x+27,y+13,14,14);building(x-28,y+15,16,12);
  building(x-12,y+19,16,12);building(x+4,y+17,18,14,true);
  // Seeseite der Festung
  dot('#633829',x-24,y+18,15,2);
  dot('#ffe397',x-24,y+17,15);
  for(let j=0;j<4;j++)dot('#fff4bb',x-24+j*4,y+14,2,4);
  if(id===4){
    const u=x+18,v=y-10;
    dot('#f8df99',u,v-20,13,31);
    dot('#b97049',u+8,v-20,5,31);
    dot('#964632',u-1,v-21,15,3);
    shape('#bf311c',u-2,v-20,u+6,v-33,u+14,v-20);
    shape('#ff7833',u-2,v-20,u+6,v-33,u+6,v-20);
    dot('#3d2527',u+3,v-15,4,7);dot('#613929',u+4,v-16,2);
    dot('#3d2527',u+10,v-15,2,6);dot('#ffbc4c',u+3,v-11,4,2);
    dot('#914322',u-1,v-6,14,2);dot('#fff3b1',u-1,v-7,14);
    dot('#f9c049',u+6,v-35,1,4);
    building(u+9,y+15,14,12);
  }
  building(x-35,y+19,13,22,true);
  for(let j=0;j<3;j++)sea.drawImage(art.crate,dx-12+j*5,y+20+j%2*4,7,7);
  dot(ink,x-10,y-56,2,25);dot(honey,x-10,y-57,2,2);
}
function island(I){
  const {x,y,w,h,name}=I,ra=Math.ceil(w+52),rb=Math.ceil(h+44);
  const scatter=[];
  for(let j=-rb;j<rb;j++)for(let i=-ra;i<ra;i++){
    const X=x+i,Y=y+j;
    const d=(Math.sqrt((i/w)**2+(j/h)**2)-1)*h+
      (field(X/28,Y/19)-.5)*Math.min(27,h*.6)+(field(X/9,Y/7)-.5)*7+noise(X,Y)*2;
    const t=d+field(X/7,Y/4)*3;
    if(t>28)continue;
    let c=t>23?'#0c95ba66':t>17?'#0ba9c9a8':t>12?'#0dc0cd':t>7?'#16d5d0':t>4?'#54e6d1':t>1?'#98f6df':t>-.7?'#f9ffdf':t>-3?'#e69843':t>-6?'#ffcd61':t>-11?'#ffe18a':t>-13?'#eabe52':t>-15?'#a3bc26':'#69a724';
    dot(c,X,Y);
    if(t<1)land[Y*W+X]=1;
    if(t>2&&rng()<.023)dot('#afffff82',X,Y,1+rnd(4));
    if(t<-4&&rng()<.078)dot(pick(['#fbfcaa99','#ec973893']),X,Y,1+rnd(2));
    if(t<-10 && !(name&&Math.abs(i)<(I.major?38:29)&&j>(I.major?-23:-10)) && rng()<.022)
      scatter.push([X,Y,t]);
  }
  for(const [a,b,t] of scatter){
    if(t>-13&&rng()<.45)rock(a,b,2+rnd(5));else shrub(a,b,4+rnd(8));
  }
  for(const [a,b] of scatter){
    for(let j=0;j<6;j++){
      const u=a+round(noise(a+j*7,b)*12)-7,v=b+round(noise(b-j,a)*8)-7;
      dot(j%2?'#92d326':'#085e2e',u,v,2);dot(j%2?'#daee45':'#085e2e',u+2,v-1);
    }
  }
  for(const [a,b,t] of scatter)if(t<-13&&rng()<.15)palm(a,b,12+rnd(18),rnd(17)-8);
  if(name)portTown(I);
  else if(w<34)palm(x,y+3,18,-6);
  if(w>38){
    palm(x-round(w*.64),y+9,24,-7);
    palm(x+round(w*.59),y+11,21,6);
    palm(x+round(w*.54),y+15,16,-4);
  }
}
water();
islands.forEach(island);
for(const [x,y] of [[747,423],[1082,695],[490,622],[920,309],[676,846],[1207,540],[357,662],[794,171],[833,703],[1510,710]]){
  for(let j=0;j<7;j++){
    const a=x+rnd(32),b=y+rnd(15);
    disc('#17b6be',a,b,9,3);disc('#a0ede4',a,b,7,2);rock(a,b,2+rnd(6));
  }
}
