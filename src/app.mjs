import {createClient} from '@supabase/supabase-js';
import {SaveQueue,decodeKey,csvCell} from './core.mjs';
import {setupNavigation} from './navigation.mjs';
import {enhanceWorkspace} from './layout.mjs';
import {update,calc,iso,bindGantt} from './view.mjs';
const config=__CONFIG__;
const ACCOUNT_DOMAIN='@visa-sop.local';
const toAuthEmail=v=>{const s=v.trim();return s.includes('@')?s:s+ACCOUNT_DOMAIN;};
const displayAccount=v=>(v||'').endsWith(ACCOUNT_DOMAIN)?v.slice(0,-ACCOUNT_DOMAIN.length):v;
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
let client,caseId,user,role,queue,store={},bindings=[],channel,timer,loading=false,epoch=0,latestRead=0,lastRead=0,realtime=false;
const status=(text,error=false)=>{const el=$('#connection-status');el.textContent=text;el.classList.toggle('error',error);const inner=$('#syncstatus');if(inner)inner.textContent=text;};
const message=text=>$('#auth-message').textContent=text;
function lock(disabled){for(const b of bindings)b.el.disabled=disabled;}
function render(){if(!caseId||!document.querySelector('.state'))return;for(const b of bindings){if(document.activeElement===b.el)continue;const val=store[b.key];if(b.kind==='check')b.el.checked=val===true;else b.el.value=val??(b.key==='date-today'?iso(new Date()):b.el.tagName==='SELECT'?'未开始':'');}
 for(const el of $$('.state')){const title=store['field-title-'+el.dataset.key];const strong=el.closest('tr')?.querySelector('strong');if(strong&&title!==undefined&&title.trim()&&title.replaceAll('中介','顾问')!==strong.dataset.origTitle)strong.textContent=title.replaceAll('中介','顾问');}
 for(const el of $$('.checktask')){const text=store['task-text-'+el.dataset.check];if(text!==undefined)el.closest('.checkline').querySelector('span').textContent=String(text).replaceAll('中介','顾问');}
 update();calc();}
