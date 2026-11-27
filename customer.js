/* ============================================================
   หน้าลูกค้า : บริการ · สัตว์เลี้ยงของฉัน · การจองของฉัน · ชำระเงิน
   (ใช้ตัวช่วยจาก app.js เช่น $, esc, baht, dfmt, ST, PAY, paid, uid, compress, qrSvg)
   ============================================================ */
const C={tab:'shop',cid:null,uid:null,pets:[],bookings:[],bf:'active'};
const PET_ICON={'สุนัข':'🐶','แมว':'🐱','กระต่าย':'🐰'};
const STEPS=['booked','waiting','serving','done'];
const todayTH=()=>{const d=new Date(Date.now()+7*3600e3);return d.toISOString().slice(0,10)};   // วันนี้ตามเวลาไทย
const svcById=id=>custSvc.find(s=>s.id===id);
const cPend=b=>!!(b.pay_req&&!b.pay_req.rejected);   // แจ้งโอนแล้ว รอร้านตรวจ
const cRej=b=>!paid(b)&&b.pay_req?.rejected;          // ร้านปฏิเสธการแจ้งชำระ
const petById=id=>C.pets.find(p=>p.id===id);

function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.classList.add('out'),2600);setTimeout(()=>e.remove(),3000)}

/* ---------- โหลดข้อมูลของฉัน (ฐานข้อมูลส่งมาเฉพาะของตัวเอง) ---------- */
async function custLoad(){
 const[p,b]=await Promise.all([sb.from('pets').select('*'),sb.from('bookings').select('*')]);
 if(p.error||b.error)toast('โหลดข้อมูลไม่สำเร็จ: '+(p.error||b.error).message);
 C.pets=(p.data||[]).sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||'')));
 C.bookings=b.data||[];
}

// ถ้ายังไม่มีรหัสลูกค้า ลองขอใหม่อีกครั้ง (เช่น เพิ่งรัน SQL หลังเปิดหน้าเว็บ)
async function needCid(){
 if(C.cid)return true;
 const{data,error}=await sb.rpc('ensure_my_customer');
 if(!error&&data){C.cid=data;return true}
 alert('ยังจองไม่ได้: '+(error?error.message:'ไม่ได้รับรหัสลูกค้า')+'\n\nลองกด Ctrl+F5 เพื่อรีเฟรช ถ้ายังไม่ได้ให้ส่งข้อความนี้ให้ผู้ดูแล');
 return false;
}

/* ---------- เริ่มหน้าลูกค้า (เรียกจาก app.js) ---------- */
async function custStart(acc){
 const name=acc.profile?.name||acc.user.email;C.uid=acc.user.id;
 $('#custName').textContent=name;$('#cAva').textContent=name.trim().charAt(0).toUpperCase();
 $('#hello').textContent='สวัสดี คุณ'+name+' 👋';
 const[sv,cu]=await Promise.all([sb.from('services').select('*'),sb.rpc('ensure_my_customer')]);
 if(sv.error)toast('โหลดรายการบริการไม่สำเร็จ: '+sv.error.message);
 if(cu.error)toast('สร้างข้อมูลลูกค้าไม่สำเร็จ: '+cu.error.message+' (รันไฟล์ update-customer.sql แล้วหรือยัง?)');
 custSvc=sv.data||[];C.cid=cu.data||null;
 await custLoad();
 try{C.tab=sessionStorage.getItem('custTab')||'shop'}catch(e){}
 const q=new URLSearchParams(location.search);
 if(q.get('tab'))C.tab=q.get('tab');
 $('#custView').hidden=false;drawCustAll();
 if(q.get('book')){history.replaceState(null,'',location.pathname);bookForm2(q.get('book'))}
}
$('#custOut').onclick=async()=>{await sb.auth.signOut();location.replace('login.html')};

function setTab(t){C.tab=t;try{sessionStorage.setItem('custTab',t)}catch(e){}drawCustAll();window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-ctab]').forEach(b=>b.onclick=()=>setTab(b.dataset.ctab));

