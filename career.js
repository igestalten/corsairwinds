// Rangaufgaben laufen neben dem Auftrag aus Hafen oder Insel.
function newCareer(){
  return {sol:false,isles:[],silk:0,pirates:0,legend:false,seals:[],stage:'tasks'};
}
function recordVisit(list,place){
  if(!list.includes(place.id))list.push(place.id);
}
const trials=[
  {
    title:'First Voyage',done:c=>c.sol&&player.sold>=5&&(player.shipType>0||player.level.some(Boolean)),
    goal:c=>!c.sol?'Dock at Port Sol.':player.sold<5?'Sell goods · '+player.sold+'/5':'Upgrade your ship.',
    detail:()=>'Dock at Port Sol, sell five units of cargo, and buy an upgrade at a shipyard.'
  },
  {
    title:'A Good Reputation',done:()=>player.completed>=2,
    goal:()=>'Complete contracts · '+player.completed+'/2',
    detail:()=>'The harbormasters need dependable captains. Complete two contracts from a tavern, a governor, or an island.'
  },
  {
    title:'Uncharted Shores',done:c=>c.isles.length>=3,
    goal:c=>'Explore islands · '+c.isles.length+'/3',
    detail:c=>'Go ashore on three different small islands.'+(c.isles.length?' Visited: '+c.isles.map(id=>islands[id].name).join(', ')+'.':'')
  },
  {
    title:'Silk for the Fleet',done:c=>c.silk>=12,
    goal:c=>'Sell imported silk at Port Sol · '+c.silk+'/12',
    detail:()=>'The fleet needs new signal flags. Bring in twelve bales of silk from elsewhere and sell them at Port Sol’s market. You can deliver them over several voyages.'
  },
  {
    title:'Safe Trade Routes',done:c=>c.pirates>=4,
    goal:c=>'Defeat pirates · '+c.pirates+'/4',
    detail:()=>'Clear four pirate ships from the trade routes. Wanted pirates and the Night Watch count.'
  },
  {
    title:'Gold of the Deep',done:c=>c.legend,
    goal:()=>'Recover a legendary treasure.',
    detail:()=>'Assemble four map pieces and dig on the right island. From the rank of Commodore, every treasure you unearth is legendary.'
  },
  {
    title:'The League of Ports',done:c=>c.seals.length===ports.length,
    goal:c=>'Collect port seals · '+c.seals.length+'/'+ports.length,
    detail:c=>'As Admiral, forge an alliance with all five ports. Dock at each port to collect its seal. Still needed: '+ports.filter(p=>!c.seals.includes(p.id)).map(p=>p.name).join(', ')+'.'
  }
];
function pendingTrial(){
  const level=rankLevel();
  return trials.findIndex((t,i)=>i<level&&!t.done(player.career));
}
function careerGoal(){
  const c=player.career;
  if(c.stage==='boss')return ['Final Battle','Defeat the Red Corsair.'];
  if(c.stage!=='tasks')return ['Legend of the Seas','The seas are yours to sail!'];
  const i=pendingTrial();
  if(i>=0)return [trials[i].title,trials[i].goal(c)];
  const next=ranks[rankLevel()];
  return next?['Next Rank',next[1]+' · '+(next[0]-player.fame)+' reputation to go']:['Admiral','All rank challenges complete.'];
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
  p.ships.push({id:nextShipId(),...home,home,max:hp,hp,type:'boss',shipClass:2,shipRefit:2,face:1,cd:1.55,respawn:0});
  const message='All seven rank challenges complete! The Red Corsair has been sighted. Face him on the open sea!';
  if(port)portNotice=[portNotice,message].filter(Boolean).join(' · ');
  else toast(message);
  hud();save();
}
function quest(){
  const c=player.career,level=rankLevel(),i=pendingTrial();
  const [title,goal]=careerGoal();
  let detail='',action=primary('Sea Chart','map');
  if(c.stage==='boss'){
    detail='The five ports have tracked him down. The Red Corsair has '+pirateStrength('boss')+' hull points. After defeating him, you can retire.';
    action=primary('Hunt the Corsair','hunt');
  }else if(c.stage==='sailing'){
    detail='The Red Corsair has fallen. You can retire at any time.';
    action=primary('View Homecoming','homecoming');
  }else if(i>=0){
    detail=trials[i].detail(c);
    if(i===0&&!c.sol)action=primary('Set Course for Port Sol','dock-0');
    else if(i===0&&player.sold>=5)action=primary('To the Shipyard','shipyard');
    else if(i===2)action=primary('Island Map','islands');
    else if(i===4)action=primary('Hunt a Pirate','hunt');
    else if(i===5)action=primary('Treasure Map','treasure');
  }else if(level<contractLevel){
    detail='You earn 10 reputation for each pirate you defeat. At '+contractFame+' reputation, the harbormasters will offer you contracts.';
    action=primary('Hunt a Pirate','hunt');
  }else detail='Earn reputation by hunting pirates and completing contracts. Each new rank unlocks another challenge.';
  const rows=trials.map((t,n)=>{
    const done=t.done(c),locked=n>=level&&!done;
    const label=done?'✓ Complete':locked?ranks[n][0]+' reputation':t.goal(c);
    return '<li class="'+(done?'done':locked?'locked':'active')+'"><b>'+(n+1)+' · '+ranks[n][1]+'</b><span>'+label+'</span></li>';
  }).join('');
  show('quest',title,'<h2>'+goal+'</h2><p>'+detail+'</p>'+seaStoryJournal()+'<small>Rank Challenges · '+trials.filter(t=>t.done(c)).length+'/7</small>'+
    '<ol class="trials">'+rows+'</ol><div class="stack">'+action+'</div>','captain');
}
function victory(){
  player.career.stage='choice';
  stop();shots=[];player.hazard=null;player.moving=false;
  sound('win');homecoming();
}
function homecoming(){
  const p=player,c=p.career,retired=c.stage==='retired';
  const island=retired&&c.ending==='island';
  const title=island?'A Quiet Shore':retired?'Retired Admiral':'Legend of the Seas';
  const caption=island?'Your crew sailed on with your blessing. You wake to the tide in a cove no chart can find.':retired?'Your ship lies at anchor off Port Sol. Your crew still tells tales of your voyages.':
    c.stage==='choice'?'':'The five ports are safe. Will you drop anchor at Port Sol one last time?';
  const stats=[['Day',1+Math.floor(p.time/60)],['Victories',p.kills],['Contracts',p.completed],['Treasures',p.exploration.treasures],['Reputation',p.fame],['Gold',p.gold]];
  const actions=retired?
    primary('New Voyage','confirm'):
    button('Retire','retire')+primary('Keep Sailing','continue');
  const picture=island?'island-ending.png':'admiral.png';
  const pictureAlt=island?'The captain rests in a hammock between palms above a quiet beach.':'The admiral looks out at his ship off Port Sol at sunset.';
  show('finale',title,'<img class="sunset" src="'+picture+'" alt="'+pictureAlt+'">'+
    '<small>'+(retired?'The End':'Admiral · All seven rank challenges complete')+'</small><h1>'+title+'</h1>'+(caption?'<p>'+caption+'</p>':'')+
    '<div class="tally">'+stats.map(([label,value])=>'<div><small>'+label+'</small><b>'+value.toLocaleString('en-US')+'</b></div>').join('')+'</div>'+
    '<div class="decisions">'+actions+'</div>');
}
