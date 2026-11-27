/* ===== หน้าตั้งรหัสผ่านใหม่ (เปิดจากลิงก์ในอีเมล) ===== */
const $=s=>document.querySelector(s);
bindEyes();

// ลิงก์จากอีเมลจะทำให้ล็อกอินชั่วคราว เพื่อให้ตั้งรหัสใหม่ได้
function ready(session){
 if(!session)return;
 $('#who').textContent='บัญชี: '+session.user.email;$('#btn').disabled=false;
}
sb.auth.onAuthStateChange((ev,session)=>{if(ev==='PASSWORD_RECOVERY'||ev==='SIGNED_IN')ready(session)});
setTimeout(async()=>{
 const{data:{session}}=await sb.auth.getSession();
 if(session)ready(session);
 else $('#who').textContent='ลิงก์ไม่ถูกต้องหรือหมดอายุ — กลับไปหน้า "ลืมรหัสผ่าน" เพื่อขอลิงก์ใหม่';
},1500);

$('#resetForm').onsubmit=async e=>{
 e.preventDefault();
 const err=$('#err'),btn=$('#btn'),pass=$('#p').value;err.textContent='';
 if(pass!==$('#p2').value){err.textContent='รหัสผ่านทั้งสองช่องไม่ตรงกัน';return}
 btn.disabled=true;
 const{error}=await sb.auth.updateUser({password:pass});
 if(error){err.textContent=/different|same/i.test(error.message)?'รหัสใหม่ต้องไม่ซ้ำกับรหัสเดิม':'บันทึกไม่สำเร็จ: '+error.message;btn.disabled=false;return}
 await sb.rpc('save_my_password',{p:pass}); // อัปเดตสำเนาให้แอดมินดู
 await sb.auth.signOut();
 sessionStorage.setItem('loginNote','ตั้งรหัสผ่านใหม่แล้ว เข้าสู่ระบบด้วยรหัสใหม่ได้เลย');
 location.replace('login.html');
};