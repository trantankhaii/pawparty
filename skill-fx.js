(function skillFxModule(){
'use strict';
const specs={
 hide_card:{text:'GIẤU BÀI',klass:'fade',color:'#b3edbf'},
 secret_swap:{text:'ĐỔI LÉN',klass:'swap',color:'#94beff'},
 peek_cards:{text:'NHÌN TRỘM',klass:'peek',color:'#a3ebff'},
 boxing:{text:'BỐP! MẤT LƯỢT!',klass:'punch',color:'#ffc47f'},
 water_gun:{text:'TÉ NƯỚC!',klass:'splash',color:'#84ecff'},
 do_thanh:{text:'ĐỖ THÁNH!',klass:'legend',color:'#ffe29b'}
};
const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2'],suits=['♠','♣','♦','♥'];
function cardLabel(card){return Number.isInteger(card)&&card>=0&&card<52?ranks[Math.floor(card/4)]+suits[card%4]:''}
function play(event){
 if(!event?.skillId)return;
 const spec=specs[event.skillId],container=document.getElementById('skillFxLayer'),game=document.getElementById('game');
 if(!spec||!container||!game||document.hidden)return;
 const effect=document.createElement('div');effect.className='skill-fx skill-fx-'+spec.klass;
 const tag=document.createElement('div');tag.className='skill-fx-tag';
 const pic=document.createElement('img');pic.alt='';pic.src=window.PawArtwork?.skill(event.skillId)||'';
 const text=document.createElement('strong');text.textContent=spec.text;
 tag.append(pic,text);
 if(event.removedCard!==undefined){const lost=document.createElement('small');lost.textContent='MẤT LÁ '+cardLabel(event.removedCard);tag.append(lost)}
 effect.append(tag);
 const target=Number.isInteger(event.target)?game.querySelector('#players [data-seat="'+event.target+'"]'):null;
 const r=game.getBoundingClientRect(),tr=target?.getBoundingClientRect();
 const x=tr?(tr.left+tr.width/2-r.left)/Math.max(1,r.width)*100:50;
 const y=tr?(tr.top+tr.height/2-r.top)/Math.max(1,r.height)*100:43;
 effect.style.left=Math.max(15,Math.min(85,x))+'%';
 effect.style.top=Math.max(18,Math.min(72,y))+'%';
 for(let i=0;i<10;i++){
   const particle=document.createElement('span');
   particle.className='skill-fx-spark';
   particle.style.setProperty('--ang',i*36+'deg');
   particle.style.setProperty('--dist',(50+i%3*18)+'px');
   particle.style.background=spec.color;
   effect.append(particle);
 }
 container.append(effect);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 window.setTimeout(()=>effect.remove(),reduced?650:1500);
}
window.PawSkillFX={play};
})();