import fs from 'node:fs';import {build} from 'esbuild';
const url=process.env.SUPABASE_URL||'';const key=process.env.SUPABASE_PUBLISHABLE_KEY||'';
if(key.startsWith('sb_secret_'))throw Error('Secret key must never be bundled');
if(key.startsWith('eyJ')){const payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString());if(payload.role!=='anon')throw Error('Only anon/publishable key allowed');}
if(url&&!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw Error('Invalid Supabase project URL');
if(process.env.CI&&(!url||!key))throw Error('Set repository SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY variables');
fs.mkdirSync('dist',{recursive:true});fs.copyFileSync('src/template.html','dist/index.html');fs.writeFileSync('dist/.nojekyll','');
fs.writeFileSync('dist/app.css',fs.readFileSync('src/original.css','utf8')+'\n'+fs.readFileSync('src/additions.css','utf8'));
await build({entryPoints:['src/app.mjs'],outfile:'dist/app.js',bundle:true,minify:true,format:'esm',target:['es2022'],define:{__CONFIG__:JSON.stringify({url,key})},legalComments:'linked'});
console.log('Built public-only dist/; no private import included.');
