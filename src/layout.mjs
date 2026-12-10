const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));

export const TRANSFER_STAGES=[
 {id:'s1',idx:'阶段一',title:'离职与旧证注销',keys:['transfer-1','transfer-2','transfer-3','transfer-4']},
 {id:'s2',idx:'阶段二',title:'临时停留与离境',keys:['transfer-5a','transfer-5b','transfer-5c']},
 {id:'s3',idx:'阶段三',title:'无犯罪与新许可',keys:['transfer-6a','transfer-6b','transfer-6c','transfer-6d','transfer-6e','transfer-6f','transfer-6g']},
 {id:'s4',idx:'阶段四',title:'境外办理 Z 签',keys:['transfer-7a','transfer-7b','transfer-7c','transfer-7d','transfer-7e']},
 {id:'s5',idx:'阶段五',title:'入境居留与复工',keys:['transfer-8a','transfer-8b','transfer-8c','transfer-8d','transfer-8e','transfer-8f']}
];

export const TRANSFER_SHORT={
 'transfer-1':'01 确认办理路线','transfer-2':'02 备新公司材料','transfer-3':'03 办离职与报备','transfer-4':'04 注销旧许可',
 'transfer-5a':'05.1 领停留证','transfer-5b':'05.2 定停留截止日','transfer-5c':'05.3 安排出境计划',
 'transfer-6a':'06.1 查无犯罪要求','transfer-6b':'06.2 采指纹办证明','transfer-6c':'06.3 认证与翻译',
 'transfer-6d':'06.4 网上提交申请','transfer-6e':'06.5 预审与补件','transfer-6f':'06.6 正式受理审批','transfer-6g':'06.7 拿许可通知',
 'transfer-7a':'07.1 备 Z 签材料','transfer-7b':'07.2 按时出境','transfer-7c':'07.3 Z 签网上预审','transfer-7d':'07.4 递护照等审批','transfer-7e':'07.5 领 Z 签核对',
 'transfer-8a':'08.1 持 Z 签入境','transfer-8b':'08.2 办住宿登记','transfer-8c':'08.3 体检与电子证','transfer-8d':'08.4 递居留申请','transfer-8e':'08.5 领新居留证','transfer-8f':'08.6 双证合规复工'
};

const SIMPLE_TITLES={
 'new-1':'01.01 确认签约公司与资格','new-2':'01.02 备齐个人与公司材料','new-3':'01.03 申请工作许可通知','new-4':'01.04 境外办 Z 签证',
 'new-5':'01.05 入境并办住宿登记','new-6':'01.06 确认电子工作许可与体检','new-7':'01.07 办理工作类居留许可','new-8':'01.08 核对双证并正式入职',
 'renew-1':'02.01 核对双证到期日','renew-2':'02.02 确认公司和岗位未变','renew-3':'02.03 备齐续签材料',
 'renew-4':'02.04 提交工作许可延期','renew-5':'02.05 提交居留许可延期','renew-6':'02.06 核对新证并更新提醒',
 'transfer-1':'03.01 确认办理路线','transfer-2':'03.02 准备新公司材料','transfer-3':'03.03 办离职并报备','transfer-4':'03.04 注销旧工作许可',
 'transfer-5a':'03.05.1 领取并核对临时停留证','transfer-5b':'03.05.2 确认最后停留日和路线','transfer-5c':'03.05.3 安排出境计划',
 'transfer-6a':'03.06.1 确认无犯罪证明要不要重办','transfer-6b':'03.06.2 办加拿大无犯罪证明（如需）','transfer-6c':'03.06.3 海牙认证与翻译（如需）',
 'transfer-6d':'03.06.4 新公司网上提交许可申请','transfer-6e':'03.06.5 网上预审及补件','transfer-6f':'03.06.6 正式受理与审批','transfer-6g':'03.06.7 拿到《工作许可通知》',
 'transfer-7a':'03.07.1 准备 Z 签材料并确认资格','transfer-7b':'03.07.2 在停留期满前出境','transfer-7c':'03.07.3 Z 签网上填表与预审','transfer-7d':'03.07.4 现场递交护照并审批','transfer-7e':'03.07.5 领取并核对 Z 签',
 'transfer-8a':'03.08.1 持 Z 签重新入境','transfer-8b':'03.08.2 办理住宿登记','transfer-8c':'03.08.3 体检与电子工作许可确认','transfer-8d':'03.08.4 提交工作类居留许可','transfer-8e':'03.08.5 领取新居留许可','transfer-8f':'03.08.6 核验双证并正式复工',
 'stay-1':'04.01 核对当前停留风险','stay-2':'04.02 向公安确认办理路径','stay-3':'04.03 准备并提交申请',
 'stay-4':'04.04 领取并核对停留证','stay-5':'04.05 到期前转新证或出境','stay-6':'04.06 住宿登记（如换住址/证件）'
};

