'use strict';
const assert=require('node:assert/strict');
const {createFacebookAuth}=require('./facebook-auth.cjs');
const data=new Map();
function coll(name){
 if(!data.has(name))data.set(name,new Map());
 const records=data.get(name);
 const find=q=>[...records.values()].find(o=>Object.entries(q).every(([k,v])=>o[k]===v));
 return {
  async createIndex(){},
  async findOne(q){return find(q)||null},
  async insertOne(v){if(records.has(v._id))throw Error('duplicate');records.set(v._id,structuredClone(v));return {insertedId:v._id}},
  async updateOne(q,patch){const v=find(q);if(v)Object.assign(v,patch.$set||{});return {modifiedCount:v?1:0}},
  async deleteOne(q){const v=find(q);if(v)records.delete(v._id)},
  async deleteMany(q){for(const v of [...records.values()])if(v[q.userId!==undefined?'userId':'_id']===(q.userId??q._id))records.delete(v._id)},
  async updateMany(q,patch){for(const v of records.values())if(v.facebookFriendIds?.includes(q.facebookFriendIds))v.facebookFriendIds=v.facebookFriendIds.filter(x=>x!==patch.$pull.facebookFriendIds)},
  find(q){const rows=[...records.values()].filter(v=>q.facebookId?.$in?.includes(v.facebookId));return {limit(){return this},async toArray(){return rows}}}
 };
}
const db={collection:coll},users=coll('users');
let calls=[];
const original=global.fetch;
global.fetch=async(url,opts={})=>{
 calls.push({url:String(url),method:opts.method||'GET'});
 if(String(url).includes('/oauth/access_token'))return {ok:true,json:async()=>({access_token:'mock-facebook-token'})};
 if(String(url).includes('/me/friends'))return {ok:true,json:async()=>({data:[{id:'2222222222'}]})};
 if(String(url).includes('/me?'))return {ok:true,json:async()=>({id:'1111111111',name:'Paw Tester',picture:{data:{url:'https://images.example/avatar.jpg'}}})};
 throw Error('Unexpected external URL');
};
const fb=createFacebookAuth(db,users,{AUTH_MODE:'facebook',FB_APP_ID:'fake-id',FB_APP_SECRET:'fake-secret',PUBLIC_BASE_URL:'https://pawparty.vercel.app'});
const response=()=>({status:0,headers:{},payload:'',writeHead(s,h){this.status=s;this.headers=h},end(v){this.payload=v||''}});
const query=url=>new URL(url,'https://pawparty.vercel.app');
async function route(path,method='GET',cookie=''){const res=response();await fb.handle({method,headers:{cookie}},res,query(path));return res}
(async()=>{
 await fb.init();
 const conf=await route('/api/auth/config');assert.equal(JSON.parse(conf.payload).required,true);
 const login=await route('/api/auth/facebook/start?room=aaaaaaaaaaaa');
 assert.equal(login.status,302);
 assert.match(login.headers.Location,/facebook.com/);
 const statePair=login.headers['Set-Cookie'].find(s=>s.startsWith('paw_fb_state=')).split(';')[0];
 const roomPair=login.headers['Set-Cookie'].find(s=>s.startsWith('paw_fb_room=')).split(';')[0];
 const state=statePair.split('=')[1];
 const denied=await route('/api/auth/facebook/callback?code=test-code&state=invalid','GET',statePair);
 assert.equal(denied.status,302);assert.match(denied.headers.Location,/authError=cancel/);
 assert.equal(calls.length,0);
 await users.insertOne({_id:'friend-2',facebookId:'2222222222',name:'Bạn Tester',facebookAvatar:null,lastSeenAt:new Date()});
 const done=await route('/api/auth/facebook/callback?code=test-code&state='+state,'GET',statePair+'; '+roomPair);
 assert.equal(done.status,302);assert.match(done.headers.Location,/room=aaaaaaaaaaaa/);
 const session=done.headers['Set-Cookie'].find(x=>x.startsWith('paw_session=')).split(';')[0];
 assert.match(session,/paw_session=[\w-]{32,}/);
 const u=await fb.authenticated({headers:{cookie:session}});
 assert.equal(u.name,'Paw Tester');assert.equal(u.facebookFriendIds[0],'2222222222');
 const members=await route('/api/auth/friends','GET',session);
 const friends=JSON.parse(members.payload);
 assert.equal(friends.friends.length,1);assert.equal(friends.friends[0].status,'online');
 const presence=await route('/api/auth/presence','POST',session);assert.equal(presence.status,200);
 const bye=await route('/api/auth/logout','POST',session);assert.equal(bye.status,200);
 assert.equal(await fb.authenticated({headers:{cookie:session}}),null);
 assert.equal(calls.length,3);
 console.log('PASS: Facebook state validation, OAuth login, database identity, online friends, presence and logout');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.fetch=original});
