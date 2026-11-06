const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const elements=new Map();
function node(id=''){
  if(elements.has(id))return elements.get(id);
  const listeners=new Map(),attributes=new Map(),classes=new Set();
  const n={id,hidden:true,textContent:'',className:'',dataset:{},children:[],
    style:{},value:'',type:'',onclick:null,
    classList:{add:n=>classes.add(n),remove:n=>classes.delete(n),toggle(n,on){if(on)classes.add(n);else classes.delete(n);return on},contains:n=>classes.has(n)},
    setAttribute(k,v){attributes.set(k,String(v))},getAttribute(k){return attributes.get(k)},
    addEventListener(type,cb){listeners.set(type,cb)},emit(type,payload={}){listeners.get(type)?.(payload)},
    append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},
    querySelectorAll(){return this.children},contains(n){return this===n||this.children.includes(n)}};
  elements.set(id,n);return n;
}
const menu=node('interactionMenu'),toggle=node('actionToggle');
menu.children=[node('peek'),node('swap')];
const music=node('musicToggle');
const document={
  getElementById(id){return node(id)},
  createElement(tag){return node('new:'+tag+':'+Math.random())},
  addEventListener(){},hidden:false
};
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/ui.js','utf8'),{window,document});
let card=window.PawUI.card(0,true);
assert.match(card.className,/selected/);
assert.equal(card.children[0].textContent,'3 ♠');
assert.equal(card.children[1].textContent,'♠');
assert.equal(menu.hidden,true);
toggle.emit('click');
assert.equal(menu.hidden,false);
assert.equal(toggle.getAttribute('aria-expanded'),'true');
menu.children[0].emit('click');
assert.equal(menu.hidden,true);
window.PawUI.closeMenu();
const clock={now:()=>1000};
vm.runInNewContext(fs.readFileSync(__dirname+'/audio.js','utf8'),{
  window,document,Date:clock,setInterval(){return 1},clearInterval(){},console
});
assert.equal(window.PawAudio.setMusic(true),false,'No WebAudio must gracefully disable music');
window.PawAudio.sfx('play');
assert.equal(music.getAttribute('aria-pressed'),'false');
console.log('PASS: styled cards, compact interaction menu, graceful audio fallback');
