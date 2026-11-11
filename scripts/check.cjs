'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 if(['.git','node_modules','public'].includes(e.name))return [];
 const p=path.join(dir,e.name);return e.isDirectory()?walk(p):/\.(cjs|js)$/.test(e.name)?[p]:[];
});}
const files=walk(root);
for(const file of files){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(r.status!==0){console.error(r.stderr||r.error);process.exit(1);}}
console.log('PASS: JavaScript syntax for '+files.length+' source/test modules (not TypeScript type checking)');
