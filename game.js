const missions = [
  {name:'The smart speaker',device:'4C · living room',icon:'⌁',pay:92,ethical:36,story:'A voice assistant keeps a little too much. The pattern feels familiar—someone asking it to play old songs.'},
  {name:'The door camera',device:'3A · front hall',icon:'◉',pay:105,ethical:42,story:'A hallway camera loops through its quiet hours. You can make out the scuffed welcome mat from here.'},
  {name:'The spare tablet',device:'5D · window seat',icon:'▣',pay:118,ethical:48,story:'An unattended tablet is full of someone else’s unfinished life. A calendar reminder flashes: call Mom.'}
];
const neighborLines = [
  'Could you turn that thing down? It’s buzzing through the wall again.',
  'It’s okay, I’ll call you back tomorrow. I think the rain finally stopped.',
  'The hallway light’s been flickering all week. I left a note for the super.',
  'No, I’m still awake. Someone upstairs has that little blue light on again.',
  'Did you hear that? Never mind. It’s probably just the pipes.'
];
let state = {cash:0,heat:8,night:1,phase:'choose',mission:null,board:[],moves:7,packets:0,alarm:false,quotes:0,ended:false};
const gameContent = document.getElementById('gameContent');
const qs = (id)=>document.getElementById(id);

function updateStats(){
  qs('cashValue').textContent=`$${String(state.cash).padStart(3,'0')}`;
  qs('heatValue').textContent=String(state.heat).padStart(2,'0');
  qs('heatBar').style.width=`${state.heat}%`;
  qs('heatBar').style.background=state.heat>=65?'#ff7774':state.heat>=35?'#ffb16c':'#8ee8be';
  qs('nightValue').innerHTML=`${String(Math.min(state.night,3)).padStart(2,'0')}<span class="night-suffix"> / 03</span>`;
  qs('shift-number').textContent=String(Math.min(state.night,3)).padStart(2,'0');
}
function renderChoose(){
  state.phase='choose';
  qs('consoleTitle').textContent='Pick up the signal';
  const available=missions.slice(state.night-1);
  gameContent.innerHTML=`<div class="terminal-line"><span>root@4b</span>:~$ <b>nodemap --listen</b> <i>▌</i></div><p class="intro-message">The Linux workstation hears three nearby devices on the fictional local mesh. Your rooted phone keeps watch. Pick one signal to trace. <span style="color:#c7f36b">Three packets</span> are all you need—but the neighbors are closer than they sound.</p>
  <div class="mission-list">${available.map((m,i)=>`<button class="mission" data-mission="${state.night-1+i}"><span class="mission-icon">${m.icon}</span><span><h3>${m.name}</h3><p>${m.device} &nbsp;·&nbsp; ${m.story.split('.')[0]}</p></span><span class="mission-reward">+$${m.pay}<small>IF YOU SELL</small></span></button>`).join('')}</div>
  <div class="console-hint"><span>SIMULATED SIGNALS ONLY</span> &nbsp;·&nbsp; Choose a device to begin tracing</div>`;
  gameContent.querySelectorAll('[data-mission]').forEach(el=>el.addEventListener('click',()=>startMission(Number(el.dataset.mission))));
}
function startMission(index){
  state.mission=missions[index];state.phase='trace';state.moves=7;state.packets=0;state.alarm=false;
  const placements=new Set();while(placements.size<4)placements.add(Math.floor(Math.random()*12));
  const [a,b,c,d]=[...placements];
  state.board=Array.from({length:12},(_,i)=>({kind:i===a||i===b||i===c?'packet':i===d?'alarm':'empty',seen:false}));
  renderTrace();
  setQuote(index===0?1:3);
}
function renderTrace(){
  state.phase='trace';qs('consoleTitle').textContent='Follow the pulse';
  const target=state.mission;
  gameContent.innerHTML=`<div class="trace-intro"><div><span class="target-chip"><i>${target.icon}</i> ${target.device.toUpperCase()}</span><p>${target.story}</p></div><div class="trace-count"><b>${state.packets}<span style="color:#82909b"> / 3</span></b>PACKETS FOUND</div></div>
  <div class="trace-grid">${state.board.map((cell,i)=>`<button class="trace-cell ${cell.seen?cell.kind==='packet'?'found':cell.kind==='alarm'?'burned':'empty':''}" data-cell="${i}" aria-label="Signal node ${i+1}" ${cell.seen?'disabled':''}><span class="cell-id">${String(i+1).padStart(2,'0')}</span><span class="cell-symbol">${cell.seen?(cell.kind==='packet'?'✳':cell.kind==='alarm'?'⚠':'·'):'+'}</span></button>`).join('')}</div>
  <div class="trace-footer"><span class="trace-help">${state.alarm?'<b>COUNTERSIGNAL DETECTED</b> · The room is getting warmer.':`<b>${state.moves} pings left</b> · Find 3 packets. Avoid the redline.`}</span><button id="abortButton" class="abort-button">DISCONNECT ×</button></div>`;
  gameContent.querySelectorAll('[data-cell]').forEach(el=>el.addEventListener('click',()=>probe(Number(el.dataset.cell))));
  qs('abortButton').addEventListener('click',()=>{state.heat=Math.min(100,state.heat+3);finishMission(false,true)});
}
function probe(index){
  const cell=state.board[index];if(cell.seen||state.phase!=='trace')return;
  cell.seen=true;state.moves--;
  if(cell.kind==='packet'){
    state.packets++;toast('A clean packet. Keep the trace quiet.');
    if(state.packets>=3){renderOutcome(true);return;}
  }else if(cell.kind==='alarm'){
    state.alarm=true;state.heat=Math.min(100,state.heat+22);toast('Redline! Heat +22');
  }else{
    state.heat=Math.min(100,state.heat+4);
  }
  updateStats();
  if(state.heat>=100){renderBusted();return;}
  if(state.moves<=0){renderOutcome(false);return;}
  renderTrace();
}
function renderOutcome(success){
  state.phase='outcome';
  const title=success?'Trace complete.':'Signal lost.';
  const desc=success?`${state.mission.name} yielded three clean packets. You could sell the data and make rent—or leave it untouched and lower your heat.`:`The trace went quiet before you found enough. The partial cache is worthless. The building settles back into the rain.`;
  gameContent.innerHTML=`<div class="outcome"><div class="outcome-mark">${success?'✳':'⌁'}</div><h3>${title}</h3><p>${desc}</p><div class="outcome-buttons">${success?`<button id="sellButton" class="primary-button">SELL THE CACHE &nbsp; +$${state.mission.pay} · +14 HEAT</button><button id="deleteButton" class="ethical-button">DELETE IT &nbsp; +$${state.mission.ethical} · −16 HEAT</button>`:`<button id="continueButton" class="primary-button">LET IT GO &nbsp; ↗</button>`}</div></div>`;
  if(success){qs('sellButton').addEventListener('click',()=>resolveChoice('sell'));qs('deleteButton').addEventListener('click',()=>resolveChoice('delete'));}
  else qs('continueButton').addEventListener('click',()=>advanceNight());
}
function resolveChoice(choice){
  if(choice==='sell'){state.cash+=state.mission.pay;state.heat=Math.min(100,state.heat+14);setQuote(4);toast('Payment received. Somebody’s night got worse.');}
  else{state.cash+=state.mission.ethical;state.heat=Math.max(0,state.heat-16);setQuote(2);toast('Cache deleted. A little breathing room.');}
  updateStats();
  if(state.heat>=100){renderBusted();return;}
  advanceNight();
}
function finishMission(success,disconnect=false){
  if(disconnect){state.phase='outcome';gameContent.innerHTML=`<div class="outcome"><div class="outcome-mark">↯</div><h3>You cut the line.</h3><p>Nothing left to see here. The little buzz in the wall stops for a moment.</p><div class="outcome-buttons"><button id="continueButton" class="primary-button">BACK TO THE CONSOLE &nbsp; ↗</button></div></div>`;qs('continueButton').addEventListener('click',advanceNight);return;}
  renderOutcome(success);
}
function renderBusted(){
  state.phase='busted';state.heat=100;updateStats();
  gameContent.innerHTML=`<div class="outcome"><div class="outcome-mark" style="color:#ff9290;border-color:#ff7774">!</div><h3>The building noticed.</h3><p>Your phone goes cold. Footsteps in the hall; a door opens across the way. There is no money worth this kind of attention.</p><div class="outcome-buttons"><button id="endButton" class="primary-button">SHUT IT DOWN &nbsp; ↗</button></div></div>`;
  qs('endButton').addEventListener('click',()=>showEnding(false));
}
function advanceNight(){
  if(state.cash>=250){showEnding(true);return;}
  state.night++;
  if(state.night>3){showEnding(false);return;}
  renderChoose();updateStats();
}
function showEnding(won){
  state.phase='end';state.ended=true;qs('consoleTitle').textContent='Morning is coming';
  const title=won?'Rent is covered.':'The rain lets up.';
  const copy=won?`You made it to $${state.cash}. The laptop is warm, the room is quiet, and across the way a kitchen light clicks off. You got what you came for. You’re not sure it was worth it.`:`You leave with $${state.cash} and a building full of people you can’t quite stop hearing. The first grey light catches the wet rooftops. Maybe there was another way to get through the night.`;
  gameContent.innerHTML=`<div class="end-screen"><div class="eyebrow"><span>SHIFT COMPLETE</span><span class="eyebrow-line"></span><span>${won?'GOAL REACHED':'SUNRISE'}</span></div><h3>${title}</h3><p>${copy}</p><p style="font-family:var(--mono);font-size:10px;color:#788a91">${state.cash>=250?'Cash goal reached':'Cash'}: $${state.cash} &nbsp; · &nbsp; Final heat: ${state.heat}%</p><button id="restartButton" class="primary-button">START ANOTHER NIGHT &nbsp; ↻</button></div>`;
  qs('restartButton').addEventListener('click',restart);
}
function restart(){state={cash:0,heat:8,night:1,phase:'choose',mission:null,board:[],moves:7,packets:0,alarm:false,quotes:0,ended:false};updateStats();setQuote(0);renderChoose();}
function setQuote(index){state.quotes=index;qs('neighborLine').textContent=neighborLines[index%neighborLines.length];}
function toast(message){const el=qs('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),1700);}
qs('listenButton').addEventListener('click',()=>{setQuote(state.quotes+1);toast('You stop typing and listen.');});
qs('windowButton').addEventListener('click',()=>{qs('lookNote').classList.add('show');qs('window-caption').textContent='4C — the blinds just moved';setQuote(4);});
qs('closeLook').addEventListener('click',()=>qs('lookNote').classList.remove('show'));
// A quiet clock makes the room feel lived in without becoming a timer.
let clockMinute=17;
setInterval(()=>{clockMinute=(clockMinute+1)%60;const h=clockMinute<43?'01':'02';const m=String(clockMinute<43?clockMinute:clockMinute-43).padStart(2,'0');qs('clock').textContent=`${h}:${m} AM`;},60000);
updateStats();renderChoose();
