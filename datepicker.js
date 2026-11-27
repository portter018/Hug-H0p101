/* ============================================================
   ปฏิทินเลือกวันที่ (ภาษาไทย ปี พ.ศ.) — ใช้แทนช่อง <input type="date"> ทุกช่องอัตโนมัติ
   ค่าในช่องยังเป็นรูปแบบเดิม (ปี ค.ศ. เช่น 2026-11-29) โค้ดส่วนอื่นจึงไม่ต้องแก้
   ============================================================ */
(function(){
 const TH_M=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
 const TH_MS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
 const TH_D=['อา','จ','อ','พ','พฤ','ศ','ส'];
 const TH_DL=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
 const p2=n=>String(n).padStart(2,'0');
 const iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
 const parse=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
 const label=s=>{const d=parse(s);return d?TH_DL[d.getDay()]+' '+d.getDate()+' '+TH_MS[d.getMonth()]+' '+(d.getFullYear()+543):'เลือกวันที่'};
 const desc=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
 let pop=null,cur=null;

 function enhance(inp){
  if(inp.dataset.dp)return;inp.dataset.dp='1';
  const btn=document.createElement('button');btn.type='button';btn.className='dp-btn';
  btn.setAttribute('aria-haspopup','dialog');if(inp.id)btn.setAttribute('aria-label',(inp.getAttribute('aria-label')||'เลือกวันที่'));
  const upd=()=>{btn.innerHTML='<span class="dp-ic">📅</span><span>'+label(desc.get.call(inp))+'</span><span class="dp-car">▾</span>'};
  // ให้ปุ่มเปลี่ยนตามเมื่อโค้ดตั้งค่า input.value
  Object.defineProperty(inp,'value',{get(){return desc.get.call(this)},set(v){desc.set.call(this,v);upd()},configurable:true});
  inp.classList.add('dp-hidden');inp.tabIndex=-1;
  inp.insertAdjacentElement('afterend',btn);upd();
  btn.onclick=e=>{e.preventDefault();pop&&cur===inp?close():open(inp,btn)};
  inp._dpUpd=upd;
 }
 function close(){if(pop){pop.remove();pop=null;cur=null}}
 function open(inp,btn){
  close();cur=inp;
  const sel=parse(inp.value),today=new Date();today.setHours(0,0,0,0);
  const min=parse(inp.min),max=parse(inp.max);
  let view=new Date((sel||today).getFullYear(),(sel||today).getMonth(),1);
  pop=document.createElement('div');pop.className='dp-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','ปฏิทิน');
  (btn.closest('dialog[open]')||document.body).appendChild(pop);
  const pick=d=>{inp.value=iso(d);inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));close();btn.focus()};
  const ok=d=>!(min&&d<min)&&!(max&&d>max);
  function draw(){
   const y=view.getFullYear(),m=view.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
   const prevOk=!min||new Date(y,m,0)>=min,nextOk=!max||new Date(y,m+1,1)<=max;
   let cells='';
   for(let i=0;i<first;i++)cells+='<span></span>';
   for(let d=1;d<=days;d++){
    const dt=new Date(y,m,d),cls=['dp-d'];
    if(+dt===+today)cls.push('dp-today');if(sel&&+dt===+sel)cls.push('dp-sel');if(dt.getDay()===0)cls.push('dp-sun');
    cells+=`<button type="button" class="${cls.join(' ')}" data-d="${d}"${ok(dt)?'':' disabled'}>${d}</button>`;
   }
   const tmr=new Date(today);tmr.setDate(tmr.getDate()+1);
   pop.innerHTML=`<div class="dp-head"><button type="button" class="dp-nav" data-nav="-1" aria-label="เดือนก่อน"${prevOk?'':' disabled'}>‹</button>
    <div class="dp-title"><b>${TH_M[m]}</b> <span>${y+543}</span></div>
    <button type="button" class="dp-nav" data-nav="1" aria-label="เดือนถัดไป"${nextOk?'':' disabled'}>›</button></div>
    <div class="dp-sel-lbl">${sel?'เลือกแล้ว: '+label(iso(sel)):'ยังไม่ได้เลือกวัน'}</div>
    <div class="dp-wk">${TH_D.map((w,i)=>`<span${i===0?' class="dp-sun"':''}>${w}</span>`).join('')}</div>
    <div class="dp-grid">${cells}</div>
    <div class="dp-foot"><button type="button" class="dp-chip" data-q="0"${ok(today)?'':' disabled'}>วันนี้</button><button type="button" class="dp-chip" data-q="1"${ok(tmr)?'':' disabled'}>พรุ่งนี้</button><button type="button" class="dp-close">ปิด</button></div>`;
   pop.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{view=new Date(y,m+(+b.dataset.nav),1);draw()});
   pop.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>pick(new Date(y,m,+b.dataset.d)));
   pop.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const d=new Date(today);d.setDate(d.getDate()+(+b.dataset.q));pick(d)});
   pop.querySelector('.dp-close').onclick=()=>{close();btn.focus()};
  }
  draw();
  // วางปฏิทินใต้ปุ่ม (ถ้าล้นจอให้ขึ้นด้านบน)
  const r=btn.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  let left=Math.min(Math.max(8,r.left),innerWidth-w-8),top=r.bottom+6;
  if(top+h>innerHeight-8)top=Math.max(8,r.top-h-6);
  pop.style.left=left+'px';pop.style.top=top+'px';
  const f=pop.querySelector('.dp-sel')||pop.querySelector('.dp-today:not([disabled])')||pop.querySelector('.dp-d:not([disabled])');f&&f.focus();
 }
 document.addEventListener('mousedown',e=>{if(pop&&!pop.contains(e.target)&&!e.target.closest('.dp-btn'))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop){e.stopPropagation();e.preventDefault();const b=cur&&cur.nextElementSibling;close();b&&b.focus()}},true);
 addEventListener('resize',close);
 document.addEventListener('scroll',e=>{if(pop&&!pop.contains(e.target))close()},true);
 // ใช้กับช่องวันที่ที่มีอยู่ และที่สร้างใหม่ทีหลัง (เช่น ในหน้าต่างจองคิว)
 const scan=root=>root.querySelectorAll&&root.querySelectorAll('input[type=date]:not([data-dp])').forEach(enhance);
 const start=()=>{scan(document);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches&&n.matches('input[type=date]'))enhance(n);scan(n)}}))).observe(document.body,{childList:true,subtree:true})};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();