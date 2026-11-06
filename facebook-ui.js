(() => {
'use strict';
const $=id=>document.getElementById(id);
let state={required:false,configured:false,authenticated:false,user:null},pollId=null,readyPromise=null;
const inviteURL=()=>{const id=window.PawOnlineAuth?.currentRoom?.()||new URLSearchParams(location.search).get('room');return location.origin+'/'+(/^[a-f0-9]{12}$/.test(id||'')?'?room='+id:'')};
async function request(endpoint,body){
 const res=await fetch('/api/auth/'+endpoint,{method:body?'POST':'GET',credentials:'same-origin',
  headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});
 const result=await res.json();if(!res.ok)throw Error(result.error||'Không thể kết nối Facebook');return result;
}
function notice(message){const e=$('fbAuthNotice');if(e)e.textContent=message}
function render(){
 const login=$('fbGate'),box=$('fbProfile'),name=$('fbName'),image=$('fbAvatar');
 if(login)login.hidden=!state.required||state.authenticated;
 if(box)box.hidden=!state.authenticated;
 if(name)name.textContent=state.user?.name||'Facebook';
 if(image){
  image.hidden=!state.user?.avatar;
  if(state.user?.avatar)image.src=state.user.avatar;
 }
 const loginBtn=$('fbLogin');
 if(loginBtn)loginBtn.disabled=!state.configured;
 if(state.required&&!state.authenticated){
  notice(state.configured?'Đăng nhập Facebook để sử dụng Paw Party, bao gồm chơi bot và online.':
   'Quản trị viên chưa cấu hình Facebook App ID/Secret trên máy chủ. Game chưa thể mở đăng nhập.');
 }
 if(state.authenticated){
  const onlineName=$('onlineName');if(onlineName){onlineName.value=state.user.name;onlineName.readOnly=true}
  const onlineCoins=$('coins');if(onlineCoins)onlineCoins.textContent=Number(state.user.coins||0).toLocaleString('vi-VN');
 }
}
async function init(){
 try{
  const config=await request('config');state.required=!!config.required;state.configured=!!config.configured;
  if(state.required){const session=await request('session');state.authenticated=!!session.authenticated;state.user=session.user||null}
  render();
  if(state.authenticated){await refreshFriends();pollId=setInterval(async()=>{
   if(document.hidden)return;try{await request('presence',{});await refreshFriends()}catch{}
  },25000);
  if(new URLSearchParams(location.search).has('room'))setTimeout(()=>$('online')?.click(),0);}
  const err=new URLSearchParams(location.search).get('authError');if(err)notice('Không hoàn thành đăng nhập Facebook. Hãy thử lại.');
 }catch(e){state.required=true;state.configured=false;render();notice('Máy chủ chưa sẵn sàng: '+e.message)}
}
function beginLogin(){
 if(!state.configured){notice('Chưa có thông tin cấu hình Facebook từ quản trị viên.');return}
 const room=new URLSearchParams(location.search).get('room');
 const target='/api/auth/facebook/start'+(/^[a-f0-9]{12}$/.test(room||'')?'?room='+room:'');
 location.assign(target);
}
async function ensure(){
 if(readyPromise)await readyPromise;
 if(!state.required)return true;
 if(state.authenticated)return true;
 render();$('fbLogin')?.focus();throw Error('Bạn phải đăng nhập Facebook trước khi chơi.');
}
function row(friend){
 const item=document.createElement('div');item.className='fb-friend';
 const img=document.createElement('img');img.className='fb-friend-avatar';img.alt='';
 if(friend.avatar){img.src=friend.avatar}else{img.hidden=true}
 const body=document.createElement('div');body.className='fb-friend-details';
 const title=document.createElement('strong');title.textContent=friend.name;
 const status=document.createElement('small');status.textContent=friend.status==='online'?'🟢 Đang online': '⚫ Đang offline';
 body.append(title,status);
 const button=document.createElement('button');button.type='button';button.textContent='Mời chơi';
 button.onclick=()=>shareInvite(friend.name);item.append(img,body,button);return item;
}
async function refreshFriends(){
 if(!state.authenticated)return;
 const list=$('fbFriendList');if(!list)return;
 try{
  const data=await request('friends');list.replaceChildren();
  for(const f of data.friends||[])list.append(row(f));
  if(!data.friends?.length){
   const msg=document.createElement('p');msg.className='fb-friend-empty';
   msg.textContent=data.permissionGranted?'Chưa có bạn Facebook nào cùng sử dụng Paw Party.':
    'Facebook chưa cấp quyền bạn bè hoặc chưa có bạn cùng dùng ứng dụng. Bạn vẫn có thể mời bằng liên kết.';
   list.append(msg);
  }
 }catch(e){list.textContent=e.message}
}
async function shareInvite(name='bạn'){
 const url=inviteURL();
 const text='Vào Paw Party chơi Tiến lên Miền Nam cùng mình nhé!';
 try{if(navigator.share){await navigator.share({title:'Paw Party',text,url});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+' '+url);notice('Đã sao chép lời mời. Hãy chọn người nhận trong Messenger.')}catch{notice('Sao chép đường dẫn và gửi qua Messenger: '+url)}
 // Messenger recipient selection is controlled by Meta, not by Paw Party.
 window.open('https://www.facebook.com/messages/','_blank','noopener,noreferrer');
}
async function logout(){
 try{await request('logout',{});}catch{}
 state.authenticated=false;state.user=null;clearInterval(pollId);render();location.assign('/');
}
async function confirmDelete(){
 if(!window.confirm('Xóa vĩnh viễn tài khoản Paw Party, xu và toàn bộ kho đồ? Việc này không thể hoàn tác.'))return;
 try{await request('delete-account',{});state.authenticated=false;state.user=null;clearInterval(pollId);location.assign('/');}
 catch(e){const el=$('fbProfileNotice');if(el)el.textContent=e.message}
}
$('fbLogin')?.addEventListener('click',beginLogin);
$('fbLogout')?.addEventListener('click',logout);
$('fbFriendsOpen')?.addEventListener('click',()=>{$('fbFriendsPanel')?.showModal();refreshFriends()});
$('fbFriendsClose')?.addEventListener('click',()=>$('fbFriendsPanel')?.close());
$('fbInviteAll')?.addEventListener('click',()=>shareInvite());
$('fbProfileDelete')?.addEventListener('click',confirmDelete);
window.PawFacebook={init,ensure,authenticated:()=>state.authenticated,required:()=>state.required,profile:()=>state.user,refreshFriends,shareInvite};
readyPromise=init();
})();