function drawCustAll(){
 document.querySelectorAll('[data-ctab]').forEach(b=>b.setAttribute('aria-current',b.dataset.ctab===C.tab));
 ['shop','pets','bookings'].forEach(k=>$('#c-'+k).hidden=k!==C.tab);
 const t=todayTH(),up=C.bookings.filter(b=>['booked','waiting','serving'].includes(b.status)&&b.date>=t).length;
 const due=C.bookings.filter(b=>b.status!=='cancel'&&!paid(b)&&!cPend(b)).length;
 $('#stPets').textContent=C.pets.length;$('#stUp').textContent=up;$('#stDue').textContent=due;
 $('#cBadge').hidden=!up;$('#cBadge').textContent=up;
 $('#heroSub').textContent={shop:'เลือกบริการ แล้วกด “จองบริการนี้” ได้เลย',pets:'เพิ่มและแก้ไขข้อมูลสัตว์เลี้ยงของคุณ',bookings:'ติดตามสถานะการจองและชำระเงิน'}[C.tab];
 if(C.tab==='shop')drawCust();
 if(C.tab==='pets')drawPets();
 if(C.tab==='bookings')drawBookings();
}

/* ============================================================
   สัตว์เลี้ยงของฉัน
   ============================================================ */
function drawPets(){
 $('#petEmpty').hidden=C.pets.length>0;
 $('#petGrid').innerHTML=C.pets.map(p=>{
  const n=C.bookings.filter(b=>b.pid===p.id&&b.status!=='cancel').length;
  return `<div class="card petcard"><div class="petico">${PET_ICON[p.type]||'🐾'}</div>
  <h3>${esc(p.name)}</h3><div class="mute">${esc(p.type||'-')}${p.breed?' · '+esc(p.breed):''}</div>
  ${p.note?`<p class="petnote">📝 ${esc(p.note)}</p>`:''}
  <div class="mute" style="margin:8px 0 12px">จองไปแล้ว ${n} ครั้ง</div>
  <div class="acts"><button class="btn sm" data-cbook-pet="${p.id}">📅 จองคิว</button><button class="btn alt sm" data-pet-edit="${p.id}">แก้ไข</button><button class="btn bad sm" data-pet-del="${p.id}">ลบ</button></div></div>`}).join('');
}
function petForm(id,after){
 const p=id?petById(id):null,d=$('#dlg');
 const types=['สุนัข','แมว','กระต่าย','อื่นๆ'];
 d.innerHTML=`<form id="pf"><h3>${p?'แก้ไขสัตว์เลี้ยง':'เพิ่มสัตว์เลี้ยง'}</h3>
 <label for="pn">ชื่อสัตว์เลี้ยง</label><input id="pn" required maxlength="40" value="${esc(p?.name)}" placeholder="เช่น ข้าวปั้น">
 <label for="pt">ประเภท</label><select id="pt">${types.map(t=>`<option${(p?.type||'สุนัข')===t?' selected':''}>${t}</option>`).join('')}</select>
 <label for="pb">สายพันธุ์ (ไม่บังคับ)</label><input id="pb" maxlength="40" value="${esc(p?.breed)}" placeholder="เช่น ชิสุ, เปอร์เซีย">
 <label for="pno">หมายเหตุ (โรค/ภูมิแพ้/นิสัย)</label><textarea id="pno" rows="2" maxlength="200">${esc(p?.note)}</textarea>
 <div class="err" id="perr" role="alert"></div>
 <div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="psave">บันทึก</button></div></form>`;
 $('#x').onclick=()=>d.close();
 $('#pf').onsubmit=async e=>{
  e.preventDefault();
  if(!p&&!await needCid())return;
  $('#psave').disabled=true;
  const o={name:$('#pn').value.trim(),type:$('#pt').value,breed:$('#pb').value.trim(),note:$('#pno').value.trim()};
  const{error}=p?await sb.from('pets').update(o).eq('id',p.id):await sb.from('pets').insert({id:uid(),cid:C.cid,...o});
  $('#psave').disabled=false;
  if(error)return $('#perr').textContent='บันทึกไม่สำเร็จ: '+error.message;
  d.close();await custLoad();toast(p?'แก้ไขข้อมูลแล้ว':'เพิ่ม '+o.name+' แล้ว');
  if(after)after();else drawCustAll();
 };
 d.showModal();
}
async function petDel(id){
 const p=petById(id);if(!p)return;
 if(C.bookings.some(b=>b.pid===id))return alert('ลบ “'+p.name+'” ไม่ได้ เพราะมีประวัติการจองอยู่');
 if(!confirm('ลบ “'+p.name+'” ?'))return;
 const{error}=await sb.from('pets').delete().eq('id',id);
 if(error)return alert('ลบไม่สำเร็จ: '+error.message);
 await custLoad();drawCustAll();toast('ลบแล้ว');
}

