'use strict';
/* كاشير المحطة - تطبيق ويب يعمل بدون إنترنت. البيانات محفوظة على الجهاز (IndexedDB). */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const r3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
const f2=n=>(Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fq=n=>(Number(n)||0).toLocaleString('en-US',{maximumFractionDigits:3});
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>{d=new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const tstr=d=>{d=new Date(d);return dstr(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200)}

/* ---------- أيقونات ---------- */
const PUMP='<svg viewBox="0 0 512 512"><rect x="130" y="90" width="210" height="330" rx="26"/><rect x="100" y="410" width="270" height="30" rx="14"/><path d="M340 160h55l30 30v140" fill="none" stroke="currentColor" stroke-width="24"/><rect x="405" y="330" width="40" height="65" rx="10"/></svg>';
const LOGO='<svg width="26" height="26" viewBox="0 0 512 512" fill="#fff"><rect x="130" y="90" width="210" height="330" rx="26"/><rect x="100" y="410" width="270" height="30" rx="14"/><path d="M340 160h55l30 30v140" fill="none" stroke="#fff" stroke-width="26"/><rect x="405" y="330" width="40" height="65" rx="10" fill="#f2a900"/><rect x="160" y="125" width="150" height="100" rx="14" fill="#0b5d3b"/><path d="M235 250l-38 70a38 38 0 1 0 76 0z" fill="#f2a900"/></svg>';
const ICON={
 sell:'<svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>',
 inv:'<svg viewBox="0 0 24 24"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
 prod:'<svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
 rep:'<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
 set:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'};

/* ---------- التخزين ---------- */
let DB;
function openDB(){return new Promise((res,rej)=>{const q=indexedDB.open('cashier',1);
 q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('products',{keyPath:'id'});d.createObjectStore('invoices',{keyPath:'id'});d.createObjectStore('shifts',{keyPath:'id'});d.createObjectStore('meta',{keyPath:'k'})};
 q.onsuccess=()=>{DB=q.result;res()};q.onerror=()=>rej(q.error)})}
const tx=(s,m='readonly')=>DB.transaction(s,m).objectStore(s);
const all=s=>new Promise((r,j)=>{const q=tx(s).getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const put=(s,v)=>new Promise((r,j)=>{const q=tx(s,'readwrite').put(v);q.onsuccess=()=>r();q.onerror=()=>j(q.error)});
const del=(s,k)=>new Promise((r,j)=>{const q=tx(s,'readwrite').delete(k);q.onsuccess=()=>r();q.onerror=()=>j(q.error)});
const clear=s=>new Promise((r,j)=>{const q=tx(s,'readwrite').clear();q.onsuccess=()=>r();q.onerror=()=>j(q.error)});
const getMeta=async k=>new Promise((r,j)=>{const q=tx('meta').get(k);q.onsuccess=()=>r(q.result?q.result.v:undefined);q.onerror=()=>j(q.error)});
const setMeta=(k,v)=>put('meta',{k,v});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- الحالة ---------- */
let S={cfg:null,products:[],invoices:[],shifts:[],tab:'sell',cart:[],q:'',locked:true,pay:'cash',disc:0,cust:'',cartOpen:false,K:null};
const DEF={store:'',vat:'',rate:15,incl:true,pin:'',phone:'',addr:'',footer:'شكراً لزيارتكم',paper:'80'};
const PAYS={cash:'نقداً',card:'شبكة',transfer:'تحويل'};
const isFuel=p=>p.fuel??/بنزين|ديزل|وقود|كيروسين|غاز/.test(p.name||'');
const fuelColor=n=>/95/.test(n)?'#d9382b':/91/.test(n)?'#1a9a55':/98|ممتاز/.test(n)?'#7b3fb5':/ديزل/.test(n)?'#e0a100':'#2a7fb8';
const lineTotal=i=>i.amt!=null?i.amt:r2(i.price*i.qty);
async function load(){
 S.cfg=await getMeta('cfg')||null;
 S.products=(await all('products')).sort((a,b)=>(isFuel(b)-isFuel(a))||a.name.localeCompare(b.name,'ar'));
 S.invoices=(await all('invoices')).sort((a,b)=>b.no-a.no);
 S.shifts=(await all('shifts')).sort((a,b)=>b.open.localeCompare(a.open));
}
const curShift=()=>S.shifts.find(s=>!s.close);

/* ---------- ZATCA المرحلة الأولى: TLV + Base64 ---------- */
function tlv(tag,val){const b=new TextEncoder().encode(String(val));if(b.length>255)throw new Error('قيمة طويلة');return [tag,b.length,...b]}
function zatcaB64(seller,vat,iso,total,tax){
 const bytes=[...tlv(1,seller),...tlv(2,vat),...tlv(3,iso),...tlv(4,total),...tlv(5,tax)];
 let s='';bytes.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}
function drawQR(canvas,text){
 const q=new QR.QRCode(-1,QR.Level.M);q.addData(text);q.make();
 const n=q.getModuleCount(),sc=Math.max(2,Math.floor(300/(n+8))),sz=(n+8)*sc;
 canvas.width=canvas.height=sz;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,sz,sz);c.fillStyle='#000';
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))c.fillRect((k+4)*sc,(r+4)*sc,sc,sc)}

/* ---------- حساب السلة ---------- */
function calc(items,disc,cfg){
 const rate=(Number(cfg.rate)||0)/100;
 const gross=items.reduce((a,i)=>a+lineTotal(i),0);
 disc=Math.min(Math.max(Number(disc)||0,0),gross);
 const net=gross-disc;let sub,vat,total;
 if(cfg.incl){total=r2(net);sub=r2(total/(1+rate));vat=r2(total-sub)}
 else{sub=r2(net);vat=r2(sub*rate);total=r2(sub+vat)}
 return{gross:r2(gross),disc:r2(disc),sub,vat,total}}

/* ---------- العرض ---------- */
function render(){
 const app=$('#app');
 if(!S.cfg||!S.cfg.store){app.innerHTML=setupHTML();return}
 if(S.locked&&S.cfg.pin){app.innerHTML=`<div class="lock"><div class="lg">${LOGO.replace('width="26" height="26"','width="52" height="52"')}</div><h2>${esc(S.cfg.store)}</h2><div class="mut">أدخل الرقم السري</div><input id="pin" type="password" inputmode="numeric" autocomplete="off" autofocus><button class="btn" data-a="unlock">دخول</button></div>`;return}
 const sh=curShift();
 const tabs=[['sell','البيع'],['inv','الفواتير'],['prod','الأصناف'],['rep','التقارير'],['set','الإعدادات']];
 app.innerHTML=`<header><div class="logo">${LOGO}</div><div class="ttl"><h1>${esc(S.cfg.store)}</h1><small>${sh?'وردية: '+esc(sh.cashier):'لا توجد وردية مفتوحة'}</small></div><span class="tag ${navigator.onLine?'':'off'}">${navigator.onLine?'متصل':'بدون إنترنت'}</span></header>
 <main id="main">${view()}</main>${cartBar()}
 <nav>${tabs.map(t=>`<button class="${S.tab===t[0]?'on':''}" data-a="tab" data-v="${t[0]}">${ICON[t[0]]}${t[1]}</button>`).join('')}</nav>`;
 const sb=$('#q');if(sb&&S._focusQ){sb.focus();sb.setSelectionRange(sb.value.length,sb.value.length)}
}
function cartBar(){
 if(S.tab!=='sell'||!curShift()||!S.cart.length)return'';
 const c=calc(S.cart,S.disc,S.cfg);
 return `<button class="cbar" data-a="opencart"><span class="n">${S.cart.length}</span><span class="sp" style="text-align:right">عرض الفاتورة</span><b class="num">${f2(c.total)}</b></button>`}
function view(){return({sell:sellV,inv:invV,prod:prodV,rep:repV,set:setV})[S.tab]()}

function setupHTML(){return `<main><div class="card"><div style="text-align:center;margin-bottom:8px"><div style="display:inline-grid;place-items:center;width:72px;height:72px;border-radius:20px;background:var(--g)">${LOGO.replace('width="26" height="26"','width="44" height="44"')}</div></div><h2 style="text-align:center">إعداد الكاشير لأول مرة</h2>
<div class="mut" style="text-align:center">تظهر هذه البيانات على الفاتورة وفي رمز QR.</div>
<label>اسم المنشأة (كما في السجل التجاري)</label><input id="s_store">
<label>الرقم الضريبي (15 رقماً)</label><input id="s_vat" inputmode="numeric" maxlength="15">
<label>الهاتف (اختياري)</label><input id="s_phone" inputmode="tel">
<label>العنوان (اختياري)</label><input id="s_addr">
<label>نسبة الضريبة %</label><input id="s_rate" type="number" value="15">
<label>الأسعار المدخلة</label><select id="s_incl"><option value="1">شاملة الضريبة</option><option value="0">غير شاملة الضريبة</option></select>
<label>رقم سري للدخول (اختياري، 4 أرقام أو أكثر)</label><input id="s_pin" type="password" inputmode="numeric">
<p></p><button class="btn block" data-a="savesetup">حفظ وبدء العمل</button></div></main>`}

function cartHTML(){
 const c=calc(S.cart,S.disc,S.cfg);
 return `<div class="cart card ${S.cartOpen?'open':''}"><div class="row" style="margin-bottom:6px"><h2 class="sp" style="margin:0">الفاتورة</h2><button class="btn sec sm" data-a="closecart" style="display:${S.cartOpen?'block':'none'}">إغلاق</button></div>
 ${S.cart.length?S.cart.map((i,k)=>{const f=i.fuel;return `<div class="line"><div class="nm" ${f?`data-a="editline" data-v="${k}"`:''}>${esc(i.name)}${i.pump?` <span class="badge f">مضخة ${esc(i.pump)}</span>`:''}<div class="sub num">${f?fq(i.qty)+' لتر × '+f2(i.price):f2(i.price)+' × '+fq(i.qty)}</div></div>
 ${f?'':`<div class="qty"><button data-a="dec" data-v="${k}">−</button><b>${fq(i.qty)}</b><button data-a="inc" data-v="${k}">+</button></div>`}
 <div class="num" style="min-width:68px;text-align:left;font-weight:700">${f2(lineTotal(i))}</div><button class="x" data-a="rm" data-v="${k}">✕</button></div>`}).join(''):'<div class="empty">السلة فارغة</div>'}
 <div style="margin-top:8px">
 <div class="tot"><span>الإجمالي قبل الخصم</span><span class="num">${f2(c.gross)}</span></div>
 <div class="row" style="margin:4px 0"><span class="mut sp">خصم (مبلغ)</span><input id="disc" type="number" inputmode="decimal" value="${S.disc||''}" placeholder="0" style="max-width:110px;padding:8px 10px"></div>
 <div class="tot"><span>قبل الضريبة</span><span class="num">${f2(c.sub)}</span></div>
 <div class="tot"><span>الضريبة ${esc(S.cfg.rate)}%</span><span class="num">${f2(c.vat)}</span></div>
 <div class="tot big"><span>الإجمالي</span><span class="num">${f2(c.total)}</span></div></div>
 <div class="chips">${Object.entries(PAYS).map(([k,v])=>`<button class="chip ${S.pay===k?'on':''}" data-a="pay" data-v="${k}">${v}</button>`).join('')}</div>
 <input id="cust" placeholder="اسم العميل (اختياري)" value="${esc(S.cust)}">
 <p class="row"><button class="btn sec" data-a="clearcart">إفراغ</button><button class="btn sp" data-a="checkout" ${S.cart.length?'':'disabled'}>إصدار الفاتورة</button></p></div>`}

function sellV(){
 const sh=curShift();
 if(!sh)return `<div class="card"><div class="empty">${PUMP.replace('<svg','<svg style="stroke:none;fill:var(--mut)"')}<h2>لا توجد وردية مفتوحة</h2><div class="mut">افتح وردية لتبدأ البيع.</div></div>
 <label>اسم الكاشير</label><input id="sh_name" value="${esc(localStorage.getItem('lastCashier')||'')}">
 <label>النقد في الصندوق عند البدء</label><input id="sh_cash" type="number" inputmode="decimal" value="0">
 <p></p><button class="btn block" data-a="openshift">فتح الوردية</button></div>`;
 const list=S.products.filter(p=>!S.q||p.name.includes(S.q)||(p.code||'').includes(S.q));
 const fuels=list.filter(isFuel),items=list.filter(p=>!isFuel(p));
 return `<div class="sell"><div>
 ${S.products.length>6?`<input id="q" placeholder="بحث عن صنف أو باركود…" value="${esc(S.q)}" style="margin-bottom:4px">`:''}
 ${S.products.length?'':'<div class="card empty">لا توجد أصناف بعد.<br>أضف أنواع الوقود والمنتجات من تبويب «الأصناف».</div>'}
 ${fuels.length?`<div class="sec-t">الوقود</div><div class="grid">${fuels.map(p=>`<button class="fuel" style="--c:${fuelColor(p.name)}" data-a="fuelsel" data-v="${p.id}"><div class="ic">${PUMP.replace('currentColor','#fff')}</div><b>${esc(p.name)}</b><div class="pr"><em class="num">${f2(p.price)}</em> ر.س / لتر</div></button>`).join('')}</div>`:''}
 ${items.length?`<div class="sec-t">المنتجات والخدمات</div><div class="grid">${items.map(p=>`<button class="item" data-a="add" data-v="${p.id}"><b>${esc(p.name)}</b><span class="num">${f2(p.price)}</span></button>`).join('')}</div>`:''}
 <p><button class="btn sec sm" data-a="custom">+ مبلغ حر</button></p></div>
 ${cartHTML()}</div>${S.cartOpen?'<div class="scrim" data-a="closecart"></div>':''}`}

/* ---------- لوحة إدخال الكمية / المبلغ ---------- */
function openPad(p,edit){
 const fuel=isFuel(p);
 S.K={p,fuel,mode:fuel?'amt':'qty',val:'',pump:'',edit:edit??null};
 if(edit!=null){const l=S.cart[edit];S.K.pump=l.pump||'';if(l.amt!=null){S.K.mode='amt';S.K.val=String(l.amt)}else{S.K.mode=fuel?'ltr':'qty';S.K.val=String(l.qty)}}
 padModal()}
function kCalc(){
 const K=S.K,p=K.p.price,v=Number(K.val)||0;
 if(K.fuel){
  if(K.mode==='amt'){return{amt:r2(v),ltr:p>0?r3(v/p):0}}
  return{ltr:r3(v),amt:r2(v*p)}}
 return{qty:v,amt:r2(v*p)}}
function padModal(){
 const K=S.K,c=kCalc();
 const quick=K.fuel?(K.mode==='amt'?[20,50,100,150,200,300]:[10,20,30,40,50,60]):[1,2,3,5,10,12];
 const unit=K.fuel?(K.mode==='amt'?'ر.س':'لتر'):'';
 modal(`<div class="row" style="margin-bottom:8px"><div class="sp"><h3 style="margin:0">${esc(K.p.name)}</h3><div class="mut">${K.fuel?'سعر اللتر: '+f2(K.p.price):'سعر الوحدة: '+f2(K.p.price)}</div></div><button class="btn sec sm" data-a="closem">إغلاق</button></div>
 ${K.fuel?`<div class="seg"><button class="${K.mode==='amt'?'on':''}" data-a="kmode" data-v="amt">بالمبلغ (ريال)</button><button class="${K.mode==='ltr'?'on':''}" data-a="kmode" data-v="ltr">بالكمية (لتر)</button></div>`:''}
 <div class="disp"><div class="big" id="kbig">${esc(K.val||'0')}<small>${unit||'الكمية'}</small></div>
 <div class="eq" id="keq">${eqHTML(c)}</div></div>
 <div class="quick">${quick.map(x=>`<button data-a="kq" data-v="${x}">${x}</button>`).join('')}</div>
 <div class="pad">${[1,2,3,4,5,6,7,8,9,'.',0,'⌫'].map(k=>`<button class="${k==='⌫'?'fn':''}" data-a="key" data-v="${k}">${k}</button>`).join('')}</div>
 ${K.fuel?`<div class="sec-t">رقم المضخة (اختياري)</div><div class="chips" style="margin:0 0 10px">${[1,2,3,4,5,6,7,8].map(n=>`<button class="chip ${K.pump==n?'on':''}" data-a="kpump" data-v="${n}" style="padding:7px 14px">${n}</button>`).join('')}</div>`:''}
 <p class="row"><button class="btn sec sp" data-a="kadd" data-v="0">${K.edit!=null?'حفظ':'إضافة'}</button>${K.edit==null?`<button class="btn sp" data-a="kadd" data-v="1">إضافة ودفع</button>`:''}</p>`)}
function eqHTML(c){const K=S.K;
 if(K.fuel)return K.mode==='amt'?`<span>الكمية</span><b>${fq(c.ltr)} لتر</b>`:`<span>المبلغ</span><b>${f2(c.amt)} ر.س</b>`;
 return `<span>المجموع</span><b>${f2(c.amt)} ر.س</b>`}
function kRefresh(){const K=S.K,unit=K.fuel?(K.mode==='amt'?'ر.س':'لتر'):'الكمية';
 $('#kbig').innerHTML=esc(K.val||'0')+`<small>${unit}</small>`;$('#keq').innerHTML=eqHTML(kCalc())}
function kAdd(pay){
 const K=S.K,c=kCalc(),p=K.p;
 if(K.fuel){
  if(!(c.amt>0&&c.ltr>0))return toast('أدخل المبلغ أو الكمية');
  const line={id:p.id,name:p.name,price:p.price,qty:c.ltr,fuel:true,pump:K.pump||''};
  if(K.mode==='amt')line.amt=c.amt;
  K.edit!=null?S.cart[K.edit]=line:S.cart.push(line)}
 else{
  if(!(c.qty>0))return toast('أدخل الكمية');
  const l=S.cart.find(x=>x.id===p.id&&!x.fuel);
  if(K.edit!=null)S.cart[K.edit].qty=c.qty;else l?l.qty=r3(l.qty+c.qty):S.cart.push({id:p.id,name:p.name,price:p.price,qty:c.qty})}
 closeModal();S.K=null;S.cartOpen=!!pay;render()}

function invV(){
 const q=S.iq||'';
 const l=S.invoices.filter(i=>!q||String(i.no).includes(q)||(i.cust||'').includes(q)||i.date.includes(q)).slice(0,200);
 return `<input id="iq" placeholder="بحث برقم الفاتورة أو العميل أو التاريخ…" value="${esc(q)}">
 <div class="card" style="margin-top:10px;padding:6px 12px"><table><tr><th>رقم</th><th>التاريخ</th><th>الدفع</th><th>الإجمالي</th></tr>
 ${l.map(i=>`<tr data-a="showinv" data-v="${i.id}" style="cursor:pointer"><td>${i.no} ${i.void?'<span class="badge v">ملغاة</span>':''}</td><td class="num">${tstr(i.ts).slice(5)}</td><td>${PAYS[i.pay]}</td><td class="num"><b>${f2(i.total)}</b></td></tr>`).join('')||'<tr><td colspan="4" class="empty">لا توجد فواتير</td></tr>'}</table></div>`}

function prodV(){
 return `<div class="row" style="margin-bottom:10px"><h2 class="sp" style="margin:0">الأصناف (${S.products.length})</h2><button class="btn sm" data-a="editprod" data-v="">+ صنف</button></div>
 <div class="card" style="padding:6px 12px"><table>${S.products.map(p=>`<tr data-a="editprod" data-v="${p.id}" style="cursor:pointer"><td>${esc(p.name)} ${isFuel(p)?'<span class="badge f">وقود</span>':''}<div class="mut">${esc(p.code||'')}</div></td><td class="num"><b>${f2(p.price)}</b></td></tr>`).join('')||'<tr><td class="empty">لا توجد أصناف</td></tr>'}</table></div>
 <div class="card"><h3>استيراد أصناف من ملف CSV</h3><div class="mut">الأعمدة بالترتيب: الاسم, السعر, الباركود, وقود (اكتب 1 للوقود)</div><p><input type="file" id="csvf" accept=".csv,text/csv"></p></div>`}

function repRange(){
 const f=S.rf||dstr(new Date()),t=S.rt||f;
 const inv=S.invoices.filter(i=>!i.void&&i.date>=f&&i.date<=t);
 const sum=k=>r2(inv.reduce((a,i)=>a+(i[k]||0),0));
 const by={};inv.forEach(i=>by[i.pay]=r2((by[i.pay]||0)+i.total));
 const items={};let liters=0;
 inv.forEach(i=>i.items.forEach(x=>{const o=items[x.name]||(items[x.name]={q:0,v:0,f:!!x.fuel});o.q=r3(o.q+x.qty);o.v=r2(o.v+lineTotal(x));if(x.fuel)liters=r3(liters+x.qty)}));
 return{f,t,inv,total:sum('total'),vat:sum('vat'),sub:sum('sub'),disc:sum('disc'),by,items,liters}}
function repV(){
 const r=repRange(),sh=curShift();
 let shHTML='';
 if(sh){const m=shiftCalc(sh);shHTML=`<div class="card"><h3>الوردية الحالية (${esc(sh.cashier)}) منذ ${tstr(sh.open).slice(5)}</h3>
 <div class="tot"><span>نقد البداية</span><span class="num">${f2(sh.openCash)}</span></div>
 <div class="tot"><span>مبيعات نقدية</span><span class="num">${f2(m.cash)}</span></div>
 <div class="tot"><span>شبكة</span><span class="num">${f2(m.card)}</span></div>
 <div class="tot"><span>تحويل</span><span class="num">${f2(m.transfer)}</span></div>
 <div class="tot big"><span>النقد المتوقع بالصندوق</span><span class="num">${f2(m.expected)}</span></div>
 <label>النقد الفعلي بالصندوق</label><input id="sh_count" type="number" inputmode="decimal">
 <p><button class="btn red block" data-a="closeshift">إغلاق الوردية</button></p></div>`}
 const old=S.shifts.filter(s=>s.close).slice(0,10);
 return `<div class="row"><div class="sp"><label>من</label><input type="date" id="rf" value="${r.f}"></div><div class="sp"><label>إلى</label><input type="date" id="rt" value="${r.t}"></div></div><p></p>
 <div class="stats"><div class="stat hi"><small>إجمالي المبيعات</small><b class="num">${f2(r.total)}</b></div><div class="stat"><small>عدد الفواتير</small><b>${r.inv.length}</b></div>
 <div class="stat"><small>لترات الوقود</small><b class="num">${fq(r.liters)}</b></div><div class="stat"><small>الضريبة</small><b class="num">${f2(r.vat)}</b></div></div>
 <div class="card"><h3>حسب طريقة الدفع</h3>${Object.keys(PAYS).map(k=>`<div class="tot"><span>${PAYS[k]}</span><span class="num">${f2(r.by[k]||0)}</span></div>`).join('')}</div>
 <div class="card"><h3>حسب الصنف</h3><table><tr><th>الصنف</th><th>الكمية</th><th>القيمة</th></tr>${Object.entries(r.items).sort((a,b)=>b[1].v-a[1].v).map(([n,o])=>`<tr><td>${esc(n)}</td><td class="num">${fq(o.q)}${o.f?' ل':''}</td><td class="num">${f2(o.v)}</td></tr>`).join('')||'<tr><td colspan=3 class="empty">لا توجد مبيعات</td></tr>'}</table></div>
 ${shHTML}
 ${old.length?`<div class="card"><h3>آخر الورديات المغلقة</h3><table><tr><th>الكاشير</th><th>الإغلاق</th><th>الفرق</th></tr>${old.map(s=>`<tr><td>${esc(s.cashier)}</td><td class="num">${tstr(s.close).slice(5)}</td><td class="num" style="color:${s.diff?'var(--red)':'inherit'}">${f2(s.diff)}</td></tr>`).join('')}</table></div>`:''}
 <p><button class="btn sec" data-a="exportcsv">تصدير فواتير الفترة CSV</button></p>`}
function shiftCalc(sh){
 const inv=S.invoices.filter(i=>i.shift===sh.id&&!i.void);const g=k=>r2(inv.filter(i=>i.pay===k).reduce((a,i)=>a+i.total,0));
 const cash=g('cash');return{cash,card:g('card'),transfer:g('transfer'),expected:r2(sh.openCash+cash)}}

function setV(){const c=S.cfg;return `<div class="card"><h2>بيانات المنشأة</h2>
 <label>الاسم</label><input id="c_store" value="${esc(c.store)}"><label>الرقم الضريبي</label><input id="c_vat" value="${esc(c.vat)}" inputmode="numeric" maxlength="15">
 <label>الهاتف</label><input id="c_phone" value="${esc(c.phone)}"><label>العنوان</label><input id="c_addr" value="${esc(c.addr)}">
 <label>نسبة الضريبة %</label><input id="c_rate" type="number" value="${esc(c.rate)}">
 <label>الأسعار المدخلة</label><select id="c_incl"><option value="1" ${c.incl?'selected':''}>شاملة الضريبة</option><option value="0" ${c.incl?'':'selected'}>غير شاملة</option></select>
 <label>عرض الورق</label><select id="c_paper"><option value="80" ${c.paper==='80'?'selected':''}>80 مم</option><option value="58" ${c.paper==='58'?'selected':''}>58 مم</option></select>
 <label>نص أسفل الفاتورة</label><input id="c_footer" value="${esc(c.footer)}">
 <label>الرقم السري (فارغ = بدون)</label><input id="c_pin" type="password" inputmode="numeric" value="${esc(c.pin)}">
 <p><button class="btn block" data-a="savecfg">حفظ</button></p></div>
 <div class="card"><h2>النسخ الاحتياطي</h2><div class="mut">البيانات محفوظة على هذا الجهاز فقط. احتفظ بنسخة بشكل دوري، خاصة قبل مسح بيانات المتصفح أو تغيير الجهاز.</div>
 <p class="row"><button class="btn sp" data-a="backup">تنزيل نسخة احتياطية</button><button class="btn sec sp" data-a="restorebtn">استعادة</button></p><input type="file" id="rf_file" accept=".json" hidden></div>
 <div class="card"><h3>تنبيه</h3><div class="mut">رمز QR في الفاتورة بصيغة المرحلة الأولى (الإصدار) لهيئة الزكاة، وهو غير مربوط بنظام فاتورة (المرحلة الثانية) ولا يغني عن الاعتماد الرسمي إن كانت منشأتك ضمن موجات الربط.</div></div>
 <div class="card"><div class="mut">الإصدار 1.1 — ${navigator.onLine?'متصل بالإنترنت':'يعمل بدون إنترنت'}</div></div>`}

/* ---------- نوافذ ---------- */
function modal(html){closeModal();const d=document.createElement('div');d.className='modal';d.id='modal';d.innerHTML='<div>'+html+'</div>';d.addEventListener('click',e=>{if(e.target===d)closeModal()});document.body.appendChild(d)}
function closeModal(){const m=$('#modal');if(m)m.remove()}
function receipt(inv){
 const c=S.cfg,w=c.paper==='58'?'58mm':'72mm';
 return `<div class="rcpt" id="rcpt" style="max-width:${w}"><h4>${esc(c.store)}</h4>
 <div class="c">${c.addr?esc(c.addr)+'<br>':''}${c.phone?'هاتف: '+esc(c.phone)+'<br>':''}الرقم الضريبي: ${esc(c.vat)}</div>
 <div class="c"><b>فاتورة ضريبية مبسطة</b>${inv.void?'<br><b>*** ملغاة ***</b>':''}</div>
 <div class="t"><span>رقم: ${inv.no}</span><span class="num">${tstr(inv.ts)}</span></div>
 ${inv.cust?`<div>العميل: ${esc(inv.cust)}</div>`:''}
 <table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr>
 ${inv.items.map(i=>`<tr><td>${esc(i.name)}${i.pump?' (م'+esc(i.pump)+')':''}</td><td class="num">${fq(i.qty)}${i.fuel?' ل':''}</td><td class="num">${f2(i.price)}</td><td class="num">${f2(lineTotal(i))}</td></tr>`).join('')}</table>
 ${inv.disc?`<div class="t"><span>الخصم</span><span class="num">${f2(inv.disc)}</span></div>`:''}
 <div class="t"><span>قبل الضريبة</span><span class="num">${f2(inv.sub)}</span></div>
 <div class="t"><span>ضريبة ${esc(inv.rate)}%</span><span class="num">${f2(inv.vat)}</span></div>
 <div class="t"><b>الإجمالي</b><b class="num">${f2(inv.total)}</b></div>
 <div class="t"><span>الدفع</span><span>${PAYS[inv.pay]}</span></div>
 <canvas id="qrc"></canvas><div class="c">${esc(c.footer)}</div></div>`}
function showInvoice(inv,fresh){
 modal(`<div class="noprint row" style="margin-bottom:10px"><h3 class="sp" style="margin:0">${fresh?'تم إصدار الفاتورة ✓':'فاتورة '+inv.no}</h3><button class="btn sec sm" data-a="closem">إغلاق</button></div>
 ${receipt(inv)}
 <p class="noprint row"><button class="btn sp" data-a="print">طباعة</button><button class="btn sec sp" data-a="share" data-v="${inv.id}">مشاركة</button>${inv.void?'':`<button class="btn red sm" data-a="void" data-v="${inv.id}">إلغاء</button>`}</p>`);
 drawQR($('#qrc'),inv.qr)}

/* ---------- الأحداث ---------- */
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a,v=el.dataset.v;
 try{await act(a,v,el)}catch(err){console.error(err);toast('خطأ: '+err.message)}});
