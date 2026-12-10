import {TRANSFER_STAGES,TRANSFER_SHORT,FLOW_META} from './layout.mjs';
import {switchSession} from './navigation.mjs';

const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
let stageFilter='all';

export function iso(d){
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}

function statusCategory(val){
 if(val==='已完成'||val==='不适用（已确认）')return 'done';
 if(val==='待补正/受阻')return 'warn';
 if(val==='进行中'||val==='已提交待受理'||val==='已正式受理')return 'active';
 return 'todo';
}

function getStatus(stepKey){
 const el=$(`.state[data-key="${stepKey}"]`);
 return el?el.value:'未开始';
}

function renderOverview(){
 const container=$('#overview-cards');
 if(!container)return;
 container.replaceChildren();
 for(const key of ['new','renew','transfer','stay']){
  const meta=FLOW_META[key];
  const selects=$$('.state').filter(x=>x.dataset.key.startsWith(key+'-'));
  const total=selects.length;
  const done=selects.filter(x=>statusCategory(x.value)==='done').length;
  const pct=total?Math.round(100*done/total):0;

  let chipsHtml='';
  if(key==='transfer'){
   chipsHtml=TRANSFER_STAGES.map(st=>{
    const stDone=st.keys.filter(k=>statusCategory(getStatus(k))==='done').length;
    const hasAct=st.keys.some(k=>statusCategory(getStatus(k))==='active');
    const cls=stDone===st.keys.length?'done':hasAct?'now':'';
    return `<span class="ov-chip ${cls}">${st.title} (${stDone}/${st.keys.length})</span>`;
   }).join('');
  }else{
   chipsHtml=meta.chips.map(c=>`<span class="ov-chip">${c}</span>`).join('');
  }

  const card=document.createElement('div');
  card.className='ov-card'+(meta.featured?' featured':'');
  card.innerHTML=`
   <div class="ov-top">
    <div><div class="ov-num">${meta.num}</div><h2>${meta.title}</h2></div>
    <span class="ov-tag">${meta.est}</span>
   </div>
   <p class="ov-desc">${meta.desc}</p>
   <div class="ov-steps">${chipsHtml}</div>
   <div>
    <div class="progressrow" style="margin-bottom:4px"><span>当前进度：<b>${done} / ${total}</b></span><span>${pct}%</span></div>
    <div class="prog" style="margin:0"><div class="bar" style="width:${pct}%"></div></div>
   </div>
   <div class="ov-foot">
    <span style="color:#5d7083">${meta.featured?'当前重点推进个案':'点击查看全部步骤'}</span>
    <span class="ov-enter">直接进入 →</span>
   </div>
  `;
  card.onclick=()=>switchSession(key);
  container.append(card);
 }
}

function applyStageFilter(){
 for(const tr of $$('#transfer tbody tr')){
  tr.hidden=stageFilter!=='all'&&tr.dataset.stage!==stageFilter;
 }
}

