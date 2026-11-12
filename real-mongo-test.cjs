'use strict';
// Genuine MongoDB integration; CI supplies a disposable, local single-node replica set.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {MongoClient} = require('mongodb');
const uri = process.env.MONGODB_URI || '';
if (!/^mongodb:\/\/(?:localhost|127\.0\.0\.1):27017(?:\/|\?)/.test(uri)) {
  throw Error('This destructive test requires a local MongoDB at port 27017');
}
process.env.AUTH_MODE = 'guest';
process.env.MONGODB_DB_NAME = 'pawparty_ci_' + crypto.randomBytes(8).toString('hex');

const G = require('./game.cjs');
const seeded = require('./tests/random.cjs');
const originalDeal = G.deal;
// The concurrency suite must not randomly terminate the match with an instant win.
G.deal = starter => {
  for (let seed = 1; seed < 100; seed++) {
    const game = originalDeal(starter, seeded(seed));
    if (!game.hands.some(hand => G.R.instant(hand))) return game;
  }
  throw Error('Cannot prepare a non-instant match');
};
const handler = require('./server.cjs');
const inspector = new MongoClient(uri);
const dbName = process.env.MONGODB_DB_NAME;

async function request(method, path, body, token) {
  let status = 0, data = '';
  const req = {
    method, url: path, body: method === 'POST' ? body : undefined,
    headers: {host: 'localhost:3000', ...(token ? {authorization:'Bearer ' + token} : {})},
    socket: {remoteAddress:'127.0.0.1'}
  };
  const res = {
    setHeader() {},
    writeHead(code) {status = code;},
    end(payload) {data = payload || '';}
  };
  await handler(req, res);
  return {status, value: JSON.parse(data || '{}')};
}
async function ok(method, path, body, token) {
  const result = await request(method, path, body, token);
  assert.equal(result.status, 200, method + ' ' + path + ': ' + JSON.stringify(result.value));
  return result.value;
}

async function main() {
  await inspector.connect();
  const db = inspector.db(dbName);
  try {
    assert.equal((await ok('GET', '/api/health')).database, 'ready');
    const tokens = [];
    for (let i = 0; i < 5; i++) {
      const profile = await ok('POST', '/api/register', {name:'Player' + i});
      tokens.push(profile.token);
    }

    const created = await ok('POST', '/api/create', {name:'Concurrent test', mode:'classic', bet:100}, tokens[0]);
    const id = created.id;
    await ok('POST', '/api/join', {id}, tokens[1]);
    await ok('POST', '/api/join', {id}, tokens[2]);
    // Two independent clients race for the fourth and final seat.
    const joins = await Promise.all([3,4].map(i => request('POST', '/api/join', {id}, tokens[i])));
    assert.equal(joins.filter(r => r.status === 200).length, 1, 'Exactly one fourth-seat join must succeed');
    assert.equal(joins.filter(r => r.status !== 200).length, 1);
    const winner = joins[0].status === 200 ? 3 : 4;
    const loser = winner === 3 ? 4 : 3;
    const room = await db.collection('rooms').findOne({_id:id});
    assert.equal(room.players.length, 4);
    assert.equal(new Set(room.players.map(p => p.id)).size, 4);
    assert.equal(room.status, 'playing');
    const accounts = await db.collection('users').find({}).toArray();
    assert.equal(accounts.length, 5);
    const byName = new Map(accounts.map(a => [a.name, a]));
    for (let i = 0; i < 5; i++) {
      const user = byName.get('Player' + i);
      assert.equal(user.coins, i === loser ? 10000 : 9900, 'No duplicate seat escrow or lost stake');
      assert.equal(user.active, i === loser ? null : id);
    }
    console.log('PASS: MongoDB concurrent fourth-seat admission, escrow and per-account room ownership');

    for (const i of [0,1,2,winner]) {
      const view = await ok('GET', '/api/room?id=' + id, undefined, tokens[i]);
      assert(!Object.hasOwn(view.game, 'hands'), 'Never publish all opponent hands');
      assert.deepEqual(view.game.hand, room.game.hands[view.seat]);
    }
    assert.equal((await request('GET', '/api/room?id=' + id, undefined, tokens[loser])).status, 400);
    const actorName = room.players[room.game.turn].name;
    const actorIndex = Number(actorName.slice('Player'.length));
    const current = await ok('GET', '/api/room?id=' + id, undefined, tokens[actorIndex]);
    const cards = G.R.choices(current.game.hand, current.game.top, current.game.first)[0].cards;
    const command = {id, revision:current.revision, cards};
    const plays = await Promise.all([
      request('POST', '/api/play', command, tokens[actorIndex]),
      request('POST', '/api/play', command, tokens[actorIndex])
    ]);
    assert.equal(plays.filter(r => r.status === 200).length, 1, 'Only one concurrent play may commit');
    const after = await db.collection('rooms').findOne({_id:id});
    assert.equal(after.revision, current.revision + 1);
    assert.equal(after.game.discard.length, cards.length);
    assert.equal(new Set([...after.game.hands.flat(), ...after.game.discard]).size, 52);
    console.log('PASS: real MongoDB simultaneous play, revision conflict and 52-card conservation');

    const txKey = 'real-mongo-duplicate-purchase';
    const purchase = {type:'skill',itemId:'peek_cards',idempotencyKey:txKey};
    const purchases = await Promise.all([
      request('POST', '/api/shop/buy', purchase, tokens[loser]),
      request('POST', '/api/shop/buy', purchase, tokens[loser])
    ]);
    assert(purchases.every(r => r.status === 200), 'Duplicated purchase must return its original receipt');
    assert.deepEqual(purchases[0].value, purchases[1].value);
    const customer = await db.collection('users').findOne({_id:byName.get('Player' + loser)._id});
    assert.equal(customer.coins, 6000, 'Buying once charges exactly 4,000 coins');
    const inventory = await db.collection('inventories').findOne({_id:customer._id});
    assert.equal(inventory.ownedSkills.filter(s => s === 'peek_cards').length, 1);
    assert.equal(await db.collection('shopTransactions').countDocuments({userId:customer._id}), 1);
    console.log('PASS: genuine MongoDB parallel purchase retry, one receipt and one debit');
  } finally {
    await db.dropDatabase(); // The name is randomized and the URI was restricted to localhost above.
    await inspector.close();
  }
}
main().then(() => process.exit(0)).catch(err => {
  console.error('FAIL: real MongoDB integration', err);
  process.exit(1);
});