const STATUS_LABELS={
 '未开始':'未开始','进行中':'进行中','已提交待受理':'已提交','已正式受理':'已受理',
 '待补正/受阻':'受阻','已完成':'已完成','不适用（已确认）':'不适用'
};

export const FLOW_META={
 new:{num:'01 / 首次来华工作',title:'首次来华工作',desc:'第一次来中国长期工作（超过 90 天），从境外申请。',est:'建议提前 6–10 周',chips:['确认资格','办工作许可通知','境外办 Z 签','入境办居留','正式入职']},
 renew:{num:'02 / 正常续签',title:'同主体正常续签',desc:'公司和岗位都没变，证件快到期前正常延期。',est:'提前 60–90 天',chips:['到期提醒','确认续聘','工作许可延期','居留许可延期','核对归档']},
 transfer:{num:'03 / 换公司 · 转聘',title:'更换用人主体 / 转聘',desc:'更换签约公司时的完整转聘流程，共 5 大阶段 25 步。',est:'5 大阶段 · 25 步',featured:true},
 stay:{num:'04 / 临时停留',title:'临时停留证件 / 过渡',desc:'离职或原居留失效后，短期合法留在国内的过渡办理。',est:'立即咨询办理',chips:['识别风险','公安确认','提交申请','领停留证','转新证或出境']}
};

const PAGER_ORDER=[
 {id:'overview',label:'总览'},
 {id:'new',label:'01 首次来华工作'},
 {id:'renew',label:'02 同主体正常续签'},
 {id:'transfer',label:'03 换公司 / 转聘'},
 {id:'stay',label:'04 临时停留证件'},
 {id:'planner',label:'日期倒推器'},
 {id:'helpers',label:'分工与办理入口'}
];

function replaceAdvisorTerms(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);
 for(const t of nodes)if(t.nodeValue.includes('中介'))t.nodeValue=t.nodeValue.replaceAll('中介','顾问');
 for(const el of root.querySelectorAll('[placeholder],[aria-label],[title]')){
  for(const attr of ['placeholder','aria-label','title']){
   const v=el.getAttribute(attr);
   if(v&&v.includes('中介'))el.setAttribute(attr,v.replaceAll('中介','顾问'));
  }
 }
}

function simplifyHero(shell){
 const hero=shell.querySelector('.hero');
 if(hero){
  const p=hero.querySelector('p');
  if(p)p.textContent='员工、HR 与顾问共同维护办理进度';
  const meta=hero.querySelector('.meta');
  if(meta){
   meta.className='hero-meta';
   meta.innerHTML='<span class="pill">境内：山东烟台</span><span class="pill">境外：香港 / 加拿大</span><span class="pill">长期工作（>90天）</span>';
  }
 }
 const privacy=$('#privacy');
 if(privacy){
  privacy.className='privacy-note';
  privacy.textContent='仅授权账号可见 · 修改自动同步并留痕 · 请勿填写完整护照号或上传敏感证件';
 }
 const oldNav=shell.querySelector('.nav');
 if(oldNav)oldNav.remove();
}

