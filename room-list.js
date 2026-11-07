(() => {
'use strict';
const $=id=>document.getElementById(id);
const modal=$('onlineDialog'),list=$('roomList');
if(!modal||!list)return;
let current=1,hasMore=false,refreshTimer=null,pending=false,requestSerial=0,selectedRoom=null;
const panels=[...document.querySelectorAll('[data-room-panel]')];
const tabs=[...document.querySelectorAll('[data-room-tab]')];
function showPanel(name){
  clearInterval(refreshTimer);refreshTimer=null;
  for(const el of panels)el.hidden=el.dataset.roomPanel!==name;
  for(const el of tabs)el.setAttribute('aria-pressed',String(el.dataset.roomTab===name));
  if(name==='browse')refresh();
  else clearInterval(refreshTimer);
  if(name==='browse')refreshTimer=setInterval(()=>{if(modal.open&&!document.hidden)refresh()},5000);
}
function make(tag,className,text){
  const e=document.createElement(tag);if(className)e.className=className;
  if(text!==undefined)e.textContent=text;return e;
}
function renderRoom(room){
  const article=make('article','room-row');
  const status=make('div','room-status',(window.PawExtraTables?.label(room.mode)||(room.mode==='skill'?'✨ Thần Bài':'♣ Tiến lên'))+' · '+(room.locked?'🔒 Mật khẩu':'🟢 Công khai'));
  const title=make('strong','room-row-title',room.name||'Bàn không tên');
  const meta=make('div','room-row-meta');
  meta.append(make('span','',room.playerCount+'/'+(room.maxPlayers||4)+' người'),make('span','',room.bet.toLocaleString('vi-VN')+' xu'));
  const left=make('div','room-row-info');left.append(status,title,meta);
  const enter=make('button','room-enter','Vào bàn →');enter.type='button';
  enter.addEventListener('click',()=>selectRoom(room.id,room.locked));
  article.append(left,enter);return article;
}
async function refresh(){
  if(pending)return;
  pending=true;const serial=++requestSerial;
  const params=new URLSearchParams({page:String(current),limit:'12',status:'waiting'});
  const v=$('roomBetFilter')?.value;
  if(v&&v!=='all')params.set(v==='100'?'betMax':'betMin',v);
  if($('roomUnlockedOnly')?.checked)params.set('unlockedOnly','true');
  const gameMode=$('roomModeFilter')?.value;if(gameMode&&gameMode!=='all')params.set('mode',gameMode);
  list.replaceChildren(make('p','room-loading','Đang cập nhật danh sách phòng…'));
  try{
    const response=await fetch('/api/rooms?'+params,{cache:'no-store'});
    const data=await response.json();if(!response.ok)throw Error(data.error||'Không thể tải danh sách');
    if(serial!==requestSerial)return;
    const rooms=Array.isArray(data.rooms)?data.rooms:[];
    hasMore=!!data.hasMore;
    list.replaceChildren(...(rooms.length?rooms.map(renderRoom):[make('p','room-empty','Chưa có phòng đang chờ. Hãy tạo một phòng mới để mời bạn bè!')]));
    $('roomPrev').disabled=current<=1;
    $('roomNext').disabled=!hasMore;
    $('roomPageNumber').textContent='Trang '+current;
  }catch(e){
    list.replaceChildren(make('p','room-error',e.message+' · Nhấn Làm mới để thử lại.'));
  }finally{pending=false}
}
async function previewRoom(id){
  const el=$('roomPreview');if(!el)return;
  el.textContent='Đang kiểm tra phòng…';
  try{
    const r=await fetch('/api/room-info?id='+encodeURIComponent(id),{cache:'no-store'});
    const data=await r.json();
    if(!r.ok)throw Error(data.error||'Không tìm thấy phòng');
    if($('onlineCode').value.trim()!==id)return;
    el.textContent=data.name+' · '+data.playerCount+'/'+(data.maxPlayers||4)+' người · '+Number(data.bet).toLocaleString('vi-VN')+' xu'+(data.locked?' · 🔒 Có mật khẩu':'');
    if(data.locked)$('onlineJoinPassword').focus();
  }catch(e){el.textContent=e.message}
}
function selectRoom(id,locked=false){
  selectedRoom=id;$('onlineCode').value=id;
  $('onlineJoinPassword').value='';
  showPanel('join');previewRoom(id);
  if(!locked){$('netjoin')?.click()}
}
function close(){clearInterval(refreshTimer);refreshTimer=null;requestSerial++}
function open(roomCode=null){
  current=1;selectedRoom=null;
  if(roomCode){$('onlineCode').value=roomCode;showPanel('join');previewRoom(roomCode)}
  else showPanel('browse');
}
tabs.forEach(b=>b.addEventListener('click',()=>showPanel(b.dataset.roomTab)));
$('roomRefresh')?.addEventListener('click',refresh);
$('roomBetFilter')?.addEventListener('change',()=>{current=1;refresh()});
$('roomModeFilter')?.addEventListener('change',()=>{current=1;refresh()});
$('roomUnlockedOnly')?.addEventListener('change',()=>{current=1;refresh()});
$('roomPrev')?.addEventListener('click',()=>{current=Math.max(1,current-1);refresh()});
$('roomNext')?.addEventListener('click',()=>{if(hasMore){current++;refresh()}});
$('roomCreateShortcut')?.addEventListener('click',()=>showPanel('create'));
$('onlineCode')?.addEventListener('change',e=>{const code=e.target.value.trim();if(code)previewRoom(code)});
window.PawRooms={open,close,refresh,showPanel,selectRoom};
})();