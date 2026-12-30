"use strict";
// Backend helper: invisible to owner. Flag off -> caller falls back to
// current staging client-write path. Flag on + WORKORA_BACKEND_URL -> Render
// HTTP service (POST /ops/<op>, Firebase ID token). Flag on, no URL ->
// Cloud Functions callable (Blaze). Callable names map workoraX -> x op.
async function callBackend(name,data){
 if(!window.WORKORA_USE_BACKEND) return null;
 if(window.WORKORA_BACKEND_URL){
  const op=name.replace(/^workora/,""); const opName=op.charAt(0).toLowerCase()+op.slice(1);
  const user=firebase.auth().currentUser; if(!user) throw new Error("sign in required");
  const token=await user.getIdToken();
  const ctl=("AbortController" in window)?new AbortController():null;
  const timer=ctl?setTimeout(()=>ctl.abort(),20000):null;
  let res;try{res=await fetch(window.WORKORA_BACKEND_URL.replace(/\/$/,"")+"/ops/"+opName,{
   method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+token},
   body:JSON.stringify({data:data||{}}),signal:ctl?ctl.signal:undefined});}
  catch(e){throw new Error(e&&e.name==="AbortError"?"الخادم اتأخر، حاول تاني":(e.message||"backend error"));}
  finally{if(timer)clearTimeout(timer);}
  const j=await res.json().catch(()=>({}));
  if(!res.ok){const AR={"request not found":"الطلب ده مش موجود على الخادم، حدّث الصفحة وحاول تاني","request already decided":"الطلب ده اتاخد فيه قرار خلاص","other branch request":"الطلب ده بتاع فرع تاني","employee requests are decided by branch manager":"طلبات الموظفين بيقررها مدير الفرع بس، الأونر يشوفها من بيانات الموظف","decision deadline passed":"معاد القرار على الطلب ده عدى","employee not found":"الموظف ده مش موجود","sign in required":"سجل دخول الأول","branch already has a manager":"الفرع ده له مدير حاليًا، وافق على الاستبدال الأول","target branch already has a manager":"الفرع اللي اخترته له مدير حاليًا","branch not found":"الفرع ده مش موجود","manager not found":"المدير ده مش موجود","username already exists":"اسم المستخدم ده مستخدم قبل كده، اختار اسم تاني","person already in this company":"الشخص ده موجود في الشركة أصلًا","weak password":"الباسورد ضعيف، خليه 6 حروف أو أكتر","other branch employee":"الموظف ده بتاع فرع تاني","cannot change own salary":"محدش يقدر يعدل مرتبه بنفسه","manager can change salary of own branch employees only":"المدير يقدر يعدل مرتب موظفين فرعه بس","salary applies to managers and employees only":"المرتب للمديرين والموظفين بس","company owner only":"العملية دي للمالك بس","owner or branch manager only":"العملية دي للمالك أو مدير الفرع بس","effectiveFrom must be after current segment start":"تاريخ بداية المرتب الجديد قبل بداية المرتب الحالي","employee membership not found":"الموظف ده مش موجود في الشركة","salary":"اكتب مرتب صح","no active membership in this company":"الحساب ده مش مربوط بالشركة أو موقوف","cannot decide own request":"ماينفعش تقرر طلبك بنفسك، الأونر هو اللي يقرر طلباتك","cannot edit own benefits or leaves":"ماينفعش تضيف أو تمسح سلفك ومكافآتك وإجازاتك بنفسك، الأونر هو اللي يعملها","advance exceeds 25% limit":"السلفة دي عدت حد السلف 25% من المرتب، مش هتتضاف","manager edits own branch employees only":"المدير يقدر يعدل موظفين فرعه بس","owner schedule is read only":"الأونر يقدر يعدل جدول المديرين بس","schedule change needs owner approval":"تعديل الجدول بعد الرفع محتاج موافقة الأونر","target membership not found":"الشخص ده مش عضو نشط في الشركة","record not found":"السجل ده مش موجود","annual leave days must be 0-365":"رصيد الإجازة السنوية لازم يكون رقم من 0 لحد 365 يوم","cannot change own leave entitlement":"محدش يقدر يعدل رصيد إجازته بنفسه","manager can set leave entitlement of own branch employees only":"المدير يقدر يعدل رصيد إجازة موظفين فرعه بس","leave entitlement applies to managers and employees only":"رصيد الإجازة للمديرين والموظفين بس","company not found":"الشركة دي مش موجودة","branch coordinates must be together":"اكتب خط العرض وخط الطول مع بعض، أو سيبهم فاضيين","invalid branch coordinates":"الإحداثيات دي مش صح","month closed":"الشهر ده مقفول، التعديل يكون بتصحيح مرتب","annual leave balance exhausted":"رصيد الإجازة السنوية خلص، الموافقة واقفة لحد ما الرصيد يتعدل","payroll cycle not finished":"الشهر لسه مخلصش، القفل من يوم 26","invalid requested time":"وقت الطلب مش صح","evening shift has no overtime":"الشيفت المسائي مفيهوش أوفرتايم","cannot reset own password here":"باسوردك انت بتغيره من حسابك بالباسورد الحالي","manager can reset password of own branch employees only":"المدير يقدر يغير باسورد موظفين فرعه بس","password reset applies to managers and employees only":"تغيير الباسورد للمديرين والموظفين بس","password reset requires backend":"تغيير باسورد الموظف لازم يتم من الخادم، حاول تاني","employee auth account not found":"حساب دخول الموظف ده مش موجود"};throw new Error(AR[j.error]||j.error||("backend "+res.status));}
  return j.result;
 }
 if(!window.firebase?.functions) throw new Error("backend not configured");
 const fn=firebase.app().functions("europe-west1").httpsCallable(name);
 const r=await fn(data); return r.data;
}
function requireCompany(){if(window.WORKORA_USE_BACKEND&&!(myProfile&&myProfile.companyId))throw new Error(ownerT("الحساب ده مش مربوط بشركة، كلم المالك يربط الحساب الأول","Account is not linked to a company; ask the owner to link it first"));return true;}
// workora62 helpers
function myBranch(){return (cache.branches||[]).find(b=>b.id===(myProfile&&myProfile.branchId))||null;}
function branchHasLocation(b){return !!(b&&b.location&&b.location.lat!=null&&b.location.lng!=null);}
function workLoc(){const b=myBranch();if(b&&branchHasLocation(b))return{lat:b.location.lat,lng:b.location.lng,radius:b.location.radius||50,placeName:b.name};if(myProfile&&myProfile.branchId)return null;return settings&&settings.lat!=null?settings:null;} // workora64 branch without location: no settings fallback (rules deny self attendance there)
async function branchRecordCall(payload){requireCompany();if(!window.WORKORA_USE_BACKEND)throw new Error(ownerT("العملية دي لازم تتم من الخادم","This operation requires the backend"));return callBackend("workoraBranchRecord",{companyId:myProfile.companyId,...payload});}
function confirmDeleteRecord(){return confirm(ownerT("متأكد إنك عايز تمسح السجل ده؟ الحذف هيتسجل في سجل التدقيق.","Delete this record? The deletion is audited."));}
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// ---------- اللغات: عامية مصرية / فصحى / English ----------
const LANGS={eg:{label:"العامية المصرية",locale:"ar-EG",dir:"rtl"},msa:{label:"العربية الفصحى",locale:"ar",dir:"rtl"},en:{label:"English",locale:"en-GB",dir:"ltr"}};
let lang=localStorage.getItem("attendance-lang");
if(!LANGS[lang])lang="eg";
// WORKORA theme (staging redesign): light/dark, device-local only
function workoraTheme(){return document.documentElement.dataset.theme==="dark"?"dark":"light";}
function toggleWorkoraTheme(){const n=workoraTheme()==="dark"?"light":"dark";document.documentElement.dataset.theme=n;try{localStorage.setItem("workora-theme",n);}catch(e){}const b=document.querySelectorAll("[data-theme-toggle]");b.forEach(x=>{x.innerHTML=n==="dark"?ICONS.sun:ICONS.moon;x.setAttribute("aria-pressed",n==="dark"?"true":"false");x.title=n==="dark"?"Light":"Dark";});}
const ICONS={gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z"/></svg>',moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',eyeOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9.9 4.2A9.8 9.8 0 0 1 12 4c6.5 0 10 8 10 8a13.2 13.2 0 0 1-3.1 3.9M6.6 6.6A13.3 13.3 0 0 0 2 12s3.5 8 10 8c1.5 0 2.9-.4 4.1-1M3 3l18 18"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',inbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z"/></svg>',leave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="m9 16 2 2 4-4"/></svg>',wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',more:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.7 18.3-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-2.7z"/><path d="M12 9v4M12 17h.01"/></svg>',bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',bellOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.7 3A6 6 0 0 1 18 8c0 2 .5 3.7 1.1 5M6.3 6.3C6.1 7 6 7.5 6 8c0 7-3 9-3 9h14"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0M2 2l20 20"/></svg>',camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',building:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/></svg>',clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',offline:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12.6a11 11 0 0 1 14 0M8.5 16a6 6 0 0 1 7 0M2 8.8a16 16 0 0 1 4.2-2.7M22 8.8a16 16 0 0 0-9-3.6M12 20h.01M2 2l20 20"/></svg>',edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.9 2.9 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>',chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M8 17V9M13 17V5M18 17v-7"/></svg>',user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'};
function icon(n,c){return `<span class="ic ${c||""}" aria-hidden="true">${ICONS[n]||""}</span>`;}
const TAB_ICONS={archive:"inbox",branches:"building",home:"home",employees:"users",schedule:"calendar",requests:"inbox",leaves:"leave",payroll:"wallet",map:"map",chat:"chat",settings:"gear",mydata:"user",month:"chart",myrequests:"inbox"};
function escHtmlEarly(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function cachedCompanyName(username){try{return localStorage.getItem("workora-company-name:"+String(username||"").trim().toLowerCase())||"";}catch(e){return "";}}
function rememberCompanyName(username,name){try{if(username&&name)localStorage.setItem("workora-company-name:"+String(username).trim().toLowerCase(),String(name).slice(0,80));}catch(e){}}
const WORKORA_LOGO="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20512%20512%22%3E%3Crect%20width%3D%22512%22%20height%3D%22512%22%20rx%3D%2296%22%20fill%3D%22%23101C33%22%2F%3E%3Cpolyline%20points%3D%2292%2C143%20164%2C369%20256%2C205%20348%2C369%20420%2C143%22%20fill%3D%22none%22%20stroke%3D%22%23FFFFFF%22%20stroke-width%3D%2244%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpolyline%20points%3D%22164%2C369%20256%2C205%20348%2C369%22%20fill%3D%22none%22%20stroke%3D%22%232563EB%22%20stroke-width%3D%2244%22%20stroke-linejoin%3D%22round%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"; // workora66 inline logo: mirror deploys copy code only, logo.svg 404 there
function brandHTML(companyName){const name=String(companyName||"").trim()||"WORKORA";return `<div class="brandmark" dir="ltr"><img class="applogo" src="${WORKORA_LOGO}" alt="WORKORA"><div class="wordmark" id="brandWordmark" dir="auto">${escHtmlEarly(name)}</div><div class="tagline">People. Operations. One Platform.</div></div>`;} // workora62 company name on login loading, same style, WORKORA fallback

const STR={
eg:{appTitle:"WORKORA",loading:"بيحمّل التطبيق…",currency:"ج",minutes:"دقيقة",hours:"ساعة",durHour1:"ساعة",durHour2:"ساعتين",durHours:"ساعات",durMin1:"دقيقة",durMin2:"دقيقتين",durMins:"دقايق",durAnd:"و",seconds:"ثانية",meter:"متر",
shiftMorning:"صباحي 11 – 9",shiftEvening:"مسائي 4 – 2",days:["الأحد","الاتنين","التلات","الأربع","الخميس","الجمعة","السبت"],
presentDays:"أيام حضور",absentDays:"أيام غياب",leaveDays:"أيام إجازة",weeklyLeaveDays:"إجازة أسبوعية",lateTimes:"مرات تأخير",totalDeducted:"إجمالي خ. تأخير",netSalary:"صافي المرتب",
base:"الأساسي",absenceDed:"خصم غياب",lateEarlyDed:"خصم تأخير/انصراف بدري",overtime:"إضافي",advances:"سلف",totalAdvances:"إجمالي السلف",advanceLimit:"حد السلف (25% من المرتب)",advanceRemaining:"الباقي في حد السلف",advanceOverWarn:" السلفة دي ({amount}) أكبر من الباقي في حد السلف ({remaining}). حد السلف 25% من المرتب = {limit}، واللي اتاخد الشهر ده {taken}. تضيفها برضو؟",penalties:"جزاءات",bonuses:"مكافآت",
setupNeeded:"التطبيق لسه محتاج يتربط بـ Firebase. افتح ملف <b>config.js</b> والصق بيانات مشروعك، وبعدين انشر من جديد. الخطوات بالتفصيل في ملف README.",
loginSub:"سجل دخولك باليوزر نيم والباسورد",setupSub:"أول مرة تفتح التطبيق: اعمل حساب المدير (الماستر) وابدأ ظبط موقع الشغل والموظفين",
yourNameManager:"اسمك (المدير)",username:"اسم المستخدم",password:"الباسورد",login:"دخول",createManager:"اعمل حساب المدير وادخل",
errUserPass:"اكتب اسم المستخدم وباسورد 6 حروف أو أكتر",errYourName:"اكتب اسمك",
errWrongCred:"اسم المستخدم أو الباسورد غلط",errUserTaken:"اسم المستخدم ده مستخدم قبل كده",errWeakPass:"الباسورد ضعيف، خليه 6 حروف أو أكتر",errGeneric:"حصلت مشكلة، حاول تاني",errNetwork:"مفيش اتصال بالإنترنت أو الاتصال ضعيف. اتأكد من النت وحاول تاني.",errTooMany:"محاولات كتير، استنى شوية وحاول تاني.",errDisabled:"الحساب ده موقوف، كلم المدير.",showPass:"إظهار كلمة المرور",hidePass:"إخفاء كلمة المرور",signingIn:"بيسجل الدخول…",creatingManager:"بيعمل حساب المدير…",setupBadge:"إعداد أول مرة — حساب المدير",loginBadge:"تسجيل دخول",
tabMore:"المزيد",weeklyAttendance:"حضور آخر 7 أيام",ofTeam:"من الفريق",tabMore:"المزيد",weeklyAttendance:"حضور آخر 7 أيام",ofTeam:"من الفريق",tabHome:"الرئيسية",tabEmployees:"الموظفين",tabRequests:"الطلبات",tabLeaves:"الإجازات",tabPayroll:"المرتبات",tabMap:"الخريطة",tabSettings:"الإعدادات",langLabel:"لغة التطبيق",accountSettings:"حسابي",profilePhoto:"صورتي",choosePhoto:" اختار صورة",changePhoto:" غيّر الصورة",removePhoto:"امسح الصورة",photoSaved:"اتحفظت الصورة ",photoRemoved:"اتمسحت الصورة",photoInvalid:"اختار صورة صحيحة",photoTooBig:"الصورة كبيرة أوي، اختار صورة أصغر",photoNote:"الصورة بتتصغر تلقائياً قبل الحفظ.",employeePhoto:"صورة الموظف",displayName:"الاسم",employeeCode:"كود الموظف",usernameLockedNote:" اسم المستخدم مربوط بكود الموظف ومينفعش يتغير",currentPassword:"الباسورد الحالي",newPassword:"الباسورد الجديد",confirmPassword:"أكد الباسورد الجديد",changePassword:"غيّر الباسورد",saveName:"احفظ الاسم",nameSaved:"اتحفظ الاسم",passChanged:"اتغير الباسورد",errNameEmpty:"اكتب الاسم",errPassFields:"اكتب الباسورد الحالي والجديد (6 حروف أو أكتر)",errPassMismatch:"الباسورد الجديد وتأكيده مش زي بعض",errCurrentPass:"الباسورد الحالي غلط",codeOptional:"كود الموظف (اختياري، لو سيبته فاضي هيبقى اليوزر نيم)",tabSchedule:"الجدول",tabMySchedule:"جدولي",weekSchedule:"جدول الأسبوع",myWeekSchedule:"جدول أسبوعي",shiftMorningShort:"صباحي",shiftEveningShort:"مسائي",offShort:"أوف",prevWeek:"الأسبوع اللي فات",thisWeek:"الأسبوع ده",nextWeek:"الأسبوع الجاي",copyNextWeek:"انسخ الجدول للأسبوع الجاي",saveWeekSchedule:"احفظ جدول الأسبوع كله",scheduleSaved:"اتحفظ الجدول",scheduleNote:"يوم الأوف والشيفت بيتحددوا من هنا لكل أسبوع. لو مفيش جدول لأسبوع، التطبيق بيستخدم النمط الافتراضي (صباحي والجمعة أوف، أو النمط القديم للموظفين القدام) لحد ما تحط جدول.",schedTapNote:"دوس على الخلية للتبديل بين O وC وOFF، وبعدين احفظ الجدول كله.",todayShift:"شيفت النهاردة",noScheduleYet:"لسه مفيش جدول محطوط، ده النمط الافتراضي",tabMonth:"شهري",tabMyData:"بياناتي",tabMyRequests:"طلباتي",
hello:"أهلاً",manager:"المدير",employee:"موظف",logout:"خروج",
todayAttendance:"حضور النهاردة",dayOff:"يوم أوف",leave:"إجازة",weeklyLeave:"إجازة أسبوعية",checkedOutAt:"انصرف",presentSince:"حاضر من",notArrived:"لسه مجاش",missedCheckoutYesterday:"نسي انصراف امبارح",
noEmployeesYet:"لسه مفيش موظفين، ضيفهم من تبويب الموظفين.",pendingRequests:"طلبات إذن مستنية",youHavePending:"عندك {n} طلب مستني قرارك.",seeRequests:"شوف الطلبات",noPending:"مفيش طلبات مستنية.",
enableNotif:"فعّل التنبيهات",notifOn:" التنبيهات شغالة",notifOff:" التنبيهات مقفولة — دوس للتفعيل",notifDisabled:"اتقفلت التنبيهات",notifNote:"فعّلها مرة واحدة بس وهتفضل شغالة كل ما تفتح التطبيق. التنبيه بيشتغل طول ما التطبيق مفتوح أو في الخلفية، ولو مقفول خالص اللي وصلك هيظهر أول ما تفتحه.",shiftReminderTitle:" شيفتك بعد نص ساعة",shiftReminderBody:"{shift} بيبدأ الساعة {time}، جهز نفسك ومتتأخرش",nextShiftInfo:"شيفتك الجاي: {shift} يوم {day} الساعة {time}، وهنفكرك قبلها بنص ساعة.",reminderNote:"تنبيه الشيفت بيشتغل والتطبيق مفتوح أو في الخلفية، ولو فتحته في وقت التنبيه هيظهرلك. لو التطبيق مقفول خالص مش هيوصل تنبيه موبايل، دي حدود نسخة الويب.",
offDayIs:"يوم الأوف",checkedOutMsg:"انصرفت الساعة",presentMsg:"حاضر من الساعة",notCheckedIn:"لسه مسجلتش حضور النهاردة",
checkIn:" سجل حضور",checkOut:"سجل انصراف",checkInOnlyWithin:"الحضور بيتنفذ بس وانت جوه نطاق {r} متر من {place}",workplace:"الشغل",managerNoLocation:"المدير لسه مظبطش موقع الشغل",
sendMyLocation:"ابعت موقعي الحالي للمدير",requestPermission:"اطلب إذن",reqType:"نوع الإذن",reqLate:"تأخير",reqEarly:"انصراف بدري",reqLeave:"يوم إجازة",
date:"التاريخ",reqReason:"سبب الإذن",writeReason:"اكتب السبب",sendRequest:"ابعت الطلب",locationSent:"اتبعت موقعك للمدير",writeReqReason:"اكتب سبب الإذن",requestSent:"اتبعت الطلب للمدير",
notifUnsupported:"المتصفح ده مش بيدعم التنبيهات",notifEnabled:"التنبيهات اتفعلت",notifAllow:"لازم تسمح بالتنبيهات من إعدادات المتصفح",
noGeo:"الجهاز مش بيدعم تحديد الموقع",allowLocation:"لازم تسمح للتطبيق يعرف موقعك عشان تسجل حضور",
tooFar:"انت على بعد {d} متر من الشغل، والحضور بيتنفذ بس جوه {r} متر",checkInDone:"اتسجل حضورك، يومك سعيد",checkOutDone:"اتسجل انصرافك، مع السلامة",offlineSaved:"اتسجل على الموبايل، هيترفع أول ما النت يرجع",offlinePending:"مستني الرفع",offlineBadge:"أوفلاين",offlineDetail:"اتسجل {rec} واترفع {up} · على بعد {d} متر",offlineSyncDone:"اترفع التسجيل الأوفلاين",offlineAlready:"التسجيل محفوظ على الموبايل ومستني النت",offlineUploadNow:"ارفع دلوقتي",offlineSyncError:"الرفع فشل، هنحاول تاني تلقائياً",offlineSyncing:"جاري الرفع...",
addEmployee:"ضيف موظف",editEmployeeBtn:"تعديل موظف",addEmployeeBtn:"إضافة موظف",backToEmployees:"رجوع للموظفين",editEmployeesTitle:"تعديل موظف",chooseEmployee:"اختار الموظف",selectEmployee:"— اختار موظف —",employeeData:"بيانات الموظف",tapEmployeeDetails:"دوس على الموظف عشان تشوف تفاصيل شهره",shiftFromSchedule:"الشيفت ويوم الأوف بيتحددوا من جدول الأسبوع (O صباحي / C مسائي / OFF أوف).",name:"الاسم",jobTitle:"الوظيفة",monthlySalary:"المرتب الشهري",shift:"الشيفت",team:"الفريق",monthDetails:"تفاصيل الشهر",editEmployee:" عدّل بياناته",saveEdit:"احفظ التعديل",empEdited:"اتحفظ تعديل {name} ",errEditFields:"اكتب الاسم ومرتب صح",empActive:"الموظف شغال (شيل العلامة لو وقف)",manualCheck:"سجل حضور يدوي",noEmployees:"لسه مفيش موظفين.",
errEmpFields:"اكتب الاسم واسم المستخدم وباسورد 6 حروف أو أكتر",empAdded:"اتضاف {name}، اديله اليوزر والباسورد ولينك التطبيق",monthWord:"شهر",
manualInDone:"اتسجل حضور {name} يدوي",manualOutDone:"اتسجل انصراف {name} يدوي",alreadyDone:"{name} سجل حضور وانصراف خلاص النهاردة",
reqLateLabel:"إذن تأخير",reqEarlyLabel:"إذن انصراف بدري",reqLeaveLabel:"طلب يوم إجازة",statusPending:"مستني",statusApproved:"مقبول",statusRejected:"مرفوض",
reason:"السبب",managerComment:"تعليق المدير",yourComment:"تعليقك (اختياري)",commentPlaceholder:"سبب القبول أو الرفض",approve:"اقبل",reject:"ارفض",
permissionRequests:"طلبات الإذن",noRequestsYet:"مفيش طلبات لسه.",approvedMsg:"اتقبل الطلب",rejectedMsg:"اترفض الطلب",
myRequests:"طلباتي",noMyRequests:"لسه مبعتش طلبات. ابعت من الرئيسية.",myMonth:"شهري",
payRulesNote:"اليوم = المرتب ÷ {divisor}، التأخير بالدقيقة بعد {grace} دقايق سماح، الإضافي للشيفت الصباحي بس ×{ot} وبيتحسب بعد معاد نهاية الشيفت الأساسي بساعات كاملة بس: أقل من ساعة بعد الشيفت مفيش إضافي، وساعة = ساعة إضافي، وساعتين = ساعتين، ومفيش نص ولا ربع ساعة.",
addLeaveFor:"ضيف يوم إجازة لموظف",type:"النوع",leaveAnnual:"سنوية",leaveCasual:"عارضة",leaveSick:"مرضية",leaveUnpaid:"بدون مرتب",leaveWeekly:"أسبوعية (من غير خصم)",noteOptional:"ملاحظة (اختياري)",addLeave:"ضيف الإجازة",
monthLeaves:"إجازات الشهر",delete:"امسح",noMonthLeaves:"مفيش إجازات الشهر ده.",addEmployeesFirst:"ضيف موظفين الأول",leaveAdded:"اتضافت الإجازة",
payrollOf:"مرتبات",colEmployee:"الموظف",colPresent:"حضور",colAbsent:"غياب",colDeducted:"مخصوم",colNet:"الصافي",teamNetTotal:"إجمالي صافي الفريق",
downloadExcel:"نزّل تقرير الشهر Excel",adjTitle:"سلفة / مكافأة / جزاء / غياب",adjAdvance:"سلفة",adjBonus:"مكافأة",adjPenalty:"جزاء",adjAbsence:"غياب (خصم ٣ أيام)",amount:"المبلغ",add:"ضيف",thisMonthItems:"بتوع الشهر ده",
noThisMonth:"مفيش حاجة الشهر ده.",errChooseAmount:"اختار الموظف واكتب المبلغ",adjAdded:"اتضافت وهتأثر على صافي الشهر",
csvHead:["الموظف","الوظيفة","الأساسي","حضور","غياب","إجازات","إجازة أسبوعية","مرات تأخير","مدة التأخير","خصم غياب","خصم تأخير","خصم انصراف بدري بإذن","خصم انصراف بدري من غير إذن","إضافي","مناسبات رسمية ×2 (أيام)","قيمة المناسبات ×2","إجمالي السلف","حد السلف","باقي حد السلف","جزاءات","مكافآت","إجمالي خ. تأخير","الصافي"],csvFile:"تقرير-المرتبات-",
teamMap:"خريطة الفريق",mapNote:"التتبع اللحظي شغال في أوقات العمل بس، وبيقف في الإجازة ويوم الأوف وبعد الانصراف. الشرط: تطبيق الموظف يكون مفتوح على موبايله وسماح الموقع شغال، لأن صفحة الويب متقدرش تتتبع والتطبيق مقفول.",
liveNow:" مباشر",presentCount:"حاضر دلوقتي: {n} من {total}",checkedInBadge:" حاضر",checkedOutBadge:"انصرف",mapLegendWork:"موقع الشغل ونطاق الحضور",mapLegendPresent:"حاضر",mapLegendOther:"لسه محضرش / مش مباشر",mapLegendInside:"حاضر جوه الشغل",mapLegendOutside:"حاضر بره الشغل",mapLegendNotArrived:"لسه مجاش",mapLegendOffLeave:"أوف / إجازة",backToWork:" ارجع لموقع الشغل",tapToCenter:"دوس على الموظف عشان الخريطة تقرب عليه",noWorkLocationMap:"لسه موقع الشغل مش متظبط من الإعدادات",mapLoadFail:"الخريطة معرفتش تحمل، افتح موقع الشغل في جوجل مابس",distanceFromWork:"على بعد {d} متر من الشغل",lastUpdateAgo:"آخر تحديث من {ago}",openInMaps:"افتح في جوجل مابس",noLocationYet:"لسه مبعتش موقع",
workLocation:"موقع الشغل",placeName:"اسم المكان",placePlaceholder:"مثال: فرع مدينة 15 مايو",mapsLink:"لينك المكان من جوجل مابس",mapsLinkPlaceholder:"الصق اللينك الطويل هنا",
extractFromLink:"استخرج الموقع من اللينك",shortLinkNote:"لو اللينك قصير (maps.app.goo.gl) افتحه الأول في المتصفح وانسخ اللينك الطويل اللي هيظهر، أو دوس مطولاً على المكان في جوجل مابس وانسخ الإحداثيات والصقها هنا.",
useMyLocation:" استخدم موقعي الحالي كموقع الشغل",latitude:"خط العرض (Latitude)",longitude:"خط الطول (Longitude)",radiusLabel:"نطاق الحضور (متر حوالين الموقع)",
salaryRules:"قواعد المرتب والخصم",graceLabel:"دقايق السماح",divisorLabel:"المرتب ÷ كام يوم",overtimeLabel:"الإضافي × كام",saveSettings:"احفظ الإعدادات",
extractFail:"معرفتش أطلع إحداثيات من اللينك ده. افتح اللينك وانسخ اللينك الطويل، أو الصق الإحداثيات نفسها",extractDone:"اتستخرج الموقع، دوس احفظ الإعدادات",
myLocationTaken:"اتاخد موقعك الحالي، دوس احفظ الإعدادات",setLocationFirst:"حط موقع الشغل الأول بلينك جوجل مابس أو موقعك الحالي",settingsSaved:"اتحفظت الإعدادات",
trackLeave:"إجازة أو يوم أوف — التتبع واقف",trackCheckedIn:"مسجل حضور — التتبع شغال",trackCheckedOut:"انصرفت — التتبع واقف",trackInShift:"في وقت الشيفت — التتبع شغال",trackOutside:"بره أوقات العمل — التتبع واقف",
newRequestNotif:"طلب إذن جديد",newRequestBody:"{name} طلب {type} يوم {date}",yourRequestStatus:"طلبك {status}",openAppDetails:"افتح التطبيق شوف التفاصيل",permissionWord:"إذن",reqCheckoutAwayLabel:"إذن انصراف من بره الشغل",checkoutAwayReason:"طلب انصراف من على بعد {d} متر من الشغل (النطاق {r} متر)",checkoutAwaySent:"انت بره نطاق الشغل، فاتبعت إذن انصراف للمدير. الانصراف هيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم لو وافق.",checkoutAwayPending:"إذن الانصراف مستني قرار المدير، ولو وافق الانصراف هيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم",checkoutAwayAlreadyPending:"إذن الانصراف اتبعت خلاص ومستني قرار المدير",checkoutAwayDetails:"طلب الانصراف الساعة {time} من على بعد {d} متر من الشغل، ولو اتقبل الانصراف هيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم",checkoutRuleNote:"الانصراف من جوه نطاق الشغل بس. لو الموظف بره النطاق وداس انصراف، بيتبعت إذن انصراف للمدير، ولو وافق الانصراف بيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم. الإضافي للشيفت الصباحي بس (المسائي مفيهوش أوفر تايم): بعد معاد نهاية الشيفت الأساسي بيتحسب ساعات كاملة بس، أقل من ساعة بعد الشيفت مفيش إضافي، وساعة = ساعة إضافي. الصباحي ١١ ل٩ وطلب الأوفرتايم الساعة ١٠، والمسائي ٤ ل٢ وملهوش أوفرتايم، وكل الشيفتات آخرها ٢ بعد نص الليل بانصراف تلقائي.",tabChat:"الشات",chatTitle:" شات الفريق",chatPlaceholder:"اكتب رسالة للفريق…",chatSend:"ابعت",chatEmpty:"لسه مفيش رسايل. ابعت أول رسالة للفريق ",chatTooLong:"الرسالة طويلة، آخرها 500 حرف",chatDelete:"امسح الرسالة",youWord:"انت",reqEarlyCheckoutLabel:"إذن انصراف بدري",earlyCheckoutReason:"طلب انصراف بدري {dur} قبل معاد الشيفت",earlyCheckoutSent:"ده انصراف بدري {dur}، فاتبعت إذن للمدير. الانصراف هيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم لو وافق.",earlyCheckoutPending:"إذن الانصراف البدري مستني قرار المدير، ولو وافق الانصراف هيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم",earlyCheckoutAlreadyPending:"إذن الانصراف اتبعت خلاص ومستني قرار المدير",earlyCheckoutDetails:"طلب الانصراف الساعة {time}، بدري {dur} عن معاد الشيفت ({end})",approveWithPerm:" بإذن (خصم ساعة بساعة)",approveWithoutPerm:" من غير إذن (اكتب الخصم)",earlyDedAmount:"مبلغ الخصم بالجنيه",enterDedAmount:"اكتب مبلغ الخصم الأول",earlyPermDed:"خصم انصراف بدري بإذن",earlyNoPermDed:"خصم انصراف بدري من غير إذن",earlyDecisionPerm:"اتحسب بإذن: خصم ساعة بساعة",earlyDecisionNoPerm:"اتحسب من غير إذن: خصم {amt}",reqOvertimeLabel:"طلب أوفر تايم",overtimeReason:"لسه حاضر بعد معاد الشيفت ({end})، والأوفر تايم مستني موافقة المدير",overtimePending:" الأوفر تايم مستني موافقة المدير، ومش هيتحسب غير لو وافق",overtimeApproved:" الأوفر تايم اتوافق عليه وهيتحسب ساعة بساعة ونص",overtimeRejected:" الأوفر تايم اترفض، والانصراف اتسجل في معاد الشيفت",overtimeDetails:"لسه حاضر بعد معاد الشيفت ({shift} بيخلص {end}). الموافقة: الإضافي يتحسب. الرفض: الانصراف يتسجل {end} ومفيش إضافي.",overtimeSent:"اتبعت طلب أوفر تايم للمدير، والإضافي مش هيتحسب غير بموافقته",chatNote:"جروب واحد للمدير وكل الموظفين. الرسايل بتوصل لحظياً، والتنبيه بيشتغل طول ما التطبيق مفتوح."},
msa:{appTitle:"WORKORA",loading:"جارٍ تحميل التطبيق…",currency:"جنيه",minutes:"دقيقة",hours:"ساعة",durHour1:"ساعة",durHour2:"ساعتان",durHours:"ساعات",durMin1:"دقيقة",durMin2:"دقيقتان",durMins:"دقائق",durAnd:"و",seconds:"ثانية",meter:"متر",
shiftMorning:"صباحية 11 – 9",shiftEvening:"مسائية 4 – 2",days:["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"],
presentDays:"أيام الحضور",absentDays:"أيام الغياب",leaveDays:"أيام الإجازة",weeklyLeaveDays:"إجازة أسبوعية",lateTimes:"مرات التأخير",totalDeducted:"إجمالي خ. تأخير",netSalary:"صافي الراتب",
base:"الأساسي",absenceDed:"خصم الغياب",lateEarlyDed:"خصم التأخير/الانصراف المبكر",overtime:"الإضافي",advances:"السلف",totalAdvances:"إجمالي السلف",advanceLimit:"حد السلف (25% من المرتب)",advanceRemaining:"المتبقي من حد السلف",advanceOverWarn:" هذه السلفة ({amount}) أكبر من المتبقي من حد السلف ({remaining}). حد السلف 25% من المرتب = {limit}، والمأخوذ هذا الشهر {taken}. هل تضيفها رغم ذلك؟",penalties:"الجزاءات",bonuses:"المكافآت",
setupNeeded:"لا يزال التطبيق بحاجة إلى الربط بـ Firebase. افتح ملف <b>config.js</b> والصق بيانات مشروعك، ثم انشر من جديد. الخطوات بالتفصيل في ملف README.",
loginSub:"سجّل الدخول باسم المستخدم وكلمة المرور",setupSub:"أول مرة تفتح التطبيق: أنشئ حساب المدير (الرئيسي) وابدأ ضبط موقع العمل والموظفين",
yourNameManager:"اسمك (المدير)",username:"اسم المستخدم",password:"كلمة المرور",login:"تسجيل الدخول",createManager:"أنشئ حساب المدير وادخل",
errUserPass:"اكتب اسم المستخدم وكلمة مرور من 6 أحرف أو أكثر",errYourName:"اكتب اسمك",
errWrongCred:"اسم المستخدم أو كلمة المرور غير صحيحة",errUserTaken:"اسم المستخدم هذا مستخدم من قبل",errWeakPass:"كلمة المرور ضعيفة، اجعلها 6 أحرف أو أكثر",errGeneric:"حدثت مشكلة، حاول مرة أخرى",errNetwork:"لا يوجد اتصال بالإنترنت أو الاتصال ضعيف. تحقق من الاتصال وحاول مرة أخرى.",errTooMany:"محاولات كثيرة، انتظر قليلًا وحاول مرة أخرى.",errDisabled:"هذا الحساب موقوف، تواصل مع المدير.",showPass:"إظهار كلمة المرور",hidePass:"إخفاء كلمة المرور",signingIn:"جارٍ تسجيل الدخول…",creatingManager:"جارٍ إنشاء حساب المدير…",setupBadge:"إعداد أول مرة — حساب المدير",loginBadge:"تسجيل الدخول",
tabHome:"الرئيسية",tabEmployees:"الموظفون",tabRequests:"الطلبات",tabLeaves:"الإجازات",tabPayroll:"الرواتب",tabMap:"الخريطة",tabSettings:"الإعدادات",langLabel:"لغة التطبيق",accountSettings:"حسابي",profilePhoto:"صورتي",choosePhoto:" اختر صورة",changePhoto:" تغيير الصورة",removePhoto:"حذف الصورة",photoSaved:"تم حفظ الصورة ",photoRemoved:"تم حذف الصورة",photoInvalid:"اختر صورة صحيحة",photoTooBig:"الصورة كبيرة جداً، اختر صورة أصغر",photoNote:"تُصغَّر الصورة تلقائياً قبل الحفظ.",employeePhoto:"صورة الموظف",displayName:"الاسم",employeeCode:"كود الموظف",usernameLockedNote:" اسم المستخدم مرتبط بكود الموظف ولا يمكن تغييره",currentPassword:"كلمة المرور الحالية",newPassword:"كلمة المرور الجديدة",confirmPassword:"تأكيد كلمة المرور الجديدة",changePassword:"تغيير كلمة المرور",saveName:"حفظ الاسم",nameSaved:"تم حفظ الاسم",passChanged:"تم تغيير كلمة المرور",errNameEmpty:"أدخل الاسم",errPassFields:"أدخل كلمة المرور الحالية والجديدة (6 أحرف أو أكثر)",errPassMismatch:"كلمة المرور الجديدة وتأكيدها غير متطابقين",errCurrentPass:"كلمة المرور الحالية غير صحيحة",codeOptional:"كود الموظف (اختياري، إذا تركته فارغاً سيكون اسم المستخدم)",tabSchedule:"الجدول",tabMySchedule:"جدولي",weekSchedule:"جدول الأسبوع",myWeekSchedule:"جدول أسبوعي",shiftMorningShort:"صباحية",shiftEveningShort:"مسائية",offShort:"راحة",prevWeek:"الأسبوع الماضي",thisWeek:"هذا الأسبوع",nextWeek:"الأسبوع القادم",copyNextWeek:"نسخ الجدول إلى الأسبوع القادم",saveWeekSchedule:"حفظ جدول الأسبوع كاملاً",scheduleSaved:"تم حفظ الجدول",scheduleNote:"يُحدَّد يوم الراحة والوردية من هنا لكل أسبوع. إذا لم يوجد جدول لأسبوع ما، يستخدم التطبيق النمط الافتراضي (صباحية والجمعة راحة، أو النمط القديم للموظفين القدامى) حتى تضع جدولاً.",schedTapNote:"اضغط على الخلية للتبديل بين O وC وOFF، ثم احفظ الجدول كاملاً.",todayShift:"وردية اليوم",noScheduleYet:"لا يوجد جدول بعد، هذا هو النمط الافتراضي",tabMonth:"شهري",tabMyData:"بياناتي",tabMyRequests:"طلباتي",
hello:"مرحباً",manager:"المدير",employee:"موظف",logout:"تسجيل الخروج",
todayAttendance:"حضور اليوم",dayOff:"يوم راحة",leave:"إجازة",weeklyLeave:"إجازة أسبوعية",checkedOutAt:"انصرف",presentSince:"حاضر منذ",notArrived:"لم يصل بعد",missedCheckoutYesterday:"نسي انصراف أمس",
noEmployeesYet:"لا يوجد موظفون بعد، أضفهم من تبويب الموظفين.",pendingRequests:"طلبات إذن بانتظار القرار",youHavePending:"لديك {n} طلب بانتظار قرارك.",seeRequests:"عرض الطلبات",noPending:"لا توجد طلبات بانتظار القرار.",
enableNotif:"تفعيل التنبيهات",notifOn:" التنبيهات مفعّلة",notifOff:" التنبيهات متوقفة — اضغط للتفعيل",notifDisabled:"تم إيقاف التنبيهات",notifNote:"فعّلها مرة واحدة وستظل مفعّلة عند فتح التطبيق. يعمل التنبيه طالما التطبيق مفتوح أو في الخلفية، وإذا كان مغلقاً تماماً فسيظهر ما وصلك فور فتحه.",shiftReminderTitle:" ورديتك بعد نصف ساعة",shiftReminderBody:"تبدأ الوردية {shift} في الساعة {time}، استعد ولا تتأخر",nextShiftInfo:"ورديتك القادمة: {shift} يوم {day} في الساعة {time}، وسنذكّرك قبلها بنصف ساعة.",reminderNote:"يعمل تنبيه الوردية والتطبيق مفتوح أو في الخلفية، وإذا فتحته في وقت التنبيه سيظهر لك. إذا كان التطبيق مغلقاً تماماً فلن يصل تنبيه هاتف، فهذه حدود نسخة الويب.",
offDayIs:"يوم الراحة",checkedOutMsg:"انصرفت في الساعة",presentMsg:"حاضر منذ الساعة",notCheckedIn:"لم تسجّل حضورك اليوم بعد",
checkIn:" تسجيل الحضور",checkOut:"تسجيل الانصراف",checkInOnlyWithin:"لا يُنفَّذ الحضور إلا وأنت داخل نطاق {r} متر من {place}",workplace:"مكان العمل",managerNoLocation:"لم يضبط المدير موقع العمل بعد",
sendMyLocation:"إرسال موقعي الحالي إلى المدير",requestPermission:"طلب إذن",reqType:"نوع الإذن",reqLate:"تأخير",reqEarly:"انصراف مبكر",reqLeave:"يوم إجازة",
date:"التاريخ",reqReason:"سبب الإذن",writeReason:"اكتب السبب",sendRequest:"إرسال الطلب",locationSent:"أُرسل موقعك إلى المدير",writeReqReason:"اكتب سبب الإذن",requestSent:"أُرسل الطلب إلى المدير",
notifUnsupported:"هذا المتصفح لا يدعم التنبيهات",notifEnabled:"تم تفعيل التنبيهات",notifAllow:"يجب السماح بالتنبيهات من إعدادات المتصفح",
noGeo:"الجهاز لا يدعم تحديد الموقع",allowLocation:"يجب السماح للتطبيق بمعرفة موقعك لتسجيل الحضور",
tooFar:"أنت على بعد {d} متر من مكان العمل، ولا يُنفَّذ الحضور إلا داخل {r} متر",checkInDone:"تم تسجيل حضورك، يوماً سعيداً",checkOutDone:"تم تسجيل انصرافك، مع السلامة",offlineSaved:"سُجّل على الهاتف، وسيُرفع عند عودة الإنترنت",offlinePending:"بانتظار الرفع",offlineBadge:"دون اتصال",offlineDetail:"سُجّل {rec} ورُفع {up} · على بعد {d} متر",offlineSyncDone:"رُفع التسجيل دون اتصال",offlineAlready:"التسجيل محفوظ على الهاتف وبانتظار الإنترنت",offlineUploadNow:"ارفع الآن",offlineSyncError:"فشل الرفع، سنحاول مجدداً تلقائياً",offlineSyncing:"جارٍ الرفع...",
addEmployee:"إضافة موظف",editEmployeeBtn:"تعديل موظف",addEmployeeBtn:"إضافة موظف",backToEmployees:"عودة إلى الموظفين",editEmployeesTitle:"تعديل موظف",chooseEmployee:"اختر الموظف",selectEmployee:"— اختر موظفاً من القائمة —",employeeData:"بيانات الموظف",tapEmployeeDetails:"اضغط على الموظف لعرض تفاصيل شهره",shiftFromSchedule:"تُحدَّد الوردية ويوم الراحة من جدول الأسبوع (O صباحية / C مسائية / OFF راحة).",name:"الاسم",jobTitle:"الوظيفة",monthlySalary:"الراتب الشهري",shift:"الوردية",team:"الفريق",monthDetails:"تفاصيل الشهر",editEmployee:" تعديل البيانات",saveEdit:"حفظ التعديل",empEdited:"تم حفظ تعديل {name} ",errEditFields:"أدخل الاسم وراتباً صحيحاً",empActive:"الموظف نشط (أزل العلامة إذا توقف)",manualCheck:"تسجيل حضور يدوي",noEmployees:"لا يوجد موظفون بعد.",
errEmpFields:"اكتب الاسم واسم المستخدم وكلمة مرور من 6 أحرف أو أكثر",empAdded:"أُضيف {name}، أعطه اسم المستخدم وكلمة المرور ورابط التطبيق",monthWord:"شهر",
manualInDone:"تم تسجيل حضور {name} يدوياً",manualOutDone:"تم تسجيل انصراف {name} يدوياً",alreadyDone:"{name} سجّل الحضور والانصراف بالفعل اليوم",
reqLateLabel:"إذن تأخير",reqEarlyLabel:"إذن انصراف مبكر",reqLeaveLabel:"طلب يوم إجازة",statusPending:"بانتظار القرار",statusApproved:"مقبول",statusRejected:"مرفوض",
reason:"السبب",managerComment:"تعليق المدير",yourComment:"تعليقك (اختياري)",commentPlaceholder:"سبب القبول أو الرفض",approve:"قبول",reject:"رفض",
permissionRequests:"طلبات الإذن",noRequestsYet:"لا توجد طلبات بعد.",approvedMsg:"تم قبول الطلب",rejectedMsg:"تم رفض الطلب",
myRequests:"طلباتي",noMyRequests:"لم ترسل طلبات بعد. أرسل من الرئيسية.",myMonth:"شهري",
payRulesNote:"اليوم = الراتب ÷ {divisor}، التأخير بالدقيقة بعد {grace} دقائق سماح، الإضافي للشيفت الصباحي فقط ×{ot} ويُحتسب بعد موعد نهاية الشيفت الأساسي بساعات كاملة فقط: أقل من ساعة بعد الشيفت لا إضافي، وساعة = ساعة إضافي، وساعتان = ساعتان، ولا نصف ساعة ولا ربع ساعة.",
addLeaveFor:"إضافة يوم إجازة لموظف",type:"النوع",leaveAnnual:"سنوية",leaveCasual:"عارضة",leaveSick:"مرضية",leaveUnpaid:"بدون راتب",leaveWeekly:"أسبوعية (دون خصم)",noteOptional:"ملاحظة (اختياري)",addLeave:"إضافة الإجازة",
monthLeaves:"إجازات الشهر",delete:"حذف",noMonthLeaves:"لا توجد إجازات هذا الشهر.",addEmployeesFirst:"أضف موظفين أولاً",leaveAdded:"تمت إضافة الإجازة",
payrollOf:"رواتب",colEmployee:"الموظف",colPresent:"حضور",colAbsent:"غياب",colDeducted:"المخصوم",colNet:"الصافي",teamNetTotal:"إجمالي صافي الفريق",
downloadExcel:"تنزيل تقرير الشهر Excel",adjTitle:"سلفة / مكافأة / جزاء / غياب",adjAdvance:"سلفة",adjBonus:"مكافأة",adjPenalty:"جزاء",adjAbsence:"غياب (خصم ٣ أيام)",amount:"المبلغ",add:"إضافة",thisMonthItems:"عناصر هذا الشهر",
noThisMonth:"لا يوجد شيء هذا الشهر.",errChooseAmount:"اختر الموظف واكتب المبلغ",adjAdded:"تمت الإضافة وستؤثر على صافي الشهر",
csvHead:["الموظف","الوظيفة","الأساسي","حضور","غياب","إجازات","إجازة أسبوعية","مرات التأخير","مدة التأخير","خصم الغياب","خصم التأخير","خصم الانصراف المبكر بإذن","خصم الانصراف المبكر من غير إذن","الإضافي","مناسبات رسمية ×2 (أيام)","قيمة المناسبات ×2","إجمالي السلف","حد السلف","المتبقي من حد السلف","الجزاءات","المكافآت","إجمالي خ. تأخير","الصافي"],csvFile:"تقرير-الرواتب-",
teamMap:"خريطة الفريق",mapNote:"التتبع المباشر يعمل في أوقات العمل فقط، ويتوقف في الإجازة ويوم الراحة وبعد الانصراف. الشرط: أن يكون تطبيق الموظف مفتوحاً على هاتفه والسماح بالموقع مفعّلاً، لأن صفحة الويب لا تستطيع التتبع والتطبيق مغلق.",
liveNow:" مباشر الآن",presentCount:"الحاضرون الآن: {n} من {total}",checkedInBadge:" حاضر",checkedOutBadge:"انصرف",mapLegendWork:"موقع العمل ونطاق الحضور",mapLegendPresent:"حاضر",mapLegendOther:"لم يحضر بعد / غير مباشر",mapLegendInside:"حاضر داخل العمل",mapLegendOutside:"حاضر خارج العمل",mapLegendNotArrived:"لم يصل بعد",mapLegendOffLeave:"راحة / إجازة",backToWork:" العودة إلى موقع العمل",tapToCenter:"اضغط على الموظف لتقريب الخريطة عليه",noWorkLocationMap:"لم يُضبط موقع العمل بعد من الإعدادات",mapLoadFail:"تعذر تحميل الخريطة، افتح موقع العمل في خرائط جوجل",distanceFromWork:"على بعد {d} متر من مكان العمل",lastUpdateAgo:"آخر تحديث منذ {ago}",openInMaps:"فتح في خرائط جوجل",noLocationYet:"لم يرسل موقعاً بعد",
workLocation:"موقع العمل",placeName:"اسم المكان",placePlaceholder:"مثال: فرع مدينة 15 مايو",mapsLink:"رابط المكان من خرائط جوجل",mapsLinkPlaceholder:"الصق الرابط الطويل هنا",
extractFromLink:"استخراج الموقع من الرابط",shortLinkNote:"إذا كان الرابط قصيراً (maps.app.goo.gl) افتحه أولاً في المتصفح وانسخ الرابط الطويل الذي سيظهر، أو اضغط مطولاً على المكان في خرائط جوجل وانسخ الإحداثيات والصقها هنا.",
useMyLocation:" استخدام موقعي الحالي كموقع العمل",latitude:"خط العرض (Latitude)",longitude:"خط الطول (Longitude)",radiusLabel:"نطاق الحضور (متر حول الموقع)",
salaryRules:"قواعد الراتب والخصم",graceLabel:"دقائق السماح",divisorLabel:"الراتب ÷ كم يوم",overtimeLabel:"الإضافي × كم",saveSettings:"حفظ الإعدادات",
extractFail:"تعذّر استخراج إحداثيات من هذا الرابط. افتح الرابط وانسخ الرابط الطويل، أو الصق الإحداثيات نفسها",extractDone:"تم استخراج الموقع، اضغط حفظ الإعدادات",
myLocationTaken:"تم أخذ موقعك الحالي، اضغط حفظ الإعدادات",setLocationFirst:"حدّد موقع العمل أولاً برابط خرائط جوجل أو موقعك الحالي",settingsSaved:"تم حفظ الإعدادات",
trackLeave:"إجازة أو يوم راحة — التتبع متوقف",trackCheckedIn:"مسجّل الحضور — التتبع يعمل",trackCheckedOut:"انصرفت — التتبع متوقف",trackInShift:"في وقت الوردية — التتبع يعمل",trackOutside:"خارج أوقات العمل — التتبع متوقف",
newRequestNotif:"طلب إذن جديد",newRequestBody:"{name} طلب {type} يوم {date}",yourRequestStatus:"طلبك {status}",openAppDetails:"افتح التطبيق لعرض التفاصيل",permissionWord:"إذن",reqCheckoutAwayLabel:"إذن انصراف من خارج مكان العمل",checkoutAwayReason:"طلب انصراف من على بعد {d} متر من مكان العمل (النطاق {r} متر)",checkoutAwaySent:"أنت خارج نطاق مكان العمل، فأُرسل إذن انصراف إلى المدير. سيُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي إذا وافق.",checkoutAwayPending:"إذن الانصراف بانتظار قرار المدير، وإذا وافق سيُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي",checkoutAwayAlreadyPending:"أُرسل إذن الانصراف بالفعل وهو بانتظار قرار المدير",checkoutAwayDetails:"طُلب الانصراف في الساعة {time} من على بعد {d} متر من مكان العمل، وإذا قُبل سيُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي",checkoutRuleNote:"الانصراف من داخل نطاق مكان العمل فقط. إذا كان الموظف خارج النطاق وضغط انصراف، يُرسل إذن انصراف إلى المدير، وإذا وافق يُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي. الإضافي للشيفت الصباحي فقط (لا أوفرتايم للمسائي): بعد موعد نهاية الشيفت الأساسي يُحتسب ساعات كاملة فقط، أقل من ساعة بعد الشيفت لا إضافي، وساعة = ساعة إضافي. الصباحي ١١ ل٩ وطلب الأوفرتايم الساعة ١٠، والمسائي ٤ ل٢ وملهوش أوفرتايم، وكل الشيفتات آخرها ٢ بعد نص الليل بانصراف تلقائي.",tabChat:"المحادثة",chatTitle:" محادثة الفريق",chatPlaceholder:"اكتب رسالة للفريق…",chatSend:"إرسال",chatEmpty:"لا توجد رسائل بعد. أرسل أول رسالة للفريق ",chatTooLong:"الرسالة طويلة، الحد الأقصى 500 حرف",chatDelete:"حذف الرسالة",youWord:"أنت",reqEarlyCheckoutLabel:"إذن انصراف مبكر",earlyCheckoutReason:"طلب انصراف مبكر {dur} قبل موعد الشيفت",earlyCheckoutSent:"هذا انصراف مبكر {dur}، فأُرسل إذن إلى المدير. سيُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي إذا وافق.",earlyCheckoutPending:"إذن الانصراف المبكر بانتظار قرار المدير، وإذا وافق سيُسجَّل الانصراف بموعد نهاية الشيفت الطبيعي دون عمل إضافي",earlyCheckoutAlreadyPending:"أُرسل إذن الانصراف بالفعل وهو بانتظار قرار المدير",earlyCheckoutDetails:"طُلب الانصراف في الساعة {time}، مبكراً {dur} عن موعد الشيفت ({end})",approveWithPerm:" بإذن (خصم ساعة بساعة)",approveWithoutPerm:" من غير إذن (اكتب الخصم)",earlyDedAmount:"مبلغ الخصم بالجنيه",enterDedAmount:"اكتب مبلغ الخصم أولاً",earlyPermDed:"خصم الانصراف المبكر بإذن",earlyNoPermDed:"خصم الانصراف المبكر من غير إذن",earlyDecisionPerm:"حُسب بإذن: خصم ساعة بساعة",earlyDecisionNoPerm:"حُسب من غير إذن: خصم {amt}",reqOvertimeLabel:"طلب عمل إضافي",overtimeReason:"ما زال حاضراً بعد موعد الشيفت ({end})، والعمل الإضافي بانتظار موافقة المدير",overtimePending:" العمل الإضافي بانتظار موافقة المدير، ولن يُحتسب إلا إذا وافق",overtimeApproved:" تمت الموافقة على العمل الإضافي وسيُحتسب ×1.5",overtimeRejected:" رُفض العمل الإضافي، وسُجّل الانصراف في موعد الشيفت",overtimeDetails:"ما زال حاضراً بعد موعد الشيفت ({shift} ينتهي {end}). الموافقة: يُحتسب الإضافي. الرفض: يُسجَّل الانصراف {end} ولا إضافي.",overtimeSent:"أُرسل طلب عمل إضافي إلى المدير، ولن يُحتسب إلا بموافقته",chatNote:"مجموعة واحدة للمدير وجميع الموظفين. تصل الرسائل لحظياً، ويعمل التنبيه طالما التطبيق مفتوح."},
en:{appTitle:"WORKORA",loading:"Loading the app…",currency:"EGP",minutes:"min",hours:"h",durHour1:"hour",durHour2:"hours",durHours:"hours",durMin1:"minute",durMin2:"minutes",durMins:"minutes",durAnd:"",seconds:"sec",meter:"m",
shiftMorning:"Morning 11 AM – 9 PM",shiftEvening:"Evening 4 PM – 2 AM",days:["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],
presentDays:"Days present",absentDays:"Days absent",leaveDays:"Leave days",weeklyLeaveDays:"Weekly leave",lateTimes:"Late arrivals",totalDeducted:"Total deducted",netSalary:"Net salary",
base:"Base",absenceDed:"Absence deduction",lateEarlyDed:"Late/early-leave deduction",overtime:"Overtime",advances:"Advances",totalAdvances:"Total advances",advanceLimit:"Advance limit (25% of salary)",advanceRemaining:"Remaining advance limit",advanceOverWarn:" This advance ({amount}) exceeds the remaining advance limit ({remaining}). Limit is 25% of salary = {limit}, already taken this month {taken}. Add it anyway?",penalties:"Penalties",bonuses:"Bonuses",
setupNeeded:"The app still needs to be connected to Firebase. Open <b>config.js</b>, paste your project details, then deploy again. Full steps are in the README file.",
loginSub:"Sign in with your username and password",setupSub:"First time opening the app: create the manager (master) account and start setting up the work location and employees",
yourNameManager:"Your name (manager)",username:"Username",password:"Password",login:"Sign in",createManager:"Create manager account and enter",
errUserPass:"Enter a username and a password of 6+ characters",errYourName:"Enter your name",
errWrongCred:"Wrong username or password",errUserTaken:"This username is already taken",errWeakPass:"Password is too weak; make it 6+ characters",errGeneric:"Something went wrong, try again",errNetwork:"No internet connection, or the connection is weak. Check your connection and try again.",errTooMany:"Too many attempts. Wait a little and try again.",errDisabled:"This account is disabled. Contact your manager.",showPass:"Show password",hidePass:"Hide password",signingIn:"Signing in…",creatingManager:"Creating manager account…",setupBadge:"First-time setup — manager account",loginBadge:"Sign in",
tabMore:"More",weeklyAttendance:"Attendance — last 7 days",ofTeam:"of team",tabHome:"Home",tabEmployees:"Employees",tabRequests:"Requests",tabLeaves:"Leave",tabPayroll:"Payroll",tabMap:"Map",tabSettings:"Settings",langLabel:"App language",accountSettings:"My account",profilePhoto:"My photo",choosePhoto:" Choose photo",changePhoto:" Change photo",removePhoto:"Remove photo",photoSaved:"Photo saved ",photoRemoved:"Photo removed",photoInvalid:"Choose a valid image",photoTooBig:"Image is too large — choose a smaller one",photoNote:"The photo is resized automatically before saving.",employeePhoto:"Employee photo",displayName:"Name",employeeCode:"Employee code",usernameLockedNote:" Username is tied to the employee code and cannot be changed",currentPassword:"Current password",newPassword:"New password",confirmPassword:"Confirm new password",changePassword:"Change password",saveName:"Save name",nameSaved:"Name saved",passChanged:"Password changed",errNameEmpty:"Enter your name",errPassFields:"Enter current and new password (6+ characters)",errPassMismatch:"New password and confirmation do not match",errCurrentPass:"Current password is wrong",codeOptional:"Employee code (optional — defaults to username)",tabSchedule:"Schedule",tabMySchedule:"My schedule",weekSchedule:"Weekly schedule",myWeekSchedule:"My weekly schedule",shiftMorningShort:"Morning",shiftEveningShort:"Evening",offShort:"Off",prevWeek:"Previous week",thisWeek:"This week",nextWeek:"Next week",copyNextWeek:"Copy schedule to next week",saveWeekSchedule:"Save whole week schedule",scheduleSaved:"Schedule saved",scheduleNote:"The day off and shift are set here for each week. If a week has no schedule, the app uses the default pattern (morning, Friday off — or the legacy pattern for old employees) until you set one.",schedTapNote:"Tap a cell to switch between O, C and OFF, then save the whole schedule.",todayShift:"Today's shift",noScheduleYet:"No schedule set yet — this is the default pattern",tabMonth:"My month",tabMyData:"My data",tabMyRequests:"My requests",
hello:"Hello",manager:"Manager",employee:"Employee",logout:"Sign out",
todayAttendance:"Today's attendance",dayOff:"Day off",leave:"On leave",weeklyLeave:"Weekly leave",checkedOutAt:"Checked out",presentSince:"Present since",notArrived:"Not arrived yet",missedCheckoutYesterday:"Missed yesterday's check-out",
noEmployeesYet:"No employees yet — add them from the Employees tab.",pendingRequests:"Pending permission requests",youHavePending:"You have {n} request(s) awaiting your decision.",seeRequests:"View requests",noPending:"No pending requests.",
enableNotif:"Enable notifications",notifOn:" Notifications are on",notifOff:" Notifications are off — tap to enable",notifDisabled:"Notifications turned off",notifNote:"Enable once and they stay on whenever you open the app. Notifications work while the app is open or in the background; if fully closed, whatever arrived shows when you open it.",shiftReminderTitle:" Your shift starts in 30 minutes",shiftReminderBody:"{shift} starts at {time} — get ready and don't be late",nextShiftInfo:"Your next shift: {shift} on {day} at {time}. We'll remind you 30 minutes before.",reminderNote:"The shift reminder works while the app is open or in the background, and shows if you open it during the reminder window. If the app is fully closed, no phone notification can arrive — that is a web-version limit.",
offDayIs:"Day off",checkedOutMsg:"You checked out at",presentMsg:"Present since",notCheckedIn:"You haven't checked in today yet",
checkIn:" Check in",checkOut:"Check out",checkInOnlyWithin:"Check-in only works within {r} m of {place}",workplace:"the workplace",managerNoLocation:"The manager hasn't set the work location yet",
sendMyLocation:"Send my current location to the manager",requestPermission:"Request permission",reqType:"Permission type",reqLate:"Late arrival",reqEarly:"Early leave",reqLeave:"Leave day",
date:"Date",reqReason:"Reason",writeReason:"Write the reason",sendRequest:"Send request",locationSent:"Your location was sent to the manager",writeReqReason:"Write the reason for the permission",requestSent:"Request sent to the manager",
notifUnsupported:"This browser doesn't support notifications",notifEnabled:"Notifications enabled",notifAllow:"Allow notifications in your browser settings",
noGeo:"This device doesn't support location",allowLocation:"Allow the app to access your location to check in",
tooFar:"You are {d} m from the workplace; check-in only works within {r} m",checkInDone:"Checked in — have a good day",checkOutDone:"Checked out — goodbye",offlineSaved:"Saved on your phone — will upload when internet returns",offlinePending:"Waiting to upload",offlineBadge:"Offline",offlineDetail:"Recorded {rec}, uploaded {up} · {d} m away",offlineSyncDone:"Offline record uploaded",offlineAlready:"Already saved on your phone, waiting for internet",offlineUploadNow:"Upload now",offlineSyncError:"Upload failed — will retry automatically",offlineSyncing:"Uploading...",
addEmployee:"Add employee",editEmployeeBtn:"Edit employee",addEmployeeBtn:"Add employee",backToEmployees:"Back to employees",editEmployeesTitle:"Edit employee",chooseEmployee:"Choose employee",selectEmployee:"— Select an employee —",employeeData:"Employee details",tapEmployeeDetails:"Tap an employee to see their month details",shiftFromSchedule:"Shift and day off are set in the weekly schedule (O morning / C evening / OFF).",name:"Name",jobTitle:"Job title",monthlySalary:"Monthly salary",shift:"Shift",team:"Team",monthDetails:"Month details",editEmployee:" Edit details",saveEdit:"Save changes",empEdited:"Saved changes for {name} ",errEditFields:"Enter a name and a valid salary",empActive:"Employee active (uncheck if stopped)",manualCheck:"Manual check-in",noEmployees:"No employees yet.",
errEmpFields:"Enter name, username and a password of 6+ characters",empAdded:"Added {name} — give them the username, password and app link",monthWord:"Month",
manualInDone:"Manually checked in {name}",manualOutDone:"Manually checked out {name}",alreadyDone:"{name} already checked in and out today",
reqLateLabel:"Late permission",reqEarlyLabel:"Early-leave permission",reqLeaveLabel:"Leave day request",statusPending:"Pending",statusApproved:"Approved",statusRejected:"Rejected",
reason:"Reason",managerComment:"Manager comment",yourComment:"Your comment (optional)",commentPlaceholder:"Reason for approval or rejection",approve:"Approve",reject:"Reject",
permissionRequests:"Permission requests",noRequestsYet:"No requests yet.",approvedMsg:"Request approved",rejectedMsg:"Request rejected",
myRequests:"My requests",noMyRequests:"No requests sent yet. Send one from Home.",myMonth:"My month",
payRulesNote:"Day = salary ÷ {divisor}; late minutes deducted after {grace} grace minutes; overtime for the morning shift only ×{ot}, counted in full hours after the scheduled shift end only: under 1 hour past shift end = no overtime, 1 hour = 1 overtime hour, 2 = 2 (no half or quarter hours).",
addLeaveFor:"Add a leave day for an employee",type:"Type",leaveAnnual:"Annual",leaveCasual:"Casual",leaveSick:"Sick",leaveUnpaid:"Unpaid",leaveWeekly:"Weekly (no deduction)",noteOptional:"Note (optional)",addLeave:"Add leave",
monthLeaves:"This month's leave",delete:"Delete",noMonthLeaves:"No leave this month.",addEmployeesFirst:"Add employees first",leaveAdded:"Leave added",
payrollOf:"Payroll",colEmployee:"Employee",colPresent:"Present",colAbsent:"Absent",colDeducted:"Deducted",colNet:"Net",teamNetTotal:"Team net total",
downloadExcel:"Download month report (Excel)",adjTitle:"Advance / Bonus / Penalty / Absence",adjAdvance:"Advance",adjBonus:"Bonus",adjPenalty:"Penalty",adjAbsence:"Absence (3-day deduction)",amount:"Amount",add:"Add",thisMonthItems:"This month's items",
noThisMonth:"Nothing this month.",errChooseAmount:"Choose the employee and enter the amount",adjAdded:"Added — it will affect this month's net",
csvHead:["Employee","Job title","Base","Present","Absent","Leave","Weekly leave","Late arrivals","Late duration","Absence deduction","Late deduction","Early-leave (with permission)","Early-leave (without permission)","Overtime","Official occasions x2 (days)","Official x2 amount","Total advances","Advance limit","Remaining advance limit","Penalties","Bonuses","Total deducted","Net"],csvFile:"payroll-report-",
teamMap:"Team map",mapNote:"Live tracking runs during work hours only and stops on leave, days off and after check-out. The employee's app must be open with location allowed, because a web page can't track while closed.",
liveNow:" Live now",presentCount:"Present now: {n} of {total}",checkedInBadge:" Present",checkedOutBadge:"Checked out",mapLegendWork:"Workplace & check-in radius",mapLegendPresent:"Present",mapLegendOther:"Not arrived / not live",mapLegendInside:"Checked in — inside",mapLegendOutside:"Checked in — outside",mapLegendNotArrived:"Not arrived yet",mapLegendOffLeave:"Off / leave",backToWork:" Back to workplace",tapToCenter:"Tap an employee to zoom the map to them",noWorkLocationMap:"Work location not set yet in Settings",mapLoadFail:"Map failed to load — open the workplace in Google Maps",distanceFromWork:"{d} m from the workplace",lastUpdateAgo:"last updated {ago} ago",openInMaps:"Open in Google Maps",noLocationYet:"No location sent yet",
workLocation:"Work location",placeName:"Place name",placePlaceholder:"e.g. 15 May City branch",mapsLink:"Google Maps place link",mapsLinkPlaceholder:"Paste the long link here",
extractFromLink:"Extract location from link",shortLinkNote:"If the link is short (maps.app.goo.gl), open it in the browser first and copy the long link that appears, or long-press the place in Google Maps, copy the coordinates and paste them here.",
useMyLocation:" Use my current location as the workplace",latitude:"Latitude",longitude:"Longitude",radiusLabel:"Check-in radius (metres around the location)",
salaryRules:"Salary & deduction rules",graceLabel:"Grace minutes",divisorLabel:"Salary ÷ how many days",overtimeLabel:"Overtime ×",saveSettings:"Save settings",
extractFail:"Couldn't extract coordinates from that link. Open the link and copy the long URL, or paste the coordinates themselves",extractDone:"Location extracted — press Save settings",
myLocationTaken:"Your current location was taken — press Save settings",setLocationFirst:"Set the work location first via a Google Maps link or your current location",settingsSaved:"Settings saved",
trackLeave:"Leave or day off — tracking off",trackCheckedIn:"Checked in — tracking on",trackCheckedOut:"Checked out — tracking off",trackInShift:"During shift — tracking on",trackOutside:"Outside work hours — tracking off",
newRequestNotif:"New permission request",newRequestBody:"{name} requested {type} on {date}",yourRequestStatus:"Your request: {status}",openAppDetails:"Open the app for details",permissionWord:"permission",reqCheckoutAwayLabel:"Checkout permission from outside work",checkoutAwayReason:"Checkout requested {d} m from the workplace (radius {r} m)",checkoutAwaySent:"You are outside the workplace radius, so a checkout permission was sent to the manager. If approved, checkout will be recorded at the normal shift end with no overtime.",checkoutAwayPending:"Checkout permission is awaiting the manager. If approved, checkout will be recorded at the normal shift end with no overtime",checkoutAwayAlreadyPending:"Checkout permission was already sent and is awaiting the manager",checkoutAwayDetails:"Checkout requested at {time}, {d} m from the workplace. If approved, checkout will be recorded at the normal shift end with no overtime",checkoutRuleNote:"Checkout only works inside the workplace radius. If an employee taps checkout outside it, a checkout permission goes to the manager; approval records checkout at the normal shift end with no overtime. Overtime (morning shift only; evening has none): only full hours after the scheduled shift end count — under 1 hour past shift end is no overtime, 1 hour = 1 overtime hour. Morning is 11-21 with the overtime request at 22:00, evening is 16-02 with no overtime, and every shift auto-checks-out at 02:00.",tabChat:"Chat",chatTitle:" Team chat",chatPlaceholder:"Write a message to the team…",chatSend:"Send",chatEmpty:"No messages yet. Send the first message to the team ",chatTooLong:"Message is too long — 500 characters max",chatDelete:"Delete message",youWord:"You",reqEarlyCheckoutLabel:"Early checkout permission",earlyCheckoutReason:"Early checkout requested {dur} before shift end",earlyCheckoutSent:"This is {dur} early, so a permission was sent to the manager. If approved, checkout will be recorded at the normal shift end with no overtime.",earlyCheckoutPending:"Early checkout permission is awaiting the manager. If approved, checkout will be recorded at the normal shift end with no overtime",earlyCheckoutAlreadyPending:"Checkout permission was already sent and is awaiting the manager",earlyCheckoutDetails:"Checkout requested at {time}, {dur} before shift end ({end})",approveWithPerm:" With permission (hour-for-hour)",approveWithoutPerm:" Without permission (enter deduction)",earlyDedAmount:"Deduction amount (EGP)",enterDedAmount:"Enter the deduction amount first",earlyPermDed:"Early-leave deduction (with permission)",earlyNoPermDed:"Early-leave deduction (without permission)",earlyDecisionPerm:"Counted with permission: hour-for-hour deduction",earlyDecisionNoPerm:"Counted without permission: deduction {amt}",reqOvertimeLabel:"Overtime request",overtimeReason:"Still checked in after shift end ({end}); overtime awaits manager approval",overtimePending:" Overtime is awaiting manager approval and will not count unless approved",overtimeApproved:" Overtime approved and will count at ×1.5",overtimeRejected:" Overtime rejected; checkout was recorded at shift end",overtimeDetails:"Still checked in after shift end ({shift} ends {end}). Approve: overtime counts. Reject: checkout is recorded at {end} with no overtime.",overtimeSent:"Overtime request sent to the manager; it will not count unless approved",chatNote:"One group for the manager and all employees. Messages arrive in real time; notifications work while the app is open."}
};
function t(key,vars){let s=(STR[lang]&&STR[lang][key])??STR.eg[key]??key;if(vars)for(const k in vars)s=String(s).replaceAll("{"+k+"}",vars[k]);return s;}
function locale(){return LANGS[lang].locale;}
function fmtDuration(totalMin){
 const m=Math.max(0,Math.round(totalMin||0)),h=Math.floor(m/60),r=m%60;
 const minPart=n=>lang==="en"?(n+" "+(n===1?t("durMin1"):t("durMins"))):n===1?t("durMin1"):n===2?t("durMin2"):n+" "+(n>=3&&n<=10?t("durMins"):t("durMin1"));
 if(h===0)return minPart(r);
 const hourPart=lang==="en"?(h+" "+(h===1?t("durHour1"):t("durHours"))):h===1?t("durHour1"):h===2?t("durHour2"):h+" "+(h>=3&&h<=10?t("durHours"):t("durHour1"));
 if(r===0)return hourPart;
 return hourPart+" "+(t("durAnd")?t("durAnd"):"")+minPart(r);
}
let currentScreen=null; // {kind:"setup"|"auth"|"app", managerExists}
function applyLang(){
 document.documentElement.lang=lang==="en"?"en":"ar";
 document.documentElement.dir=LANGS[lang].dir;
 document.title=t("appTitle");
}
function langOptionsHTML(){
 return `<div class="langopts">${Object.keys(LANGS).map(k=>`<button type="button" data-lang="${k}" class="${k===lang?"active":""}">${LANGS[k].label}</button>`).join("")}</div>`;
}
function bindLangOptions(root){
 (root||document).querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
}
function langSettingsCard(){
 return `<div class="card"><h2>${icon("gear")} ${t("tabSettings")}</h2><label>${t("langLabel")}</label>${langOptionsHTML()}</div>`;
}

const PHOTO_MAX_CHARS=120000;
function validPhotoData(p){return typeof p==="string"&&p.length<=PHOTO_MAX_CHARS&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p);}
function photoFor(u){
 if(!u)return null;
 if(typeof u==="object"&&validPhotoData(u.photo))return u.photo;
 const id=typeof u==="object"?u.id:u;
 const a=(cache.avatars||[]).find(x=>x.id===id||x.uid===id);
 if(a&&validPhotoData(a.photo))return a.photo;
 const usr=cache.users.find(x=>x.id===id);
 return usr&&validPhotoData(usr.photo)?usr.photo:null;
}
function initialsOf(name){return String(name||"?").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"?";}
function avatarHTML(u,cls=""){
 const name=typeof u==="object"?(u.name||""):(userName(u)||"");
 const photo=photoFor(u);
 return photo?`<img class="avatar ${cls}" src="${photo}" alt="${esc(name)}">`:`<span class="avatar avatar-fallback ${cls}" aria-hidden="true">${esc(initialsOf(name))}</span>`;
}
async function processPhotoFile(file){
 if(!file||!/^image\//.test(file.type||""))throw new Error(t("photoInvalid"));
 let bmp=null,url=null;
 try{
  if(window.createImageBitmap){try{bmp=await createImageBitmap(file,{imageOrientation:"from-image"});}catch(e){bmp=await createImageBitmap(file);}}
  else{
   url=URL.createObjectURL(file);
   bmp=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url;});
  }
  const iw=bmp.width,ih=bmp.height;if(!iw||!ih)throw new Error(t("photoInvalid"));
  for(const [size,q] of [[256,.72],[224,.68],[192,.64],[160,.6],[128,.55]]){
   const c=document.createElement("canvas");c.width=size;c.height=size;
   const ctx=c.getContext("2d");const side=Math.min(iw,ih);
   ctx.drawImage(bmp,(iw-side)/2,(ih-side)/2,side,side,0,0,size,size);
   const out=c.toDataURL("image/jpeg",q);
   if(validPhotoData(out))return out;
  }
  throw new Error(t("photoTooBig"));
 }finally{if(url)URL.revokeObjectURL(url);if(bmp&&bmp.close)bmp.close();}
}
async function savePhoto(uid,photo){
 const batch=db.batch();
 batch.update(db.collection("users").doc(uid),{photo:photo||null});
 if(photo)batch.set(db.collection("avatars").doc(uid),{uid,photo,companyId:(myProfile&&myProfile.companyId)||null,branchId:(myProfile&&myProfile.branchId)||null,updatedAt:Date.now()});
 else batch.delete(db.collection("avatars").doc(uid));
 await batch.commit();
 const usr=cache.users.find(x=>x.id===uid);if(usr)usr.photo=photo||null;
 if(myProfile&&myProfile.id===uid)myProfile.photo=photo||null;
 cache.avatars=(cache.avatars||[]).filter(x=>x.id!==uid);
 if(photo)cache.avatars.push({id:uid,uid,photo});
}
function photoControlsHTML(uid,labelKey){
 const usr=cache.users.find(x=>x.id===uid)||(myProfile&&myProfile.id===uid?myProfile:{id:uid,name:""});
 const has=!!photoFor(usr);
 return `<div class="photoedit">${avatarHTML(usr,"avatar-lg")}<div class="photoedit-main">
  <label>${t(labelKey||"profilePhoto")}</label>
  <input type="file" accept="image/*" class="hidden" data-photo-input="${uid}">
  <div class="row"><button type="button" class="secondary small" data-photo-choose="${uid}">${icon("camera")} ${has?t("changePhoto"):t("choosePhoto")}</button>
  ${has?`<button type="button" class="danger small" data-photo-remove="${uid}">${t("removePhoto")}</button>`:""}</div>
  <p class="muted">${t("photoNote")}</p></div></div>`;
}
function bindPhotoControls(){
 document.querySelectorAll("[data-photo-choose]").forEach(b=>b.onclick=()=>{
  const inp=document.querySelector(`[data-photo-input="${b.dataset.photoChoose}"]`);if(inp)inp.click();
 });
 document.querySelectorAll("[data-photo-input]").forEach(inp=>inp.onchange=async()=>{
  const file=inp.files&&inp.files[0];inp.value="";if(!file)return;
  try{const photo=await processPhotoFile(file);await savePhoto(inp.dataset.photoInput,photo);render();showMsg(t("photoSaved"),"good");}
  catch(e){showMsg(e.message||t("photoInvalid"),"err");}
 });
 document.querySelectorAll("[data-photo-remove]").forEach(b=>b.onclick=async()=>{
  b.disabled=true;
  try{await savePhoto(b.dataset.photoRemove,null);render();showMsg(t("photoRemoved"),"good");}
  catch(e){showMsg(e.message||t("errGeneric"),"err");b.disabled=false;}
 });
}
function accountSettingsCard(){
 const code=myProfile.code||myProfile.username;
 return `<div class="card"><h2>${icon("user")} ${t("accountSettings")}</h2>${photoControlsHTML(myProfile.id,"profilePhoto")}
  <label>${t("displayName")}</label><input id="accName" value="${esc(myProfile.name||"")}">
  <button class="secondary" id="saveNameBtn">${t("saveName")}</button>
  ${myProfile.role==="employee"&&myProfile.jobTitle?`<label>${t("jobTitle")}</label><input value="${esc(myProfile.jobTitle)}" readonly disabled>`:""}
  <div class="row"><div><label>${t("username")}</label><input id="accUser" value="${esc(myProfile.username||"")}" readonly disabled></div>
  <div><label>${t("employeeCode")}</label><input id="accCode" value="${esc(code)}" readonly disabled></div></div>
  <p class="muted">${t("usernameLockedNote")}</p>
  <h3>${t("changePassword")}</h3>
  <label>${t("currentPassword")}</label><input id="curPass" type="password" autocomplete="current-password">
  <label>${t("newPassword")}</label><input id="newPass" type="password" autocomplete="new-password">
  <label>${t("confirmPassword")}</label><input id="newPass2" type="password" autocomplete="new-password">
  <button id="changePassBtn">${t("changePassword")}</button>
 </div>`;
}
function bindAccountSettings(){
 bindPhotoControls();
 const sn=$("#saveNameBtn");if(!sn)return;
 sn.onclick=async()=>{
  const name=$("#accName").value.trim();
  if(!name)return showMsg(t("errNameEmpty"),"err");
  try{await db.collection("users").doc(me.uid).update({name});myProfile.name=name;showMsg(t("nameSaved"),"good");render();}
  catch(e){showMsg(e.message,"err");}
 };
 $("#changePassBtn").onclick=async()=>{
  const cur=$("#curPass").value,np=$("#newPass").value,np2=$("#newPass2").value;
  if(!cur||np.length<6)return showMsg(t("errPassFields"),"err");
  if(np!==np2)return showMsg(t("errPassMismatch"),"err");
  const btn=$("#changePassBtn");btn.disabled=true;
  try{
   const cred=firebase.auth.EmailAuthProvider.credential(auth.currentUser.email,cur);
   await auth.currentUser.reauthenticateWithCredential(cred);
   await auth.currentUser.updatePassword(np);
   $("#curPass").value="";$("#newPass").value="";$("#newPass2").value="";
   showMsg(t("passChanged"),"good");
  }catch(e){
   const c=e.code||"";
   showMsg(c.includes("wrong-password")||c.includes("invalid-credential")?t("errCurrentPass"):authError(e),"err");
  }
  btn.disabled=false;
 };
}
function setLang(k){
 if(!LANGS[k]||k===lang)return;
 lang=k;localStorage.setItem("attendance-lang",k);applyLang();
 if(!currentScreen)return;
 if(currentScreen.kind==="setup")renderSetupNeeded();
 else if(currentScreen.kind==="auth")renderAuth(currentScreen.managerExists);
 else if(currentScreen.kind==="app")render();
}
const money=n=>Math.round(n||0).toLocaleString(locale())+" "+t("currency");
const pad=n=>String(n).padStart(2,"0");
const dateKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const todayKey=()=>dateKey(new Date());
// Payroll cycle (Mahmoud 2026-12-25): the payroll month YYYY-MM runs from
// the 26th of the previous month to the 25th of YYYY-MM; it closes on the
// 25th and the next cycle starts on the 26th. monthKey() = current cycle.
function payrollCycleKey(dateStr){const[y,m,d]=(dateStr||todayKey()).split("-").map(Number);if(d<26)return y+"-"+pad(m);return m===12?(y+1)+"-01":y+"-"+pad(m+1);}
function payrollCycleRange(month){const[y,m]=month.split("-").map(Number);const start=m===1?(y-1)+"-12-26":y+"-"+pad(m-1)+"-26";const end=month+"-26";return{start,end,closeDate:month+"-25",days:Math.round((Date.parse(end)-Date.parse(start))/86400000)};}
function inPayrollCycle(dateStr,month){if(!dateStr)return false;const r=payrollCycleRange(month);return dateStr>=r.start&&dateStr<r.end;}
function adjustmentInCycle(a,month){return a.date?inPayrollCycle(a.date,month):a.month===month;} // workora62: date decides cycle (26->25), stale month tag cannot move an advance
const monthKey=()=>payrollCycleKey();
const SHIFTS={morning:{get label(){return t("shiftMorning");},start:11,end:21},evening:{get label(){return t("shiftEvening");},start:16,end:26}};
// workora77 (Mahmoud 2026-12-30): morning 11:00-21:00, overtime request
// at 22:00, approved overtime until checkout; evening 16:00-02:00 with
// no overtime. EVERY shift hard-stops at 02:00 after midnight: open
// attendance auto-checks-out at 02:00, never later.
const SHIFT_CUTOFF_HOUR=26; // 02:00 on the day after the work date
const MORNING_OVERTIME_MAX_MINUTES=300; // 21:00 -> 02:00
// Manager shifts (Mahmoud 2026-12-24): codes 2/3/4/OFF instead of O/C,
// and NO overtime for managers. Confirmed by Mahmoud 2026-12-24:
// manager shift is 9 hours, code = start hour PM (2=14:00-23:00, 3=15:00-00:00, 4=16:00-01:00).
const MANAGER_SHIFTS={"2":{label:"2",start:14,end:23},"3":{label:"3",start:15,end:24},"4":{label:"4",start:16,end:25}};
const MANAGER_SHIFT_CODES=["2","3","4","off"];
function isManagerProfile(profile){return !!profile&&(profile.role==="manager"||profile.role==="branch_manager");}
function normalizeManagerShift(k,profile){if(MANAGER_SHIFT_CODES.includes(k))return k;if(k==="evening")return "4";if(k==="morning")return "2";return MANAGER_SHIFT_CODES.includes(profile&&profile.shift)?profile.shift:(profile&&profile.shift==="evening"?"4":"2");}
const DAYS={get 0(){return t("days")[0];},get 1(){return t("days")[1];},get 2(){return t("days")[2];},get 3(){return t("days")[3];},get 4(){return t("days")[4];},get 5(){return t("days")[5];},get 6(){return t("days")[6];},map:(f)=>t("days").map(f)};
let db=null,auth=null,me=null,myProfile=null,settings=null,tab="home",lastRenderedTab=null;
let empSearch="",reqFilter="all";
function navTo(next,opts){opts=opts||{};if(next==="requests"&&isOwner())ownerPendingMode=false;if(next==="map"&&isOwner()&&!opts.branchMap)ownerMapBranchId=null;if(next===tab&&next!=="requests"&&!opts.branchMap)return;if(tab==="schedule"&&schedDirty){confirmLeaveSchedule(()=>navTo(next,opts));return;}captureUiScroll();tab=next;if(tab==="chat")enterChatScroll();if(tab==="employees")employeesPage="list";queueScrollRestore(uiScrollByTab[tab]||0);try{history.pushState({workoraTab:tab},"","#"+tab);}catch(e){}render();saveUiState();}
window.addEventListener("popstate",e=>{const next=(e.state&&e.state.workoraTab)||(location.hash||"").slice(1);if(next&&myProfile&&tabsFor().some(([k])=>k===next)){if(tab==="schedule"&&next!=="schedule"&&schedDirty){confirmLeaveSchedule(()=>{captureUiScroll();tab=next;if(tab==="chat")enterChatScroll();queueScrollRestore(uiScrollByTab[tab]||0);render();saveUiState();});const stay=document.querySelector("#guardStay");if(stay)stay.addEventListener("click",()=>{try{history.pushState({workoraTab:"schedule"},"","#schedule");}catch(e){}});return;}captureUiScroll();tab=next;if(tab==="chat")enterChatScroll();queueScrollRestore(uiScrollByTab[tab]||0);render();saveUiState();}});
let cache={users:[],attendance:[],requests:[],leaves:[],adjustments:[],locations:[],schedules:[],chatManagers:[],chatBranch:[],avatars:[],companies:[],branches:[],memberships:[],officialOccasions:[],salaryHistory:[],payrollSnapshots:[],payrollMonthControls:[],payrollAllocations:[],payrollCorrections:[]};
let ownerSelectedBranchId=null,ownerMapBranchId=null,branchModal=null,editBranchId=null,expandedBranchEmployeeId=null,ownerPresentOnly=false,payrollMonthOffset=0,ownerPendingMode=false,ownerReqManagerId=null,ownerExpandedManagerId=null,ownerEditingManagerId=null;
let chatRoom="managers",chatDrafts={managers:"",branch:""},reqDraft={type:"late",date:"",reason:"",leaveType:"annual"},seenChat=new Set(),firstChatLoad={managers:true,branch:true},chatScrollBottom=true;
let employeesPage="list",employeeDetailId=null,editDrafts={},addDraft={},editSavedMsg="",editSelectedId=null;
let schedWeekOffset=0;
let mgrSchedWeekOffset=0; // workora62: declared early so ui-state restore can set it
let archiveBranchId=null,archiveEmployeeId=null;
let schedDirty=false,schedSaveHandler=null;

// ---------- workora62: الريفريش يرجعك نفس المكان ----------
// Mahmoud 2026-12-27: refresh updates data only — same page, same
// sub-state (chat room, payroll month/branch filter, employees subpage,
// schedule week, requests filter, expanded rows, branch modal) and same
// scroll. State is keyed by uid: a different account never inherits it,
// and explicit logout clears it. Restore happens before the first render
// (splash stays up), so there is no flash to home; listeners then refresh
// the data in place and pending scroll restore re-applies as content grows.
// workora62-ui-state-start
let uiScrollByTab={},uiChatScroll={managers:null,branch:null};
// workora62: form drafts survive refresh (Mahmoud: data typed in add-branch
// modal vanished on refresh, only the place came back). Every editable
// control in #view is captured on input/change into the per-uid ui-state
// and restored after each render, keyed by page context + control id so
// edit forms for different people/branches never mix. Passwords and file
// inputs are NEVER persisted. Drafts expire after 7 days, cap 200.
let formDrafts={},schedDraft=null,mgrSchedDraft=null;
const FORM_DRAFT_TTL=7*24*3600*1000;
function formDraftContext(){return[tab,employeesPage,employeeDetailId||"",editSelectedId||"",branchModal||"",editBranchId||"",ownerEditingManagerId||"",ownerSelectedBranchId||"",archiveBranchId||"",archiveEmployeeId||"",payrollMonthOffset,schedWeekOffset,chatRoom].join("|");}
function formDraftKey(el){return el&&el.id?formDraftContext()+"#"+el.id:null;}
function isDraftableControl(el){
 if(!el||!el.id||!el.tagName)return false;
 const tag=el.tagName.toLowerCase();
 if(tag!=="input"&&tag!=="textarea"&&tag!=="select")return false;
 const type=String(el.type||"").toLowerCase();
 if(type==="password"||type==="file"||type==="hidden"||type==="submit"||type==="button")return false;
 if(/pass/i.test(el.id)||el.id.endsWith("Pass"))return false; // workora63: ePass/mgrPass/ownerPass never drafted
 if(el.disabled||el.readOnly)return false;
 return true;
}
function captureFormDraft(el){
 if(!isDraftableControl(el))return false;
 const key=formDraftKey(el);if(!key)return false;
 const type=String(el.type||"").toLowerCase();
 formDrafts[key]=(type==="checkbox"||type==="radio")
  ?{c:!!el.checked,t:Date.now()}
  :{v:String(el.value==null?"":el.value).slice(0,2000),t:Date.now()};
 const keys=Object.keys(formDrafts);
 if(keys.length>200)keys.sort((a,b)=>(formDrafts[a].t||0)-(formDrafts[b].t||0)).slice(0,keys.length-200).forEach(k=>delete formDrafts[k]);
 return true;
}
function captureAllFormDrafts(root){
 if(typeof document==="undefined"||typeof document.querySelectorAll!=="function")return;
 (root||document).querySelectorAll("#view input,#view textarea,#view select").forEach(el=>{
  if(isDraftableControl(el)&&formDrafts[formDraftKey(el)])captureFormDraft(el);
 });
}
function restoreFormDrafts(root){
 if(typeof document==="undefined")return;
 const now=Date.now();
 (root||document).querySelectorAll("#view input,#view textarea,#view select").forEach(el=>{
  if(!isDraftableControl(el))return;
  const d=formDrafts[formDraftKey(el)];
  if(!d||now-(d.t||0)>FORM_DRAFT_TTL)return;
  const type=String(el.type||"").toLowerCase();
  if(type==="checkbox"||type==="radio"){if(typeof d.c==="boolean"&&el.checked!==d.c)el.checked=d.c;}
  else if(typeof d.v==="string"&&el.value!==d.v){
   // select: only restore a value that still exists as an option
   if(el.tagName.toLowerCase()==="select"&&![...el.options].some(o=>o.value===d.v))return;
   el.value=d.v;
  }
 });
}
function clearFormDrafts(match){
 Object.keys(formDrafts).forEach(k=>{if(!match||match(k))delete formDrafts[k];});
}
function clearFormDraftIds(ids){
 const ctx=formDraftContext();
 ids.forEach(id=>delete formDrafts[ctx+"#"+id]);
}
function sanitizeFormDrafts(raw){
 const out={},now=Date.now();
 if(!raw||typeof raw!=="object")return out;
 Object.entries(raw).slice(0,300).forEach(([k,d])=>{
  if(typeof k!=="string"||k.length>400||!d||typeof d!=="object")return;
  if(/pass/i.test(k))return; // workora63: purge any stored Pass/pass draft key
  if(now-(Number(d.t)||0)>FORM_DRAFT_TTL)return;
  if(typeof d.c==="boolean")out[k]={c:d.c,t:Number(d.t)||now};
  else if(typeof d.v==="string")out[k]={v:d.v.slice(0,2000),t:Number(d.t)||now};
 });
 return out;
}
function sanitizeSchedDraft(raw){
 if(!raw||typeof raw!=="object"||typeof raw.weekStart!=="string"||!raw.cells||typeof raw.cells!=="object")return null;
 if(Date.now()-(Number(raw.t)||0)>FORM_DRAFT_TTL)return null;
 const cells={};
 Object.entries(raw.cells).slice(0,500).forEach(([k,v])=>{if(typeof v==="string"&&v.length<=10)cells[String(k).slice(0,200)]=v;});
 return Object.keys(cells).length?{weekStart:raw.weekStart,cells,t:Number(raw.t)||Date.now()}:null;
}
let uiRestoreScroll=null,uiRestoreUntil=0,uiSaveTimer=null;
function uiStateKey(uid){return "workora-ui-state:"+(uid||"");}
function uiClampNum(v,min,max,dflt){const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):dflt;}
function uiIdOrNull(v){return typeof v==="string"&&v&&v.length<=200?v:null;}
function captureUiScroll(){if(myProfile&&typeof window!=="undefined"&&uiRestoreScroll==null)uiScrollByTab[tab]=Math.max(0,Math.round(window.scrollY||0));}
function enterChatScroll(){const saved=uiChatScroll[chatRoom];chatScrollBottom=!saved||saved.bottom!==false;}
function uiStateSnapshot(){
 captureUiScroll();captureAllFormDrafts();
 const scrollByTab={};Object.entries(uiScrollByTab).forEach(([k,v])=>{scrollByTab[k]=uiClampNum(v,0,1000000,0);});
 if(uiRestoreScroll!=null)scrollByTab[tab]=uiRestoreScroll;
 return{v:1,uid:me?me.uid:null,tab,scrollByTab,
  chatRoom,chatDrafts:{managers:String(chatDrafts.managers||"").slice(0,500),branch:String(chatDrafts.branch||"").slice(0,500)},
  uiChatScroll:{managers:uiChatScroll.managers,branch:uiChatScroll.branch},
  payrollMonthOffset,ownerSelectedBranchId,ownerMapBranchId,branchModal,editBranchId,
  expandedBranchEmployeeId,ownerPresentOnly,ownerPendingMode,ownerReqManagerId,
  ownerExpandedManagerId,ownerEditingManagerId,employeesPage,employeeDetailId,
  empSearch:String(empSearch||"").slice(0,100),reqFilter,schedWeekOffset,archiveBranchId,archiveEmployeeId,
  formDrafts:sanitizeFormDrafts(formDrafts),schedDraft,mgrSchedDraft,mgrSchedWeekOffset}; // workora63: never persist Pass drafts
}
function saveUiState(){
 if(!me||!myProfile)return;
 try{localStorage.setItem(uiStateKey(me.uid),JSON.stringify(uiStateSnapshot()));}catch(e){}
}
function scheduleSaveUiState(){if(uiSaveTimer)return;uiSaveTimer=setTimeout(()=>{uiSaveTimer=null;saveUiState();},150);}
function clearUiState(uid){try{localStorage.removeItem(uiStateKey(uid));}catch(e){}}
function loadUiState(uid){
 try{const s=JSON.parse(localStorage.getItem(uiStateKey(uid))||"null");
  if(s&&s.v===1&&s.uid===uid){ // workora63: purge stored password drafts on load, write cleaned state back
   const cleaned=sanitizeFormDrafts(s.formDrafts);
   if(JSON.stringify(cleaned)!==JSON.stringify(s.formDrafts||{})){s.formDrafts=cleaned;try{localStorage.setItem(uiStateKey(uid),JSON.stringify(s));}catch(e){}}
   return s;}
  return null;}catch(e){return null;}
}
function resetUiStateDefaults(){
 tab="home";empSearch="";reqFilter="all";ownerSelectedBranchId=null;ownerMapBranchId=null;
 branchModal=null;editBranchId=null;expandedBranchEmployeeId=null;ownerPresentOnly=false;
 payrollMonthOffset=0;ownerPendingMode=false;ownerReqManagerId=null;
 ownerExpandedManagerId=null;ownerEditingManagerId=null;chatRoom="managers";
 chatDrafts={managers:"",branch:""};chatScrollBottom=true;employeesPage="list";
 employeeDetailId=null;schedWeekOffset=0;archiveBranchId=null;archiveEmployeeId=null;uiScrollByTab={};
 uiChatScroll={managers:null,branch:null};uiRestoreScroll=null;uiRestoreUntil=0;
 formDrafts={};schedDraft=null;mgrSchedDraft=null;mgrSchedWeekOffset=0;
}
function queueScrollRestore(y){uiRestoreScroll=uiClampNum(y,0,1000000,0);uiRestoreUntil=Date.now()+6000;}
function applyPendingScrollRestore(){
 if(uiRestoreScroll==null)return;
 if(Date.now()>uiRestoreUntil){uiRestoreScroll=null;return;}
 const max=Math.max(0,(document.documentElement.scrollHeight||0)-(window.innerHeight||0));
 const target=Math.min(uiRestoreScroll,max);
 window.scrollTo(0,target);
 if(target>=uiRestoreScroll-2)uiRestoreScroll=null;
}
function applyUiState(s){
 if(!s||!tabsFor().some(([k])=>k===s.tab))return false;
 tab=s.tab;
 uiScrollByTab={};if(s.scrollByTab&&typeof s.scrollByTab==="object")
  Object.entries(s.scrollByTab).forEach(([k,v])=>{uiScrollByTab[k]=uiClampNum(v,0,1000000,0);});
 chatRoom=(s.chatRoom==="branch"||s.chatRoom==="managers")?s.chatRoom:"managers";
 chatDrafts={managers:String((s.chatDrafts||{}).managers||"").slice(0,500),
  branch:String((s.chatDrafts||{}).branch||"").slice(0,500)};
 uiChatScroll={managers:null,branch:null};
 ["managers","branch"].forEach(r=>{const c=(s.uiChatScroll||{})[r];
  if(c&&typeof c==="object")uiChatScroll[r]={top:uiClampNum(c.top,0,1000000,0),bottom:c.bottom!==false};});
 enterChatScroll();
 payrollMonthOffset=Math.round(uiClampNum(s.payrollMonthOffset,-24,24,0));
 ownerSelectedBranchId=uiIdOrNull(s.ownerSelectedBranchId);
 ownerMapBranchId=uiIdOrNull(s.ownerMapBranchId);
 branchModal=(s.branchModal==="add"||s.branchModal==="edit")?s.branchModal:null;
 editBranchId=uiIdOrNull(s.editBranchId);
 expandedBranchEmployeeId=uiIdOrNull(s.expandedBranchEmployeeId);
 ownerPresentOnly=s.ownerPresentOnly===true;
 ownerPendingMode=s.ownerPendingMode===true;
 ownerReqManagerId=uiIdOrNull(s.ownerReqManagerId);
 ownerExpandedManagerId=uiIdOrNull(s.ownerExpandedManagerId);
 ownerEditingManagerId=uiIdOrNull(s.ownerEditingManagerId);
 employeesPage=["list","edit","add"].includes(s.employeesPage)?s.employeesPage:"list";
 employeeDetailId=uiIdOrNull(s.employeeDetailId);
 empSearch=String(s.empSearch||"").slice(0,100);
 reqFilter=["all","pending","approved","rejected"].includes(s.reqFilter)?s.reqFilter:"all";
 schedWeekOffset=Math.round(uiClampNum(s.schedWeekOffset,-52,52,0));
 archiveBranchId=uiIdOrNull(s.archiveBranchId);
 archiveEmployeeId=uiIdOrNull(s.archiveEmployeeId);
 formDrafts=sanitizeFormDrafts(s.formDrafts);
 schedDraft=sanitizeSchedDraft(s.schedDraft);
 mgrSchedDraft=sanitizeSchedDraft(s.mgrSchedDraft);
 mgrSchedWeekOffset=Math.round(uiClampNum(s.mgrSchedWeekOffset,-52,52,0));
 queueScrollRestore(uiScrollByTab[tab]||0);
 return true;
}
function restoreUiStateFor(uid){
 resetUiStateDefaults();
 const hashTab=(typeof location!=="undefined"?(location.hash||"").slice(1):"");
 const saved=loadUiState(uid);
 // A hash naming a different page is an explicit destination; saved
 // scroll/sub-state belong to the saved page, so do not mix them.
 if(saved&&(!hashTab||hashTab===saved.tab)&&applyUiState(saved))return true;
 if(hashTab&&tabsFor().some(([k])=>k===hashTab)){tab=hashTab;if(tab==="chat")enterChatScroll();queueScrollRestore(0);return true;}
 queueScrollRestore(0);return false;
}
// workora62-ui-state-end
try{if("scrollRestoration" in history)history.scrollRestoration="manual";}catch(e){}
window.addEventListener("scroll",()=>{if(!myProfile||uiRestoreScroll!=null)return;uiScrollByTab[tab]=Math.max(0,Math.round(window.scrollY||0));scheduleSaveUiState();},{passive:true});
["wheel","touchmove"].forEach(ev=>window.addEventListener(ev,()=>{uiRestoreScroll=null;},{passive:true}));
["input","change"].forEach(ev=>document.addEventListener(ev,e=>{
 if(!myProfile||!e.target||!e.target.closest||!e.target.closest("#view"))return;
 if(captureFormDraft(e.target))scheduleSaveUiState();
},true));
window.addEventListener("pagehide",saveUiState);
window.addEventListener("beforeunload",saveUiState);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveUiState();});
function confirmLeaveSchedule(action){
 if(!schedDirty){action();return;}
 document.querySelector("#schedGuard")?.remove();
 const o=document.createElement("div");o.id="schedGuard";o.className="guardoverlay";
 o.innerHTML=`<div class="guardcard" role="alertdialog" aria-modal="true"><h3>تعديلات الجدول لسه ما اتحفظتش</h3><p class="muted">غيّرت شيفتات في الأسبوع ده. تحفظ قبل ما تمشي، ولا تتجاهل التغييرات؟</p><button id="guardSave">احفظ وكمل</button><button class="danger" id="guardDiscard">تجاهل التغييرات</button><button class="secondary" id="guardStay">خليك هنا</button></div>`;
 document.body.appendChild(o);
 o.querySelector("#guardStay").onclick=()=>o.remove();
 o.querySelector("#guardDiscard").onclick=()=>{schedDirty=false;schedDraft=null;saveUiState();o.remove();action();};
 o.querySelector("#guardSave").onclick=async()=>{const b=o.querySelector("#guardSave");b.disabled=true;try{if(schedSaveHandler)await schedSaveHandler();schedDirty=false;o.remove();action();}catch(e){b.disabled=false;showMsg(e.message,"err");}};
}
let unsubs=[],empAttUnsub=null,empAttCutoff=null,trackTimer=null,lastSentLoc=null,seenReq=new Set(),firstReqLoad=true,backfilledCreatedAt=new Set();

function configured(){const c=window.FIREBASE_CONFIG||{};return c.apiKey&&!c.apiKey.includes("PASTE");}
function usernameToEmail(u){const n=u.trim().toLowerCase().replace(/\s+/g," ");return encodeURIComponent(n).replace(/%/g,"_")+"@attendance.local";}
function haversine(a,b,c,d){const R=6371000,t=x=>x*Math.PI/180;const x=t(c-a),y=t(d-b);const h=Math.sin(x/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
// ---------- الحضور الأوفلاين: طابور محلي يترفع أول ما النت يرجع ----------
function offlineQueueKey(){return "attendance-offline-queue:"+(me?me.uid:"device");}
function loadOfflineQueue(){try{const v=JSON.parse(localStorage.getItem(offlineQueueKey())||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}}
function saveOfflineQueue(q){try{localStorage.setItem(offlineQueueKey(),JSON.stringify(q));}catch(e){}}
function pendingOffline(date,kind){return loadOfflineQueue().find(x=>x.date===date&&(!kind||x.kind===kind))||null;}
function queueOffline(item){
 const q=loadOfflineQueue();
 if(q.some(x=>x.id===item.id))return false;
 q.push(item);saveOfflineQueue(q);return true;
}
let offlineSyncing=false,offlineSyncError="";
function withTimeout(promise,ms=12000){return Promise.race([promise,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),ms))]);}
// Firestore rules deny reading a nonexistent doc (resource==null), so a
// permission-denied pre-read means "absent" — continue to the write.
async function getDocOrAbsent(ref){
 try{return await withTimeout(ref.get({source:"server"}));}
 catch(e){if(e&&(e.code==="permission-denied"||e.code==="firestore/permission-denied"))return{exists:false,data:()=>({})};throw e;}
}
async function syncOfflineQueue(manual){
 if(!me||!db||offlineSyncing)return;
 // Suspended (membership exists, none active): keep queue untouched, never upload.
 if(myProfile&&typeof membershipAny==="function"&&membershipAny(me.uid)&&!membershipOf(me.uid))return;
 let q=loadOfflineQueue();if(!q.length)return;
 if(!navigator.onLine){if(manual)showMsg(t("offlineSaved"),"info");return;}
 offlineSyncing=true;let synced=0,firstSyncError=null;
 // workora63: per-item try/catch — one failed item stays queued and never blocks the rest.
 for(const item of [...q].sort((a,b)=>a.recordedAt-b.recordedAt)){
  try{
   const uploadedAt=Date.now();const scope={companyId:item.companyId||(myProfile&&myProfile.companyId)||null,branchId:item.branchId||(myProfile&&myProfile.branchId)||null};
   const itemCap=shiftCutoffForDate(item.date).getTime();
   if(item.kind==="in"&&item.recordedAt>=itemCap){
    // workora77: no check-in can start yesterday's shift at/after 02:00.
   }else if(item.kind==="out"&&item.recordedAt>=itemCap){
    // workora77: checkout at/after 02:00 is automatic at 02:00 — no GPS
    // permission request, no early deduction, no overtime past 02:00.
    const ref=db.collection("attendance").doc(me.uid+"_"+item.date);
    const snap=await getDocOrAbsent(ref);
    if(snap.exists&&snap.data().checkIn&&!snap.data().checkOut&&Number(snap.data().checkIn)<itemCap)
     await withTimeout(ref.set({checkOut:itemCap,autoCheckout:true,autoCheckoutAt:uploadedAt,requestedCheckoutAt:item.recordedAt,
      offlineOut:true,offlineOutRecordedAt:item.recordedAt,offlineOutUploadedAt:uploadedAt,updatedAt:uploadedAt},{merge:true}));
   }else if(item.gpsDenied){
    const ref=db.collection("requests").doc("gps_"+me.uid+"_"+item.date+"_"+item.kind+"_"+item.recordedAt);
    const snap=await getDocOrAbsent(ref);
    if(!snap.exists)await withTimeout(ref.set({uid:me.uid,...scope,type:item.kind==="in"?"attendance-in":"attendance-out",date:item.date,reason:item.reason||"GPS denied",status:"pending",managerComment:"",createdAt:uploadedAt,requestedAt:item.recordedAt,lat:null,lng:null,distance:null,gpsError:item.gpsError||"denied",attendanceId:me.uid+"_"+item.date,offline:true,gpsDenied:true,offlineUploadedAt:uploadedAt}));
   }else if(item.kind==="in"){
    const ref=db.collection("attendance").doc(me.uid+"_"+item.date);
    const snap=await getDocOrAbsent(ref);
    if(!snap.exists)
     await withTimeout(ref.set({uid:me.uid,...scope,date:item.date,checkIn:item.recordedAt,checkOut:null,manual:false,
      inLat:item.lat,inLng:item.lng,inDistance:item.distance,inAccuracy:item.accuracy||null,inGpsSuspect:!!item.gpsSuspect,inGpsSuspectReasons:item.gpsSuspectReasons||[],offlineIn:true,
      offlineInRecordedAt:item.recordedAt,offlineInUploadedAt:uploadedAt},{merge:true}));
    else if(!snap.data().checkIn) // workora63 merge-update of existing doc: no scope/date/uid
     await withTimeout(ref.set({checkIn:item.recordedAt,inLat:item.lat,inLng:item.lng,inDistance:item.distance,inAccuracy:item.accuracy||null,inGpsSuspect:!!item.gpsSuspect,inGpsSuspectReasons:item.gpsSuspectReasons||[],offlineIn:true,
      offlineInRecordedAt:item.recordedAt,offlineInUploadedAt:uploadedAt},{merge:true}));
   }else if(item.earlyMinutes>0||item.away){
    const ref=db.collection("requests").doc("offline_"+me.uid+"_"+item.date+"_out");
    const snap=await getDocOrAbsent(ref);
    if(!snap.exists)
     await withTimeout(ref.set({uid:me.uid,...scope,type:item.away?"checkout-away":"checkout-early",date:item.date,
      reason:item.reason||"",status:"pending",managerComment:"",createdAt:uploadedAt,
      requestedAt:item.recordedAt,distance:item.distance,lat:item.lat,lng:item.lng,
      accuracy:item.accuracy||null,gpsSuspect:!!item.gpsSuspect,gpsSuspectReasons:item.gpsSuspectReasons||[],earlyMinutes:item.earlyMinutes||0,shiftEnd:item.shiftEnd||null,
      attendanceId:me.uid+"_"+item.date,offline:true,offlineUploadedAt:uploadedAt}));
   }else{
    const ref=db.collection("attendance").doc(me.uid+"_"+item.date);
    const snap=await getDocOrAbsent(ref);
    if(snap.exists&&snap.data().checkIn&&!snap.data().checkOut) // workora63 checkout update: no companyId/branchId
     await withTimeout(ref.set({checkOut:cappedCheckoutAt(item.date,item.recordedAt),outLat:item.lat,outLng:item.lng,outDistance:item.distance,outAccuracy:item.accuracy||null,outGpsSuspect:!!item.gpsSuspect,outGpsSuspectReasons:item.gpsSuspectReasons||[],
      offlineOut:true,offlineOutRecordedAt:item.recordedAt,offlineOutUploadedAt:uploadedAt},{merge:true}));
    else if(!snap.exists){
     // workora63: checkout-only attendance docs are denied by rules; an
     // orphan offline checkout becomes a pending manager request instead.
     const rref=db.collection("requests").doc("offline_"+me.uid+"_"+item.date+"_out");
     const rsnap=await getDocOrAbsent(rref);
     if(!rsnap.exists)await withTimeout(rref.set({uid:me.uid,...scope,type:"attendance-out",date:item.date,
      reason:item.reason||"انصراف أوفلاين من غير سجل حضور",status:"pending",managerComment:"",createdAt:uploadedAt,
      requestedAt:item.recordedAt,distance:item.distance,lat:item.lat,lng:item.lng,accuracy:item.accuracy||null,gpsSuspect:!!item.gpsSuspect,gpsSuspectReasons:item.gpsSuspectReasons||[],
      attendanceId:me.uid+"_"+item.date,offline:true,offlineUploadedAt:uploadedAt}));
    }
   }
   q=q.filter(x=>x.id!==item.id);saveOfflineQueue(q);synced++;
  }catch(e){console.error("offline sync item",item&&item.id,e);if(!firstSyncError)firstSyncError=e;}
 }
 offlineSyncing=false;
 offlineSyncError=firstSyncError?t("offlineSyncError")+((firstSyncError&&firstSyncError.code)?" ("+firstSyncError.code+")":""):"";
 if(firstSyncError&&manual)showMsg(offlineSyncError,"err");
 if(synced){showMsg(t("offlineSyncDone"),"good");}
 if((synced||offlineSyncError)&&myProfile)render();
}
window.addEventListener("online",()=>syncOfflineQueue());
window.addEventListener("focus",()=>syncOfflineQueue());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syncOfflineQueue();});
setInterval(()=>syncOfflineQueue(),15000);
// ---------- جدول الأسبوع: الشيفت ويوم الأوف من الجدول ----------
// الأسبوع بيبدأ السبت. doc في schedules: id = uid_weekStart، وdays خريطة تاريخ -> morning/evening/off
function weekStartOf(dateStr){
 const d=new Date(dateStr+"T00:00:00");
 const diff=(d.getDay()+1)%7; // السبت=6 -> 0
 d.setDate(d.getDate()-diff);
 return dateKey(d);
}
function addDays(dateStr,n){const d=new Date(dateStr+"T00:00:00");d.setDate(d.getDate()+n);return dateKey(d);}
function weekDates(weekStart){return[0,1,2,3,4,5,6].map(i=>addDays(weekStart,i));}
function scheduleDoc(uid,dateStr){
 const ws=weekStartOf(dateStr);
 return cache.schedules.find(x=>x.uid===uid&&x.weekStart===ws&&(!myProfile||!myProfile.companyId||x.companyId===myProfile.companyId)&&(isOwner()||uid===(me&&me.uid)||!myProfile.branchId||x.branchId===myProfile.branchId))||null; // workora62 schedule isolation
}
function scheduleFor(profile,dateStr){
 const doc=scheduleDoc(profile.id,dateStr);
 if(doc&&doc.days&&doc.days[dateStr])return isManagerProfile(profile)?normalizeManagerShift(doc.days[dateStr],profile):doc.days[dateStr];
 const off=(profile.dayOff==null?5:Number(profile.dayOff));
 if(new Date(dateStr+"T00:00:00").getDay()===off)return"off";
 if(isManagerProfile(profile))return normalizeManagerShift(profile.shift,profile);
 return profile.shift==="evening"?"evening":"morning";
}
function shiftCodeLabel(profile,k){
 if(k==="off")return t("dayOff");
 const table=isManagerProfile(profile)?MANAGER_SHIFTS:SHIFTS;
 return (table[k]&&table[k].label)||String(k||"—");
}
function shiftLabelFor(profile,dateStr){return shiftCodeLabel(profile,scheduleFor(profile,dateStr));}
function shiftCutoffForDate(dateStr){
 const cutoff=new Date(dateStr+"T00:00:00");cutoff.setHours(SHIFT_CUTOFF_HOUR,0,0,0);
 return cutoff;
}
function cappedCheckoutAt(dateStr,ts){
 const t=Number(ts);if(!Number.isFinite(t))return null;
 return Math.min(t,shiftCutoffForDate(dateStr).getTime());
}
function effectiveCheckOut(att,now=Date.now()){
 if(!att||!att.date)return att&&att.checkOut?Number(att.checkOut):null;
 const cap=shiftCutoffForDate(att.date).getTime();
 if(att.checkOut)return Math.min(Number(att.checkOut),cap);
 return att.checkIn&&Number(att.checkIn)<cap&&Number(now)>=cap?cap:null;
}
function attendanceIsOpen(att,now=Date.now()){
 return !!(att&&att.checkIn&&!effectiveCheckOut(att,now));
}
function shiftWindow(profile,dateStr){
 const k=scheduleFor(profile,dateStr);
 const s=(isManagerProfile(profile)?MANAGER_SHIFTS[k]:SHIFTS[k])||SHIFTS[profile.shift]||SHIFTS.morning;const base=new Date(dateStr+"T00:00:00");
 const start=new Date(base);start.setHours(s.start,0,0,0);
 const end=new Date(base);end.setHours(s.end,0,0,0);
 return{start,end,cutoff:shiftCutoffForDate(dateStr),minutes:(s.end-s.start)*60,shift:k};
}
function workDateFor(profile,now=new Date()){
 // workora77: every shift ends by 02:00. Until 06:00 yesterday's
 // scheduled shift (morning overtime, evening, or manager) still owns
 // the work date, so a 03:06 checkout binds to yesterday and stamps
 // 02:00 instead of reading as early vs today's 21:00 morning end.
 if(now.getHours()<6){
  const d=new Date(now);d.setDate(d.getDate()-1);
  const prev=scheduleFor(profile,dateKey(d));if(prev!=="off")return dateKey(d);
 }
 return dateKey(now);
}
// workora75: early-leave minutes for a checkout at ts on work date
// dateStr. A checkout BEFORE this shift starts is spill from the
// previous (evening) shift, never early leave from this one; a
// checkout at/after shift end is 0 early (evening has no overtime,
// morning overtime is separate). Capped at the shift length.
function earlyCheckoutMinutes(profile,dateStr,ts){
 const k=scheduleFor(profile,dateStr);
 if(k!=="morning"&&k!=="evening")return 0;
 const w=shiftWindow(profile,dateStr);const t=Number(ts);
 if(!Number.isFinite(t)||t<w.start.getTime())return 0;
 return Math.min(w.minutes,Math.max(0,Math.round((w.end.getTime()-t)/60000)));
}
// workora75: display/decision early minutes recomputed from the
// request's own times, never the stored client value alone. A stored
// 1074 (03:06 vs 21:00 same calendar day) recomputes to 0 because the
// request predates that shift's start / follows the real 02:00 end.
function requestEarlyMinutes(r){
 if(!r)return 0;
 const ts=Number(r.requestedAt||r.createdAt),end=Number(r.shiftEnd);
 if(Number.isFinite(ts)&&Number.isFinite(end)&&end>0){
  if(ts>=end)return 0;
  const mins=Math.round((end-ts)/60000);
  return mins>600?0:Math.max(0,mins); // >10h cannot be early from one shift
 }
 return Math.min(600,Math.max(0,Number(r.earlyMinutes)||0));
}
function isOffDay(profile,dateStr){return scheduleFor(profile,dateStr)==="off";}
function leaveOn(uid,dateStr){return cache.leaves.find(l=>l.uid===uid&&l.date===dateStr);}
function isWeeklyLeave(lv){return !!lv&&lv.leaveType==="weekly";}
// workora62-leave-balance-start
// Annual leave balance (رصيد الإجازة السنوية): entitlement is per-person
// override (membership) -> company default -> 21 days. Used = distinct
// annual-leave dates in the calendar year (leave records + approved leave
// requests, so a booked future day already counts). Remaining may go
// negative if more annual days were recorded than the entitlement.
const DEFAULT_ANNUAL_LEAVE_DAYS=21;
function annualLeaveYear(){return todayKey().slice(0,4);}
function leaveEntitlementFor(u){
 const uid=u&&(u.id||u.uid);const m=uid?membershipAny(uid):null;const c=myCompany();
 const v=(m&&m.annualLeaveEntitlementDays!=null)?m.annualLeaveEntitlementDays
  :(u&&u.annualLeaveEntitlementDays!=null)?u.annualLeaveEntitlementDays
  :(c&&c.annualLeaveEntitlementDays!=null)?c.annualLeaveEntitlementDays:DEFAULT_ANNUAL_LEAVE_DAYS;
 const n=Number(v);return Number.isFinite(n)&&n>=0?n:DEFAULT_ANNUAL_LEAVE_DAYS;
}
function annualLeaveUsed(uid,year){
 const dates=new Set();
 (cache.leaves||[]).forEach(l=>{if(l.uid===uid&&l.leaveType==="annual"&&String(l.date||"").startsWith(year+"-"))dates.add(l.date);});
 (cache.requests||[]).forEach(r=>{if(r.uid===uid&&r.type==="leave"&&r.status==="approved"&&String(r.date||"").startsWith(year+"-"))dates.add(r.date);});
 return dates.size;
}
function leaveBalanceFor(u,year){
 year=year||annualLeaveYear();
 const entitlement=leaveEntitlementFor(u),used=annualLeaveUsed(u.id||u.uid,year);
 return{year,entitlement,used,remaining:entitlement-used};
}
function leaveBalanceHTML(u){
 const b=leaveBalanceFor(u);
 return `<div class="muted"><b>${ownerT("رصيد الإجازة السنوية","Annual leave balance")} ${b.year}:</b> ${ownerT("المستحق","Entitlement")} ${b.entitlement} · ${ownerT("المستخدم","Used")} ${b.used} · <b${b.remaining<0?' style="color:var(--danger)"':""}>${ownerT("المتبقي","Remaining")} ${b.remaining}</b> ${ownerT("يوم","days")}</div>`;
}
function leaveBalanceCardHTML(u){
 const b=leaveBalanceFor(u);
 return `<div class="card"><h2>${icon("leave")} ${ownerT("رصيد الإجازة السنوية","Annual leave balance")} — ${b.year}</h2>
  <div class="grid">
   <div class="stat"><b>${b.entitlement}</b><span>${ownerT("المستحق (يوم)","Entitlement (days)")}</span></div>
   <div class="stat"><b>${b.used}</b><span>${ownerT("المستخدم (يوم)","Used (days)")}</span></div>
   <div class="stat"><b${b.remaining<0?' style="color:var(--danger)"':""}>${b.remaining}</b><span>${ownerT("المتبقي (يوم)","Remaining (days)")}</span></div>
  </div>
  <p class="muted">${ownerT("المستخدم بيتحسب من أيام الإجازة السنوية المسجلة والمحجوزة في السنة دي.","Used counts recorded/booked annual leave days this year.")}</p></div>`;
}
// workora62-leave-balance-end
function trackingAllowed(profile,now=new Date()){
 const wd=workDateFor(profile,now);
 if(isOffDay(profile,wd)||leaveOn(profile.id,wd))return{ok:false,reason:t("trackLeave")};
 const att=cache.attendance.find(a=>a.uid===profile.id&&a.date===wd);
 if(attendanceIsOpen(att,now.getTime()))return{ok:true,reason:t("trackCheckedIn")};
 if(effectiveCheckOut(att,now.getTime()))return{ok:false,reason:t("trackCheckedOut")};
 const w=shiftWindow(profile,wd);
 if(now>=w.start&&now<=w.end)return{ok:true,reason:t("trackInShift")};
 return{ok:false,reason:t("trackOutside")};
}
// ---------- التنبيهات: التفعيل مرة واحدة ويتحفظ على الجهاز لكل مستخدم ----------
// notificationChoice = اختيار المستخدم المحفوظ، وnotificationsActive()
// بتجمعه مع إذن المتصفح الحالي. كده إعادة الفتح أو تسجيل الدخول
// ما تصفّرش الزر، ولو الإذن ممنوح أصلاً بنعتبرها مفعّلة ونحفظها.
let notificationChoice=false,notifAudioCtx=null,notifSwRegistration=null;
function notificationStorageKey(uid){return "attendance-notifications:"+(uid||"device");}
function readNotificationChoice(uid){
 try{return localStorage.getItem(notificationStorageKey(uid));}catch(e){return null;}
}
function persistNotificationChoice(uid,enabled){
 try{localStorage.setItem(notificationStorageKey(uid),enabled?"1":"0");}catch(e){}
}
function notificationPermission(){
 return ("Notification" in window)?Notification.permission:"unsupported";
}
function notificationsActive(){
 return notificationChoice&&notificationPermission()==="granted";
}
function syncNotificationState(){
 if(!me){notificationChoice=false;return false;}
 const saved=readNotificationChoice(me.uid);
 if(saved==="1")notificationChoice=true;
 else if(saved==="0")notificationChoice=false;
 else if(notificationPermission()==="granted"){
  // كان مفعّلها قبل ما يبقى فيه حفظ للاختيار: ما نطلبش منه تاني.
  notificationChoice=true;persistNotificationChoice(me.uid,true);
 }else notificationChoice=false;
 if(notificationsActive())registerNotificationWorker();
 return notificationsActive();
}
function registerNotificationWorker(){
 if(!("serviceWorker" in navigator))return Promise.resolve(null);
 if(notifSwRegistration){notifSwRegistration.update().catch(()=>{});return Promise.resolve(notifSwRegistration);}
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(!hadController)return;
  try{if(sessionStorage.getItem("workora-sw-reloaded")==="workora77")return;sessionStorage.setItem("workora-sw-reloaded","workora77");}catch(e){}
  location.reload();
 },{once:true});
 return navigator.serviceWorker.register("sw.js?v=workora77",{updateViaCache:"none"}).then(reg=>{notifSwRegistration=reg;reg.update().catch(()=>{});return reg;}).catch(()=>null);
}
function notificationButtonHTML(){
 const active=notificationsActive();
 const label=active?t("notifOn"):(notificationChoice?t("enableNotif"):t("notifOff"));
 return `<button class="secondary${active?" ok":""}" id="notifBtn" aria-pressed="${active}">${icon(active?"bell":"bellOff")} ${label}</button>`;
}
function bindNotificationButton(){
 const btn=$("#notifBtn");if(btn)btn.onclick=toggleNotifications;
}
function playNotificationSound(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!notifAudioCtx)notifAudioCtx=new AC();
  if(notifAudioCtx.state==="suspended")notifAudioCtx.resume();
  if(notifAudioCtx.state!=="running")return;
  const osc=notifAudioCtx.createOscillator(),gain=notifAudioCtx.createGain();
  osc.frequency.value=880;gain.gain.setValueAtTime(.08,notifAudioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,notifAudioCtx.currentTime+.25);
  osc.connect(gain);gain.connect(notifAudioCtx.destination);
  osc.start();osc.stop(notifAudioCtx.currentTime+.25);
 }catch(e){}
}
function notify(title,body,forceInApp){
 if(!notificationChoice&&!forceInApp)return;
 showMsg(title+(body?" — "+body:""),"info");
 if(navigator.vibrate)navigator.vibrate([200,100,200]);
 playNotificationSound();
 if(!notificationChoice||notificationPermission()!=="granted")return;
 const options={body,icon:"workora-icon-192.png",badge:"favicon-32.png",tag:"attendance-"+Date.now()};
 registerNotificationWorker().then(reg=>{
  if(reg&&reg.showNotification)return reg.showNotification(title,options);
  try{new Notification(title,options);}catch(e){}
 }).catch(()=>{try{new Notification(title,options);}catch(e){}});
}
let lastMsg=null;
function showMsg(text,kind="info"){lastMsg={text:String(text||""),kind,at:Date.now()};const m=$("#msg");if(m){m.className="msg "+kind;m.textContent=lastMsg.text;}}
function msgHTML(){return lastMsg&&Date.now()-lastMsg.at<15000?`<div id="msg" class="msg ${lastMsg.kind}">${esc(lastMsg.text)}</div>`:'<div id="msg" class="msg"></div>';}

// ---------- تنبيه قبل الشيفت بنص ساعة (للموظفين بس، المدير ملوش جدول) ----------
// بيتبنى على جدول الأسبوع: O صباحي 11، C مسائي 4، ومفيش تنبيه في
// الأوف أو الإجازة أو الإجازة الأسبوعية. بيشتغل والتطبيق مفتوح أو في
// الخلفية، ولو اتفتح جوه نافذة التنبيه (قبل الشيفت بنص ساعة لحد بدايته)
// بيظهر. التطبيق المقفول خالص مفيش تنبيه موبايل في نسخة الويب.
let shiftReminderTimer=null;
function nextShiftInfo(now=new Date()){
 if(!myProfile||myProfile.active===false)return null;
 for(let i=0;i<8;i++){
  const dk=addDays(todayKey(),i);
  const k=scheduleFor(myProfile,dk);
  if(k==="off"||leaveOn(myProfile.id,dk))continue;
  const start=new Date(dk+"T00:00:00");const shiftDef=(isManagerProfile(myProfile)?MANAGER_SHIFTS:SHIFTS)[k];if(!shiftDef)continue;start.setHours(shiftDef.start,0,0,0);
  if(start<=now)continue;
  const att=cache.attendance.find(a=>a.uid===myProfile.id&&a.date===dk);
  if(att&&att.checkIn)continue;
  return{date:dk,shift:k,start,reminderAt:new Date(start.getTime()-30*60000)};
 }
 return null;
}
function checkShiftReminder(){
 const info=nextShiftInfo();if(!info)return;
 const now=new Date();
 if(now<info.reminderAt||now>=info.start)return;
 const key="attendance-shift-reminded:"+me.uid+":"+info.date+":"+info.shift;
 try{if(localStorage.getItem(key))return;localStorage.setItem(key,"1");}catch(e){}
 notify(t("shiftReminderTitle"),t("shiftReminderBody",{shift:shiftCodeLabel(myProfile,info.shift),time:fmtTime(info.start.getTime())}),true);
}
function startShiftReminder(){
 stopShiftReminder();
 if(!myProfile)return;
 checkShiftReminder();
 shiftReminderTimer=setInterval(checkShiftReminder,20000);
}
function stopShiftReminder(){if(shiftReminderTimer)clearInterval(shiftReminderTimer);shiftReminderTimer=null;}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkShiftReminder();});


// ---------- حساب الشهر ----------
// بداية تتبع الموظف: يوم إضافته على التطبيق. اللي ملوش تاريخ إضافة
// (بيانات قديمة) يبدأ تتبعه من النهاردة، فمفيش غياب بأثر رجعي.
function trackingStartKey(profile){
 const c=profile&&profile.createdAt;
 let d=null;
 if(typeof c==="number"&&c>0)d=new Date(c);
 else if(c&&typeof c.toDate==="function")d=c.toDate();
 else if(typeof c==="string"&&c)d=new Date(c);
 return d&&!isNaN(d)?dateKey(d):todayKey();
}
// الغياب يتحسب بس في يوم مجدول فعلاً في جدول أسبوع محفوظ (O أو C)،
// مش بالنمط الافتراضي، عشان محدش يتخصم له أيام قبل ما الجدول يتعمل.
function hasScheduledWorkday(profile,dateStr){
 const doc=scheduleDoc(profile.id,dateStr);
 const k=doc&&doc.days?doc.days[dateStr]:null;
 return k==="morning"||k==="evening"||MANAGER_SHIFT_CODES.slice(0,3).includes(k);
}
// الإضافي (محمود 2026-12-28): بيتحسب من معاد نهاية الشيفت الأساسي،
// مش من عدد ساعات الشغل الفعلية. التأخير في الحضور ما يلغيش الأوفر تايم:
// شيفت بيخلص 9 والموظف حاضر لحد 10 = ساعة، لحد 10:59 = ساعة، 11 = ساعتين.
function overtimeMinutes(shiftEnd,checkOut){
 if(!shiftEnd||!checkOut)return 0;
 // workora77: morning overtime stops at 02:00 (21:00 + 5h = 300m max),
 // even if a stored/manual checkout says 03:06 or later.
 const extra=Math.min(MORNING_OVERTIME_MAX_MINUTES,
  Math.round((new Date(checkOut)-new Date(shiftEnd))/60000));
 return extra>=60?Math.floor(extra/60)*60:0;
}
// الأوفر تايم لازم موافقة المدير من 20-12-2026: من غير موافقة مش بيتحسب،
// والرفض بيسجل الانصراف في معاد الشيفت. اللي قبل التاريخ ده زي ما كان.
const OT_APPROVAL_FROM="2026-12-20";
function overtimeRequest(uid,dateStr){return cache.requests.find(r=>r.uid===uid&&r.date===dateStr&&r.type==="overtime");}
// طلب الأوفر تايم بيتبعت بعد ما يعدي ساعة كاملة على معاد نهاية الشيفت
// الأساسي، مهما كان الموظف جه متأخر أو اشتغل أقل من 10 ساعات. لازم يكون
// حاضر أصلًا قبل نهاية الشيفت، مش جاي بعده.
function overtimeRequestEligible(checkIn,shiftEnd,endTime){
 if(!checkIn||!shiftEnd||!endTime)return false;
 return new Date(checkIn)<=new Date(shiftEnd)&&overtimeMinutes(shiftEnd,endTime)>0;
}
function rejectedOvertimeCheckout(checkIn,shiftEnd,actualCheckout){
 const actual=actualCheckout||Date.now();
 const cap=shiftEnd?Math.min(actual,Math.max(checkIn,shiftEnd)):actual;
 return Math.max(checkIn,cap);
}
function overtimeCounts(profile,dateStr){
 if(dateStr<OT_APPROVAL_FROM)return true;
 const r=overtimeRequest(profile.id,dateStr);
 return !!r&&r.status==="approved";
}
let overtimeAttempted=new Map(),overtimeTimer=null;
let overtimeRunning=false;
// workora62: a locally-created request that the server accepted must stay
// visible until a snapshot actually contains it. The bucket snapshots in
// listen() rebuild cache.requests from the branch/legacy queries, which
// used to wipe the optimistic insert -> the pending overtime request
// appeared, vanished on the next snapshot, then reappeared on the 5-minute
// retry (Abdelrahman, 2026-12-28). Overlay entries are the SAME objects
// shown in cache, so a manager decision mutates them too: pending until
// decided, then out of pending and kept in the employee record/history.
const localRequestOverlay=new Map();
function mergeRequestOverlay(docs){
 const ids=new Set(docs.map(d=>d.id));
 for(const id of [...localRequestOverlay.keys()])if(ids.has(id))localRequestOverlay.delete(id);
 return [...docs,...[...localRequestOverlay.values()].filter(r=>!ids.has(r.id))];
}
function adoptLocalRequest(req){
 localRequestOverlay.set(req.id,req);
 if(!cache.requests.some(r=>r.id===req.id))cache.requests=[req,...cache.requests];
}
// workora77: hard 02:00 auto-checkout for EVERY open shift (morning
// overtime, evening, manager 2/3/4). The Cloudflare cron is the
// authoritative sweep; this client sweep closes scoped records as soon
// as any relevant phone/manager/owner app is open after 02:00. A
// transaction re-reads the record so a real 01:58 checkout is never
// overwritten by a stale 02:00 auto stamp.
let autoCheckoutAttempted=new Map(),autoCheckoutRunning=false;
async function ensureAutoCheckouts(now=Date.now()){
 if(!me||!myProfile||!db||autoCheckoutRunning)return;
 autoCheckoutRunning=true;
 try{
  for(const att of [...cache.attendance]){
   if(!att||!att.uid||!att.date||!att.checkIn||att.checkOut)continue;
   const cap=shiftCutoffForDate(att.date).getTime();
   if(now<cap||Number(att.checkIn)>=cap)continue;
   const key=att.uid+"_"+att.date;
   if(now-(autoCheckoutAttempted.get(key)||0)<5*60000)continue;
   autoCheckoutAttempted.set(key,now);
   const ref=db.collection("attendance").doc(key);
   try{
    let closed=false;
    await db.runTransaction(async tx=>{
     const snap=await tx.get(ref);
     if(!snap.exists)return;
     const cur=snap.data();
     if(!cur.checkIn||cur.checkOut||Number(cur.checkIn)>=cap)return;
     tx.update(ref,{checkOut:cap,autoCheckout:true,autoCheckoutAt:now,updatedAt:now});
     closed=true;
    });
    if(closed){
     att.checkOut=cap;att.autoCheckout=true;att.autoCheckoutAt=now;
     if(myProfile)scheduleRender("attendance");
    }
   }catch(e){console.error("auto checkout",key,e);}
  }
 }finally{autoCheckoutRunning=false;}
}
async function ensureShiftBoundaries(){
 await ensureAutoCheckouts();
 await ensureOvertimeRequests();
}
async function ensureOvertimeRequests(){
 if(!me||!myProfile||!db||overtimeRunning)return;
 overtimeRunning=true;
 try{await ensureOvertimeRequestsInner();}finally{overtimeRunning=false;}
}
async function ensureOvertimeRequestsInner(){
 const profiles=isManagerLike()?[...scopedEmployees(),myProfile]:[myProfile];
 for(const profile of profiles){
  if(isManagerProfile(profile))continue; // managers: no overtime at all
  for(const att of cache.attendance.filter(a=>a.uid===profile.id&&a.checkIn&&a.date>=OT_APPROVAL_FROM)){
   const sched=scheduleFor(profile,att.date);
   if(sched!=="morning")continue; // Mahmoud 2026-12-28: overtime morning shift only; evening C 16-02 has NO overtime at all
   const w=shiftWindow(profile,att.date);
   if(new Date(att.checkIn).getTime()<=w.start.getTime()-6*3600*1000)continue; // workora75 evening spill, no morning OT
   const workedUntil=effectiveCheckOut(att)||Math.min(Date.now(),w.cutoff.getTime()); // workora77 request at 22:00, never past 02:00
   if(!overtimeRequestEligible(att.checkIn,w.end.getTime(),workedUntil)||overtimeRequest(profile.id,att.date))continue;
   const key=profile.id+"_"+att.date;
   const lastTry=overtimeAttempted.get(key)||0;if(Date.now()-lastTry<5*60000)continue;
   // workora62: scope from the authoritative membership, not the possibly
   // stale profile copy. A request written with a wrong/null branchId is
   // denied by Rules (or lands outside the manager's branch query), shows
   // locally for a moment, then disappears -- the flicker. No valid scope
   // or another branch = do not create a phantom here at all.
   const membership=membershipAny(profile.id);
   if(membership&&(membership.role!=="employee"||membership.status!=="active"))continue;
   const companyId=(membership&&membership.companyId)||profile.companyId||myProfile.companyId||null;
   const branchId=branchOfUser(profile)||profile.branchId||myProfile.branchId||null;
   if(!companyId||!branchId)continue;
   if(isManagerLike()&&!isOwner()&&branchId!==myProfile.branchId)continue;
   overtimeAttempted.set(key,Date.now());
   const now=Date.now();
   const ref=db.collection("requests").doc("overtime_"+key);
   try{
    // Already on the server (employee's phone / another device created it)
    // but not in this cache: adopt it as-is. set() on an existing doc is
    // an update, Rules allow update:false, so re-setting was denied and
    // the local copy flickered away on every retry.
    const existing=await ref.get();
    if(existing.exists){adoptLocalRequest({id:existing.id,...existing.data()});if(myProfile)scheduleRender("requests");continue;}
    const payload={uid:profile.id,companyId,branchId,type:"overtime",date:att.date,
     reason:t("overtimeReason",{end:fmtTime(w.end.getTime())}),status:"pending",managerComment:"",
     createdAt:now,requestedAt:now,shift:sched,shiftEnd:w.end.getTime(),attendanceId:profile.id+"_"+att.date,
     accuracy:att.outAccuracy??att.inAccuracy??null,distance:att.outDistance??att.inDistance??null,
     gpsSuspect:!!(att.inGpsSuspect||att.outGpsSuspect),
     gpsSuspectReasons:[...(att.inGpsSuspectReasons||[]),...(att.outGpsSuspectReasons||[])]};
    await ref.set(payload);
    adoptLocalRequest({id:"overtime_"+key,...payload});
    if(myProfile)scheduleRender("requests");
   }catch(e){
    // Lost a create race with another device: the doc now exists, adopt
    // the server copy instead of retrying a denied update forever.
    try{const again=await ref.get();if(again.exists){adoptLocalRequest({id:again.id,...again.data()});if(myProfile)scheduleRender("requests");continue;}}catch(_){}
    localRequestOverlay.delete("overtime_"+key);
    console.error("overtime request",e);
   }
  }
 }
}

// Official occasions (Mahmoud 2026-12-24): a marked date is paid x2 for
// whoever actually attends that day (employees AND managers). Base salary
// already contains the normal day, so monthSummary adds one extra dayPay.
function officialOccasionOn(dateStr){return (cache.officialOccasions||[]).find(o=>o.date===dateStr&&(!myProfile||!myProfile.companyId||o.companyId===myProfile.companyId))||null;}
function officialBadgeHTML(dateStr){const o=officialOccasionOn(dateStr);return o?` <span class="badge b-approved">${ownerT("مناسبة رسمية ×2","Official occasion ×2")}${o.name?" · "+esc(o.name):""}</span>`:"";}
function officialOccasionsCard(){
 const list=[...(cache.officialOccasions||[])].sort((a,b)=>b.date.localeCompare(a.date));
 const canMark=isOwner()||myProfile.role==="manager"||myProfile.role==="branch_manager";
 return `<div class="card"><h2>${ownerT("المناسبات الرسمية (اليوم ×2)","Official occasions (day ×2)")}</h2>
 <p class="muted">${ownerT("اليوم اللي يتعلّم مناسبة رسمية، اللي يحضر فيه يتحسب له اليوم بضعف قيمته في المرتب (الموظفين والمديرين). اللي غايب أو إجازة ما ياخدش الضعف.","A marked official-occasion day pays double for whoever attends (employees and managers). Absent/on-leave gets no double.")}</p>
 ${canMark?`<div class="row"><div><label>${t("date")}</label><input type="date" id="occDate" value="${todayKey()}"></div>
 <div><label>${ownerT("اسم المناسبة","Occasion name")}</label><input id="occName" placeholder="${ownerT("مثال: عيد الفطر","e.g. Eid")}"> </div></div>
 <button type="button" id="addOccasion">${ownerT("علّم اليوم مناسبة رسمية ×2","Mark official occasion ×2")}</button>`:""}
 ${list.map(o=>`<div class="item"><b>${esc(o.date)}</b>${o.name?" · "+esc(o.name):""} <span class="badge b-approved">${ownerT("اليوم ×2","Day ×2")}</span>${canMark?`<button class="small danger" data-del-occasion="${esc(o.id)}">${t("delete")}</button>`:""}</div>`).join("")||`<p class="muted">${ownerT("لسه مفيش مناسبات رسمية متعلمة.","No official occasions marked yet.")}</p>`}
 </div>`;
}
function bindOfficialOccasions(){
 const btn=$("#addOccasion");
 if(btn)btn.onclick=async()=>{
  const date=$("#occDate").value,name=$("#occName").value.trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return showMsg(ownerT("اختار تاريخ المناسبة","Choose the occasion date"),"err");
  const companyId=myProfile.companyId||"legacy";
  btn.disabled=true;
  try{
   if(window.WORKORA_USE_BACKEND&&myProfile.companyId){await callBackend("workoraOfficialOccasion",{companyId:myProfile.companyId,date,name});clearFormDraftIds(["occName"]);showMsg(ownerT("اتعلّم اليوم مناسبة رسمية ×2","Marked as official occasion ×2"),"good");return;}
   const batch=db.batch();
   batch.set(db.collection("officialOccasions").doc(companyId+"_"+date),{companyId,date,name,multiplier:2,createdBy:me.uid,createdAt:Date.now(),updatedAt:Date.now()});
   if(myProfile.companyId)batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId:myProfile.branchId||null,actorUid:me.uid,action:"officialOccasion.mark",targetType:"officialOccasion",targetId:companyId+"_"+date,after:{date,name,multiplier:2},createdAt:new Date().toISOString()});
   await batch.commit();
   clearFormDraftIds(["occName"]);showMsg(ownerT("اتعلّم اليوم مناسبة رسمية ×2","Marked as official occasion ×2"),"good");
  }catch(e){showMsg(e.message||t("errGeneric"),"err");btn.disabled=false;}
 };
 document.querySelectorAll("[data-del-occasion]").forEach(b=>b.onclick=async()=>{
  try{if(window.WORKORA_USE_BACKEND&&myProfile.companyId){const occ=(cache.officialOccasions||[]).find(o=>o.id===b.dataset.delOccasion);await callBackend("workoraOfficialOccasion",{companyId:myProfile.companyId,date:occ?occ.date:b.dataset.delOccasion.slice(myProfile.companyId.length+1),remove:true});}else await db.collection("officialOccasions").doc(b.dataset.delOccasion).delete();showMsg(ownerT("اتشالت المناسبة الرسمية","Official occasion removed"),"good");}
  catch(e){showMsg(e.message||t("errGeneric"),"err");}
 });
}
function salaryHistoryFor(profile){return (cache.salaryHistory||[]).filter(h=>h.uid===profile.id&&(!myProfile||!myProfile.companyId||h.companyId===myProfile.companyId)).sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));}
function salaryBasisFor(profile,month){const hist=salaryHistoryFor(profile);if(!hist.length)return Number(profile.salary)||0;const last=payrollCycleRange(month).closeDate;const seg=hist.find(h=>last>=h.effectiveFrom&&(!h.effectiveTo||last<h.effectiveTo));return seg?seg.salaryMinor/100:0;} // workora62: future first segment (Sara eff. 2026-12-27) => Dec cycle basis/base/net 0, not fallback 9000
function baseSalaryFor(profile,month){const hist=salaryHistoryFor(profile);if(!hist.length)return Number(profile.salary)||0;const{start,end,days}=payrollCycleRange(month);let exact=0;for(const h of hist){const from=h.effectiveFrom>start?h.effectiveFrom:start;const to=!h.effectiveTo||h.effectiveTo>end?end:h.effectiveTo;if(from<to){const d=Math.round((Date.parse(to)-Date.parse(from))/86400000);exact+=h.salaryMinor/100*d/days;}}return exact;}
function lateTierDays(totalLateMin){return totalLateMin>60?1:totalLateMin>30?0.5:totalLateMin>10?0.25:0;} // workora62 rejected late: 11-30 quarter, 31-60 half, >60 full day
// workora65 (Mahmoud 2026-12-29 23:06 Cairo): approved early-leave
// permission deduction applies only to permissions created from then on.
const EARLY_PERMISSION_DEDUCTION_EFFECTIVE_AT=Date.parse("2026-12-29T23:06:00+02:00");
function earlyPermissionDeductionApplies(r){const raw=r&&(r.createdAt??r.requestedAt);const ts=typeof raw==="number"?raw:Date.parse(raw);return Number.isFinite(ts)&&ts>=EARLY_PERMISSION_DEDUCTION_EFFECTIVE_AT;}
function monthSummary(profile,month){
 const salary=salaryBasisFor(profile,month);const base=baseSalaryFor(profile,month);
 const divisor=Number(settings?.divisor)||30, grace=Number(settings?.grace)||10, otRate=Number(settings?.overtime)||1.5;
 const dayPay=salary/divisor;
 const cycle=payrollCycleRange(month);
 const now=new Date();
 let earlyPermMin=0,earlyNoPermMin=0;let present=0,officialDays=0,officialPayAmt=0,absent=0,leaveDays=0,weeklyLeaveDays=0,lateCount=0,lateMin=0,earlyMin=0,otMin=0,unpaidDays=0,lateDedAmt=0,otPayAmt=0,earlyPermDedAmt=0,earlyNoPermDedAmt=0;
 const startKey=trackingStartKey(profile);
 // workora63: own employee summary with retention off — dates before the
 // visible-from cutoff never count absent (attendance there is not loaded);
 // a present record before the cutoff still counts as present.
 const _retCo=(typeof me!=="undefined"&&me&&profile.id===me.uid&&typeof myProfile!=="undefined"&&myProfile&&myProfile.role==="employee"&&!(typeof myCompany==="function"&&myCompany()&&myCompany().allowEmployeeHistoryRetention))
  ?[((typeof myCompany==="function"&&myCompany()&&myCompany().employeeHistoryVisibleFrom)||""),retentionVisibleFrom(false)].sort().pop():null;
 // workora62: marked absence (غياب) deducts exactly 3 days for that date,
 // replacing (never adding to) the automatic 1-day absence deduction.
 const markedAbsenceByDate=new Map();
 for(const a of cache.adjustments.filter(a=>a.uid===profile.id&&a.type==="absence"&&adjustmentInCycle(a,month)&&a.date))
  markedAbsenceByDate.set(a.date,Math.max(markedAbsenceByDate.get(a.date)||0,Number(a.deductionDays)||3));
 let absenceDeductionDays=0,markedAbsent=0;
 for(let dk=cycle.start;dk<cycle.end;dk=addDays(dk,1)){
  const date=new Date(dk+"T00:00:00");
  if(date>now&&dk!==todayKey())continue;
  const lv=leaveOn(profile.id,dk);
  const att=cache.attendance.find(a=>a.uid===profile.id&&a.date===dk);
  if(markedAbsenceByDate.has(dk)&&!(_retCo&&dk<_retCo)){absent++;markedAbsent++;absenceDeductionDays+=markedAbsenceByDate.get(dk);continue;}
  if(markedAbsenceByDate.has(dk)&&!att)continue; // before cutoff, no absence counted
  // قبل يوم إضافة الموظف مفيش غياب ولا إجازة تتحسب عليه
  if(dk<startKey&&!att)continue;
  // الإجازة الأسبوعية بتتحسب لوحدها حتى لو اليوم OFF في الجدول، ومن غير أي خصم
  if(isWeeklyLeave(lv)&&!att){weeklyLeaveDays++;continue;}
  if(isOffDay(profile,dk)&&!att)continue;
  if(lv&&!att){leaveDays++;if(lv.type==="unpaid"||lv.leaveType==="unpaid")unpaidDays++;continue;}
  if(!att){if(dk<todayKey()&&hasScheduledWorkday(profile,dk)&&!(_retCo&&dk<_retCo)){absent++;absenceDeductionDays++;}continue;}
  present++;
  if(officialOccasionOn(dk)){officialDays++;officialPayAmt+=dayPay;} // attended official occasion: extra dayPay => day x2
  const w=shiftWindow(profile,dk);
  const approved=t=>cache.requests.some(r=>r.uid===profile.id&&r.date===dk&&r.type===t&&r.status==="approved");
  const minPayDay=dayPay/w.minutes;
  if(att.checkIn){
   // workora62 late policy (owner meeting): late is by request.
   // Approved = with permission, hourly deduction as normal.
   // Rejected = without permission, tiered by total late minutes:
   // 11-30 quarter day, 31-60 half day, over 60 full day.
   // No request / still pending = hourly as before.
   const lateTotal=Math.round((new Date(att.checkIn)-w.start)/60000);
   const late=Math.max(0,lateTotal-grace);
   if(late>0){
    lateMin+=late;lateCount++;
    const lreq=cache.requests.find(r=>r.uid===profile.id&&r.date===dk&&r.type==="late"&&(r.status==="approved"||r.status==="rejected"));
    if(lreq&&lreq.status==="rejected")lateDedAmt+=lateTierDays(lateTotal)*dayPay;
    else lateDedAmt+=late*minPayDay;
   }
  }
  const effectiveOut=effectiveCheckOut(att);
  if(effectiveOut){
   // workora77: stored/open checkout is capped at 02:00 for payroll;
   // a 03:06 stamp counts as 02:00, with no early deduction.
   const early=earlyCheckoutMinutes(profile,dk,effectiveOut);
   const ereq=cache.requests.find(r=>r.uid===profile.id&&r.date===dk&&r.status==="approved"&&(((r.type==="checkout-early"||r.type==="checkout-away")&&requestEarlyMinutes(r)>0)||r.type==="early"));
   // workora65 approved remote checkout stamps shift end, so its early
   // minutes live on the request, not in att.checkOut. workora75:
   // recompute them from requestedAt vs shift end (stored client
   // earlyMinutes of 1074 for a 03:06 evening checkout = 0).
   const earlyReqMin=ereq&&ereq.type==="checkout-away"?requestEarlyMinutes(ereq):early;
   if(earlyReqMin>0){
    if(ereq&&ereq.earlyDecision==="without"){earlyMin+=earlyReqMin;earlyNoPermMin+=earlyReqMin;earlyNoPermDedAmt+=Number(ereq.deductionAmount)||0;}
    else if(ereq){earlyMin+=earlyReqMin;earlyPermMin+=earlyReqMin;if(earlyPermissionDeductionApplies(ereq))earlyPermDedAmt+=earlyReqMin*minPayDay;} // workora65 new permissions only, no retroactive deduction
    else{earlyMin+=earlyReqMin;earlyPermMin+=earlyReqMin;earlyPermDedAmt+=earlyReqMin*minPayDay;}
   }
   const ot=(!isManagerProfile(profile)&&overtimeCounts(profile,dk)&&(scheduleFor(profile,dk)==="morning")&&att.checkIn&&new Date(att.checkIn)<=w.end&&new Date(att.checkIn).getTime()>w.start.getTime()-6*3600*1000)?overtimeMinutes(w.end.getTime(),effectiveOut):0; // workora77 approved morning OT until checkout, max 02:00
   otMin+=ot;otPayAmt+=ot*minPayDay*otRate;
  }
 }
 const adj=cache.adjustments.filter(a=>a.uid===profile.id&&adjustmentInCycle(a,month));
 const sum=t=>adj.filter(a=>a.type===t).reduce((s,a)=>s+(Number(a.amount)||0),0);
 const lateAdjustment=sum("lateDeduction"); // workora62 manager in-month auditable adjustment (+/-)
 const absenceAdjustment=sum("absenceDeduction"); // workora62 manager adjusts absence deduction like late (+/-)
 const absenceDed=Math.max(0,absenceDeductionDays*dayPay+absenceAdjustment), lateDed=Math.max(0,lateDedAmt+lateAdjustment), unpaidDed=unpaidDays*dayPay;
 const earlyPermDed=earlyPermDedAmt, earlyNoPermDed=earlyNoPermDedAmt, earlyDed=earlyPermDed+earlyNoPermDed;
 const otPay=otPayAmt;
 const advances=sum("advance"),penalties=sum("penalty"),bonuses=sum("bonus");
 // حد السلف 25% من إجمالي المرتب
 const advanceLimit=salary*0.25, advanceRemaining=Math.max(0,advanceLimit-advances), advanceOver=Math.max(0,advances-advanceLimit);
 const deductions=absenceDed+lateDed+earlyDed+unpaidDed+advances+penalties;
 const officialPay=officialPayAmt;
 const net=base-deductions+otPay+bonuses+officialPay;
 const _hist=salaryHistoryFor(profile);const _segDays=_hist.reduce((n,h)=>{const from=h.effectiveFrom>cycle.start?h.effectiveFrom:cycle.start;const to=!h.effectiveTo||h.effectiveTo>cycle.end?cycle.end:h.effectiveTo;return from<to?n+Math.round((Date.parse(to)-Date.parse(from))/86400000):n;},0);const prorated=_hist.length>0&&_segDays<cycle.days;
 return{isManager:isManagerProfile(profile),periodStart:cycle.start,periodEnd:cycle.closeDate,cycleDays:cycle.days,salaryDays:_segDays,prorated,salary,base,present,unpaidDays,earlyPermMin,earlyNoPermMin,officialDays,officialPay,absent,markedAbsent,absenceDeductionDays,leaveDays,weeklyLeaveDays,lateCount,lateMin,earlyMin,otMin,absenceDed,lateDed,lateAdjustment,absenceAdjustment,earlyPermDed,earlyNoPermDed,earlyDed,unpaidDed,otPay,advances,advanceLimit,advanceRemaining,advanceOver,penalties,bonuses,deductions,net};
}
function summaryCards(s){
 return `<div class="grid">
  <div class="stat"><b>${s.present}</b><span>${t("presentDays")}</span></div>
  <div class="stat"><b>${s.officialDays||0}</b><span>${ownerT("مناسبات رسمية ×2","Official occasions ×2")} (${money(s.officialPay||0)})</span></div>
  <div class="stat"><b>${s.absent}</b><span>${t("absentDays")}${(s.absenceDeductionDays||s.absent)!==s.absent?` · ${ownerT("خصم","deduct")} ${s.absenceDeductionDays} ${ownerT("يوم","days")}`:""}</span></div>
  <div class="stat"><b>${s.leaveDays}</b><span>${t("leaveDays")}</span></div>
  <div class="stat"><b>${s.weeklyLeaveDays||0}</b><span>${t("weeklyLeaveDays")}</span></div>
  <div class="stat"><b>${s.lateCount}</b><span>${t("lateTimes")} (${fmtDuration(s.lateMin)})</span></div>
  <div class="stat"><b>${money(s.deductions)}</b><span>${t("totalDeducted")}</span></div>
  <div class="stat"><b>${money(s.net)}</b><span>${t("netSalary")}</span></div>
  <div class="stat"><b>${money(s.advances)}</b><span>${t("totalAdvances")}</span></div>
  <div class="stat"><b>${money(s.advanceLimit||0)}</b><span>${t("advanceLimit")}</span></div>
 </div>
 <p class="muted" style="font-size:12px;margin:6px 2px 0">${t("advanceRemaining")}: ${money(s.advanceRemaining||0)}</p>
 ${s.prorated?`<p class="muted">${ownerT("الأساسي متناسب: المرتب ساري "+(s.salaryDays||0)+" من "+s.cycleDays+" يوم في دورة "+s.periodStart+" لحد "+s.periodEnd+"، فالأساسي "+money(s.base)+" مش المرتب الكامل "+money(s.salary)+".","Prorated base: salary effective "+(s.salaryDays||0)+" of "+s.cycleDays+" cycle days, base "+money(s.base)+" not full "+money(s.salary)+".")}</p>`:""}
 <p class="muted">${t("base")} ${money(s.base??s.salary)} · ${t("absenceDed")} ${money(s.absenceDed)} · ${t("lateEarlyDed")} ${money(s.lateDed)} · ${t("earlyPermDed")} ${money(s.earlyPermDed||0)} · ${t("earlyNoPermDed")} ${money(s.earlyNoPermDed||0)}${s.isManager?"":` · ${t("overtime")} ${s.otMin/60} ${t("hours")} = ${money(s.otPay)}`} · ${ownerT("مناسبات رسمية ×2","Official ×2")} ${money(s.officialPay||0)} · ${t("advances")} ${money(s.advances)} · ${t("penalties")} ${money(s.penalties)} · ${t("bonuses")} ${money(s.bonuses)}</p>`;
}

// ---------- شاشات الدخول ----------
function renderSetupNeeded(){
 currentScreen={kind:"setup"};
 $("#app").innerHTML=`<div class="card authcard"><button type="button" class="themebtn" data-theme-toggle onclick="toggleWorkoraTheme()" aria-label="Theme">${workoraTheme()==="dark"?ICONS.sun:ICONS.moon}</button><button type="button" class="gearbtn" id="gearBtn" aria-label="${t("tabSettings")}">${ICONS.gear}</button>${brandHTML()}
 <p class="sub">${t("setupNeeded")}</p>
 <div class="langpanel hidden" id="langPanel"><label>${t("langLabel")}</label>${langOptionsHTML()}</div></div>`;
 $("#gearBtn").onclick=()=>$("#langPanel").classList.toggle("hidden");
 const _un=$("#username");if(_un)_un.addEventListener("input",()=>{const w=$("#brandWordmark");if(w)w.textContent=cachedCompanyName(_un.value)||"WORKORA";});
 bindLangOptions(document);
}
function renderAuth(managerExists){
 currentScreen={kind:"auth",managerExists};
 $("#tabs").classList.add("hidden");
 $("#app").innerHTML=`
 <div class="card authcard">
  <button type="button" class="themebtn" data-theme-toggle onclick="toggleWorkoraTheme()" aria-label="Theme">${workoraTheme()==="dark"?ICONS.sun:ICONS.moon}</button><button type="button" class="gearbtn" id="gearBtn" aria-label="${t("tabSettings")}">${ICONS.gear}</button>
  ${brandHTML()}
  <div class="authbadge">${managerExists?t("loginBadge"):t("setupBadge")}</div><p class="sub center" id="authSub">${managerExists?t("loginSub"):t("setupSub")}</p>
  <div id="msg" class="msg"></div>
  ${managerExists?"":`<label>${t("yourNameManager")}</label><input id="name" autocomplete="name">`}
  <label>${t("username")}</label><input id="username" autocomplete="username" dir="auto">
  <label>${t("password")}</label><div class="passwrap"><input id="password" type="password" dir="ltr" autocomplete="${managerExists?"current-password":"new-password"}"><button type="button" id="togglePass" class="passbtn" aria-label="${t("showPass")}">${ICONS.eye}</button></div>
  <button id="go">${managerExists?t("login"):t("createManager")}</button>
  <div class="langpanel hidden" id="langPanel"><label>${t("langLabel")}</label>${langOptionsHTML()}</div>
 </div>`;
 $("#gearBtn").onclick=()=>$("#langPanel").classList.toggle("hidden");
 const _un=$("#username");if(_un)_un.addEventListener("input",()=>{const w=$("#brandWordmark");if(w)w.textContent=cachedCompanyName(_un.value)||"WORKORA";});
 bindLangOptions(document);
 $("#togglePass").onclick=()=>{const i=$("#password"),show=i.type==="password";i.type=show?"text":"password";$("#togglePass").innerHTML=show?ICONS.eyeOff:ICONS.eye;$("#togglePass").setAttribute("aria-label",show?t("hidePass"):t("showPass"));i.focus();};
 $("#password").addEventListener("keydown",e=>{if(e.key==="Enter")$("#go").click();});
 $("#go").onclick=async()=>{
  const u=$("#username").value,p=$("#password").value;
  if(!u.trim()||p.length<6)return showMsg(t("errUserPass"),"err");
  const go=$("#go"),goLabel=go.textContent;go.disabled=true;go.classList.add("loading");go.innerHTML='<span class="spinner"></span>'+(managerExists?t("signingIn"):t("creatingManager"));const _w=$("#brandWordmark");if(_w)_w.textContent=cachedCompanyName(u)||"WORKORA";const _sub=$("#authSub");if(_sub)_sub.textContent=t("loading");
  try{
   if(managerExists){await auth.signInWithEmailAndPassword(usernameToEmail(u),p);}
   else{
    const name=$("#name").value.trim();if(!name)throw new Error(t("errYourName"));
    const cred=await auth.createUserWithEmailAndPassword(usernameToEmail(u),p);
    // أول إعداد عملية واحدة: حساب المدير + الإعدادات + علامة عامة إن المدير اتعمل.
    // قواعد الأمان بتسمح بإنشاء مدير مرة واحدة بس وبالشكل ده.
    const batch=db.batch();
    batch.set(db.collection("users").doc(cred.user.uid),{name,username:u.trim(),role:"manager",code:u.trim(),salary:0,shift:"morning",active:true,createdAt:Date.now()});
    batch.set(db.collection("settings").doc("app"),{managerUid:cred.user.uid,placeName:"",lat:null,lng:null,radius:50,grace:10,divisor:30,overtime:1.5});
    batch.set(db.collection("settings").doc("public"),{managerExists:true});
    await batch.commit();
   }
  }catch(e){showMsg(authError(e),"err");go.disabled=false;go.classList.remove("loading");go.textContent=goLabel;}
 };
}
function authError(e){
 const c=(e&&e.code)||"";
 if(c.includes("network-request-failed")||c.includes("timeout"))return t("errNetwork");
 if(c.includes("too-many-requests"))return t("errTooMany");
 if(c.includes("user-disabled"))return t("errDisabled");
 if(c.includes("wrong-password")||c.includes("invalid-credential")||c.includes("invalid-login-credentials")||c.includes("user-not-found"))return t("errWrongCred");
 if(c.includes("email-already-in-use"))return t("errUserTaken");
 if(c.includes("weak-password"))return t("errWeakPass");
 if(e&&e.message&&!c)return e.message;
 return t("errGeneric");
}


// ---------- Phase 2: Owner / multi-branch (local only) ----------
function isOwner(){return myProfile&&(myProfile.role==="owner"||myProfile.role==="company_owner");}
function isManagerLike(){return myProfile&&(myProfile.role==="manager"||myProfile.role==="branch_manager"||isOwner());}
function ownerT(ar,en){return lang==="en"?en:ar;}
function membershipOf(uid){return (cache.memberships||[]).find(m=>m.uid===uid&&(!myProfile.companyId||m.companyId===myProfile.companyId)&&m.status==="active")||null;}
function membershipAny(uid){return (cache.memberships||[]).find(m=>m.uid===uid&&(!myProfile.companyId||m.companyId===myProfile.companyId))||null;}
function isSuspended(u){const m=membershipAny(u.id||u.uid);return m?m.status==="suspended":u.active===false;}
function suspendedBadgeHTML(u){return isSuspended(u)?` <span class="badge b-rejected">${ownerT("موقوف","Suspended")}</span>`:"";}
function canManageEmployee(u){if(roleOfUser(u)!=="employee")return false;if(isOwner())return true;return (myProfile.role==="manager"||myProfile.role==="branch_manager")&&(!myProfile.branchId||branchOfUser(u)===myProfile.branchId);}
function employeeStatusBtnHTML(u){if(!canManageEmployee(u))return "";const susp=isSuspended(u);return `<button type="button" class="small ${susp?"":"danger"}" data-emp-status="${esc(u.id)}" data-next-status="${susp?"active":"suspended"}">${susp?ownerT("تفعيل الموظف","Reactivate employee"):ownerT("إيقاف الموظف","Suspend employee")}</button>`;}
// workora77: manager/owner sets a new password for an existing employee
// who cannot sign in. Password fields are never drafts/persisted.
function canResetPassword(u){if(!u||(me&&u.id===me.uid))return false;if(isOwner())return ["employee","branch_manager","manager"].includes(roleOfUser(u));return canManageEmployee(u);}
function passwordResetHTML(u){
 if(!canResetPassword(u))return "";
 const id=esc(u.id);
 return `<div class="item" style="margin-top:10px"><h3>${ownerT("باسورد الموظف","Employee password")}</h3>
 <p class="muted">${ownerT("لو الموظف مش عارف يدخل، اعمله باسورد جديد هنا واديهوله مع اليوزر نيم: ","If the employee cannot sign in, set a new password here and give it with the username: ")}<b dir="ltr">${esc(u.username||"")}</b></p>
 <div class="row"><div><label>${ownerT("الباسورد الجديد","New password")}</label><input id="resetPass-${id}" type="password" autocomplete="new-password"></div>
 <div><label>${ownerT("أكد الباسورد الجديد","Confirm new password")}</label><input id="resetPass2-${id}" type="password" autocomplete="new-password"></div></div>
 <button type="button" class="secondary" data-reset-password="${id}">${ownerT("غيّر باسورد الموظف","Reset employee password")}</button></div>`;
}
function bindPasswordResetBtns(){
 document.querySelectorAll("[data-reset-password]").forEach(b=>b.onclick=async()=>{
  const u=cache.users.find(x=>x.id===b.dataset.resetPassword);if(!u||b.disabled)return;
  const passEl=document.getElementById("resetPass-"+u.id),pass2El=document.getElementById("resetPass2-"+u.id);
  const pass=passEl?passEl.value:"",pass2=pass2El?pass2El.value:"";
  if(pass.length<6)return showMsg(ownerT("اكتب باسورد جديد 6 حروف أو أكتر","Enter a new password of 6+ characters"),"err");
  if(pass!==pass2)return showMsg(t("errPassMismatch"),"err");
  if(!confirm(ownerT("هيتغير باسورد "+u.name+" والباسورد القديم مش هيشتغل. متأكد؟","Reset "+u.name+"'s password? The old password will stop working.")))return;
  b.disabled=true;
  try{
   requireCompany();
   if(!window.WORKORA_USE_BACKEND)throw new Error(ownerT("تغيير باسورد الموظف لازم يتم من الخادم، حاول تاني","Employee password reset requires the backend"));
   await callBackend("workoraSetEmployeePassword",{companyId:myProfile.companyId,uid:u.id,password:pass});
   if(passEl)passEl.value="";if(pass2El)pass2El.value="";
   showMsg(ownerT("اتغير باسورد "+u.name+"، اديله اليوزر نيم "+(u.username||"")+" والباسورد الجديد","Password reset for "+u.name+"; give them username "+(u.username||"")+" and the new password"),"good");
  }catch(e){showMsg(e.message||t("errGeneric"),"err");}
  b.disabled=false;
 });
}
async function toggleEmployeeStatus(u,next){
 if(!confirm(next==="suspended"?ownerT("إيقاف "+u.name+"؟ هيظهر موقوف وبياناته ومرتبه محفوظين، ومش هيقدر يدخل.","Suspend "+u.name+"? Data and salary stay saved; login is blocked."):ownerT("تفعيل "+u.name+" من جديد؟","Reactivate "+u.name+"?")))return;
 try{
  if(window.WORKORA_USE_BACKEND&&myProfile.companyId)await callBackend("workoraSetEmployeeStatus",{companyId:myProfile.companyId,uid:u.id,status:next});
  else if(myProfile.companyId)throw new Error(ownerT("الإيقاف لازم يتم من الباك إند","Suspension requires backend"));
  else await db.collection("users").doc(u.id).update({active:next==="active"});
  const m=membershipAny(u.id);if(m)m.status=next;u.active=next==="active";
  showMsg(next==="suspended"?ownerT("اتوقف الموظف وبياناته محفوظة","Employee suspended; data kept"):ownerT("اتفعّل الموظف من جديد","Employee reactivated"),"good");render();
 }catch(e){showMsg(e.message||t("errGeneric"),"err");}
}
function bindEmployeeStatusBtns(){document.querySelectorAll("[data-emp-status]").forEach(b=>b.onclick=async()=>{const u=cache.users.find(x=>x.id===b.dataset.empStatus);if(u){b.disabled=true;await toggleEmployeeStatus(u,b.dataset.nextStatus);}});}
function branchOfUser(u){const m=membershipAny(u.id||u.uid);return m?m.branchId:(u.branchId||null);}
function roleOfUser(u){const m=membershipAny(u.id||u.uid);if(m)return m.role;return u.role;}
function myCompany(){return (cache.companies||[]).find(c=>c.id===myProfile.companyId)||null;}
function companyBranches(){return (cache.branches||[]).filter(b=>!myProfile.companyId||b.companyId===myProfile.companyId);}
function branchMembers(branchId){return cache.users.filter(u=>branchOfUser(u)===branchId);}
function branchEmployees(branchId){return branchMembers(branchId).filter(u=>roleOfUser(u)==="employee");}
function branchManagerUser(branch){
 // workora62: membership is authoritative — a stale branches.managerUid
 // pointed the owner branch map at the wrong person, hiding the real
 // manager's pin even though his location was saved.
 const m=(cache.memberships||[]).find(x=>x.branchId===branch.id&&x.role==="branch_manager"&&x.status==="active"&&(!myProfile||!myProfile.companyId||x.companyId===myProfile.companyId));
 if(m){const u=cache.users.find(x=>x.id===m.uid);if(u)return{...u,branchId:branch.id};}
 return cache.users.find(u=>u.id===branch.managerUid)||branchMembers(branch.id).find(u=>roleOfUser(u)==="branch_manager"||roleOfUser(u)==="manager")||null;
}
function companyManagers(){
 const byId=new Map();
 (cache.memberships||[]).filter(m=>m.status==="active"&&m.role==="branch_manager"&&(!myProfile.companyId||m.companyId===myProfile.companyId)).forEach(m=>{
  const u=cache.users.find(x=>x.id===m.uid); if(u)byId.set(u.id,{...u,branchId:m.branchId,companyId:m.companyId});
 });
 companyBranches().forEach(b=>{const u=branchManagerUser(b);if(u&&!byId.has(u.id))byId.set(u.id,{...u,branchId:b.id});});
 return [...byId.values()];
}
function branchName(id){const b=companyBranches().find(x=>x.id===id);return b?(b.name||b.id):"—";}
function employeeRequestsHTML(u){
 const list=cache.requests.filter(r=>r.uid===u.id).sort((a,b)=>b.createdAt-a.createdAt).slice(0,10);
 return `<div class="muted" style="margin-top:8px"><b>${ownerT("طلبات الموظف (للعرض بس، القرار لمدير الفرع)","Employee requests (view only, branch manager decides)")}</b></div>${list.map(r=>safeSectionHTML("request-"+r.id,()=>requestItem(r,false))).join("")||`<p class="muted">${ownerT("مفيش طلبات للموظف ده","No requests for this employee")}</p>`}`;
}
function personFullHTML(u,roleLabel){
 const st=todayStatus(u);const m=membershipOf(u.id);const salary=u.salary??(m&&m.salaryCacheMinor!=null?m.salaryCacheMinor/100:null);
 return `<div class="item"><div class="personline">${avatarHTML(u,"avatar-lg")}<div><b>${esc(u.name)}</b>${suspendedBadgeHTML(u)} <span class="badge ${st.cls}">${st.badge}</span>${officialBadgeHTML(workDateFor(u))}<div class="muted">${esc(roleLabel)}${u.jobTitle?" · "+esc(u.jobTitle):""} · ${ownerT("الفرع","Branch")}: ${esc(branchName(branchOfUser(u)))}</div>
 <div class="muted">${t("username")}: ${esc(u.username||"—")} · ${t("employeeCode")}: ${esc(u.code||u.username||"—")} · ${ownerT("المرتب","Salary")}: ${salary==null?"—":money(salary)} · ${t("todayShift")}: ${shiftLabelFor(u,workDateFor(u))}</div>
 <div class="muted">${st.label}</div></div></div>${leaveBalanceHTML(u)}${summaryCards(displaySummary(u,monthKey()))}${roleOfUser(u)==="employee"?employeeRequestsHTML(u):""}${employeeStatusBtnHTML(u)}${passwordResetHTML(u)}</div>`;
}
function scopedEmployees(){
  let emps=cache.users.filter(u=>roleOfUser(u)==="employee");
  if(isOwner())return ownerSelectedBranchId?emps.filter(u=>branchOfUser(u)===ownerSelectedBranchId):emps;
  if(myProfile.role==="manager"||myProfile.role==="branch_manager"){
    if(myProfile.branchId)return emps.filter(u=>branchOfUser(u)===myProfile.branchId);
    return myProfile.companyId?[]:emps; // workora62 fail closed: company manager without branch sees NO employees, never all branches
  }
  return emps.filter(u=>u.id===me.uid);
}
function managerPresent(mgr){if(!mgr)return false;const a=attendanceForToday(mgr);return attendanceIsOpen(a);} // workora77: nobody present after 02:00
function viewOwnerHome(){
  const branches=companyBranches();
  const managers=branches.map(b=>({b,mgr:branchManagerUser(b)})).filter(x=>x.mgr);
  const presentManagers=managers.filter(x=>managerPresent(x.mgr));
  const shown=ownerPresentOnly?presentManagers:managers;
  $("#view").innerHTML=`
   <div class="dashgrid">
    <div class="stat s-blue"><b>${managers.length}</b><span>${ownerT("المديرين","Managers")}</span></div>
    <button type="button" class="stat s-ok" id="ownerPresentCard" style="cursor:pointer;text-align:inherit"><b>${presentManagers.length}</b><span>${ownerT("حاضرين الآن","Present now")}</span></button>
    <button type="button" class="stat s-warn" id="ownerPendingCard" style="cursor:pointer;text-align:inherit"><b>${pendingCount()}</b><span>${ownerT("طلبات المديرين المستنية","Managers pending requests")}</span></button>
   </div>
   <div class="card"><h2>${icon("users")} ${ownerPresentOnly?ownerT("المديرين الحاضرين","Present managers"):ownerT("حضور المديرين","Managers attendance")}</h2>
   ${ownerPresentOnly?`<button type="button" class="secondary small" id="ownerShowAllManagers">${ownerT("شوف كل المديرين","Show all managers")}</button>`:""}
   ${shown.map(({b,mgr})=>{const present=managerPresent(mgr);const a=attendanceForToday(mgr);return `<div class="item attrow"><div class="personline">${avatarHTML(mgr)}<div><b>${esc(mgr.name)}</b> <span class="muted">· ${esc(b.name||b.id)}</span><div class="muted">${present?ownerT("حاضر من ","Present since ")+fmtTime(a.checkIn):(effectiveCheckOut(a)?ownerT("انصرف ","Checked out ")+fmtTime(effectiveCheckOut(a)):ownerT("لسه محضرش","Not arrived yet"))}</div></div></div>${officialBadgeHTML(todayKey())}<span class="badge ${present?"b-approved":(a&&a.checkOut?"b-pending":"b-rejected")}">${present?ownerT("حاضر","Present"):(effectiveCheckOut(a)?ownerT("انصرف","Checked out"):ownerT("مش حاضر","Absent"))}</span></div>`;}).join("")||`<div class="empty">${ownerPresentOnly?ownerT("مفيش مديرين حاضرين دلوقتي","No managers present now"):ownerT("لسه مفيش مديرين","No managers yet")}</div>`}
   </div>`;
   const pc=$("#ownerPresentCard");if(pc)pc.onclick=()=>{ownerPresentOnly=true;render();};
  const sa=$("#ownerShowAllManagers");if(sa)sa.onclick=()=>{ownerPresentOnly=false;render();};
  const rc=$("#ownerPendingCard");if(rc)rc.onclick=()=>{ownerPendingMode=true;reqFilter="pending";tab="requests";render();};
}
function branchPhones(b){if(!b)return[];if(Array.isArray(b.phones))return b.phones.filter(Boolean);return b.phone?[b.phone]:[];}
function branchFormHTML(prefix,b){
 const loc=(b&&b.location)||{};
 return `<label>${ownerT("اسم الفرع","Branch name")}</label><input id="${prefix}BranchName" value="${esc(b?b.name||"":"")}" placeholder="${ownerT("مثال: فرع مدينة نصر","e.g. Nasr City branch")}">
 <label>${ownerT("لوكيشن الفرع (اختياري — لينك جوجل مابس)","Branch location (optional — Google Maps link)")}</label><input id="${prefix}BranchMapsLink" value="${esc(loc.mapsLink||"")}" placeholder="${ownerT("الصق لينك المكان من جوجل مابس","Paste the Google Maps place link")}">
 <button type="button" class="secondary" id="${prefix}BranchExtract">${ownerT("استخرج الإحداثيات من اللينك","Extract coordinates from link")}</button>
 <button type="button" class="secondary" id="${prefix}BranchUseMine">${ownerT("استخدم موقعي الحالي كموقع الفرع","Use my current location as branch location")}</button>
 <div class="row"><div><label>${ownerT("خط العرض","Latitude")}</label><input id="${prefix}BranchLat" type="number" step="any" value="${loc.lat??""}"></div><div><label>${ownerT("خط الطول","Longitude")}</label><input id="${prefix}BranchLng" type="number" step="any" value="${loc.lng??""}"></div></div>
 <label>${ownerT("نطاق الحضور (متر حوالين الفرع)","Check-in radius (meters around branch)")}</label><input id="${prefix}BranchRadius" type="number" value="${loc.radius||50}">
 <label>${ownerT("أرقام تليفونات الفرع","Branch phone numbers")}</label><input id="${prefix}BranchPhones" type="tel" value="${esc(branchPhones(b).join(", "))}" placeholder="${ownerT("مثال: 01000000000, 01111111111","e.g. 01000000000, 01111111111")}">`;
}
function branchModalHTML(branches){
 if(!branchModal)return "";
 const editing=branchModal==="edit";
 const b=editing?(branches.find(x=>x.id===editBranchId)||branches[0]||null):null;
 return `<div class="guardoverlay" id="branchModalOverlay"><div class="guardcard branchmodal" role="dialog" aria-modal="true" style="max-height:90vh;overflow:auto">
  <h2>${editing?ownerT("تعديل فرع","Edit branch"):ownerT("إضافة فرع","Add branch")}</h2>
  ${editing?`<label>${ownerT("اختار الفرع","Choose branch")}</label><select id="editBranchSelect">${branches.map(x=>`<option value="${esc(x.id)}" ${b&&x.id===b.id?"selected":""}>${esc(x.name||x.id)}</option>`).join("")}</select>`:""}
  ${branchFormHTML(editing?"edit":"new",b)}
  <button type="button" id="${editing?"saveBranchBtn":"addBranchBtn"}">${editing?ownerT("حفظ التعديل","Save changes"):ownerT("إضافة فرع","Add branch")}</button>
  <button type="button" class="secondary" id="closeBranchModal">${ownerT("إلغاء","Cancel")}</button>
 </div></div>`;
}
function readBranchForm(prefix){
 const name=$("#"+prefix+"BranchName").value.trim();
 const latText=$("#"+prefix+"BranchLat").value.trim(),lngText=$("#"+prefix+"BranchLng").value.trim();
 let lat=latText===""?null:Number(latText),lng=lngText===""?null:Number(lngText),coordError="";
 const mapsLink=$("#"+prefix+"BranchMapsLink").value.trim();
 if((lat==null)!==(lng==null))coordError=ownerT("اكتب خط العرض وخط الطول مع بعض، أو سيبهم فاضيين","Enter latitude and longitude together, or leave both empty");
 else if(lat!=null&&!validCoords(lat,lng))coordError=ownerT("الإحداثيات دي مش صح","Those coordinates are not valid");
 if(lat==null&&lng==null&&mapsLink){const pt=parseMapsLink(mapsLink);if(pt){lat=pt.lat;lng=pt.lng;}}
 const phones=$("#"+prefix+"BranchPhones").value.split(/[,\n;]+/).map(x=>x.trim()).filter(Boolean);
 return {name,lat,lng,coordError,mapsLink,phones,radius:Number($("#"+prefix+"BranchRadius").value)||50};
}
function bindBranchForm(prefix){
 const ex=$("#"+prefix+"BranchExtract");if(ex)ex.onclick=()=>{const link=$("#"+prefix+"BranchMapsLink").value;const pt=parseMapsLink(link);if(!pt)return showMsg(isShortMapsLink(link)?ownerT("اللينك القصير هيتحل وقت الحفظ، وتقدر تحفظ الفرع من غير إحداثيات","The short link will be resolved when saving; you can also save without coordinates"):ownerT("معرفتش أطلع إحداثيات من اللينك، بس تقدر تحفظ الفرع من غيرها","Could not extract coordinates, but you can save the branch without them"),"good");$("#"+prefix+"BranchLat").value=pt.lat;$("#"+prefix+"BranchLng").value=pt.lng;captureFormDraft($("#"+prefix+"BranchLat"));captureFormDraft($("#"+prefix+"BranchLng"));scheduleSaveUiState();showMsg(t("extractDone"),"good");};
 const um=$("#"+prefix+"BranchUseMine");if(um)um.onclick=async()=>{try{const pt=await getPosition();$("#"+prefix+"BranchLat").value=pt.lat;$("#"+prefix+"BranchLng").value=pt.lng;captureFormDraft($("#"+prefix+"BranchLat"));captureFormDraft($("#"+prefix+"BranchLng"));scheduleSaveUiState();showMsg(ownerT("اتاخد موقعك الحالي كموقع الفرع","Current location set as branch location"),"good");}catch(e){showMsg(e.message,"err");}};
}
function viewBranches(){
  if(!isOwner()){$("#view").innerHTML=`<div class="card">${ownerT("الشاشة دي للمالك فقط","Owner only")}</div>`;return;}
  const branches=companyBranches();
  const sel=branches.find(b=>b.id===ownerSelectedBranchId)||null;
  const emps=sel?branchEmployees(sel.id):[];
  const mgr=sel?branchManagerUser(sel):null;
  const ordered=sel?[...(mgr?[mgr]:[]),...emps.filter(u=>!mgr||u.id!==mgr.id)]:[];
  $("#view").innerHTML=`
   <div class="card"><h2>${icon("building")} ${ownerT("الفروع","Branches")}</h2>
   ${branches.map(b=>`<div class="item attrow"><div><b>${esc(b.name||b.id)}</b>${branchHasLocation(b)?"":` <span class="badge b-rejected">${ownerT("من غير موقع — الحضور واقف","No location — check-in paused")}</span>`}<div class="muted">${branchEmployees(b.id).length} ${ownerT("موظف","employees")}${branchPhones(b).length?" · "+branchPhones(b).map(ph=>`<a href="tel:${esc(ph)}">${esc(ph)}</a>`).join(" · "):""}</div></div><button type="button" class="secondary small" data-branch-open="${esc(b.id)}">${ownerT("الموظفين","Employees")}</button></div>`).join("")||`<div class="empty">${ownerT("لسه مفيش فروع","No branches yet")}</div>`}
   <div class="row" style="margin-top:12px"><button type="button" id="openAddBranch">${ownerT("إضافة فرع","Add branch")}</button><button type="button" class="secondary" id="openEditBranch" ${branches.length?"":"disabled"}>${ownerT("تعديل فرع","Edit branch")}</button></div>
   </div>
   ${sel?`<div class="card"><h2>${esc(sel.name||sel.id)}</h2>${branchPhones(sel).length?`<div>${branchPhones(sel).map(ph=>`<a href="tel:${esc(ph)}">${esc(ph)}</a>`).join(" · ")}</div>`:""}${branchHasLocation(sel)?`<div><a href="https://www.google.com/maps?q=${sel.location.lat},${sel.location.lng}" target="_blank" rel="noopener">${ownerT("لوكيشن الفرع","Branch location")}</a></div>`:`<p class="msg err" style="display:block">${ownerT("الفرع ده من غير إحداثيات، محدش فيه هيعرف يسجل حضور لحد ما تضيف موقع الفرع من تعديل فرع","This branch has no coordinates; nobody there can check in until you add the branch location via Edit branch")}</p>`}
    <button type="button" class="secondary small" id="branchMapBtn">${icon("map")} ${ownerT("خريطة الفرع","Branch map")}</button>
    ${ordered.map(u=>{const open=expandedBranchEmployeeId===u.id;return `<div class="item"><button type="button" class="maprow" data-branch-emp-toggle="${esc(u.id)}" aria-expanded="${open}"><span class="personline">${avatarHTML(u)}<span class="maprow-main"><b>${esc(u.name)}</b>${suspendedBadgeHTML(u)}</span></span></button>${open?personFullHTML(u,mgr&&u.id===mgr.id?ownerT("مدير الفرع","Branch manager"):ownerT("موظف","Employee")):""}</div>`;}).join("")||`<div class="empty">${ownerT("مفيش موظفين في الفرع","No employees in branch")}</div>`}
   </div>`:""}
   ${branchModalHTML(branches)}`;
  document.querySelectorAll("[data-branch-open]").forEach(btn=>btn.onclick=()=>{ownerSelectedBranchId=btn.dataset.branchOpen;expandedBranchEmployeeId=null;render();});
  bindEmployeeStatusBtns();bindPasswordResetBtns();document.querySelectorAll("[data-branch-emp-toggle]").forEach(btn=>btn.onclick=()=>{expandedBranchEmployeeId=expandedBranchEmployeeId===btn.dataset.branchEmpToggle?null:btn.dataset.branchEmpToggle;render();});
  const bm=$("#branchMapBtn");if(bm)bm.onclick=()=>{ownerMapBranchId=sel.id;ownerSelectedBranchId=sel.id;navTo("map",{branchMap:true});};
  const oa=$("#openAddBranch");if(oa)oa.onclick=()=>{branchModal="add";clearFormDrafts(k=>k.includes("#newBranch"));render();};
  const oe=$("#openEditBranch");if(oe)oe.onclick=()=>{branchModal="edit";editBranchId=ownerSelectedBranchId||(branches[0]&&branches[0].id)||null;clearFormDrafts(k=>k.includes("#editBranch"));render();};
  const cm=$("#closeBranchModal");if(cm)cm.onclick=()=>{clearFormDrafts(k=>/#(new|edit)Branch/.test(k));branchModal=null;render();saveUiState();};
  const ov=$("#branchModalOverlay");if(ov)ov.onclick=e=>{if(e.target===ov){clearFormDrafts(k=>/#(new|edit)Branch/.test(k));branchModal=null;render();saveUiState();}};
  const es=$("#editBranchSelect");if(es)es.onchange=()=>{editBranchId=es.value;render();};
  bindBranchForm(branchModal==="edit"?"edit":"new");
  const ab=$("#addBranchBtn");if(ab)ab.onclick=async()=>{
   const f=readBranchForm("new");
   if(!f.name)return showMsg(ownerT("اكتب اسم الفرع","Enter branch name"),"err");
   if(!myProfile.companyId)return showMsg(ownerT("مفيش شركة مربوطة بالحساب","No company linked"),"err");
   if(f.coordError)return showMsg(f.coordError,"err");
   if(window.WORKORA_USE_BACKEND){try{const r=await callBackend("workoraAddBranch",{companyId:myProfile.companyId,name:f.name,location:{lat:f.lat,lng:f.lng,radius:f.radius,mapsLink:f.mapsLink||null},phones:f.phones,idempotencyKey:"branch_"+Date.now()+"_"+Math.random().toString(36).slice(2,8)});ownerSelectedBranchId=r.branchId;clearFormDrafts(k=>k.includes("#newBranch"));branchModal=null;showMsg(ownerT("اتضاف الفرع","Branch added"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");}return;}
   const ref=db.collection("branches").doc();const batch=db.batch();
   batch.set(ref,{companyId:myProfile.companyId,name:f.name,status:"active",location:{lat:f.lat,lng:f.lng,radius:f.radius,mapsLink:f.mapsLink||null},phones:f.phones,phone:f.phones[0]||null,createdBy:me.uid,createdAt:Date.now()});
   batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId:ref.id,actorUid:me.uid,action:"branch.create",targetType:"branch",targetId:ref.id,after:{name:f.name,phones:f.phones},createdAt:new Date().toISOString()});
   try{await batch.commit();ownerSelectedBranchId=ref.id;clearFormDrafts(k=>k.includes("#newBranch"));branchModal=null;showMsg(ownerT("اتضاف الفرع","Branch added"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");}
  };
  const sb=$("#saveBranchBtn");if(sb)sb.onclick=async()=>{
   const f=readBranchForm("edit");const target=branches.find(x=>x.id===editBranchId);
   if(!target)return showMsg(ownerT("اختار فرع الأول","Choose a branch first"),"err");
   if(!f.name)return showMsg(ownerT("اكتب اسم الفرع","Enter branch name"),"err");
   if(f.coordError)return showMsg(f.coordError,"err");
   if(window.WORKORA_USE_BACKEND){try{await callBackend("workoraEditBranch",{companyId:myProfile.companyId,branchId:target.id,name:f.name,location:{lat:f.lat,lng:f.lng,radius:f.radius,mapsLink:f.mapsLink||null},phones:f.phones});ownerSelectedBranchId=target.id;clearFormDrafts(k=>k.includes("#editBranch"));branchModal=null;showMsg(ownerT("اتعدل الفرع","Branch updated"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");}return;}
   const batch=db.batch();
   batch.update(db.collection("branches").doc(target.id),{name:f.name,location:{lat:f.lat,lng:f.lng,radius:f.radius,mapsLink:f.mapsLink||null},phones:f.phones,phone:f.phones[0]||null,updatedAt:Date.now()});
   batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId:target.id,actorUid:me.uid,action:"branch.update",targetType:"branch",targetId:target.id,after:{name:f.name,phones:f.phones},createdAt:new Date().toISOString()});
   try{await batch.commit();ownerSelectedBranchId=target.id;clearFormDrafts(k=>k.includes("#editBranch"));branchModal=null;showMsg(ownerT("اتعدل الفرع","Branch updated"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");}
  };
}
function ownerRetentionCard(){
  if(!isOwner())return "";
  const c=myCompany();const on=!!(c&&c.allowEmployeeHistoryRetention);
  return `<div class="card"><h2>${ownerT("بيانات الموظفين","Employee history")}</h2>
   <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="retentionCheckbox" ${on?"checked":""} style="width:auto"> ${ownerT("السماح بحفظ الموظف لبياناته","Allow employee to keep history")}</label>
   <p class="muted">${ownerT("لو مش مفعّلة، الشهر السابق يختفي من حساب الموظف من بداية يوم 2 في الشهر اللي بعده، والبيانات نفسها ما تتمسحش من الشركة.","If off, previous month hides from employee from day 2 of next month; company data is never deleted.")}</p>
   <p class="muted">${ownerT("التغيير بيتحفظ فورًا وبيتسجل في سجل التدقيق. بيانات الشهر اللي فات ما تتمسحش من الشركة أبدًا.","Saved immediately with an audit record. Previous-month company data is never deleted.")}</p>
  </div>`;
}
function retentionVisibleFrom(allow,now=new Date()){
 if(allow)return "0000-01-01";
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).reduce((a,p)=>(a[p.type]=p.value,a),{});
 const y=+parts.year,m=+parts.month,d=+parts.day,pad=n=>String(n).padStart(2,"0");
 // workora63 payroll-aligned: day 1 -> 26th of month-2; day>=2 -> 26th of previous month.
 if(d===1){const mm=m-2,py=mm<1?y-1:y,pm=mm<1?mm+12:mm;return `${py}-${pad(pm)}-26`;}
 const pm=m===1?12:m-1,py=m===1?y-1:y;return `${py}-${pad(pm)}-26`;
}
function bindOwnerRetention(){
  const cb=$("#retentionCheckbox");if(!cb)return;
  cb.onchange=async()=>{
   const allow=cb.checked,visibleFrom=retentionVisibleFrom(allow);
   if(!myProfile.companyId){cb.checked=!allow;return showMsg(ownerT("مفيش شركة مربوطة بالحساب","No company linked"),"err");}
   cb.disabled=true;
   if(window.WORKORA_USE_BACKEND){try{await callBackend("workoraSetRetention",{companyId:myProfile.companyId,allow});showMsg(allow?ownerT("اتسمح للموظفين يحتفظوا ببياناتهم","Employees may keep history"):ownerT("الشهر اللي فات هيختفي من حساب الموظف من يوم 2، ومش هيتمسح من الشركة","Previous month will hide from employees from day 2; company data kept"),"good");}catch(e){cb.checked=!allow;showMsg(e.message||t("errGeneric"),"err");}cb.disabled=false;return;}
   const batch=db.batch();
   batch.update(db.collection("companies").doc(myProfile.companyId),{allowEmployeeHistoryRetention:allow,employeeHistoryVisibleFrom:visibleFrom,updatedAt:new Date().toISOString(),updatedBy:me.uid});
   batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId:null,actorUid:me.uid,action:"company.retention.change",targetType:"company",targetId:myProfile.companyId,after:{allowEmployeeHistoryRetention:allow,employeeHistoryVisibleFrom:visibleFrom},createdAt:new Date().toISOString()});
   try{await batch.commit();showMsg(allow?ownerT("اتسمح للموظفين يحتفظوا ببياناتهم","Employees may keep history"):ownerT("الشهر اللي فات هيختفي من حساب الموظف من يوم 2، ومش هيتمسح من الشركة","Previous month will hide from employees from day 2; company data kept"),"good");}
   catch(e){cb.checked=!allow;showMsg(e.message||t("errGeneric"),"err");}
   cb.disabled=false;
  };
}

// ---------- الهيكل الرئيسي ----------
function tabsFor(){
 if(isOwner())return [["home",t("tabHome")],["employees",ownerT("المديرين","Managers")],["schedule",t("tabSchedule")],["requests",t("tabRequests")],["leaves",t("tabLeaves")],["payroll",t("tabPayroll")],["map",t("tabMap")],["chat",t("tabChat")],["branches",ownerT("الفروع","Branches")],["archive",ownerT("الأرشيف","Archive")],["settings",t("tabSettings")]];
 return (myProfile.role==="manager"||myProfile.role==="branch_manager")
  ?[["home",t("tabHome")],["employees",t("tabEmployees")],["schedule",t("tabSchedule")],["requests",t("tabRequests")],["leaves",t("tabLeaves")],["payroll",t("tabPayroll")],["map",t("tabMap")],["chat",t("tabChat")],["mydata",t("tabMyData")],["archive",ownerT("الأرشيف","Archive")],["settings",t("tabSettings")]]
  :[["home",t("tabHome")],["month",t("tabMonth")],["myrequests",t("tabMyRequests")],["chat",t("tabChat")],["settings",t("tabSettings")]];
}
let renderQueued=false;
const RENDER_TABS={locations:["map","home","archive"],avatars:["home","employees","chat","map","mydata","settings","branches","archive"],salaryHistory:["payroll","employees","mydata","archive"],payrollSnapshots:["payroll","archive"],payrollMonthControls:["payroll","archive"],payrollAllocations:["payroll","archive"],payrollCorrections:["payroll","archive"],adjustments:["payroll","employees","mydata","archive"],leaves:["leaves","home","employees","mydata","month","archive"],schedules:["schedule","home","employees","mydata","month","archive"],officialOccasions:["home","employees","settings","mydata","month","payroll"],chatManagers:["chat"],chatBranch:["chat"],requests:["requests","home","mydata","myrequests","archive"],attendance:["home","employees","mydata","month","payroll","archive","map"],users:["home","employees","requests","chat","map","mydata","branches","archive"],memberships:["home","employees","branches","archive","payroll","leaves","month","mydata"],branches:["home","employees","map","branches","archive","payroll"]};
function scheduleRender(name){if(name&&RENDER_TABS[name]&&!RENDER_TABS[name].includes(tab))return;if(renderQueued)return;renderQueued=true;setTimeout(()=>{renderQueued=false;if(myProfile)render();},200);}
function render(){
 if(!myProfile)return;
 captureAllFormDrafts();
 const savedReqInputs={};
 if(tab==="requests")document.querySelectorAll('#view input[id^="c-"],#view input[id^="ded-"]').forEach(i=>{if(i.value)savedReqInputs[i.id]=i.value;});
 if(schedDirty&&tab==="schedule"&&document.querySelector("[data-sched-uid]"))return;
 const keepScrollY=(lastRenderedTab===tab)?window.scrollY:0;
 const activeId=document.activeElement&&document.activeElement.id;
 const selStart=(activeId==="chatInput"||activeId==="empSearch")?document.activeElement.selectionStart:null;
 currentScreen={kind:"app"};try{if(!history.state||history.state.workoraTab!==tab)history.replaceState({workoraTab:tab},"","#"+tab);}catch(e){}
 const tabs=tabsFor();
 if(!tabs.some(([k])=>k===tab))tab="home";
 $("#tabs").classList.remove("hidden");
  const PRIMARY=["home","employees","requests","chat"];
  const isMgr=isManagerLike();
  const badge=k=>k==="requests"&&!isOwner()&&pendingCount()?`<span class="navbadge">${pendingCount()}</span>`:k==="chat"&&chatUnread()?`<span class="navbadge">${Math.min(chatUnread(),99)}${chatUnread()>99?"+":""}</span>`:"";
  const navBtn=([k,l],cls)=>`<button data-tab="${k}" class="${cls||""} ${tab===k?"active":""}" aria-current="${tab===k?"page":"false"}">${icon(TAB_ICONS[k]||"home")}<span class="navlabel">${l}</span>${badge(k)}</button>`;
  const secondary=isMgr?tabs.filter(([k])=>!PRIMARY.includes(k)):[];
  $("#tabs").innerHTML=`<div class="brand"><img src="${WORKORA_LOGO}" alt="WORKORA"><div class="wordmark">WORKORA</div><div class="tagline">People. Operations. One Platform.</div></div>`
    +tabs.map(t2=>navBtn(t2,isMgr&&!PRIMARY.includes(t2[0])?"nav-secondary":"")).join("")
    +(isMgr?`<button type="button" id="moreBtn" class="nav-more ${secondary.some(([k])=>k===tab)?"active":""}" aria-haspopup="true" aria-expanded="false">${icon("more")}<span class="navlabel">${t("tabMore")}</span></button>`:"");
  document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>navTo(b.dataset.tab));
  const moreBtn=$("#moreBtn");
  if(moreBtn)moreBtn.onclick=()=>{
    let sheet=$("#moreSheet");
    if(sheet){sheet.remove();moreBtn.setAttribute("aria-expanded","false");return;}
    sheet=document.createElement("div");sheet.id="moreSheet";sheet.className="moresheet";sheet.setAttribute("role","menu");
    sheet.innerHTML=secondary.map(t2=>navBtn(t2,"moreitem")).join("");
    document.body.appendChild(sheet);moreBtn.setAttribute("aria-expanded","true");
    sheet.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{sheet.remove();navTo(b.dataset.tab);});
    setTimeout(()=>document.addEventListener("click",function h(e){if(!sheet.contains(e.target)&&e.target!==moreBtn&&!moreBtn.contains(e.target)){sheet.remove();document.removeEventListener("click",h);}}),0);
  };
 const views={archive:viewArchive,branches:viewBranches,home:viewHome,employees:viewEmployees,schedule:viewSchedule,requests:viewRequests,leaves:viewLeaves,payroll:viewPayroll,map:viewMap,settings:()=>isManagerLike()?viewSettings():viewEmpSettings(),month:viewMonth,mydata:viewMyData,myrequests:viewMyRequests,chat:viewChat};
 $("#app").innerHTML=`
  <div class="topbar"><div class="topbar-user">${avatarHTML(myProfile)}<div><b>${t("hello")} <span class="bidi">${esc(myProfile.name)}</span></b> <span class="muted">· ${isOwner()?ownerT("المالك","Owner"):((myProfile.role==="manager"||myProfile.role==="branch_manager")?t("manager"):(myProfile.jobTitle?esc(myProfile.jobTitle):t("employee")))}</span><div class="muted">${DAYS[new Date().getDay()]}، ${new Date().toLocaleDateString(locale())}</div></div></div>
  <div class="topbar-actions"><button class="secondary themebtn-top" data-theme-toggle aria-pressed="${workoraTheme()==="dark"}" onclick="toggleWorkoraTheme()" aria-label="Theme">${workoraTheme()==="dark"?ICONS.sun:ICONS.moon}</button><button class="secondary" id="logout">${t("logout")}</button></div></div>
  ${msgHTML()}
  <div id="view"></div>`;
 $("#logout").onclick=()=>{clearUiState(me&&me.uid);auth.signOut();};
 try{(views[tab]||viewHome)();}
 catch(e){console.error("render",tab,e);const v=$("#view");if(v)v.innerHTML=`<div class="card"><h2>${ownerT("الصفحة دي ماتحملتش","This page failed to load")}</h2><p class="muted">${ownerT("فيه بيانات ماتحملتش، حدّث الصفحة وحاول تاني. باقي التطبيق شغال.","Some data failed to load; refresh and try again. The rest of the app works.")}</p><button type="button" onclick="render()">${ownerT("حاول تاني","Retry")}</button></div>`;}
 restoreFormDrafts();
 Object.entries(savedReqInputs).forEach(([id,v])=>{const i=document.getElementById(id);if(i&&!i.value)i.value=v;});
 if((activeId==="chatInput"&&tab==="chat")||(activeId==="empSearch"&&tab==="employees")){const i=$("#"+activeId);if(i){i.focus();try{i.setSelectionRange(selStart,selStart);}catch(e){}}}
 lastRenderedTab=tab;
 if(uiRestoreScroll!=null)applyPendingScrollRestore();
 else if(keepScrollY>0&&Math.abs(window.scrollY-keepScrollY)>2)window.scrollTo(0,keepScrollY);
 scheduleSaveUiState();
}
function requesterRole(r){const u=cache.users.find(x=>x.id===r.uid);return u?roleOfUser(u):null;}
function reqTime(r){const v=r&&(r.createdAt??r.requestedAt);if(typeof v==="number")return v;if(v&&typeof v.toMillis==="function")return v.toMillis();if(v&&typeof v.seconds==="number")return v.seconds*1000;const n=Date.parse(v||"");return Number.isFinite(n)?n:0;} // workora62 legacy timestamps
function requestInManagerScope(r){if(!myProfile||!myProfile.branchId)return false;if(r.branchId)return r.branchId===myProfile.branchId;const m=(cache.memberships||[]).find(x=>x.uid===r.uid&&x.companyId===myProfile.companyId);if(m)return m.role==="employee"&&m.branchId===myProfile.branchId;const u=cache.users.find(x=>x.id===r.uid);return !!u&&branchOfUser(u)===myProfile.branchId&&roleOfUser(u)==="employee";} // workora62 legacy null-branch: own-branch employee only
function isManagerRequest(r){const role=requesterRole(r);return role==="branch_manager"||role==="manager";}
function ownerPendingRequests(){return cache.requests.filter(r=>r.status==="pending"&&isManagerRequest(r));}
function canDecideRequest(r){if(!me||r.uid===me.uid)return false;if(isOwner())return isManagerRequest(r);if(!isBranchManager()||!myProfile.branchId)return false;const role=requesterRole(r);return requestInManagerScope(r)&&role!=="branch_manager"&&role!=="manager"&&role!=="company_owner"&&role!=="owner";} // workora62 manager: own-branch employees only (legacy null branch resolved by Backend from membership)
function pendingCount(){return isOwner()?ownerPendingRequests().length:cache.requests.filter(r=>r.status==="pending"&&canDecideRequest(r)).length;}
function employeeOptions(sel=""){return scopedEmployees().map(u=>`<option value="${u.id}" ${u.id===sel?"selected":""}>${esc(u.name)}</option>`).join("");}
function userName(uid){const u=cache.users.find(x=>x.id===uid);return u?u.name:"—";}
function fmtTime(ts){return ts?new Date(ts).toLocaleTimeString(locale(),{hour:"numeric",minute:"2-digit"}):"—";}
// حضور اليوم للموظف: تاريخ الشغل الحالي بس. قبل 6 الفجر الشيفت
// المسائي تابع لامبارح (workDateFor)، وبعد 6 الفجر سجل امبارح
// ما يظهرش في حالة النهاردة خالص ويفضل في الشهر/المرتبات بس.
function attendanceForToday(u,now=new Date()){
 const wd=workDateFor(u,now);
 const rec=cache.attendance.find(a=>a.uid===u.id&&a.date===wd&&(a.checkIn||a.checkOut));
 if(rec)return rec;
 // workora62/75: after midnight the workday has not rolled over yet (6am).
 // An employee who actually worked yesterday and checked out — even if
 // the schedule/profile does not say "evening" — is checked out, never
 // "not arrived yet". Actual attendance beats the schedule guess.
 if(now.getHours()<6){
  const y=addDays(dateKey(now),-1);
  return cache.attendance.find(a=>a.uid===u.id&&a.date===y&&(a.checkIn||a.checkOut))||null;
 }
 return null;
}
function missedCheckoutYesterday(u,wd,now=new Date()){
 // workora77: after 02:00 an open record is auto-checked-out, not a
 // missed checkout. Only a record still open before its cutoff counts.
 const y=addDays(wd,-1);
 return cache.attendance.find(a=>a.uid===u.id&&a.date===y&&attendanceIsOpen(a,now.getTime()))||null;
}
// workora63 open-record precedence: yesterday's still-open record wins for
// checkout when it was an evening / manager 3-or-4 shift, or before 06:00,
// and check-in was within the last 20h. A morning employee who forgot
// yesterday's checkout checks in normally today (no yesterday checkout).
function openAttendanceDate(now=new Date()){
 if(!me||!myProfile)return null;
 const wd=workDateFor(myProfile,now);
 const todayAtt=cache.attendance.find(a=>a.uid===me.uid&&a.date===wd);
 // workora75: in the small hours an open yesterday evening record wins
 // over any today-dated record (misbound/manual), so checkout binds to
 // the shift that actually started yesterday and ends 02:00.
 if(now.getHours()<6&&wd===dateKey(now)){
  const y0=addDays(wd,-1);
  const att0=cache.attendance.find(a=>a.uid===me.uid&&a.date===y0&&a.checkIn&&!a.checkOut);
  if(att0&&now.getTime()-Number(att0.checkIn)<=20*3600*1000)return y0; // workora77 any shift, auto-out 02:00
 }
 if(todayAtt&&todayAtt.checkIn&&!todayAtt.checkOut)return wd;
 if(todayAtt&&todayAtt.checkIn)return null; // already checked in+out today
 const y=addDays(wd,-1);
 if(y<addDays(dateKey(now),-1))return null;
 let att=cache.attendance.find(a=>a.uid===me.uid&&a.date===y&&a.checkIn&&!a.checkOut);
 if(!att){const pend=loadOfflineQueue().find(x=>x.kind==="in"&&x.date===y&&!x.gpsDenied);if(pend)att={checkIn:pend.recordedAt};}
 if(!att)return null;
 const ci=typeof att.checkIn==="number"?att.checkIn:new Date(att.checkIn).getTime();
 if(!Number.isFinite(ci)||now.getTime()-ci>20*3600*1000||ci>now.getTime()+5*60000)return null;
 const schedY=scheduleFor(myProfile,y);
 if(schedY!=="off"||now.getHours()<6)return y; // workora77 morning OT/evening/manager all cap 02:00
 return null;
}
// الحضور الفعلي يكسب دايماً على يوم الأوف/الإجازة في العرض:
// لو الموظف جه وسجل حضور في يوم أوفه، المدير لازم يشوفه حاضر.
function offlineInfo(a){
 const parts=[];
 if(a&&a.offlineIn)parts.push(icon("offline")+" "+t("offlineBadge")+" · "+t("offlineDetail",{rec:fmtTime(a.offlineInRecordedAt||a.checkIn),up:fmtTime(a.offlineInUploadedAt),d:a.inDistance??"—"}));
 if(a&&a.offlineOut)parts.push(icon("offline")+" "+t("offlineBadge")+" · "+t("offlineDetail",{rec:fmtTime(a.offlineOutRecordedAt||a.checkOut),up:fmtTime(a.offlineOutUploadedAt),d:a.outDistance??"—"}));
 return parts.length?"<br>"+parts.join("<br>"):"";
}
function todayStatus(u,now=new Date()){
 const wd=workDateFor(u,now);const a=attendanceForToday(u,now);const outAt=effectiveCheckOut(a,now.getTime());
 if(attendanceIsOpen(a,now.getTime()))return{a,kind:"present",label:t("presentSince")+" "+fmtTime(a.checkIn)+offlineInfo(a),badge:t("checkedInBadge"),cls:"b-approved"};
 if(a&&outAt)return{a,kind:"out",label:t("checkedOutAt")+" "+fmtTime(outAt)+(a.checkIn?" · "+t("presentSince")+" "+fmtTime(a.checkIn):"")+offlineInfo(a),badge:t("checkedOutBadge"),cls:"b-pending"};
 const missed=missedCheckoutYesterday(u,wd,now)?" · "+t("missedCheckoutYesterday"):"";
 const lv=leaveOn(u.id,wd);
 if(lv)return{a:null,kind:"leave",label:(isWeeklyLeave(lv)?t("weeklyLeave"):t("leave"))+missed,badge:isWeeklyLeave(lv)?t("weeklyLeave"):t("leave"),cls:"b-pending"};
 if(isOffDay(u,wd))return{a:null,kind:"off",label:t("dayOff")+missed,badge:t("dayOff"),cls:"b-rejected"};
 return{a:null,kind:"absent",label:t("notArrived")+missed,badge:t("notArrived"),cls:"b-rejected"};
}



// ---------- الشات (workora62): المدير عنده شاتين ----------
// «شات المديرين» audience=managers: الأونر + مديرين الفروع بس.
// «شات الموظفين» audience=branch: مدير الفرع + موظفين نفس الفرع بس،
// والأونر بره الشات ده. الموظف يشوف شات فرعه بس.
const CHAT_MAX=500;
function isBranchManager(){return !!myProfile&&(myProfile.role==="manager"||myProfile.role==="branch_manager");}
function chatRoomsFor(){return isOwner()?["managers"]:isBranchManager()?["managers","branch"]:["branch"];}
function activeChatRoom(){const rooms=chatRoomsFor();if(!rooms.includes(chatRoom))chatRoom=rooms[0];return chatRoom;}
function chatCache(room){return room==="managers"?cache.chatManagers:cache.chatBranch;}
function chatReadKey(room){return "attendance-chat-read:"+(me?me.uid:"device")+":"+room;}
function chatLastRead(room){
 try{
  const v=localStorage.getItem(chatReadKey(room));
  if(v!=null)return Number(v)||0;
  if(room==="managers"){const legacy=localStorage.getItem("attendance-chat-read:"+(me?me.uid:"device"));if(legacy!=null)return Number(legacy)||0;}
  return null;
 }catch(e){return 0;}
}
function markChatRead(room){
 room=room||activeChatRoom();
 const latest=chatCache(room).reduce((m,c)=>Math.max(m,c.createdAt||0),0);
 try{localStorage.setItem(chatReadKey(room),String(Math.max(latest,Date.now())));}catch(e){}
}
function chatUnread(room){
 if(!me)return 0;
 if(room){
  if(tab==="chat"&&room===activeChatRoom())return 0;
  const last=chatLastRead(room);if(last==null)return 0;
  return chatCache(room).filter(c=>c.uid!==me.uid&&(c.createdAt||0)>last).length;
 }
 return chatRoomsFor().reduce((sum,r)=>sum+chatUnread(r),0);
}
function visibleChat(room){
 room=room||activeChatRoom();
 if(room==="managers")
  return cache.chatManagers.filter(c=>c.audience==="managers"||(!c.audience&&(c.role==="owner"||c.role==="company_owner"||c.role==="manager"||c.role==="branch_manager")));
 return cache.chatBranch.filter(c=>c.audience==="branch"&&c.branchId===myProfile.branchId);
}
function chatSorted(room){return visibleChat(room).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));}
function canDeleteChat(c,room){
 if(c.uid===me.uid)return true;
 if(room==="managers")return isOwner();
 return isBranchManager()&&c.branchId===myProfile.branchId;
}
function checkChatNotifications(room){
 const msgs=chatCache(room);
 if(firstChatLoad[room]){
  msgs.forEach(c=>seenChat.add(room+":"+c.id));
  if(chatLastRead(room)==null)markChatRead(room);
  firstChatLoad[room]=false;return;
 }
 msgs.forEach(c=>{
  const key=room+":"+c.id;
  if(seenChat.has(key))return;seenChat.add(key);
  if(c.uid===me.uid)return;
  if(tab==="chat"&&room===activeChatRoom()){markChatRead(room);return;}
  const roomLabel=room==="managers"?ownerT("شات المديرين","Managers chat"):ownerT("شات الموظفين","Employees chat");
  notify(roomLabel+" · "+(c.name||t("employee")),String(c.text||"").slice(0,120));
 });
}
function viewChat(){
 const room=activeChatRoom();markChatRead(room);
 const el=$("#view");const msgs=chatSorted(room);
 const isMgrRoom=room==="managers";
 const title=isMgrRoom?ownerT("شات الأونر والمديرين","Owner & managers chat")
   :(isBranchManager()?ownerT("شات الموظفين","Employees chat"):t("chatTitle").trim());
 const note=isMgrRoom?ownerT("الشات ده للأونر والمديرين بس.","Owner and managers only.")
   :(isBranchManager()?ownerT("الشات ده لمدير الفرع وموظفين الفرع بس.","Branch manager and branch employees only."):t("chatNote"));
 const roomTabs=isBranchManager()?`<div class="chattabs" role="tablist">
   <button type="button" role="tab" aria-selected="${room==="managers"}" class="secondary${room==="managers"?" active":""}" data-chat-room="managers">${ownerT("شات المديرين","Managers chat")}${chatUnread("managers")?` <span class="navbadge">${Math.min(chatUnread("managers"),99)}</span>`:""}</button>
   <button type="button" role="tab" aria-selected="${room==="branch"}" class="secondary${room==="branch"?" active":""}" data-chat-room="branch">${ownerT("شات الموظفين","Employees chat")}${chatUnread("branch")?` <span class="navbadge">${Math.min(chatUnread("branch"),99)}</span>`:""}</button>
  </div>`:"";
 el.innerHTML=`<div class="card"><h2>${icon("chat")} ${title}</h2><p class="muted">${note}</p>${roomTabs}
  <div class="chatbox" id="chatBox">${msgs.length?msgs.map(c=>{
   const own=c.uid===me.uid;const d=new Date(c.createdAt||0);
   const when=(dateKey(d)===todayKey()?"":d.toLocaleDateString(locale())+" · ")+fmtTime(c.createdAt);
   const canDel=canDeleteChat(c,room);
   const sender=cache.users.find(x=>x.id===c.uid);
   const senderRole=(typeof membershipAny==="function"&&membershipAny(c.uid)||{}).role||(sender&&sender.role);
   return `<div class="chatrow${own?" own":""}">${avatarHTML(sender||{id:c.uid,name:"—"},"avatar-sm")}<div class="bubble${own?" own":""}">
    ${own?"":`<div class="chatname">${esc((sender&&sender.name)||"—")}${(senderRole==="manager"||senderRole==="branch_manager")?" · "+t("manager"):""}</div>`}
    <div class="chattext">${esc(c.text)}</div>
    <div class="chattime">${when}${canDel?` <button type="button" class="chatdel" data-del-chat="${c.id}" title="${t("chatDelete")}" aria-label="${t("chatDelete")}">${icon("x")}</button>`:""}</div>
   </div></div>`;}).join(""):`<div class="empty">${t("chatEmpty")}</div>`}</div>
  <div class="chatcomposer"><textarea id="chatInput" rows="1" maxlength="${CHAT_MAX}" placeholder="${t("chatPlaceholder")}">${esc(chatDrafts[room]||"")}</textarea>
  <button id="chatSend">${t("chatSend")}</button></div></div>`;
 const box=$("#chatBox");
 if(box){
  if(chatScrollBottom)box.scrollTop=box.scrollHeight;
  else if(uiChatScroll[room])box.scrollTop=uiChatScroll[room].top;
  box.onscroll=()=>{chatScrollBottom=box.scrollHeight-box.scrollTop-box.clientHeight<80;
   uiChatScroll[room]={top:Math.round(box.scrollTop),bottom:chatScrollBottom};scheduleSaveUiState();};
 }
 document.querySelectorAll("[data-chat-room]").forEach(b=>b.onclick=()=>{chatRoom=b.dataset.chatRoom;enterChatScroll();render();saveUiState();});
 const input=$("#chatInput");
 input.oninput=()=>{chatDrafts[room]=input.value;scheduleSaveUiState();};
 input.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat();}};
 $("#chatSend").onclick=sendChat;
 document.querySelectorAll("[data-del-chat]").forEach(b=>b.onclick=()=>db.collection("chat").doc(b.dataset.delChat).delete().catch(err=>showMsg(/permission/i.test(err.message||"")?ownerT("مش مسموح تمسح الرسالة دي","You cannot delete this message"):err.message,"err")));
}
async function sendChat(){
 const room=activeChatRoom();
 const input=$("#chatInput");const text=(input?input.value:chatDrafts[room]||"").trim();
 if(!text)return;
 if(text.length>CHAT_MAX){showMsg(t("chatTooLong"),"err");return;}
 chatDrafts[room]="";clearFormDraftIds(["chatInput"]);if(input)input.value="";
 try{
  requireCompany();
  if(room==="branch"&&!myProfile.branchId)throw new Error(ownerT("الحساب ده مش مربوط بفرع، كلم المالك يربط الحساب الأول","Account is not linked to a branch"));
  const payload={uid:me.uid,companyId:myProfile.companyId||null,branchId:room==="managers"?null:myProfile.branchId,audience:room,name:myProfile.name,role:myProfile.role,text,createdAt:Date.now()};
  const ref=await db.collection("chat").add(payload);
  const bucket=room==="managers"?"chatManagers":"chatBranch";
  if(!cache[bucket].some(c=>c.id===ref.id))cache[bucket]=[...cache[bucket],{id:ref.id,...payload}];
  markChatRead(room);chatScrollBottom=true;render();
 }catch(e){chatDrafts[room]=text;showMsg(/permission/i.test(e.message||"")?ownerT("مش مسموح تبعت في الشات ده، اتأكد إن حسابك مربوط بالشركة والفرع","You cannot send in this chat; check your company/branch link"):e.message||t("errGeneric"),"err");render();}
}

function selfPanelHTML(){
 const openDate=openAttendanceDate(); // workora63 yesterday open record -> checkout for that date
 const wd=openDate||workDateFor(myProfile);
 const _reqType0=((formDrafts[formDraftContext()+"#reqType"]||{}).v)||reqDraft.type;
 const _reqLeave0=((formDrafts[formDraftContext()+"#reqLeaveType"]||{}).v)||reqDraft.leaveType||"annual";
 const att=cache.attendance.find(a=>a.uid===me.uid&&a.date===wd);
 const pendIn=pendingOffline(wd,"in"),pendOut=pendingOffline(wd,"out");
 const pendList=loadOfflineQueue();
 const attOut=effectiveCheckOut(att);
 const pendingCheckout=attendanceIsOpen(att)?cache.requests.find(r=>r.uid===me.uid&&(r.type==="checkout-away"||r.type==="checkout-early")&&r.date===wd&&r.status==="pending"):null;
 const otReq=overtimeRequest(me.uid,wd);
 const track=trackingAllowed(myProfile);
 const nextShift=nextShiftInfo();
 return `
  <div class="card center">
   ${avatarHTML(myProfile,"avatar-xl")}<div><b>${esc(myProfile.name)}</b></div>
   ${myProfile.role==="employee"&&myProfile.jobTitle?`<div class="muted">${esc(myProfile.jobTitle)}</div>`:""}
   <div class="clock" id="clock"></div>
   <p class="sub">${t("todayShift")}: ${shiftLabelFor(myProfile,wd)}${officialBadgeHTML(wd)}</p>
   ${nextShift?`<p class="sub"> ${t("nextShiftInfo",{shift:shiftCodeLabel(myProfile,nextShift.shift),day:DAYS[nextShift.start.getDay()],time:fmtTime(nextShift.start.getTime())})}</p>`:""}
   ${openDate&&openDate!==todayKey()?`<p class="sub"><b>${ownerT("انصراف شيفت امبارح","Yesterday shift checkout")} · ${esc(openDate)}</b></p>`:""}
   <p class="sub">${att?(attOut?t("checkedOutMsg")+" "+fmtTime(attOut):t("presentMsg")+" "+fmtTime(att.checkIn)):pendIn?t("presentMsg")+" "+fmtTime(pendIn.recordedAt):t("notCheckedIn")}</p>
   ${pendList.map(x=>`<p class="muted">${icon("offline")} <span class="badge b-pending">${t("offlinePending")}</span> ${x.kind==="in"?t("checkIn"):t("checkOut")} · ${fmtTime(x.recordedAt)} ${x.distance==null?" · "+gpsErrorLabel(x.gpsError)+"، "+ownerT("مستني موافقة المدير","awaiting manager approval"):" · "+x.distance+" "+t("meter")}<br>${t("offlineSaved")}</p>`).join("")}
   ${pendList.length?`<button class="secondary" id="syncOfflineNow">${t("offlineUploadNow")}</button>${offlineSyncError?`<p class="muted" style="color:var(--danger)">${esc(offlineSyncError)}</p>`:""}`:""}
   ${!att&&!pendIn?`<button id="checkin" ${workLoc()?"":"disabled"}>${t("checkIn")}</button>`:""}
   ${(attendanceIsOpen(att)||pendIn)&&!pendOut?`<button id="checkout" class="danger" ${pendingCheckout||!workLoc()?"disabled":""}>${pendingCheckout?t("statusPending"):t("checkOut")}</button>`:""}
   ${pendingCheckout?`<p class="muted"> ${t(pendingCheckout.type==="checkout-early"?"earlyCheckoutPending":"checkoutAwayPending",{time:fmtTime(pendingCheckout.requestedAt||pendingCheckout.createdAt)})}</p>`:""}
   ${otReq?`<p class="muted"><b>${t("reqOvertimeLabel")}:</b> ${t(otReq.status==="approved"?"overtimeApproved":otReq.status==="rejected"?"overtimeRejected":"overtimePending")}</p>`:(att&&att.checkIn&&!isManagerProfile(myProfile)?`<p class="muted">${ownerT("الأوفرتايم: بيظهر طلب للمدير تلقائيًا بعد ساعة إضافية كاملة فوق الشيفت، ومش بيتحسب غير بموافقته.","Overtime: a manager request appears automatically after one full extra hour and counts only if approved.")}</p>`:"")}
   <p class="muted" id="locInfo">${workLoc()?t("checkInOnlyWithin",{r:workLoc().radius,place:esc(workLoc().placeName||t("workplace"))}):ownerT("فرعك لسه من غير موقع محفوظ، تسجيل الحضور واقف لحد ما الأونر يضيف إحداثيات الفرع من صفحة الفروع","Your branch has no saved location yet; check-in is paused until the owner adds the branch coordinates")}</p>
   <p class="muted">${track.ok?"":""} ${track.reason}</p>
   <button class="secondary" id="sendLoc">${isManagerLike()?ownerT("ابعت موقعي الحالي للأونر","Send my current location to the owner"):t("sendMyLocation")}</button>
   ${notificationButtonHTML()}
   <p class="muted">${t("notifNote")}</p>
   <p class="muted">${t("reminderNote")}</p>
  </div>
  <div class="card"><h2>${t("myWeekSchedule")}</h2>${weekStripHTML(myProfile,weekStartOf(wd))}</div>
  <div class="card"><h2>${t("requestPermission")}</h2>
   <label>${t("reqType")}</label>
   <select id="reqType"><option value="late" ${_reqType0==="late"?"selected":""}>${t("reqLate")}</option><option value="early" ${_reqType0==="early"?"selected":""}>${ownerT("انصراف بدري (بإذن، خصم ساعة بساعة)","Early checkout (with permission, hour-for-hour deduction)")}</option><option value="leave" ${_reqType0==="leave"?"selected":""}>${t("reqLeave")}</option></select>
   <div id="reqLeaveTypeWrap" ${_reqType0==="leave"?"":"hidden"}><label>${ownerT("نوع الإجازة","Leave type")}</label>
   <select id="reqLeaveType">${[["annual",t("leaveAnnual")],["casual",t("leaveCasual")],["sick",t("leaveSick")],["unpaid",t("leaveUnpaid")]].map(([v,l])=>`<option value="${v}" ${_reqLeave0===v?"selected":""}>${l}</option>`).join("")}</select></div>
   ${_reqType0==="leave"?leaveBalanceHTML(myProfile):""}
   <label>${t("date")}</label><input type="date" id="reqDate" value="${esc(reqDraft.date||todayKey())}">
   <label>${t("reqReason")}</label><textarea id="reqReason" placeholder="${t("writeReason")}">${esc(reqDraft.reason||"")}</textarea>
   <button id="sendReq">${t("sendRequest")}</button>
  </div>`;
}
function bindSelfPanel(){
 const tick=()=>{const c=$("#clock");if(c)c.textContent=new Date().toLocaleTimeString(locale(),{hour:"numeric",minute:"2-digit",second:"2-digit"});};
 tick();if(window.__workoraClockTimer)clearInterval(window.__workoraClockTimer);window.__workoraClockTimer=setInterval(tick,1000);
 bindNotificationButton();
 const ci=$("#checkin");if(ci)ci.onclick=()=>doCheck("in");
 const co=$("#checkout");if(co)co.onclick=()=>doCheck("out");
 const _son=$("#syncOfflineNow");if(_son)_son.onclick=async()=>{_son.disabled=true;_son.textContent=t("offlineSyncing");await syncOfflineQueue(true);if(myProfile)render();};
 $("#sendLoc").onclick=async()=>{try{const p=await getPosition();await saveLocation(p);showMsg(t("locationSent"),"good");}catch(e){showMsg(e.message,"err");}};
 const saveReqDraft=()=>{reqDraft={type:$("#reqType").value,date:$("#reqDate").value,reason:$("#reqReason").value,leaveType:($("#reqLeaveType")||{}).value||"annual"};
  const w=$("#reqLeaveTypeWrap");if(w)w.hidden=reqDraft.type!=="leave";};
 ["reqType","reqDate","reqReason","reqLeaveType"].forEach(id=>{const el=$("#"+id);if(el){el.addEventListener("input",saveReqDraft);el.addEventListener("change",saveReqDraft);}});
 $("#sendReq").onclick=async()=>{
  saveReqDraft();
  const reason=reqDraft.reason.trim();
  if(!reason)return showMsg(t("writeReqReason"),"err");
  if(!reqDraft.date)return showMsg(ownerT("اختار تاريخ الطلب","Pick the request date"),"err");
  const btn=$("#sendReq");btn.disabled=true;
  try{
   requireCompany();
   if(!myProfile.branchId)throw new Error(ownerT("الحساب ده مش مربوط بفرع، كلم المالك يربط الحساب الأول","Account is not linked to a branch"));
   if(reqDraft.type==="leave"&&(reqDraft.leaveType||"annual")==="annual"){ // workora64 balance check (server re-checks on approval)
    const yr=String(reqDraft.date).slice(0,4),bal=leaveBalanceFor(myProfile,yr);
    const pending=new Set((cache.requests||[]).filter(r=>r.uid===me.uid&&r.type==="leave"&&r.leaveType==="annual"&&r.status==="pending"&&String(r.date||"").startsWith(yr+"-")).map(r=>r.date));
    if(bal.remaining-pending.size<=0)throw new Error(ownerT("رصيد إجازتك السنوية خلص السنة دي، اختار نوع إجازة تاني أو كلم المدير","Your annual leave balance is exhausted this year; pick another leave type or talk to your manager"));
   }
   const payload={uid:me.uid,companyId:myProfile.companyId,branchId:myProfile.branchId,type:reqDraft.type,...(reqDraft.type==="leave"?{leaveType:reqDraft.leaveType||"annual"}:{}),date:reqDraft.date,reason,status:"pending",managerComment:"",createdAt:Date.now()}; // workora63 leave request w/ leaveType + chosen date
   const ref=await db.collection("requests").add(payload);
   if(!cache.requests.some(r=>r.id===ref.id))cache.requests=[{id:ref.id,...payload},...cache.requests];
   reqDraft={type:"late",date:"",reason:"",leaveType:"annual"};clearFormDraftIds(["reqType","reqDate","reqReason","reqLeaveType"]);
   showMsg(t("requestSent"),"good");render();
  }catch(e){btn.disabled=false;showMsg(/permission/i.test(e.message||"")?ownerT("مش مسموح تبعت الطلب، اتأكد إن حسابك مربوط بالشركة والفرع","You cannot send this request; check your company/branch link"):e.message||t("errGeneric"),"err");}
 };
}
function viewHome(){
 const el=$("#view");
 if(isOwner())return viewOwnerHome();
 if(myProfile.role==="manager"||myProfile.role==="branch_manager"){
  const today=todayKey();
  const emps=scopedEmployees()
   .map(u=>({u,st:todayStatus(u)}))
   .sort((x,y)=>({present:0,out:1,absent:2,leave:3,off:4}[x.st.kind]-{present:0,out:1,absent:2,leave:3,off:4}[y.st.kind])||x.u.name.localeCompare(y.u.name));
  const presentN=emps.filter(x=>x.st.kind==="present").length;
  const absentN=emps.filter(x=>x.st.kind==="absent").length;
  const leaveN=emps.filter(x=>x.st.kind==="leave"||x.st.kind==="off").length;
  const lateN=emps.filter(({u,st})=>{if(!st.a||!st.a.checkIn)return false;const w=shiftWindow(u,st.a.date||today);return st.a.checkIn>w.start.getTime()+((settings&&settings.grace)||10)*60000;}).length;
  const recent=[...cache.requests].filter(r=>r.uid!==me.uid).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,5);
  const stat=(v,l,c,ic,ctx)=>`<div class="stat ${c}"><div class="stat-ic">${icon(ic)}</div><b>${v}</b><span>${l}</span>${ctx?`<small>${ctx}</small>`:""}</div>`;
    const weekDays=[...Array(7)].map((_,i)=>addDays(today,-(6-i)));
    const weekCounts=weekDays.map(dk=>new Set(cache.attendance.filter(a=>a.date===dk&&a.checkIn).map(a=>a.uid)).size);
    const weekMax=Math.max(1,...weekCounts,emps.length);
    const chart=`<div class="card"><h2>${icon("chart")} ${t("weeklyAttendance")}</h2><div class="weekchart" role="img" aria-label="${t("weeklyAttendance")}">${weekDays.map((dk,i)=>`<div class="weekcol"><span class="weekn">${weekCounts[i]}</span><div class="weekbar-wrap"><div class="weekbar${dk===today?" today":""}" style="height:${Math.max(4,Math.round(weekCounts[i]/weekMax*100))}%"></div></div><span class="weekd">${DAYS[new Date(dk+"T12:00:00").getDay()].slice(0,3)}</span></div>`).join("")}</div></div>`;
  el.innerHTML=`
   <div class="dashgrid">${stat(emps.length,t("tabEmployees"),"s-blue","users")}${stat(presentN,t("checkedInBadge"),"s-ok","check",emps.length?Math.round(presentN/emps.length*100)+"% "+t("ofTeam"):"")}${stat(absentN,t("notArrived"),"s-bad","alert")}${stat(lateN,t("lateTimes"),"s-warn","clock")}${stat(leaveN,t("leave"),"","leave")}${stat(pendingCount(),t("pendingRequests"),"s-warn","inbox")}</div>
      ${chart}
   <div class="card"><h2>${t("todayAttendance")} <span class="badge b-approved">${t("presentCount",{n:presentN,total:emps.length})}</span></h2>
   ${emps.map(({u,st})=>`<div class="item attrow"><div class="personline">${avatarHTML(u)}<div><b>${esc(u.name)}</b> <span class="muted">· ${shiftLabelFor(u,workDateFor(u))}</span><div class="${st.kind==="present"?"presentline":"muted"}">${st.label}${officialBadgeHTML(workDateFor(u))}</div></div></div><span class="badge ${st.cls}">${st.badge}</span></div>`).join("")||`<div class="empty">${icon("users","ic-lg")}<div>${t("noEmployeesYet")}</div></div>`}
   </div>
      <div class="card activity"><h2>${icon("inbox")} ${t("pendingRequests")} ${pendingCount()?`<span class="badge b-pending">${pendingCount()}</span>`:""}</h2>
   ${pendingCount()?`<p class="sub">${t("youHavePending",{n:pendingCount()})}</p>`:`<div class="empty compact">${icon("check")}<span>${t("noPending")}</span></div>`}
      ${recent.map(r=>`<div class="item"><b class="bidi">${esc(userName(r.uid))}</b> <span class="muted">${esc(r.type||"")} · ${fmtTime(r.createdAt)}</span> <span class="badge ${r.status==="approved"?"b-approved":r.status==="rejected"?"b-rejected":"b-pending"}">${esc(r.status||"")}</span></div>`).join("")}
      ${pendingCount()?`<button onclick="navTo('requests')">${t("seeRequests")}</button>`:""}
   ${notificationButtonHTML()}
   <p class="muted">${t("notifNote")}</p></div>`;
  bindNotificationButton();
  return;
 }
 el.innerHTML=selfPanelHTML();
 bindManagerOwnSchedule();
 bindSelfPanel();
}
async function toggleNotifications(){
 if(!me)return;
 // دوسة على زر شغال = إيقاف اختياري محفوظ، مش إعادة تفعيل كل مرة.
 if(notificationsActive()){
  notificationChoice=false;persistNotificationChoice(me.uid,false);
  render();showMsg(t("notifDisabled"),"info");return;
 }
 if(!("Notification" in window)){
  // التنبيه داخل التطبيق والاهتزاز يشتغلوا حتى لو المتصفح ما بيدعمش Notification.
  notificationChoice=true;persistNotificationChoice(me.uid,true);
  render();showMsg(t("notifEnabled"),"good");return;
 }
 let permission=Notification.permission;
 if(permission!=="granted"){
  try{permission=await Notification.requestPermission();}catch(e){permission=Notification.permission;}
 }
 // نحفظ نية التفعيل حتى لو الإذن لسه default/denied؛ أول ما يسمح
 // من المتصفح هتشتغل لوحدها من غير ما يعيد الاختيار.
 notificationChoice=true;persistNotificationChoice(me.uid,true);
 if(permission==="granted"){
  await registerNotificationWorker();playNotificationSound();
  render();showMsg(t("notifEnabled"),"good");
 }else{
  render();showMsg(t("notifAllow"),"err");
 }
}
function gpsErrorLabel(kind){ // workora63 distinct GPS failure labels
 return {denied:ownerT("رفض إذن الموقع (GPS)","GPS permission denied"),
  timeout:ownerT("انتهت مهلة الموقع (GPS) من غير إشارة","GPS timed out without a fix"),
  unavailable:ownerT("الموقع (GPS) مش متاح على الجهاز","GPS unavailable on device"),
  unsupported:ownerT("الجهاز/المتصفح مش بيدعم الموقع (GPS)","GPS unsupported on this device/browser")}[kind]
  ||ownerT("من غير GPS","Without GPS");}
function getPosition(){
 return new Promise((res,rej)=>{
  if(!navigator.geolocation){const e=new Error(t("noGeo"));e.gpsError="unsupported";return rej(e);}
  const attempt=(opts,retry)=>navigator.geolocation.getCurrentPosition(
   p=>res({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,speed:p.coords.speed,heading:p.coords.heading,altitudeAccuracy:p.coords.altitudeAccuracy,fixAt:p.timestamp}),
   err=>{const kind=err&&err.code===1?"denied":err&&err.code===3?"timeout":"unavailable";
    if(retry&&(kind==="timeout"||kind==="unavailable"))return attempt({enableHighAccuracy:false,timeout:10000,maximumAge:60000},false);
    const e=new Error(t("allowLocation"));e.gpsError=kind;rej(e);},
   opts);
  attempt({enableHighAccuracy:true,timeout:15000,maximumAge:0},true);
 });
}
// workora64 GPS spoof detection (feasible in browser): flag implausible
// fixes for the manager; coordinates can still be faked, so this is
// detection, not proof. Mirrors backend gpsSuspectReasons.
function gpsSuspectInfo(p,dist){
 const acc=p&&p.accuracy!=null?Number(p.accuracy):null;const reasons=[];
 if(acc==null||!Number.isFinite(acc))reasons.push("accuracy-missing");
 else if(acc>100)reasons.push("accuracy-poor");
 else if(acc<1)reasons.push("accuracy-too-precise");
 if(dist!=null&&dist<2&&acc!=null&&acc<3)reasons.push("exact-branch-centre");
 if(p&&p.speed!=null&&Number(p.speed)>15)reasons.push("speed");
 return{suspect:reasons.length>0,reasons};
}
function gpsSuspectBadge(x){
 // workora73: omission is not innocence — recompute from the raw
 // accuracy/distance on the record even if the client dropped the
 // gpsSuspect flag/reasons before sending.
 const computed=x?[...gpsSuspectInfo({accuracy:x.accuracy},x.distance).reasons,
  ...gpsSuspectInfo({accuracy:x.inAccuracy},x.inDistance).reasons.filter(r=>x.inAccuracy!=null||x.inDistance!=null),
  ...gpsSuspectInfo({accuracy:x.outAccuracy},x.outDistance).reasons.filter(r=>x.outAccuracy!=null||x.outDistance!=null)]:[];
 const sus=x&&(x.gpsSuspect||x.inGpsSuspect||x.outGpsSuspect||computed.length);
 if(!sus)return"";
 const reasons=[...new Set([...(x.gpsSuspectReasons||[]),...(x.inGpsSuspectReasons||[]),...(x.outGpsSuspectReasons||[]),...computed])];
 return ` <span class="badge b-pending">${ownerT("موقع مشكوك فيه","Suspect location")}${reasons.length?" ("+esc(reasons.join(", "))+")":""}</span>`;
}
async function saveLocation(p){
 // workora62: scope from the authoritative membership, never a stale
 // profile copy — a stale branchId made the manager pin land outside the
 // owner's branch query, so "send my location" reached nobody.
 const m=(typeof membershipAny==="function"&&me)?membershipAny(me.uid):null;
 const rec={uid:me.uid,companyId:(m&&m.companyId)||(myProfile&&myProfile.companyId)||null,branchId:(m?m.branchId:(myProfile&&myProfile.branchId))||null,lat:p.lat,lng:p.lng,accuracy:p.accuracy||null,updatedAt:Date.now()};
 await db.collection("locations").doc(me.uid).set(rec);
 const i=cache.locations.findIndex(l=>l.uid===me.uid);
 if(i>=0)cache.locations[i]={id:me.uid,...rec};else cache.locations.push({id:me.uid,...rec});
 lastSentLoc={...p,at:Date.now()};
 if(typeof scheduleRender==="function")scheduleRender("locations");
}
function upsertLocalAttendance(wd,patch){
 const id=me.uid+"_"+wd;
 const i=cache.attendance.findIndex(a=>a.id===id||(a.uid===me.uid&&a.date===wd));
 const base=i>=0?cache.attendance[i]:{id,uid:me.uid,companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,date:wd};
 const rec={...base,...patch,id,uid:me.uid,date:wd};
 if(i>=0)cache.attendance[i]=rec;else cache.attendance.push(rec);
}
async function doCheck(kind){
 // workora77: at/after 02:00 checkout is automatic — no GPS, no
 // permission request, no deduction. Yesterday's shift cannot start then.
 const wdPre=kind==="out"?(openAttendanceDate()||workDateFor(myProfile)):workDateFor(myProfile);
 const capPre=shiftCutoffForDate(wdPre).getTime();
 if(kind==="out"&&Date.now()>=capPre){
  await ensureAutoCheckouts();await ensureOvertimeRequests();render();
  return showMsg(ownerT("انصرفت تلقائيًا الساعة ٢ بعد نص الليل","Auto-checked out at 2:00 AM"),"info");
 }
 if(kind==="in"&&wdPre<todayKey()&&Date.now()>=capPre)
  return showMsg(ownerT("الشيفت خلص الساعة ٢ بعد نص الليل","That shift ended at 2:00 AM"),"err");
 const wl=workLoc();
 if(!wl)return showMsg(t("managerNoLocation"),"err");
 let p;
 try{p=await getPosition();}
 catch(gpsErr){
  const wd0=kind==="out"?(openAttendanceDate()||workDateFor(myProfile)):workDateFor(myProfile); // workora63 open yesterday
  const gpsError=(gpsErr&&gpsErr.gpsError)||"denied";
  const gpsReason={denied:ownerT("الموظف رفض إذن الموقع (GPS)، محتاج موافقة المدير","Employee denied GPS permission; manager approval required"),
   timeout:ownerT("الموقع (GPS) اتأخر وماجابش إشارة، محتاج موافقة المدير","GPS timed out without a fix; manager approval required"),
   unavailable:ownerT("الموقع (GPS) مش متاح على الجهاز، محتاج موافقة المدير","GPS unavailable on device; manager approval required"),
   unsupported:ownerT("الجهاز/المتصفح مش بيدعم الموقع (GPS)، محتاج موافقة المدير","GPS unsupported; manager approval required")}[gpsError];
  const added=queueOffline({id:me.uid+"_"+wd0+"_"+kind,kind,date:wd0,recordedAt:Date.now(),companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,lat:null,lng:null,accuracy:null,distance:null,gpsDenied:true,gpsError,reason:gpsReason});
  render();syncOfflineQueue();
  return showMsg(added?ownerT("اتسجل الطلب على الموبايل وهيتبعت للمدير للموافقة، الحضور مش هيتحسب غير بموافقته","Saved and will be sent for manager approval; attendance counts only if approved"):t("offlineAlready"),"info");
 }
 try{
  const dist=Math.round(haversine(p.lat,p.lng,wl.lat,wl.lng));
  const wd=kind==="out"?(openAttendanceDate()||workDateFor(myProfile)):workDateFor(myProfile); // workora63 open yesterday checkout
  const away=dist>Number(wl.radius);
  const approvedEarly=kind==="out"&&cache.requests.some(r=>r.uid===me.uid&&r.date===wd&&r.type==="early"&&r.status==="approved"); // workora63 pre-approved early: no second request
  if(kind==="in"&&away)return showMsg(t("tooFar",{d:dist,r:wl.radius}),"err");
  if(!navigator.onLine){
   const w0=shiftWindow(myProfile,wd);
   const early0=kind==="out"&&!(approvedEarly&&!away)?earlyCheckoutMinutes(myProfile,wd,Date.now()):0; // workora75
   const reason0=[early0>0?t("earlyCheckoutReason",{dur:fmtDuration(early0)}):"",away&&kind==="out"?t("checkoutAwayReason",{d:dist,r:wl.radius}):""].filter(Boolean).join(" · ");
   const added=queueOffline({id:me.uid+"_"+wd+"_"+kind,kind,date:wd,recordedAt:Date.now(),companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,
    lat:p.lat,lng:p.lng,accuracy:p.accuracy||null,distance:dist,away:kind==="out"&&away,gpsSuspect:gpsSuspectInfo(p,dist).suspect,gpsSuspectReasons:gpsSuspectInfo(p,dist).reasons,
    earlyMinutes:early0,shiftEnd:w0.end.getTime(),reason:reason0});
   render();
   return showMsg(added?t("offlineSaved"):t("offlineAlready"),"info");
  }
  if(kind==="out"){
   // الانصراف البدري (قبل معاد الشيفت في الجدول) أو من بره نطاق الشغل:
   // مش بيتنفذ مباشرة، بيتبعت إذن للمدير يختار بإذن أو من غير إذن،
   // ولو وافق الانصراف بيتسجل بمعاد نهاية الشيفت الطبيعي من غير أوفرتايم، ولو رفض الموظف يفضل حاضر.
   const sched=scheduleFor(myProfile,wd);
   const w=shiftWindow(myProfile,wd);
   const earlyMin=earlyCheckoutMinutes(myProfile,wd,Date.now()); // workora75: 03:06 after 02:00 evening end = 0 early, no overtime
   const pastEnd=sched==="morning"&&Date.now()>=w.end.getTime(); // evening: no overtime
   if(pastEnd){
    const otReq=overtimeRequest(me.uid,wd);
    if(otReq&&otReq.status==="rejected"){
     const attNow=cache.attendance.find(a=>a.uid===me.uid&&a.date===wd);
     const safeCheckout=attNow&&attNow.checkIn?rejectedOvertimeCheckout(attNow.checkIn,w.end.getTime(),Date.now()):Date.now();
     await db.collection("attendance").doc(me.uid+"_"+wd).set({checkOut:safeCheckout,outLat:p.lat,outLng:p.lng},{merge:true}); // workora63 checkout update: no scope
     upsertLocalAttendance(wd,{checkOut:safeCheckout,outLat:p.lat,outLng:p.lng,overtimeDecision:"rejected"});render();
     await saveLocation(p);
     return showMsg(t("overtimeRejected"),"info");
    }
    if(!otReq)ensureOvertimeRequests();
   }
   if(away||(earlyMin>0&&!approvedEarly)){ // workora63 approved early + inside range: checkout directly below
    const already=cache.requests.some(r=>r.uid===me.uid&&(r.type==="checkout-away"||r.type==="checkout-early")&&r.date===wd&&r.status==="pending");
    if(already)return showMsg(t("earlyCheckoutAlreadyPending"),"info");
    const now=Date.now();
    const reason=[earlyMin>0?t("earlyCheckoutReason",{dur:fmtDuration(earlyMin)}):"",away?t("checkoutAwayReason",{d:dist,r:wl.radius}):""].filter(Boolean).join(" · ");
    await db.collection("requests").add({uid:me.uid,companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,type:away?"checkout-away":"checkout-early",date:wd,
     reason,status:"pending",managerComment:"",
     createdAt:now,requestedAt:now,distance:dist,lat:p.lat,lng:p.lng,accuracy:p.accuracy||null,
     earlyMinutes:earlyMin,shiftEnd:w.end.getTime(),gpsSuspect:gpsSuspectInfo(p,dist).suspect,gpsSuspectReasons:gpsSuspectInfo(p,dist).reasons,attendanceId:me.uid+"_"+wd});
    await saveLocation(p);
    return showMsg(earlyMin>0?t("earlyCheckoutSent",{dur:fmtDuration(earlyMin)}):t("checkoutAwaySent"),"info");
   }
  }
  const ref=db.collection("attendance").doc(me.uid+"_"+wd);
  const nowTs=Date.now();
  const _sus=gpsSuspectInfo(p,dist);
  if(kind==="in"){await ref.set({uid:me.uid,companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,date:wd,checkIn:nowTs,checkOut:null,manual:false,inLat:p.lat,inLng:p.lng,inDistance:dist,inAccuracy:p.accuracy||null,inGpsSuspect:_sus.suspect,inGpsSuspectReasons:_sus.reasons},{merge:true});
   upsertLocalAttendance(wd,{checkIn:nowTs,checkOut:null,manual:false,inLat:p.lat,inLng:p.lng,inDistance:dist,inAccuracy:p.accuracy||null,inGpsSuspect:_sus.suspect,inGpsSuspectReasons:_sus.reasons});}
  else{const outTs=cappedCheckoutAt(wd,nowTs);await ref.set({checkOut:outTs,outLat:p.lat,outLng:p.lng,outDistance:dist,outAccuracy:p.accuracy||null,outGpsSuspect:_sus.suspect,outGpsSuspectReasons:_sus.reasons},{merge:true}); // workora77 never past 02:00
   upsertLocalAttendance(wd,{checkOut:outTs,outLat:p.lat,outLng:p.lng,outDistance:dist,outAccuracy:p.accuracy||null,outGpsSuspect:_sus.suspect,outGpsSuspectReasons:_sus.reasons});}
  render();
  await saveLocation(p);
  const otPending=kind==="out"&&overtimeRequest(me.uid,wd)&&overtimeRequest(me.uid,wd).status==="pending";
  showMsg(kind==="in"?t("checkInDone"):(otPending?t("overtimeSent"):t("checkOutDone")),otPending?"info":"good");
 }catch(e){showMsg(e.message,"err");}
}

// ---------- الموظفين ----------
function employeesList(){return scopedEmployees();}
// workora62-archive-start
// Mahmoud 2026-12-27 archive navigation: manager = ONE employee list
// (own branch only), tap an employee to show that employee's archive.
// Owner = list 1 branches, list 2 employees of the chosen branch only,
// tap an employee to show that employee's archive. Works for every branch.
function archiveEmployeesForBranch(branchId){
 if(!branchId)return[];
 const byId=new Map();
 (cache.memberships||[]).forEach(m=>{
  if(m.role!=="employee")return;
  if(myProfile.companyId&&m.companyId!==myProfile.companyId)return;
  if(m.branchId!==branchId&&m.previousBranchId!==branchId)return;
  const u=cache.users.find(x=>x.id===m.uid)||{id:m.uid,name:m.uid};
  byId.set(m.uid,{...u,archiveMembership:m});
 });
 // Legacy employees without a membership still appear in their branch.
 (cache.users||[]).forEach(u=>{
  if(byId.has(u.id)||roleOfUser(u)!=="employee"||branchOfUser(u)!==branchId)return;
  if(myProfile.companyId&&u.companyId&&u.companyId!==myProfile.companyId)return;
  byId.set(u.id,{...u,archiveMembership:membershipAny(u.id)});
 });
 return [...byId.values()].sort((a,b)=>String(a.name||a.id).localeCompare(String(b.name||b.id),"ar"));
}
function archiveRecordInBranch(record,branchId,employee){
 if(!record||record.uid!==employee.id)return false;
 if(myProfile.companyId&&record.companyId&&record.companyId!==myProfile.companyId)return false;
 if(record.branchId)return record.branchId===branchId;
 // Legacy records without branch belong to the employee's current branch.
 return branchOfUser(employee)===branchId;
}
function archiveEmployeeRows(employee,branchId){
 const rows=[];
 const m=employee.archiveMembership||membershipAny(employee.id);
 if(m&&(m.branchId===branchId||m.previousBranchId===branchId)){
  const status=m.status||"active";
  rows.push({date:m.replacedAt||m.updatedAt||"",html:`<div class="item"><b>${ownerT("حالة الموظف","Employee status")}</b> <span class="badge ${status==="active"?"b-approved":"b-rejected"}">${status==="active"?ownerT("نشط","Active"):ownerT("موقوف","Suspended")}</span><div class="muted">${esc(branchName(branchId))}${m.previousBranchId===branchId&&m.branchId!==branchId?" · "+ownerT("فرع سابق","Previous branch"):""}${m.replacedAt?" · "+esc(String(m.replacedAt).slice(0,10)):""} · ${ownerT("البيانات والمرتب محفوظين","Data and salary preserved")}</div></div>`});
 }
 (cache.attendance||[]).filter(a=>archiveRecordInBranch(a,branchId,employee)).forEach(a=>rows.push({date:a.date,html:`<div class="item"><b>${ownerT("حضور","Attendance")}</b> ${esc(a.date)}<div class="muted">${fmtTime(a.checkIn)} → ${fmtTime(effectiveCheckOut(a))}${a.manual?" · "+ownerT("يدوي","Manual"):""}</div></div>`}));
 (cache.requests||[]).filter(r=>archiveRecordInBranch(r,branchId,employee)).forEach(r=>rows.push({date:r.date||r.createdAt||"",html:`<div class="item"><b>${REQ_LABEL[r.type]||esc(r.type||ownerT("طلب","Request"))}</b> ${esc(r.date||"")} <span class="badge b-${esc(r.status||"pending")}">${STATUS_LABEL[r.status]||esc(r.status||"")}</span><div class="muted">${esc(r.reason||"")}${r.decisionComment?" · "+esc(r.decisionComment):""}</div></div>`}));
 (cache.leaves||[]).filter(l=>archiveRecordInBranch(l,branchId,employee)).forEach(l=>rows.push({date:l.date,html:`<div class="item"><b>${ownerT("إجازة","Leave")}</b> ${esc(l.date)}<div class="muted">${esc(l.leaveType||"")} ${esc(l.note||"")}</div></div>`}));
 (cache.adjustments||[]).filter(a=>archiveRecordInBranch(a,branchId,employee)).forEach(a=>rows.push({date:a.date||a.month||"",html:`<div class="item"><b>${a.type==="absence"?ownerT("غياب","Absence"):a.type==="lateDeduction"?ownerT("تعديل خصم تأخير","Late deduction adjustment"):a.type==="absenceDeduction"?ownerT("تعديل خصم غياب","Absence deduction adjustment"):esc(a.kind||a.type||ownerT("تسوية","Adjustment"))}</b> ${esc(a.date||a.month||"")}<div class="muted">${a.type==="absence"?ownerT("خصم ٣ أيام","3-day deduction"):money(Number(a.amount)||0)}${a.reason?" · "+esc(a.reason):""}</div></div>`}));
 (cache.salaryHistory||[]).filter(h=>archiveRecordInBranch(h,branchId,employee)).forEach(h=>rows.push({date:h.effectiveFrom,html:`<div class="item"><b>${ownerT("مرتب","Salary")}</b> ${money((Number(h.salaryMinor)||0)/100)}<div class="muted">${esc(h.effectiveFrom||"")} → ${esc(h.effectiveTo||ownerT("حالي","Current"))}</div></div>`}));
 (cache.payrollSnapshots||[]).filter(x=>archiveRecordInBranch(x,branchId,employee)).forEach(x=>rows.push({date:x.month,html:`<div class="item"><b>${ownerT("مرتب مقفول","Closed payroll")}</b> ${esc(x.month)} v${x.version||1}<div class="muted">${money(((x.components&&x.components.netMinor)||0)/100)}</div></div>`}));
 return rows.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function viewArchive(){
 if(!isOwner()&&!isBranchManager())return viewHome();
 const owner=isOwner();
 const branches=companyBranches();
 const branchId=owner?archiveBranchId:(myProfile.branchId||null);
 if(owner&&archiveBranchId&&!branches.some(b=>b.id===archiveBranchId)){archiveBranchId=null;archiveEmployeeId=null;}
 const employees=archiveEmployeesForBranch(owner?archiveBranchId:branchId);
 const employee=employees.find(u=>u.id===archiveEmployeeId)||null;
 if(archiveEmployeeId&&!employee)archiveEmployeeId=null;
 const employeeListHTML=!owner||archiveBranchId
  ?employees.map(u=>`<div class="item"><button type="button" class="maprow" data-archive-employee="${esc(u.id)}" aria-expanded="${employee&&employee.id===u.id}"><span class="personline">${avatarHTML(u)}<span class="maprow-main"><b>${esc(u.name||u.id)}</b>${suspendedBadgeHTML(u)}<span class="muted maprow-sub">${esc(u.jobTitle||ownerT("موظف","Employee"))}</span></span></span></button></div>`).join("")||`<div class="empty">${ownerT("مفيش موظفين في الفرع ده","No employees in this branch")}</div>`
  :`<div class="empty">${ownerT("اختار فرع الأول عشان يظهر موظفينه","Choose a branch first to show its employees")}</div>`;
 const rows=employee?archiveEmployeeRows(employee,owner?archiveBranchId:branchId):[];
 $("#view").innerHTML=`
 ${owner?`<div class="card"><h2>${ownerT("الأرشيف","Archive")}</h2><h3>${ownerT("١) اختار الفرع","1) Choose branch")}</h3>
  ${branches.map(b=>`<div class="item"><button type="button" class="maprow" data-archive-branch="${esc(b.id)}" aria-expanded="${archiveBranchId===b.id}"><span class="maprow-main"><b>${esc(b.name||b.id)}</b><span class="muted maprow-sub">${archiveEmployeesForBranch(b.id).length} ${ownerT("موظف","employees")}</span></span></button></div>`).join("")||`<div class="empty">${ownerT("مفيش فروع","No branches")}</div>`}
 </div>`:""}
 <div class="card"><h2>${owner?ownerT("٢) اختار الموظف","2) Choose employee"):ownerT("الأرشيف — اختار الموظف","Archive — choose employee")}</h2>
 ${owner&&archiveBranchId?`<p class="muted">${esc(branchName(archiveBranchId))}</p>`:""}
 ${!owner?`<p class="muted">${esc(branchName(branchId))}</p>`:""}
 ${employeeListHTML}</div>
 ${employee?`<div class="card"><h2>${ownerT("أرشيف","Archive")} ${esc(employee.name||employee.id)}</h2>
 <p class="muted">${esc(branchName(owner?archiveBranchId:branchId))} · ${rows.length} ${ownerT("سجل","records")}</p>
 ${rows.slice(0,300).map(r=>r.html).join("")||`<div class="empty">${ownerT("مفيش سجلات محفوظة للموظف ده","No saved records for this employee")}</div>`}</div>`:""}`;
 document.querySelectorAll("[data-archive-branch]").forEach(b=>b.onclick=()=>{
  if(archiveBranchId!==b.dataset.archiveBranch){archiveBranchId=b.dataset.archiveBranch;archiveEmployeeId=null;}
  render();
 });
 document.querySelectorAll("[data-archive-employee]").forEach(b=>b.onclick=()=>{
  archiveEmployeeId=b.dataset.archiveEmployee;render();
 });
}
// workora62-archive-end
function viewOwnerManagers(){
 const mgrs=companyManagers();const branches=companyBranches();
 const mgrRow=u=>{
  const open=ownerExpandedManagerId===u.id,editing=ownerEditingManagerId===u.id;
  const phone=u.phone||"";
  let h=`<div class="item"><button type="button" class="maprow" data-mgr-toggle="${esc(u.id)}" aria-expanded="${open}"><span class="personline">${avatarHTML(u)}<span class="maprow-main"><b>${esc(u.name)}</b><span class="muted maprow-sub">${esc(branchName(branchOfUser(u)))}</span></span></span></button>`;
  if(open){
   h+=`<div>${phone?`<div><a href="tel:${esc(phone)}">${esc(phone)}</a> <a class="secondary small" href="tel:${esc(phone)}" style="display:inline-block;padding:6px 12px;border-radius:8px">${ownerT("اتصال","Call")}</a></div>`:`<div class="muted">${ownerT("مفيش رقم تليفون محفوظ","No phone saved")}</div>`}
   ${personFullHTML(u,ownerT("مدير فرع","Branch manager"))}
   <button type="button" class="secondary small" data-mgr-edit="${esc(u.id)}">${ownerT("تعديل مدير","Edit manager")}</button></div>`;
  }
  if(editing){
   h+=`<div class="item"><h3>${ownerT("تعديل مدير","Edit manager")}</h3>
   <label>${t("name")}</label><input id="editMgrName" value="${esc(u.name||"")}">
   <label>${ownerT("رقم التليفون","Phone")}</label><input id="editMgrPhone" type="tel" value="${esc(phone)}">
   <label>${ownerT("الفرع","Branch")}</label><select id="editMgrBranch">${branches.map(b=>`<option value="${esc(b.id)}" ${b.id===branchOfUser(u)?"selected":""}>${esc(b.name||b.id)}</option>`).join("")}</select>
   <label>${t("monthlySalary")}</label><input id="editMgrSalary" type="number" inputmode="numeric" value="${esc(Number(u.salary)||0)}">
   <label><input type="checkbox" id="editMgrActive" ${u.active!==false?"checked":""} style="width:auto"> ${ownerT("المدير شغال","Manager active")}</label>
   <div class="row"><button type="button" id="saveMgrEdit">${ownerT("احفظ التعديل","Save")}</button><button type="button" class="secondary" id="cancelMgrEdit">${ownerT("إلغاء","Cancel")}</button></div></div>`;
  }
  return h+"</div>";
 };
 $("#view").innerHTML=`<div class="card"><h2>${icon("users")} ${ownerT("المديرين","Managers")}</h2>
 ${mgrs.map(mgrRow).join("")||`<div class="empty">${ownerT("لسه مفيش مديرين","No managers yet")}</div>`}</div>
 <div class="card"><button type="button" class="secondary" onclick="navTo('archive')">${ownerT("سجل الأرشيف","Archive log")}</button></div>
 <div class="card"><h2>${ownerT("إضافة مدير","Add manager")}</h2>
 <label>${t("name")}</label><input id="mgrName">
 <label>${ownerT("رقم التليفون","Phone")}</label><input id="mgrPhone" type="tel">
 <div class="row"><div><label>${t("username")}</label><input id="mgrUser"></div><div><label>${t("password")}</label><input id="mgrPass" type="password" autocomplete="new-password"></div></div>
 <label>${ownerT("الفرع","Branch")}</label><select id="mgrBranch"><option value="">${ownerT("— اختار فرع —","— Choose branch —")}</option>${branches.map(b=>`<option value="${esc(b.id)}">${esc(b.name||b.id)}</option>`).join("")}</select>
 <label>${t("monthlySalary")}</label><input id="mgrSalary" type="number" inputmode="numeric">
 <button type="button" id="addManagerBtn" ${branches.length?"":"disabled"}>${ownerT("إضافة مدير","Add manager")}</button>
 ${branches.length?"":`<p class="muted">${ownerT("ضيف فرع الأول من المزيد > الفروع.","Add a branch first from More > Branches.")}</p>`}</div>
 <div class="card"><h2>${ownerT("إضافة مالك تاني","Add another owner")}</h2>
 <p class="muted">${ownerT("المالك الجديد هيبقى له نفس صلاحياتك على الشركة كلها وكل الفروع.","The new owner will have your same permissions over the whole company and all branches.")}</p>
 <label>${t("name")}</label><input id="ownerName">
 <label>${ownerT("رقم التليفون","Phone")}</label><input id="ownerPhone" type="tel">
 <div class="row"><div><label>${t("username")}</label><input id="ownerUser"></div><div><label>${t("password")}</label><input id="ownerPass" type="password" autocomplete="new-password"></div></div>
 <button type="button" id="addOwnerBtn">${ownerT("إضافة مالك","Add owner")}</button></div>`;
 bindPasswordResetBtns();document.querySelectorAll("[data-mgr-toggle]").forEach(b=>b.onclick=()=>{ownerExpandedManagerId=ownerExpandedManagerId===b.dataset.mgrToggle?null:b.dataset.mgrToggle;if(ownerExpandedManagerId!==ownerEditingManagerId)ownerEditingManagerId=null;render();});
 document.querySelectorAll("[data-mgr-edit]").forEach(b=>b.onclick=()=>{ownerEditingManagerId=b.dataset.mgrEdit;ownerExpandedManagerId=b.dataset.mgrEdit;render();});
 const cancel=$("#cancelMgrEdit");if(cancel)cancel.onclick=()=>{ownerEditingManagerId=null;render();};
 const save=$("#saveMgrEdit");if(save)save.onclick=async()=>{
  const u=mgrs.find(x=>x.id===ownerEditingManagerId);if(!u)return;
  const name=$("#editMgrName").value.trim(),phone=$("#editMgrPhone").value.trim(),branchId=$("#editMgrBranch").value,salary=Number($("#editMgrSalary").value),active=$("#editMgrActive").checked;
  if(!name||!branchId||isNaN(salary)||salary<0)return showMsg(ownerT("اكتب الاسم واختار الفرع ومرتب صح","Enter name, branch and valid salary"),"err");
  const oldBranchId=branchOfUser(u);save.disabled=true;
  try{
   if(window.WORKORA_USE_BACKEND){await callBackend("workoraEditManager",{companyId:myProfile.companyId,managerUid:u.id,name,phone,branchId,status:active?"active":"suspended",salary,effectiveFrom:todayKey()});ownerEditingManagerId=null;showMsg(ownerT("اتحفظ تعديل المدير","Manager updated"),"good");render();return;}
   const batch=db.batch();
   batch.update(db.collection("users").doc(u.id),{name,phone,salary,active,branchId,updatedAt:Date.now()});
   if(myProfile.companyId)batch.set(db.collection("memberships").doc(myProfile.companyId+"_"+u.id),{companyId:myProfile.companyId,uid:u.id,role:"branch_manager",branchId,status:active?"active":"suspended",updatedAt:Date.now()},{merge:true});
   if(oldBranchId&&oldBranchId!==branchId){const ob=branches.find(b=>b.id===oldBranchId);if(ob&&ob.managerUid===u.id)batch.update(db.collection("branches").doc(oldBranchId),{managerUid:null,updatedAt:Date.now()});}
   batch.update(db.collection("branches").doc(branchId),{managerUid:u.id,updatedAt:Date.now()});
   batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId,actorUid:me.uid,action:"manager.update",targetType:"user",targetId:u.id,after:{name,phone,branchId,salary,active},createdAt:new Date().toISOString()});
   await batch.commit();ownerEditingManagerId=null;showMsg(ownerT("اتحفظ تعديل المدير","Manager updated"),"good");render();
  }catch(e){showMsg(e.message||t("errGeneric"),"err");save.disabled=false;}
 };
 $("#addManagerBtn").onclick=async()=>{
  const name=$("#mgrName").value.trim(),phone=$("#mgrPhone").value.trim(),user=$("#mgrUser").value.trim(),pass=$("#mgrPass").value,branchId=$("#mgrBranch").value,salary=Number($("#mgrSalary").value)||0;
  if(!name||!user||pass.length<6||!branchId)return showMsg(ownerT("اكتب الاسم واليوزر والباسورد واختار الفرع","Enter name, username, password and choose a branch"),"err");
  if(!myProfile.companyId)return showMsg(ownerT("مفيش شركة مربوطة بالحساب","No company linked"),"err");
  const existing=branchManagerUser(branches.find(b=>b.id===branchId));
  if(existing&&!confirm(ownerT("الفرع ده له مدير حاليًا ("+existing.name+"). المدير الجديد هيبقى مدير الفرع والقديم هيتوقف وبياناته محفوظة؟","This branch already has a manager. Replace?")))return;
  $("#addManagerBtn").disabled=true;
  try{
   if(window.WORKORA_USE_BACKEND){await callBackend("workoraAddManager",{companyId:myProfile.companyId,name,phone,username:user,password:pass,branchId,salary,replace:!!existing,effectiveFrom:todayKey(),idempotencyKey:"mgr_"+user+"_"+branchId});clearFormDraftIds(["mgrName","mgrPhone","mgrUser","mgrBranch","mgrSalary"]);if($("#mgrPass"))$("#mgrPass").value="";showMsg(ownerT("اتضاف المدير واتربط بفرعه","Manager added and linked to branch"),"good");render();return;}
   const secondary=firebase.initializeApp(window.FIREBASE_CONFIG,"secondary-"+Date.now());
   if(window.WORKORA_EMULATOR?.enabled)secondary.auth().useEmulator(window.WORKORA_EMULATOR.authUrl,{disableWarnings:true});
   const cred=await secondary.auth().createUserWithEmailAndPassword(usernameToEmail(user),pass);
   const uid=cred.user.uid;const batch=db.batch();
   batch.set(db.collection("users").doc(uid),{name,phone,username:user,role:"manager",companyId:myProfile.companyId,branchId,code:user,salary,shift:"morning",active:true,createdAt:Date.now()});
   batch.set(db.collection("memberships").doc(myProfile.companyId+"_"+uid),{companyId:myProfile.companyId,uid,role:"branch_manager",branchId,status:"active",createdAt:Date.now()});
   batch.update(db.collection("branches").doc(branchId),{managerUid:uid,updatedAt:Date.now()});
   batch.set(db.collection("auditLogs").doc(),{companyId:myProfile.companyId,branchId,actorUid:me.uid,action:"manager.create",targetType:"user",targetId:uid,after:{name,phone,branchId},createdAt:new Date().toISOString()});
   await batch.commit();await secondary.auth().signOut();await secondary.delete();
   clearFormDraftIds(["mgrName","mgrPhone","mgrUser","mgrBranch","mgrSalary"]);if($("#mgrPass"))$("#mgrPass").value="";showMsg(ownerT("اتضاف المدير واتربط بفرعه","Manager added and linked to branch"),"good");render();
  }catch(e){showMsg(authError(e),"err");const b=$("#addManagerBtn");if(b)b.disabled=false;}
 };
 const addOwnerBtn=$("#addOwnerBtn");if(addOwnerBtn)addOwnerBtn.onclick=async()=>{
  const name=$("#ownerName").value.trim(),phone=$("#ownerPhone").value.trim(),user=$("#ownerUser").value.trim(),pass=$("#ownerPass").value;
  if(!name||!user||pass.length<6)return showMsg(ownerT("اكتب الاسم واليوزر وباسورد 6 حروف أو أكتر","Enter name, username and a 6+ character password"),"err");
  if(!confirm(ownerT("المالك الجديد هيبقى له نفس صلاحياتك على الشركة كلها. متأكد؟","New owner gets your same full permissions. Sure?")))return;
  addOwnerBtn.disabled=true;
  try{await callBackend("workoraAddOwner",{companyId:myProfile.companyId,name,phone,username:user,password:pass,idempotencyKey:"owner_"+user});clearFormDraftIds(["ownerName","ownerPhone","ownerUser"]);if($("#ownerPass"))$("#ownerPass").value="";showMsg(ownerT("اتضاف المالك الجديد، يقدر يدخل باليوزر والباسورد","New owner added; they can sign in with username and password"),"good");render();}
  catch(e){showMsg(e.message||t("errGeneric"),"err");addOwnerBtn.disabled=false;}
 };
}
function viewEmployees(){
 if(isOwner())return viewOwnerManagers();
 if(employeesPage==="edit")return viewEditEmployees();
 if(employeesPage==="add")return viewAddEmployee();
 const el=$("#view");const allEmps=employeesList();const q=empSearch.trim().toLowerCase();const emps=q?allEmps.filter(u=>[u.name,u.username,u.code,u.jobTitle].some(v=>String(v||"").toLowerCase().includes(q))):allEmps;
 el.innerHTML=`
 <div class="card"><h2>${t("team")}</h2>
  <input id="empSearch" type="search" value="${esc(empSearch)}" placeholder="بحث بالاسم أو الكود أو الوظيفة…" aria-label="بحث الموظفين">
  <p class="muted">${t("tapEmployeeDetails")}</p>
  ${emps.map(u=>{const st=todayStatus(u);return `
   <button type="button" class="maprow" data-detail="${u.id}">
    <span class="personline">${avatarHTML(u)}<span class="maprow-main"><b>${esc(u.name)}</b>
    <span class="muted maprow-sub">${u.jobTitle?esc(u.jobTitle)+" · ":""}${t("employeeCode")}: ${esc(u.code||u.username)} · ${esc(u.username)} · ${t("todayShift")}: ${shiftLabelFor(u,workDateFor(u))} · ${money(u.salary)}</span></span></span>
    ${suspendedBadgeHTML(u)}<span class="badge ${st.cls}">${st.label}</span>
   </button>
   ${employeeDetailId===u.id?`<div id="detail-${u.id}"><div class="personline">${avatarHTML(u,"avatar-lg")}<h3>${esc(u.name)}${u.jobTitle?" · "+esc(u.jobTitle):""} · ${t("monthWord")} ${monthKey()}</h3></div>${leaveBalanceHTML(u)}${summaryCards(displaySummary(u,monthKey()))}
    ${isSuspended(u)?"":`<button class="small secondary" data-manual="${u.id}">${t("manualCheck")}</button>`} ${employeeStatusBtnHTML(u)}</div>`:""}`;}).join("")||`<p class="muted">${t("noEmployees")}</p>`}
 </div>
 <div class="row">
  <button id="goEditEmp" class="secondary">${t("editEmployeeBtn")}</button>
  <button id="goAddEmp">${t("addEmployeeBtn")}</button>
 </div>`;
 const es=$("#empSearch");if(es)es.oninput=()=>{empSearch=es.value;render();};
 $("#goEditEmp").onclick=()=>{employeesPage="edit";editSavedMsg="";render();};
 $("#goAddEmp").onclick=()=>{employeesPage="add";render();};
 document.querySelectorAll("[data-detail]").forEach(b=>b.onclick=()=>{
  employeeDetailId=employeeDetailId===b.dataset.detail?null:b.dataset.detail;render();
 });
 bindEmployeeStatusBtns();document.querySelectorAll("[data-manual]").forEach(b=>b.onclick=async()=>{
  const u=cache.users.find(x=>x.id===b.dataset.manual);if(!u||b.disabled)return;
  b.disabled=true;
  try{
   const wd=workDateFor(u);
   const ref=db.collection("attendance").doc(u.id+"_"+wd);
   // No pre-read: read rule references resource.data, so reading a
   // not-yet-existing attendance doc is permission-denied and the manual
   // check-in died before writing. Manager listener cache is branch-scoped
   // and realtime, so decide in/out from it.
   const cur=cache.attendance.find(a=>a.uid===u.id&&a.date===wd);
   const companyId=u.companyId||myProfile.companyId||null,branchId=branchOfUser(u)||myProfile.branchId||null,now=Date.now();
   const cap=shiftCutoffForDate(wd).getTime();
   if((!cur||!cur.checkIn)&&wd<todayKey()&&now>=cap){showMsg(ownerT("الشيفت خلص الساعة ٢ بعد نص الليل","That shift ended at 2:00 AM"),"err");b.disabled=false;return;}
   if(!cur||!cur.checkIn){
    await ref.set({uid:u.id,companyId,branchId,date:wd,checkIn:now,checkOut:null,manual:true},{merge:true});
    const rec={id:u.id+"_"+wd,uid:u.id,companyId,branchId,date:wd,checkIn:now,checkOut:null,manual:true};
    const i=cache.attendance.findIndex(a=>a.id===rec.id);if(i>=0)cache.attendance[i]={...cache.attendance[i],...rec};else cache.attendance.push(rec);
    showMsg(t("manualInDone",{name:u.name}),"good");render();
   }else if(!cur.checkOut){
    const outAt=Math.min(now,cap); // workora77 manual checkout also stops at 02:00
    await ref.set({companyId,branchId,checkOut:outAt,manual:true,...(now>=cap?{autoCheckout:true,autoCheckoutAt:now}:{})},{merge:true});
    cur.checkOut=outAt;cur.manual=true;if(now>=cap)cur.autoCheckout=true;
    showMsg(t("manualOutDone",{name:u.name}),"good");render();
   }else{showMsg(t("alreadyDone",{name:u.name}),"info");b.disabled=false;}
  }catch(e){console.error("manual attendance",e);showMsg(ownerT("الحضور اليدوي ما اتسجلش: ","Manual attendance failed: ")+(e.code||e.message||t("errGeneric")),"err");b.disabled=false;}
 });
}
function viewEditEmployees(){
 const el=$("#view");const emps=employeesList();
 if(editSelectedId&&!emps.some(u=>u.id===editSelectedId))editSelectedId=null;
 const u=emps.find(x=>x.id===editSelectedId)||null;
 const d=u?(editDrafts[u.id]||{}):{};
 el.innerHTML=`
 <button id="backEmployees" class="secondary" style="width:auto">← ${t("backToEmployees")}</button>
 <div class="card"><h2>${t("editEmployeesTitle")}</h2>
  ${editSavedMsg?`<div class="msg good">${esc(editSavedMsg)}</div>`:""}
  <label>${t("chooseEmployee")}</label>
  <select id="editSelect">
   <option value="">${t("selectEmployee")}</option>
   ${emps.map(x=>`<option value="${x.id}" ${x.id===editSelectedId?"selected":""}>${esc(x.name)}${x.jobTitle?" — "+esc(x.jobTitle):""}</option>`).join("")}
  </select>
  ${!emps.length?`<p class="muted">${t("noEmployees")}</p>`:""}
  ${u?`
  <div class="item"><h3>${t("employeeData")}</h3>${photoControlsHTML(u.id,"employeePhoto")}
   <label>${t("name")}</label><input id="edName" data-edit-field="name" value="${esc(d.name??u.name)}">
   <label>${t("jobTitle")}</label><input id="edJobTitle" data-edit-field="jobTitle" value="${esc(d.jobTitle??(u.jobTitle||""))}">
   <div class="row"><div><label>${t("username")}</label><input value="${esc(u.username)}" disabled></div>
   <div><label>${t("employeeCode")}</label><input value="${esc(u.code||u.username)}" disabled></div></div>
   <p class="muted">${t("usernameLockedNote")}</p>
   <label>${t("monthlySalary")}</label><input id="edSalary" data-edit-field="salary" type="number" inputmode="numeric" value="${esc(d.salary??(Number(u.salary)||0))}"><p class="muted">${ownerT("المرتب الأساسي بيغيره المالك أو مدير الفرع، والموظف ما يقدرش يغير مرتبه","Base salary is changed by owner or branch manager; employee cannot change own salary")}</p>
   <p class="muted">${t("todayShift")}: ${shiftLabelFor(u,workDateFor(u))} · ${todayStatus(u).label}</p>
   <label><input type="checkbox" id="edActive" data-edit-field="active" ${(d.active??!isSuspended(u))?"checked":""} style="width:auto"> ${t("empActive")}</label>
   <button id="saveEdit">${t("saveEdit")}</button>
   ${passwordResetHTML(u)}
  </div>`:""}
 </div>`;
 $("#backEmployees").onclick=()=>{employeesPage="list";render();};
 bindPhotoControls();
 $("#editSelect").onchange=e=>{editSelectedId=e.target.value||null;editSavedMsg="";render();};
 bindPasswordResetBtns();
 if(!u)return;
 document.querySelectorAll("[data-edit-field]").forEach(inp=>{
  const saveDraft=()=>{editDrafts[u.id]={...(editDrafts[u.id]||{}),[inp.dataset.editField]:inp.type==="checkbox"?inp.checked:inp.value};};
  inp.oninput=saveDraft;inp.onchange=saveDraft;
 });
 $("#saveEdit").onclick=async()=>{
  const name=$("#edName").value.trim();
  const jobTitle=$("#edJobTitle").value.trim();
  const salary=Number($("#edSalary").value);
  const active=$("#edActive").checked;
  if(!name||isNaN(salary)||salary<0)return showMsg(t("errEditFields"),"err");
  const b=$("#saveEdit");b.disabled=true;
  try{
   requireCompany();
   if(window.WORKORA_USE_BACKEND&&myProfile.companyId){
     if(salary!==(Number(u.salary)||0))await callBackend("workoraSalaryChange",{companyId:myProfile.companyId,uid:u.id,salary,effectiveFrom:todayKey()});
     await db.collection("users").doc(u.id).update({name,jobTitle,updatedAt:Date.now()});
     const next=active?"active":"suspended";
     if((isSuspended(u)?"suspended":"active")!==next)await callBackend("workoraSetEmployeeStatus",{companyId:myProfile.companyId,uid:u.id,status:next});
     const m=membershipAny(u.id);if(m)m.status=next;u.active=active;
   }else{if(salary!==(Number(u.salary)||0))throw new Error(ownerT("تعديل المرتب محتاج الخادم، حاول تاني","Salary change needs Backend"));await db.collection("users").doc(u.id).update({name,jobTitle,updatedAt:Date.now()});}
   editDrafts[u.id]={name,jobTitle,salary:String(salary),active};
   editSavedMsg=t("empEdited",{name});
   render();showMsg(editSavedMsg,"good");
  }catch(e){showMsg(e.message||t("errGeneric"),"err");b.disabled=false;}
 };
}
function viewAddEmployee(){
 delete addDraft.pass; // workora63 password never kept in addDraft
 const el=$("#view");
 el.innerHTML=`
 <button id="backEmployees" class="secondary" style="width:auto">← ${t("backToEmployees")}</button>
 <div class="card"><h2>${t("addEmployeeBtn")}</h2>
  <label>${t("name")}</label><input id="eName" data-add-field="name" value="${esc(addDraft.name||"")}">
  <label>${t("jobTitle")}</label><input id="eJobTitle" data-add-field="jobTitle" value="${esc(addDraft.jobTitle||"")}">
  <div class="row"><div><label>${t("username")}</label><input id="eUser" data-add-field="user" value="${esc(addDraft.user||"")}"></div>
  <div><label>${t("password")}</label><input id="ePass" type="password" autocomplete="new-password" value=""></div></div>
  <label>${t("codeOptional")}</label><input id="eCode" data-add-field="code" value="${esc(addDraft.code||"")}">
  <label>${t("monthlySalary")}</label><input id="eSalary" data-add-field="salary" type="number" inputmode="numeric" value="${esc(addDraft.salary||"")}">
  <p class="muted">${t("shiftFromSchedule")}</p>
  <button id="addEmp">${t("addEmployeeBtn")}</button>
 </div>`;
 $("#backEmployees").onclick=()=>{employeesPage="list";render();};
 document.querySelectorAll("[data-add-field]").forEach(inp=>inp.oninput=()=>{addDraft[inp.dataset.addField]=inp.value;});
 $("#addEmp").onclick=async()=>{
  const name=$("#eName").value.trim(),user=$("#eUser").value.trim(),pass=$("#ePass").value;
  if(!name||!user||pass.length<6)return showMsg(t("errEmpFields"),"err");
  $("#addEmp").disabled=true;
  try{
   requireCompany();
   if(window.WORKORA_USE_BACKEND&&myProfile.companyId){await callBackend("workoraAddEmployee",{companyId:myProfile.companyId,branchId:myProfile.branchId||undefined,name,username:user,password:pass,jobTitle:$("#eJobTitle").value.trim(),code:$("#eCode").value.trim()||user,salary:Number($("#eSalary").value)||0,effectiveFrom:todayKey(),idempotencyKey:"emp_"+user+"_"+(myProfile.branchId||"owner")});addDraft={};if($("#ePass"))$("#ePass").value="";clearFormDrafts(k=>/#e(Name|JobTitle|User|Code|Salary)$/.test(k));employeesPage="list";render();showMsg(t("empAdded",{name}),"good");return;}
   // تطبيق Firebase تاني عشان إنشاء الموظف ميخرجش المدير من حسابه
   const secondary=firebase.initializeApp(window.FIREBASE_CONFIG,"secondary-"+Date.now());
   if(window.WORKORA_EMULATOR?.enabled)secondary.auth().useEmulator(window.WORKORA_EMULATOR.authUrl,{disableWarnings:true});
   const cred=await secondary.auth().createUserWithEmailAndPassword(usernameToEmail(user),pass);
   const batch=db.batch();const uid=cred.user.uid;
   batch.set(db.collection("users").doc(uid),{name,username:user,role:"employee",companyId:myProfile.companyId||null,branchId:myProfile.branchId||null,jobTitle:$("#eJobTitle").value.trim(),code:($("#eCode").value.trim()||user),salary:Number($("#eSalary").value)||0,active:true,createdAt:Date.now()});
   if(myProfile.companyId&&myProfile.branchId)batch.set(db.collection("memberships").doc(myProfile.companyId+"_"+uid),{companyId:myProfile.companyId,uid,role:"employee",branchId:myProfile.branchId,status:"active",createdAt:Date.now()});
   await batch.commit();
   await secondary.auth().signOut();await secondary.delete();
   addDraft={};if($("#ePass"))$("#ePass").value="";clearFormDrafts(k=>/#e(Name|JobTitle|User|Code|Salary)$/.test(k));employeesPage="list";render();showMsg(t("empAdded",{name}),"good");
  }catch(e){showMsg(authError(e),"err");const btn=$("#addEmp");if(btn)btn.disabled=false;}
 };
}

// ---------- جدول الأسبوع ----------
const SHIFT_SYM={morning:"O",evening:"C",off:"OFF","2":"2","3":"3","4":"4"};
function managerSchedLegendHTML(){return `<div class="schedlegend"><span class="sym sym-2">2</span> 2م – 11م <span class="sym sym-3">3</span> 3م – 12ص <span class="sym sym-4">4</span> 4م – 1ص <span class="sym sym-off">OFF</span> ${t("offShort")} · ${ownerT("المديرين من غير أوفر تايم","Managers have no overtime")}</div>`;}
const fmtDayDate=dk=>dk.slice(8,10)+"/"+dk.slice(5,7);
function schedLegendHTML(){
 return `<div class="schedlegend">
  <span class="sym sym-morning">O</span> ${t("shiftMorningShort")} (${t("shiftMorning")})
  <span class="sym sym-evening">C</span> ${t("shiftEveningShort")} (${t("shiftEvening")})
  <span class="sym sym-off">OFF</span> ${t("offShort")}
 </div>`;
}
function weekStripHTML(profile,weekStart){
 const dates=weekDates(weekStart);
 return `<div class="schedwrap"><table class="schedgrid excel">
  <thead><tr><th class="stickycol">${t("employee")}</th>${dates.map(dk=>`<th class="${dk===todayKey()?"todaycol":""}">${DAYS[new Date(dk+"T00:00:00").getDay()]}<br><span class="muted">${fmtDayDate(dk)}</span></th>`).join("")}</tr></thead>
  <tbody><tr><td class="stickycol"><b>${esc(profile.name)}</b></td>${dates.map(dk=>{const k=scheduleFor(profile,dk);return `<td class="symcell sym-${k} ${dk===todayKey()?"todaycol":""}">${SHIFT_SYM[k]}</td>`;}).join("")}</tr></tbody>
 </table></div>${schedLegendHTML()}`;
}
function viewSchedule(){
 if(isOwner())return viewOwnerScheduleReadOnly();
 const baseWs=weekStartOf(todayKey());
 const ws=addDays(baseWs,schedWeekOffset*7);
 const dates=weekDates(ws);
 const emps=scopedEmployees().filter(u=>u.id!==me.uid&&!isSuspended(u)); // manager own schedule lives in بياناتي (2/3/4/OFF)

 $("#view").innerHTML=`
 <div class="card"><h2>${t("weekSchedule")}</h2>
  <p class="muted">${t("scheduleNote")}</p>
  <div class="row">
   <button class="small secondary" id="wkPrev">${t("prevWeek")}</button>
   <button class="small secondary" id="wkThis">${t("thisWeek")}</button>
   <button class="small secondary" id="wkNext">${t("nextWeek")}</button>
  </div>
  <p class="sub center"><b>${ws}</b> ← <b>${dates[6]}</b></p>
  ${emps.length?`${schedLegendHTML()}<p class="muted">${t("schedTapNote")}</p><div class="schedwrap"><table class="schedgrid excel">
   <thead><tr><th class="stickycol">${t("employee")}</th>${dates.map(dk=>`<th class="${dk===todayKey()?"todaycol":""}">${DAYS[new Date(dk+"T00:00:00").getDay()]}<br><span class="muted">${fmtDayDate(dk)}</span></th>`).join("")}</tr></thead>
   <tbody>${emps.map(u=>`<tr><td class="stickycol"><b>${esc(u.name)}</b>${u.jobTitle?`<br><span class="muted">${esc(u.jobTitle)}</span>`:""}</td>${dates.map(dk=>{const k=scheduleFor(u,dk);return `<td class="${dk===todayKey()?"todaycol":""}"><button type="button" class="schedcell sym-${k}" data-sched-uid="${u.id}" data-sched-date="${dk}" data-value="${k}" data-orig="${k}" aria-label="${esc(u.name)} ${dk}">${SHIFT_SYM[k]}</button></td>`;}).join("")}</tr>`).join("")}</tbody>
  </table></div>
  <button id="saveWeek">${t("saveWeekSchedule")}</button>
  <button class="secondary" id="copyNext">${t("copyNextWeek")}</button>`:`<p class="muted">${t("noEmployees")}</p>`}
 </div>`;
 $("#wkPrev").onclick=()=>confirmLeaveSchedule(()=>{schedWeekOffset--;render();});
 $("#wkThis").onclick=()=>confirmLeaveSchedule(()=>{schedWeekOffset=0;render();});
 $("#wkNext").onclick=()=>confirmLeaveSchedule(()=>{schedWeekOffset++;render();});
 document.querySelectorAll("[data-sched-uid]").forEach(cell=>{
  cell.onclick=()=>{
   const order=["morning","evening","off"];
   const next=order[(order.indexOf(cell.dataset.value)+1)%3];
   cell.dataset.value=next;
   cell.className="schedcell sym-"+next;
   cell.textContent=SHIFT_SYM[next];
   schedDirty=[...document.querySelectorAll("[data-sched-uid]")].some(c=>c.dataset.value!==c.dataset.orig);
   const cells={};document.querySelectorAll("[data-sched-uid]").forEach(c=>{if(c.dataset.value!==c.dataset.orig)cells[c.dataset.schedUid+"_"+c.dataset.schedDate]=c.dataset.value;});
   schedDraft=Object.keys(cells).length?{weekStart:ws,cells,t:Date.now()}:null;scheduleSaveUiState();
  };
 });
 if(schedDraft&&schedDraft.weekStart===ws){let applied=false;
  document.querySelectorAll("[data-sched-uid]").forEach(cell=>{const v=schedDraft.cells[cell.dataset.schedUid+"_"+cell.dataset.schedDate];
   if(v&&v!==cell.dataset.value){cell.dataset.value=v;cell.className="schedcell sym-"+v;cell.textContent=SHIFT_SYM[v]||v;applied=true;}});
  if(applied)schedDirty=[...document.querySelectorAll("[data-sched-uid]")].some(c=>c.dataset.value!==c.dataset.orig);}
 const sw=$("#saveWeek");
 schedSaveHandler=async()=>{
   const entries=emps.map(u=>{const days={};document.querySelectorAll(`[data-sched-uid="${u.id}"]`).forEach(cell=>{days[cell.dataset.schedDate]=cell.dataset.value;});return{uid:u.id,weekStart:ws,days};});
   await branchRecordCall({kind:"schedule",entries});
   document.querySelectorAll("[data-sched-uid]").forEach(c=>c.dataset.orig=c.dataset.value);
   schedDirty=false;schedDraft=null;saveUiState();
 };
 if(sw)sw.onclick=async()=>{
  sw.disabled=true;
  try{
   await schedSaveHandler();
   showMsg(t("scheduleSaved"),"good");
  }catch(e){showMsg(e.message,"err");}
  sw.disabled=false;
 };
 const cn=$("#copyNext");
 if(cn)cn.onclick=()=>confirmLeaveSchedule(async()=>{
  const nws=addDays(ws,7);
  try{
   const entries=emps.map(u=>{const days={};dates.forEach((d,i)=>{const cell=document.querySelector(`[data-sched-uid="${u.id}"][data-sched-date="${d}"]`);days[addDays(nws,i)]=cell?cell.dataset.value:scheduleFor(u,d);});return{uid:u.id,weekStart:nws,days};});
   await branchRecordCall({kind:"schedule",entries});
  }catch(e){return showMsg(e.message||t("errGeneric"),"err");}
  schedDirty=false;schedWeekOffset++;showMsg(t("scheduleSaved"),"good");render();
 });
}
function viewOwnerScheduleReadOnly(){
 // workora62: owner edits manager schedules on this same screen (tap a
 // cell to cycle 2/3/4/OFF, then save). No new screen, no clutter.
 const baseWs=weekStartOf(todayKey());const ws=addDays(baseWs,schedWeekOffset*7);const dates=weekDates(ws);const mgrs=companyManagers();
 const cell=(u,dk)=>{const doc=scheduleDoc(u.id,dk);const k=normalizeManagerShift(doc&&doc.days&&doc.days[dk],u);return `<td class="${dk===todayKey()?"todaycol":""}"><button type="button" class="schedcell sym-${k}" data-owner-sched-uid="${u.id}" data-owner-sched-date="${dk}" data-value="${k}" data-orig="${k}" aria-label="${esc(u.name)} ${dk}">${SHIFT_SYM[k]}</button></td>`;};
 $("#view").innerHTML=`<div class="card"><h2>${t("weekSchedule")}</h2>
 <div class="row"><button class="small secondary" id="wkPrev">${t("prevWeek")}</button><button class="small secondary" id="wkThis">${t("thisWeek")}</button><button class="small secondary" id="wkNext">${t("nextWeek")}</button></div>
 <p class="sub center"><b>${ws}</b> ← <b>${dates[6]}</b></p>
 ${mgrs.length?`${managerSchedLegendHTML()}<div class="schedwrap"><table class="schedgrid excel"><thead><tr><th class="stickycol">${ownerT("المدير","Manager")}</th>${dates.map(dk=>`<th class="${dk===todayKey()?"todaycol":""}">${DAYS[new Date(dk+"T00:00:00").getDay()]}<br><span class="muted">${fmtDayDate(dk)}</span></th>`).join("")}</tr></thead>
 <tbody>${mgrs.map(u=>{const doc=scheduleDoc(u.id,ws);return `<tr><td class="stickycol"><b>${esc(u.name)}</b><br><span class="muted">${esc(branchName(branchOfUser(u)))}${doc&&doc.submittedAt?"":" · "+ownerT("لسه ما رفعش الجدول","not submitted yet")}</span></td>${dates.map(dk=>cell(u,dk)).join("")}</tr>`;}).join("")}</tbody></table></div><p class="muted">${ownerT("دوس على خانة المدير عشان تعدل شيفتها، وبعدين احفظ.","Tap a manager cell to change the shift, then save.")}</p><button type="button" id="saveOwnerSched">${ownerT("احفظ جداول المديرين","Save manager schedules")}</button>`:`<p class="muted">${ownerT("لسه مفيش مديرين","No managers yet")}</p>`}
 </div>`;
 document.querySelectorAll("[data-owner-sched-uid]").forEach(cell=>{cell.onclick=()=>{const nxt=MANAGER_SHIFT_CODES[(MANAGER_SHIFT_CODES.indexOf(cell.dataset.value)+1)%MANAGER_SHIFT_CODES.length];cell.dataset.value=nxt;cell.className="schedcell sym-"+nxt;cell.textContent=SHIFT_SYM[nxt];};});
 const sos=$("#saveOwnerSched");if(sos)sos.onclick=async()=>{sos.disabled=true;try{const entries=mgrs.map(u=>{const days={};document.querySelectorAll(`[data-owner-sched-uid="${u.id}"]`).forEach(c=>{days[c.dataset.ownerSchedDate]=c.dataset.value;});return{uid:u.id,weekStart:ws,days,submittedAt:Date.now()};});await branchRecordCall({kind:"schedule",entries});showMsg(ownerT("اتحفظت جداول المديرين","Manager schedules saved"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");sos.disabled=false;}};
 $("#wkPrev").onclick=()=>{schedWeekOffset--;render();};$("#wkThis").onclick=()=>{schedWeekOffset=0;render();};$("#wkNext").onclick=()=>{schedWeekOffset++;render();};
}
// ---------- الطلبات ----------
const REQ_LABEL={get late(){return t("reqLateLabel");},get early(){return t("reqEarlyLabel");},get leave(){return t("reqLeaveLabel");},get "checkout-away"(){return t("reqCheckoutAwayLabel");},get "checkout-early"(){return t("reqEarlyCheckoutLabel");},get overtime(){return t("reqOvertimeLabel");},get "attendance-in"(){return ownerT("طلب حضور من غير GPS","Check-in request without GPS");},get "attendance-out"(){return ownerT("طلب انصراف من غير GPS","Check-out request without GPS");},get "schedule-change"(){return ownerT("طلب تعديل جدول المدير","Manager schedule change request");}};
const STATUS_LABEL={get pending(){return t("statusPending");},get approved(){return t("statusApproved");},get rejected(){return t("statusRejected");}};
function requestItem(r,manager){
 return `<div class="item">
  <b>${esc(userName(r.uid))}</b> · ${REQ_LABEL[r.type]||esc(r.type||"—")} · ${esc(r.date||"—")}
  <span class="badge b-${esc(r.status||"pending")}">${STATUS_LABEL[r.status]||esc(r.status||"—")}</span>${gpsSuspectBadge(r)}${r.accuracy!=null?` <span class="muted">${ownerT("دقة GPS","GPS accuracy")} ${Math.round(r.accuracy)} ${t("meter")}</span>`:""}
  <div class="muted">${t("reason")}: ${esc(r.reason)}</div>
  ${r.type==="leave"&&r.leaveType?`<div class="muted">${ownerT("نوع الإجازة","Leave type")}: ${{annual:t("leaveAnnual"),casual:t("leaveCasual"),sick:t("leaveSick"),unpaid:t("leaveUnpaid"),weekly:t("leaveWeekly")}[r.leaveType]||esc(r.leaveType)}</div>`:""}
  ${(r.type==="attendance-in"||r.type==="attendance-out"||r.gpsError)?`<div class="muted">${gpsErrorLabel(r.gpsError)} · ${ownerT("وقت الطلب","Requested at")} ${fmtTime(r.requestedAt||r.createdAt)}</div>`:""}
  ${r.type==="checkout-away"?`<div class="muted"> ${t("checkoutAwayDetails",{time:fmtTime(r.requestedAt||r.createdAt),d:r.distance??"—"})}${r.lat!=null&&r.lng!=null?` · <a href="https://www.google.com/maps?q=${r.lat},${r.lng}" target="_blank" rel="noopener">${t("openInMaps")}</a>`:""}</div>`:""}
  ${requestEarlyMinutes(r)>0?`<div class="muted"> ${t("earlyCheckoutDetails",{time:fmtTime(r.requestedAt||r.createdAt),dur:fmtDuration(requestEarlyMinutes(r)),end:r.shiftEnd?fmtTime(r.shiftEnd):"—"})}</div>`:""}
  ${r.type==="overtime"?`<div class="muted"> ${t("overtimeDetails",{shift:r.shift&&SHIFTS[r.shift]?SHIFTS[r.shift].label:"—",end:r.shiftEnd?fmtTime(r.shiftEnd):"—"})}</div>`:""}
  ${r.type==="schedule-change"?`<div class="muted">${ownerT("أسبوع","Week")} ${esc(r.scheduleWeekStart||r.date||"")}: ${Object.keys(r.scheduleDays||{}).sort().map(dk=>`${dk.slice(5)} ${esc((r.previousDays||{})[dk]||"—")} ← ${esc(r.scheduleDays[dk])}`).join(" · ")}</div>`:""}
  ${r.earlyDecision?`<div class="muted">${r.earlyDecision==="without"?t("earlyDecisionNoPerm",{amt:money(r.deductionAmount||0)}):(earlyPermissionDeductionApplies(r)?t("earlyDecisionPerm"):ownerT("اتحسب بإذن من غير خصم (إذن قديم قبل قرار الخصم)","With permission, no deduction (permission predates the deduction decision)"))}</div>`:""}
  ${r.penaltyChoice?`<div class="muted">${ownerT("جزاء رفض الانصراف البدري","Early-leave rejection penalty")}: ${{quarter:ownerT("ربع يوم","Quarter day"),half:ownerT("نص يوم","Half day"),day:ownerT("يوم","One day"),custom:ownerT("مبلغ مخصص","Custom amount")}[r.penaltyChoice]||esc(r.penaltyChoice)} · ${money(r.penaltyAmount||0)}</div>`:""}
  ${r.managerComment?`<div class="muted">${t("managerComment")}: ${esc(r.managerComment)}</div>`:""}
  ${manager&&r.status==="pending"?`
   <label>${t("yourComment")}</label><input id="c-${r.id}" placeholder="${t("commentPlaceholder")}">
   ${(requestEarlyMinutes(r)>0||r.type==="early")?`<label>${t("earlyDedAmount")}</label><input id="ded-${r.id}" type="number" inputmode="numeric" min="0">
   <div class="row"><button class="ok" data-approve-perm="${r.id}">${icon("check")} ${t("approveWithPerm").trim()}</button>
   <button class="danger" data-approve-noperm="${r.id}">${icon("alert")} ${t("approveWithoutPerm").trim()}</button></div>
   <button class="secondary" data-reject-early="${r.id}">${t("reject")}</button>`
   :`<div class="row"><button class="ok" data-approve="${r.id}">${t("approve")}</button>
   <button class="danger" data-reject="${r.id}">${t("reject")}</button></div>`}`:""}
 </div>`;
}
// workora65: rejecting an early-leave request opens the penalty window
// (quarter/half/day/custom); the chosen penalty lands in payroll.
function openEarlyPenaltyModal(req,onPick){
 document.querySelector("#earlyPenaltyModal")?.remove();
 const o=document.createElement("div");o.id="earlyPenaltyModal";o.className="guardoverlay";
 const opt=(v,l)=>`<label style="display:block;margin:8px 0"><input type="radio" name="earlyPenaltyChoice" value="${v}" ${v==="quarter"?"checked":""}> ${l}</label>`;
 o.innerHTML=`<div class="guardcard" role="alertdialog" aria-modal="true"><h3>${ownerT("جزاء رفض إذن الانصراف البدري","Early-leave rejection penalty")}</h3>
 <p class="muted">${esc(userName(req.uid))} · ${esc(req.date||"")} — ${ownerT("اختار الجزاء وهيتسجل في المرتب","Choose the penalty; it will be recorded in payroll")}</p>
 ${opt("quarter",ownerT("خصم ربع يوم","Quarter-day deduction"))}
 ${opt("half",ownerT("خصم نص يوم","Half-day deduction"))}
 ${opt("day",ownerT("خصم يوم","One-day deduction"))}
 ${opt("custom",ownerT("مبلغ مخصص","Custom amount"))}
 <label>${ownerT("المبلغ بالجنيه (للمخصص)","Amount in EGP (custom)")}</label><input id="earlyPenaltyAmount" type="number" inputmode="numeric" min="0">
 <div class="row"><button class="danger" id="earlyPenaltyConfirm">${ownerT("ارفض وسجل الجزاء","Reject and record penalty")}</button>
 <button class="secondary" id="earlyPenaltyCancel">${ownerT("إلغاء","Cancel")}</button></div></div>`;
 document.body.appendChild(o);
 o.querySelector("#earlyPenaltyCancel").onclick=()=>o.remove();
 o.querySelector("#earlyPenaltyConfirm").onclick=()=>{
  const choice=(o.querySelector("input[name=earlyPenaltyChoice]:checked")||{}).value||"quarter";
  const amount=Number(o.querySelector("#earlyPenaltyAmount").value)||0;
  if(choice==="custom"&&!(amount>0))return showMsg(ownerT("اكتب مبلغ الجزاء الأول","Enter the penalty amount first"),"err");
  o.remove();onPick({penaltyChoice:choice,penaltyAmount:amount});
 };
}
function viewRequests(){
 if(isOwner()&&!ownerPendingMode)return viewOwnerRequestsReference();
 const listAll=[...(cache.requests||[])].filter(r=>r&&isOwner()?(r.status==="pending"&&isManagerRequest(r)):(r&&r.uid!==me.uid&&requestInManagerScope(r)&&!isManagerRequest(r)&&(reqFilter==="all"||r.status===reqFilter))).sort((a,b)=>reqTime(b)-reqTime(a)); // workora62 own-branch employee requests only (incl. legacy null-branch)
 const list=listAll.slice(0,50);
 const filterHTML=isOwner()?"":'<select id="reqFilter" aria-label="فلترة الطلبات"><option value="all" '+(reqFilter==="all"?"selected":"")+'>كل الطلبات</option><option value="pending" '+(reqFilter==="pending"?"selected":"")+'>قيد الانتظار</option><option value="approved" '+(reqFilter==="approved"?"selected":"")+'>مقبولة</option><option value="rejected" '+(reqFilter==="rejected"?"selected":"")+'>مرفوضة</option></select>';
 $("#view").innerHTML=`<div class="card"><h2>${isOwner()?ownerT("طلبات المديرين المستنية","Managers pending requests"):t("permissionRequests")}</h2>${filterHTML}
  ${list.map(r=>safeSectionHTML("request-"+r.id,()=>requestItem(r,canDecideRequest(r)))).join("")||`<p class="muted">${t("noRequestsYet")}</p>`}${listAll.length>list.length?`<p class="muted">بيظهر أحدث ${list.length} طلب من ${listAll.length}</p>`:""}</div>`;
 const rf=$("#reqFilter");if(rf)rf.onchange=()=>{reqFilter=rf.value;render();};
 const decide=async(id,status,mode,penalty=null)=>{
  const comment=($("#c-"+id)||{}).value||"";
  const req=cache.requests.find(r=>r.id===id);
  let deductionAmount=0;
  if(mode==="without"){
   deductionAmount=Number(($("#ded-"+id)||{}).value);
   if(!deductionAmount||deductionAmount<=0){showMsg(t("enterDedAmount"),"err");render();return;}
  }
  document.querySelectorAll("[data-approve],[data-approve-perm],[data-approve-noperm],[data-reject],[data-reject-early]").forEach(b=>b.disabled=true);
  if(window.WORKORA_USE_BACKEND&&myProfile.companyId){try{await callBackend("workoraRequestDecision",{companyId:myProfile.companyId,requestId:id,decision:status,comment:comment.trim(),earlyDecision:mode||null,deductionAmount,penaltyChoice:penalty?penalty.penaltyChoice:null,penaltyAmount:penalty?penalty.penaltyAmount:0});}catch(e){showMsg(e.message||t("errGeneric"),"err");render();return;}if(req){req.status=status;req.managerComment=comment.trim();req.decidedAt=Date.now();}showMsg(status==="approved"?t("approvedMsg"):t("rejectedMsg"),"good");render();return;}
  const batch=db.batch();
  let penaltyDoc=null;
  if(status==="rejected"&&penalty&&req){
   const prof=cache.users.find(u=>u.id===req.uid)||{id:req.uid,salary:0};
   const days={quarter:0.25,half:0.5,day:1}[penalty.penaltyChoice]||null;
   const amount=penalty.penaltyChoice==="custom"?Number(penalty.penaltyAmount)||0
    :Math.round((salaryBasisFor(prof,payrollCycleKey(req.date))/(Number(settings?.divisor)||30)*days)*100)/100;
   if(!(amount>0)){showMsg(ownerT("مش عارف أحسب الجزاء، راجع مرتب الموظف","Cannot compute the penalty; check the employee salary"),"err");render();return;}
   penaltyDoc={uid:req.uid,companyId:req.companyId||myProfile.companyId||null,branchId:req.branchId||null,type:"penalty",amount,penaltyChoice:penalty.penaltyChoice,penaltyDays:days,reason:"جزاء رفض إذن انصراف بدري",date:req.date,month:payrollCycleKey(req.date),sourceRequestId:id,createdAt:Date.now(),createdBy:me.uid};
   batch.set(db.collection("adjustments").doc("early_penalty_"+id),penaltyDoc);
  }
  batch.update(db.collection("requests").doc(id),{status,managerComment:comment.trim(),decidedAt:Date.now(),decidedBy:me.uid,
   earlyDecision:mode||null,deductionAmount,earlyDeductionApplies:earlyPermissionDeductionApplies(req||{}),
   ...(penaltyDoc?{penaltyChoice:penaltyDoc.penaltyChoice,penaltyAmount:penaltyDoc.amount,penaltyDays:penaltyDoc.penaltyDays,penaltyAdjustmentId:"early_penalty_"+id}:{})});
  if(status==="approved"&&req&&(req.type==="checkout-away"||req.type==="checkout-early")){
   // قبول إذن الانصراف بيكمل الانصراف بوقت الطلب مش وقت الموافقة
   const attRef=db.collection("attendance").doc(req.attendanceId||(req.uid+"_"+req.date));
   const snap=await attRef.get();
   if(snap.exists&&snap.data().checkIn&&!snap.data().checkOut){
    const prof=cache.users.find(u=>u.id===req.uid)||{id:req.uid,shift:"morning"};
    const end=shiftWindow(prof,req.date).end.getTime(); // workora65 remote checkout = normal shift end, no overtime
    const cap=shiftCutoffForDate(req.date).getTime();
    const reqAt=req.requestedAt||req.createdAt;
    batch.update(attRef,{checkOut:req.type==="checkout-away"?(reqAt>=cap?cap:Math.max(end,snap.data().checkIn)):cappedCheckoutAt(req.date,reqAt),
     requestedCheckoutAt:req.requestedAt||req.createdAt,
     ...(req.type==="checkout-away"?{remoteCheckoutApproved:true,overtimeDecision:"none"}:{}),
     outLat:req.lat??null,outLng:req.lng??null,
     checkoutApproved:true,checkoutRequestId:id,earlyDecision:mode||null,deductionAmount,earlyMinutes:requestEarlyMinutes(req),earlyDeductionApplies:earlyPermissionDeductionApplies(req)}); // workora75 recomputed
   }
  }
  if(req&&req.type==="overtime"){
   const attRef=db.collection("attendance").doc(req.attendanceId||(req.uid+"_"+req.date));
   const snap=await attRef.get();
   if(snap.exists&&snap.data().checkIn){
    if(status==="rejected"){
     const safeCheckout=rejectedOvertimeCheckout(snap.data().checkIn,req.shiftEnd,snap.data().checkOut);
     batch.update(attRef,{checkOut:safeCheckout,overtimeDecision:"rejected"});
    }
    else batch.update(attRef,{overtimeDecision:status});
   }
  }
  try{await batch.commit();}catch(e){showMsg(e.message||t("errGeneric"),"err");render();return;}if(req){req.status=status;req.managerComment=comment.trim();req.decidedAt=Date.now();}
  showMsg(status==="approved"?t("approvedMsg"):t("rejectedMsg"),"good");render();
 };
 document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>decide(b.dataset.approve,"approved"));
 document.querySelectorAll("[data-approve-perm]").forEach(b=>b.onclick=()=>decide(b.dataset.approvePerm,"approved","with"));
 document.querySelectorAll("[data-approve-noperm]").forEach(b=>b.onclick=()=>decide(b.dataset.approveNoperm,"approved","without"));
 document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>decide(b.dataset.reject,"rejected"));
 document.querySelectorAll("[data-reject-early]").forEach(b=>b.onclick=()=>{const req=cache.requests.find(r=>r.id===b.dataset.rejectEarly);if(req)openEarlyPenaltyModal(req,penalty=>decide(req.id,"rejected",null,penalty));});
}
function viewOwnerRequestsReference(){
 const mgrs=companyManagers();const sel=mgrs.find(u=>u.id===ownerReqManagerId)||null;const mk=monthKey();
 const list=sel?cache.requests.filter(r=>r.uid===sel.id&&(r.status==="approved"||r.status==="rejected")&&inPayrollCycle(r.date,mk)).sort((a,b)=>reqTime(b)-reqTime(a)):[];
 $("#view").innerHTML=`<div class="card"><h2>${t("tabRequests")}</h2>
 <p class="muted">${ownerT("مرجع طلبات المديرين المقبولة والمرفوضة طول الشهر. الطلبات المعلقة من الرئيسية > طلبات إذن مستنية.","Reference of managers' approved/rejected requests this month. Pending requests are on Home.")}</p>
 ${mgrs.map(u=>`<button type="button" class="maprow" data-req-manager="${u.id}"><span class="personline">${avatarHTML(u)}<span class="maprow-main"><b>${esc(u.name)}</b><span class="muted maprow-sub">${esc(branchName(branchOfUser(u)))}</span></span></span></button>`).join("")||`<p class="muted">${ownerT("لسه مفيش مديرين","No managers yet")}</p>`}
 ${sel?`<h3>${esc(sel.name)} · ${mk}</h3>${list.map(r=>safeSectionHTML("request-"+r.id,()=>requestItem(r,false))).join("")||`<p class="muted">${ownerT("مفيش طلبات مقبولة أو مرفوضة للمدير ده الشهر ده.","No approved/rejected requests for this manager this month.")}</p>`}`:""}
 </div>`;
 document.querySelectorAll("[data-req-manager]").forEach(b=>b.onclick=()=>{ownerReqManagerId=b.dataset.reqManager;render();});
}
function viewMyRequests(){
 const list=(cache.requests||[]).filter(r=>r&&r.uid===me.uid).sort((a,b)=>reqTime(b)-reqTime(a));
 $("#view").innerHTML=`<div class="card"><h2>${t("myRequests")}</h2>
  ${list.map(r=>safeSectionHTML("request-"+r.id,()=>requestItem(r,false))).join("")||`<p class="muted">${t("noMyRequests")}</p>`}</div>`;
}
function viewMonth(){
 $("#view").innerHTML=`<div class="card"><h2>${t("myMonth")} — ${monthKey()}</h2>${myProfile.jobTitle?`<p class="sub">${t("jobTitle")}: <b>${esc(myProfile.jobTitle)}</b></p>`:""}${summaryCards(displaySummary(myProfile,monthKey()))}</div>`+leaveBalanceCardHTML(myProfile);
}
function managerOwnScheduleHTML(){
 const ws=addDays(weekStartOf(todayKey()),mgrSchedWeekOffset*7);const dates=weekDates(ws);
 const doc=scheduleDoc(me.uid,ws);const submitted=!!(doc&&doc.submittedAt);
 return `<div class="card"><h2>${icon("calendar")} ${ownerT("جدولي","My schedule")}</h2>
 <div class="row"><button class="small secondary" id="mgrWkPrev">${t("prevWeek")}</button><button class="small secondary" id="mgrWkThis">${t("thisWeek")}</button><button class="small secondary" id="mgrWkNext">${t("nextWeek")}</button></div>
 <p class="sub center"><b>${ws}</b> ← <b>${dates[6]}</b></p>
 ${managerSchedLegendHTML()}<p class="muted">${ownerT("دوس على الخانة عشان تغير الشيفت.","Tap a cell to change the shift.")}</p>
 <div class="schedwrap"><table class="schedgrid excel"><thead><tr><th class="stickycol">${ownerT("المدير","Manager")}</th>${dates.map(dk=>`<th class="${dk===todayKey()?"todaycol":""}">${DAYS[new Date(dk+"T00:00:00").getDay()]}<br><span class="muted">${fmtDayDate(dk)}</span></th>`).join("")}</tr></thead>
 <tbody><tr><td class="stickycol"><b>${esc(myProfile.name)}</b></td>${dates.map(dk=>{const k=scheduleFor({...myProfile,id:me.uid},dk);return `<td class="${dk===todayKey()?"todaycol":""}"><button type="button" class="schedcell sym-${k}" data-mgr-sched-date="${dk}" data-value="${k}" data-orig="${k}" aria-label="${dk}">${SHIFT_SYM[k]}</button></td>`;}).join("")}</tr></tbody></table></div>
 <p class="muted" id="mgrSchedState">${(cache.requests||[]).some(r=>r.uid===me.uid&&r.type==="schedule-change"&&r.status==="pending"&&(r.scheduleWeekStart||r.date)===ws)?ownerT("طلب تعديل الجدول مستني موافقة الأونر، والجدول الحالي شغال زي ما هو.","Schedule change awaiting owner approval; current schedule stays active."):submitted?ownerT("الجدول مرفوع وبيظهر عند الأونر. أي تعديل بعد الرفع هيروح طلب موافقة للأونر.","Schedule submitted. Any later edit goes to the owner for approval."):ownerT("الجدول لسه ما اترفعش للأونر.","Schedule not submitted to the owner yet.")}</p>
 <button type="button" id="submitMgrSchedule">${submitted?ownerT("إرسال طلب تعديل","Send edit request"):ownerT("رفع / إرسال الجدول","Submit schedule")}</button></div>`;
}
function bindManagerOwnSchedule(){
 const prev=$("#mgrWkPrev"),thisW=$("#mgrWkThis"),next=$("#mgrWkNext");
 if(prev)prev.onclick=()=>{mgrSchedWeekOffset--;render();};
 if(thisW)thisW.onclick=()=>{mgrSchedWeekOffset=0;render();};
 if(next)next.onclick=()=>{mgrSchedWeekOffset++;render();};
 document.querySelectorAll("[data-mgr-sched-date]").forEach(cell=>{
  cell.onclick=()=>{
   const nxt=MANAGER_SHIFT_CODES[(MANAGER_SHIFT_CODES.indexOf(cell.dataset.value)+1)%MANAGER_SHIFT_CODES.length];
   cell.dataset.value=nxt;cell.className="schedcell sym-"+nxt;cell.textContent=SHIFT_SYM[nxt];
   const mcells={};document.querySelectorAll("[data-mgr-sched-date]").forEach(c=>{if(c.dataset.value!==c.dataset.orig)mcells[c.dataset.mgrSchedDate]=c.dataset.value;});
   mgrSchedDraft=Object.keys(mcells).length?{weekStart:addDays(weekStartOf(todayKey()),mgrSchedWeekOffset*7),cells:mcells,t:Date.now()}:null;scheduleSaveUiState();
   const st=$("#mgrSchedState");if(st)st.textContent=ownerT("فيه تعديلات لسه ما اتبعتتش. دوس إرسال طلب تعديل.","Unsubmitted changes. Tap Send edit request.");
  };
 });
 const mgrWs=addDays(weekStartOf(todayKey()),mgrSchedWeekOffset*7);
 if(mgrSchedDraft&&mgrSchedDraft.weekStart===mgrWs)
  document.querySelectorAll("[data-mgr-sched-date]").forEach(cell=>{const v=mgrSchedDraft.cells[cell.dataset.mgrSchedDate];
   if(v&&v!==cell.dataset.value){cell.dataset.value=v;cell.className="schedcell sym-"+v;cell.textContent=SHIFT_SYM[v]||v;}});
 const btn=$("#submitMgrSchedule");
 if(btn)btn.onclick=async()=>{
  const ws=addDays(weekStartOf(todayKey()),mgrSchedWeekOffset*7);const days={};
  document.querySelectorAll("[data-mgr-sched-date]").forEach(c=>{days[c.dataset.mgrSchedDate]=c.dataset.value;});
  btn.disabled=true;
  try{
   const res=await branchRecordCall({kind:"schedule",entries:[{uid:me.uid,weekStart:ws,days,submittedAt:Date.now()}]});
   mgrSchedDraft=null;saveUiState();
   if(res&&res.pendingApproval){if(res.request&&!cache.requests.some(r=>r.id===res.request.id))cache.requests=[res.request,...cache.requests];showMsg(ownerT("اتبعت طلب تعديل الجدول للأونر، والجدول الحالي شغال لحد ما يوافق","Schedule change sent to the owner; current schedule stays until approved"),"good");}
   else showMsg(ownerT("اترفع الجدول وبيظهر عند الأونر دلوقتي","Schedule submitted; the owner can see it now"),"good");
   render();
  }catch(e){showMsg(e.message||t("errGeneric"),"err");btn.disabled=false;}
 };
}
function safeSectionHTML(label,fn){
 try{return fn();}catch(e){console.error("section",label,e);return `<div class="card"><p class="muted">${ownerT("جزء من البيانات ماتحملش، باقي الصفحة شغال. حدّث الصفحة وحاول تاني.","Part of the data failed to load; the rest of the page works. Refresh and try again.")}</p></div>`;}
}
function viewMyData(){
 if(isOwner())return viewOwnerHome();
 if(!isManagerLike())return viewMonth();
 const month=monthKey();
 const summary=displaySummary(myProfile,month); // workora64 closed month shows snapshot
 const myAtt=cache.attendance.filter(a=>a.uid===me.uid&&inPayrollCycle(a.date,month)).sort((a,b)=>b.date.localeCompare(a.date));
 const myLeaves=cache.leaves.filter(l=>l.uid===me.uid).sort((a,b)=>b.date.localeCompare(a.date));
 const myAdj=cache.adjustments.filter(a=>a.uid===me.uid&&adjustmentInCycle(a,month)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const myReq=cache.requests.filter(r=>r.uid===me.uid).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const leaveLabel=x=>({annual:t("leaveAnnual"),casual:t("leaveCasual"),sick:t("leaveSick"),unpaid:t("leaveUnpaid"),weekly:t("leaveWeekly")}[x]||x);
 const adjLabel=x=>({advance:t("adjAdvance"),bonus:t("adjBonus"),penalty:t("adjPenalty"),absence:t("adjAbsence"),lateDeduction:ownerT("تعديل خصم تأخير","Late deduction adjustment"),absenceDeduction:ownerT("تعديل خصم غياب","Absence deduction adjustment")}[x]||x);
 $("#view").innerHTML=`
  <div class="card"><h2>${icon("user")} ${t("tabMyData")}</h2>
   <div class="row"><div><label>${t("monthlySalary")}</label><input id="mySalary" type="number" inputmode="numeric" min="0" value="${Number(myProfile.salary)||0}" readonly disabled><p class="muted">${ownerT("مرتبك بيغيره الأونر بس","Only the owner changes your salary")}</p></div>
   <div><label>${t("todayShift")}</label><input value="${esc(shiftLabelFor({...myProfile,id:me.uid},todayKey()))}" readonly disabled><p class="muted">${ownerT("شيفتك ويوم الأوف من جدولك الأسبوعي تحت، وبعد رفعه أي تعديل بموافقة الأونر","Your shift/day off come from your weekly schedule below; after submit, changes need owner approval")}</p></div></div>
  </div>
  ${safeSectionHTML("managerSchedule",managerOwnScheduleHTML)}
  ${safeSectionHTML("selfPanel",selfPanelHTML)}
  <div class="card"><h2>${t("myMonth")} — ${month}</h2>${safeSectionHTML("summary",()=>summaryCards(summary))}</div>
  <div class="card"><h2>${t("todayAttendance")} — ${month}</h2>
   ${myAtt.map(a=>`<div class="item"><b>${a.date}</b>${officialBadgeHTML(a.date)} · ${t("checkIn")} ${fmtTime(a.checkIn)} · ${t("checkOut")} ${fmtTime(effectiveCheckOut(a))}${offlineInfo(a)}</div>`).join("")||`<p class="muted">${t("noThisMonth")}</p>`}
  </div>
  <div class="card"><h2>${t("tabLeaves")}</h2>
   ${leaveBalanceHTML(myProfile)}
   <p class="muted">${ownerT("إجازاتك بيضيفها ويمسحها الأونر، مش انت بنفسك.","Your leaves are added/removed by the owner, not by yourself.")}</p>
   ${myLeaves.map(l=>`<div class="item"><b>${l.date}</b> · ${leaveLabel(l.leaveType)}${l.note?`<div class="muted">${esc(l.note)}</div>`:""}</div>`).join("")||`<p class="muted">${t("noMonthLeaves")}</p>`}
  </div>
 <div class="card"><h2>${t("adjTitle")}</h2>
   <p class="muted">${ownerT("سلفك ومكافآتك وجزاءاتك بيضيفها ويمسحها الأونر، مش انت بنفسك.","Your advances/bonuses/penalties are added/removed by the owner, not by yourself.")}</p>
   ${myAdj.map(a=>`<div class="item"><b>${adjLabel(a.type)}</b> · ${a.type==="absence"?ownerT("خصم ٣ أيام","3-day deduction"):money(a.amount)}<div class="muted">${esc(a.reason||"")} · ${a.date}</div></div>`).join("")||`<p class="muted">${t("noThisMonth")}</p>`}
  </div>
  <div class="card"><h2>${t("myRequests")}</h2>
   ${myReq.map(r=>requestItem(r,false)).join("")||`<p class="muted">${t("noMyRequests")}</p>`}
  </div>`;
 try{bindSelfPanel();}catch(e){console.error("bindSelfPanel",e);}
 try{bindManagerOwnSchedule();}catch(e){console.error("bindManagerOwnSchedule",e);}

}
function viewEmpSettings(){
 $("#view").innerHTML=accountSettingsCard()+langSettingsCard()+officialOccasionsCard();
 bindLangOptions(document);bindAccountSettings();bindOfficialOccasions();
}

// ---------- الإجازات ----------
function viewLeaves(){
 // workora62: annual leave balance + entitlement config. Owner sets the
 // company default and any manager/employee override; branch manager sets
 // own-branch employees only (never own). Backend enforces + audits.
 const people=isOwner()?[...cache.users.filter(u=>roleOfUser(u)==="employee"),...companyManagers()]:scopedEmployees();
 const companyDefault=(myCompany()&&myCompany().annualLeaveEntitlementDays!=null)?myCompany().annualLeaveEntitlementDays:"";
 $("#view").innerHTML=`
 <div class="card"><h2>${icon("leave")} ${ownerT("رصيد الإجازة السنوية","Annual leave balance")} — ${annualLeaveYear()}</h2>
  ${isOwner()?"":`<div class="item"><b>${esc(myProfile.name)}</b>${leaveBalanceHTML(myProfile)}</div>`}
  ${isOwner()?`<label>${ownerT("الرصيد الافتراضي للشركة كلها (يوم في السنة)","Company default entitlement (days/year)")}</label>
  <div class="row"><input id="leaveDefaultDays" type="number" inputmode="numeric" min="0" max="365" value="${companyDefault}" placeholder="${DEFAULT_ANNUAL_LEAVE_DAYS}"><button type="button" id="saveLeaveDefault">${ownerT("حفظ الافتراضي","Save default")}</button></div>
  <p class="muted">${ownerT("لو سيبته فاضي يبقى الافتراضي "+DEFAULT_ANNUAL_LEAVE_DAYS+" يوم. الرصيد الخاص بشخص بيغطي على الافتراضي.","Empty means the "+DEFAULT_ANNUAL_LEAVE_DAYS+"-day default. A per-person entitlement overrides it.")}</p>`:""}
  <label>${ownerT("رصيد خاص لشخص (يوم في السنة)","Per-person entitlement (days/year)")}</label>
  <select id="leaveEntEmp">${people.map(u=>`<option value="${u.id}">${esc(u.name)}${roleOfUser(u)==="branch_manager"||roleOfUser(u)==="manager"?" ("+ownerT("مدير","Manager")+")":""}</option>`).join("")}</select>
  <div class="row"><input id="leaveEntDays" type="number" inputmode="numeric" min="0" max="365" placeholder="${ownerT("عدد الأيام","Days")}"><button type="button" id="saveLeaveEnt">${ownerT("حفظ الرصيد","Save entitlement")}</button><button type="button" class="secondary" id="clearLeaveEnt">${ownerT("رجّع للافتراضي","Use default")}</button></div>
  ${people.map(u=>`<div class="item"><b>${esc(u.name)}</b>${leaveBalanceHTML(u)}</div>`).join("")||`<p class="muted">${t("noEmployees")}</p>`}
 </div>
 <div class="card"><h2>${t("addLeaveFor")}</h2>
  <label>${t("employee")}</label><select id="lEmp">${employeeOptions()}${isOwner()?companyManagers().map(u=>`<option value="${u.id}">${esc(u.name)} (${ownerT("مدير","Manager")})</option>`).join(""):""}</select>
  <div class="row"><div><label>${t("date")}</label><input type="date" id="lDate" value="${todayKey()}"></div>
  <div><label>${t("type")}</label><select id="lType"><option value="annual">${t("leaveAnnual")}</option><option value="casual">${t("leaveCasual")}</option><option value="sick">${t("leaveSick")}</option><option value="weekly">${t("leaveWeekly")}</option><option value="unpaid">${t("leaveUnpaid")}</option></select></div></div>
  <label>${t("noteOptional")}</label><input id="lNote">
  <button id="addLeave">${t("addLeave")}</button>
 </div>
 <div class="card"><h2>${t("monthLeaves")} · ${ownerT("كل الإجازات المحفوظة","All saved leaves")}</h2>
  ${[...cache.leaves].sort((a,b)=>b.date.localeCompare(a.date)).map(l=>`
   <div class="item"><b>${esc(userName(l.uid))}</b> · ${l.date} · ${{annual:t("leaveAnnual"),casual:t("leaveCasual"),sick:t("leaveSick"),unpaid:t("leaveUnpaid"),weekly:t("leaveWeekly")}[l.leaveType]||l.leaveType}
   ${l.note?`<div class="muted">${esc(l.note)}</div>`:""}
   <button class="small danger" data-del-leave="${l.id}">${t("delete")}</button></div>`).join("")||`<p class="muted">${t("noMonthLeaves")}</p>`}
 </div>`;
 const saveEntitlement=async(uid,days,btn)=>{
  if(btn)btn.disabled=true;
  try{
   requireCompany();
   if(!window.WORKORA_USE_BACKEND)throw new Error(ownerT("تعديل رصيد الإجازة لازم يتم من الخادم","Leave entitlement requires the backend"));
   const r=await callBackend("workoraSetLeaveEntitlement",{companyId:myProfile.companyId,uid:uid||null,days});
   if(uid){const m=membershipAny(uid);if(m)m.annualLeaveEntitlementDays=r.annualLeaveEntitlementDays;
    const u=cache.users.find(x=>x.id===uid);if(u)u.annualLeaveEntitlementDays=r.annualLeaveEntitlementDays;}
   else{const c=myCompany();if(c)c.annualLeaveEntitlementDays=r.annualLeaveEntitlementDays;}
   showMsg(ownerT("اتحفظ رصيد الإجازة السنوية","Annual leave entitlement saved"),"good");render();
  }catch(e){if(btn)btn.disabled=false;showMsg(e.message||t("errGeneric"),"err");}
 };
 const sd=$("#saveLeaveDefault");
 if(sd)sd.onclick=()=>{const v=$("#leaveDefaultDays").value.trim();saveEntitlement(null,v===""?null:Number(v),sd);};
 const se=$("#saveLeaveEnt");
 if(se)se.onclick=()=>{const uid=$("#leaveEntEmp").value,v=$("#leaveEntDays").value.trim();
  if(!uid)return showMsg(t("addEmployeesFirst"),"err");
  if(v===""||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>365)return showMsg(ownerT("اكتب رصيد إجازة صح من 0 لحد 365 يوم","Enter a valid entitlement, 0-365 days"),"err");
  saveEntitlement(uid,Number(v),se);};
 const ce=$("#clearLeaveEnt");
 if(ce)ce.onclick=()=>{const uid=$("#leaveEntEmp").value;if(!uid)return showMsg(t("addEmployeesFirst"),"err");saveEntitlement(uid,null,ce);};
 $("#addLeave").onclick=async()=>{
  if(!$("#lEmp").value)return showMsg(t("addEmployeesFirst"),"err");
  if(isMonthClosed($("#lEmp").value,payrollCycleKey($("#lDate").value||todayKey())))return showMsg(ownerT("الشهر ده مقفول، التعديل يكون بتصحيح مرتب","Month closed; use a payroll correction"),"err"); // workora63
  const btn=$("#addLeave");btn.disabled=true;
  try{const payload={kind:"leave",action:"create",uid:$("#lEmp").value,date:$("#lDate").value,leaveType:$("#lType").value,note:$("#lNote").value.trim()};payload.idempotencyKey="leave_"+payload.uid+"_"+payload.date+"_"+payload.leaveType;const r=await branchRecordCall(payload);const rec={id:r.id||payload.idempotencyKey,uid:payload.uid,companyId:myProfile.companyId,branchId:branchOfUser(cache.users.find(x=>x.id===payload.uid))||myProfile.branchId,date:payload.date,leaveType:payload.leaveType,note:payload.note};if(!cache.leaves.some(x=>x.id===rec.id))cache.leaves=[rec,...cache.leaves];render();}
  catch(e){btn.disabled=false;return showMsg(e.message||t("errGeneric"),"err");}
  clearFormDraftIds(["lNote"]);showMsg(t("leaveAdded"),"good");
 };
 document.querySelectorAll("[data-del-leave]").forEach(b=>b.onclick=async()=>{const _lv=(cache.leaves||[]).find(x=>x.id===b.dataset.delLeave);if(_lv&&isMonthClosed(_lv.uid,payrollCycleKey(_lv.date)))return showMsg(ownerT("الشهر ده مقفول، التعديل يكون بتصحيح مرتب","Month closed; use a payroll correction"),"err");if(!confirmDeleteRecord())return;try{await branchRecordCall({kind:"leave",action:"delete",id:b.dataset.delLeave});cache.leaves=cache.leaves.filter(x=>x.id!==b.dataset.delLeave);render();showMsg(ownerT("اتمسحت الإجازة واتسجل الحذف","Leave deleted and audited"),"good");}catch(e){showMsg(e.message||t("errGeneric"),"err");}});
}


// ---------- منظومة المرتبات المتكاملة (workora62) ----------
// Salary history + monthly close snapshot/allocations/hash + corrections.
// STAGING TRIAL: owner writes via Firestore transaction + audit in same
// transaction, guarded by rules. Production target: Backend-only writes
// (Blaze) — client path must be disabled then. Closed month is immutable:
// no edit/delete of snapshot/allocations; fix only via correction record
// creating a new snapshot version, original preserved.
const PAYROLL_ADDITIONS=["baseMinor","overtimeMinor","bonusesMinor","officialMinor","otherAddMinor"];
function payrollCompanyId(){return myProfile.companyId||"legacy";}
function payrollKey(uid,month){return payrollCompanyId()+"_"+uid+"_"+month;}
function payrollControl(uid,month){const c=(cache.payrollMonthControls||[]).find(c=>c.id===payrollKey(uid,month));if(c)return c;const snap=[...(cache.payrollSnapshots||[])].filter(x=>x.uid===uid&&x.month===month&&x.status==="closed").sort((a,b)=>(b.version||0)-(a.version||0))[0];return snap?{id:payrollKey(uid,month),companyId:snap.companyId,branchId:snap.branchId,uid,month,status:"closed",currentClosedSnapshotId:snap.id,latestVersion:snap.version,snapshotHash:snap.snapshotHash,correctionIds:[]}:null;} // workora62 legacy control without scope: snapshot proves closed after reload
function payrollSnapshot(uid,month){const c=payrollControl(uid,month);if(!c||!c.currentClosedSnapshotId)return null;return (cache.payrollSnapshots||[]).find(x=>x.id===c.currentClosedSnapshotId)||null;}
function isMonthClosed(uid,month){const c=payrollControl(uid,month);return !!(c&&c.status==="closed");} // workora63 client guard helper
function cairoTodayKey(){const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((a,x)=>(a[x.type]=x.value,a),{});return `${parts.year}-${parts.month}-${parts.day}`;}
function payrollClosable(month){return cairoTodayKey()>month+"-25";} // workora63 close only after the 25th (Cairo)
// workora63: closed month display = latest snapshot components overlaid on
// the live summary (live counts like present/absent stay live).
function displaySummary(u,month){
 const s=monthSummary(u,month);
 const snap=[...(cache.payrollSnapshots||[])].filter(x=>x.uid===u.id&&x.month===month&&x.status==="closed"&&x.components).sort((a,b)=>(b.version||0)-(a.version||0))[0];
 if(!snap)return s;
 const c=snap.components,M=v=>v==null?null:(Number(v)||0)/100;
 const earlyDed=M(c.earlyMinor)??s.earlyDed;
 const liveEarly=(s.earlyPermDed||0)+(s.earlyNoPermDed||0);
 const earlyPermDed=liveEarly>0?earlyDed*(s.earlyPermDed||0)/liveEarly:earlyDed;
 const advances=M(c.advancesMinor)??s.advances;
 const deductions=M(c.deductionsMinor)??((M(c.absenceMinor)??s.absenceDed)+(M(c.unpaidLeaveMinor)??s.unpaidDed)+(M(c.lateMinor)??s.lateDed)+earlyDed+(M(c.penaltiesMinor)??s.penalties)+advances+(M(c.otherDeductMinor)||0));
 const base=M(c.baseMinor)??s.base,otPay=M(c.overtimeMinor)??s.otPay,bonuses=M(c.bonusesMinor)??s.bonuses,officialPay=M(c.officialMinor)??s.officialPay,otherAdd=M(c.otherAddMinor)||0;
 return{...s,closed:true,snapshotVersion:snap.version||null,
  salary:snap.basisSalaryMinor!=null?snap.basisSalaryMinor/100:s.salary,base,
  absenceDed:M(c.absenceMinor)??s.absenceDed,unpaidDed:M(c.unpaidLeaveMinor)??s.unpaidDed,
  lateDed:M(c.lateMinor)??s.lateDed,earlyDed,earlyPermDed,earlyNoPermDed:earlyDed-earlyPermDed,
  otPay,bonuses,penalties:M(c.penaltiesMinor)??s.penalties,advances,officialPay,otherAdd,otherDeduct:M(c.otherDeductMinor)||0,
  advanceRemaining:Math.max(0,(s.advanceLimit||0)-advances),advanceOver:Math.max(0,advances-(s.advanceLimit||0)),
  deductions,net:M(c.netMinor)??(base-deductions+otPay+bonuses+officialPay+otherAdd)};
}
function payrollComponentsMinor(u,month){const s=monthSummary(u,month);const M=v=>Math.round((Number(v)||0)*100);
 const c={baseMinor:M(s.base??s.salary),absenceMinor:M(s.absenceDed),unpaidLeaveMinor:M(s.unpaidDed),lateMinor:M(s.lateDed),earlyMinor:M(s.earlyDed),overtimeMinor:M(s.otPay),bonusesMinor:M(s.bonuses),penaltiesMinor:M(s.penalties),advancesMinor:M(s.advances),officialMinor:M(s.officialPay),otherAddMinor:0,otherDeductMinor:0};
 c.additionsMinor=PAYROLL_ADDITIONS.reduce((x,k)=>x+c[k],0);
 c.deductionsMinor=Object.keys(c).filter(k=>!PAYROLL_ADDITIONS.includes(k)&&!["additionsMinor","deductionsMinor","netMinor"].includes(k)).reduce((x,k)=>x+c[k],0);
 c.netMinor=c.additionsMinor-c.deductionsMinor;
 return{summary:s,components:c};}
function canonicalJSON(v){if(Array.isArray(v))return "["+v.map(canonicalJSON).join(",")+"]";if(v&&typeof v==="object")return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonicalJSON(v[k])).join(",")+"}";return JSON.stringify(v);}
async function sha256Hex(text){const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function payrollAllocationsFor(snapshot){const out=[];for(const[k,v]of Object.entries(snapshot.components)){if(["additionsMinor","deductionsMinor","netMinor"].includes(k))continue;out.push({id:await sha256Hex(canonicalJSON({snapshotId:snapshot.id,componentType:k,branchId:snapshot.branchId})),snapshotId:snapshot.id,companyId:snapshot.companyId,branchId:snapshot.branchId,uid:snapshot.uid,month:snapshot.month,componentType:k,amountMinor:v,direction:PAYROLL_ADDITIONS.includes(k)?"addition":"deduction",createdBy:me.uid});}return out;}
async function closePayrollMonth(u,month){
 if(window.WORKORA_USE_BACKEND&&myProfile.companyId){const s=monthSummary(u,month);const M=v=>Math.round((Number(v)||0)*100);return callBackend("workoraPayrollClose",{companyId:myProfile.companyId,uid:u.id,month,idempotencyKey:payrollKey(u.id,month),inputs:{absenceDays:s.absenceDeductionDays??s.absent,unpaidLeaveDays:s.unpaidDays||0,lateMinutes:s.lateMin,lateDeductionMinor:M(s.lateDed),absenceDeductionMinor:M(s.absenceDed),earlyMinutes:s.earlyMin,earlyDeductionMinor:M(s.earlyDed),overtimePayableMinutes:s.isManager?0:s.otMin,overtimeMultiplier:Number(settings?.overtime)||1.5,divisor:Number(settings?.divisor)||30,bonusesMinor:M(s.bonuses),penaltiesMinor:M(s.penalties),advancesMinor:M(s.advances),officialMinor:M(s.officialPay),officialDays:s.officialDays}});} // workora63 earlyDeductionMinor sent; no otherDeduct hack (server override wins)
 const key=payrollKey(u.id,month);const existing=payrollControl(u.id,month);
 if(existing&&existing.status==="closed")throw new Error(ownerT("الشهر ده مقفول أصلًا، التعديل بتصحيح مسجل بس","Month already closed; correction only"));
 const version=((existing&&existing.latestVersion)||0)+1;
 const{components}=payrollComponentsMinor(u,month);
 const _cyc=payrollCycleRange(month);const snapshot={id:key+"_v"+version,companyId:payrollCompanyId(),branchId:branchOfUser(u)||null,uid:u.id,month,periodStart:_cyc.start,periodEnd:_cyc.closeDate,cycleDays:_cyc.days,version,status:"closed",components,basisSalaryMinor:Math.round(salaryBasisFor(u,month)*100),segments:salaryHistoryFor(u).map(h=>({from:h.effectiveFrom,to:h.effectiveTo,salaryMinor:h.salaryMinor})),calculationVersion:1,closedAt:new Date().toISOString(),closedBy:me.uid,createdBy:me.uid};
 snapshot.snapshotHash=await sha256Hex(canonicalJSON(snapshot));
 const allocations=await payrollAllocationsFor(snapshot);
 const add=allocations.filter(a=>a.direction==="addition").reduce((x,a)=>x+a.amountMinor,0);
 const ded=allocations.filter(a=>a.direction==="deduction").reduce((x,a)=>x+a.amountMinor,0);
 if(add!==components.additionsMinor||ded!==components.deductionsMinor||add-ded!==components.netMinor)throw new Error("allocation reconciliation failed");
 await db.runTransaction(async tx=>{
  const cur=await tx.get(db.collection("payrollMonthControls").doc(key));
  if(cur.exists&&cur.data().status==="closed")throw new Error(ownerT("الشهر اتقفل خلاص","Month already closed"));
  tx.set(db.collection("payrollSnapshots").doc(snapshot.id),snapshot);
  allocations.forEach(a=>tx.set(db.collection("payrollAllocations").doc(a.id),a));
  tx.set(db.collection("payrollMonthControls").doc(key),{companyId:snapshot.companyId,branchId:snapshot.branchId,uid:u.id,month,status:"closed",currentClosedSnapshotId:snapshot.id,latestVersion:version,snapshotHash:snapshot.snapshotHash,correctionIds:(existing&&existing.correctionIds)||[],updatedAt:Date.now(),createdBy:me.uid});
  tx.set(db.collection("auditLogs").doc(),{companyId:snapshot.companyId,branchId:snapshot.branchId,actorUid:me.uid,action:"payroll.month.close",targetType:"payrollMonth",targetId:key,after:{status:"closed",snapshotId:snapshot.id,netMinor:components.netMinor,snapshotHash:snapshot.snapshotHash},createdAt:new Date().toISOString()});
 });
 return snapshot;
}
async function applyPayrollCorrection(u,month,componentType,deltaEGP,reason){
 if(window.WORKORA_USE_BACKEND&&myProfile.companyId){if(!reason.trim())throw new Error(ownerT("اكتب سبب التصحيح","Correction reason required"));return callBackend("workoraPayrollCorrection",{companyId:myProfile.companyId,uid:u.id,month,componentType,delta:deltaEGP,reason:reason.trim()});}
 if(!reason.trim())throw new Error(ownerT("اكتب سبب التصحيح","Correction reason required"));
 const deltaMinor=Math.round(deltaEGP*100);if(!deltaMinor)throw new Error(ownerT("اكتب مبلغ تصحيح غير صفر","Non-zero correction amount"));
 const key=payrollKey(u.id,month);const control=payrollControl(u.id,month);const prev=payrollSnapshot(u.id,month);
 if(!control||control.status!=="closed"||!prev)throw new Error(ownerT("الشهر مش مقفول","Month is not closed"));
 const correctionId=key+"_corr_"+(await sha256Hex(canonicalJSON({base:prev.id,componentType,deltaMinor,reason:reason.trim()}))).slice(0,24);
 if((control.correctionIds||[]).includes(correctionId))throw new Error(ownerT("التصحيح ده اتسجل قبل كده","Correction already applied"));
 const components={...prev.components,[componentType]:(prev.components[componentType]||0)+deltaMinor};
 if(components[componentType]<0)throw new Error(ownerT("التصحيح هيخلي البند بالسالب","Correction makes component negative"));
 components.additionsMinor=PAYROLL_ADDITIONS.reduce((x,k)=>x+(components[k]||0),0);
 components.deductionsMinor=Object.keys(components).filter(k=>!PAYROLL_ADDITIONS.includes(k)&&!["additionsMinor","deductionsMinor","netMinor"].includes(k)).reduce((x,k)=>x+components[k],0);
 components.netMinor=components.additionsMinor-components.deductionsMinor;
 const version=(control.latestVersion||prev.version||1)+1;
 const snapshot={id:key+"_v"+version,companyId:payrollCompanyId(),branchId:prev.branchId||branchOfUser(u)||null,uid:u.id,month,periodStart:prev.periodStart||payrollCycleRange(month).start,periodEnd:prev.periodEnd||payrollCycleRange(month).closeDate,cycleDays:prev.cycleDays||payrollCycleRange(month).days,version,status:"closed",components,basisSalaryMinor:prev.basisSalaryMinor,segments:prev.segments||[],calculationVersion:prev.calculationVersion||1,closedAt:new Date().toISOString(),closedBy:me.uid,createdBy:me.uid,correctionOf:prev.id,correctionId};
 snapshot.snapshotHash=await sha256Hex(canonicalJSON(snapshot));
 const allocations=await payrollAllocationsFor(snapshot);
 const correction={id:correctionId,companyId:snapshot.companyId,branchId:snapshot.branchId,uid:u.id,month,componentType,deltaMinor,reason:reason.trim(),baseSnapshotId:prev.id,newSnapshotId:snapshot.id,createdBy:me.uid,createdAt:new Date().toISOString()};
 await db.runTransaction(async tx=>{
  const cur=await tx.get(db.collection("payrollMonthControls").doc(key));
  if(!cur.exists||cur.data().status!=="closed"||cur.data().currentClosedSnapshotId!==prev.id)throw new Error(ownerT("فيه نسخة أحدث، حدّث الصفحة","Stale correction base"));
  if((cur.data().correctionIds||[]).includes(correctionId))throw new Error(ownerT("التصحيح ده اتسجل قبل كده","Correction already applied"));
  tx.set(db.collection("payrollSnapshots").doc(snapshot.id),snapshot);
  allocations.forEach(a=>tx.set(db.collection("payrollAllocations").doc(a.id),a));
  tx.set(db.collection("payrollCorrections").doc(correctionId),correction);
  tx.set(db.collection("payrollMonthControls").doc(key),{...cur.data(),currentClosedSnapshotId:snapshot.id,latestVersion:version,snapshotHash:snapshot.snapshotHash,correctionIds:[...(cur.data().correctionIds||[]),correctionId],updatedAt:Date.now()});
  tx.set(db.collection("auditLogs").doc(),{companyId:snapshot.companyId,branchId:snapshot.branchId,actorUid:me.uid,action:"payroll.correction.apply",targetType:"payrollMonth",targetId:key,before:{snapshotId:prev.id,netMinor:prev.components.netMinor},after:{snapshotId:snapshot.id,netMinor:components.netMinor,componentType,deltaMinor},reason:correction.reason,createdAt:new Date().toISOString()});
 });
 return snapshot;
}
async function saveSalaryHistory(u,salaryEGP,effectiveFrom){
 if(window.WORKORA_USE_BACKEND&&myProfile.companyId)return callBackend("workoraSalaryChange",{companyId:myProfile.companyId,uid:u.id,salary:salaryEGP,effectiveFrom});
 if(!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)||!(salaryEGP>=0))throw new Error(ownerT("اكتب مرتب وتاريخ صح","Valid salary and date required"));
 const hist=salaryHistoryFor(u);const open=hist.find(h=>!h.effectiveTo);
 if(open&&effectiveFrom<=open.effectiveFrom)throw new Error(ownerT("تاريخ بداية المرتب الجديد لازم بعد بداية الحالي","New salary must start after current segment"));
 const batch=db.batch();const companyId=payrollCompanyId();
 if(open)batch.update(db.collection("salaryHistory").doc(open.id),{effectiveTo:effectiveFrom,updatedAt:Date.now()});
 const id=companyId+"_"+u.id+"_"+effectiveFrom;
 batch.set(db.collection("salaryHistory").doc(id),{companyId,branchId:branchOfUser(u)||null,uid:u.id,salaryMinor:Math.round(salaryEGP*100),effectiveFrom,effectiveTo:null,createdBy:me.uid,createdAt:Date.now(),updatedAt:Date.now()});
 batch.update(db.collection("users").doc(u.id),{salary:salaryEGP,updatedAt:Date.now()});
 const m=membershipOf(u.id);if(m)batch.update(db.collection("memberships").doc(m.id),{salaryCacheMinor:Math.round(salaryEGP*100),updatedAt:Date.now()});
 batch.set(db.collection("auditLogs").doc(),{companyId,branchId:branchOfUser(u)||null,actorUid:me.uid,action:"payroll.salaryHistory.change",targetType:"user",targetId:u.id,after:{salaryMinor:Math.round(salaryEGP*100),effectiveFrom},createdAt:new Date().toISOString()});
 await batch.commit();
}
function payrollSystemCard(emps,month){
 if(!isOwner())return"";
 const compOpts=[["baseMinor","الأساسي"],["absenceMinor","غياب"],["lateMinor","تأخير"],["earlyMinor","انصراف بدري"],["overtimeMinor","أوفرتايم"],["bonusesMinor","مكافأة"],["penaltiesMinor","جزاء"],["advancesMinor","سلفة"],["officialMinor","مناسبة ×2"]].map(([v,l])=>`<option value="${v}">${ownerT(l,v)}</option>`).join("");
 const rows=emps.map(u=>{const c=payrollControl(u.id,month);const snap=payrollSnapshot(u.id,month);const closed=c&&c.status==="closed";
  const live=payrollComponentsMinor(u,month).components;
  return `<div class="item"><b>${esc(u.name)}</b> ${closed?`<span class="badge b-approved">${ownerT("مقفول","Closed")} v${snap?snap.version:"?"}</span>`:`<span class="badge">${ownerT("مفتوح","Open")}</span>`}
  <div class="muted">${ownerT("الصافي","Net")}: <b>${money((closed&&snap?snap.components.netMinor:live.netMinor)/100)}</b>${closed&&snap?` · Hash ${esc(String(snap.snapshotHash||"").slice(0,12))}…`:""}</div>
  ${closed?`<div class="row"><div><label>${ownerT("بند التصحيح","Correction component")}</label><select id="corrComp-${u.id}">${compOpts}</select></div>
   <div><label>${ownerT("مبلغ التصحيح (+/-)","Correction amount (+/-)")}</label><input id="corrAmt-${u.id}" type="number" inputmode="numeric"></div></div>
   <label>${ownerT("سبب التصحيح","Correction reason")}</label><input id="corrReason-${u.id}">
   <button type="button" class="secondary" data-payroll-correct="${u.id}">${ownerT("سجّل تصحيح","Record correction")}</button>`
  :`<button type="button" data-payroll-close="${u.id}" ${payrollClosable(month)?"":"disabled"}>${ownerT("اقفل شهر","Close month")} ${month}</button>${payrollClosable(month)?"":`<p class="muted">${ownerT("الشهر لسه مخلصش، القفل من يوم 26","Month not finished yet; closing opens on the 26th")}</p>`}`}</div>`;}).join("");
 const hist=[...(cache.salaryHistory||[])].sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom)).slice(0,30);
 const corrs=[...(cache.payrollCorrections||[])].filter(x=>x.month===month);
 return `<div class="card"><h2>${ownerT("إغلاق الشهر وتاريخ المرتبات","Month close & salary history")}</h2>
 ${rows||`<p class="muted">${t("noEmployees")}</p>`}
 ${corrs.length?`<h3>${ownerT("تصحيحات الشهر","Month corrections")}</h3>`+corrs.map(x=>`<div class="item"><b>${esc(userName(x.uid))}</b> · ${esc(x.componentType)} · ${money(x.deltaMinor/100)}<div class="muted">${esc(x.reason||"")}</div></div>`).join(""):""}
 <h3>${ownerT("تغيير مرتب بتاريخ بداية","Salary change with effective date")}</h3>
 <label>${t("employee")}</label><select id="shEmp">${employeeOptions()}</select>
 <div class="row"><div><label>${t("monthlySalary")}</label><input id="shSalary" type="number" inputmode="numeric"></div>
 <div><label>${ownerT("من تاريخ","Effective from")}</label><input id="shFrom" type="date" value="${todayKey()}"></div></div>
 <button type="button" id="shSave">${ownerT("احفظ في تاريخ المرتبات","Save to salary history")}</button>
 ${hist.map(h=>`<div class="item"><b>${esc(userName(h.uid))}</b> · ${money(h.salaryMinor/100)} · ${esc(h.effectiveFrom)} → ${esc(h.effectiveTo||ownerT("لحد دلوقتي","current"))}</div>`).join("")}
 </div>`;
}
function bindPayrollSystem(emps,month){
 document.querySelectorAll("[data-payroll-close]").forEach(b=>b.onclick=async()=>{if(!payrollClosable(month))return showMsg(ownerT("الشهر لسه مخلصش، القفل من يوم 26","Month not finished yet; closing opens on the 26th"),"err");const u=emps.find(x=>x.id===b.dataset.payrollClose);if(!u||!confirm(ownerT("تقفل شهر "+month+" لـ "+u.name+"؟ بعد القفل التعديل بتصحيح مسجل بس","Close month?")))return;b.disabled=true;try{const r=await closePayrollMonth(u,month);showMsg(r&&r.alreadyClosed?ownerT("الشهر مقفول أصلًا ونسخته محفوظة","Month already closed; snapshot saved"):ownerT("اتقفل الشهر واتحفظت نسخته","Month closed"),"good");render();}catch(e){showMsg(e.message||t("errGeneric"),"err");b.disabled=false;}});
 document.querySelectorAll("[data-payroll-correct]").forEach(b=>b.onclick=async()=>{const u=emps.find(x=>x.id===b.dataset.payrollCorrect);if(!u)return;b.disabled=true;try{await applyPayrollCorrection(u,month,$("#corrComp-"+u.id).value,Number($("#corrAmt-"+u.id).value),$("#corrReason-"+u.id).value);clearFormDrafts(k=>/#corr(Amt|Reason)-/.test(k));showMsg(ownerT("اتسجل التصحيح واتعملت نسخة جديدة، الأصلية محفوظة","Correction recorded"),"good");}catch(e){showMsg(e.message||t("errGeneric"),"err");b.disabled=false;}});
 const sh=$("#shSave");if(sh)sh.onclick=async()=>{const u=cache.users.find(x=>x.id===$("#shEmp").value);if(!u)return showMsg(t("addEmployeesFirst"),"err");sh.disabled=true;try{await saveSalaryHistory(u,Number($("#shSalary").value),$("#shFrom").value);clearFormDraftIds(["shSalary"]);showMsg(ownerT("اتحفظ تاريخ المرتب","Salary history saved"),"good");}catch(e){showMsg(e.message||t("errGeneric"),"err");sh.disabled=false;}};
}

// ---------- المرتبات ----------
function viewPayroll(){
 const[_cy,_cm]=monthKey().split("-").map(Number);const _sel=new Date(_cy,_cm-1+payrollMonthOffset,1);const month=_sel.getFullYear()+"-"+String(_sel.getMonth()+1).padStart(2,"0");const _cyc=payrollCycleRange(month);
 const emps=scopedEmployees();
 const payBranches=isOwner()?companyBranches():[];
 const payScope=isOwner()?(ownerSelectedBranchId?(companyBranches().find(b=>b.id===ownerSelectedBranchId)||{}).name||ownerSelectedBranchId:ownerT("كل الفروع","All branches")):(myProfile.branchId?branchName(myProfile.branchId):ownerT("فرعك","Your branch"));
 $("#view").innerHTML=`
 <div class="card"><h2>${t("payrollOf")} ${month}</h2><p class="muted">${ownerT("المرتبات المعروضة:","Showing payroll for:")} <b>${esc(payScope)}</b></p>
 ${isOwner()?`<label>${ownerT("الفرع","Branch")}</label><select id="payBranchFilter"><option value="" ${!ownerSelectedBranchId?"selected":""}>${ownerT("كل الفروع","All branches")}</option>${payBranches.map(b=>`<option value="${esc(b.id)}" ${b.id===ownerSelectedBranchId?"selected":""}>${esc(b.name||b.id)}</option>`).join("")}</select>`:""}<p class="muted">${ownerT("دورة المرتبات من","Payroll cycle")} ${_cyc.start} ${ownerT("لحد","to")} ${_cyc.closeDate} (${ownerT("القفل يوم 25","closes on the 25th")})</p>
  <div class="row"><button type="button" class="secondary" id="payPrevMonth">${ownerT("الشهر اللي فات","Previous month")}</button><button type="button" class="secondary" id="payThisMonth">${ownerT("الشهر ده","This month")}</button></div>
    <div class="paytable"><table><tr><th>${t("colEmployee")}</th><th>${t("colPresent")}</th><th>${t("colAbsent")}</th><th>${t("totalAdvances")}</th><th>${t("advanceRemaining")}</th><th>${t("colDeducted")}</th><th>${t("colNet")}</th></tr>
  ${emps.map(u=>{const s=displaySummary(u,month);return `<tr><td class="bidi">${esc(u.name)}${suspendedBadgeHTML(u)}${u.jobTitle?`<br><span class="muted">${esc(u.jobTitle)}</span>`:""}</td><td>${s.present}</td><td>${s.absent}</td><td>${money(s.advances)}</td><td>${money(s.advanceRemaining||0)}</td><td>${money(s.deductions)}</td><td><b>${money(s.net)}</b></td></tr>`;}).join("")}
    </table></div>
    <div class="paycards">${emps.map(u=>{const s=displaySummary(u,month);return `<div class="paycard"><div class="paycard-head"><span class="personline">${avatarHTML(u,"avatar-sm")}<b class="bidi">${esc(u.name)}${u.jobTitle?` <span class="muted">· ${esc(u.jobTitle)}</span>`:""}</b></span><span class="paynet">${money(s.net)}<small>${t("colNet")}</small></span></div><div class="paygrid"><span>${t("colPresent")}<b>${s.present}</b></span><span>${ownerT("مناسبة ×2","Official ×2")}<b>${s.officialDays||0} (${money(s.officialPay||0)})</b></span><span>${t("colAbsent")}<b>${s.absent}</b></span><span>${t("totalAdvances")}<b>${money(s.advances)}</b></span><span>${t("advanceRemaining")}<b>${money(s.advanceRemaining||0)}</b></span><span>${t("colDeducted")}<b>${money(s.deductions)}</b></span></div></div>`;}).join("")||`<div class="empty compact">${t("noEmployees")}</div>`}</div>
  <p class="muted">${t("teamNetTotal")}: <b>${money(emps.reduce((t,u)=>t+displaySummary(u,month).net,0))}</b></p>
  <button id="csvBtn">${t("downloadExcel")}</button>
 </div>
 ${payrollSystemCard(emps,month)}
 <div class="card"><h2>${t("adjTitle")}</h2>
  <label>${t("employee")}</label><select id="aEmp">${employeeOptions()}${isOwner()?companyManagers().map(u=>`<option value="${u.id}">${esc(u.name)} (${ownerT("مدير","Manager")})</option>`).join(""):""}</select>
  <div class="row"><div><label>${t("type")}</label><select id="aType"><option value="advance">${t("adjAdvance")}</option><option value="bonus">${t("adjBonus")}</option><option value="penalty">${t("adjPenalty")}</option><option value="absence">${t("adjAbsence")}</option><option value="lateDeduction">${ownerT("تعديل خصم تأخير (+/-)","Late deduction adjustment (+/-)")}</option><option value="absenceDeduction">${ownerT("تعديل خصم غياب (+/-)","Absence deduction adjustment (+/-)")}</option></select></div>
  <div><label>${t("amount")}</label><input id="aAmount" type="number" inputmode="numeric"></div></div>
  <div class="row"><div><label>${t("date")}</label><input id="aDate" type="date" value="${todayKey()}"></div></div>
  <p class="muted" id="absenceNote" hidden>${ownerT("الغياب بيخصم ٣ أيام تلقائيًا، من غير ما تكتب مبلغ.","Absence automatically deducts 3 days; no amount needed.")}</p>
  <label>${t("reason")}</label><input id="aReason">
  <button id="addAdj">${t("add")}</button>
  <h3>${t("thisMonthItems")}</h3>
  ${cache.adjustments.filter(a=>adjustmentInCycle(a,month)).map(a=>`
   <div class="item"><b>${esc(userName(a.uid))}</b> · ${{advance:t("adjAdvance"),bonus:t("adjBonus"),penalty:t("adjPenalty"),absence:t("adjAbsence"),lateDeduction:ownerT("تعديل خصم تأخير","Late deduction adjustment"),absenceDeduction:ownerT("تعديل خصم غياب","Absence deduction adjustment")}[a.type]} · ${a.type==="absence"?ownerT("خصم ٣ أيام","3-day deduction"):money(a.amount)}
   <div class="muted">${esc(a.reason||"")} · ${a.date}</div>
   <button class="small danger" data-del-adj="${a.id}">${t("delete")}</button></div>`).join("")||`<p class="muted">${t("noThisMonth")}</p>`}
 </div>`;
 const pbf=$("#payBranchFilter");if(pbf)pbf.onchange=()=>{ownerSelectedBranchId=pbf.value||null;render();};
 $("#payPrevMonth").onclick=()=>{payrollMonthOffset--;render();};
 $("#payThisMonth").onclick=()=>{payrollMonthOffset=0;render();};bindPayrollSystem(emps,month);
 const syncAdjType=()=>{const isAbs=$("#aType").value==="absence";$("#aAmount").disabled=isAbs;$("#aAmount").value=isAbs?"":$("#aAmount").value;const n=$("#absenceNote");if(n)n.hidden=!isAbs;};
 $("#aType").onchange=syncAdjType;syncAdjType();
 $("#addAdj").onclick=async()=>{
  const isAbsence=$("#aType").value==="absence";
  const amount=isAbsence?0:Number($("#aAmount").value);
  const adjDate=$("#aDate").value||todayKey();
  if(!$("#aEmp").value||(!isAbsence&&!amount))return showMsg(t("errChooseAmount"),"err");
  if($("#aType").value==="advance"){
   const emp=cache.users.find(u=>u.id===$("#aEmp").value);
   if(emp){const sm=monthSummary(emp,payrollCycleKey(todayKey())); // workora62 remaining for cycle of advance date, not viewed month
    if(amount>(sm.advanceRemaining||0))return showMsg(ownerT("السلفة دي عدت حد السلف 25% من المرتب، مش هتتضاف","Advance exceeds the 25% salary limit"),"err");
   }
  }
  const _pc=payrollControl($("#aEmp").value,payrollCycleKey(adjDate));if(_pc&&_pc.status==="closed")return showMsg(ownerT("الشهر مقفول، التعديل بتصحيح مسجل بس","Month closed; correction only"),"err");
  // workora73: one idempotency key per submit intent — double-tap or
  // retry replays the same key (server returns the original record,
  // never a duplicate deduction); editing the form mints a new key,
  // and success clears it so a deliberate second record still works.
  const _fp=[$("#aEmp").value,$("#aType").value,amount,adjDate,$("#aReason").value.trim()].join("|");
  if(!window.__adjKey||window.__adjKeyFp!==_fp){window.__adjKey="adj_"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);window.__adjKeyFp=_fp;}
  try{const rec=await branchRecordCall({kind:"adjustment",action:"create",uid:$("#aEmp").value,type:$("#aType").value,amount,...(isAbsence?{deductionDays:3}:{}),idempotencyKey:isAbsence?"absence_"+$("#aEmp").value+"_"+adjDate:window.__adjKey,reason:$("#aReason").value.trim()||(isAbsence?ownerT("غياب","Absence"):""),date:adjDate,month:payrollCycleKey(adjDate)});window.__adjKey=null;window.__adjKeyFp=null;if(rec&&rec.id&&!cache.adjustments.some(x=>x.id===rec.id))cache.adjustments=[rec,...cache.adjustments];render();}
  catch(e){return showMsg(e.message||t("errGeneric"),"err");}
  clearFormDraftIds(["aAmount","aReason"]);showMsg(t("adjAdded"),"good");
 };
 document.querySelectorAll("[data-del-adj]").forEach(b=>b.onclick=async()=>{const _adj=(cache.adjustments||[]).find(x=>x.id===b.dataset.delAdj);if(_adj&&isMonthClosed(_adj.uid,_adj.date?payrollCycleKey(_adj.date):_adj.month))return showMsg(ownerT("الشهر ده مقفول، التعديل يكون بتصحيح مرتب","Month closed; use a payroll correction"),"err");if(!confirmDeleteRecord())return;try{await branchRecordCall({kind:"adjustment",action:"delete",id:b.dataset.delAdj});showMsg(ownerT("اتمسح السجل واتسجل الحذف","Record deleted and audited"),"good");}catch(e){showMsg(e.message||t("errGeneric"),"err");}});
 $("#csvBtn").onclick=()=>{
  const head=t("csvHead");
  const rows=emps.map(u=>{const s=displaySummary(u,month);return[u.name,u.jobTitle||"",Math.round(s.salary),s.present,s.absent,s.leaveDays,s.weeklyLeaveDays||0,s.lateCount,fmtDuration(s.lateMin),Math.round(s.absenceDed),Math.round(s.lateDed),Math.round(s.earlyPermDed||0),Math.round(s.earlyNoPermDed||0),Math.round(s.otPay),s.officialDays||0,Math.round(s.officialPay||0),Math.round(s.advances),Math.round(s.advanceLimit||0),Math.round(s.advanceRemaining||0),Math.round(s.penalties),Math.round(s.bonuses),Math.round(s.deductions),Math.round(s.net)];});
  const csv="﻿"+[head,...rows].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  a.download=t("csvFile")+month+".csv";a.click();URL.revokeObjectURL(a.href);
 };
}

// ---------- الخريطة ----------
// ألوان الحالة: أخضر حاضر جوه نطاق الشغل، أصفر حاضر بره النطاق،
// أحمر في الشيفت ولسه مجاش، رمادي أوف/إجازة (أو لسه الشيفت مبدأش/انصرف).
let leafletMap=null,mapMarkers={};
// workora73: Leaflet CSS/JS load only when a map screen first opens
// (employees never see maps; previously every login paid for it).
// One shared promise; a failed load clears it so reopening retries,
// and drawMap keeps its Google-embed fallback on failure.
// workora74-leaflet-loader-start
let leafletLoadPromise=null;
function ensureLeaflet(){
 if(typeof L!=="undefined")return Promise.resolve(true);
 if(leafletLoadPromise)return leafletLoadPromise;
 leafletLoadPromise=new Promise(resolve=>{
  const done=ok=>{if(!ok)leafletLoadPromise=null;resolve(ok);};
  const css=document.createElement("link");
  css.rel="stylesheet";css.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  document.head.appendChild(css);
  const s=document.createElement("script");
  s.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";s.async=true;
  const timer=setTimeout(()=>done(typeof L!=="undefined"),15000);
  s.onload=()=>{clearTimeout(timer);done(typeof L!=="undefined");};
  s.onerror=()=>{clearTimeout(timer);done(false);};
  document.head.appendChild(s);
 });
 return leafletLoadPromise;
}
// workora74-leaflet-loader-end
function mapStatusFor(u,loc,work){
 const st=todayStatus(u);
 work=work||workLoc();
 const hasWork=work&&work.lat!=null;
 const dist=loc&&hasWork?Math.round(haversine(loc.lat,loc.lng,work.lat,work.lng)):null;
 const radius=Number(work&&work.radius)||50;
 let key="off";
 if(st.kind==="present")key=(dist!=null&&dist<=radius)?"inside":"outside";
 else if(st.kind==="absent"){
  const w=shiftWindow(u,workDateFor(u));
  key=Date.now()>=w.start.getTime()?"notarrived":"off";
 }
 else if(st.kind==="leave"||st.kind==="off"||st.kind==="out")key="off";
 const legendKey={inside:"mapLegendInside",outside:"mapLegendOutside",notarrived:"mapLegendNotArrived",off:"mapLegendOffLeave"}[key];
 return{st,dist,key,legend:t(legendKey)};
}
function viewMap(){
 let emps,mapBranch=null;
 if(isOwner()&&ownerMapBranchId){
   mapBranch=companyBranches().find(x=>x.id===ownerMapBranchId)||null;
   if(!mapBranch)ownerMapBranchId=null;
   else{
     const mgr=branchManagerUser(mapBranch);
     emps=[...(mgr?[mgr]:[]),...branchEmployees(mapBranch.id).filter(u=>(!mgr||u.id!==mgr.id)&&!isSuspended(u))];
   }
 }
 if(isOwner()&&!mapBranch){
   // General owner map: branch locations only, managers excluded.
   const branches=companyBranches().filter(b=>b.location&&b.location.lat!=null&&b.location.lng!=null);
   $("#view").innerHTML=`<div class="card"><h2>${ownerT("خريطة الفروع","Branches map")}</h2><div id="map"></div>${branches.map(b=>`<div class="item"><b>${esc(b.name||b.id)}</b> <span class="muted">${b.location.lat}, ${b.location.lng}</span>${branchPhones(b).length?` <span>${branchPhones(b).map(ph=>`<a href="tel:${esc(ph)}">${esc(ph)}</a>`).join(" · ")}</span>`:""} <button type="button" class="secondary small" data-branch-map="${esc(b.id)}">${ownerT("خريطة الفرع","Branch map")}</button> <a href="https://www.google.com/maps/dir/?api=1&destination=${b.location.lat},${b.location.lng}" target="_blank" rel="noopener">${ownerT("الاتجاهات","Directions")}</a></div>`).join("")||`<p class="muted">${ownerT("لسه مفيش مواقع فروع محفوظة","No branch locations saved yet")}</p>`}</div>`;
   document.querySelectorAll("[data-branch-map]").forEach(btn=>btn.onclick=()=>{ownerMapBranchId=btn.dataset.branchMap;ownerSelectedBranchId=btn.dataset.branchMap;navTo("map",{branchMap:true});});
   drawMap([]);
   return;
 }else{
   // workora62: manager sees his own pin on his map too (scopedEmployees
   // is employees only, so the manager never saw himself). Employee has
   // no map tab at all.
   emps=[{...myProfile,id:me.uid},...scopedEmployees().filter(u=>u.id!==me.uid&&!isSuspended(u))];
 }
 const work=mapBranch?(mapBranch.location?{lat:mapBranch.location.lat,lng:mapBranch.location.lng,radius:mapBranch.location.radius,placeName:mapBranch.name}:null):workLoc();
 const hasWork=work&&work.lat!=null;
 const rows=emps.map(u=>{
  const loc=cache.locations.find(l=>l.uid===u.id);
  return{u,loc,ms:mapStatusFor(u,loc,work)};
 });
 const counts={inside:0,outside:0,notarrived:0,off:0};
 rows.forEach(r=>counts[r.ms.key]++);
 $("#view").innerHTML=`
 <div class="card"><h2>${mapBranch?ownerT("خريطة الفرع","Branch map")+": "+esc(mapBranch.name||mapBranch.id):t("teamMap")}</h2>${mapBranch?`<div class="row"><button type="button" class="secondary small" id="backToBranch">${ownerT("رجوع للفرع","Back to branch")}</button><button type="button" class="secondary small" id="generalBranchesMap">${ownerT("خريطة الفروع","Branches map")}</button></div>`:""}
  <p class="muted">${t("mapNote")}</p>
  ${hasWork?"":`<p class="msg err" style="display:block">${t("noWorkLocationMap")}</p>`}
  <div class="maptoolbar"><button type="button" class="secondary small" id="backToWork" ${hasWork?"":"disabled"}>${icon("building")} ${t("backToWork")}</button></div>
  <div id="map"></div>
  <div class="maplegend">
   <span><i class="dot dot-work"></i>${t("mapLegendWork")}</span>
   <span><i class="dot dot-inside"></i>${t("mapLegendInside")} (${counts.inside})</span>
   <span><i class="dot dot-outside"></i>${t("mapLegendOutside")} (${counts.outside})</span>
   <span><i class="dot dot-notarrived"></i>${t("mapLegendNotArrived")} (${counts.notarrived})</span>
   <span><i class="dot dot-off"></i>${t("mapLegendOffLeave")} (${counts.off})</span>
  </div>
  <p class="muted">${t("tapToCenter")}</p>
  ${rows.map(({u,loc,ms})=>{
   const ago=loc?Math.max(0,Math.round((Date.now()-loc.updatedAt)/1000)):null;
   return `<button type="button" class="item maprow" data-focus="${u.id}" ${loc?"":"disabled"}>
    <span class="personline">${avatarHTML(u)}<span class="maprow-main"><span><i class="dot dot-${ms.key}"></i><b>${esc(u.name)}</b>${(roleOfUser(u)==="branch_manager"||roleOfUser(u)==="manager")?` <span class="badge b-pending">${ownerT("المدير","Manager")}</span>`:""}${u.id===me.uid?` <span class="badge b-approved">${ownerT("أنت","You")}</span>`:""} <span class="badge ${ms.st.cls}">${ms.st.label}</span></span>
    <span class="muted maprow-sub">${ms.legend}${loc?` · ${ms.dist!=null?t("distanceFromWork",{d:ms.dist})+" · ":""}${t("lastUpdateAgo",{ago:ago<60?ago+" "+t("seconds"):Math.round(ago/60)+" "+t("minutes")})}`:" · "+t("noLocationYet")}</span></span></span>
    ${loc?`<a href="https://www.google.com/maps?q=${loc.lat},${loc.lng}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${t("openInMaps")}</a>`:""}
   </button>`;
  }).join("")||`<p class="muted">${t("noEmployees")}</p>`}
 </div>`;
 drawMap(emps,mapBranch);
 const bb=$("#backToBranch");if(bb)bb.onclick=()=>navTo("branches");
 const gb=$("#generalBranchesMap");if(gb)gb.onclick=()=>{ownerMapBranchId=null;render();};
 const back=$("#backToWork");
 if(back)back.onclick=()=>{
  if(!leafletMap||!hasWork)return;
  leafletMap.setView([work.lat,work.lng],18);
  document.querySelector("#map").scrollIntoView({behavior:"smooth",block:"center"});
 };
 document.querySelectorAll("[data-focus]").forEach(b=>b.onclick=()=>{
  const m=mapMarkers[b.dataset.focus];if(!m||!leafletMap)return;
  leafletMap.setView(m.getLatLng(),18);m.openPopup();
  document.querySelector("#map").scrollIntoView({behavior:"smooth",block:"center"});
 });
}
// موظفين في نفس المكان تقريباً (نفس موقع الشغل) علاماتهم بتتكدس فوق بعض
// ومبيبانش غير أول واحد. بنوزّعهم بصرياً بس في دايرة صغيرة حوالين النقطة
// الحقيقية؛ البيانات والمسافة في التفاصيل بتفضل بالموقع الحقيقي.
function spreadMapPositions(points){
 const clusters=[];
 points.forEach(pt=>{
  const c=clusters.find(c=>haversine(pt.lat,pt.lng,c.lat,c.lng)<=20);
  if(c)c.items.push(pt);else clusters.push({lat:pt.lat,lng:pt.lng,items:[pt]});
 });
 const out={};
 clusters.forEach(c=>{
  const n=c.items.length;
  if(n===1){out[c.items[0].id]=[c.items[0].lat,c.items[0].lng];return;}
  const cLat=c.items.reduce((a,x)=>a+x.lat,0)/n;
  const cLng=c.items.reduce((a,x)=>a+x.lng,0)/n;
  const radiusM=Math.max(18,Math.min(55,n*7));
  c.items.forEach((pt,i)=>{
   const ang=-Math.PI/2+i*2*Math.PI/n;
   const north=radiusM*Math.cos(ang),east=radiusM*Math.sin(ang);
   out[pt.id]=[cLat+north/111320,cLng+east/(111320*Math.cos(cLat*Math.PI/180))];
  });
 });
 return out;
}
function orderedBranchesForRoute(branches){
 if(branches.length<2)return branches;
 const rest=[...branches],out=[rest.shift()];
 while(rest.length){
  const last=out[out.length-1];let bi=0,bd=Infinity;
  rest.forEach((b,i)=>{const d=haversine(last.location.lat,last.location.lng,b.location.lat,b.location.lng);if(d<bd){bd=d;bi=i;}});
  out.push(rest.splice(bi,1)[0]);
 }
 return out;
}
async function drawBranchRoutes(map,branches){
 const ordered=orderedBranchesForRoute(branches);
 if(ordered.length<2||typeof L==="undefined")return;
 const straight=ordered.map(b=>[b.location.lat,b.location.lng]);
 const fallback=()=>{if(leafletMap===map)L.polyline(straight,{color:"#2563eb",weight:5,opacity:.85}).addTo(map);};
 try{
  const coords=ordered.map(b=>b.location.lng+","+b.location.lat).join(";");
  const res=await fetch("https://router.project-osrm.org/route/v1/driving/"+coords+"?overview=full&geometries=geojson");
  if(!res.ok)throw new Error("osrm "+res.status);
  const data=await res.json();
  const route=data.routes&&data.routes[0];
  if(!route||!route.geometry||!route.geometry.coordinates)throw new Error("no route");
  const latlngs=route.geometry.coordinates.map(c=>[c[1],c[0]]);
  if(leafletMap!==map)return;
  L.polyline(latlngs,{color:"#ffffff",weight:9,opacity:.9}).addTo(map);
  L.polyline(latlngs,{color:"#2563eb",weight:5,opacity:.95}).addTo(map).bindPopup(ownerT("الطريق بين الفروع","Route between branches")+(route.distance?" · "+(route.distance/1000).toFixed(1)+" كم":""));
 }catch(e){fallback();}
}
function drawMap(emps,mapBranch){
 const el=$("#map");if(!el)return;
 const work=mapBranch?(mapBranch.location?{lat:mapBranch.location.lat,lng:mapBranch.location.lng,radius:mapBranch.location.radius,placeName:mapBranch.name}:null):workLoc();
 const hasWork=work&&work.lat!=null;
 if(typeof L==="undefined"){
  el.innerHTML=`<p class="muted">${t("loading")}</p>`;
  ensureLeaflet().then(ok=>{
   // User may have navigated away (or re-rendered) while loading.
   if(!el.isConnected||$("#map")!==el)return;
   if(ok){drawMap(emps,mapBranch);return;}
   el.innerHTML=hasWork?`<iframe title="map" style="width:100%;height:100%;border:0" loading="lazy" src="https://www.google.com/maps?q=${work.lat},${work.lng}&z=16&output=embed"></iframe><p class="muted">${t("mapLoadFail")}</p>`:`<p class="muted">${t("noWorkLocationMap")}</p>`;
  });
  return;
 }
 if(leafletMap){leafletMap.remove();leafletMap=null;}
 mapMarkers={};
 const ownerBranches=(isOwner()&&!mapBranch)?companyBranches().filter(b=>b.location&&b.location.lat!=null&&b.location.lng!=null):[];
 const center=mapBranch&&hasWork?[work.lat,work.lng]:(ownerBranches.length?[ownerBranches[0].location.lat,ownerBranches[0].location.lng]:(hasWork?[work.lat,work.lng]:[30.0444,31.2357]));
 leafletMap=L.map(el,{scrollWheelZoom:true,zoomControl:true,zoomSnap:.5,zoomDelta:.5,wheelPxPerZoomLevel:90,fadeAnimation:false,zoomAnimation:true,markerZoomAnimation:true}).setView(center,(mapBranch||hasWork)?18:11);
 const tileProviders=[
  {url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",opts:{minZoom:3,maxZoom:19,maxNativeZoom:19,attribution:"© OpenStreetMap contributors"}},
  {url:"https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png",opts:{minZoom:3,maxZoom:19,maxNativeZoom:18,subdomains:"abc",attribution:"© OpenStreetMap contributors"}},
  {url:"https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",opts:{minZoom:3,maxZoom:19,maxNativeZoom:19,subdomains:"abc",attribution:"© OpenStreetMap contributors, Humanitarian OpenStreetMap Team"}}
 ];
 let tileProvider=0,tileErrors=0,tiles=null;
 const addTiles=()=>{const pr=tileProviders[tileProvider];tiles=L.tileLayer(pr.url,{...pr.opts,detectRetina:true,updateWhenIdle:false,updateWhenZooming:true,keepBuffer:6});
  tiles.on("tileerror",()=>{tileErrors++;if(tileErrors>=4&&tileProvider<tileProviders.length-1&&leafletMap){tileProvider++;tileErrors=0;leafletMap.removeLayer(tiles);addTiles();}});
  tiles.addTo(leafletMap);};
 addTiles();
 leafletMap.on("zoomend moveend",()=>requestAnimationFrame(()=>leafletMap&&leafletMap.invalidateSize({pan:false})));
 const bounds=[];
 if(hasWork){
  const radius=Number(work.radius)||50;
  L.circle(center,{radius,color:"#e8b13c",weight:2,fillColor:"#e8b13c",fillOpacity:.07,interactive:false}).addTo(leafletMap);
  const workIcon=L.divIcon({className:"pinwrap",html:`<div class="mappin work" aria-hidden="true"><span></span></div>`,iconSize:[0,0]});
  L.marker(center,{icon:workIcon,zIndexOffset:400}).addTo(leafletMap)
   .bindPopup(`<b>${esc(work.placeName||t("workplace"))}</b><br>${t("radiusLabel")}: ${radius} ${t("meter")}`);
  bounds.push(center);
 }
 const sym={inside:"",outside:"!",notarrived:"?",off:"–"};
 const located=emps.map(u=>({u,loc:cache.locations.find(l=>l.uid===u.id)})).filter(x=>x.loc);
 const displayPos=spreadMapPositions(located.map(({u,loc})=>({id:u.id,lat:loc.lat,lng:loc.lng})));
 located.forEach(({u,loc})=>{
  const ms=mapStatusFor(u,loc,work);
  const ago=Math.max(0,Math.round((Date.now()-loc.updatedAt)/1000));
  const ph=photoFor(u);const icon=L.divIcon({className:"pinwrap",html:`<div class="mappin ${ms.key}"><span>${ph?`<img class="pinphoto" src="${ph}" alt="">`:sym[ms.key]}</span><label>${esc(u.name)}</label></div>`,iconSize:[0,0]});
  const pos=displayPos[u.id]||[loc.lat,loc.lng];
  const m=L.marker(pos,{icon,zIndexOffset:1000}).addTo(leafletMap)
   .bindPopup(`${avatarHTML(u)} <b>${esc(u.name)}</b><br>${ms.legend}<br>${ms.st.label}${ms.dist!=null?"<br>"+t("distanceFromWork",{d:ms.dist}):""}<br>${t("lastUpdateAgo",{ago:ago<60?ago+" "+t("seconds"):Math.round(ago/60)+" "+t("minutes")})}`);
  mapMarkers[u.id]=m;bounds.push(pos);
 });
 if(ownerBranches.length){
  ownerBranches.forEach(b=>{
   const pos=[b.location.lat,b.location.lng];bounds.push(pos);
   const icon=L.divIcon({className:"pinwrap",html:`<div class="mappin work"><span></span><label>${esc(b.name||b.id)}</label></div>`,iconSize:[0,0]});
   L.marker(pos,{icon,zIndexOffset:900}).addTo(leafletMap).bindPopup(`<b>${esc(b.name||b.id)}</b>${branchPhones(b).length?"<br>"+branchPhones(b).map(ph=>`<a href="tel:${esc(ph)}">${esc(ph)}</a>`).join(" · "):""}<br><a href="https://www.google.com/maps/dir/?api=1&destination=${b.location.lat},${b.location.lng}" target="_blank" rel="noopener">${ownerT("الاتجاهات","Directions")}</a>`);
   if(b.location.radius)L.circle(pos,{radius:Number(b.location.radius)||50,color:"#e8b13c",weight:2,fillColor:"#e8b13c",fillOpacity:.07,interactive:false}).addTo(leafletMap);
  });
  drawBranchRoutes(leafletMap,ownerBranches);
 }
 if(!mapBranch&&bounds.length>1)leafletMap.fitBounds(bounds,{padding:[60,60],maxZoom:18});
 requestAnimationFrame(()=>{if(leafletMap)leafletMap.invalidateSize();});setTimeout(()=>{if(leafletMap)leafletMap.invalidateSize();},300);
}

// ---------- الإعدادات ----------
// workora62-maps-parser-start
function validCoords(lat,lng){return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180;}
function decodePlusCode(code){
 const alphabet="23456789CFGHJMPQRVWX";let clean=String(code||"").toUpperCase().replace(/\+/g,"").replace(/0+$/,"");
 if(clean.length<8||[...clean].some(c=>!alphabet.includes(c)))return null;
 let lat=-90,lng=-180,latRes=20,lngRes=20;
 for(let i=0;i<8;i+=2){lat+=alphabet.indexOf(clean[i])*latRes;lng+=alphabet.indexOf(clean[i+1])*lngRes;if(i<6){latRes/=20;lngRes/=20;}}
 for(let i=8;i<clean.length;i++){latRes/=5;lngRes/=4;const idx=alphabet.indexOf(clean[i]);lat+=Math.floor(idx/4)*latRes;lng+=(idx%4)*lngRes;}
 // Grid refinement beyond 10 chars is unnecessary for a branch radius.
 return {lat:lat+latRes/2,lng:lng+lngRes/2};
}
function parseMapsLink(text){
 if(text==null)return null;
 let t=String(text).trim();if(!t)return null;
 t=t.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g,".").replace(/−/g,"-");
 const urlMatch=t.match(/https?:\/\/[^\s<>"']+/i);if(urlMatch)t=urlMatch[0].replace(/[),.;]+$/,"");
 for(let i=0;i<3;i++){try{const d=decodeURIComponent(t);if(d===t)break;t=d;}catch(e){break;}}
 const num="-?\\d+(?:\\.\\d+)?",pair=(a,b)=>{const lat=Number(a),lng=Number(b);return validCoords(lat,lng)?{lat,lng}:null;};
 let m;
 // Exact place coordinates win over the map viewport centre.
 if(m=t.match(new RegExp("!3d("+num+")!4d("+num+")")))return pair(m[1],m[2]);
 // Embed pb and directions data store longitude first.
 if(m=t.match(new RegExp("!2d("+num+")!3d("+num+")")))return pair(m[2],m[1]);
 if(m=t.match(new RegExp("!1d("+num+")!2d("+num+")")))return pair(m[2],m[1]);
 // Query parameters used by web, mobile, directions, panorama and share links.
 if(m=t.match(new RegExp("[?&](?:q|query|ll|center|destination|daddr|origin|saddr|viewpoint|cbll|sll|near|coordinates|latlng)=(?:loc:)?\\s*("+num+")\\s*[,; ]\\s*("+num+")","i")))return pair(m[1],m[2]);
 if(m=t.match(new RegExp("[?&](?:lat|latitude)=("+num+")[^#]*?[?&](?:lng|lon|longitude)=("+num+")","i")))return pair(m[1],m[2]);
 if(m=t.match(new RegExp("[?&](?:lng|lon|longitude)=("+num+")[^#]*?[?&](?:lat|latitude)=("+num+")","i")))return pair(m[2],m[1]);
 // Place/search paths and the @viewport form.
 if(m=t.match(new RegExp("/maps/(?:place|search)/("+num+")\\s*,\\s*("+num+")","i")))return pair(m[1],m[2]);
 if(m=t.match(new RegExp("@("+num+")\\s*,\\s*("+num+")")))return pair(m[1],m[2]);
 if(m=t.match(new RegExp("geo:\\s*("+num+")\\s*,\\s*("+num+")","i")))return pair(m[1],m[2]);
 // Degrees/minutes/seconds, e.g. 30°03'36"N 31°14'24"E.
 if(m=t.match(/(\d+(?:\.\d+)?)°\s*(?:(\d+(?:\.\d+)?)['′]\s*)?(?:(\d+(?:\.\d+)?)["″]\s*)?([NS])\D+(\d+(?:\.\d+)?)°\s*(?:(\d+(?:\.\d+)?)['′]\s*)?(?:(\d+(?:\.\d+)?)["″]\s*)?([EW])/i)){
  const dms=(d,mi,s,h)=>{let v=Number(d)+(Number(mi)||0)/60+(Number(s)||0)/3600;return /[SW]/i.test(h)?-v:v;};
  return pair(dms(m[1],m[2],m[3],m[4]),dms(m[5],m[6],m[7],m[8]));
 }
 // Full plus codes in a query, path or on their own. Short plus codes need a
 // locality reference, so they deliberately remain unresolved here.
 if(m=t.match(/(?:[?&](?:q|query)=|\/maps\/(?:place|search)\/|^)([23456789CFGHJMPQRVWX]{8,}\+[23456789CFGHJMPQRVWX]{2,})(?:[/?&#\s]|$)/i)){
  const p=decodePlusCode(m[1]);if(p)return p;
 }
 // Plain pasted coordinates: comma, semicolon, whitespace or labels.
 if(m=t.match(new RegExp("^(?:lat(?:itude)?\\s*[:=]?\\s*)?("+num+")\\s*(?:,|;|\\s)\\s*(?:lng|lon|longitude)?\\s*[:=]?\\s*("+num+")$","i")))return pair(m[1],m[2]);
 return null;
}
function isShortMapsLink(text){return /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl|g\.co)\//i.test(String(text||"").trim());}
// workora62-maps-parser-end
function viewSettings(){
 const s=settings||{};
 const owner=isOwner();
 $("#view").innerHTML=accountSettingsCard()+langSettingsCard()+officialOccasionsCard()+ownerRetentionCard()+`<div class="card"><p class="muted">WORKORA workora77</p></div>`+`
 <div class="card">
  <h3>${t("salaryRules")}</h3>
  ${owner?"":`<p class="muted">${ownerT("إعدادات المرتب وموقع الفرع بيغيرهم الأونر بس. موقع حضورك هو موقع فرعك.","Salary settings and branch location are owner-only. Your check-in location is your branch location.")}</p>`}
  <div class="row">
   <div><label>${t("graceLabel")}</label><input id="grace" type="number" value="${s.grace??10}" ${owner?"":"readonly disabled"}></div>
   <div><label>${t("divisorLabel")}</label><input id="divisor" type="number" value="${s.divisor??30}" ${owner?"":"readonly disabled"}></div>
   <div><label>${t("overtimeLabel")}</label><input id="overtime" type="number" step="0.1" value="${s.overtime??1.5}" ${owner?"":"readonly disabled"}></div>
  </div>
  <p class="muted">${t("checkoutRuleNote")}</p>
  ${owner?`<button id="saveSettings">${t("saveSettings")}</button>`:""}
 </div>`;
 bindLangOptions(document);bindAccountSettings();bindOwnerRetention();bindOfficialOccasions();
 if($("#extractBtn"))$("#extractBtn").onclick=()=>{
  const p=parseMapsLink($("#mapsLink").value);
  if(!p)return showMsg(t("extractFail"),"err");
  $("#lat").value=p.lat;$("#lng").value=p.lng;captureFormDraft($("#lat"));captureFormDraft($("#lng"));scheduleSaveUiState();
  showMsg(t("extractDone"),"good");
 };
 if($("#useMine"))$("#useMine").onclick=async()=>{
  try{const p=await getPosition();$("#lat").value=p.lat;$("#lng").value=p.lng;captureFormDraft($("#lat"));captureFormDraft($("#lng"));scheduleSaveUiState();showMsg(t("myLocationTaken"),"good");}
  catch(e){showMsg(e.message,"err");}
 };
 const _ss=$("#saveSettings");if(_ss)_ss.onclick=async()=>{
  if(!owner)return showMsg(ownerT("الإعدادات دي للأونر بس","These settings are owner-only"),"err");
  const payload={companyId:myProfile.companyId||null,updatedBy:me.uid,updatedAt:Date.now(),grace:Number($("#grace").value)||0,divisor:Number($("#divisor").value)||30,overtime:Number($("#overtime").value)||1.5};
  try{await db.collection("settings").doc("app").set(payload,{merge:true});}
  catch(e){return showMsg(ownerT("ماتحفظتش الإعدادات، حاول تاني","Settings not saved, try again"),"err");}
  showMsg(t("settingsSaved"),"good");
 };
}

// ---------- التتبع أثناء الشيفت بس ----------
function startTracking(){
 stopTracking();
 const tick=async()=>{
  if(!trackingAllowed(myProfile).ok)return;
  try{
   const p=await getPosition();
   const moved=!lastSentLoc||haversine(p.lat,p.lng,lastSentLoc.lat,lastSentLoc.lng)>10;
   const stale=!lastSentLoc||Date.now()-lastSentLoc.at>5*60000;
   if(moved||stale)await saveLocation(p);
  }catch(e){/* السماح مش شغال، هنحاول تاني */}
 };
 tick();trackTimer=setInterval(tick,60000);
}
function stopTracking(){if(trackTimer)clearInterval(trackTimer);trackTimer=null;}

// ---------- البيانات الحية ----------
function listen(){
 if(overtimeTimer)clearInterval(overtimeTimer);
 overtimeTimer=setInterval(ensureShiftBoundaries,30000);
 unsubs.forEach(u=>u());unsubs=[];empAttUnsub=null;empAttCutoff=null;firstReqLoad=true;seenReq=new Set();firstChatLoad={managers:true,branch:true};seenChat=new Set();cache={users:myProfile?[myProfile]:[],attendance:[],requests:[],leaves:[],adjustments:[],locations:[],schedules:[],chatManagers:[],chatBranch:[],avatars:[],companies:[],branches:[],memberships:cache.memberships||[],officialOccasions:[],salaryHistory:[],payrollSnapshots:[],payrollMonthControls:[],payrollAllocations:[],payrollCorrections:[]};window.__loadErrShown={};localRequestOverlay.clear();overtimeAttempted.clear();autoCheckoutAttempted.clear(); // workora62 account switch: never keep previous all-branch cache or local requests
 const mergeBuckets={};
 const sub=(name,query,bucket)=>{
  unsubs.push(query.onSnapshot(snap=>{
   if(window.__loadErrShown&&window.__loadErrShown[name]){delete window.__loadErrShown[name];if(lastMsg&&lastMsg.text.includes("("+name+")"))lastMsg=null;} // workora62 locations/chat banner clears on successful load
   const docs=snap.docs.map(d=>({id:d.id,...d.data()}));
   if(bucket){(mergeBuckets[name]||={})[bucket]=docs;(mergeBuckets[name].__loaded||={})[bucket]=1;const byId=new Map();Object.entries(mergeBuckets[name]).filter(([k])=>k!=="__loaded").flatMap(([,v])=>v).forEach(d=>byId.set(d.id,d));cache[name]=[...byId.values()];}else cache[name]=docs; // workora62 merged legacy requests
   if(name==="requests")cache.requests=mergeRequestOverlay(cache.requests); // workora62: accepted local request survives snapshots until the server copy arrives
   // موظف قديم من غير تاريخ إضافة: نثبّت بداية تتبعه من النهاردة مرة واحدة
   if(name==="users"&&myProfile&&myProfile.role==="manager"){
    cache.users.forEach(u=>{
     if(u.role==="employee"&&!u.createdAt&&!backfilledCreatedAt.has(u.id)){
      backfilledCreatedAt.add(u.id);
      db.collection("users").doc(u.id).update({createdAt:Date.now()}).catch(e=>console.error("createdAt backfill",e));
     }
    });
   }
   if(name==="requests")checkRequestNotifications();
   if(name==="chatManagers")checkChatNotifications("managers");
   if(name==="chatBranch")checkChatNotifications("branch");
   if(myProfile)scheduleRender(name);
   checkShiftReminder();
   if(name==="attendance"||name==="requests"||name==="users")ensureShiftBoundaries();
  },err=>{console.error(name,err);const partial=bucket&&mergeBuckets[name]&&mergeBuckets[name].__loaded&&Object.keys(mergeBuckets[name].__loaded).length;if(partial)return;if(!window.__loadErrShown)window.__loadErrShown={};if(!window.__loadErrShown[name]){window.__loadErrShown[name]=1;showMsg(ownerT("فيه بيانات ماتحملتش ("+name+")، باقي الصفحة شغال. حدّث الصفحة وحاول تاني","Some data failed to load ("+name+"); the rest of the page works. Refresh and try again"),"err");}if(myProfile)scheduleRender();}));
 };
 unsubs.push(db.collection("settings").doc("app").onSnapshot(d=>{settings=d.exists?d.data():settings;if(myProfile)scheduleRender();},err=>console.error("settings",err)));
 // workora62: manager subscribes to BOTH chats; owner managers only;
 // employee own-branch only. Queries are audience+branch scoped so Rules
 // can prove isolation (owner never queries branch chat).
 if(myProfile.companyId&&(isOwner()||isBranchManager()))
  sub("chatManagers",db.collection("chat").where("companyId","==",myProfile.companyId).where("audience","==","managers"));
 if(myProfile.companyId&&myProfile.branchId&&!isOwner())
  sub("chatBranch",db.collection("chat").where("companyId","==",myProfile.companyId).where("audience","==","branch").where("branchId","==",myProfile.branchId));
 if(myProfile.companyId)sub("avatars",db.collection("avatars").where("companyId","==",myProfile.companyId));else sub("avatars",db.collection("avatars").where("uid","==",me.uid));
 sub("officialOccasions",db.collection("officialOccasions").where("companyId","==",myProfile.companyId||"legacy"));
 if(myProfile.companyId){const pcid=myProfile.companyId;
  // workora62: manager subscriptions are branch-scoped (company-wide
  // queries are denied by Rules in multi-branch companies and failed
  // silently). Owner keeps company-wide; employee own records.
  // workora62: employee payroll/salary records are OWN only (uid query).
  // The old company+branch query asked for every branch employee's payroll
  // and Rules denied the whole list -> "payrollAllocations did not load".
  const scopedQ=coll=>isOwner()?db.collection(coll).where("companyId","==",pcid)
    :(isBranchManager()&&myProfile.branchId?db.collection(coll).where("companyId","==",pcid).where("branchId","==",myProfile.branchId)
    :db.collection(coll).where("uid","==",me.uid));
  sub("salaryHistory",scopedQ("salaryHistory"));
  sub("payrollSnapshots",scopedQ("payrollSnapshots"));
  sub("payrollMonthControls",scopedQ("payrollMonthControls"));
  sub("payrollAllocations",scopedQ("payrollAllocations"));
  sub("payrollCorrections",scopedQ("payrollCorrections"));
 }
 if(isManagerLike()){
  if(myProfile.companyId){
   sub("companies",db.collection("companies").where("__name__","==",myProfile.companyId));
   if(isOwner()){
    sub("branches",db.collection("branches").where("companyId","==",myProfile.companyId));
    sub("memberships",db.collection("memberships").where("companyId","==",myProfile.companyId));
   }else if(myProfile.branchId){
    // Manager: own branch doc + own-branch memberships only.
    unsubs.push(db.collection("branches").doc(myProfile.branchId).onSnapshot(d=>{cache.branches=d.exists?[{id:d.id,...d.data()}]:[];if(myProfile)scheduleRender("branches");},err=>console.error("branches",err)));
    sub("memberships",db.collection("memberships").where("companyId","==",myProfile.companyId).where("branchId","==",myProfile.branchId));
   }
  }
  if(myProfile.companyId){
   const cid=myProfile.companyId;
   if(isOwner()){
    sub("users",db.collection("users").where("companyId","==",cid));
    sub("attendance",db.collection("attendance").where("companyId","==",cid));
    sub("requests",db.collection("requests").where("companyId","==",cid));
    sub("leaves",db.collection("leaves").where("companyId","==",cid));
    sub("adjustments",db.collection("adjustments").where("companyId","==",cid));
    sub("locations",db.collection("locations").where("companyId","==",cid));
    sub("schedules",db.collection("schedules").where("companyId","==",cid));
   }else if(myProfile.branchId){
    // Branch manager: only own branch data (+ own profile for schedule/self).
    const bid=myProfile.branchId;
    sub("users",db.collection("users").where("companyId","==",cid).where("branchId","==",bid));
    sub("attendance",db.collection("attendance").where("companyId","==",cid).where("branchId","==",bid));
    sub("requests",db.collection("requests").where("companyId","==",cid).where("branchId","==",bid),"branch");
    sub("requests",db.collection("requests").where("companyId","==",cid).where("branchId","==",null),"legacy"); // workora62 legacy null-branch requests; UI scope-filters to own-branch employees, Backend decide re-checks membership
    sub("leaves",db.collection("leaves").where("companyId","==",cid).where("branchId","==",bid));
    sub("adjustments",db.collection("adjustments").where("companyId","==",cid).where("branchId","==",bid),"branch");
    sub("adjustments",db.collection("adjustments").where("uid","==",me.uid),"own");
    sub("locations",db.collection("locations").where("companyId","==",cid).where("branchId","==",bid)); // company+branch so Rules can prove manager scope
    sub("schedules",db.collection("schedules").where("companyId","==",cid).where("branchId","==",bid),"branch");
    sub("schedules",db.collection("schedules").where("uid","==",me.uid),"own");
   }
  }else{
   sub("users",db.collection("users"));sub("attendance",db.collection("attendance"));sub("requests",db.collection("requests"));sub("leaves",db.collection("leaves"));sub("adjustments",db.collection("adjustments"));sub("locations",db.collection("locations"));sub("schedules",db.collection("schedules"));
  }
 }else{
  cache.users=[myProfile];
  sub("memberships",db.collection("memberships").where("uid","==",me.uid));
  // Employee attendance read is retention-gated in Rules (employeeCanSeeDate):
  // an unbounded uid query touching older docs is denied as a whole, leaving
  // cache.attendance empty and the check-in button stuck. Bound by date >=
  // company cutoff; re-subscribe when the company doc changes the cutoff.
  const subscribeEmployeeAttendance=cutoff=>{
   if(cutoff===empAttCutoff&&empAttUnsub)return;
   empAttCutoff=cutoff;
   if(empAttUnsub)empAttUnsub();
   empAttUnsub=(myProfile.companyId&&myProfile.branchId?db.collection("attendance").where("companyId","==",myProfile.companyId).where("branchId","==",myProfile.branchId).where("uid","==",me.uid):db.collection("attendance").where("uid","==",me.uid)).where("date",">=",cutoff).onSnapshot(snap=>{
    cache.attendance=snap.docs.map(d=>({id:d.id,...d.data()}));
    if(window.__attErrShown){delete window.__attErrShown;if(lastMsg&&/الحضور ماتحملتش|Attendance failed/.test(lastMsg.text))lastMsg=null;}
    if(myProfile)scheduleRender();
    checkShiftReminder();ensureShiftBoundaries();
   },err=>{console.error("attendance",err);if(!window.__attErrShown){window.__attErrShown=1;showMsg(ownerT("بيانات الحضور ماتحملتش، حدّث الصفحة","Attendance failed to load; refresh"),"err");}});
  };
  unsubs.push(()=>{if(empAttUnsub)empAttUnsub();empAttUnsub=null;empAttCutoff=null;});
  // workora62: do NOT subscribe with a guessed cutoff first. The guessed
  // bound could include pre-cutoff docs, Rules denied the whole query and
  // the first-load attendance banner stuck even after the correct cutoff
  // arrived. Company doc snapshot sets the real cutoff, then subscribe.
  if(!myProfile.companyId)subscribeEmployeeAttendance(retentionVisibleFrom(false));
  if(myProfile.companyId){
   unsubs.push(db.collection("companies").doc(myProfile.companyId).onSnapshot(d=>{
    const c=d.exists?{id:d.id,...d.data()}:null;
    cache.companies=c?[c]:[];if(c)rememberCompanyName(myProfile.username,c.name);
    const cutoff=c?(c.allowEmployeeHistoryRetention?"0000-01-01":[(c.employeeHistoryVisibleFrom||""),retentionVisibleFrom(false)].sort().pop()):retentionVisibleFrom(false); // workora63 max(stored,payroll-aligned)
    subscribeEmployeeAttendance(cutoff);
    if(myProfile)scheduleRender();
   },err=>console.error("companies",err)));
  }
  if(myProfile.branchId)unsubs.push(db.collection("branches").doc(myProfile.branchId).onSnapshot(d=>{cache.branches=d.exists?[{id:d.id,...d.data()}]:[];if(myProfile)scheduleRender();},err=>console.error("branches",err)));
  sub("requests",db.collection("requests").where("uid","==",me.uid));
  sub("leaves",db.collection("leaves").where("uid","==",me.uid));
  sub("adjustments",db.collection("adjustments").where("uid","==",me.uid));
  sub("locations",db.collection("locations").where("uid","==",me.uid));
  sub("schedules",db.collection("schedules").where("uid","==",me.uid));
 }
}
function checkRequestNotifications(){
 if(firstReqLoad){cache.requests.forEach(r=>seenReq.add(r.id+":"+r.status));firstReqLoad=false;return;}
 cache.requests.forEach(r=>{
  const key=r.id+":"+r.status;
  if(seenReq.has(key))return;seenReq.add(key);
  if(isManagerLike()&&r.status==="pending")
   notify(t("newRequestNotif"),t("newRequestBody",{name:userName(r.uid),type:REQ_LABEL[r.type]||t("permissionWord"),date:r.date}));
  if(myProfile.role==="employee"&&r.uid===me.uid&&r.status!=="pending")
   notify(t("yourRequestStatus",{status:STATUS_LABEL[r.status]}),r.managerComment||t("openAppDetails"));
 });
}

// ---------- بداية التشغيل ----------
async function boot(){
 if(!configured())return renderSetupNeeded();
 if(window.WORKORA_EMULATOR?.enabled&&!String(window.FIREBASE_CONFIG.projectId||"").startsWith("demo-"))return renderSetupNeeded();
 firebase.initializeApp(window.FIREBASE_CONFIG);
 auth=firebase.auth();db=firebase.firestore();
 if(window.WORKORA_EMULATOR?.enabled){
  auth.useEmulator(window.WORKORA_EMULATOR.authUrl,{disableWarnings:true});
  db.useEmulator(window.WORKORA_EMULATOR.firestoreHost,window.WORKORA_EMULATOR.firestorePort);
 }else{
  db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
 }
 registerNotificationWorker();
 let bootSeq=0;
 auth.onAuthStateChanged(async user=>{
  const myBoot=++bootSeq;
  me=user;stopTracking();stopShiftReminder();
  if(!user){
   myProfile=null;notificationChoice=false;unsubs.forEach(u=>u());unsubs=[];
   let exists=false;
   try{const d=await db.collection("settings").doc("public").get();exists=d.exists&&d.data().managerExists===true;}catch(e){}
   if(!exists){try{const d=await db.collection("settings").doc("app").get();exists=d.exists;}catch(e){}}
   renderAuth(exists);
   return;
  }
  // workora62 intermittent login: a transient profile read failure (or a
  // stale cached "not exists") right after sign-in used to bounce the user
  // back to the login screen / sign them out. Retry with backoff, prefer
  // server, and ignore stale boot runs when auth state changed meanwhile.
  let doc=null,bootErr=null;
  for(let attempt=0;attempt<4&&!doc;attempt++){
   try{const d=await db.collection("users").doc(user.uid).get(attempt?{source:"server"}:undefined);
    if(d.exists)doc=d;else if(attempt===3)doc=d;}
   catch(e){bootErr=e;}
   if(!doc)await new Promise(r=>setTimeout(r,400*(attempt+1)));
   if(myBoot!==bootSeq)return;
  }
  if(!doc){console.error("boot profile",bootErr);renderAuth(true);showMsg(authError(bootErr),"err");return;}
  if(!doc.exists){clearUiState(user.uid);await auth.signOut();return;}
  myProfile={id:user.uid,...doc.data()};
  try{
   const ms=await db.collection("memberships").where("uid","==",user.uid).get();
   const allMs=ms.docs.map(d=>({id:d.id,...d.data()}));
   const active=allMs.find(m=>m.status==="active");
   if(allMs.length&&!active){clearUiState(user.uid);await auth.signOut();renderAuth(true);showMsg(t("errDisabled"),"err");return;}
   if(active){
     myProfile.companyId=active.companyId;myProfile.branchId=active.branchId||null;
     myProfile.role=active.role==="company_owner"?"owner":active.role==="branch_manager"?"manager":"employee";
     cache.memberships=[active];
   }else if(myProfile.role==="company_owner")myProfile.role="owner";
   else if(myProfile.role==="branch_manager")myProfile.role="manager";
  }catch(e){/* legacy profile without memberships */}

  if(myProfile.companyId){try{const cd=await db.collection("companies").doc(myProfile.companyId).get();if(cd.exists){const co={id:cd.id,...cd.data()};cache.companies=[co];rememberCompanyName(myProfile.username,co.name);const w=document.querySelector("#brandWordmark");if(w)w.textContent=co.name||"WORKORA";}}catch(e){}}
  // Phase2 rules may deny legacy settings/app: never let boot die on splash.
  try{const s=await db.collection("settings").doc("app").get();
  settings=s.exists?s.data():null;}catch(e){console.error("boot settings",e);settings=null;}
  if(myBoot!==bootSeq)return;
  syncNotificationState();
  restoreUiStateFor(user.uid);listen();render();startTracking();startShiftReminder();syncOfflineQueue();
 });
}
applyLang();
boot();
