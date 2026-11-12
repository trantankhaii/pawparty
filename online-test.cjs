const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const elements = new Map();
function element(selector) {
  if (!elements.has(selector)) {
    elements.set(selector, {
      value: '', textContent: '', style: {}, hidden: false, open: false,
      children: [], onclick: null, dataset:{}, classList:{toggle(){},remove(){}},addEventListener(type,callback){this['on'+type]=callback},
      showModal() { this.open = true; },
      close() { this.open = false; },
      replaceChildren(...children) { this.children = children; },
      append(child) { this.children.push(child); },
      setAttribute() {},
    });
  }
  return elements.get(selector);
}
const store = new Map();
const sessionStorage = {
  getItem(key) { return store.has(key) ? store.get(key) : null; },
  setItem(key, value) { store.set(key, String(value)); },
  removeItem(key) { store.delete(key); },
};
const localStorage = {
  getItem() { return null; },
  setItem() {},
  removeItem() {},
};
let room = {
  id: 'room-test', name: 'Test room', bet: 100,
  status: 'waiting', revision: 1, seat: 0,
  players: [{ name: 'Desktop', guestId: 'abc123' }], game: null,
};
const calls = [];
let offline=false;
async function fetch(url, options = {}) {
  calls.push(String(url));
  if(offline)throw Error('Failed to fetch');
  let result;
  if (url === '/api/register') result = { token: 'test-token' };
  else if (url === '/api/create') result = room;
  else if (String(url).startsWith('/api/room?')) result = room;
  else if (url === '/api/me') result = { coins: 9900, active: room.id };
  else throw new Error('Unexpected API request: ' + url);
  return { ok: true, json: async () => structuredClone(result) };
}
const listeners={};
const document = {
  hidden:false,
  addEventListener(type,handler){listeners[type]=handler},
  querySelector: element,
  querySelectorAll() { return []; },
  createElement(tag) { return { tagName: tag, textContent: '', onclick: null, className: '',dataset:{},prepend(){} }; },
};
const timers=[];
const rules={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+'/rules.js','utf8'),rules);
const context = {
  document, window: {TLMN:rules.window.TLMN,addEventListener(type,handler){listeners[type]=handler}}, fetch, sessionStorage, localStorage, URLSearchParams,
  location: { protocol: 'https:', search: '', origin: 'https://pawparty.vercel.app' },
  navigator: { clipboard: { writeText: async () => {} } },
  clearTimeout() {},
  setTimeout(fn) { timers.push(fn);return timers.length; },
};
vm.runInNewContext(fs.readFileSync(__dirname + '/online.js', 'utf8'), context, { filename: 'online.js' });

(async () => {
  assert.equal(typeof element('#online').onclick, 'function', 'Online button must be wired at boot');
  element('#online').onclick();
  assert.equal(element('#onlineDialog').open, true, 'Online modal must open');
  for (const action of ['create', 'join', 'quick']) {
    assert.equal(typeof element('#net' + action).onclick, 'function', action + ' handler must exist');
  }
  element('#onlineName').value = 'Desktop';
  element('#onlineBet').value = '100';
  await element('#netcreate').onclick();
  assert(calls.includes('/api/register'), 'Guest must register');
  assert(calls.includes('/api/create'), 'Create room API must be called');
  assert.equal(sessionStorage.getItem('paw-online-guest-v2'), 'test-token', 'Token must be tab scoped');
  assert.equal(element('#game').hidden, false, 'Game must be shown after creating room');
  assert.equal(element('#lobby').hidden, true, 'Lobby must be hidden in room');
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(element('#onlineMessage').textContent, /^Chọn phòng/, 'Rendering must not fail silently');
  assert.equal(element('#players').children.length,3);
  assert(timers.length,'Room polling must actually start');
  room={...room,revision:2,round:1,status:'playing',players:[0,1,2,3].map(i=>({name:'P'+i})),game:{hand:[0,1,4,5,8],turn:0,last:0,top:null,first:false,counts:[5,5,5,5],events:[],tableHistory:[],used:[]}};
  listeners.focus();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(element('#hand').children.length,5,'Refocus must refresh authoritative hand without waiting 1.2 seconds');
  offline=true;
  listeners.focus();
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(element('#netNotice').textContent,/đang thử kết nối lại/,'Offline polling must show an accurate retry notice');
  offline=false;
  listeners.online();
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(element('#netNotice').textContent,/Kết nối đã được khôi phục/,'Restored connectivity must clear stale network error');
  await timers.pop()();
  element('#hand').children[0].onclick();
  element('#hand').children[1].onclick();
  assert.match(element('#selectionInfo').textContent,/2 lá/);
  room={...room,revision:3,game:{...room.game,hand:[0,4,5,8,16]}};
  listeners.visibilitychange();
  await new Promise(resolve=>setImmediate(resolve));
  await timers.pop()();
  assert.match(element('#selectionInfo').textContent,/1 lá/,'Opponent swap must remove stale selected card');
  room={...room,revision:4,status:'finished',canReady:true,game:{...room.game,winner:1}};
  await timers.pop()();
  assert.equal(element('#hand').children.length,0);
  assert.equal(element('#play').disabled,true);
  assert.equal(element('#onlineReady').hidden,false);
  assert(!element('#netNotice').textContent.includes('đang thử kết nối lại'),'Finish rendering must not fail');
  console.log('PASS: full online render, polling, stale-selection reconciliation and match-end controls');
})().catch(e => { console.error(e); process.exitCode = 1; });
