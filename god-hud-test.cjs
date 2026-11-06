(function hudTestModule(){
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const elements=new Map();
function element(id){
 if(elements.has(id))return elements.get(id);
 const handlers={},attrs=new Map(),classes=new Set();
 const el={id,hidden:true,children:[],textContent:'',className:'',dataset:{},value:'',
   classList:{toggle(n,b){if(b)classes.add(n);else classes.delete(n)},add(n){classes.add(n)},remove(n){classes.delete(n)},contains(n){return classes.has(n)}},
   addEventListener(k,fn){handlers[k]=fn},emit(k,data={}){return handlers[k]?.(data)},
   setAttribute(k,v){attrs.set(k,String(v))},getAttribute(k){return attrs.get(k)},
   replaceChildren(...children){this.children=children},append(...children){this.children.push(...children)},
   querySelectorAll(query){return query==='.player'?this.children:[]}
 };
 elements.set(id,el);return el;
}
const document={getElementById:element,createElement(tag){const n=element('generated-'+elements.size);n.tagName=tag;return n;}};
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/artwork.js','utf8'),{window,document});
vm.runInNewContext(fs.readFileSync(__dirname+'/god-cards.js','utf8'),{window,document,Date,Math});
assert.match(window.PawArtwork.skill('boxing'),/^data:image\/svg\+xml/);
assert.match(window.PawArtwork.skin({id:'hacker_neon',color:'#46dccc',accessory:'visor'}),/^data:image\/svg\+xml/);
const names=['hide_card','boxing','water_gun','do_thanh'];
const sent=[];
const room={id:'r1',seat:0,mode:'skill',status:'playing',revision:5,players:[{name:'A'},{name:'B'},{name:'C'},{name:'D'}],
 game:{turn:0,first:false,hand:[1,2,3],equippedSkills:names,skillState:{used:{},lastUse:{},personalTurns:4},events:[],counts:[3,13,13,13]}};
const state={room,chosen:[],onUse:async payload=>{sent.push(payload);return true}};
async function main(){
 const hud=window.PawGodCards;hud.sync(state);
 element('godHudToggle').emit('click');
 assert.equal(element('godHud').classList.contains('is-collapsed'),true,'God Card rail can collapse');
 element('godHudToggle').emit('click');
 assert.equal(element('godHud').classList.contains('is-collapsed'),false,'God Card rail can expand');
 assert.equal(element('godHud').hidden,false);
 assert.equal(element('godHudCards').children.length,4);
 const first=element('godHudCards').children[0];
 first.emit('click');
 assert.match(element('godFeedback').textContent,/chọn đúng 1 lá/i,'Card-required skills request a hand selection');
 assert.equal(sent.length,0);
 state.chosen=[1];hud.sync(state);
 element('godHudCards').children[0].emit('click');
 await new Promise(setImmediate);
 assert.equal(sent.at(-1).skillId,'hide_card');
 assert.equal(sent.at(-1).fromCard,1);
 state.chosen=[];hud.sync(state);
 element('godHudCards').children[1].emit('click');
 assert.equal(element('godTargetHint').hidden,false);
 assert.equal(sent.length,1);
 assert.equal(hud.targetTap(2),true);
 await new Promise(setImmediate);
 assert.equal(sent.at(-1).skillId,'boxing');
 assert.equal(sent.at(-1).targetSeat,2);
 assert.equal(sent.at(-1).fromCard,undefined);
 state.chosen=[2];hud.sync(state);
 element('godHudCards').children[3].emit('click');
 assert.equal(element('godDestPicker').hidden,false);
 const picker=element('godDestPicker').children.find(x=>x.className==='god-dest-grid');
 assert.equal(picker.children.length,52);
 picker.children[51].emit('click');
 await new Promise(setImmediate);
 assert.equal(sent.at(-1).skillId,'do_thanh');
 assert.equal(sent.at(-1).fromCard,2);
 assert.equal(sent.at(-1).toCard,51);
 assert.equal(element('godDestPicker').hidden,true);
 hud.close();assert.equal(element('godHud').hidden,true);
 console.log('PASS: inline skill HUD, select one hand card, direct enemy targeting, 52-card inline chooser');
}
main().catch(e=>{console.error(e);process.exitCode=1});
})();