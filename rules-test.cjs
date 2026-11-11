'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('./rules.js'),random=require('./tests/random.cjs')(38102);
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/tests/legacy-rules.txt','utf8'),sandbox);
const old=sandbox.window.TLMN;
const plain=x=>JSON.parse(JSON.stringify(x));
const hands=[[],[0],[0,1,4,5,8,9,12,13,48,49,50,51,44],[0,4,8,12,16,20,24,28,32,36,40,44,48]];
for(let n=0;n<300;n++){
 const deck=Array.from({length:52},(_,i)=>i);
 for(let i=51;i>0;i--){const j=random(i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}
 hands.push(deck.slice(0,1+random(13)));
}
const tables=[null,[51],[48,49],[4,5,6],[0,4,8],[0,1,2,3],[0,1,4,5,8,9],[0,1,4,5,8,9,12,13]].map(c=>c&&R.classify(c));
let comparisons=0;
for(const hand of hands){
 for(const table of tables){
  for(const opening of [false,true]){
   assert.deepEqual(plain(R.choices(hand,table,opening)),plain(old.choices(hand,table,opening)),JSON.stringify({hand,table,opening}));
   comparisons++;
  }
 }
}
for(const bad of [null,[0,0],[-1],[52],[1.5],Array(14).fill(0)])assert.deepEqual(R.choices(bad,null),[]);
assert.equal(R.ruleset.id,'pawparty-legacy-v1');
assert(Object.isFrozen(R.ruleset));
console.log('PASS: '+comparisons+' legal-move lists exactly match legacy oracle, including tie order and unsorted hands');
