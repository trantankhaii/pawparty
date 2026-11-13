'use strict';
const assert=require('node:assert/strict');
const R=require('./rules.js'),P=require('./puzzle-core.js');
assert.equal(P.levels.length,5,'Ship five genuinely playable chapters');
for(let index=0;index<P.levels.length;index++){
 const level=P.levels[index],used=[...level.hand,...level.waves.flatMap(w=>w.cards)];
 assert.equal(new Set(used).size,used.length,'Threats and hand cannot duplicate cards in '+level.id);
 assert(used.every(n=>Number.isInteger(n)&&n>=0&&n<52));
 assert(level.waves.every(w=>!!R.classify(w.cards)),'All opponent moves legal: '+level.id);
 const path=P.solve(index);
 assert(path&&path.length===level.waves.length,'Solver must finish '+level.id);
 let state=P.start(index);
 for(const cards of path){
  const res=P.play(index,state,cards);
  assert(res.ok,'Solver produces server-rules-legal responses');
  state=res.state;
 }
 assert.equal(state.wave,level.waves.length);
 assert.equal(P.legal(index,state).length,0);
 const bad=P.play(index,P.start(index),[999]);
 assert.equal(bad.ok,false,'Invalid cards never advance puzzle');
}
for(const index of [1,2,3,4]){
 const first=P.legal(index,P.start(index));
 assert(first.length>1,'Advanced levels need multiple legal choices '+index);
 assert(first.some(move=>P.play(index,P.start(index),move.cards).stuck),
  'Advanced levels need at least one losing trap '+index);
}
console.log('PASS: five card puzzles have legal unique decks, solver routes and genuine losing traps');