function bind(el,key,kind='value'){bindings.push({el,key,kind});el.disabled=true;
 el.addEventListener('input',()=>{if(!queue||role==='viewer')return;queue.put(key,kind==='check'?el.checked:el.value);store[key]=kind==='check'?el.checked:el.value;status(`有 ${queue.size} 项修改尚未同步`,true);update();calc();});
 el.addEventListener('change',()=>{if(!queue||role==='viewer')return;queue.put(key,kind==='check'?el.checked:el.value);store[key]=kind==='check'?el.checked:el.value;void flush();});
 el.addEventListener('blur',()=>{void flush();setTimeout(render,0)});
}
function addInput(parent,label,key,type='text',textarea=false){const l=document.createElement('label');l.textContent=label;const input=document.createElement(textarea?'textarea':'input');if(!textarea)input.type=type;input.className='editfield';input.setAttribute('aria-label',label);l.append(input);parent.append(l);bind(input,key);}
function bindWorkspace(){bindings=[];
 for(const el of $$('.state'))bind(el,el.dataset.key);
 for(const el of $$('.inputnote'))bind(el,'note-'+el.dataset.note);
 for(const el of $$('.editfield'))bind(el,'field-'+el.dataset.field);
 for(const el of $$('.checktask'))bind(el,'check-'+el.dataset.check,'check');
 for(const id of ['wp','rp','leave','entry','staydate','today','cancel','accept','exit'])bind($('#'+id),'date-'+id);
 for(const el of $$('.state')){const id=el.dataset.key,details=document.createElement('details');details.className='editor-extra';const summary=document.createElement('summary');summary.textContent='更多字段（申请编号 / 任务名 / 说明）▾';details.append(summary);const host=el.closest('td')?.querySelector('.meta-fields')||el.parentElement;host.append(details);addInput(details,'申请编号','field-application-'+id);addInput(details,'节点任务名称','field-title-'+id);addInput(details,'补充材料及任务说明','field-description-'+id,'text',true);}
 for(const el of $$('.checktask')){const details=document.createElement('details');details.className='editor-extra';const summary=document.createElement('summary');summary.textContent='修改此项任务内容 ▾';details.append(summary);el.closest('.checkline').after(details);addInput(details,'任务内容','task-text-'+el.dataset.check,'text',true);}
 $('#export').onclick=exportCSV;$('#sharelink').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);status('共享链接已复制')}catch{status('请复制浏览器地址栏中的网址')}};
 for(const b of $$('.tools .btn'))if(b.textContent.includes('打印'))b.onclick=()=>window.print();
 const ab=$('#auditbtn');if(ab){ab.hidden=false;ab.onclick=showAudit;}bindGantt();setupNavigation();
}
function sanitizedDocument(html){const template=document.createElement('template');template.innerHTML=html;
 for(const el of template.content.querySelectorAll('script,iframe,object,embed,form,base,link,style,meta'))el.remove();
 for(const el of template.content.querySelectorAll('*'))for(const attr of [...el.attributes]){if(/^on/i.test(attr.name)||attr.name==='srcdoc')el.removeAttribute(attr.name);if(['href','src','action','formaction'].includes(attr.name)&&!(/^(https?:\/\/|#)/i.test(attr.value)))el.removeAttribute(attr.name);}
 return template.content;
}
async function readState(){if(loading||!caseId||!client)return;loading=true;const generation=epoch;const cid=caseId;const seq=++latestRead;
 try{const result=await Promise.all(['visa_nodes','visa_tasks','visa_fields'].map(t=>client.from(t).select('id,data').eq('case_id',cid)));
 const access=await client.from('visa_members').select('role').eq('case_id',cid).eq('user_id',user.id).maybeSingle();
 if(generation!==epoch)return;if(access.error)throw access.error;if(!access.data){await clearWorkspace();message('个案授权已撤销，请联系管理员');return;}role=access.data.role;lock(role==='viewer');
 if(generation!==epoch||seq!==latestRead)return;for(const r of result)if(r.error)throw r.error;
 if(result[0].data.length!==45||result[1].data.length!==181)throw Error('个案数据尚未完整导入');
 const next={};for(const row of result[0].data)for(const [field,val] of Object.entries(row.data)){const k=field==='status'?row.id:field==='note'?'note-'+row.id:'field-'+field+'-'+row.id;next[k]=val;}
 for(const row of result[1].data){next['check-'+row.id]=row.data.checked;next['task-text-'+row.id]=row.data.text;}
 for(const row of result[2].data)next['date-'+row.id]=row.data.value;
 store={...next,...queue.values()};lastRead=Date.now();render();
 if(!queue.size)status(`已同步 ${new Date(lastRead).toLocaleTimeString()} · ${realtime?'实时连接':'每 5 秒检查更新'}`);else status(`有 ${queue.size} 项修改尚未同步`,true);
 }catch(e){if(generation===epoch)status(`无法读取最新数据 · ${queue?.size||0} 项未同步，请勿关闭页面`,true);}finally{if(generation===epoch)loading=false;}
}
async function flush(){if(!queue||queue.busy||!queue.size)return;const q=queue,generation=epoch;
 try{latestRead++;status(`正在保存 ${q.size} 项修改…`);await q.flush();if(generation!==epoch)return;
 if(q.size)status(`仍有 ${q.size} 项修改未同步`,true);else{status('修改已写入数据库 · 正在检查最新数据');await readState();}
 }catch(e){if(generation===epoch)status('保存失败 · 修改仍未同步，请勿关闭页面；网络恢复后会重试',true);}
}
async function start(session){if(!session?.user)return;
 const generation=++epoch;user=session.user;message('正在核对个案访问权限…');
 try{
 const membership=await client.from('visa_members').select('case_id,role').eq('user_id',user.id).limit(1).maybeSingle();if(membership.error)throw membership.error;if(!membership.data)throw Error('账号尚未获授权，请联系管理员');
 caseId=membership.data.case_id;role=membership.data.role;
 const [doc,c]=await Promise.all([client.from('visa_documents').select('html').eq('case_id',caseId).single(),client.from('visa_cases').select('title').eq('id',caseId).single()]);if(doc.error||c.error)throw doc.error||c.error;
 if(generation!==epoch)return;
 const cid=caseId;queue=new SaveQueue(async(k,v)=>{const field=decodeKey(k);const {error}=await client.rpc('visa_write_field',{p_case:cid,p_kind:field.kind,p_id:field.id,p_field:field.field,p_value:v});if(error)throw error;});
 $('#workspace').replaceChildren(sanitizedDocument(doc.data.html));enhanceWorkspace();document.title=c.data.title;bindWorkspace();
 const who=$('#who');if(who)who.textContent=`当前登录：${displayAccount(user.email)} · ${role==='viewer'?'只读':'可编辑'}`;
 await readState();if(!lastRead)throw Error('无法加载共享数据，请重试');
 $('#auth-panel').hidden=true;$('#workspace').hidden=false;$('#session-bar').hidden=false;document.body.classList.remove('signed-out');lock(role==='viewer');
 channel=client.channel('visa-'+cid).on('postgres_changes',{event:'UPDATE',schema:'public',table:'visa_nodes',filter:'case_id=eq.'+cid},()=>readState()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'visa_tasks',filter:'case_id=eq.'+cid},()=>readState()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'visa_fields',filter:'case_id=eq.'+cid},()=>readState()).subscribe(s=>{realtime=s==='SUBSCRIBED';if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')status('实时连接暂不可用 · 使用 5 秒轮询');});
 timer=setInterval(async()=>{if(queue.size)await flush();else await readState();},5000);
 }catch(e){if(generation===epoch){message(e.message||'登录后读取失败，请重试');$('#workspace').replaceChildren();$('#workspace').hidden=true;$('#auth-panel').hidden=false;document.body.classList.add('signed-out');}}
}
async function clearWorkspace(){epoch++;clearInterval(timer);if(channel){await client.removeChannel(channel);channel=null;}caseId=null;user=null;queue=null;bindings=[];store={};loading=false;lastRead=0;realtime=false;$('#workspace').replaceChildren();$('#workspace').hidden=true;$('#session-bar').hidden=true;$('#auth-panel').hidden=false;document.body.className='signed-out';document.title='外国人来华工作许可及签证办理全景图';}
async function showAudit(){const {data,error}=await client.from('visa_audit').select('actor_label,changed_at,entity_id,field,old_value,new_value').eq('case_id',caseId).order('id',{ascending:false}).limit(100);if(error){status('读取修改记录失败',true);return;}
 const dialog=document.createElement('dialog'),h=document.createElement('h3');h.textContent='最近 100 条修改记录';dialog.append(h);for(const item of data){const p=document.createElement('pre');p.textContent=`${item.changed_at} · ${displayAccount(item.actor_label)}\n${item.entity_id} / ${item.field}\n修改前：${JSON.stringify(item.old_value)}\n修改后：${JSON.stringify(item.new_value)}`;dialog.append(p);}const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>dialog.close();dialog.append(close);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();}
function exportCSV(){const rows=[['流程','步骤','主责人','对接方','状态','实际责任人','计划日期','实际日期','申请编号','任务清单','任务说明','备注']];for(const el of $$('.state')){const row=el.closest('tr'),td=row.querySelectorAll('td'),id=el.dataset.key;rows.push([id,td[0].querySelector('strong').textContent,td[1].textContent.trim(),td[2].textContent.trim(),el.value,store['field-owner-'+id],store['field-due-'+id],store['field-done-'+id],store['field-application-'+id],[...row.querySelectorAll('.checkline')].map(l=>(l.querySelector('input').checked?'[完成] ':'[待办] ')+l.querySelector('span').textContent).join('\n'),store['field-description-'+id],store['note-'+id]]);}
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='visa_sop_progress.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);if(queue.size)status('已导出当前页面（包含尚未同步的修改）',true);}
$('#login-form').onsubmit=async e=>{e.preventDefault();if(!client){message('服务尚未配置，请联系管理员');return;}$('#login-button').disabled=true;message('正在登录…');try{await clearWorkspace();const {data,error}=await client.auth.signInWithPassword({email:toAuthEmail($('#email').value),password:$('#password').value});if(error)throw error;$('#password').value='';await start(data.session);}catch(e){message('登录失败：'+e.message);}finally{$('#login-button').disabled=false;}};
$('#logout').onclick=async()=>{if(queue?.size&&!confirm('还有未同步修改。退出将丢弃本页未提交内容，是否继续？'))return;const {error}=await client.auth.signOut({scope:'local'});await clearWorkspace();message(error?'已清除本页内容；退出请求失败，请关闭此浏览器标签页':'已退出登录');};
window.addEventListener('beforeunload',e=>{if(queue?.size){e.preventDefault();e.returnValue='';}});
window.addEventListener('online',()=>{if(queue?.size)void flush();else void readState();});window.addEventListener('offline',()=>status('网络已断开 · 修改不会立即同步，请勿关闭页面',true));
$('#diagnose').onclick=async()=>{const lines=['页面已加载。此测试不会自动识别 VPN，请测试者确认已关闭代理。'];$('#diagnostics').textContent=lines.join('\n');if(!client){lines.push('Supabase：尚未配置');$('#diagnostics').textContent=lines.join('\n');return;}
 for(const [name,path] of [['登录服务','/auth/v1/settings'],['数据库服务','/rest/v1/visa_cases?select=id&limit=1']]){const begin=performance.now();try{const r=await fetch(config.url+path,{headers:{apikey:config.key},signal:AbortSignal.timeout(15000)});lines.push(`${name}：HTTP ${r.status}，${Math.round(performance.now()-begin)} ms${r.status===401||r.status===403?'（未登录拒绝访问，符合预期）':''}`);}catch{lines.push(`${name}：连接失败或超时`);}$('#diagnostics').textContent=lines.join('\n');}
};
if(config.url&&config.key){client=createClient(config.url,config.key,{auth:{storage:sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false},global:{fetch:(url,options={})=>fetch(url,{...options,signal:options.signal||AbortSignal.timeout(20000)})}});message('请输入管理员分配的账号和密码');client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')setTimeout(()=>clearWorkspace(),0)});client.auth.getSession().then(({data})=>{if(data.session)void start(data.session)}).catch(()=>message('会话检查失败，请重新登录'));}else message('部署准备中：后端尚未配置，暂不能登录。');