function rebuildToc(){
 const toc=$('#site-toc');
 if(!toc)return;
 toc.innerHTML=`
  <button aria-label="关闭目录" class="toc-close">×</button>
  <div class="toc-brand"><small>VISA SOP</small><b>工作签证办理指南</b></div>
  <div class="toc-scroll">
   <div class="toc-group">首页</div>
   <button type="button" class="toc-btn active" data-target="overview"><span>总览（四大流程）</span></button>
   <div class="toc-group">四大办理流程</div>
   <button type="button" class="toc-btn" data-target="new"><span>01 首次来华工作</span><span class="toc-badge" id="toc-new">0/8</span></button>
   <button type="button" class="toc-btn" data-target="renew"><span>02 同主体正常续签</span><span class="toc-badge" id="toc-renew">0/6</span></button>
   <button type="button" class="toc-btn" data-target="transfer"><span>03 换公司 / 转聘</span><span class="toc-badge" id="toc-transfer">0/25</span></button>
   <button type="button" class="toc-btn" data-target="stay"><span>04 临时停留证件</span><span class="toc-badge" id="toc-stay">0/6</span></button>
   <div class="toc-group">辅助工具</div>
   <button type="button" class="toc-btn" data-target="planner"><span>日期倒推器</span></button>
   <button type="button" class="toc-btn" data-target="helpers"><span>分工与办理入口</span></button>
  </div>
  <div class="toc-foot">点击左侧直接切换页面<br/>“先分清三个证件”在页面最底部</div>
 `;
 const mob=$('.toc-toggle');
 if(mob)mob.textContent='☰ 目录切换';
}

function rebuildOverview(){
 const ov=$('#overview');
 if(!ov)return;
 ov.className='session-view active';
 ov.dataset.session='overview';
 ov.innerHTML='<div class="overview-grid" id="overview-cards"></div>';
}

