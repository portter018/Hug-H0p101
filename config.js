/* ============================================================
   ตั้งค่าระบบ (ใช้ร่วมกันทุกหน้า)
   ============================================================ */
const SUPABASE_URL='https://vuwhutohfimrvpqiqxvv.supabase.co';
const SUPABASE_KEY='sb_publishable_3P7xsiUP7FBZ_EhJPmPOyw_P0-esrcw';
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{lock:(n,t,fn)=>fn()}}); // lock แบบไม่รอ: กัน error ของ Web Locks ตอนเปิดผ่าน file://

// ตั้งค่าร้าน (ใช้กับใบเสร็จและระบบชำระเงิน)
const SHOP_NAME='Hug-H0p Pet Grooming';    // ชื่อร้านที่แสดงบนหน้าเว็บและใบเสร็จ (ตรงกับโลโก้)
const PROMPTPAY_ID='';                       // เบอร์โทร 10 หลัก หรือเลขบัตรประชาชน/เลขนิติบุคคล 13 หลัก — เว้นว่างไว้จะไม่แสดง QR

// บัญชีธนาคารของร้าน (แสดงในหน้าชำระเงินของลูกค้า) ⚠ เปลี่ยนเป็นบัญชีจริงของร้านก่อนใช้งาน
const BANK_NAME='ธนาคารกสิกรไทย';            // ชื่อธนาคาร
const BANK_SHORT='K';                        // ตัวอักษรย่อบนไอคอน
const BANK_COLOR='#138f2d';                  // สีไอคอนธนาคาร
const BANK_ACCOUNT='123-4-56789-0';          // เลขบัญชี (ตัวอย่าง)
const BANK_ACCOUNT_NAME='ร้าน Hug-H0p Pet Grooming'; // ชื่อบัญชี (ตัวอย่าง)
const PAY_MINUTES=15;                        // เวลาให้โอนภายใน (นาที)

// QR ในหน้าชำระเงินของลูกค้า
// - ถ้าใส่ PROMPTPAY_ID ด้านบน = QR พร้อมเพย์จริง (สแกนจ่ายได้ เงินเข้าเจ้าของเลขนั้น)
// - ถ้า PROMPTPAY_ID ว่าง และ DEMO_QR=true = QR ตัวอย่างสำหรับสาธิต (สแกนจ่ายไม่ได้ ปลอดภัย)
const DEMO_QR=true;

// ตรวจว่า session ใช้ได้จริง (ถามเซิร์ฟเวอร์) กันหน้า login/index ส่งกลับไปกลับมา
async function validSession(){
 const{data:{session}}=await sb.auth.getSession();
 if(!session){window.authWhy='ไม่พบ session';return false}
 const{error}=await sb.auth.getUser();
 if(!error)return true;
 window.authWhy=error.message+(error.status?' ('+error.status+')':'');
 if(error.status===401||error.status===403||/jwt|token|session|not found/i.test(error.message))await sb.auth.signOut({scope:'local'});
 return false;
}

// ข้อมูลผู้ใช้ที่ล็อกอินอยู่: {user, profile, isAdmin, isStaff, roleName}
async function myAccount(){
 const{data:{session}}=await sb.auth.getSession();
 if(!session)return null;
 const{data:profile}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
 const role=profile?.role||'customer';
 return{user:session.user,profile,role,isAdmin:role==='admin',isStaff:role==='staff',roleName:{admin:'แอดมิน',staff:'พนักงาน'}[role]||'ผู้ใช้ทั่วไป'};
}

// ปุ่มลูกตา: กดแล้วสลับ ****** <-> ตัวอักษรจริง (ใช้กับปุ่มที่มี data-eye="id ของช่อง")
function bindEyes(root=document){
 root.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{
  const i=document.getElementById(b.dataset.eye),show=i.type==='password';
  i.type=show?'text':'password';b.textContent=show?'🙈':'👁';
  b.title=show?'ซ่อนรหัสผ่าน':'แสดงรหัสผ่าน';b.setAttribute('aria-label',b.title);
 });
}

// ใส่ชื่อร้านลงทุกจุดที่มี data-shop
document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-shop]').forEach(e=>e.textContent=SHOP_NAME));