const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const elements = new Map();
function element(selector) {
  if (!elements.has(selector)) {
    elements.set(selector, {
      value: '', textContent: '', style: {}, hidden: false, open: false,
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
  id: 'room-test', name: 'Test room', bet: 100,
  status: 'waiting', revision: 1, seat: 0,
  players: [{ name: 'Desktop', guestId: 'abc123' }], game: null,
};
const calls = [];
async function fetch(url, options = {}) {
  calls.push(String(url));
  let result;
  if (url === '/api/register') result = { token: 'test-token' };
  else if (url === '/api/create') result = room;
  else if (String(url).startsWith('/api/room?')) result = room;
  else if (url === '/api/me') result = { coins: 9900, active: room.id };
  else throw new Error('Unexpected API request: ' + url);
  return { ok: true, json: async () => result };
}
const document = {
  querySelector: element,
  querySelectorAll() { return []; },
  createElement(tag) { return { tagName: tag, textContent: '', onclick: null, className: '' }; },
};
const context = {
  document, window: {}, fetch, sessionStorage, localStorage, URLSearchParams,
  location: { protocol: 'https:', search: '', origin: 'https://pawparty.vercel.app' },
  navigator: { clipboard: { writeText: async () => {} } },
  clearTimeout() {},
  setTimeout() { return 1; },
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
  console.log('PASS: online button, modal, independent guest session, room creation');
})().catch(e => { console.error(e); process.exitCode = 1; });