function renderTransferPipeline(){
 const stagesEl=$('#pipe-stages');
 const tabsEl=$('#stage-tabs');
 const nowEl=$('#transfer-now-text');
 if(!stagesEl||!tabsEl||!nowEl)return;

 const allKeys=TRANSFER_STAGES.flatMap(s=>s.keys);
 const activeKeys=allKeys.filter(k=>statusCategory(getStatus(k))==='active');
 const warnKeys=allKeys.filter(k=>statusCategory(getStatus(k))==='warn');
 const nextTodo=allKeys.find(k=>statusCategory(getStatus(k))==='todo');

 let banner='<span class="pulse-dot"></span>';
 if(warnKeys.length){
  banner+=`<b>注意受阻：</b>${warnKeys.map(k=>TRANSFER_SHORT[k]||k).join('、')}`;
 }else if(activeKeys.length){
  banner+=`<b>当前做到这里：</b>${activeKeys.map(k=>TRANSFER_SHORT[k]||k).join(' · ')}`;
  if(nextTodo)banner+=` &nbsp;|&nbsp; <span style="color:#5d7083">下一步：${TRANSFER_SHORT[nextTodo]||nextTodo}</span>`;
 }else if(nextTodo){
  banner+=`<b>下一步待开始：</b>${TRANSFER_SHORT[nextTodo]||nextTodo}`;
 }else{
  banner+='<b>全部 25 步已完成！</b>';
 }
 nowEl.innerHTML=banner;

 stagesEl.replaceChildren();
 for(const st of TRANSFER_STAGES){
  const done=st.keys.filter(k=>statusCategory(getStatus(k))==='done').length;
  const hasWarn=st.keys.some(k=>statusCategory(getStatus(k))==='warn');
  const hasAct=st.keys.some(k=>statusCategory(getStatus(k))==='active');
  const stageCls=hasWarn?'st-warn':done===st.keys.length?'st-done':hasAct?'st-active':'st-todo';

  const card=document.createElement('div');
  card.className=`pipe-stage ${stageCls}`+(stageFilter===st.id?' selected':'');
  card.innerHTML=`
   <div class="ps-head"><span class="ps-idx">${st.idx}</span><span class="ps-stat">${done}/${st.keys.length}</span></div>
   <div class="ps-title">${st.title}</div>
   <div class="ps-nodes">
    ${st.keys.map(k=>{
     const cat=statusCategory(getStatus(k));
     const icon=cat==='done'?'✓':cat==='active'?'●':cat==='warn'?'!':'○';
     const label=TRANSFER_SHORT[k]||k;
     return `<button type="button" class="ps-node n-${cat}" data-focus-step="${k}" data-focus-stage="${st.id}" title="${label}"><span>${icon}</span><span class="ps-node-text">${label}</span></button>`;
    }).join('')}
   </div>
  `;
  card.onclick=e=>{
   const btn=e.target.closest('[data-focus-step]');
   if(btn){
    const sid=btn.dataset.focusStep;
    const stg=btn.dataset.focusStage;
    if(stageFilter!=='all'&&stageFilter!==stg){
     stageFilter=stg;
     renderTransferPipeline();
    }
    const row=$(`#transfer tr[data-step-key="${sid}"]`);
    if(row){
     row.scrollIntoView({behavior:'smooth',block:'center'});
     row.classList.remove('row-flash');
     void row.offsetWidth;
     row.classList.add('row-flash');
    }
    return;
   }
   stageFilter=stageFilter===st.id?'all':st.id;
   renderTransferPipeline();
  };
  stagesEl.append(card);
 }

 tabsEl.innerHTML=`
  <button type="button" class="stage-tab ${stageFilter==='all'?'active':''}" data-stg="all">全部 25 步</button>
  ${TRANSFER_STAGES.map(st=>`<button type="button" class="stage-tab ${stageFilter===st.id?'active':''}" data-stg="${st.id}">${st.idx}·${st.title} (${st.keys.length})</button>`).join('')}
 `;
 for(const tab of tabsEl.querySelectorAll('.stage-tab')){
  tab.onclick=()=>{stageFilter=tab.dataset.stg;renderTransferPipeline();};
 }

 applyStageFilter();
}

export function syncGantt(){
 for(const bar of $$('.g-bar[data-step]')){
  const key=bar.dataset.step,sel=$(`.state[data-key="${key}"]`);
  if(!sel)continue;
  const v=sel.value;
  bar.classList.toggle('status-done',v==='已完成'||v==='不适用（已确认）');
  bar.classList.toggle('status-blocked',v==='待补正/受阻');
  bar.classList.toggle('status-active',v==='进行中'||v==='已提交待受理'||v==='已正式受理');
 }
 const sd=$('#staydate')?.value;
 if(sd){
  const parts=sd.split('-');
  if(parts.length===3){
   const m=parseInt(parts[1],10),d=parseInt(parts[2],10);
   const lbl=$('#gantt-stay-label');if(lbl)lbl.textContent=`${m}月${d}日`;
   const bdg=$('#gantt-deadline-badge');
   if(bdg)bdg.replaceChildren(document.createTextNode(`🚨 ${m}/${d}`),document.createElement('br'),document.createTextNode('在华停留证件到期'));
  }
 }
}

