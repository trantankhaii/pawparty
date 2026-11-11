'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const G=require('./game.cjs'),seeded=require('./tests/random.cjs');
const total=Number(process.env.SIMULATION_GAMES||10000);
if(!Number.isInteger(total)||total<1)throw Error('SIMULATION_GAMES must be a positive integer');
const began=performance.now(),wins=[0,0,0,0];let moves=0,skills=0,instant=0,maxSteps=0;
function invariant(g){
 const cards=[...g.hands.flat(),...g.discard];
 assert.equal(cards.length,52);assert.equal(new Set(cards).size,52);
 assert(cards.every(c=>Number.isInteger(c)&&c>=0&&c<52));
 assert(Number.isInteger(g.turn)&&g.turn>=0&&g.turn<4);
 assert.equal(new Set(g.passed).size,g.passed.length);
 if(g.winner===null)assert(g.hands.every(h=>h.length>0));
}
for(let seed=1;seed<=total;seed++){
 const draw=seeded(seed),g=G.deal(seed%2?-1:seed%4,draw);
 const white=g.hands.findIndex(h=>G.R.instant(h));
 if(white>=0){g.winner=white;instant++;wins[white]++;invariant(g);continue;}
 let steps=0;
 try{
  while(g.winner===null){
   assert(++steps<500,'Match did not terminate');invariant(g);
   const actor=g.turn;
   if(seed%4===0&&!g.first&&draw(8)===0){
    const state=G.Skills.init(g),skill=draw(2)?'hide_card':'boxing';
    if(!state.used[actor][skill]&&(skill!=='hide_card'||g.hands[actor].length>1)){
     G.Skills.apply(g,actor,skill,{fromCard:g.hands[actor][0],targetSeat:(actor+1)%4},[skill]);skills++;invariant(g);
    }
   }
   // Bot policy receives only its own cards and the public top, never opposing hands.
   const options=G.R.choices(g.hands[actor],g.top,g.first);
   const selected=options.length?options[draw(Math.min(options.length,3))].cards:null;
   if(steps===1){const before=JSON.stringify(g);assert.throws(()=>G.play(g,actor,[99]));assert.equal(JSON.stringify(g),before);}
   const oldCount=g.hands[actor].length;
   G.play(g,actor,selected);moves++;invariant(g);
   assert.equal(g.hands[actor].length,oldCount-(selected?.length||0));
   if(g.winner!==null){assert.equal(g.winner,actor);assert.equal(g.hands[actor].length,0);wins[actor]++;}
  }
 }catch(error){throw Error('Simulation seed '+seed+', step '+steps+': '+error.message,{cause:error});}
 maxSteps=Math.max(maxSteps,steps);
 if(seed%1000===0)console.log('Completed '+seed+'/'+total+' seeded matches');
}
const report={ruleset:G.R.ruleset.id,games:total,moves,skills,instant,wins,maxSteps,durationMs:Math.round(performance.now()-began),node:process.version,seedRange:[1,total],scope:'Engine only; not network, MongoDB, browser or load verification',passed:true};
console.log(JSON.stringify(report,null,2));
if(process.env.QA_WRITE_REPORT==='1'){fs.mkdirSync(__dirname+'/docs/evidence',{recursive:true});fs.writeFileSync(__dirname+'/docs/evidence/simulation.json',JSON.stringify(report,null,2)+'\n');}
