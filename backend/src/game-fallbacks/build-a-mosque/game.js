const C=window.GAME_CONFIG;let step=0,score=0,player={x:50,y:50},items=[],running=false,keys={},timer=0,selected=[];
const $=s=>document.querySelector(s);
function el(tag,cls,txt){let n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function status(t){$('#status').textContent=t}
function progress(){ $('#progress').textContent=`${Math.min(step,C.items.length)} / ${C.items.length}`;$('#score').textContent=`⭐ ${score}` }
function done(){running=false;$('#stage').innerHTML=`<div class="win">${C.emoji}<h2>Level complete!</h2><p>You finished ${C.title}.</p><strong>Score: ${score}</strong><p>Great effort. Keep learning!</p></div>`;status('Completed');}
function advance(){step++;score+=10;progress();if(step>=C.items.length)done();else render()}
function button(txt,fn,cls='tile'){let b=el('button',cls,txt);b.onclick=fn;return b}
function render(){
 progress();let s=$('#stage');s.innerHTML='';
 if(C.type==='build'||C.type==='sequence'||C.type==='route'||C.type==='schedule'){
  let heading=el('h2','prompt',C.type==='build'?'Choose the next building piece':C.type==='sequence'?'Choose the next step':C.type==='route'?'Choose the next checkpoint':'Choose the next activity');
  s.append(heading,el('p','hint',`Find: ${C.items[step]}`));
  let choices=el('div','choices');let pool=[C.items[step],...C.items.filter((x,i)=>i!==step).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
  pool.forEach(x=>choices.append(button(x,()=>{if(x===C.items[step]){status('Nice! That is right.');advance()}else{score=Math.max(0,score-2);progress();status('Try another choice.')}})));
  s.append(choices);s.append(el('div','scene',C.items.slice(0,step).map(()=>C.emoji).join(' ')||'Your project is waiting for you.'));
 }else if(C.type==='pattern'){
  s.append(el('h2','prompt','What comes next in the pattern?'),el('div','pattern',C.items.slice(0,step+3).join('  ')));
  let correct=C.items[(step+3)%C.items.length], opts=[correct,...C.items.filter(x=>x!==correct).slice(0,3)].sort(()=>Math.random()-.5),choices=el('div','choices');
  opts.forEach(x=>choices.append(button(x,()=>{if(x===correct){status('Pattern continued!');advance()}else status('Look carefully at the repeating design.')})));
  s.append(choices);
 }else if(C.type==='discover'||C.type==='decorate'){
  s.append(el('h2','prompt',C.type==='decorate'?'Choose an item to place':'Explore and reveal a learning location'),el('p','hint',`Find: ${C.items[step]}`));
  let grid=el('div','choices');
  C.items.forEach((x,i)=>{let b=button((selected.includes(i)?'✓ ':'◈ ')+x,()=>{if(i===step){selected.push(i);status('Found it!');advance()}else status('Keep exploring — try another tile.')});if(selected.includes(i))b.disabled=true;grid.append(b)});
  s.append(grid,el('div','scene',selected.map(i=>C.type==='decorate'?'🏮':'📍').join(' ')||'Your space is ready.'));
 }else if(C.type==='calendar'){
  s.append(el('h2','prompt','Find this Hijri month'),el('div','hint',`Target: ${C.items[step]}`));
  let grid=el('div','choices');C.items.forEach(x=>grid.append(button(x,()=>{if(x===C.items[step]){status('Month found!');advance()}else status('Not this month. Keep looking.')})));s.append(grid);
 }else if(C.type==='market'){
  s.append(el('h2','prompt','Balance the market scale'),el('p','hint',`The item needs ${C.items[step]} weight units. Choose a weight.`));
  let choices=el('div','choices');[1,2,3,4,5,6].forEach(n=>choices.append(button(`⚖️ ${n} weight unit${n>1?'s':''}`,()=>{if(String(n)===C.items[step]){status('Balanced fairly!');advance()}else status('The scale is not balanced yet.')})));s.append(choices,el('div','scale','◀━━━━ ⚖️ ━━━━▶'));
 }else if(C.type==='trace'){
  s.append(el('h2','prompt','Trace the letter with your finger or mouse'),el('p','hint',`Practice letter: ${C.items[step]}`));
  let canvas=el('canvas','trace');canvas.width=600;canvas.height=220;let ctx=canvas.getContext('2d');ctx.fillStyle='#e6efe5';ctx.fillRect(0,0,600,220);ctx.font='150px serif';ctx.fillStyle='#b4c9b5';ctx.textAlign='center';ctx.fillText(C.items[step],300,165);ctx.strokeStyle='#174c3c';ctx.lineWidth=5;ctx.lineCap='round';let down=false,drew=false;
  canvas.onpointerdown=e=>{down=true;canvas.setPointerCapture(e.pointerId)};canvas.onpointerup=()=>down=false;canvas.onpointermove=e=>{if(!down)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y);drew=true};
  s.append(canvas,button('Finish tracing',()=>{if(drew){status('Nice tracing practice!');advance()}else status('Draw on the guide first.')},'action'));
 }else if(C.type==='collect'||C.type==='catch'||C.type==='maze'){
  const canvas=el('canvas','playfield');canvas.width=600;canvas.height=340;s.append(el('h2','prompt',C.type==='maze'?'Navigate to the courtyard':C.type==='catch'?'Move the basket to catch letters':'Move around and collect the glowing items'),canvas,el('p','hint',C.type==='maze'?'Use arrow keys or WASD. Reach the green goal.':'Use arrow keys or WASD to move. Collect the glowing targets.'));
  let ctx=canvas.getContext('2d');let px=40,py=160,got=0,targets=Array.from({length:5},(_,i)=>({x:110+i*90,y:60+(i%2)*190,hit:false}));
  function draw(){ctx.clearRect(0,0,600,340);ctx.fillStyle='#e6f0e5';ctx.fillRect(0,0,600,340);
   if(C.type==='maze'){ctx.fillStyle='#678c70';[[90,0,24,220],[190,120,24,220],[300,0,24,210],[410,130,24,210],[500,0,24,200]].forEach(a=>ctx.fillRect(...a));ctx.fillStyle='#1e7551';ctx.fillRect(540,280,42,42)}
   targets.forEach(t=>{if(!t.hit){ctx.font='30px sans-serif';ctx.fillText(C.type==='catch'?'🔤':C.emoji,t.x,t.y)}});ctx.font='32px sans-serif';ctx.fillText(C.type==='catch'?'🧺':'🧑‍🎓',px,py);
   if(C.type==='maze'&&px>530&&py>260){running=false;status('You reached the courtyard!');advance();return}
   targets.forEach(t=>{if(!t.hit&&Math.abs(px-t.x)<30&&Math.abs(py-t.y)<30){t.hit=true;got++;score+=5;progress();if(got===5){running=false;status('All targets collected!');advance()}}});
   if(running)requestAnimationFrame(draw);
  }
  running=true;draw();window.onkeydown=e=>{let k=e.key.toLowerCase();if(['arrowup','w'].includes(k))py-=14;if(['arrowdown','s'].includes(k))py+=14;if(['arrowleft','a'].includes(k))px-=14;if(['arrowright','d'].includes(k))px+=14;px=Math.max(15,Math.min(580,px));py=Math.max(20,Math.min(325,py));};
  canvas.onpointermove=e=>{if(C.type!=='catch'||e.buttons===0)return;let r=canvas.getBoundingClientRect();px=(e.clientX-r.left)*600/r.width;};
 }else{ s.append(el('h2','prompt','Play the challenge'),button('Start',advance,'action')); }
}
$('#restart').onclick=()=>{step=0;score=0;selected=[];running=false;window.onkeydown=null;status('Ready to play');render()};render();