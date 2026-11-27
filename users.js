/* ===== หน้า ผู้ใช้งานและรหัสผ่าน (เฉพาะแอดมิน) ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dt=s=>{if(!s)return '-';const d=new Date(s);return d.toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit'})+' '+d.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})};
const ROLE={admin:'แอดมิน',staff:'พนักงาน',customer:'ผู้ใช้ทั่วไป'};
let me=null,users=[],shown={};

async function load(){
 const{data,error}=await sb.rpc('admin_list_users');
 if(error){$('#rows').innerHTML='';$('#empty').hidden=false;$('#empty').textContent='โหลดรายชื่อไม่สำเร็จ: '+error.message+' (รันไฟล์ schema.sql ใน Supabase แล้วหรือยัง?)';return}
 users=data||[];draw();
}
function drawStaff(){
 $('#custEmails').innerHTML=users.filter(u=>u.role!=='admin'&&u.role!=='staff').map(u=>`<option value="${esc(u.email)}">${esc(u.name)}</option>`).join('');
 const st=users.filter(u=>u.role==='staff');
 $('#staffList').innerHTML=st.length?`<div class="mute" style="margin:6px 0">พนักงานตอนนี้ (${st.length} คน)</div><div class="acts">${st.map(u=>`<span class="chip s-online staffchip">👔 ${esc(u.name)} · ${esc(u.email)} <button type="button" class="x" data-role="customer" data-uid="${u.id}" title="เลิกเป็นพนักงาน" aria-label="เลิกเป็นพนักงาน">✕</button></span>`).join('')}</div>`:'<div class="mute" style="margin-top:6px">ยังไม่มีพนักงาน</div>';
}
// เปลี่ยนสิทธิ์ (ใช้ชื่อเดิม)
async function setRole(u,role,msgEl){
 const{error}=await sb.rpc('admin_update_user',{uid:u.id,new_name:u.name||u.email.split('@')[0],new_role:role});
 if(error){
  const m=/check constraint|profiles_role_check|สิทธิ์ไม่ถูกต้อง/i.test(error.message)?'ฐานข้อมูลยังไม่รู้จักสิทธิ์ “พนักงาน” — ให้รันไฟล์ update-staff.sql ใน Supabase ก่อน (ครั้งเดียว)':'ไม่สำเร็จ: '+error.message;
  if(msgEl){msgEl.className='err';msgEl.textContent=m}else alert(m);return false;
 }
 await load();
 if(msgEl){msgEl.className='okmsg';msgEl.textContent=role==='staff'?'✅ ตั้ง '+u.email+' เป็นพนักงานแล้ว — ให้เขาออกจากระบบแล้วล็อกอินใหม่':'↩️ '+u.email+' กลับเป็นผู้ใช้ทั่วไปแล้ว'}
 return true;
}
$('#staffForm').onsubmit=async e=>{
 e.preventDefault();const em=$('#staffEmail').value.trim().toLowerCase(),msg=$('#staffMsg');
 const u=users.find(x=>(x.email||'').toLowerCase()===em);
 if(!u){msg.className='err';msg.textContent='ไม่พบผู้ใช้อีเมลนี้ — ให้เขาสมัครสมาชิกก่อน แล้วลองใหม่';return}
 if(u.role==='admin'){msg.className='err';msg.textContent='บัญชีนี้เป็นแอดมินอยู่แล้ว';return}
 if(u.role==='staff'){msg.className='okmsg';msg.textContent='บัญชีนี้เป็นพนักงานอยู่แล้ว';return}
 $('#staffBtn').disabled=true;if(await setRole(u,'staff',msg))$('#staffEmail').value='';$('#staffBtn').disabled=false;
};
function draw(){
 drawStaff();
 const k=$('#search').value.trim().toLowerCase();
 const rows=users.filter(u=>!k||(u.name||'').toLowerCase().includes(k)||(u.email||'').toLowerCase().includes(k));
 $('#nAll').textContent=users.length;$('#nAdmin').textContent=users.filter(u=>u.role==='admin').length;$('#nStaff').textContent=users.filter(u=>u.role==='staff').length;$('#nCust').textContent=users.filter(u=>u.role!=='admin'&&u.role!=='staff').length;
 $('#empty').hidden=rows.length>0;if(!rows.length)$('#empty').textContent='ไม่พบผู้ใช้';
 $('#rows').innerHTML=rows.map(u=>`<tr>
  <td><b style="font-weight:500">${esc(u.name)}</b>${u.id===me.id?' <span class="chip">ฉัน</span>':''}${u.phone?`<div class="mute">${esc(u.phone)}</div>`:''}</td>
  <td>${esc(u.email)}${u.email_confirmed_at?'':'<div class="mute" style="color:var(--warn)">ยังไม่ยืนยันอีเมล</div>'}</td>
  <td>${u.password?`<span class="pwcell"><span>${shown[u.id]?esc(u.password):'••••••'}</span><button type="button" class="eye" data-show="${u.id}" title="${shown[u.id]?'ซ่อน':'แสดง'}รหัสผ่าน" aria-label="${shown[u.id]?'ซ่อน':'แสดง'}รหัสผ่าน">${shown[u.id]?'🙈':'👁'}</button></span>`:u.id===me.id?'<button class="btn alt sm" data-mine>🔑 ใส่รหัสของฉัน</button>':'<span class="pwcell none">ยังไม่มีข้อมูล</span>'}</td>
  <td><span class="chip ${u.role==='admin'?'s-serving':u.role==='staff'?'s-online':''}">${ROLE[u.role]||u.role}</span></td>
  <td class="mute">${dt(u.created_at)}</td><td class="mute">${dt(u.last_sign_in_at)}</td>
  <td><div class="acts"><button class="btn sm" data-pw="${u.id}">ตั้งรหัสใหม่</button>${u.id===me.id||u.role==='admin'?'':u.role==='staff'?`<button class="btn bad sm" data-role="customer" data-uid="${u.id}">↩️ เลิกเป็นพนักงาน</button>`:`<button class="btn alt sm" data-role="staff" data-uid="${u.id}">👔 ตั้งเป็นพนักงาน</button>`}<button class="btn alt sm" data-ed="${u.id}">แก้ชื่อ/สิทธิ์</button></div></td></tr>`).join('');
}
$('#search').oninput=draw;
document.addEventListener('click',e=>{
 const r=e.target.closest('[data-role]');
 if(r){const u=users.find(x=>x.id===r.dataset.uid);if(u&&(r.dataset.role==='staff'||confirm('ให้ '+u.email+' เลิกเป็นพนักงาน?')))setRole(u,r.dataset.role,$('#staffMsg'));return}
 const s=e.target.closest('[data-show]'),p=e.target.closest('[data-pw]'),d=e.target.closest('[data-ed]'),m=e.target.closest('[data-mine]');
 if(m)mineForm();
 if(s){shown[s.dataset.show]=!shown[s.dataset.show];draw()}
 if(p)pwForm(users.find(u=>u.id===p.dataset.pw));
 if(d)editForm(users.find(u=>u.id===d.dataset.ed));
});

function dialog(html,onSubmit){
 const g=$('#dlg');g.innerHTML=html;g.showModal();bindEyes(g);
 g.querySelector('#x').onclick=()=>g.close();
 g.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const b=g.querySelector('#ok'),er=g.querySelector('.err');
  b.disabled=true;er.textContent='';
  const msg=await onSubmit(g);b.disabled=false;
  if(msg)er.textContent=msg;else{g.close();load()}
 };
}
function pwForm(u){
 dialog(`<form autocomplete="off"><h3>ตั้งรหัสผ่านใหม่</h3>
  <div class="mute">${esc(u.name)} · ${esc(u.email)}</div>
  <label for="ap">รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)</label>
  <div class="pw"><input id="ap" type="text" minlength="6" required autocomplete="new-password"><button type="button" class="eye" data-eye="ap" title="ซ่อนรหัสผ่าน" aria-label="ซ่อนรหัสผ่าน">🙈</button></div>
  <div class="acts" style="margin-top:8px"><button type="button" class="btn alt sm" id="gen">🎲 สุ่มรหัสให้</button></div>
  <p class="mute">เปลี่ยนรหัสทันที อย่าลืมแจ้งรหัสใหม่ให้เจ้าของบัญชี</p>
  <div class="err" role="alert"></div>
  <div class="acts" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="ok">บันทึกรหัสใหม่</button></div></form>`,
 async g=>{const{error}=await sb.rpc('admin_set_password',{uid:u.id,new_password:g.querySelector('#ap').value});
  if(error)return 'เปลี่ยนไม่สำเร็จ: '+error.message;shown[u.id]=true});
 $('#gen').onclick=()=>{const c='abcdefghjkmnpqrstuvwxyz23456789';$('#ap').value=Array.from(crypto.getRandomValues(new Uint32Array(8)),n=>c[n%c.length]).join('')};
}
function mineForm(){
 dialog(`<form autocomplete="off"><h3>🔑 ใส่รหัสผ่านของฉัน</h3>
  <div class="mute">${esc(me.email)}</div>
  <label for="mp">รหัสผ่านปัจจุบันที่ใช้ล็อกอิน</label>
  <div class="pw"><input id="mp" type="password" required autocomplete="current-password"><button type="button" class="eye" data-eye="mp" title="แสดงรหัสผ่าน" aria-label="แสดงรหัสผ่าน">👁</button></div>
  <p class="mute">ระบบจะเช็กว่าตรงกับรหัสจริงก่อน ถ้าถูกจะแสดงในตารางทันที</p>
  <div class="err" role="alert"></div>
  <div class="acts" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="ok">บันทึก</button></div></form>`,
 async g=>{const{data,error}=await sb.rpc('save_my_password',{p:g.querySelector('#mp').value});
  if(error)return 'บันทึกไม่สำเร็จ: '+error.message;
  if(data===false)return 'รหัสผ่านไม่ถูกต้อง';
  shown[me.id]=true});
}
function editForm(u){
 const self=u.id===me.id;
 dialog(`<form><h3>แก้ชื่อ / สิทธิ์</h3>
  <div class="mute">${esc(u.email)}</div>
  <label for="an">ชื่อผู้ใช้</label><input id="an" required value="${esc(u.name)}">
  <label for="ar">สิทธิ์</label><select id="ar"${self?' disabled':''}><option value="customer"${u.role==='customer'||!u.role?' selected':''}>ผู้ใช้ทั่วไป (ดูบริการ + แก้ข้อมูลตัวเอง)</option><option value="staff"${u.role==='staff'?' selected':''}>พนักงาน (จองคิว · ลูกค้า · รับชำระเงิน)</option><option value="admin"${u.role==='admin'?' selected':''}>แอดมิน (จัดการร้านได้ทั้งหมด)</option></select>
  ${self?'<p class="mute">เปลี่ยนสิทธิ์ของตัวเองไม่ได้ กันแอดมินหลุดสิทธิ์</p>':''}
  <div class="err" role="alert"></div>
  <div class="acts" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn alt" id="x">ยกเลิก</button><button class="btn" id="ok">บันทึก</button></div></form>`,
 async g=>{const{error}=await sb.rpc('admin_update_user',{uid:u.id,new_name:g.querySelector('#an').value,new_role:self?'admin':g.querySelector('#ar').value});
  return error?'บันทึกไม่สำเร็จ: '+error.message:null});
}

$('#outBtn').onclick=async()=>{await sb.auth.signOut();location.replace('login.html')};
(async()=>{
 if(!await validSession())return location.replace('login.html');
 const acc=await myAccount();
 if(!acc.isAdmin)return location.replace('index.html');   // ไม่ใช่แอดมิน = ห้ามเข้า
 me=acc.user;const name=acc.profile?.name||me.email;
 $('#me').textContent=name;$('#ava').textContent=name.trim().charAt(0).toUpperCase();
 $('#page').hidden=false;load();
})();