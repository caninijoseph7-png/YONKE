/* Owner access on staff phones. The password is checked by Supabase (owner_access.sql), never in this file. */
(function(){
var until=0,uid=null,timer=0,box=null;
function me(){return window.TAKO_USER||{}}
function owner(){return me().role==="owner"}
function open(){return owner()||(Date.now()<until&&uid===me().id)}
function lock(){until=0;clearTimeout(timer);if(window.CM&&CM.close)CM.close();if(window.TAKO_BM&&TAKO_BM.close)TAKO_BM.close();
  try{window.YONKE_SB.rpc("owner_lock").then(function(){},function(){})}catch(e){}paint()}
function go(w){if(w==="br")window.TAKO_BM&&TAKO_BM.open();else if(w==="cm")window.CM&&CM.open()}
function ask(w){if(open()){go(w);return}
  if(box)box.remove();box=document.createElement("div");box.className="ol-ov";
  box.innerHTML='<form class="ol-p" role="dialog" aria-modal="true" aria-labelledby="olT"><h3 id="olT">Enter Owner Password</h3><p>Only the owner can manage branches and the sale menu.</p><input id="olI" type="password" autocomplete="off" aria-label="Owner password"><p class="ol-m" role="alert"></p><button type="submit" class="ol-go">Unlock</button><button type="button" class="ol-x">Cancel</button></form>';
  document.body.appendChild(box);var f=box.firstChild,i=f.querySelector("input"),m=f.querySelector(".ol-m"),b=f.querySelector(".ol-go");i.focus();
  function close(){if(box){box.remove();box=null}}
  f.querySelector(".ol-x").onclick=close;box.onkeydown=function(e){if(e.key==="Escape")close()};
  f.onsubmit=async function(e){e.preventDefault();var pw=i.value;i.value="";if(!pw){m.textContent="Enter the password.";return}
    if(!navigator.onLine){m.textContent="Connect to the internet to verify the password.";return}
    b.disabled=true;m.textContent="Checking\u2026";
    var late=function(p){return Promise.race([p,new Promise(function(_,no){setTimeout(no,15000)})])};
    try{if(window.YONKE_READY&&!(await late(YONKE_READY())))m.textContent="Sign in online first, then try again.";
      else{var r=await late(YONKE_SB.rpc("owner_unlock",{pw:pw})),d=r.data||{};
        if(r.error)m.textContent=/does not exist|schema cache|could not find/i.test(r.error.message)?"Setup needed: run owner_access.sql in Supabase.":"Could not verify. Try again.";
        else if(d.ok){uid=me().id;until=Date.now()+6e5;clearTimeout(timer);timer=setTimeout(lock,6e5);close();paint();go(w);return}
        else m.textContent=d.wait?"Too many tries. Wait "+d.wait+" seconds.":"Incorrect password."}
    }catch(x){m.textContent="Network problem. Try again."}
    b.disabled=false};
}
function btn(w,t){return'<button type="button" class="ol-b" data-ol="'+w+'">'+t+'</button>'}
function tools(){return'<div class="ol-c"><div class="ol-g">'+btn("br","Manage Branches")+btn("cm","Customize Sale")+'</div></div>'}
function paint(){var p=document.getElementById("p-w");if(!p)return;var c=document.getElementById("olCard");
  if(!c){c=document.createElement("div");c.id="olCard";c.className="card ol-c";p.appendChild(c)}
  var o=open();c.innerHTML='<h3>Owner tools</h3><p>'+(o?"Unlocked for up to 10 minutes.":"Owner password required.")+'</p><div class="ol-g">'+btn("br",(o?"":"\uD83D\uDD12 ")+"Manage Branches")+btn("cm",(o?"":"\uD83D\uDD12 ")+"Customize Sale")+'</div>'+btn(o?"lock":"un",o?"Lock now":"Owner unlock")}
document.addEventListener("click",function(e){
  var t=e.target.closest("[data-ol]");if(t){var w=t.getAttribute("data-ol");if(w==="lock")lock();else ask(w);return}
  var r=e.target.closest('.tk-row[data-k="own"]');if(r){var p=r.closest(".open");if(p)p.classList.remove("open");ask("un")}});
var s=document.createElement("style");s.textContent=
".ol-c{margin:10px 0}.ol-c h3{margin:0 0 4px;font-size:15px}.ol-c p{margin:0 0 10px;font-size:13px;color:var(--muted)}.ol-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:8px}"+
".ol-b{width:100%;min-height:48px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);font:700 14px inherit;font-family:inherit;cursor:pointer}"+
".ol-ov{position:fixed;inset:0;z-index:9900;display:grid;place-items:center;padding:16px;background:rgba(20,5,8,.55)}.ol-p{width:min(100%,360px);background:var(--card);color:var(--ink);border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:10px}.ol-p h3{margin:0;font-size:19px}.ol-p p{margin:0;font-size:13px;color:var(--muted)}"+
".ol-p input{height:48px;border:1.5px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);padding:0 14px;font-size:16px}.ol-p .ol-m{min-height:17px;color:var(--red);font-weight:600}.ol-go,.ol-x{min-height:46px;border-radius:14px;border:0;font-weight:800;cursor:pointer}.ol-go{background:var(--grad,var(--red));color:#fff}.ol-x{background:transparent;color:var(--muted)}";
document.head.appendChild(s);
window.OL={open:open,ask:ask,lock:lock,tools:tools};
var last="";setInterval(function(){var k=me().id+"|"+open();if(k!==last){last=k;paint()}},700);
})();
