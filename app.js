/* ===== ชั้นข้อมูล: โหลดจาก Supabase แล้วบันทึกเฉพาะแถวที่เปลี่ยน ===== */
const TBL=['customers','pets','services','bookings'];
let db={customers:[],pets:[],services:[],bookings:[]},snap={};
const take=()=>{snap={};TBL.forEach(t=>{snap[t]=Object.fromEntries(db[t].map(r=>[r.id,JSON.stringify(r)]))})};
async function loadAll(){for(const t of TBL){const{data,error}=await sb.from(t).select('*');if(error)throw error;db[t]=data}take()}
let q=Promise.resolve();
function save(){q=q.then(async()=>{try{
 for(const t of TBL){
  const cur=Object.fromEntries(db[t].map(r=>[r.id,JSON.stringify(r)]));
  const up=db[t].filter(r=>cur[r.id]!==snap[t][r.id]),del=Object.keys(snap[t]).filter(id=>!(id in cur));
  if(up.length){const{error}=await sb.from(t).upsert(up);if(error)throw error}
  if(del.length){const{error}=await sb.from(t).delete().in('id',del);if(error)throw error}
 }take()}catch(e){alert('บันทึกไม่สำเร็จ: '+e.message)}})}

/* ===== ตัวช่วย ===== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return ds(d)};
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const baht=n=>'฿'+Number(n||0).toLocaleString('th-TH');
const dfmt=s=>{const[y,m,d]=s.split('-');return d+'/'+m+'/'+(+y+543)};
const ST={booked:'จองแล้ว',waiting:'รอคิว',serving:'กำลังให้บริการ',done:'เสร็จสิ้น',cancel:'ยกเลิก'};
const PAY={cash:'เงินสด',transfer:'โอนเงิน',card:'บัตร',none:'ยังไม่ชำระ'};
const paid=b=>b.pay&&!b.pay.void?b.pay:null;
const cust=id=>db.customers.find(c=>c.id===id),pet=id=>db.pets.find(p=>p.id===id);
const petLabel=p=>p?p.name+' ('+(cust(p.cid)?.name||'-')+')':'-';
const badge=s=>`<span class="chip s-${s}">${ST[s]}</span>`;
const onl=b=>b.online?' <span class="chip s-online" title="ลูกค้าจองเองผ่านเว็บ">🌐 ออนไลน์</span>':'';                 // ลูกค้าจองเอง
const pend=b=>!!(b.pay_req&&!b.pay_req.rejected&&!paid(b));   // ลูกค้าแจ้งโอนแล้ว รอแอดมินตรวจ
const reqTag=b=>pend(b)?`<div style="margin-top:4px"><span class="chip s-waiting">📩 ลูกค้าแจ้งโอน ${baht(b.pay_req.amount)}</span>${b.pay_req.slip?` <button class="btn alt sm" data-act="slip" data-id="${b.id}">ดูสลิป</button>`:''}${b.pay_req.ref?`<div class="mute">อ้างอิง: ${esc(b.pay_req.ref)}</div>`:''}</div>`
 :b.pay_req?.rejected&&!paid(b)?`<div style="margin-top:4px"><span class="chip s-cancel">❌ ปฏิเสธการแจ้งชำระ</span><div class="mute">${esc(b.pay_req.rejected.reason)}</div></div>`:'';
const show=(el,on)=>{el.hidden=!on};
let user=null,ui={tab:'dash',range:'week',fr:'today',qdate:ds(new Date()),hpet:'all',cat:'all',ccat:'all',sort:'pop',q:''};
try{Object.assign(ui,JSON.parse(sessionStorage.getItem('shopUi')||'{}'))}catch(e){}   // จำค่าตอนกดกลับจากหน้ารายละเอียด
const keepUi=()=>{try{sessionStorage.setItem('shopUi',JSON.stringify({tab:ui.tab,cat:ui.cat,ccat:ui.ccat,sort:ui.sort,q:ui.q}))}catch(e){}};
const TITLES={dash:'แผงควบคุม',book:'จองคิว',queue:'คิววันนี้',pay:'การชำระเงิน',cust:'ลูกค้า',svc:'บริการและราคา',hist:'ประวัติการใช้บริการ'};
const DAYS={today:1,week:7,month:30,year:365};

/* ===== ฟอร์มป๊อปอัป ===== */
function openForm(title,fields,cb){
 const d=$('#dlg');
 d.innerHTML=`<form><h3>${esc(title)}</h3>${fields.map(f=>`<label for="f_${f.k}">${f.label}</label>`+(f.opts?`<select id="f_${f.k}" name="${f.k}">${f.opts.map(o=>`<option value="${esc(o[0])}"${o[0]==f.val?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`:f.type==='area'?`<textarea id="f_${f.k}" name="${f.k}" rows="2">${esc(f.val||'')}</textarea>`:`<input id="f_${f.k}" name="${f.k}" type="${f.type||'text'}" value="${esc(f.val??'')}"${f.req===false?'':' required'}>`)).join('')}
 <div class="acts" style="margin-top:16px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn">บันทึก</button></div></form>`;
 $('#x').onclick=()=>d.close();
 d.querySelector('form').onsubmit=e=>{e.preventDefault();cb(Object.fromEntries(new FormData(e.target)));save();d.close();render()};
 d.showModal();
}

/* ===== การกระทำของผู้ใช้ ===== */
function bookForm(){
 if(!db.pets.length)return alert('ยังไม่มีสัตว์เลี้ยง เพิ่มลูกค้าและสัตว์เลี้ยงที่แท็บ “ลูกค้า” ก่อน');
 if(!db.services.length)return alert('ยังไม่มีบริการ เพิ่มที่แท็บ “บริการและราคา” ก่อน');
 openForm('จองคิวใหม่',[
  {k:'pid',label:'สัตว์เลี้ยง',opts:db.pets.map(p=>[p.id,petLabel(p)])},
  {k:'sid',label:'บริการ',opts:db.services.map(s=>[s.id,s.name+' – '+baht(s.price)])},
  {k:'date',label:'วันที่',type:'date',val:ds(new Date())},
  {k:'time',label:'เวลา',type:'time',val:'10:00'}],o=>{
  const s=db.services.find(x=>x.id===o.sid);
  db.bookings.push({id:uid(),pid:o.pid,sid:s.id,sname:s.name,date:o.date,time:o.time,status:'booked',price:s.price,note:'',pay:null})});
}
function setSt(id,st){db.bookings.find(b=>b.id===id).status=st;save();render()}
function finish(id){
 const b=db.bookings.find(x=>x.id===id);
 openForm('บันทึกการให้บริการ: '+petLabel(pet(b.pid)),[
  {k:'note',label:'บันทึกการให้บริการ',type:'area',val:b.note,req:false},
  {k:'price',label:'ราคา (บาท)',type:'number',val:b.price}],o=>{
  b.status='done';b.note=o.note;b.price=+o.price;
  setTimeout(()=>payNow(id),0)});
}
/* ===== ระบบชำระเงิน ===== */
const PM=['cash','transfer','card'];
const r2=n=>Math.round((+n||0)*100)/100;
const pdate=b=>b.pay.at?ds(new Date(b.pay.at)):b.date;
const ptime=b=>{if(!b.pay.at)return dfmt(b.date);const t=new Date(b.pay.at);return dfmt(ds(t))+' '+pad(t.getHours())+':'+pad(t.getMinutes())};
const ppId=()=>typeof PROMPTPAY_ID!=='undefined'?String(PROMPTPAY_ID).replace(/\D/g,''):'';
const shopName=()=>typeof SHOP_NAME!=='undefined'&&SHOP_NAME?SHOP_NAME:'ร้านสัตว์เลี้ยง';

// เลขที่ใบเสร็จ: R + ปีเดือนวัน + ลำดับของวันนั้น เช่น R261118-001
function receiptNo(){
 const d=new Date(),p='R'+String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())+'-';
 const n=Math.max(0,...db.bookings.map(b=>b.pay&&String(b.pay.no||'').startsWith(p)?+String(b.pay.no).slice(p.length):0));
 return p+String(n+1).padStart(3,'0');
}

// PromptPay QR (EMVCo) พร้อมยอดเงิน
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
function ppPayload(id,amt){
 const t=(k,v)=>k+String(v.length).padStart(2,'0')+v;
 const tgt=id.length>=13?t('02',id):t('01',('0066'+id.replace(/^0/,'')).slice(-13));
 const s=t('00','01')+t('01',amt?'12':'11')+t('29',t('00','A000000677010111')+tgt)+t('58','TH')+t('53','764')+(amt?t('54',amt.toFixed(2)):'')+'6304';
 return s+crc16(s);
}
function qrSvg(text){
 if(typeof qrcode==='undefined')return '';
 const q=qrcode(0,'M');q.addData(text);q.make();
 const n=q.getModuleCount(),m=4;let p='';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))p+=`M${c+m},${r+m}h1v1h-1z`;
 return `<svg viewBox="0 0 ${n+2*m} ${n+2*m}" width="200" height="200" role="img" aria-label="QR พร้อมเพย์" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
}