/* ============================================================
   จองคิว
   ============================================================ */
function timeSlots(){const a=[];for(let h=9;h<=18;h++)for(const m of['00','30'])if(!(h===18&&m==='30'))a.push(String(h).padStart(2,'0')+':'+m);return a}
async function bookForm2(sid,pid){
 if(!await needCid())return;
 if(!C.pets.length){
  if(confirm('ยังไม่มีข้อมูลสัตว์เลี้ยง เพิ่มสัตว์เลี้ยงก่อนจองไหม?'))petForm(null,()=>bookForm2(sid));
  return;
 }
 const d=$('#dlg'),cats=[...new Set(custSvc.map(catOf))];
 const t=todayTH();
 d.innerHTML=`<form id="bf"><h3>📅 จองคิวบริการ</h3>
 <label for="bp">สัตว์เลี้ยง</label><select id="bp">${C.pets.map(p=>`<option value="${p.id}"${p.id===pid?' selected':''}>${PET_ICON[p.type]||'🐾'} ${esc(p.name)} (${esc(p.type||'-')})</option>`).join('')}</select>
 <label for="bs">บริการ</label><select id="bs">${cats.map(c=>`<optgroup label="${esc(c)}">${custSvc.filter(s=>catOf(s)===c).sort((a,b)=>a.id.localeCompare(b.id)).map(s=>`<option value="${s.id}"${s.id===sid?' selected':''}>${esc(s.name)} – ${baht(s.price)}</option>`).join('')}</optgroup>`).join('')}</select>
 <div id="bprev" class="bprev"></div>
 <div class="two2"><div><label for="bd">วันที่</label><input id="bd" type="date" min="${t}" value="${t}" required></div>
 <div><label for="bt">เวลา</label><select id="bt">${timeSlots().map(x=>`<option${x==='10:00'?' selected':''}>${x}</option>`).join('')}</select></div></div>
 <label for="bn">ข้อความถึงร้าน (ไม่บังคับ)</label><textarea id="bn" rows="2" maxlength="300" placeholder="เช่น น้องกลัวไดร์เป่าผม"></textarea>
 <div class="err" id="berr" role="alert"></div>
 <div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="bok">ยืนยันการจอง</button></div></form>`;
 const prev=()=>{const s=svcById($('#bs').value);$('#bprev').innerHTML=s?`${s.image?`<img src="${esc(s.image)}" alt="">`:''}<div><b>${esc(s.name)}</b><div class="mute">${esc(catOf(s))}</div><div class="scprice" style="font-size:18px">${baht(s.price)}</div></div>`:''};
 $('#bs').onchange=prev;prev();
 $('#x').onclick=()=>d.close();
 $('#bf').onsubmit=async e=>{
  e.preventDefault();
  if($('#bd').value<t)return $('#berr').textContent='เลือกวันที่ย้อนหลังไม่ได้';
  $('#bok').disabled=true;$('#berr').textContent='';
  const{error}=await sb.rpc('book_service',{p_pid:$('#bp').value,p_sid:$('#bs').value,p_date:$('#bd').value,p_time:$('#bt').value,p_note:$('#bn').value.trim()});
  $('#bok').disabled=false;
  if(error)return $('#berr').textContent='จองไม่สำเร็จ: '+error.message;
  d.close();await custLoad();C.bf='active';setTab('bookings');toast('✅ จองคิวเรียบร้อย รอร้านยืนยันเมื่อถึงวันนัด');
 };
 d.showModal();
}

