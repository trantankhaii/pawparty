'use strict';
// Lightweight Three.js stand-in: smoke-test the procedural saloon on Node without WebGL.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
class Object3D{
 constructor(){this.position=new Vector3();this.rotation=new Vector3();this.scale=new Vector3(1,1,1);this.children=[];this.userData={}}
 add(...children){for(const child of children){if(!child)throw Error('Cannot add null object');this.children.push(child);child.parent=this}}
 remove(child){this.children=this.children.filter(x=>x!==child);child.parent=null}
 updateMatrix(){this.matrix={position:[this.position.x,this.position.y,this.position.z]}}
}
class Mesh extends Object3D{constructor(geometry,material){super();this.geometry=geometry;this.material=material}}
class InstancedMesh extends Mesh{constructor(g,m,count){super(g,m);this.count=count;this.instanceMatrix={needsUpdate:false};this.colors=new Map()}setMatrixAt(i,m){if(i>=this.count)throw Error('Instance out of bounds')}setColorAt(i,c){this.colors.set(i,c.hex)}}
class Geometry{dispose(){}setAttribute(key,value){this[key]=value}}
class Color{constructor(hex){this.hex=hex}setHex(hex){this.hex=hex}}
class Material{constructor(opts={}){Object.assign(this,opts)}dispose(){}}
class PointLight extends Object3D{constructor(color,intensity){super();this.color=color;this.intensity=intensity}}
class Points extends Mesh{}
class Texture{dispose(){}}
const dummyGeometry=()=>class extends Geometry{};
const T={
 Group:Object3D,Object3D,Mesh,InstancedMesh,Points,PointLight,Color,
 BoxGeometry:dummyGeometry(),CylinderGeometry:dummyGeometry(),SphereGeometry:dummyGeometry(),ConeGeometry:dummyGeometry(),
 TorusGeometry:dummyGeometry(),PlaneGeometry:dummyGeometry(),BufferGeometry:Geometry,
 BufferAttribute:class{constructor(array,size){this.array=array;this.itemSize=size}},
 MeshStandardMaterial:Material,MeshBasicMaterial:Material,PointsMaterial:Material,
 CanvasTexture:Texture,SRGBColorSpace:'srgb',DoubleSide:2
};
const context2d={
 fillRect(){},strokeRect(){},fillText(){},beginPath(){},ellipse(){},arc(){},fill(){},
 set fillStyle(v){},set strokeStyle(v){},set font(v){},set textAlign(v){},
 set lineWidth(v){},set shadowBlur(v){},set shadowColor(v){}
};
const document={createElement(tag){
 assert.equal(tag,'canvas');return {width:0,height:0,getContext(type){assert.equal(type,'2d');return context2d}};
}};
const sandbox={window:{},document,console,Math,Float32Array};
vm.runInNewContext(fs.readFileSync(__dirname+'/saloon-npcs.js','utf8'),sandbox);
vm.runInNewContext(fs.readFileSync(__dirname+'/saloon-scene.js','utf8'),sandbox);
for(const low of [true,false]){
 const scene=new Object3D();
 const saloon=sandbox.window.PawSaloon.create(T,scene,{low});
 assert.equal(saloon.npcCount,low?3:8);
 assert.equal(scene.children.length,1);
 const all=scene.children[0].children;
 assert(all.length>=100,'Fully furnished room must contain substantial geometry');
 for(let t=0;t<2500;t+=80)saloon.update(t);
 const floor=all.find(x=>x instanceof InstancedMesh&&x.count>200);
 assert(floor,'Floorboards should be instanced for performance');
 const hasNPC=all.some(x=>x.name==='Saloon life');
 assert(hasNPC,'Animated character cast must be included');
 saloon.dispose();
 assert.equal(scene.children.length,0,'Scene must clean up furniture and NPCs');
}
console.log('PASS: 3D saloon creates and disposes low/high detail rooms with articulated NPCs and instanced furniture');