function payNow(id){
 const b=db.bookings.find(x=>x.id===id);if(!b)return;
 if(paid(b))return showReceipt(id);
 const d=$('#dlg'),due=r2(b.price);let m=pend(b)?'transfer':'cash';
 const LBL={transfer:'เลขอ้างอิงสลิป / ชื่อผู้โอน (ถ้ามี)',card:'เลขอนุมัติบัตร / 4 หลักท้าย (ถ้ามี)'};
 d.innerHTML=`<form id="payF"><h3>รับชำระเงิน</h3>
 <div class="mute">${esc(petLabel(pet(b.pid)))} · ${esc(b.sname)} · ${dfmt(b.date)}</div>
 ${pend(b)?`<div class="info" style="margin-top:10px">📩 ลูกค้าแจ้งโอน <b>${baht(b.pay_req.amount)}</b>${b.pay_req.ref?' · อ้างอิง '+esc(b.pay_req.ref):''} ${b.pay_req.slip?`<button type="button" class="btn alt sm" data-act="slip" data-id="${b.id}">ดูสลิป</button>`:''}<div class="mute">ตรวจยอดในบัญชีก่อน แล้วกด “ยืนยันรับชำระ” — ถ้าไม่ถูกต้องกด “ปฏิเสธ”</div><div class="acts" style="margin-top:8px"><button type="button" class="btn bad sm" data-act="rejectPay" data-id="${b.id}">❌ ปฏิเสธการแจ้งชำระ</button></div></div>`:''}
 <div class="payrow"><span>ราคา</span><b>${baht(due)}</b></div>
 <label for="pd">ส่วนลด (บาท)</label><input id="pd" type="number" min="0" max="${due}" step="0.01" value="0" inputmode="decimal">
 <div class="payrow tot"><span>ยอดที่ต้องชำระ</span><b id="pnet"></b></div>
 <div class="rng pm" role="group" aria-label="วิธีชำระเงิน">${PM.map(k=>`<button type="button" data-m="${k}">${PAY[k]}</button>`).join('')}</div>
 <div id="pcash"><label for="prc">รับเงินมา (บาท)</label><input id="prc" type="number" min="0" step="0.01" inputmode="decimal" placeholder="เว้นว่าง = รับพอดี">
  <div class="acts" style="margin-top:6px"><button type="button" class="btn alt sm" data-q="0">พอดี</button><button type="button" class="btn alt sm" data-q="100">100</button><button type="button" class="btn alt sm" data-q="500">500</button><button type="button" class="btn alt sm" data-q="1000">1,000</button></div>
  <div class="payrow" style="margin-top:8px"><span>เงินทอน</span><b id="pchg"></b></div></div>
 <div id="ptr" hidden><div class="qr" id="pqr"></div><div class="mute" id="pqrm" style="text-align:center"></div></div>
 <div id="pref" hidden><label for="prf" id="prfl"></label><input id="prf" type="text" maxlength="60"></div>
 <div class="err" id="perr" role="alert"></div>
 <div class="acts" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ชำระภายหลัง</button><button class="btn" id="pok">ยืนยันรับชำระ</button></div></form>`;
 const net=()=>Math.max(0,r2(due-Math.min(due,Math.max(0,+$('#pd').value||0))));
 const rcv=()=>{const v=$('#prc').value;return v===''?null:r2(v)};
 function sync(){
  const n=net(),rc=rcv();
  $('#pnet').textContent=baht(n);
  $$('#payF [data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));
  show($('#pcash'),m==='cash');show($('#ptr'),m==='transfer');show($('#pref'),m!=='cash');
  $('#perr').textContent='';$('#pok').disabled=false;
  if(m==='cash'){
   const ch=rc===null?0:rc-n;
   $('#pchg').textContent=baht(Math.max(0,ch));
   if(rc!==null&&ch<0){$('#perr').textContent='รับเงินมาไม่พอ ขาดอีก '+baht(-ch);$('#pok').disabled=true}
  }else{$('#prfl').textContent=LBL[m]}
  if(m==='transfer'){
   const id=ppId();
   if(!id)$('#pqr').innerHTML='',$('#pqrm').textContent='ยังไม่ได้ตั้งค่าพร้อมเพย์ ใส่เบอร์หรือเลขบัตรใน config.js เพื่อแสดง QR';
   else if(!n)$('#pqr').innerHTML='',$('#pqrm').textContent='ยอดชำระเป็น 0 บาท ไม่ต้องโอน';
   else{const svg=qrSvg(ppPayload(id,n));$('#pqr').innerHTML=svg;$('#pqrm').textContent=svg?'สแกนด้วยแอปธนาคาร · '+baht(n):'โหลดตัวสร้าง QR ไม่สำเร็จ โอนมาที่ '+id}
  }
 }
 d.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{m=x.dataset.m;sync()});
 d.querySelectorAll('[data-q]').forEach(x=>x.onclick=()=>{$('#prc').value=x.dataset.q==='0'?net():x.dataset.q;sync()});
 $('#pd').oninput=sync;$('#prc').oninput=sync;
 $('#x').onclick=()=>{d.close();render()};
 $('#payF').onsubmit=e=>{
  e.preventDefault();sync();if($('#pok').disabled)return;
  const n=net(),rc=rcv(),p={no:receiptNo(),method:m,amount:n,discount:r2(due-n),at:new Date().toISOString(),by:user};
  if(m==='cash'){p.received=rc===null?n:rc;p.change=r2(p.received-n)}
  else if($('#prf').value.trim())p.ref=$('#prf').value.trim();
  if(b.pay&&b.pay.void)p.prev=b.pay;
  if(pend(b))p.req=b.pay_req;   // เก็บข้อมูลที่ลูกค้าแจ้งโอนไว้ในใบเสร็จ
  b.pay=p;save();d.close();render();showReceipt(id);
 };
 if(pend(b))$('#prf').value=b.pay_req.ref||'';
 sync();d.showModal();
}

