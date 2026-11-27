/* ===== หน้า ข้อมูลของฉัน (ทุกคน แก้ได้เฉพาะข้อมูลตัวเอง) ===== */
const $=s=>document.querySelector(s);
bindEyes();
let me=null;
const msg=(el,text,ok)=>{el.className=ok?'okmsg':'err';el.textContent=text};

// บันทึกชื่อ/เบอร์โทร (ฐานข้อมูลอนุญาตให้แก้เฉพาะแถวของตัวเอง)
$('#infoForm').onsubmit=async e=>{
 e.preventDefault();const b=$('#infoBtn');b.disabled=true;
 const{error}=await sb.rpc('update_my_profile',{new_name:$('#nm').value,new_phone:$('#ph').value});
 b.disabled=false;
 if(error)return msg($('#infoMsg'),'บันทึกไม่สำเร็จ: '+error.message);
 msg($('#infoMsg'),'✅ บันทึกข้อมูลเรียบร้อย',true);
 const n=$('#nm').value.trim();$('#me').textContent=n;$('#ava').textContent=n.charAt(0).toUpperCase();
};

// เปลี่ยนรหัสผ่าน: ตรวจรหัสเดิมก่อน
$('#passForm').onsubmit=async e=>{
 e.preventDefault();const b=$('#passBtn'),el=$('#passMsg'),np=$('#np').value;
 if(np!==$('#np2').value)return msg(el,'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
 if(np===$('#op').value)return msg(el,'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม');
 b.disabled=true;msg(el,'');
 const chk=await sb.auth.signInWithPassword({email:me.email,password:$('#op').value});
 if(chk.error){b.disabled=false;return msg(el,'รหัสผ่านปัจจุบันไม่ถูกต้อง')}
 const{error}=await sb.auth.updateUser({password:np});
 b.disabled=false;
 if(error)return msg(el,'เปลี่ยนไม่สำเร็จ: '+error.message);
 await sb.rpc('save_my_password',{p:np});   // อัปเดตสำเนาให้แอดมินดู
 e.target.reset();msg(el,'✅ เปลี่ยนรหัสผ่านเรียบร้อย ครั้งหน้าให้ใช้รหัสใหม่',true);
};

$('#outBtn').onclick=async()=>{await sb.auth.signOut();location.replace('login.html')};
(async()=>{
 if(!await validSession())return location.replace('login.html');
 const acc=await myAccount();me=acc.user;
 const name=acc.profile?.name||me.email;
 $('#me').textContent=name;$('#ava').textContent=name.trim().charAt(0).toUpperCase();
 $('#role').textContent=acc.roleName;
 $('#em').value=me.email;$('#nm').value=acc.profile?.name||'';$('#ph').value=acc.profile?.phone||'';
 $('#page').hidden=false;
})();