/* ============================================================
   การจองของฉัน + สถานะ
   ============================================================ */
const BF=[['active','กำลังดำเนินการ'],['done','เสร็จสิ้น'],['cancel','ยกเลิก'],['all','ทั้งหมด']];
function drawBookings(){
 const cnt=k=>C.bookings.filter(b=>k==='all'||(k==='active'?['booked','waiting','serving'].includes(b.status):b.status===k)).length;
 $('#bkFilter').innerHTML=BF.map(([k,t])=>`<button type="button" data-bf="${k}" aria-pressed="${C.bf===k}">${t} (${cnt(k)})</button>`).join('');
 const rows=C.bookings.filter(b=>C.bf==='all'||(C.bf==='active'?['booked','waiting','serving'].includes(b.status):b.status===C.bf))
  .sort((a,b)=>C.bf==='active'?(a.date+a.time).localeCompare(b.date+b.time):(b.date+b.time).localeCompare(a.date+a.time));
 if(!rows.length){$('#bkList').innerHTML=`<div class="panel empty">${C.bookings.length?'ไม่มีรายการในหมวดนี้':'ยังไม่มีการจอง กด “จองคิวใหม่” หรือเลือกบริการที่ชอบแล้วกดจองได้เลย'}</div>`;return}
 $('#bkList').innerHTML=rows.map(bookCard).join('');
}
function stepper(st){
 if(st==='cancel')return '<div class="steps"><span class="chip s-cancel">❌ ยกเลิกแล้ว</span></div>';
 const i=STEPS.indexOf(st);
 return `<ol class="steps">${STEPS.map((k,j)=>`<li class="${j<i?'past':j===i?'now':''}"><i>${j<i?'✓':j+1}</i><span>${ST[k]}</span></li>`).join('')}</ol>`;
}
function payState(b){
 const p=paid(b);
 if(p)return `<span class="chip s-done">✅ ชำระแล้ว · ${PAY[p.method]||''} ${baht(p.amount)}</span>`;
 if(b.status==='cancel')return '';
 if(cPend(b))return `<span class="chip s-waiting">⏳ แจ้งโอนแล้ว รอร้านตรวจสอบ</span>`;
 if(cRej(b))return `<span class="chip s-cancel">❌ ร้านปฏิเสธการแจ้งชำระ</span>`;
 return `<span class="chip">💳 ยังไม่ชำระ</span>`;
}
function bookCard(b){
 const s=svcById(b.sid),p=petById(b.pid),canCancel=b.status==='booked'&&!paid(b),canPay=b.status!=='cancel'&&!paid(b)&&!cPend(b),rj=b.status!=='cancel'&&cRej(b);
 return `<article class="bkcard">
  <div class="bkimg">${s?.image?`<img src="${esc(s.image)}" alt="">`:'<div class="snoimg">🐾</div>'}</div>
  <div class="bkbody">
   <div class="bkhead"><div><h3>${esc(b.sname)}</h3><div class="mute">${PET_ICON[p?.type]||'🐾'} ${esc(p?.name||'-')} · 📅 ${dfmt(b.date)} ⏰ ${esc(b.time)} น. · รหัส ${esc(b.id)}</div></div><b class="scprice">${baht(paid(b)?paid(b).amount:b.price)}</b></div>
   ${stepper(b.status)}
   ${b.note?`<div class="mute">📝 ${esc(b.note)}</div>`:''}
   ${rj?`<div class="rejbox"><b>❌ ร้านปฏิเสธการแจ้งชำระ</b><div>สาเหตุ: ${esc(rj.reason)}</div>${rj.note?`<div>ข้อความจากร้าน: ${esc(rj.note)}</div>`:''}<div class="mute">กรุณากด “แจ้งชำระใหม่” แล้วแนบสลิปที่ถูกต้อง</div></div>`:''}
   <div class="bkfoot">${payState(b)}<div class="acts">
    ${canPay?`<button class="btn sm" data-cpay="${b.id}">${rj?'🔁 แจ้งชำระใหม่':'💳 ชำระเงิน'}</button>`:''}
    ${paid(b)?`<button class="btn alt sm" data-crcpt="${b.id}">🧾 ใบเสร็จ</button>`:''}
    ${canCancel?`<button class="btn bad sm" data-ccancel="${b.id}">ยกเลิกการจอง</button>`:''}
   </div></div>
  </div></article>`;
}
async function cancelBk(id){
 const b=C.bookings.find(x=>x.id===id);if(!b||!confirm('ยกเลิกการจอง “'+b.sname+'” วันที่ '+dfmt(b.date)+' ?'))return;
 const{error}=await sb.rpc('cancel_my_booking',{p_id:id});
 if(error)return alert('ยกเลิกไม่สำเร็จ: '+error.message);
 await custLoad();drawCustAll();toast('ยกเลิกการจองแล้ว');
}

