const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const dom=new Map();
function element(id){if(dom.has(id))return dom.get(id);
 const listeners={};
 const n={id,textContent:'',className:'',value:'',disabled:false,hidden:false,open:true,dataset:{},children:[],onclick:null,
 addEventListener(t,fn){listeners[t]=fn},fire(t,e={}){return listeners[t]?.(e)},click(){return listeners.click?.()},
 replaceChildren(...x){this.children=x},append(...x){this.children.push(...x)},setAttribute(k,v){this[k]=v},focus(){}};
 dom.set(id,n);return n;
}
const tabs=['browse','create','join'].map(name=>{const n=element('tab'+name);n.dataset.roomTab=name;return n});
const panels=['browse','create','join'].map(name=>{const n=element('panel'+name);n.dataset.roomPanel=name;return n});
element('onlineDialog').open=true;element('roomBetFilter').value='all';element('onlineCode').value='';
let joinCount=0;element('netjoin').click=()=>joinCount++;
const requests=[];
async function fetch(url){
 requests.push(String(url));
 let data;
 if(String(url).startsWith('/api/rooms?'))data={page:1,limit:12,rooms:[{id:'012345abcdef',name:'Phòng thử nghiệm',bet:100,locked:false,status:'waiting',playerCount:2,maxPlayers:4}],hasMore:false};
 else if(String(url).startsWith('/api/room-info?'))data={id:'012345abcdef',name:'Phòng thử nghiệm',bet:100,locked:false,playerCount:2,maxPlayers:4,status:'waiting'};
 else throw Error('Unexpected '+url);
 return {ok:true,json:async()=>data};
}
const document={getElementById:element,querySelectorAll(sel){return sel==='[data-room-panel]'?panels:sel==='[data-room-tab]'?tabs:[]},createElement(tag){const n=element('tag'+dom.size);n.tagName=tag;return n},hidden:false};
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/room-list.js','utf8'),{document,window,fetch,URLSearchParams,setInterval:()=>1,clearInterval(){},console});
async function main(){
 assert.equal(typeof window.PawRooms.open,'function');
 window.PawRooms.open();
 await new Promise(setImmediate);
 assert.equal(element('roomList').children.length,1,'Room directory renders available rooms');
 assert.match(element('roomList').children[0].children[0].children[1].textContent,/Phòng thử nghiệm/);
 const room=element('roomList').children[0];room.children[1].click();
 await new Promise(setImmediate);
 assert.equal(element('onlineCode').value,'012345abcdef');
 assert.equal(joinCount,1,'Open room joins directly if unlocked');
 assert(requests.some(x=>x.includes('/api/rooms?')));
 assert(requests.some(x=>x.includes('/api/room-info?')));
 window.PawRooms.close();
 console.log('PASS: room directory, safe DOM rendering, room preview, one-click join');
}
main().catch(e=>{console.error(e);process.exitCode=1});