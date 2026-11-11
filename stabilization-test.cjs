'use strict';
const assert=require('node:assert/strict'),G=require('./game.cjs');
const {createBotGames}=require('./bot-game.cjs');
const random=require('./tests/random.cjs');
assert.deepEqual(G.deal(-1,random(42)),G.deal(-1,random(42)),'Seeded deals reproduce bugs');
for(const seat of [-2,4,NaN,1.5])assert.throws(()=>G.deal(seat));
const g=G.deal(-1,random(2)),first=g.turn;
G.play(g,first,[0]);
for(let n=0;n<3;n++)G.play(g,g.turn,null);
assert.equal(g.turn,first);assert.equal(g.top,null);assert.deepEqual(g.passed,[]);
assert.throws(()=>G.play(g,g.turn,null));
// A previously-passed seat can legally interrupt with four consecutive pairs.
const chop=G.deal(0,random(3));
chop.hands=[[48,44],[0,1,4,5,8,9,12,13,16],[20,21],[24,25]];
chop.top=G.R.classify([48]);chop.last=0;chop.turn=2;chop.passed=[1];chop.first=false;
G.play(chop,1,[0,1,4,5,8,9,12,13]);
assert.equal(chop.last,1);assert(!chop.passed.includes(1));assert.equal(chop.turn,2);

(async()=>{
 let profile={_id:'tester',coins:10000};
 const users={async findOne(){return structuredClone(profile)},async updateOne(q,change){
  Object.assign(profile,structuredClone(change.$set||{}));profile.coins+=change.$inc?.coins||0;
 }};
 const service=createBotGames({users,transaction:fn=>fn({}),shop:{async ensure(){return {equippedSkin:'gamer_hoodie',equippedSkills:[]}}}});
 const original=G.deal;
 try{
  G.deal=starter=>{
   const fixture=original(starter,random(88));
   fixture.hands=[Array.from({length:13},(_,i)=>i*4),...Array.from({length:3},(_,s)=>Array.from({length:13},(_,i)=>i*4+s+1))];
   fixture.turn=starter<0?0:starter;return fixture;
  };
  const first=await service('start',profile,{bet:100,requestId:'first-match'});
  assert.equal(first.status,'finished');assert.equal(first.game.winner,0);
  const next=await service('start',profile,{bet:100,previous:first.id,requestId:'rematch'});
  assert.equal(next.status,'finished','Instant victory must also be checked on rematch');
  assert.equal(next.game.winner,0);assert.equal(profile.coins,10600);
  await service('start',profile,{bet:100,previous:first.id,requestId:'rematch'});
  assert.equal(profile.coins,10600,'Retry must not award instant win twice');
 }finally{G.deal=original;}
 console.log('PASS: seeded deal, pass/reset, out-of-turn reentry, bot rematch instant win and retry settlement');
})().catch(e=>{console.error(e);process.exitCode=1});
