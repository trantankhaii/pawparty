(() => {
'use strict';
const $=id=>document.getElementById(id);
const shop=$('shopDialog'),deck=$('deckDialog');
if(!shop||!deck)return;
const make=(tag,text,klass)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(klass)e.className=klass;return e};
let state=null,activeTab='skills',busy=false,selected=[],previewId=null;
const money=n=>Number(n||0).toLocaleString('vi-VN')+' xu';
const key=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,13);
function message(id,text){const el=$(id);if(el)el.textContent=text}
async function fetchShop(){
 await window.PawOnlineAuth.ensure();
 state=await window.PawOnlineAuth.request('shop');try{localStorage.setItem('paw-v9-equipped-skin',state.inventory?.equippedSkin||'gamer_hoodie')}catch{}
 selected=[...(state.inventory?.equippedSkills||['hide_card'])];
 const me=await window.PawOnlineAuth.request('me');
 if($('shopBalance'))$('shopBalance').textContent='🪙 Xu online: '+money(me.coins)+' · Không dùng xu chơi bot';
 if($('coins'))$('coins').textContent=Number(me.coins).toLocaleString('vi-VN');
 return state;
}
function badge(rank){const b=make('span',rank,'v9-rank rank-'+rank);return b}
function itemCard(item,type){
 const card=make('article',undefined,'v9-item');
 const image=make('img');image.className='v92-shop-art';image.alt='Ảnh minh họa '+item.name;image.loading='lazy';
 image.src=type==='skin'?window.PawArtwork?.skin(item)||'':window.PawArtwork?.skill(item)||'';
 const previewButton=make('button',undefined,'v92-preview-trigger');previewButton.type='button';previewButton.setAttribute('aria-label','Xem '+item.name);
 previewButton.append(image);previewButton.addEventListener('click',()=>{previewId=item.id;renderPreview();});
 card.append(previewButton);
 const head=make('div',undefined,'v9-item-head');
 const icon=make('img');icon.className='v92-shop-emblem';icon.alt='';icon.src=image.src;
 const info=make('div',undefined,'v9-item-info');
 info.append(make('strong',item.name),badge(item.rank));
 head.append(icon,info);
 card.append(head);
 card.append(make('p',type==='skill'?item.description:item.style+' · '+item.accessory,'v9-item-desc'));
 const footer=make('div',undefined,'v9-item-footer');
 footer.append(make('span',item.price===0?'Miễn phí':money(item.price),'v9-item-price'));
 const action=make('button',undefined,'v9-item-action');
 action.type='button';
 if(item.owned){
  action.textContent=item.equipped?'✓ Đang dùng':type==='skin'?'Mặc':'Đã sở hữu';
  action.disabled=type==='skill'||item.equipped;
  if(type==='skin'&&!item.equipped)action.addEventListener('click',()=>perform(()=>window.PawOnlineAuth.request('inventory/equip-skin',{skinId:item.id,expectedInventoryVersion:state.inventory.version})));
 }else{
  action.textContent='Mua';
  action.addEventListener('click',()=>perform(()=>window.PawOnlineAuth.request('shop/buy',{type,itemId:item.id,idempotencyKey:key()})));
 }
 footer.append(action);card.append(footer);return card;
}
function slotCard(){
 const target=(state.inventory?.unlockedSkillSlots||1)+1;
 const card=make('article',undefined,'v9-item slot-upgrade');
 if(target>5){card.append(make('strong','Bạn đã mở đủ 5 ô Thần Bài'));return card}
 card.append(make('strong','🔓 Mở ô trang bị số '+target));
 card.append(make('p','Trang bị thêm kỹ năng trong những ván Thần Bài. Nâng cấp là vĩnh viễn.','v9-item-desc'));
 const btn=make('button','Mở ô · '+money(state.slotPrices[target]),'primary');btn.type='button';
 btn.addEventListener('click',()=>perform(()=>window.PawOnlineAuth.request('inventory/unlock-slot',{targetSlots:target,idempotencyKey:key()})));
 card.append(btn);return card;
}
function renderPreview(){
 const preview=$('shopPreview');if(!preview)return;preview.replaceChildren();
 if(activeTab==='slots'||!state){preview.hidden=true;return}
 const type=activeTab==='skills'?'skill':'skin',items=type==='skill'?state.skills:state.skins;
 const item=items.find(x=>x.id===previewId)||items[0];if(!item){preview.hidden=true;return}
 preview.hidden=false;
 const cover=make('img');cover.className='v92-lookbook-art';cover.alt='Xem trước '+item.name;cover.src=type==='skill'?window.PawArtwork?.skill(item)||'':window.PawArtwork?.skin(item)||'';
 const detail=make('div',undefined,'v92-lookbook-copy');
 detail.append(make('span',type==='skin'?'✦ BỘ SƯU TẬP TRANG PHỤC':'✦ THẺ THẦN BÀI','v92-eyebrow'));
 const h=make('h3',item.name);detail.append(h,badge(item.rank));
 detail.append(make('p',type==='skill'?item.description:'Phong cách '+item.style+' · Phụ kiện '+item.accessory+'. Trang phục dùng được trên 4 nhân vật thú.','v92-lookbook-desc'));
 detail.append(make('strong',item.owned?(item.equipped?'✓ Đang trang bị':'✓ Đã sở hữu'):(item.price===0?'Miễn phí':money(item.price)),'v92-lookbook-price'));
 detail.append(make('small','Chạm vào thẻ bên dưới để xem bộ sưu tập. Chỉ nút Mua/Mặc mới thay đổi tài khoản.','v92-lookbook-hint'));
 preview.append(cover,detail);
}
function renderShop(){
 const root=$('shopContent');root.replaceChildren();
 for(const b of document.querySelectorAll('[data-shop-tab]'))b.setAttribute('aria-pressed',String(b.dataset.shopTab===activeTab));
 if(!state)return;
 if(activeTab==='slots'){root.append(slotCard());renderPreview();return}
 const items=activeTab==='skills'?state.skills:state.skins;
 for(const item of items)root.append(itemCard(item,activeTab==='skills'?'skill':'skin'));renderPreview();
}
async function perform(fn){
 if(busy)return;
 busy=true;message('shopMessage','Đang xác thực giao dịch…');
 try{await fn();await fetchShop();renderShop();renderDeck();message('shopMessage','✓ Thành công. Số xu và vật phẩm đã được cập nhật trên máy chủ.');message('deckMessage','')}
 catch(e){message('shopMessage',e.message);message('deckMessage',e.message)}
 finally{busy=false}
}
function renderDeck(){
 const slots=$('deckSlots'),content=$('deckContent');slots.replaceChildren();content.replaceChildren();
 if(!state)return;
 const cap=state.inventory.unlockedSkillSlots;
 for(let i=0;i<5;i++){
  const el=make('div',i<cap?'🃏 Ô '+(i+1):'🔒 Ô '+(i+1),'v9-slot'+(i<cap?' open':' locked'));
  if(i<cap){const item=state.skills.find(s=>s.id===selected[i]);if(item)el.append(make('small',item.name))}
  slots.append(el);
 }
 for(const item of state.skills){
  const c=make('label',undefined,'v9-deck-item'+(selected.includes(item.id)?' chosen':''));
  const box=make('input');box.type='checkbox';box.checked=selected.includes(item.id);box.disabled=!item.owned;
  box.addEventListener('change',()=>{
   if(box.checked){if(selected.length>=cap){box.checked=false;message('deckMessage','Chỉ có '+cap+' ô. Hãy mở thêm ô trong Cửa hàng.');return}selected.push(item.id)}
   else selected=selected.filter(x=>x!==item.id);
   message('deckMessage','');renderDeck();
  });
  const info=make('div');info.append(make('strong',item.icon+' '+item.name+' · '+item.rank));
  info.append(make('small',item.owned?item.description:'Chưa mua · '+money(item.price)));
  const picture=make('img');picture.className='v92-deck-art';picture.alt='';picture.src=window.PawArtwork?.skill(item)||'';
  c.append(box,picture,info);content.append(c);
 }
}
async function open(tab='skills'){
 activeTab=tab;previewId=null;shop.showModal();message('shopMessage','Đang tải cửa hàng…');
 try{await fetchShop();renderShop();message('shopMessage','')}
 catch(e){message('shopMessage','Không kết nối được cửa hàng: '+e.message)}
}
async function openDeck(){
 deck.showModal();message('deckMessage','Đang tải trang bị…');
 try{await fetchShop();renderDeck();message('deckMessage','')}
 catch(e){message('deckMessage','Không tải được trang bị: '+e.message)}
}
$('shopOpen')?.addEventListener('click',()=>open());
$('deckOpen')?.addEventListener('click',openDeck);
$('shopClose')?.addEventListener('click',()=>shop.close());
$('deckClose')?.addEventListener('click',()=>deck.close());
for(const b of document.querySelectorAll('[data-shop-tab]'))b.addEventListener('click',()=>{activeTab=b.dataset.shopTab;previewId=null;renderShop()});
$('deckSave')?.addEventListener('click',async()=>{
 if(busy||!state)return;
 busy=true;
 try{
  if(!selected.length)throw Error('Cần trang bị ít nhất một Thần Bài');
  const result=await window.PawOnlineAuth.request('inventory/equip-skill',{skillIds:selected,expectedInventoryVersion:state.inventory.version});
  state.inventory=result.inventory;renderDeck();message('deckMessage','✓ Đã lưu bộ Thần Bài.');
 }catch(e){message('deckMessage',e.message)}finally{busy=false}
});
window.PawShop={open,openDeck,refresh:fetchShop,current:()=>state};
})();