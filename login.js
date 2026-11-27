/* ===== หน้าเข้าสู่ระบบ ===== */
const $=s=>document.querySelector(s);
bindEyes();

// ถ้าเพิ่งตั้งรหัสใหม่ หรือเพิ่งสมัคร ให้แจ้ง
const note=sessionStorage.getItem('loginNote');
if(note){sessionStorage.removeItem('loginNote');$('#err').className='okmsg';$('#err').textContent=note}

// ถ้าล็อกอินค้างอยู่แล้ว ให้เข้าระบบเลย
validSession().then(ok=>{
 if(!ok)return;
 // กันวนลูป: ถ้าถูกเด้งกลับมาหลายรอบในเวลาสั้นๆ ให้หยุดและบอกสาเหตุ
 const n=JSON.parse(sessionStorage.getItem('bn')||'[]').filter(t=>Date.now()-t<15000);n.push(Date.now());
 sessionStorage.setItem('bn',JSON.stringify(n));
 if(n.length>3){$('#err').className='err';$('#err').textContent='หน้าเว็บวนกลับไปมา สาเหตุล่าสุด: '+(sessionStorage.getItem('why')||'ไม่ทราบ')+' — ลองเปิดผ่าน http://localhost แทน file://';return}
 location.replace('index.html');
});

$('#loginForm').onsubmit=async e=>{
 e.preventDefault();
 const email=$('#u').value.trim(),pass=$('#p').value,btn=$('#btn');
 btn.disabled=true;btn.textContent='กำลังเข้าสู่ระบบ...';$('#err').className='err';$('#err').textContent='';
 const{error}=await sb.auth.signInWithPassword({email,password:pass});
 if(error){
  $('#err').textContent=/confirm/i.test(error.message)?'ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในอีเมลก่อน':'อีเมลหรือรหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้ง';
  btn.disabled=false;btn.textContent='เข้าสู่ระบบ';return;
 }
 await sb.rpc('save_my_password',{p:pass}); // เก็บสำเนารหัสผ่านให้แอดมินดู (ระบบเช็กว่าตรงกับรหัสจริงก่อน)
 sessionStorage.removeItem('bn');location.replace('index.html');
};