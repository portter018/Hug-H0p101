/* ===== หน้ารายละเอียดบริการ (แบบ Shopee) ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const baht=n=>'฿'+Number(n||0).toLocaleString('th-TH');
const CAT_ICON={'อาบน้ำ-ตัดขน':'🛁','ตัดแต่งขน':'✂️','ดูแลสุขภาพ':'🩺','บริการอื่น ๆ':'🐾'};
const catOf=s=>s.category||'บริการอื่น ๆ';

// ปุ่มกลับ: ถ้ามาจากหน้าในเว็บนี้ ให้ย้อนกลับ (จำหมวด/การเรียงไว้) ไม่งั้นไปหน้าหลัก
function goBack(){
 let same=false;try{same=document.referrer&&new URL(document.referrer).origin===location.origin}catch(e){}
 if((same||location.protocol==='file:')&&history.length>1)history.back();else location.href='index.html';
}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=goBack);

// กดรูปเพื่อดูรูปใหญ่
function zoom(src){const z=document.createElement('div');z.className='zoom';z.innerHTML=`<img src="${esc(src)}" alt="">`;z.onclick=()=>z.remove();document.body.appendChild(z)}
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.zoom')?.remove()});

function card(s){
 return `<article class="scard"><a class="slink" href="service.html?id=${encodeURIComponent(s.id)}"><div class="scimg">${s.image?`<img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy">`:'<div class="snoimg">🐾</div>'}</div><div class="scbody"><div class="scname">${esc(s.name)}</div><div class="scprice">${baht(s.price)}</div></div></a></article>`;
}

(async()=>{
 if(!await validSession())return location.replace('login.html');
 const acc=await myAccount();
 const name=acc.profile?.name||acc.user.email;
 $('#me').textContent=name;$('#ava').textContent=name.trim().charAt(0).toUpperCase();
 $('#role').textContent=acc.roleName;

 const id=new URLSearchParams(location.search).get('id');
 const{data,error}=await sb.from('services').select('*');
 const list=data||[],s=list.find(x=>x.id===id);
 if(error||!s){$('#notFound').hidden=false;return}

 const c=catOf(s),ic=CAT_ICON[c]||'🐾';
 document.title=s.name+' | '+SHOP_NAME;
 $('#cCat').textContent=ic+' '+c;$('#cName').textContent=s.name;
 $('#pImg').innerHTML=s.image?`<img src="${esc(s.image)}" alt="${esc(s.name)}">`:'<div class="snoimg" style="font-size:80px">🐾</div>';
 if(s.image)$('#pImg').onclick=()=>zoom(s.image);
 $('#pCat').textContent=ic+' '+c;$('#pName').textContent=s.name;$('#pPrice').textContent=baht(s.price);
 $('#rCat').textContent=c;$('#rDesc').textContent=s.description||'-';$('#rId').textContent=s.id;
 if(!acc.isAdmin&&!acc.isStaff){$('#bookBtn').hidden=false;$('#bookBtn').href='index.html?book='+encodeURIComponent(s.id)}   // ลูกค้า: ปุ่มจอง
 if(acc.isAdmin){$('#editBtn').hidden=false;$('#editBtn').onclick=()=>{try{sessionStorage.setItem('shopUi',JSON.stringify({...JSON.parse(sessionStorage.getItem('shopUi')||'{}'),tab:'svc'}))}catch(e){}}}

 const rel=list.filter(x=>x.id!==s.id&&catOf(x)===c).sort((a,b)=>a.id.localeCompare(b.id));
 if(rel.length){$('#relSec').hidden=false;$('#relCat').textContent=c;$('#rel').innerHTML=rel.map(card).join('')}
 $('#page').hidden=false;window.scrollTo(0,0);
})();