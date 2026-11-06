'use strict';
const crypto=require('node:crypto');
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const parseCookie=req=>Object.fromEntries(String(req.headers?.cookie||'').split(';').map(p=>p.trim().split('=').slice(0,2)).filter(p=>p.length===2));
const setCookie=(n,v,age)=>n+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const json=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data))};
const redirect=(res,to,cookies=[])=>{res.writeHead(302,{Location:to,'Cache-Control':'no-store','Set-Cookie':cookies});res.end()};
function createFacebookAuth(db,users,settings=process.env){
 const appId=settings.FB_APP_ID,appSecret=settings.FB_APP_SECRET;
 const origin=settings.PUBLIC_BASE_URL||'https://pawparty.vercel.app';
 const ready=Boolean(appId&&appSecret&&/^https:\/\//.test(origin));
 const callback=origin+'/api/auth/facebook/callback';
 const sessions=db.collection('facebookSessions');
 async function init(){
  await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
  await users.createIndex({facebookId:1},{unique:true,sparse:true});
 }
 async function authenticated(req){
  const sid=parseCookie(req).paw_session;
  if(!sid||!/^[\w-]{35,120}$/.test(sid))return null;
  const session=await sessions.findOne({_id:hash(sid)});
  if(!session||new Date(session.expiresAt).getTime()<Date.now())return null;
  const user=await users.findOne({_id:session.userId});
  return user?.facebookId?user:null;
 }
 async function graph(path,token){
  const url=new URL('https://graph.facebook.com/v26.0/'+path);
  const r=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('Facebook từ chối yêu cầu');
  return r.json();
 }
 async function handle(req,res,url){
  const path=url.pathname,method=req.method;
  if(path==='/api/auth/config'&&method==='GET'){json(res,200,{required:settings.AUTH_MODE==='facebook',configured:ready});return true}
  if(path==='/api/auth/session'&&method==='GET'){
   const u=await authenticated(req);
   json(res,200,{configured:ready,authenticated:!!u,user:u?{name:u.name,avatar:u.facebookAvatar,coins:u.coins,active:u.active}:null});return true;
  }
  if(path==='/api/auth/facebook/start'&&method==='GET'){
   if(!ready){json(res,503,{error:'Chưa cấu hình Facebook App ID và Secret'});return true}
   const state=crypto.randomBytes(32).toString('base64url');
   const auth=new URL('https://www.facebook.com/v26.0/dialog/oauth');
   for(const [k,v] of Object.entries({client_id:appId,redirect_uri:callback,response_type:'code',scope:settings.FB_FRIENDS_APPROVED==='true'?'public_profile,user_friends':'public_profile',state}))auth.searchParams.set(k,v);
   const room=url.searchParams.get('room');
   redirect(res,auth.toString(),[setCookie('paw_fb_state',state,600),setCookie('paw_fb_room',/^[0-9a-f]{12}$/.test(room||'')?room:'',600)]);return true;
  }
  if(path==='/api/auth/facebook/callback'&&method==='GET'){
   const cookies=parseCookie(req),state=url.searchParams.get('state')||'';
   const valid=state.length>=32&&state.length===cookies.paw_fb_state?.length&&crypto.timingSafeEqual(Buffer.from(state),Buffer.from(cookies.paw_fb_state));
   const clear=[setCookie('paw_fb_state','',0),setCookie('paw_fb_room','',0)];
   if(!valid||!url.searchParams.has('code')){redirect(res,origin+'/?authError=cancel',clear);return true}
   try{
    const form=new URLSearchParams({client_id:appId,client_secret:appSecret,redirect_uri:callback,code:url.searchParams.get('code')});
    const r=await fetch('https://graph.facebook.com/v26.0/oauth/access_token',{method:'POST',body:form,signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('Facebook exchange failed');
    const {access_token}=await r.json();if(!access_token)throw Error('Missing Facebook token');
    const profile=await graph('me?fields=id,name,picture.width(180).height(180)',access_token);
    if(!/^\d{3,32}$/.test(String(profile.id)))throw Error('Invalid Facebook profile');
    let friendIds=[],permissionGranted=false;
    try{const data=await graph('me/friends?fields=id&limit=500',access_token);friendIds=(data.data||[]).map(f=>String(f.id));permissionGranted=true}catch{}
    const now=new Date(),avatar=profile.picture?.data?.url||null;
    let user=await users.findOne({facebookId:String(profile.id)});
    if(!user){
     const record={_id:crypto.randomUUID(),tokenHash:hash('facebook-'+crypto.randomUUID()),facebookId:String(profile.id),name:String(profile.name).slice(0,48),facebookAvatar:avatar,
      facebookFriendIds:friendIds,facebookFriendsGranted:permissionGranted,lastSeenAt:now,coins:10000,active:null,createdAt:now};
     try{await users.insertOne(record);user=record}catch(e){if(e.code!==11000)throw e;user=await users.findOne({facebookId:String(profile.id)})}
    }
    await users.updateOne({_id:user._id},{$set:{name:String(profile.name).slice(0,48),facebookAvatar:avatar,
     facebookFriendIds:friendIds,facebookFriendsGranted:permissionGranted,lastSeenAt:now}});
    const sid=crypto.randomBytes(32).toString('base64url');
    await sessions.insertOne({_id:hash(sid),userId:user._id,expiresAt:new Date(Date.now()+30*86400000)});
    const room=/^[0-9a-f]{12}$/.test(cookies.paw_fb_room||'')?'?room='+cookies.paw_fb_room:'';
    redirect(res,origin+'/'+room,[...clear,setCookie('paw_session',sid,30*86400)]);return true;
   }catch(e){console.error('Facebook login failed',{name:e.name});redirect(res,origin+'/?authError=failed',clear);return true}
  }
  if(path==='/api/auth/friends'&&method==='GET'){
   const user=await authenticated(req);if(!user){json(res,401,{error:'Cần đăng nhập Facebook'});return true}
   const ids=(user.facebookFriendIds||[]).slice(0,500);
   const list=ids.length?await users.find({facebookId:{$in:ids}}).limit(500).toArray():[];
   const friends=list.map(u=>({id:u._id,name:u.name,avatar:u.facebookAvatar||null,
    status:Date.now()-new Date(u.lastSeenAt||0).getTime()<90000?'online':'offline',inRoom:!!u.active}));
   friends.sort((a,b)=>(a.status==='online'?0:1)-(b.status==='online'?0:1));
   json(res,200,{friends,permissionGranted:!!user.facebookFriendsGranted,appOnly:true});return true;
  }
  if(path==='/api/auth/presence'&&method==='POST'){
   const user=await authenticated(req);if(!user){json(res,401,{error:'Cần đăng nhập Facebook'});return true}
   await users.updateOne({_id:user._id},{$set:{lastSeenAt:new Date()}});json(res,200,{ok:true});return true;
  }
  if(path==='/api/auth/logout'&&method==='POST'){
   const sid=parseCookie(req).paw_session;if(sid)await sessions.deleteOne({_id:hash(sid)});
   json(res,200,{ok:true},{'Set-Cookie':setCookie('paw_session','',0)});return true;
  }
  if(path==='/api/auth/delete-account'&&method==='POST'){
   const user=await authenticated(req);if(!user){json(res,401,{error:'Cần đăng nhập Facebook'});return true}
   if(user.active){json(res,409,{error:'Rời phòng chơi trước khi xóa tài khoản'});return true}
   await db.collection('inventories').deleteOne({_id:user._id});
   await db.collection('shopTransactions').deleteMany({userId:user._id});
   await sessions.deleteMany({userId:user._id});
   await users.updateMany({facebookFriendIds:user.facebookId},{$pull:{facebookFriendIds:user.facebookId}});
   await users.deleteOne({_id:user._id});
   json(res,200,{deleted:true},{'Set-Cookie':setCookie('paw_session','',0)});return true;
  }
  return false;
 }
 return {init,authenticated,handle,ready};
}
module.exports={createFacebookAuth};
