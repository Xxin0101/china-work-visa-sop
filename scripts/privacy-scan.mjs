import fs from 'node:fs';import path from 'node:path';
const root=process.argv[2]||'.';const ignored=new Set(['.git','.private','node_modules','dist']);
const privateImport='.private/import.json';const needles=[];
if(fs.existsSync(privateImport)){const d=JSON.parse(fs.readFileSync(privateImport,'utf8'));needles.push(d.document.title);for(const n of d.nodes)if(n.data.note)needles.push(n.data.note);}
const failures=[];function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(ignored.has(entry.name))continue;const file=path.join(dir,entry.name);if(entry.isDirectory()){walk(file);continue;}if(!/\.(mjs|js|html|css|json|sql|md|yml|yaml|example)$/.test(entry.name))continue;const text=fs.readFileSync(file,'utf8');for(const needle of needles)if(text.includes(needle))failures.push(file+': private source content');if(/sb_secret_[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{20,}/.test(text))failures.push(file+': credential pattern');}}
walk(root);if(failures.length){console.error(failures.join('\n'));process.exit(1);}console.log('Public source scan passed. Private import excluded.');
