'use strict';
// Exercise the actual scene.js sync implementation in a lightweight Three.js
// mesh harness. This is NOT a WebGL or physical-device FPS benchmark.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'scene.js'),'utf8');
const begin=source.indexOf('    function sync(cards,selected=[]){');
const end=source.indexOf('    function resetTable()',begin);
assert(begin>=0&&end>begin,'scene sync function must exist');
let allocations=0;
class Mesh{
 constructor(geometry,material){allocations++;this.geometry=geometry;this.material=material;
  this.userData={};this.position={set(x,y,z){this.x=x;this.y=y;this.z=z}};
  this.rotation={z:0};}
}
const fan={children:[],clear(){this.children=[]},add(mesh){this.children.push(mesh)}};
const state={T:{Mesh},cardGeo:{},material:id=>({id}),addFlame(){},fan,
 cards3d:[],handCards:[],handSelected:new Set(),cardKey:'',
 adjustScroll(){},};
const fn=vm.runInNewContext('('+source.slice(begin,end).trim().replace(/^function sync/,'function')+')',state);
fn([1,2,3],[1]);
assert.equal(allocations,3);
assert.deepEqual(fan.children.map(m=>m.position.x),[-0.27,0,0.27], 'Fan positions must remain spread across X');
const before=[...fan.children];
fn([1,2,3],[1,2]);
assert.equal(allocations,3,'Selecting another card must not allocate any GPU mesh');
assert(before.every((mesh,i)=>mesh===fan.children[i]),'Selecting another card must preserve mesh identity');
assert(state.handSelected.has(2),'Selection must be updated');
fn([2,3,4],[3]);
assert.equal(allocations,4,'A new hand card must allocate exactly one mesh');
assert.deepEqual(fan.children.map(m=>m.position.x),[-0.27,0,0.27], 'Reconciled fan positions must stay spread');
assert.strictEqual(fan.children[0],before[1],'Unchanged card mesh must survive hand update');
assert.strictEqual(fan.children[1],before[2],'Second unchanged card mesh must survive hand update');
fn([2,3,4],[3]);
assert.equal(allocations,4,'No-op poll must not allocate');
console.log('PASS: Three.js hand sync reuses meshes across selection and card changes');
