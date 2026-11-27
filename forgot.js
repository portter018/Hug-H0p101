/* ===== หน้าลืมรหัสผ่าน: ส่งลิงก์ตั้งรหัสใหม่ไปทางอีเมล ===== */
const $=s=>document.querySelector(s);

$('#forgotForm').onsubmit=async e=>{
 e.preventDefault();
 const btn=$('#btn'),email=$('#u').value.trim();
 $('#err').textContent='';$('#ok').textContent='';btn.disabled=true;
 // ลิงก์ในอีเมลจะพากลับมาที่หน้า reset.html ในโฟลเดอร์เดียวกัน
 const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:new URL('reset.html',location.href).href});
 btn.disabled=false;
 if(error){$('#err').textContent=/rate|seconds/i.test(error.message)?'ขอลิงก์ถี่เกินไป รอสักครู่แล้วลองใหม่':'ส่งไม่สำเร็จ: '+error.message;return}
 $('#ok').textContent='ถ้าอีเมลนี้มีในระบบ จะได้รับลิงก์ภายในไม่กี่นาที (ดูในกล่องจดหมายขยะด้วย)';
 e.target.reset();
};