function showReceipt(id){
 const b=db.bookings.find(x=>x.id===id);if(!b||!b.pay)return;
 const p=b.pay,pt=pet(b.pid),c=pt&&cust(pt.cid),d=$('#dlg');
 const row=(k,v,cls='')=>`<div class="payrow ${cls}"><span>${k}</span><span>${v}</span></div>`;
 d.innerHTML=`<div class="rcpt"><h3 style="text-align:center">🐶 ${esc(shopName())}</h3>
 <div class="mute" style="text-align:center">ใบเสร็จรับเงิน${p.void?' · <b class="s-cancel">ยกเลิกแล้ว</b>':''}</div><hr>
 ${row('เลขที่',esc(p.no||'-'))}${row('วันที่',ptime(b))}${row('ลูกค้า',esc(c?.name||'-'))}${row('สัตว์เลี้ยง',esc(pt?.name||'-'))}<hr>
 ${row(esc(b.sname),baht(+p.amount+(+p.discount||0)))}${p.discount?row('ส่วนลด','-'+baht(p.discount)):''}${row('ยอดสุทธิ',baht(p.amount),'tot')}<hr>
 ${row('ชำระโดย',PAY[p.method]||'-')}${p.method==='cash'&&p.received!=null?row('รับเงิน',baht(p.received))+row('เงินทอน',baht(p.change)):''}${p.ref?row('อ้างอิง',esc(p.ref)):''}
 ${p.void?`<hr>${row('เหตุผลที่ยกเลิก',esc(p.void.reason))}`:''}
 <p class="mute" style="text-align:center;margin:12px 0 0">ขอบคุณที่ใช้บริการ</p>
 <div class="acts noprint" style="margin-top:16px;justify-content:flex-end"><button type="button" class="btn alt" id="rx">ปิด</button><button type="button" class="btn" id="rp">พิมพ์ใบเสร็จ</button></div></div>`;
 $('#rx').onclick=()=>d.close();$('#rp').onclick=()=>window.print();
 d.showModal();
}

/* ===== ปฏิเสธการแจ้งชำระ: เลือกสาเหตุ แล้วลูกค้าจะเห็นสาเหตุนี้ ===== */
const REJECT_REASONS=['สลิปไม่ถูกต้อง / ไม่ชัดเจน','ลูกค้าไม่ได้แนบรูปสลิป','ยอดเงินในสลิปไม่ตรงกับยอดที่ต้องชำระ','ไม่พบยอดเงินเข้าบัญชีของร้าน','โอนผิดบัญชี / ชื่อผู้รับไม่ถูกต้อง','สลิปซ้ำ (เคยใช้แจ้งชำระแล้ว)','วันที่หรือเวลาในสลิปไม่ตรงกับการจอง','อื่นๆ (ระบุเอง)'];
function rejectPay(id){
 const b=db.bookings.find(x=>x.id===id);if(!pend(b))return;
 const d=$('#dlg');
 d.innerHTML=`<form id="rjF"><h3>❌ ปฏิเสธการแจ้งชำระ</h3>
 <div class="mute">${esc(petLabel(pet(b.pid)))} · ${esc(b.sname)} · ${baht(b.pay_req.amount)}</div>
 <label>เลือกสาเหตุ (ลูกค้าจะเห็นข้อความนี้)</label>
 <div class="reasons">${REJECT_REASONS.map((r,i)=>`<label class="rsn"><input type="radio" name="rr" value="${esc(r)}"${i===0?' checked':''}> <span>${i+1}. ${esc(r)}</span></label>`).join('')}</div>
 <div id="rjOther" hidden><label for="rjTxt">ระบุสาเหตุ</label><input id="rjTxt" maxlength="120" placeholder="พิมพ์สาเหตุที่ปฏิเสธ"></div>
 <label for="rjNote">ข้อความเพิ่มเติมถึงลูกค้า (ไม่บังคับ)</label><textarea id="rjNote" rows="2" maxlength="200" placeholder="เช่น กรุณาโอนเพิ่มอีก 50 บาท แล้วแนบสลิปใหม่"></textarea>
 <div class="err" id="rjErr" role="alert"></div>
 <div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn alt" id="rjBack">← กลับ</button><button class="btn bad" id="rjOk" style="background:var(--bad);color:#fff;border-color:var(--bad)">ยืนยันปฏิเสธ</button></div></form>`;
 const other=()=>d.querySelector('input[name=rr]:checked').value===REJECT_REASONS.at(-1);
 d.querySelectorAll('input[name=rr]').forEach(x=>x.onchange=()=>{$('#rjOther').hidden=!other();if(other())$('#rjTxt').focus()});
 $('#rjBack').onclick=()=>payNow(id);
 $('#rjF').onsubmit=e=>{
  e.preventDefault();
  const reason=other()?$('#rjTxt').value.trim():d.querySelector('input[name=rr]:checked').value;
  if(!reason)return $('#rjErr').textContent='กรุณาระบุสาเหตุ';
  b.pay_req={...b.pay_req,rejected:{reason,note:$('#rjNote').value.trim(),at:new Date().toISOString(),by:user}};
  save();d.close();render();
 };
 if(!d.open)d.showModal();
}
async function viewSlip(id){
 const b=db.bookings.find(x=>x.id===id);if(!b?.pay_req?.slip)return;
 const{data,error}=await sb.storage.from('slips').createSignedUrl(b.pay_req.slip,600);
 if(error)return alert('เปิดสลิปไม่สำเร็จ: '+error.message);
 const z=document.createElement('div');z.className='zoom';z.innerHTML=`<img src="${esc(data.signedUrl)}" alt="สลิปโอนเงิน">`;z.onclick=e=>{e.stopPropagation();z.remove()};(document.querySelector('dialog[open]')||document.body).appendChild(z);   // ถ้ามีหน้าต่างเปิดอยู่ ให้รูปขึ้นทับหน้าต่าง
}
function voidPay(id){
 const b=db.bookings.find(x=>x.id===id);if(!b||!paid(b))return;
 const r=prompt('ยกเลิกใบเสร็จ '+(b.pay.no||'')+' — ระบุเหตุผล (จำเป็น)');
 if(r===null)return;
 if(!r.trim())return alert('กรุณาระบุเหตุผลในการยกเลิก');
 b.pay.void={at:new Date().toISOString(),reason:r.trim(),by:user};
 save();render();
}