function transformFlowSection(key){
 const sec=$('#'+key);
 if(!sec)return;
 sec.classList.add('session-view');
 sec.dataset.session=key;

 const meta=FLOW_META[key];
 const sub=sec.querySelector('.sub');
 if(sub)sub.textContent=meta.desc;
 const est=sec.querySelector('.estimate');
 if(est)est.textContent=meta.est;

 // 第三板块：注入流水线穿越导图并简化头部提示
 if(key==='transfer'){
  const oldChain=sec.querySelector('.chain');
  const oldGate=sec.querySelector('.gate');
  const oldCallout=sec.querySelector('.callout');
  if(oldChain)oldChain.remove();
  if(oldGate)oldGate.remove();
  if(oldCallout)oldCallout.remove();

  const pipe=document.createElement('div');
  pipe.className='pipeline-box';
  pipe.innerHTML=`
   <div class="now-banner">
    <div id="transfer-now-text"><span class="pulse-dot"></span>正在定位当前进度…</div>
    <div class="legend">
     <span><i class="dot dot-done"></i>已完成</span>
     <span><i class="dot dot-active"></i>进行中</span>
     <span><i class="dot dot-warn"></i>受阻</span>
     <span><i class="dot dot-todo"></i>未开始</span>
    </div>
   </div>
   <div class="pipe-stages" id="pipe-stages"></div>
   <div class="stage-tabs" id="stage-tabs"></div>
  `;
  const prog=sec.querySelector('.prog');
  if(prog)prog.after(pipe);
 }

 // 精简表格：只保留 4 列（步骤/状态、主责人、对接方、任务清单），保留甘特图 .gantt-table 原样
 const table=[...sec.querySelectorAll('table')].find(t=>!t.classList.contains('gantt-table'));
 if(!table)return;
 const colgroup=table.querySelector('colgroup');
 if(colgroup){
  colgroup.innerHTML='<col style="width:28%"/><col style="width:15%"/><col style="width:20%"/><col style="width:37%"/>';
 }
 const theadRow=table.querySelector('thead tr');
 if(theadRow){
  theadRow.innerHTML='<th>步骤 / 状态</th><th>主责人</th><th>对接方</th><th>任务清单</th>';
 }

 for(const tr of table.querySelectorAll('tbody tr')){
  const tds=[...tr.querySelectorAll('td')];
  if(tds.length>=7){
   // 删除索引 3(时间节点), 5(完成凭证), 6(风险与依据)
   tds[6].remove();
   tds[5].remove();
   tds[3].remove();
  }
  const remain=[...tr.querySelectorAll('td')];
  const td0=remain[0],td1=remain[1],td2=remain[2],td3=remain[3];
  if(td0)td0.setAttribute('data-label','步骤 / 状态');
  if(td1){
   td1.setAttribute('data-label','主责人');
   const txt=td1.textContent.trim();
   td1.innerHTML=`<span class="role-pill">${txt}</span>`;
  }
  if(td2)td2.setAttribute('data-label','对接方');
  if(td3)td3.setAttribute('data-label','任务清单');

  const sel=td0?.querySelector('.state');
  if(sel){
   const stepId=sel.dataset.key;
   tr.dataset.stepKey=stepId;
   if(key==='transfer'){
    const stg=TRANSFER_STAGES.find(s=>s.keys.includes(stepId));
    if(stg)tr.dataset.stage=stg.id;
   }
   const strong=td0.querySelector('strong');
   if(strong){
    strong.dataset.origTitle=strong.textContent.trim();
    if(SIMPLE_TITLES[stepId])strong.textContent=SIMPLE_TITLES[stepId];
   }

   for(const opt of sel.options){
    const raw=opt.value||opt.textContent;
    opt.value=raw;
    if(STATUS_LABELS[raw])opt.textContent=STATUS_LABELS[raw];
   }

   // 渐进式披露：将经办人、计划日期、实际日期、备注收纳进折叠区
   const ownerInput=td0.querySelector(`[data-field="owner-${stepId}"]`);
   const dueInput=td0.querySelector(`[data-field="due-${stepId}"]`);
   const doneInput=td0.querySelector(`[data-field="done-${stepId}"]`);
   const noteInput=td0.querySelector(`[data-note="${stepId}"]`);
   for(const sm of td0.querySelectorAll('small'))sm.remove();

   const disclosure=document.createElement('details');
   disclosure.className='meta-disclosure';
   const summary=document.createElement('summary');
   summary.innerHTML='<i class="has-note-dot" hidden></i>经办人 / 日期 / 备注 ▾';
   const fieldsBox=document.createElement('div');
   fieldsBox.className='meta-fields';

   const wrapField=(labelText,el)=>{
    if(!el)return;
    const l=document.createElement('label');
    l.textContent=labelText;
    l.append(el);
    fieldsBox.append(l);
   };
   if(ownerInput)ownerInput.placeholder='填姓名';
   if(noteInput)noteInput.placeholder='只记状态和编号，不填护照号';
   wrapField('实际经办人',ownerInput);
   wrapField('计划完成日',dueInput);
   wrapField('实际完成日',doneInput);
   wrapField('备注 / 申请编号',noteInput);

   disclosure.append(summary,fieldsBox);
   sel.after(disclosure);
  }

  const chkSummary=td3?.querySelector('.checklist summary');
  if(chkSummary){
   const cnt=chkSummary.querySelector('.checkcount');
   chkSummary.textContent='展开任务清单 ▾ ';
   if(cnt)chkSummary.append(cnt);
  }
 }
}

