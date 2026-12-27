/* Staff Business Access Control. Supabase (business_access.sql) is the real guard; this file is the screen for it. */
(function(){
var N={ysh:"Yonke Shawarma",tako:"Takoyonke",yto:"Yonketato"},DIR={ysh:"shawarma",tako:"takoyonke",yto:"yonketato"},IDS=["ysh","tako","yto"];
var HUB=!!document.getElementById("stage"),B=IDS.filter(function(b){return location.pathname.indexOf("/"+DIR[b]+"/")>=0})[0]||null;
var lockEl=null,mgr=null,busy=null,off=false,was=null;
function j(s,k){try{return JSON.parse(s.getItem(k))}catch(e){return null}}
function put(s,k,v){try{s.setItem(k,JSON.stringify(v))}catch(e){}}
function me(){var l=B?[B]:IDS;
  for(var i=0;i<l.length;i++){var p=j(localStorage,l[i]+"_me");if(p&&p.id&&!localStorage.getItem(l[i]+"_out"))return p}return null}
function can(b){var u=me();if(!u||u.role==="owner"||off)return true;
  var a=j(localStorage,"ba_"+u.id)||u.biz_access||[],g=j(sessionStorage,"bag_"+u.id)||[];return a.indexOf(b)>=0||g.indexOf(b)>=0}
function late(p){return Promise.race([p,new Promise(function(_,no){setTimeout(function(){no(new Error("timeout"))},12000)})])}
/* read the latest permissions from the server */
function refresh(){var c=window.YONKE_SB,u=me();if(!c||!u||!navigator.onLine)return Promise.resolve();
  if(!busy)busy=late(c.auth.getSession()).then(function(s){
    s=s.data.session;if(!s||s.user.id!==u.id)return;
    return late(c.rpc("my_biz_access")).then(function(r){
      if(r.error){if(r.error.code==="PGRST202")off=true;return} /* SQL not installed yet */
      off=false;put(localStorage,"ba_"+u.id,r.data.assigned);put(sessionStorage,"bag_"+u.id,r.data.granted)})
  }).catch(function(){}).then(function(){busy=null;paint()});
  return busy}
/* cloud.js asks this before it syncs anything */
function allow(){return refresh().then(function(){return !B||can(B)})}
function go(b){if(parent!==window&&parent.BA&&parent.BA.show)parent.BA.show(b);else location.href="../"+DIR[b]+"/"}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function btn(cls,text,fn){var b=el("button",cls,text);b.type="button";b.onclick=fn;return b}
function inert(on){[].forEach.call(document.body.children,function(c){if(c!==lockEl&&c.tagName!=="SCRIPT")c.inert=on})}
function logout(){
  IDS.forEach(function(a){localStorage.removeItem(a+"_me");localStorage.setItem(a+"_out","1")});
  var done=function(){top.location.reload()};
  if(window.YONKE_SB&&navigator.onLine)late(YONKE_SB.auth.signOut()).then(done,done);else done()}
function showLock(){
  if(lockEl){inert(true);return}
  lockEl=el("div","ba-ov ba-lock");var f=el("form","ba-p");f.setAttribute("role","dialog");f.setAttribute("aria-modal","true");
  var i=el("input"),msg=el("p","ba-m"),ok=el("button","ba-go","Authorize");
  i.type="password";i.placeholder="Owner password";i.autocomplete="off";i.setAttribute("aria-label","Owner password");ok.type="submit";msg.setAttribute("role","alert");
  f.append(el("h3","","\uD83D\uDD12 "+N[B]+" is locked"),el("p","","You are not assigned to this business. Owner authorization is required."),i,msg,ok);
  IDS.filter(can).forEach(function(b){f.append(btn("ba-x","Go to "+N[b],function(){go(b)}))});
  f.append(btn("ba-x","Log out",logout));
  f.onsubmit=function(e){e.preventDefault();var pw=i.value;i.value="";
    if(!pw){msg.textContent="Enter the password.";return}
    if(!navigator.onLine||!window.YONKE_SB){msg.textContent="Connect to the internet to verify the password.";return}
    ok.disabled=true;msg.textContent="Checking\u2026";
    late(YONKE_SB.auth.getSession()).then(function(s){
      if(!s.data.session){msg.textContent="Your sign-in expired. Log out, then log in again.";ok.disabled=false;return}
      return late(YONKE_SB.rpc("biz_unlock",{b:B,pw:pw})).then(function(r){
        var d=r.data||{};
        if(d.ok)return refresh().then(function(){location.reload()});
        msg.textContent=r.error?"Could not verify. Try again.":d.wait?"Too many tries. Wait "+d.wait+" seconds.":"Incorrect password.";ok.disabled=false})
    }).catch(function(){msg.textContent="Network problem. Try again.";ok.disabled=false})};
  lockEl.append(f);document.body.appendChild(lockEl);if(document.activeElement)document.activeElement.blur();inert(true)}
function paint(){
  if(B){var yes=can(B);
    if(yes){if(lockEl){lockEl.remove();lockEl=null;inert(false)}}else showLock();
    if(yes&&was===false&&window.YONKE_READY)YONKE_READY();was=yes;return}
  if(!HUB)return;
  IDS.forEach(function(b){var t=document.querySelector('#bar [data-app="'+b+'"]');if(t)t.classList.toggle("ba-no",!can(b))})}
/* owner screen: tick the businesses each staff member may use */
function manage(){
  var c=window.YONKE_SB,u=me();if(!u||u.role!=="owner"||!c)return;
  if(mgr)mgr.remove();mgr=el("div","ba-ov");var p=el("div","ba-p"),list=el("div","ba-l"),msg=el("p","ba-m","Loading\u2026");msg.setAttribute("role","status");
  p.append(el("h3","","Staff business access"),el("p","","Changes save immediately."),msg,list,btn("ba-go","Done",function(){mgr.remove();mgr=null}));
  mgr.append(p);document.body.appendChild(mgr);
  if(!navigator.onLine){msg.textContent="Connect to the internet to manage access.";return}
  late(c.from("profiles").select("*").eq("role","staff").order("full_name")).then(function(r){
    if(r.error){msg.textContent="Could not load staff.";return}
    if(r.data.length&&!r.data[0].biz_access){msg.textContent="Run business_access.sql in Supabase first.";return}
    msg.textContent=r.data.length?"":"No staff accounts yet.";
    r.data.forEach(function(s){
      var row=el("fieldset");row.append(el("legend","",s.full_name+" (@"+s.username+")"));var saved=s.biz_access.slice();
      IDS.forEach(function(b){var l=el("label"),x=el("input");x.type="checkbox";x.value=b;x.checked=saved.indexOf(b)>=0;
        x.onchange=function(){var boxes=[].slice.call(row.querySelectorAll("input")),want=boxes.filter(function(q){return q.checked}).map(function(q){return q.value});
          boxes.forEach(function(q){q.disabled=true});msg.textContent="Saving\u2026";
          var done=function(bad){if(!bad)saved=want;boxes.forEach(function(q){q.checked=saved.indexOf(q.value)>=0;q.disabled=false});msg.textContent=bad?"Not saved. Try again.":"Saved for "+s.full_name+"."};
          late(c.rpc("set_biz_access",{target:s.id,list:want})).then(function(r){done(!!r.error)},function(){done(true)})};
        l.append(x," "+N[b]);row.append(l)});
      list.append(row)})
  }).catch(function(){msg.textContent="Network problem. Try again."})}
var css=el("style");css.textContent=".ba-ov{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:16px;background:rgba(20,5,8,.6)}.ba-lock{background:#1b1213}.ba-p{margin:auto;width:min(100%,380px);box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:20px;border-radius:22px;background:#fff;color:#221a1a;font:14px system-ui,sans-serif}.ba-p h3,.ba-p p{margin:0}.ba-p .ba-m:empty{display:none}.ba-m{font-weight:600;color:#b81e36}.ba-p input[type=password]{height:48px;border:1.5px solid #ddd;border-radius:14px;padding:0 14px;font-size:16px;background:#fff;color:#221a1a}.ba-go,.ba-x{min-height:46px;border:0;border-radius:14px;font-weight:800;cursor:pointer}.ba-go{background:#c8283e;color:#fff}.ba-x{background:#f2eded;color:#221a1a}.ba-l{display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow:auto}.ba-l fieldset{border:1px solid #e5dddd;border-radius:14px;margin:0;flex:none}.ba-l legend{font-weight:800}.ba-l label{display:flex;gap:8px;align-items:center;min-height:36px}.ba-l input{width:20px;height:20px}#bar .ba-no b::before{content:'\\1F512  '}#bar .ba-no .bd{display:none}";
document.head.appendChild(css);
window.BA={can:can,allow:allow,refresh:refresh,manage:manage,show:null};
paint();setInterval(paint,1500);setInterval(refresh,15000);setTimeout(refresh,800);
window.addEventListener("online",refresh);window.addEventListener("focus",refresh);
document.addEventListener("visibilitychange",function(){if(!document.hidden)refresh()});
})();
