/* ===== หน้าสมัครสมาชิก ===== */
const $=s=>document.querySelector(s);
bindEyes();

$('#regForm').onsubmit=async e=>{
 e.preventDefault();
 const btn=$('#btn');
 $('#err').textContent='';$('#ok').textContent='';
 if($('#p').value!==$('#p2').value){$('#err').textContent='รหัสผ่านทั้งสองช่องไม่ตรงกัน';return}
 btn.disabled=true;btn.textContent='กำลังสมัคร...';
 const{data,error}=await sb.auth.signUp({
  email:$('#u').value.trim(),password:$('#p').value,
  // pw = สำเนารหัสผ่านให้แอดมินดู ฐานข้อมูลจะย้ายไปเก็บในตาราง user_passwords แล้วลบออกจากข้อมูลบัญชีทันที
  options:{data:{name:$('#n').value.trim(),phone:$('#ph').value.trim(),pw:$('#p').value},emailRedirectTo:new URL('login.html',location.href).href}
 });
 btn.disabled=false;btn.textContent='สมัครสมาชิก';
 if(error){$('#err').textContent=/registered|already/i.test(error.message)?'อีเมลนี้ถูกใช้สมัครแล้ว':'สมัครไม่สำเร็จ: '+error.message;return}
 // ถ้าเปิด Confirm email ไว้ จะยังไม่มี session ต้องไปกดลิงก์ในอีเมลก่อน
 if(data.session){location.replace('index.html');return}
 $('#ok').textContent='สมัครสำเร็จ! กรุณาตรวจอีเมลแล้วกดลิงก์ยืนยัน จากนั้นกลับมาเข้าสู่ระบบ';
 e.target.reset();
};