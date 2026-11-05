const handler=require('../server.cjs');
module.exports=(req,res)=>{const url=new URL(req.url,'http://local');const route=req.query?.route||url.searchParams.get('route');if(route){url.searchParams.delete('route');req.url='/api/'+route+(url.searchParams.size?'?'+url.searchParams.toString():'');}return handler(req,res);};
