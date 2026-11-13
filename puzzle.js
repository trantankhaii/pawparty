(() => {
 'use strict';
 const $=id=>document.getElementById(id), P=window.PawPuzzles;
 const arena=$('puzzleArena');
 if(!arena||!P||!window.PawUI)return;
 const slots=$('puzzleChapters'),handHost=$('puzzleHand'),threatHost=$('puzzleThreat');
 let index=0,state=P.start(0),picked=[],hints=0,finished=false,failed=false,unlocked=1;
 try{const n=Number(localStorage.getItem('paw-puzzle-unlocked-v1'));if(Number.isInteger(n))unlocked=Math.max(1,Math.min(P.levels.length,n));}catch{}
 const label=id=>window.PawUI.label(id);
 function notify(message){$('puzzleMessage').textContent=message;}
 function save(){try{localStorage.setItem('paw-puzzle-unlocked-v1',String(unlocked));}catch{}}
 function chooseChapter(i){
  if(i<0||i>=unlocked)return;
  index=i;state=P.start(index);picked=[];hints=0;finished=false;failed=false;
  notify('Phân tích thế bài và chọn bộ đủ sức chặn đối thủ. Không dùng xu.');
  render();
 }
 function open(i=0){
  chooseChapter(Math.min(Math.max(0,i),unlocked-1));
  arena.hidden=false;document.body.classList.add('puzzle-open');$('puzzleClose').focus();
 }
 function close(){
  arena.hidden=true;document.body.classList.remove('puzzle-open');
  $('puzzleOpen')?.focus();
 }
 function playingCard(id,active){
  const el=window.PawUI.card(id,active&&picked.includes(id));
  if(!active){el.disabled=true;el.tabIndex=-1;el.setAttribute('aria-hidden','true');}
  else{
   const chosen=picked.includes(id);
   el.setAttribute('aria-pressed',String(chosen));
   el.onclick=()=>{
    if(finished||failed)return;
    picked=chosen?picked.filter(c=>c!==id):[...picked,id];
    window.PawAudio?.sfx?.('select');
    render();
   };
  }
  return el;
 }
 function renderChapters(){
  slots.replaceChildren();
  P.levels.forEach((chapter,i)=>{
   const button=document.createElement('button');button.type='button';
   button.className='puzzle-chapter'+(i===index?' active':'')+(i>=unlocked?' locked':'')+(i<unlocked-1?' completed':'');
   button.disabled=i>=unlocked;
   button.setAttribute('aria-pressed',String(i===index));
   const no=document.createElement('span');no.className='puzzle-chapter-number';no.textContent=i>=unlocked?'🔒':i<unlocked-1?'✓':String(i+1).padStart(2,'0');
   const body=document.createElement('span');body.textContent=chapter.name;
   button.append(no,body);button.onclick=()=>chooseChapter(i);slots.append(button);
  });
 }
 function render(){
  const chapter=P.levels[index],wave=chapter.waves[state.wave];
  renderChapters();
  $('puzzleTier').textContent=chapter.tier;
  $('puzzleTitle').textContent=chapter.name;
  $('puzzleSubtitle').textContent=chapter.subtitle;
  $('puzzleProgress').textContent=(finished?chapter.waves.length:state.wave+1)+' / '+chapter.waves.length;
  $('puzzleDeckCount').textContent=state.hand.length+' lá còn lại';
  $('puzzleHintCount').textContent=hints?'Đã gợi ý '+hints+' lần':'Chưa dùng gợi ý';
  $('puzzleThreatName').textContent=finished?'HẾT THỬ THÁCH':failed?'KHÔNG THỂ CHẶN':wave.actor.toUpperCase();
  $('puzzleThreatLine').textContent=finished?'Bạn đã phá mọi thế bài của màn này.':failed?'Thế bài này không còn đường thắng.':wave.line;
  threatHost.replaceChildren(...(wave&&!finished&&!failed?wave.cards.map(id=>playingCard(id,false)):[]));
  handHost.replaceChildren(...state.hand.map(id=>playingCard(id,true)));
  const combo=window.TLMN.classify(picked);
  const legal=P.legal(index,state).some(move=>move.cards.length===picked.length&&move.cards.every(id=>picked.includes(id)));
  $('puzzleSelection').textContent=picked.length?(combo?window.TLMN.names[combo.type]+' · '+picked.length+' lá'+(legal?' · CHẶN ĐƯỢC':' · KHÔNG CHẶN ĐƯỢC'):'Bộ bài không hợp lệ'):'Chạm trực tiếp từng lá để lập bộ bài';
  $('puzzlePlay').disabled=finished||failed||!legal;
  $('puzzleHint').disabled=finished||failed;
  $('puzzleNext').hidden=!finished||index===P.levels.length-1;
  $('puzzleRetry').textContent=finished?'Chơi lại màn':'Thử lại';
  arena.dataset.state=finished?'win':failed?'loss':'playing';
 }
 function play(){
  if(finished||failed)return;
  const outcome=P.play(index,state,picked);
  if(!outcome.ok){notify(outcome.reason);return}
  state=outcome.state;picked=[];
  window.PawAudio?.sfx?.('play');
  if(outcome.won){
   finished=true;
   unlocked=Math.max(unlocked,Math.min(P.levels.length,index+2));save();
   notify('🏆 PHÁ ÁN THÀNH CÔNG · '+(hints?'Huy hiệu BẠC · Đã dùng gợi ý':'Huy hiệu VÀNG · Tự giải hoàn toàn')+'!');
   window.PawAudio?.sfx?.('dice-win');
  }else if(outcome.stuck){
   failed=true;
   notify('✦ NƯỚC ĐI SAI CHIẾN THUẬT · Không còn chuỗi bài nào đủ chặn các cửa còn lại. Nhấn Thử lại.');
   window.PawAudio?.sfx?.('dice-loss');
  }else notify('✓ Chặn thành công! Đối thủ tiếp theo đã ra bài.');
  render();
 }
 function hint(){
  if(finished||failed)return;
  const solution=P.solve(index,state);
  if(!solution){failed=true;notify('Không còn lời giải. Hãy thử lại từ đầu.');render();return;}
  picked=[...solution[0]];hints++;notify('💡 Gợi ý: '+picked.map(label).join(' · ')+' — một nước đi có thể dẫn tới chiến thắng.');
  render();
 }
 $('puzzleOpen')?.addEventListener('click',()=>open());
 $('puzzleClose').addEventListener('click',close);
 $('puzzleRetry').addEventListener('click',()=>chooseChapter(index));
 $('puzzleNext').addEventListener('click',()=>chooseChapter(index+1));
 $('puzzleHint').addEventListener('click',hint);
 $('puzzlePlay').addEventListener('click',play);
 $('puzzleClear').addEventListener('click',()=>{picked=[];render()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!arena.hidden){e.preventDefault();close()}});
 // The showcase uses the existing live online create flow, never a simulated mode.
 document.querySelectorAll('[data-launch-mode]').forEach(button=>button.addEventListener('click',()=>{
  const mode=button.dataset.launchMode;
  if(mode==='puzzle'){open();return}
  if(mode==='bot'){$('quick')?.click();return}
  const online=$('online'),modeSelect=$('onlineMode');
  online?.click();
  if(modeSelect&&[...modeSelect.options].some(o=>o.value===mode)){
   modeSelect.value=mode;window.PawRooms?.showPanel?.('create');
  }
 }));
 window.PawPuzzleUI={open,close,chapter:()=>index};
 render();
})();