function rPay(){
 const len=DAYS[ui.fr],a=addDays(1-len),z=addDays(0);
 $$('[data-frange]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.frange===ui.fr));
 const inR=db.bookings.filter(b=>b.pay&&pdate(b)>=a&&pdate(b)<=z).sort((x,y)=>(y.pay.at||y.date).localeCompare(x.pay.at||x.date));
 const ok=inR.filter(b=>!b.pay.void),sum=f=>ok.filter(f).reduce((s,b)=>s+(+b.pay.amount||0),0);
 const K=(ic,t,v,sub)=>`<div class="kc"><div class="kh"><span>${ic} ${t}</span></div><div class="kb"><b>${v}</b><span>${sub}</span></div></div>`;
 const bym=k=>ok.filter(b=>b.pay.method===k);
 $('#payKpi').innerHTML=K('💰','รับชำระรวม',baht(sum(()=>1)),ok.length+' ใบเสร็จ · '+dfmt(a)+' – '+dfmt(z))
  +PM.map(k=>K({cash:'💵',transfer:'📱',card:'💳'}[k],PAY[k],baht(sum(b=>b.pay.method===k)),bym(k).length+' รายการ')).join('');
 const owed=db.bookings.filter(b=>!paid(b)&&b.status!=='cancel'&&!b.pay_req?.rejected&&(b.status==='done'||b.pay_req))   // ที่ถูกปฏิเสธ ย้ายไปหมวดด้านล่าง.sort((x,y)=>(y.date+y.time).localeCompare(x.date+x.time));
 show($('#owedTable'),owed.length);show($('#owedEmpty'),!owed.length);
 $('#owedSum').textContent=owed.length?'รวมค้างชำระ '+baht(owed.reduce((s,b)=>s+(+b.price||0),0))+' จาก '+owed.length+' รายการ':'';
 $('#owedRows').innerHTML=owed.map(b=>`<tr><td>${dfmt(b.date)} ${b.time}</td><td>${esc(petLabel(pet(b.pid)))}${onl(b)}</td><td>${esc(b.sname)}<div>${badge(b.status)}</div></td><td>${baht(b.price)}${b.pay&&b.pay.void?'<div class="mute">ใบเสร็จ '+esc(b.pay.no||'')+' ถูกยกเลิก</div>':''}${reqTag(b)}</td><td><button class="btn sm" data-act="pay" data-id="${b.id}">${pend(b)?'ตรวจสอบ + ยืนยัน':'รับชำระเงิน'}</button></td></tr>`).join('');
 const rej=db.bookings.filter(b=>!paid(b)&&b.status!=='cancel'&&b.pay_req?.rejected).sort((x,y)=>String(y.pay_req.rejected.at).localeCompare(String(x.pay_req.rejected.at)));
 show($('#rejTable'),rej.length);show($('#rejEmpty'),!rej.length);
 $('#rejSum').textContent=rej.length?rej.length+' รายการ · รอลูกค้าแจ้งชำระใหม่':'';
 $('#rejRows').innerHTML=rej.map(b=>{const r=b.pay_req.rejected;return `<tr><td>${dfmt(b.date)} ${b.time}</td><td>${esc(petLabel(pet(b.pid)))}${onl(b)}</td><td>${esc(b.sname)}<div>${badge(b.status)}</div></td><td>${baht(b.price)}</td><td><span class="chip s-cancel">❌ ${esc(r.reason)}</span>${r.note?`<div class="mute">ข้อความถึงลูกค้า: ${esc(r.note)}</div>`:''}<div class="mute">ปฏิเสธเมื่อ ${r.at?ptime({pay:{at:r.at},date:b.date}):'-'}${b.pay_req.slip?` · <button class="btn alt sm" data-act="slip" data-id="${b.id}">ดูสลิปเดิม</button>`:''}</div></td><td><button class="btn alt sm" data-act="pay" data-id="${b.id}">รับชำระเงิน</button></td></tr>`}).join('');
 show($('#payTable'),inR.length);show($('#payEmpty'),!inR.length);
 $('#payRows').innerHTML=inR.map(b=>{const p=b.pay;return `<tr><td>${esc(p.no||'-')}</td><td>${ptime(b)}</td><td>${esc(petLabel(pet(b.pid)))}<div class="mute">${esc(b.sname)}</div></td><td>${PAY[p.method]||'-'}${p.ref?'<div class="mute">'+esc(p.ref)+'</div>':''}</td><td>${p.void?'<s>'+baht(p.amount)+'</s> <span class="chip s-cancel">ยกเลิกแล้ว</span>':baht(p.amount)}</td><td><div class="acts"><button class="btn alt sm" data-act="receipt" data-id="${b.id}">ใบเสร็จ</button>${p.void?'':`<button class="btn bad sm" data-act="voidPay" data-id="${b.id}">ยกเลิก</button>`}</div></td></tr>`}).join('');
}
function addCust(){openForm('เพิ่มลูกค้า',[{k:'name',label:'ชื่อลูกค้า'},{k:'phone',label:'เบอร์โทร',type:'tel'}],o=>db.customers.push({id:uid(),...o}))}
function addPet(cid){openForm('เพิ่มสัตว์เลี้ยงของ '+cust(cid).name,[{k:'name',label:'ชื่อสัตว์เลี้ยง'},{k:'type',label:'ประเภท',opts:['สุนัข','แมว','กระต่าย','อื่นๆ'].map(x=>[x,x])},{k:'breed',label:'สายพันธุ์',req:false},{k:'note',label:'หมายเหตุ (โรค/ภูมิแพ้/นิสัย)',type:'area',req:false}],o=>db.pets.push({id:uid(),cid,...o}))}
/* ===== บริการ: หมวด + การ์ด ===== */
const CATS=['อาบน้ำ-ตัดขน','ตัดแต่งขน','ดูแลสุขภาพ','บริการอื่น ๆ'];
const CAT_ICON={'อาบน้ำ-ตัดขน':'🛁','ตัดแต่งขน':'✂️','ดูแลสุขภาพ':'🩺','บริการอื่น ๆ':'🐾'};
const catOf=s=>s.category||'บริการอื่น ๆ';
function compress(f,max=900){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):no(new Error('แปลงรูปไม่สำเร็จ')),'image/jpeg',.85)};i.onerror=()=>no(new Error('ไฟล์นี้ไม่ใช่รูปภาพ'));i.src=URL.createObjectURL(f)})}
function svcForm(id){
 const s=db.services.find(x=>x.id===id),d=$('#dlg');let img=s?.image||'';
 const cat=s?catOf(s):(ui.cat!=='all'?ui.cat:CATS[0]);
 d.innerHTML=`<form id="sf"><h3>${s?'แก้ไขบริการ':'เพิ่มบริการ'}</h3>
 <label for="sn">ชื่อบริการ</label><input id="sn" required value="${esc(s?.name)}">
 <label for="sp">ราคา (บาท)</label><input id="sp" type="number" min="0" required value="${esc(s?.price)}">
 <label for="sc">หมวดหมู่</label><select id="sc">${CATS.map(c=>`<option${c===cat?' selected':''}>${esc(c)}</option>`).join('')}</select>
 <label for="sd">รายละเอียด</label><textarea id="sd" rows="2" placeholder="อธิบายบริการสั้นๆ">${esc(s?.description)}</textarea>
 <label for="sfile">รูปบริการ</label><div id="simg"></div>
 <input id="sfile" type="file" accept="image/*">
 <input id="spath" placeholder="หรือพิมพ์ที่อยู่รูป เช่น images/services/s01.jpg" value="${esc(img)}" style="margin-top:8px">
 <div class="err" id="serr" role="alert"></div>
 <div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="ssave">บันทึก</button></div></form>`;
 const draw=()=>{$('#simg').innerHTML=img?`<img class="imgprev" src="${esc(img)}" alt="">`:'<div class="mute" style="margin:4px 0 8px">ยังไม่มีรูป</div>'};
 draw();$('#x').onclick=()=>d.close();
 $('#spath').oninput=e=>{img=e.target.value.trim();draw()};
 $('#sfile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  $('#serr').textContent='กำลังอัปโหลดรูป...';$('#ssave').disabled=true;
  try{const b=await compress(f),path=uid()+Date.now().toString(36)+'.jpg';
   const{error}=await sb.storage.from('services').upload(path,b,{contentType:'image/jpeg'});if(error)throw error;
   img=sb.storage.from('services').getPublicUrl(path).data.publicUrl;$('#spath').value=img;$('#serr').textContent='';draw()}
  catch(er){$('#serr').textContent='อัปโหลดไม่สำเร็จ: '+er.message}
  $('#ssave').disabled=false;e.target.value='';
 };
 $('#sf').onsubmit=e=>{e.preventDefault();
  const o={name:$('#sn').value.trim(),price:+$('#sp').value,category:$('#sc').value,description:$('#sd').value.trim(),image:img||null};
  s?Object.assign(s,o):db.services.push({id:uid(),...o});
  save();d.close();render()};
 d.showModal();
}
// วาดการ์ดบริการ แยกตามหมวด (admin=true มีปุ่มแก้ไข/ลบ)
function svcCard(s,admin){
 return `<article class="scard"><a class="slink" href="service.html?id=${encodeURIComponent(s.id)}" title="ดูรายละเอียด ${esc(s.name)}"><div class="scimg">${s.image?`<img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy">`:'<div class="snoimg">🐾</div>'}<span class="tag">${CAT_ICON[catOf(s)]||'🐾'} ${esc(catOf(s))}</span></div><div class="scbody"><div class="scname">${esc(s.name)}</div>${s.description?`<div class="scdesc">${esc(s.description)}</div>`:''}<div class="scprice">${baht(s.price)}</div></div></a>${admin?`<div class="acts scadm"><button class="btn alt sm" data-act="svcEdit" data-id="${s.id}">แก้ไข</button><button class="btn bad sm" data-act="svcDel" data-id="${s.id}">ลบ</button></div>`:`<div class="scadm"><button class="btn sm block" data-book="${s.id}">📅 จองบริการนี้</button></div>`}</article>`;
}
// แถบ "เรียงโดย" แบบ Shopee + ช่องค้นหา
const SORTS=[['pop','ยอดนิยม'],['new','ล่าสุด']];
function sortBar(){
 const pr=ui.sort==='pa'||ui.sort==='pd';
 return `<div class="sortbar"><span class="mute">เรียงโดย</span>${SORTS.map(([v,t])=>`<button type="button" data-sort="${v}" aria-pressed="${ui.sort===v}">${t}</button>`).join('')}
 <select data-sortsel aria-label="เรียงตามราคา" class="${pr?'on':''}"><option value="" ${pr?'':'selected'} disabled hidden>ราคา</option><option value="pa"${ui.sort==='pa'?' selected':''}>ราคา: น้อยไปมาก</option><option value="pd"${ui.sort==='pd'?' selected':''}>ราคา: มากไปน้อย</option></select>
 <input type="search" data-q placeholder="🔍 ค้นหาบริการ" value="${esc(ui.q)}" aria-label="ค้นหาบริการ"></div>`;
}
function drawCatalog(list,box,bar,cur,key,admin){
 const all=[...list].sort((a,b)=>a.id.localeCompare(b.id));
 const cats=[...CATS,...new Set(all.map(catOf).filter(c=>!CATS.includes(c)))];
 const sb0=bar.previousElementSibling;   // แถบเรียงโดย (อยู่ก่อนแถบหมวด)
 if(sb0&&sb0.classList.contains('sorthost')&&!sb0.querySelector('.sortbar'))sb0.innerHTML=sortBar();
 bar.innerHTML=[['all','ทั้งหมด ('+all.length+')'],...cats.filter(c=>all.some(s=>catOf(s)===c)).map(c=>[c,(CAT_ICON[c]||'🐾')+' '+c])].map(([v,t])=>`<button type="button" data-${key}="${esc(v)}" aria-pressed="${v===cur}">${esc(t)}</button>`).join('');
 const q=ui.q.trim().toLowerCase();
 let it=all.filter(s=>(cur==='all'||catOf(s)===cur)&&(!q||(s.name+' '+(s.description||'')+' '+catOf(s)).toLowerCase().includes(q)));
 if(ui.sort==='pop'&&!q){   // ยอดนิยม = แยกตามหมวดเหมือนเดิม
  box.innerHTML=cats.filter(c=>cur==='all'||c===cur).map(c=>{const g=it.filter(s=>catOf(s)===c);return g.length?`<section class="catsec"><h2 class="cath">${CAT_ICON[c]||'🐾'} ${esc(c)} <span class="mute">${g.length} รายการ</span></h2><div class="sgrid">${g.map(s=>svcCard(s,admin)).join('')}</div></section>`:''}).join('');
  return;
 }
 if(ui.sort==='new')it.sort((a,b)=>String(b.created_at||b.id).localeCompare(String(a.created_at||a.id)));
 if(ui.sort==='pa')it.sort((a,b)=>a.price-b.price);
 if(ui.sort==='pd')it.sort((a,b)=>b.price-a.price);
 box.innerHTML=it.length?`<p class="mute" style="margin:0 0 12px">พบ ${it.length} รายการ${q?` สำหรับ “${esc(ui.q)}”`:''}</p><div class="sgrid">${it.map(s=>svcCard(s,admin)).join('')}</div>`:`<div class="empty">ไม่พบบริการ${q?` “${esc(ui.q)}”`:''}</div>`;
}
function delSvc(id){if(confirm('ลบบริการนี้? คิวเดิมยังเก็บชื่อและราคาไว้')){db.services=db.services.filter(s=>s.id!==id);save();render()}}

