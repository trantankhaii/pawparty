'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
for(const file of ['scripts/check.cjs','scripts/test.cjs','simulation-test.cjs','build.cjs']){
 const r=spawnSync(process.execPath,[path.join(root,file)],{cwd:root,stdio:'inherit'});
 if(r.status!==0)process.exit(r.status||1);
}