export function bindGantt(){
 for(const btn of $$('.gantt-filter')){
  btn.addEventListener('click',()=>{
   for(const b of $$('.gantt-filter'))b.classList.remove('active');
   btn.classList.add('active');
   const t=btn.dataset.track;
   for(const row of $$('[data-track-row]'))row.classList.toggle('dimmed',t!=='all'&&row.dataset.trackRow!==t);
  });
 }
 for(const bar of $$('.g-bar[data-step]')){
  bar.addEventListener('click',()=>{
   const sid=bar.dataset.step;
   const tr=document.getElementById('step-'+sid)||$(`#transfer tr[data-step-key="${sid}"]`);
   if(!tr)return;
   if(tr.hidden){stageFilter='all';renderTransferPipeline();}
   tr.scrollIntoView({behavior:'smooth',block:'center'});
   tr.classList.remove('row-flash');
   void tr.offsetWidth;
   tr.classList.add('row-flash');
   setTimeout(()=>tr.classList.remove('row-flash'),2200);
  });
 }
 syncGantt();
}

export function update(){
 for(const f of ['new','renew','transfer','stay']){
  const a=$$('.state').filter(x=>x.dataset.key.startsWith(f+'-'));
  const n=a.filter(x=>x.value==='已完成').length;
  const skip=a.filter(x=>x.value==='不适用（已确认）').length;
  const pct=a.length?Math.round(100*(n+skip)/a.length):0;
  const cntEl=$('#count-'+f);
  if(cntEl)cntEl.textContent=`${n} / ${a.length} 已完成（${pct}%）`+(skip?` · ${skip} 不适用`:'');
  const barEl=$('#bar-'+f);
  if(barEl)barEl.style.width=pct+'%';
  const tocBadge=$('#toc-'+f);
  if(tocBadge)tocBadge.textContent=`${n+skip}/${a.length}`;

  for(const x of a){
   const cat=statusCategory(x.value);
   x.dataset.cat=cat;
   const r=x.closest('tr');
   if(r){
    r.classList.toggle('done',cat==='done');
    r.classList.toggle('row-active',cat==='active');
    r.classList.toggle('blocked',cat==='warn');
    const disc=r.querySelector('.meta-disclosure');
    if(disc){
     const hasVal=[...disc.querySelectorAll('input,textarea')].some(i=>i.value&&i.value.trim()!=='');
     const dot=disc.querySelector('.has-note-dot');
     if(dot)dot.hidden=!hasVal;
    }
   }
  }
 }
 for(const d of $$('.checklist')){
  const a=d.querySelectorAll('input');
  const c=d.querySelector('.checkcount');
  if(c)c.textContent=Array.from(a).filter(x=>x.checked).length+' / '+a.length;
 }
 renderOverview();
 renderTransferPipeline();
 syncGantt();
}

function shift(v,n){
 if(!v)return '';
 const d=new Date(v+'T12:00:00');
 d.setDate(d.getDate()+n);
 return iso(d);
}

export function calc(){
 const v=k=>$('#'+k)?.value||'';
 const t=v('today')||iso(new Date());
 const a=[];
 const add=(label,d)=>{if(d)a.push([label,d,d<t]);};
 add('临时停留证：提前 14 天复核（建议）',shift(v('staydate'),-14));
 add('临时停留证：最后合法停留日，须按公安确认',v('staydate'));
 add('工作许可：建议提前 60 天启动续签',shift(v('wp'),-60));
 add('工作许可：最晚到期前 30 天递交延期',shift(v('wp'),-30));
 add('居留许可：建议提前 60 天启动续签',shift(v('rp'),-60));
 add('居留许可：最晚到期前 30 天递交延期',shift(v('rp'),-30));
 add('离职前双窗口预审（建议）',shift(v('leave'),-60));
 add('离职日：及时报备并确认居留',v('leave'));
 add('旧许可注销完成日',v('cancel'));
 add('工作许可正式受理日',v('accept'));
 add('实际出境日',v('exit'));
 add('持 Z 签入境后建议 7 天内递交居留',shift(v('entry'),7));
 add('持 Z 签入境后 30 天内申请居留（法定）',shift(v('entry'),30));

 const div=$('#dates');
 if(!div)return;
 div.replaceChildren();
 if(!v('staydate')){
  const x=document.createElement('div');
  x.textContent='⚠ 停留截止日尚未填写：请核对证件原件并录入。';
  x.style.color='#b84a14';
  div.append(x);
 }
 for(const [l,d,p] of a){
  const x=document.createElement('div'),b=document.createElement('b');
  b.textContent=d+(p?' · 已过提醒节点':'');
  if(p)b.style.color='#b84a14';
  x.append(b,document.createElement('br'),document.createTextNode(l));
  div.append(x);
 }
 syncGantt();
}
