const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));

const VALID_SESSIONS=new Set(['overview','new','renew','transfer','stay','planner','helpers']);

export function switchSession(target){
 let id=String(target||'overview').replace(/^#/,'');
 if(id.startsWith('step-transfer-')||id==='gantt')id='transfer';
 if(['roles','contacts','refs'].includes(id))id='helpers';
 if(!VALID_SESSIONS.has(id))id='overview';

 for(const el of $$('[data-session]'))el.classList.toggle('active',el.dataset.session===id);
 for(const btn of $$('.toc-btn')){
  const isAct=btn.dataset.target===id;
  btn.classList.toggle('active',isAct);
  if(isAct)btn.setAttribute('aria-current','page');
  else btn.removeAttribute('aria-current');
 }
 document.body.classList.remove('toc-open');
 const mobile=$('.toc-toggle');
 if(mobile)mobile.setAttribute('aria-expanded','false');
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
 window.scrollTo(0,0);
}

export function setupNavigation(){
 const body=document.body;
 const mobile=$('.toc-toggle');
 const desktop=$('.toc-desktop-toggle');
 const shade=$('.toc-shade');
 const closeBtn=$('.toc-close');

 const close=()=>{
  body.classList.remove('toc-open');
  if(mobile)mobile.setAttribute('aria-expanded','false');
 };

 if(mobile){
  mobile.onclick=()=>{
   body.classList.toggle('toc-open');
   mobile.setAttribute('aria-expanded',String(body.classList.contains('toc-open')));
  };
 }
 if(shade)shade.onclick=close;
 if(closeBtn)closeBtn.onclick=close;
 if(desktop){
  desktop.onclick=()=>{
   const c=body.classList.toggle('toc-collapsed');
   desktop.textContent=c?'»':'«';
   desktop.setAttribute('aria-expanded',String(!c));
   desktop.title=c?'展开目录':'收起目录';
  };
 }

 for(const btn of $$('.toc-btn'))btn.onclick=()=>switchSession(btn.dataset.target);
 for(const btn of $$('[data-jump]'))btn.onclick=()=>switchSession(btn.dataset.jump);

 window.addEventListener('hashchange',()=>switchSession(location.hash||'#overview'));
 window.addEventListener('resize',()=>{
  if(innerWidth<=1000){
   body.classList.remove('toc-collapsed');
   if(desktop){desktop.textContent='«';desktop.setAttribute('aria-expanded','true');}
  }else close();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});

 switchSession(location.hash||'#overview');
}