/* ===== วาดข้อมูลลงโครงหน้าใน index.html ===== */
function stats(a,b){
 const bs=db.bookings.filter(x=>x.date>=a&&x.date<=b),dn=bs.filter(x=>x.status==='done');
 const rev=dn.reduce((s,x)=>s+(paid(x)?+x.pay.amount:0),0);
 return{dn,rev,n:dn.length,avg:dn.length?rev/dn.length:0,pets:new Set(dn.map(x=>x.pid)).size,cancel:bs.filter(x=>x.status==='cancel').length,unpaid:dn.filter(x=>!paid(x)).length};
}
function rDash(){
 const len=DAYS[ui.range],a=addDays(1-len),b=addDays(0),c=stats(a,b),p=stats(addDays(1-2*len),addDays(-len));
 $$('[data-range]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.range===ui.range));
 const K=(k,v,sub,cur,prev,bad)=>{
  $('#k-'+k).textContent=v;$('#s-'+k).textContent=sub;
  const x=prev?Math.round((cur-prev)/prev*100):(cur?100:0),up=x>=0,el=$('#pc-'+k);
  el.className='pc '+((bad?!up||x===0:up)?'g':'r');el.textContent=(up?'↑ +':'↓ ')+x+'%'};
 K('rev',baht(c.rev),'ข้อมูลวันที่ '+dfmt(a)+' ถึง '+dfmt(b),c.rev,p.rev);
 K('n',c.n,'บริการที่เสร็จสิ้นในช่วงนี้',c.n,p.n);
 K('avg',baht(Math.round(c.avg)),'รายได้เฉลี่ยต่อการให้บริการ',c.avg,p.avg);
 K('pets',c.pets,'จำนวนสัตว์เลี้ยงไม่ซ้ำกัน',c.pets,p.pets);
 K('cancel',c.cancel,'การจองที่ถูกยกเลิก',c.cancel,p.cancel,1);
 K('unpaid',c.unpaid,'เสร็จสิ้นแล้วแต่ยังไม่ชำระ',c.unpaid,p.unpaid,1);
 const sum=f=>db.bookings.filter(f).reduce((s,x)=>s+(paid(x)?+x.pay.amount:0),0);
 let ser=[];
 if(ui.range==='year'){for(let i=11;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const k=d.getFullYear()+'-'+pad(d.getMonth()+1);ser.push({l:pad(d.getMonth()+1)+'/'+String(d.getFullYear()+543).slice(2),v:sum(x=>x.date.startsWith(k))})}}
 else{const n=ui.range==='month'?30:7;for(let i=n-1;i>=0;i--){const d=addDays(-i);ser.push({l:d.slice(8)+'/'+d.slice(5,7),v:sum(x=>x.date===d)})}}
 const mx=Math.max(1,...ser.map(x=>x.v)),few=ser.length<=12;
 $('#chartTitle').textContent=ui.range==='year'?'รายได้รายเดือน':'รายได้รายวัน';
 $('#chart').innerHTML=ser.map((x,i)=>`<div class="col">${few||x.v?`<span class="v">${baht(x.v)}</span>`:''}<div class="b" style="height:${Math.round(x.v/mx*180)}px"></div><span class="l">${few||i%5===0?x.l:''}</span></div>`).join('');
 const g={};c.dn.forEach(x=>{(g[x.sname]=g[x.sname]||{r:0,n:0});g[x.sname].r+=paid(x)?+x.pay.amount:0;g[x.sname].n++});
 const top=Object.entries(g).sort((x,y)=>y[1].r-x[1].r).slice(0,6),tr=top.reduce((s,x)=>s+x[1].r,0)||1;
 $('#topList').innerHTML=top.length?top.map(([n,s])=>`<div class="sv"><div class="r"><b>${esc(n)}</b><b style="color:var(--pri)">${Math.round(s.r/tr*100)}%</b></div><div class="prog"><i style="width:${Math.round(s.r/tr*100)}%"></i></div><div class="r mute"><span>${baht(s.r)}</span><span>${s.n} คิว</span></div></div>`).join(''):'<div class="empty">ยังไม่มีบริการที่เสร็จสิ้นในช่วงนี้</div>';
}
/* ===== ปุ่มเลื่อนขั้นตอน: ①จองแล้ว → ②รอคิว → ③กำลังให้บริการ → ④เสร็จสิ้น ===== */
const BTN=(act,id,t,cls='',st='')=>`<button class="btn ${cls} sm" data-act="${act}" data-id="${id}"${st?` data-st="${st}"`:''}>${t}</button>`;
const stepNo=b=>({booked:1,waiting:2,serving:3,done:4}[b.status]||0);
const miniSteps=b=>b.status==='cancel'?'':`<div class="ministep">${[1,2,3,4].map(i=>`<i class="${i<stepNo(b)?'past':i===stepNo(b)?'now':''}">${i}</i>`).join('<u></u>')}</div>`;
function stepActs(b){
 return({booked:BTN('st',b.id,'➡️ ไปขั้นที่ 2: รอคิว','','waiting')+BTN('st',b.id,'ยกเลิก','bad','cancel'),
  waiting:BTN('st',b.id,'➡️ ไปขั้นที่ 3: กำลังให้บริการ','','serving')+BTN('st',b.id,'ยกเลิก','bad','cancel'),
  serving:BTN('finish',b.id,'✅ ไปขั้นที่ 4: เสร็จสิ้น'),
  done:paid(b)?`<span class="mute">${PAY[b.pay.method]} ${baht(b.pay.amount)}</span>`+BTN('receipt',b.id,'ใบเสร็จ','alt'):BTN('pay',b.id,'รับชำระเงิน','alt'),cancel:''}[b.status]);
}
// แท็บ "จองคิว": คิวที่ยังไม่เสร็จทั้งหมด (ขั้นที่ 1-3) เสร็จแล้วจะย้ายไปอยู่ใน "ประวัติ"
function rBook(){
 const rows=db.bookings.filter(b=>['booked','waiting','serving'].includes(b.status)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 show($('#bookTable'),rows.length);show($('#bookEmpty'),!rows.length);
 $('#bookRows').innerHTML=rows.map(b=>`<tr><td>${dfmt(b.date)}${b.date<ds(new Date())?'<div class="mute" style="color:var(--warn)">เลยวันนัด</div>':''}</td><td>${b.time}</td><td>${esc(petLabel(pet(b.pid)))}${onl(b)}${b.note?`<div class="mute">📝 ${esc(b.note)}</div>`:''}</td><td>${esc(b.sname)}<div class="mute">${baht(b.price)}</div>${reqTag(b)}</td><td>${badge(b.status)}${miniSteps(b)}</td><td><div class="acts">${stepActs(b)}</div></td></tr>`).join('');
}
// แท็บ "คิววันนี้": ดูได้อย่างเดียว (เปลี่ยนสถานะที่แท็บ "จองคิว")
function rQueue(){
 $('#qdate').value=ui.qdate;
 const rows=db.bookings.filter(b=>b.date===ui.qdate).sort((a,b)=>a.time.localeCompare(b.time));
 const payInfo=b=>b.status==='cancel'?'<span class="mute">-</span>':paid(b)?`<span class="chip s-done">✅ ชำระแล้ว · ${PAY[paid(b).method]||''} ${baht(paid(b).amount)}</span>`:pend(b)?'<span class="chip s-waiting">📩 แจ้งโอน รอตรวจ</span>':b.pay_req?.rejected?'<span class="chip s-cancel">❌ ปฏิเสธการแจ้งชำระ</span>':'<span class="chip">💳 ยังไม่ชำระ</span>';
 show($('#queueTable'),rows.length);show($('#queueEmpty'),!rows.length);
 $('#queueSum').textContent=rows.length?`ทั้งหมด ${rows.length} คิว · เสร็จแล้ว ${rows.filter(b=>b.status==='done').length} · ยกเลิก ${rows.filter(b=>b.status==='cancel').length}`:'';
 $('#queueRows').innerHTML=rows.map(b=>`<tr><td>${b.time}</td><td>${esc(petLabel(pet(b.pid)))}${onl(b)}${b.note?`<div class="mute">📝 ${esc(b.note)}</div>`:''}</td><td>${esc(b.sname)}<div class="mute">${baht(b.price)}</div></td><td>${badge(b.status)}${miniSteps(b)}</td><td>${payInfo(b)}</td></tr>`).join('');
}
function rCust(){
 show($('#custEmpty'),!db.customers.length);
 $('#custGrid').innerHTML=db.customers.map(c=>`<div class="card"><h3>${esc(c.name)}${c.uid?' <span class="chip s-online">🌐 มีบัญชี</span>':''}</h3><div class="mute">${esc(c.phone)}</div><div class="pets">${db.pets.filter(p=>p.cid===c.id).map(p=>`<span class="chip" title="${esc(p.note)}">${esc(p.name)} · ${esc(p.type)}${p.breed?' '+esc(p.breed):''}</span>`).join('')||'<span class="mute">ยังไม่มีสัตว์เลี้ยง</span>'}</div><button class="btn alt sm" data-act="addPet" data-id="${c.id}">+ เพิ่มสัตว์เลี้ยง</button></div>`).join('');
}
function rSvc(){
 show($('#svcCats'),db.services.length);show($('#svcEmpty'),!db.services.length);
 $('#svcCount').textContent=db.services.length?'('+db.services.length+' รายการ)':'';
 drawCatalog(db.services,$('#svcRows'),$('#svcCats'),ui.cat,'cat',true);
}
/* ===== ประวัติการใช้บริการ: อ่านจากตารางถาวร service_history (ลบ/แก้ไม่ได้) ===== */
let HIST=null;
async function loadHist(){
 const{data,error}=await sb.from('service_history').select('*').order('date',{ascending:false}).order('time',{ascending:false});
 if(error){HIST=[];HIST.err='โหลดประวัติไม่สำเร็จ: '+error.message+' (รันไฟล์ update-all.sql ใน Supabase แล้วหรือยัง?)'}else HIST=data||[];
 if(ui.tab==='hist')rHist(true);
}
function rHist(fromLoad){
 if(!fromLoad)loadHist();   // เปิดแท็บ = ดึงข้อมูลล่าสุดทุกครั้ง
 if(!HIST){show($('#histTable'),false);show($('#histEmpty'),true);$('#histEmpty').textContent='กำลังโหลดประวัติ...';return}
 const key=h=>(h.pet_name||'-')+' ('+(h.customer_name||'-')+')';
 const keys=[...new Set(HIST.map(key))].sort();
 if(ui.hpet!=='all'&&!keys.includes(ui.hpet))ui.hpet='all';
 $('#histPet').innerHTML='<option value="all">สัตว์เลี้ยงทั้งหมด</option>'+keys.map(k=>`<option value="${esc(k)}"${ui.hpet===k?' selected':''}>${esc(k)}</option>`).join('');
 const rows=HIST.filter(h=>ui.hpet==='all'||key(h)===ui.hpet);
 show($('#histTable'),rows.length);show($('#histEmpty'),!rows.length);
 $('#histEmpty').textContent=HIST.err||'ยังไม่มีประวัติการใช้บริการ — คิวที่กด “เสร็จสิ้น” จะถูกบันทึกที่นี่อัตโนมัติ';
 $('#histRows').innerHTML=rows.map(h=>`<tr><td>${h.date?dfmt(h.date):'-'} ${esc(h.time||'')}${h.online?' <span class="chip s-online">🌐</span>':''}</td><td>${esc(h.pet_name||'-')}<div class="mute">${esc(h.customer_name||'-')}${h.customer_phone?' · '+esc(h.customer_phone):''}</div></td><td>${esc(h.service_name||'-')}<div class="mute">${baht(h.price)}</div></td><td>${esc(h.note)||'-'}</td><td>${h.paid?`<span class="chip s-done">✅ ${PAY[h.pay_method]||h.pay_method||''} ${baht(h.pay_amount)}</span>${h.receipt_no?`<div class="mute">ใบเสร็จ ${esc(h.receipt_no)}</div>`:''}`:'<span class="s-waiting">ยังไม่ชำระ</span>'}</td></tr>`).join('');
 const paidRows=rows.filter(h=>h.paid);
 $('#histSum').textContent='รวมที่ชำระแล้ว '+baht(paidRows.reduce((a,h)=>a+(+h.pay_amount||0),0))+' จาก '+rows.length+' รายการ (ชำระแล้ว '+paidRows.length+')';
}
let STAFF=false;const STAFF_TABS=['book','queue','pay','cust','hist'];   // แท็บที่พนักงานเปิดได้
const VIEWS={dash:rDash,book:rBook,queue:rQueue,pay:rPay,cust:rCust,svc:rSvc,hist:rHist};
function render(){
 show($('#appView'),!!user);
 if(!user)return;
 $('#userName').textContent=user;$('#ava').textContent=(user||'?').trim().charAt(0).toUpperCase();$('#title').textContent=TITLES[ui.tab];
 $$('[data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===ui.tab));
 Object.keys(VIEWS).forEach(k=>show($('#v-'+k),k===ui.tab));
 VIEWS[ui.tab]();
}

/* ===== ผูกเหตุการณ์ (คลิก/พิมพ์/เลือก) ===== */
$$('[data-tab]').forEach(b=>b.onclick=()=>{if(STAFF&&!STAFF_TABS.includes(b.dataset.tab))return;ui.tab=b.dataset.tab;keepUi();render()});
document.addEventListener('click',e=>{const g=e.target.closest('[data-tab-go]');if(g){ui.tab=g.dataset.tabGo;keepUi();render()}});
$$('[data-range]').forEach(b=>b.onclick=()=>{ui.range=b.dataset.range;render()});
$('#btnBook').onclick=bookForm;$('#btnCust').onclick=addCust;$('#btnSvc').onclick=()=>svcForm();
$$('[data-frange]').forEach(b=>b.onclick=()=>{ui.fr=b.dataset.frange;render()});
$('#qdate').onchange=e=>{ui.qdate=e.target.value;render()};
$('#histPet').onchange=e=>{ui.hpet=e.target.value;rHist(true)};
document.addEventListener('click',e=>{const c=e.target.closest('[data-cat]');if(c){ui.cat=c.dataset.cat;keepUi();render()}});
const redrawShop=()=>{keepUi();$$('.sortbar').forEach(x=>x.outerHTML=sortBar());if(!$('#custView').hidden)drawCust();else render();const i=$$('[data-q]').find(x=>x.offsetParent);if(i&&ui.q){i.focus();i.setSelectionRange(i.value.length,i.value.length)}};
document.addEventListener('click',e=>{const c=e.target.closest('[data-sort]');if(c){ui.sort=c.dataset.sort;redrawShop()}});
document.addEventListener('change',e=>{if(e.target.matches('[data-sortsel]')){ui.sort=e.target.value;redrawShop()}});
let qT;document.addEventListener('input',e=>{if(e.target.matches('[data-q]')){clearTimeout(qT);const v=e.target.value;qT=setTimeout(()=>{ui.q=v;redrawShop()},250)}});
document.addEventListener('click',e=>{const c=e.target.closest('[data-ccat]');if(c){ui.ccat=c.dataset.ccat;keepUi();drawCust()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||!b.dataset.act)return;
 const id=b.dataset.id,a=b.dataset.act;
 ({st:()=>setSt(id,b.dataset.st),finish:()=>finish(id),pay:()=>payNow(id),receipt:()=>showReceipt(id),voidPay:()=>voidPay(id),addPet:()=>addPet(id),svcEdit:()=>svcForm(id),svcDel:()=>delSvc(id),slip:()=>viewSlip(id),rejectPay:()=>rejectPay(id)})[a]();
});

/* ===== ตรวจการล็อกอิน / ออกจากระบบ ===== */
function back(why){sessionStorage.setItem('why',why+' @'+new Date().toLocaleTimeString());location.replace('login.html')}
$('#logoutBtn').onclick=async()=>{await sb.auth.signOut();location.replace('login.html')};
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')back('เหตุการณ์ SIGNED_OUT (session ถูกล้าง หรือรีเฟรช token ไม่ผ่าน)')});
/* ===== หน้าลูกค้า: ดูบริการได้อย่างเดียว ===== */
let custSvc=[];
function drawCust(){drawCatalog(custSvc,$('#custProd'),$('#custCats'),ui.ccat,'ccat',false);if(!custSvc.length)$('#custProd').innerHTML='<div class="empty">ยังไม่มีบริการ</div>'}
// custStart() และส่วนอื่นของหน้าลูกค้า อยู่ในไฟล์ customer.js

async function start(){
 if(!await validSession())return back('ตรวจ session ไม่ผ่านตอนเปิดหน้าหลัก: '+window.authWhy);
 const acc=await myAccount();
 if(!acc.isAdmin&&!acc.isStaff)return custStart(acc);   // ผู้ใช้ทั่วไป -> หน้าลูกค้า
 if(acc.isStaff){   // พนักงาน: ไม่มี ภาพรวมรายได้ / บริการและราคา / ผู้ใช้งานและรหัสผ่าน
  STAFF=true;$$('[data-admin-only]').forEach(x=>x.hidden=true);
  if(!STAFF_TABS.includes(ui.tab))ui.tab='book';
 }
 $('#userRole').textContent=acc.roleName;
 user=acc.profile?.name||acc.user.email;
 try{await loadAll()}catch(e){alert('โหลดข้อมูลไม่สำเร็จ: '+e.message)}
 render();
}
window.addEventListener('DOMContentLoaded',start);   // รอให้ทุกไฟล์ (รวม customer.js) โหลดครบก่อนเริ่ม