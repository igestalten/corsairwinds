// Rangaufgaben laufen neben dem Auftrag aus Hafen oder Insel.
function newCareer(){
  return {sol:false,isles:[],silk:0,pirates:0,legend:false,seals:[],stage:'tasks'};
}
function recordVisit(list,place){
  if(!list.includes(place.id))list.push(place.id);
}
const trials=[
  {
    title:'Erste Fahrt',done:c=>c.sol&&player.sold>=5&&player.level.some(Boolean),
    goal:c=>!c.sol?'Lege in Port Sol an.':player.sold<5?'Verkaufe Waren · '+player.sold+'/5':'Rüste dein Schiff aus.',
    detail:()=>'Lege in Port Sol an, verkaufe insgesamt fünf Waren und kaufe eine Verbesserung in einer Werft.'
  },
  {
    title:'Ein guter Ruf',done:()=>player.completed>=2,
    goal:()=>'Erfülle Aufträge · '+player.completed+'/2',
    detail:()=>'Die Hafenmeister suchen verlässliche Kapitäne. Erledige zwei Aufträge aus der Bar, vom Gouverneur oder von einer Insel.'
  },
  {
    title:'Weiße Flecken',done:c=>c.isles.length>=3,
    goal:c=>'Erkunde Inseln · '+c.isles.length+'/3',
    detail:c=>'Gehe auf drei verschiedenen kleinen Inseln an Land.'+(c.isles.length?' Bereits besucht: '+c.isles.map(id=>islands[id].name).join(', ')+'.':'')
  },
  {
    title:'Seide für die Flotte',done:c=>c.silk>=12,
    goal:c=>'Seide in Port Sol verkaufen · '+c.silk+'/12',
    detail:()=>'Die Flotte braucht neue Signalflaggen. Verkaufe zwölf Ballen Seide auf dem Markt von Port Sol. Du kannst sie in mehreren Fahrten liefern.'
  },
  {
    title:'Freie Handelswege',done:c=>c.pirates>=4,
    goal:c=>'Besiege Piraten · '+c.pirates+'/4',
    detail:()=>'Befreie die Handelswege von vier Piratenschiffen. Gesuchte Piraten und die Nachtwache zählen mit.'
  },
  {
    title:'Gold der Tiefe',done:c=>c.legend,
    goal:()=>'Hebe einen legendären Schatz.',
    detail:()=>'Setze vier Kartenstücke zusammen und grabe auf der richtigen Insel. Ab dem Rang Kommodore ist jeder neu gehobene Schatz legendär.'
  },
  {
    title:'Der Bund der Häfen',done:c=>c.seals.length===ports.length,
    goal:c=>'Sammle Hafensiegel · '+c.seals.length+'/'+ports.length,
    detail:c=>'Schließe als Admiral ein Bündnis mit allen fünf Häfen. Beim Anlegen bekommst du das jeweilige Siegel. Noch offen: '+ports.filter(p=>!c.seals.includes(p.id)).map(p=>p.name).join(', ')+'.'
  }
];
function pendingTrial(){
  const level=rankLevel();
  return trials.findIndex((t,i)=>i<level&&!t.done(player.career));
}
function careerGoal(){
  const c=player.career;
  if(c.stage==='boss')return ['Letztes Gefecht','Besiege den Roten Korsaren.'];
  if(c.stage!=='tasks')return ['Legende der See','Freie Fahrt auf allen Meeren!'];
  const i=pendingTrial();
  if(i>=0)return [trials[i].title,trials[i].goal(c)];
  const next=ranks[rankLevel()];
  return next?['Nächster Rang',next[1]+' · noch '+(next[0]-player.fame)+' Ruhm']:['Admiral','Alle Rangaufgaben erfüllt.'];
}
function currentGoal(){
  const j=player.contract;
  return j?[jobTitles[j.kind],jobGoal(j)]:careerGoal();
}
function progress(){
  const p=player,c=p.career;
  if(c.stage!=='tasks'||rankLevel()<trials.length||pendingTrial()!==-1)return;
  c.stage='boss';
  const hp=pirateStrength('boss'),home={x:785,y:363};
  p.ships.push({id:nextShipId(),...home,home,max:hp,hp,type:'boss',face:1,cd:1.55,respawn:0});
  const message='Alle sieben Rangaufgaben erfüllt! Der Rote Korsar wurde gesichtet. Stelle dich ihm auf offener See!';
  if(port)portNotice=[portNotice,message].filter(Boolean).join(' · ');
  else toast(message);
  hud();save();
}
function quest(){
  const c=player.career,level=rankLevel(),i=pendingTrial();
  const [title,goal]=careerGoal();
  let detail='',action=primary('Seekarte','map');
  if(c.stage==='boss'){
    detail='Die fünf Häfen haben seine Spur gefunden. Der Rote Korsar hat '+pirateStrength('boss')+' Rumpfpunkte. Nach dem Sieg kannst du dich zur Ruhe setzen.';
    action=primary('Korsaren verfolgen','hunt');
  }else if(c.stage==='sailing'){
    detail='Der Rote Korsar ist besiegt. Du kannst jederzeit in den Ruhestand gehen.';
    action=primary('Heimkehr ansehen','homecoming');
  }else if(i>=0){
    detail=trials[i].detail(c);
    if(i===0&&!c.sol)action=primary('Kurs auf Port Sol','dock-0');
    else if(i===0&&player.sold>=5)action=primary('Zur Werft','shipyard');
    else if(i===2)action=primary('Inselkarte','islands');
    else if(i===4)action=primary('Pirat verfolgen','hunt');
    else if(i===5)action=primary('Schatzkarte','treasure');
  }else if(level<contractLevel){
    detail='Für jeden besiegten Piraten bekommst du 10 Ruhm. Ab '+contractFame+' Ruhm nehmen dich die Hafenmeister für Aufträge in Dienst.';
    action=primary('Pirat verfolgen','hunt');
  }else detail='Sammle Ruhm mit Piratenjagden und Aufträgen. Jede neue Stufe schaltet eine weitere Rangaufgabe frei.';
  const rows=trials.map((t,n)=>{
    const done=t.done(c),locked=n>=level&&!done;
    const label=done?'✓ Erfüllt':locked?ranks[n][0]+' Ruhm':t.goal(c);
    return '<li class="'+(done?'done':locked?'locked':'active')+'"><b>'+(n+1)+' · '+ranks[n][1]+'</b><span>'+label+'</span></li>';
  }).join('');
  show('quest',title,'<h2>'+goal+'</h2><p>'+detail+'</p><small>Rangaufgaben · '+trials.filter(t=>t.done(c)).length+'/7</small>'+
    '<ol class="trials">'+rows+'</ol><div class="stack">'+action+'</div>','captain');
}
function victory(){
  player.career.stage='choice';
  stop();shots=[];player.hazard=null;player.moving=false;
  sound('win');homecoming();
}
function homecoming(){
  const p=player,c=p.career,retired=c.stage==='retired';
  const title=retired?'Admiral im Ruhestand':'Legende der See';
  const caption=retired?'Dein Schiff liegt vor Port Sol vor Anker. Deine Mannschaft erzählt noch heute von euren Reisen.':
    c.stage==='choice'?'':'Die fünf Häfen sind sicher. Willst du ein letztes Mal in Port Sol vor Anker gehen?';
  const stats=[['Tag',1+Math.floor(p.time/60)],['Siege',p.kills],['Aufträge',p.completed],['Schätze',p.exploration.treasures],['Ruhm',p.fame],['Gold',p.gold]];
  const actions=retired?
    button('Weiter zur See fahren','continue')+primary('Neue Reise','confirm'):
    button('Zur Ruhe setzen','retire')+primary('Weiter zur See fahren','continue');
  show('finale',title,'<img class="sunset" src="admiral.png" alt="Der Admiral blickt im Abendrot auf sein Schiff vor Port Sol.">'+
    '<small>'+(retired?'Ende':'Admiral · Alle sieben Rangaufgaben erfüllt')+'</small><h1>'+title+'</h1>'+(caption?'<p>'+caption+'</p>':'')+
    '<div class="tally">'+stats.map(([label,value])=>'<div><small>'+label+'</small><b>'+value.toLocaleString('de-DE')+'</b></div>').join('')+'</div>'+
    '<div class="decisions">'+actions+'</div>');
}
