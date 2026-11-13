'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(root).filter(f=>f.endsWith('-test.cjs')&&!['simulation-test.cjs','real-mongo-test.cjs'].includes(f)).sort();
for(const file of files){const r=spawnSync(process.execPath,[path.join(root,file)],{cwd:root,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}
console.log('PASS: '+files.length+' suites. MongoDB and Meta adapters are mocked in contract tests.');
