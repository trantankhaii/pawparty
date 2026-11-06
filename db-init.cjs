const {MongoClient}=require('mongodb');
async function initialize(){
 if(!process.env.MONGODB_URI)throw Error('MONGODB_URI is required');
 const client=new MongoClient(process.env.MONGODB_URI);
 try{await client.connect();const db=client.db(process.env.MONGODB_DB_NAME||'pawparty');
  for(const name of ['users','rooms','registrationLimits','inventories','shopTransactions']){
   if(!await db.listCollections({name}).hasNext()){
    try{await db.createCollection(name)}catch(e){if(e.code!==48)throw e;}
   }
  }
  await db.collection('users').createIndex({tokenHash:1},{unique:true});
  await db.collection('rooms').createIndex({status:1,locked:1});
  await db.collection('rooms').createIndex({status:1,visibility:1,updatedAt:-1});
  await db.collection('registrationLimits').createIndex({expires:1},{expireAfterSeconds:0});
  await db.collection('shopTransactions').createIndex({userId:1,createdAt:-1});
  console.log('Database pawparty and five collections are ready.');
 }finally{await client.close()}
}
initialize().catch(()=>{console.error('Database setup failed. Check URI, database-user permissions and Atlas network access.');process.exitCode=1});
