const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
export function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
export function syncGantt(){
 for(const bar of $$('.g-bar[data-step]')){
  const key=bar.dataset.step,sel=document.querySelector(`.state[data-key="${key}"]`);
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
   if(bdg){bdg.replaceChildren(document.createTextNode(`🚨 ${m}/${d}`),document.createElement('br'),document.createTextNode('在华停留证件到期'));}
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
   const tr=document.getElementById('step-'+bar.dataset.step);
   if(!tr)return;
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
  const cnt=$('#count-'+f);if(cnt)cnt.textContent=n+' / '+a.length+' 已完成'+(skip?' · '+skip+' 不适用':'');
  const bar=$('#bar-'+f);if(bar)bar.style.width=(100*(n+skip)/a.length)+'%';
  for(const x of a){const r=x.closest('tr');if(r){r.classList.toggle('done',x.value==='已完成');r.classList.toggle('blocked',x.value==='待补正/受阻');}}
 }
 for(const d of $$('.checklist')){const a=d.querySelectorAll('input');const c=d.querySelector('.checkcount');if(c)c.textContent=Array.from(a).filter(x=>x.checked).length+' / '+a.length;}
 syncGantt();
}
function shift(v,n){if(!v)return '';const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);}
export function calc(){
 const v=k=>$('#'+k)?.value||'',t=v('today')||iso(new Date()),a=[];
 function add(label,d){if(d)a.push([label,d,d<t]);}
 add('停留证件：提前14日复核（建议）',shift(v('staydate'),-14));
 add('停留证件：最后合法停留日，须按公安确认',v('staydate'));
 add('工作许可：建议启动',shift(v('wp'),-60));
 add('工作许可：届满30日前申请延期',shift(v('wp'),-30));
 add('居留许可：建议启动',shift(v('rp'),-60));
 add('居留许可：届满30日前申请延期',shift(v('rp'),-30));
 add('离职前双窗口预审（建议）',shift(v('leave'),-60));
 add('解除日：及时报告并确认居留',v('leave'));
 add('注销完成：核对正式证明',v('cancel'));
 add('符合境内转聘条件时的30日参考节点（不适用于本案主线）',shift(v('cancel'),30));
 add('工作许可正式受理日；20工作日审批口径须核对节假日',v('accept'));
 add('实际离境日',v('exit'));
 add('Z签入境后建议7日内递交居留',shift(v('entry'),7));
 add('Z签入境后30日内申请居留（法定）',shift(v('entry'),30));
 const div=$('#dates');if(!div)return;
 div.replaceChildren();
 if(!v('staydate')){const x=document.createElement('div');x.textContent='⚠ 本案停留截止日尚未填写：请立即核对原件并录入。';x.style.color='#a14b29';div.append(x);}
 for(const [l,d,p] of a){const x=document.createElement('div'),b=document.createElement('b');b.textContent=d+(p?' · 已过提醒节点':'');if(p)b.style.color='#a14b29';x.append(b,document.createElement('br'),document.createTextNode(l));div.append(x);}
 syncGantt();
}
