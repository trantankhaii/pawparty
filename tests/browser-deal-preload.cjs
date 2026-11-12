'use strict';
// Test-only deterministic deals; never imported by production application code.
const G=require('../game.cjs');
const seeded=require('./random.cjs');
const original=G.deal;
let cursor=0;
G.deal=starter=>{
 for(let attempt=0;attempt<100;attempt++){
  const game=original(starter,seeded(++cursor));
  if(!game.hands.some(hand=>G.R.instant(hand)))return game;
 }
 throw Error('Could not generate a non-instant fixture');
};