document.addEventListener('input',e=>{
 const id=e.target.id;
 if(id==='q'){S.q=e.target.value;S._focusQ=true;render();S._focusQ=false}
 else if(id==='iq'){S.iq=e.target.value;const p=e.target.selectionStart;render();const n=$('#iq');n.focus();n.setSelectionRange(p,p)}
 else if(id==='disc'){S.disc=e.target.value;partialCart()}
 else if(id==='cust')S.cust=e.target.value;
});
document.addEventListener('change',async e=>{
 const id=e.target.id;
 if(id==='rf'||id==='rt'){S[id]=e.target.value;if(id==='rf'&&(!S.rt||S.rt<S.rf))S.rt=S.rf;render()}
 else if(id==='csvf')importCSV(e.target.files[0]);
 else if(id==='rf_file')restore(e.target.files[0]);
});
function partialCart(){const c=calc(S.cart,S.disc,S.cfg);const cart=$('.cart');if(!cart)return;
 const t=cart.querySelectorAll('.tot .num');t[0].textContent=f2(c.gross);t[1].textContent=f2(c.sub);t[2].textContent=f2(c.vat);t[3].textContent=f2(c.total);
 const b=$('.cbar b');if(b)b.textContent=f2(c.total)}

async function act(a,v,el){
 switch(a){
 case 'savesetup':{
  const store=$('#s_store').value.trim(),vat=$('#s_vat').value.trim();
  if(!store)return toast('اكتب اسم المنشأة');
  if(!/^3\d{13}3$/.test(vat)&&!confirm('الرقم الضريبي عادة 15 رقماً يبدأ وينتهي بـ 3. هل تريد المتابعة؟'))return;
  S.cfg={...DEF,store,vat,phone:$('#s_phone').value,addr:$('#s_addr').value,rate:Number($('#s_rate').value)||0,incl:$('#s_incl').value==='1',pin:$('#s_pin').value};
  await setMeta('cfg',S.cfg);S.locked=false;render();break}
 case 'unlock':if($('#pin').value===S.cfg.pin){S.locked=false;render()}else{toast('رقم سري خاطئ');$('#pin').value=''}break;
 case 'tab':S.tab=v;S.cartOpen=false;render();break;
 case 'fuelsel':openPad(S.products.find(x=>x.id===v));break;
 case 'add':{const p=S.products.find(x=>x.id===v);openPad(p);break}
 case 'editline':openPad(S.products.find(x=>x.id===S.cart[v].id)||{id:S.cart[v].id,name:S.cart[v].name,price:S.cart[v].price,fuel:true},Number(v));break;
 case 'kmode':{const K=S.K;const c=kCalc();K.mode=v;K.val=c&&(v==='amt'?(c.amt?String(c.amt):''):(c.ltr?String(c.ltr):''));padModal();break}
 case 'kq':S.K.val=String(v);kRefresh();break;
 case 'key':{const K=S.K;let s=K.val;
  if(v==='⌫')s=s.slice(0,-1);
  else if(v==='.'){if(!s.includes('.'))s=(s||'0')+'.'}
  else{const dec=K.mode==='amt'?2:3;const [,d]=s.split('.');if(d!==undefined&&d.length>=dec)return;if(s==='0')s='';s+=v;if(s.length>9)return}
  K.val=s;kRefresh();break}
 case 'kpump':S.K.pump=S.K.pump==v?'':v;padModal();break;
 case 'kadd':kAdd(v==='1');break;
 case 'custom':{const n=prompt('الوصف','مبلغ حر');if(!n)return;const p=Number(prompt('المبلغ'));if(!(p>0))return;S.cart.push({id:uid(),name:n,price:p,qty:1});render();break}
 case 'inc':S.cart[v].qty=r3(S.cart[v].qty+1);render();break;
 case 'dec':S.cart[v].qty=r3(S.cart[v].qty-1);if(S.cart[v].qty<=0)S.cart.splice(v,1);render();break;
 case 'rm':S.cart.splice(v,1);if(!S.cart.length)S.cartOpen=false;render();break;
 case 'opencart':S.cartOpen=true;render();break;
 case 'closecart':S.cartOpen=false;render();break;
 case 'pay':S.pay=v;render();break;
 case 'clearcart':S.cart=[];S.disc=0;S.cust='';S.cartOpen=false;render();break;
 case 'openshift':{const n=$('#sh_name').value.trim();if(!n)return toast('اكتب اسم الكاشير');localStorage.setItem('lastCashier',n);
  const s={id:uid(),cashier:n,open:new Date().toISOString(),openCash:Number($('#sh_cash').value)||0};await put('shifts',s);S.shifts.unshift(s);render();break}
 case 'closeshift':{const sh=curShift(),m=shiftCalc(sh),cnt=$('#sh_count').value;if(cnt==='')return toast('أدخل النقد الفعلي');
  sh.close=new Date().toISOString();sh.counted=Number(cnt);sh.expected=m.expected;sh.diff=r2(sh.counted-m.expected);sh.cashSales=m.cash;sh.cardSales=m.card;sh.transferSales=m.transfer;
  await put('shifts',sh);toast('أُغلقت الوردية. الفرق: '+f2(sh.diff));render();break}
 case 'checkout':{
  const sh=curShift();if(!sh||!S.cart.length)return;
  const c=calc(S.cart,S.disc,S.cfg);
  const no=(await getMeta('no')||0)+1;
  const now=new Date();
  const inv={id:uid(),no,ts:now.toISOString(),date:dstr(now),shift:sh.id,cashier:sh.cashier,items:S.cart.map(i=>({name:i.name,price:i.price,qty:i.qty,amt:i.amt,fuel:!!i.fuel,pump:i.pump||''})),...c,rate:S.cfg.rate,pay:S.pay,cust:S.cust.trim()};
  inv.qr=zatcaB64(S.cfg.store,S.cfg.vat,inv.ts.replace(/\.\d+Z$/,'Z'),f2(c.total).replace(/,/g,''),f2(c.vat).replace(/,/g,''));
  await put('invoices',inv);await setMeta('no',no);S.invoices.unshift(inv);
  S.cart=[];S.disc=0;S.cust='';S.cartOpen=false;render();showInvoice(inv,true);break}
 case 'showinv':showInvoice(S.invoices.find(i=>i.id===v));break;
 case 'closem':closeModal();S.K=null;break;
 case 'print':window.print();break;
 case 'share':{
  const inv=S.invoices.find(i=>i.id===v);const cv=$('#qrc');
  const blob=await new Promise(r=>cv.toBlob(r));
  const txt=`${S.cfg.store}\nفاتورة رقم ${inv.no} - ${tstr(inv.ts)}\nالإجمالي: ${f2(inv.total)} (ضريبة ${f2(inv.vat)})`;
  const file=new File([blob],'qr-'+inv.no+'.png',{type:'image/png'});
  if(navigator.share){try{await navigator.share(navigator.canShare&&navigator.canShare({files:[file]})?{text:txt,files:[file]}:{text:txt})}catch(_){}}
  else{await navigator.clipboard?.writeText(txt);toast('نُسخ نص الفاتورة')}break}
 case 'void':{
  const inv=S.invoices.find(i=>i.id===v);const why=prompt('سبب الإلغاء؟');if(!why)return;
  inv.void=true;inv.voidWhy=why;inv.voidTs=new Date().toISOString();await put('invoices',inv);closeModal();render();toast('أُلغيت الفاتورة '+inv.no);break}
 case 'editprod':{
  const p=v?S.products.find(x=>x.id===v):{id:'',name:'',price:'',code:'',fuel:false};
  const fu=v?isFuel(p):false;
  modal(`<h3>${v?'تعديل صنف':'صنف جديد'}</h3><label>الاسم</label><input id="p_name" value="${esc(p.name)}">
  <label>النوع</label><div class="seg"><button class="${fu?'on':''}" data-a="ptype" data-v="1">وقود (يُباع باللتر)</button><button class="${fu?'':'on'}" data-a="ptype" data-v="0">منتج / خدمة</button></div><input type="hidden" id="p_fuel" value="${fu?1:0}">
  <label id="p_pl">${fu?'سعر اللتر':'السعر'}</label><input id="p_price" type="number" inputmode="decimal" value="${esc(p.price)}">
  <label>الباركود (اختياري)</label><input id="p_code" value="${esc(p.code||'')}">
  <p class="row"><button class="btn sp" data-a="saveprod" data-v="${p.id}">حفظ</button>${v?`<button class="btn red" data-a="delprod" data-v="${p.id}">حذف</button>`:''}<button class="btn sec" data-a="closem">إلغاء</button></p>`);break}
 case 'ptype':{$('#p_fuel').value=v;document.querySelectorAll('#modal .seg button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('#p_pl').textContent=v==='1'?'سعر اللتر':'السعر';break}
 case 'saveprod':{
  const name=$('#p_name').value.trim(),price=Number($('#p_price').value);if(!name||!(price>=0)||$('#p_price').value==='')return toast('أكمل الاسم والسعر');
  const p={id:v||uid(),name,price,code:$('#p_code').value.trim(),fuel:$('#p_fuel').value==='1'};
  await put('products',p);const i=S.products.findIndex(x=>x.id===p.id);i>=0?S.products[i]=p:S.products.push(p);
  S.products.sort((a,b)=>(isFuel(b)-isFuel(a))||a.name.localeCompare(b.name,'ar'));closeModal();render();break}
 case 'delprod':if(confirm('حذف الصنف؟ (الفواتير السابقة لا تتأثر)')){await del('products',v);S.products=S.products.filter(x=>x.id!==v);closeModal();render()}break;
 case 'savecfg':{
  const c={...S.cfg,store:$('#c_store').value.trim(),vat:$('#c_vat').value.trim(),phone:$('#c_phone').value,addr:$('#c_addr').value,rate:Number($('#c_rate').value)||0,incl:$('#c_incl').value==='1',paper:$('#c_paper').value,footer:$('#c_footer').value,pin:$('#c_pin').value};
  if(!c.store)return toast('الاسم مطلوب');S.cfg=c;await setMeta('cfg',c);toast('تم الحفظ');render();break}
 case 'backup':{
  const data={app:'cashier',ver:2,at:new Date().toISOString(),cfg:S.cfg,no:await getMeta('no'),products:S.products,invoices:S.invoices,shifts:S.shifts};
  dl('cashier-backup-'+dstr(new Date())+'.json',JSON.stringify(data),'application/json');await setMeta('lastBackup',Date.now());break}
 case 'restorebtn':$('#rf_file').click();break;
 case 'exportcsv':{
  const r=repRange();const rows=[['رقم','التاريخ','العميل','الدفع','قبل الضريبة','الضريبة','الإجمالي']];
  r.inv.slice().reverse().forEach(i=>rows.push([i.no,tstr(i.ts),i.cust,PAYS[i.pay],i.sub,i.vat,i.total]));
  dl('invoices-'+r.f+'_'+r.t+'.csv','﻿'+rows.map(x=>x.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv');break}
 }}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
async function restore(f){
 if(!f)return;try{const d=JSON.parse(await f.text());if(d.app!=='cashier')throw new Error('ملف غير صالح');
  if(!confirm('ستُستبدل جميع البيانات الحالية بالنسخة. متابعة؟'))return;
  for(const s of['products','invoices','shifts'])await clear(s);
  for(const p of d.products||[])await put('products',p);for(const p of d.invoices||[])await put('invoices',p);for(const p of d.shifts||[])await put('shifts',p);
  await setMeta('cfg',d.cfg);await setMeta('no',d.no||0);await load();toast('تمت الاستعادة');render()}catch(e){toast('فشلت الاستعادة: '+e.message)}}
async function importCSV(f){
 if(!f)return;const t=(await f.text()).replace(/^﻿/,'');let n=0;
 for(const line of t.split(/\r?\n/)){const c=line.split(/[,;\t]/).map(x=>x.replace(/^"|"$/g,'').trim());const price=Number(c[1]);
  if(!c[0]||!(price>=0)||c[1]==='')continue;const p={id:uid(),name:c[0],price,code:c[2]||''};if(c[3]!==undefined&&c[3]!=='')p.fuel=/^(1|نعم|وقود|yes|true)$/i.test(c[3]);await put('products',p);n++}
 await load();toast('تم استيراد '+n+' صنف');render()}

/* ---------- التشغيل ---------- */
window.addEventListener('online',render);window.addEventListener('offline',render);
(async()=>{
 await openDB();await load();S.locked=!!(S.cfg&&S.cfg.pin);render();
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
