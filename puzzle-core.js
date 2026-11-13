(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./rules.js'):root.TLMN);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PawPuzzles=api;
})(typeof window==='object'?window:globalThis,function(R){
 'use strict';
 if(!R||typeof R.choices!=='function')throw Error('Tiến lên rules unavailable');
 // A single 52-card deck: no card is duplicated between the hand and threats.
 const levels=Object.freeze([
  {id:'heo',name:'Tiếng súng mở màn',tier:'TẬP SỰ',subtitle:'Chặt heo rồi giữ đôi lớn để kết thúc.',hand:[16,17,18,19,24,25],
   waves:[{actor:'Cún cao bồi',cards:[51],line:'Heo cơ đã ra bàn!'}, {actor:'Mèo tinh quái',cards:[20,21],line:'Một đôi 8 đang chờ.'}]},
  {id:'ace',name:'Giữ quân chủ lực',tier:'CHIẾN THUẬT',subtitle:'Dùng hết quân mạnh quá sớm sẽ thua ở lượt cuối.',hand:[44,45,50,51],
   waves:[{actor:'Heo đại ca',cards:[40,41],line:'Đối thủ thử bạn bằng đôi K.'},{actor:'Mèo bí ẩn',cards:[48,49],line:'Đôi heo xuất hiện!'}]},
  {id:'straight',name:'Sảnh không đường lui',tier:'CAO THỦ',subtitle:'Chia tay bài thành hai sảnh liên tiếp và đủ sức chặn.',hand:[4,8,12,16,20,24,28,32,36],
   waves:[{actor:'Cún vận may',cards:[1,5,9],line:'Một sảnh 3–5.'},{actor:'Heo cờ bạc',cards:[10,14,18,22],line:'Sảnh 5–8 mạnh hơn.'}]},
  {id:'triple',name:'Lá bài dành cho cuối',tier:'CAO THỦ',subtitle:'Sám cô cao nhất không phải lúc nào cũng nên đánh trước.',hand:[36,37,38,44,45,46],
   waves:[{actor:'Mèo thử tài',cards:[32,33,34],line:'Sám cô J mở đầu.'},{actor:'Heo trùm cuối',cards:[40,41,42],line:'Sám cô K đợi ở cửa cuối.'}]},
  {id:'quad',name:'Cuộc vây bắt tứ quý',tier:'THẦN BÀI',subtitle:'Bốn đôi thông là lá chắn cuối; đừng tiêu phí vào heo.',hand:[12,13,14,15,20,21,24,25,28,29,32,33],
   waves:[{actor:'Cún truy nã',cards:[51],line:'Một con heo cơ duy nhất.'},{actor:'Mèo cao bồi',cards:[16,17,18,19],line:'Tứ quý 7 đã được tung ra!'}]}
 ]);
 function level(index){const l=levels[index];if(!l)throw Error('Màn chơi không hợp lệ');return l;}
 function start(index){return {hand:[...level(index).hand],wave:0};}
 function legal(index,state){const l=level(index);if(!state||state.wave>=l.waves.length)return [];return R.choices(state.hand,R.classify(l.waves[state.wave].cards),false);}
 function solve(index,state=start(index),memo=new Map()){
  const l=level(index);
  if(state.wave>=l.waves.length)return [];
  const key=state.wave+'|'+[...state.hand].sort((a,b)=>a-b).join(',');
  if(memo.has(key))return memo.get(key);
  for(const move of legal(index,state)){
   const remaining=state.hand.filter(c=>!move.cards.includes(c));
   const rest=solve(index,{hand:remaining,wave:state.wave+1},memo);
   if(rest){const answer=[move.cards,...rest];memo.set(key,answer);return answer;}
  }
  memo.set(key,null);return null;
 }
 function play(index,state,cards){
  const current=legal(index,state);
  if(!Array.isArray(cards)||!cards.length||!current.some(m=>m.cards.length===cards.length&&m.cards.every(c=>cards.includes(c))))
   return {ok:false,reason:'Bộ bài chưa hợp lệ hoặc không chặn được nước trên bàn.'};
  const next={wave:state.wave+1,hand:state.hand.filter(c=>!cards.includes(c))};
  return {ok:true,state:next,won:next.wave===level(index).waves.length,stuck:next.wave<level(index).waves.length&&!solve(index,next)};
 }
 return {levels,start,legal,solve,play};
});