function buildHelpersSession(shell){
 // 隐藏冗余的独立时限总览面板（用户要求删除时间节点、简化信息）
 const timing=$('#timing');
 if(timing)timing.remove();

 const planner=$('#planner');
 if(planner){
  planner.classList.add('session-view');
  planner.dataset.session='planner';
  const pSub=planner.querySelector('.sub');
  if(pSub)pSub.textContent='填上实际日期，自动算出关键提醒日。最优先填写「当前停留证件到期日」。';
 }

 // 合并 分工(#roles)、办理入口(#contacts)、官方依据(#refs) 到一个干净的「分工与办理入口」session
 const helpers=document.createElement('section');
 helpers.id='helpers';
 helpers.className='session-view';
 helpers.dataset.session='helpers';

 const roles=$('#roles');
 const contacts=$('#contacts');
 const refs=$('#refs');
 if(roles){
  const h2=roles.querySelector('h2');if(h2)h2.textContent='谁负责什么 & 导出工具';
  helpers.append(roles);
 }
 if(contacts){
  const h2=contacts.querySelector('h2');if(h2)h2.textContent='烟台 / 香港办理入口';
  helpers.append(contacts);
 }
 if(refs){
  const details=document.createElement('details');
  details.className='panel refs-collapse';
  const sum=document.createElement('summary');
  sum.innerHTML='<strong>官方依据与参考链接（按需展开）▾</strong>';
  const ol=refs.querySelector('ol');
  details.append(sum);
  if(ol)details.append(ol);
  refs.remove();
  helpers.append(details);
 }

 if(planner)planner.after(helpers);
 else shell.append(helpers);
}

function moveDocumentsToBottom(shell){
 const docs=$('#documents');
 const foot=shell.querySelector('footer');
 if(!docs)return;
 docs.className='bottom-docs';
 docs.innerHTML=`
  <div class="bottom-docs-head">
   <h3>先分清三个证件（基础知识）</h3>
   <span class="sub" style="margin:0">合法在华工作 = 同时拥有「工作许可」+「工作类居留许可」</span>
  </div>
  <div class="docs">
   <div class="doc"><h3>01 工作许可（准许工作）</h3><p>由外专/人社部门发。境外申请先拿《工作许可通知》，现已与电子社保卡融合。</p></div>
   <div class="doc"><h3>02 Z 字签证（用来入境）</h3><p>由驻外使领馆/签证中心发。只负责让你合法入境中国，不能代替工作许可或居留。</p></div>
   <div class="doc"><h3>03 工作类居留许可（准许长住）</h3><p>由公安出入境发。贴在护照上，凭此在华长期居住。临时停留证不能用来工作。</p></div>
  </div>
  <div class="deadlines">
   <div class="deadline"><b>24 小时内</b><small>住非酒店住所，须办住宿登记</small></div>
   <div class="deadline"><b>30 天内</b><small>持 Z 签入境后，须申请居留许可</small></div>
   <div class="deadline"><b>提前 30 天</b><small>工作许可和居留许可各自提前续签</small></div>
   <div class="deadline"><b>10 个工作日</b><small>离职后，原公司须注销工作许可</small></div>
  </div>
  <div class="redline"><b>记住一条底线：</b>把材料发给顾问 ≠ 系统已提交 ≠ 政府已受理 ≠ 办好了。在同时拿到新的「工作许可」和「工作类居留许可」之前，不能开始工作。</div>
 `;
 if(foot)foot.before(docs);
 else shell.append(docs);
}

function addSessionPagers(){
 PAGER_ORDER.forEach((item,idx)=>{
  if(item.id==='overview')return;
  const sec=$(`[data-session="${item.id}"]`);
  if(!sec)return;
  const prev=PAGER_ORDER[idx-1];
  const next=PAGER_ORDER[idx+1]||PAGER_ORDER[0];
  const pager=document.createElement('div');
  pager.className='session-pager';
  pager.innerHTML=`
   <button type="button" class="pager-btn" data-jump="${prev.id}">← ${prev.id==='overview'?'返回总览':'上一节：'+prev.label}</button>
   <button type="button" class="pager-btn primary" data-jump="${next.id}">${next.id==='overview'?'返回总览':'下一节：'+next.label} →</button>
  `;
  sec.append(pager);
 });
}

export function enhanceWorkspace(){
 const ws=$('#workspace');
 const shell=ws?.querySelector('.shell');
 if(!ws||!shell)return;
 replaceAdvisorTerms(ws);
 simplifyHero(shell);
 rebuildToc();
 rebuildOverview();
 for(const key of ['new','renew','transfer','stay'])transformFlowSection(key);
 buildHelpersSession(shell);
 addSessionPagers();
 moveDocumentsToBottom(shell);
}
