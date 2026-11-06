'use strict';
const assert=require('node:assert/strict');
const G=require('./game.cjs'),C=require('./shop-catalog.cjs');
assert.equal(C.SKILLS.length,6);
assert.equal(C.SKINS.length,20);
assert.equal(new Set(C.SKINS.map(x=>x.id)).size,20);
assert.equal(new Set(C.SKILLS.map(x=>x.id)).size,6);
assert.equal(C.findItem('skin','gamer_hoodie').price,0);
assert.equal(C.findItem('skill','do_thanh').rank,'S');
assert.equal(Object.values(C.SLOT_PRICES).length,4);
function testGame(){
 const g=G.deal();let actor=g.turn,target=(actor+1)%4;
 const from=g.hands[actor][0],desired=g.hands[target][0];
 assert.throws(()=>G.Skills.apply(g,actor,'do_thanh',{fromCard:from,toCard:desired},['do_thanh']),/3♠/);
 g.first=false;
 assert.throws(()=>G.Skills.apply(g,actor,'do_thanh',{fromCard:from,toCard:desired},['hide_card']),/chưa trang bị/);
 const r=G.Skills.apply(g,actor,'do_thanh',{fromCard:from,toCard:desired},['do_thanh']);
 assert.equal(r.privateResult.transformedTo,desired);
 assert(g.hands[actor].includes(desired));
 assert(g.hands[target].includes(from));
 assert(!g.events.at(-1).toCard);
 assert.equal(new Set(g.hands.flat()).size,52);
 assert.throws(()=>G.Skills.apply(g,actor,'do_thanh',{fromCard:desired,toCard:from},['do_thanh']),/hết số lần/);
 const e=G.Skills.apply(g,actor,'peek_cards',{targetSeat:target},['peek_cards']);
 assert(e.privateResult.revealedCards.length<=3);
 assert.equal(g.events.at(-1).revealedCards,undefined);
 assert.throws(()=>G.Skills.apply(g,actor,'peek_cards',{targetSeat:target},['peek_cards']),/hồi chiêu/);
 const pub=G.view({_id:'test',name:'test',mode:'skill',bet:100,status:'playing',revision:1,players:g.hands.map((_,i)=>({id:String(i),name:'p'+i,skinId:'casino_boss',skillIds:['do_thanh']})),game:g},String(actor));
 assert(!pub.game.hands);
 assert(pub.game.skillState.used.do_thanh===1);
 assert.equal(pub.players.length,4);
 assert.equal(pub.players[0].skinId,'casino_boss');
}
testGame();
{
 const g=G.deal(),actor=g.turn;
 g.first=false;
 const from=g.hands[actor][0];
 const out=G.Skills.apply(g,actor,'hide_card',{fromCard:from},['hide_card']);
 assert.equal(out.privateResult,null);
 assert(g.discard.includes(from));
 assert.equal(new Set([...g.hands.flat(),...g.discard]).size,52);
}
console.log('PASS: 6 God Cards, 20 outfits, cooldowns, private peeks and unique 52-card swaps');
