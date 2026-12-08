// Run only locally. All source content and imported values stay under .private/.
import fs from 'node:fs';import crypto from 'node:crypto';import {parseHTML} from 'linkedom';import {decodeKey} from '../src/core.mjs';
if(fs.existsSync('.private/import.json'))throw Error('Existing private import found; retain its case ID and back it up before re-importing');
const source=process.argv[2];if(!source)throw Error('Provide the local V2.1 HTML path');
const {document}=parseHTML(fs.readFileSync(source,'utf8'));
const scripts=[...document.querySelectorAll('script')].map(x=>x.textContent);
const match=scripts.join('\n').match(/const seed=(\{.*?\}),\s*localKey/s);if(!match)throw Error('Cannot find seed state');
const seed=JSON.parse(match[1]);
fs.mkdirSync('.private',{recursive:true,mode:0o700});
const nodes=[...document.querySelectorAll('.state')].map(s=>({id:s.dataset.key,data:{status:'未开始',owner:'',due:'',done:'',application:'',note:'',title:s.closest('tr').querySelector('strong').textContent,description:''}}));
const tasks=[...document.querySelectorAll('.checktask')].map(s=>({id:s.dataset.check,node_id:s.closest('tr').querySelector('.state').dataset.key,data:{checked:false,text:s.closest('.checkline').querySelector('span').textContent}}));
const fields=[];
for(const [k,v] of Object.entries(seed)){const d=decodeKey(k);if(d.kind==='node')nodes.find(x=>x.id===d.id).data[d.field]=v;else if(d.kind==='task')tasks.find(x=>x.id===d.id).data[d.field]=v;else fields.push({key:d.id,value:v});}
for(const id of ['wp','rp','leave','entry','staydate','today','cancel','accept','exit'])if(!fields.find(x=>x.key===id))fields.push({key:id,value:document.getElementById(id)?.value||''});
for(const x of document.querySelectorAll('script'))x.remove();
for(const x of document.querySelectorAll('*'))for(const a of [...x.attributes])if(a.name.startsWith('on'))x.removeAttribute(a.name);
const styles=[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n');
const footer=document.querySelector('footer');if(footer)footer.textContent='V2.1 · 内部协作 · 仅授权人员可访问。修改提交成功后保存至共享数据库；未同步时请勿关闭页面。';
for(const x of document.querySelectorAll('.progressrow span:nth-child(2)'))x.textContent='共享进度 · 自动同步';
const reset=document.getElementById('reset');if(reset)reset.remove();
const privacy=document.getElementById('privacy');if(privacy)privacy.textContent='个案内容仅授权账号可见。每次修改记录操作人、时间及前后值。请勿填写完整护照号码或上传敏感证件。';
const caseId=crypto.randomUUID();
const payload={case_id:caseId,document:{title:document.title,html:document.body.innerHTML},nodes,tasks,fields};
fs.writeFileSync('.private/import.json',JSON.stringify(payload),{mode:0o600});
fs.writeFileSync('src/original.css',styles);
// Directory behavior is generic; no case state is retained.
fs.writeFileSync('src/navigation.mjs','export function setupNavigation(){\n'+scripts[1]+'\n}\n');
console.log(`Extracted ${nodes.length} nodes and ${tasks.length} tasks into protected local import; case ID ${caseId}`);