/* ============================================================
   ชำระเงิน (ลูกค้า): ชำระที่ร้าน หรือ โอน/พร้อมเพย์ + แนบสลิป
   ============================================================ */
// คัดลอกข้อความ (เลขบัญชี / ยอดเงิน)
function copyText(t){
 const ok=()=>toast('📋 คัดลอกแล้ว: '+t);
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,()=>fb());else fb();
 function fb(){const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();try{document.execCommand('copy');ok()}catch(e){prompt('คัดลอกข้อความนี้',t)}x.remove()}
}
let payTimer=null;
function payQR(b,amt,pp){
 if(pp&&amt)return{svg:qrSvg(ppPayload(pp,amt)),demo:false};
 if(typeof DEMO_QR!=='undefined'&&DEMO_QR)return{svg:qrSvg('HUG-H0P DEMO QR | NOT PAYABLE | BOOKING '+b.id+' | '+amt+' THB'),demo:true};
 return null;
}
function payForm(id){
 const b=C.bookings.find(x=>x.id===id);if(!b)return;
 const d=$('#dlg'),amt=+b.price||0,pp=ppId();let slip=null;
 const acct=typeof BANK_ACCOUNT!=='undefined'?BANK_ACCOUNT:'',bank=typeof BANK_NAME!=='undefined'?BANK_NAME:'ธนาคาร',
  aname=typeof BANK_ACCOUNT_NAME!=='undefined'?BANK_ACCOUNT_NAME:shopName(),bshort=typeof BANK_SHORT!=='undefined'?BANK_SHORT:'฿',
  bcolor=typeof BANK_COLOR!=='undefined'?BANK_COLOR:'var(--pri)',mins=typeof PAY_MINUTES!=='undefined'?PAY_MINUTES:15;
 d.classList.add('wide');
 d.innerHTML=`<form id="cpf"><h3>💳 ชำระเงิน</h3>
 <div class="mute">${esc(b.sname)} · ${dfmt(b.date)} ${esc(b.time)} น.</div>
 <div class="rng pm" role="group" aria-label="วิธีชำระเงิน"><button type="button" data-pm="shop" aria-pressed="false">🏪 ชำระที่ร้าน</button><button type="button" data-pm="transfer" aria-pressed="true">📱 โอน / พร้อมเพย์</button></div>

 <div id="pmShop" hidden><div class="info" style="margin-top:12px">ชำระด้วย <b>เงินสด</b> หรือ <b>บัตร</b> ที่หน้าร้านในวันที่มารับบริการ ยอด <b>${baht(amt)}</b> ร้านจะออกใบเสร็จให้ทันที ไม่ต้องกดอะไรเพิ่ม</div>
  <div class="acts" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn" id="x2">เข้าใจแล้ว</button></div></div>

 <div id="pmTr">
  <div class="tcard">
   <div class="tsec"><div class="tlab">โอนเข้าบัญชี</div>
    <div class="tbank"><span class="bico" style="background:${esc(bcolor)}">${esc(bshort)}</span><div><b>${esc(bank)}</b><div class="mute">${esc(aname)}</div></div></div></div>
   ${acct?`<div class="tsec"><div class="tlab">เลขบัญชี</div><div class="trow"><b class="tnum">${esc(acct)}</b><button type="button" class="btn alt sm" data-copy="${esc(acct.replace(/\D/g,''))}">คัดลอก</button></div></div>
   <div class="tsec"><div class="tlab">ชื่อบัญชี</div><div><b>${esc(aname)}</b></div></div>`:''}
   <div class="tsec tamt"><div class="tlab">ยอดที่ต้องโอน</div><div class="trow" style="justify-content:center"><b class="tbig">${amt.toLocaleString('th-TH')}</b><span class="mute" style="font-size:15px">บาท</span><button type="button" class="btn alt sm" data-copy="${amt}">คัดลอก</button></div></div>
   ${(()=>{const q=payQR(b,amt,pp);return q&&q.svg?`<div class="tsec tqrbox"><div class="tlab">สแกนเพื่อชำระเงิน</div>${q.demo?'<span class="chip s-waiting">🧪 QR ตัวอย่างสำหรับสาธิต · สแกนจ่ายไม่ได้</span>':'<span class="chip s-done">พร้อมเพย์ '+esc(pp)+'</span>'}<div class="qr">${q.svg}</div><div class="mute">${q.demo?'ระบบจริงจะแสดง QR พร้อมเพย์ของร้านพร้อมยอด '+baht(amt):'สแกนด้วยแอปธนาคาร ยอด '+baht(amt)+' จะขึ้นให้อัตโนมัติ'}</div></div>`:''})()}
   <div class="ttime"><div><div class="tlab">โอนภายใน</div><b id="tLeft">${String(mins).padStart(2,'0')}:00</b></div><div style="text-align:right"><div class="tlab">ชำระสำหรับ</div><b style="color:var(--ink)">${esc(b.sname)}</b></div></div>
  </div>


  <div class="tsteps"><div class="tlab">วิธีชำระเงิน</div>
   <ol><li><span>1</span><div>สแกน QR หรือโอนเงิน <b>${baht(amt)}</b> เข้าบัญชีด้านบน (กดคัดลอกเลขบัญชีและยอดได้)</div></li>
   <li><span>2</span><div>บันทึกรูปสลิปจากแอปธนาคาร แล้วกด <b>“อัปโหลดสลิป”</b></div></li>
   <li><span>3</span><div>ร้านจะตรวจสอบและยืนยัน สถานะจะเปลี่ยนเป็น <b>“ชำระแล้ว”</b></div></li></ol></div>

  <input id="cslip" type="file" accept="image/*" hidden>
  <label for="cslip" class="upbtn" id="upLbl">📤 อัปโหลดสลิป</label>
  <div id="cprev"></div>
  <label for="cref">เลขอ้างอิง / ชื่อผู้โอน (ถ้ามี)</label><input id="cref" maxlength="60" placeholder="เช่น ชื่อบัญชีที่โอน">
  <div class="err" id="cerr" role="alert"></div>
  <div class="acts" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="csend">ส่งแจ้งชำระเงิน</button></div>
 </div></form>`;
 const pick=m=>{d.querySelectorAll('[data-pm]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.pm===m));$('#pmShop').hidden=m!=='shop';$('#pmTr').hidden=m==='shop'};
 d.querySelectorAll('[data-pm]').forEach(x=>x.onclick=()=>pick(x.dataset.pm));
 d.querySelectorAll('[data-copy]').forEach(x=>x.onclick=()=>copyText(x.dataset.copy));
 const close=()=>{clearInterval(payTimer);d.classList.remove('wide');d.close()};
 $('#x').onclick=close;$('#x2').onclick=close;d.onclose=()=>{clearInterval(payTimer);d.classList.remove('wide')};
 // นับถอยหลัง
 const end=Date.now()+mins*60e3;clearInterval(payTimer);
 payTimer=setInterval(()=>{const left=Math.max(0,end-Date.now()),m=Math.floor(left/60e3),sec=Math.floor(left%60e3/1e3);
  const el=$('#tLeft');if(!el)return clearInterval(payTimer);
  el.textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');
  if(!left){clearInterval(payTimer);el.textContent='หมดเวลา';$('#csend').disabled=true;$('#cerr').textContent='หมดเวลาชำระ กรุณาปิดแล้วกด “ชำระเงิน” ใหม่อีกครั้ง'}},1000);
 $('#cslip').onchange=e=>{slip=e.target.files[0]||null;
  $('#cprev').innerHTML=slip?`<div class="slipprev"><img src="${URL.createObjectURL(slip)}" alt="สลิป"><div><b>✅ แนบสลิปแล้ว</b><div class="mute">${esc(slip.name)}</div></div></div>`:'';
  $('#upLbl').textContent=slip?'🔁 เปลี่ยนรูปสลิป':'📤 อัปโหลดสลิป'};
 $('#cpf').onsubmit=async e=>{
  e.preventDefault();const ref=$('#cref').value.trim();
  if(!slip&&!ref)return $('#cerr').textContent='กรุณาอัปโหลดสลิป หรือกรอกเลขอ้างอิง';
  $('#csend').disabled=true;$('#cerr').textContent=slip?'กำลังอัปโหลดสลิป...':'';
  let path='';
  try{
   if(slip){const blob=await compress(slip,1400);path=C.uid+'/'+b.id+'-'+Date.now().toString(36)+'.jpg';
    const{error}=await sb.storage.from('slips').upload(path,blob,{contentType:'image/jpeg'});if(error)throw error}
   const{error}=await sb.rpc('notify_payment',{p_id:b.id,p_ref:ref,p_slip:path});if(error)throw error;
  }catch(er){$('#csend').disabled=false;return $('#cerr').textContent='ส่งไม่สำเร็จ: '+er.message}
  close();await custLoad();drawCustAll();toast('✅ แจ้งชำระเงินแล้ว รอร้านตรวจสอบ');
 };
 d.showModal();
}
function custReceipt(id){
 const b=C.bookings.find(x=>x.id===id),p=b&&paid(b);if(!p)return;
 const pt=petById(b.pid),d=$('#dlg'),row=(k,v,c='')=>`<div class="payrow ${c}"><span>${k}</span><span>${v}</span></div>`;
 d.innerHTML=`<div class="rcpt"><h3 style="text-align:center">🐶 ${esc(shopName())}</h3><div class="mute" style="text-align:center">ใบเสร็จรับเงิน</div><hr>
 ${row('เลขที่',esc(p.no||'-'))}${row('วันที่',ptime(b))}${row('สัตว์เลี้ยง',esc(pt?.name||'-'))}<hr>
 ${row(esc(b.sname),baht(+p.amount+(+p.discount||0)))}${p.discount?row('ส่วนลด','-'+baht(p.discount)):''}${row('ยอดสุทธิ',baht(p.amount),'tot')}<hr>
 ${row('ชำระโดย',PAY[p.method]||'-')}<p class="mute" style="text-align:center;margin:12px 0 0">ขอบคุณที่ใช้บริการ</p>
 <div class="acts noprint" style="margin-top:16px;justify-content:flex-end"><button type="button" class="btn alt" id="rx">ปิด</button><button type="button" class="btn" id="rp">พิมพ์ใบเสร็จ</button></div></div>`;
 $('#rx').onclick=()=>d.close();$('#rp').onclick=()=>window.print();d.showModal();
}

/* ---------- ปุ่มต่างๆ ในหน้าลูกค้า ---------- */
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-book],[data-cbook-pet],[data-pet-edit],[data-pet-del],[data-bf],[data-cpay],[data-crcpt],[data-ccancel]');if(!t)return;
 const ds=t.dataset;
 if(ds.book)bookForm2(ds.book);
 else if(ds.cbookPet)bookForm2(null,ds.cbookPet);
 else if(ds.petEdit)petForm(ds.petEdit);
 else if(ds.petDel)petDel(ds.petDel);
 else if(ds.bf){C.bf=ds.bf;drawBookings()}
 else if(ds.cpay)payForm(ds.cpay);
 else if(ds.crcpt)custReceipt(ds.crcpt);
 else if(ds.ccancel)cancelBk(ds.ccancel);
});
$('#btnAddPet').onclick=()=>petForm();
$('#btnNewBook').onclick=()=>bookForm2();