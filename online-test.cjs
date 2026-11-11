const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const elements = new Map();
const scheduledImmediate = [];
function element(selector) {
  if (!elements.has(selector)) {
    elements.set(selector, {
      value: '', textContent: '', style: {}, hidden: false, open: false,
      dataset: {}, classList: { toggle() {}, add() {}, remove() {} },
      children: [], onclick: null,addEventListener(type,callback){this['on'+type]=callback},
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
const room = {
  id: '012345abcdef', name: 'Test room', bet: 100,
  status: 'waiting', revision: 1, seat: 0,
  players: [{ name: 'Desktop', guestId: 'abc123' }], game: null,
};
let currentRoom = room;
const calls = [];
async function fetch(url, options = {}) {
  calls.push(String(url));
  let result;
  if (url === '/api/register') result = { token: 'test-token' };
  else if (url === '/api/create') result = currentRoom;
  else if (String(url).startsWith('/api/room?')) result = currentRoom;
  else if (url === '/api/me') result = { coins: 9900, active: currentRoom.id };
  else throw new Error('Unexpected API request: ' + url);
  return { ok: true, json: async () => result };
}
const document = {
  querySelector: element,
  querySelectorAll() { return []; },
  createElement(tag) { return { tagName: tag, textContent: '', onclick: null, className: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, children: [], append(child) { this.children.push(child); } }; },
};
const context = {
  document, window: {}, fetch, sessionStorage, localStorage, URLSearchParams,
  location: { protocol: 'https:', search: '', origin: 'https://pawparty.vercel.app' },
  navigator: { clipboard: { writeText: async () => {} } },
  clearTimeout() {},
  setTimeout(callback, delay) { if (delay === 0) scheduledImmediate.push(callback); return 1; },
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
  assert.equal(context.window.PawOnlineAuth.currentRoom(), room.id);

  // A tab refresh retains the guest token, but loses all in-memory room state.
  // The server has since advanced from the waiting lobby to an active 4-seat game.
  currentRoom = {
    ...room, status: 'playing', revision: 4,
    players: [0, 1, 2, 3].map(i => ({ name: 'Player' + i, guestId: 'seat' + i })),
    game: { hand: [0, 1], turn: 0, last: 0, first: false, top: null,
      counts: [2, 13, 13, 13], events: [], used: [], tableHistory: [] },
  };
  elements.clear();
  vm.runInNewContext(fs.readFileSync(__dirname + '/online.js', 'utf8'), context, { filename: 'online.js' });
  assert.equal(context.window.PawOnlineAuth.currentRoom(), null, 'Room is initially lost by page reload');
  const autoResume = scheduledImmediate.pop();
  assert.equal(typeof autoResume, 'function', 'Auto resume must be scheduled');
  await autoResume();
  assert.equal(context.window.PawOnlineAuth.currentRoom(), room.id, 'Existing room must be restored');
  assert.equal(element('#status').textContent, 'ĐẾN LƯỢT BẠN');
  assert.equal(element('#game').hidden, false, 'Gameplay must be visible after resume');
  assert.equal(calls.filter(url => url === '/api/register').length, 1, 'Resume must never create a new guest');
  assert.equal(calls.filter(url => url === '/api/create').length, 1, 'Resume must never create a new room');
  assert(calls.some(url => url === '/api/room?id=' + room.id), 'Resume must fetch authoritative server room');
  console.log('PASS: online create, live game rendering, independent guest session and refresh recovery');
})().catch(e => { console.error(e); process.exitCode = 1; });
