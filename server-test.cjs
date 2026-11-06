const assert=require('node:assert/strict'),G=require('./game.cjs');
let g=G.deal();assert.equal(new Set(g.hands.flat()).size,52);let a=g.turn,t=(a+1)%4;assert.throws(()=>G.interact(g,a,a,'peek'));const peek=G.interact(g,a,t,'peek');assert.deepEqual(peek.cards,g.hands[t]);assert.throws(()=>G.interact(g,a,t,'peek'));G.play(g,a,[0]);a=g.turn;t=(a+1)%4;let before=[...g.hands[a],...g.hands[t]].sort((a,b)=>a-b),c=g.hands[a][0];G.interact(g,a,t,'swap',c);assert.deepEqual([...g.hands[a],...g.hands[t]].sort((a,b)=>a-b),before);const report=(a+2)%4;G.interact(g,report,a,'report');assert.equal(g.events.at(-1).caught,true);const count=g.hands[a].length;G.interact(g,a,t,'drop',g.hands[a][0]);assert.equal(g.hands[a].length,count-1);assert.equal(new Set([...g.hands.flat(),...g.discard]).size,52);assert.throws(()=>G.interact(g,t,a,'drop',999));
const room={_id:'test',players:Array.from({length:4},(_,i)=>({id:''+i,name:'p'+i})),game:g};const v=G.view(room,'0');assert.equal(v.game.hands,undefined);assert.deepEqual(v.game.hand,g.hands[0]);assert.equal(v.game.evidence,undefined);assert.throws(()=>G.view(room,'intruder'));
for(let n=0;n<20;n++){g=G.deal();let steps=0;while(g.winner===null&&steps++<500){const options=G.R.choices(g.hands[g.turn],g.top,g.first);G.play(g,g.turn,options[0]?.cards??null)}assert(steps<500)}

const table={hands:[[0,1],[4,5],[8,9],[12,13]],turn:0,last:0,top:null,first:true,passed:[],used:[[],[],[],[]],evidence:[null,null,null,null],discard:[],events:[],tableHistory:[],winner:null};
for(let actor=0;actor<4;actor++)G.play(table,actor,[actor*4]);
assert.equal(table.tableHistory.length,1,'Fourth play must clear older table groups');
assert.deepEqual(table.tableHistory[0].cards,[12]);
assert.deepEqual(table.events.filter(e=>e.kind==='play').map(e=>e.cards[0]),[0,4,8,12]);
assert.equal(G.view({_id:'test',name:'test',bet:0,status:'playing',revision:1,players:table.hands.map((_,i)=>({id:String(i),name:'p'+i})),game:table},'0').game.tableHistory.length,1);
assert.equal(G.specialEffect(G.R.classify([51]),null),'heart_pig');
assert.equal(G.specialEffect(G.R.classify([0,1,2,3]),null),'four_kind');
assert.equal(G.specialEffect(G.R.classify([0,1,2,3]),{type:'single',rank:12}),'cut_pig');
assert.equal(G.specialEffect(G.R.classify([0,1,4,5,8,9,12,13]),{type:'quad',rank:0}),'cut_quad');
assert.equal(G.specialEffect(G.R.classify([0,4,8,12,16,20,24]),null),'long_straight');
assert.equal(table.events[3].comboType,'single');
assert.equal(table.tableHistory[0].comboType,'single');
console.log('PASS: target validation, private peek, swap conservation, hide, report evidence, duplicate action rejection, hidden opponent hands, 20 completed games');
