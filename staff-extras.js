(function(){
var $=function(i){return document.getElementById(i)},h=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return"&#"+c.charCodeAt(0)+";"})};
var css=document.createElement("style");css.textContent="#xt{display:flex;gap:4px;margin-bottom:8px}#xt button{flex:1;min-height:42px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font-weight:700}#xt button.on{background:var(--red);color:#fff}#p-e .xoff{display:none!important}#p-e .addx h3{display:none}.xf{position:fixed;right:10px;bottom:150px;z-index:60;border:0;border-radius:20px;padding:10px 14px;background:#d0222f;color:#fff;font-weight:700}.xm{position:fixed;inset:0;z-index:70;background:#0008;display:flex;align-items:flex-end}.xm>div{background:var(--card,#fff);color:var(--ink,#111);width:100%;max-height:75%;overflow:auto;padding:16px;border-radius:20px 20px 0 0}.xm button{padding:10px 16px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid #ccc;font-weight:700}";document.head.appendChild(css);

/* Expenses: three tabs, one form at a time */
var cards=document.querySelectorAll("#p-e .addx");
if(cards.length===2){
  var u=document.createElement("div");u.className="card f addx";
  u.innerHTML='<h3>Use product</h3><input id="uName" style="grid-column:1/-1" placeholder="Description, e.g. Tortilla wrap" maxlength="60"><input id="uQty" style="grid-column:1/-1" type="number" min="1" step="1" inputmode="numeric" placeholder="Pieces (pcs)"><button class="btn main full" id="uSave" type="button">+ Use product</button><div id="uMsg" style="grid-column:1/-1"></div>';
  cards[1].after(u);var all=[cards[0],cards[1],u],bar=document.createElement("div");bar.id="xt";
  ["Expense","Add cash","Use product"].forEach(function(n,i){var b=document.createElement("button");b.type="button";b.textContent=n;b.onclick=function(){all.forEach(function(c,j){c.classList.toggle("xoff",i!==j)});Array.prototype.forEach.call(bar.children,function(x){x.classList.toggle("on",x===b)});};bar.appendChild(b)});
  cards[0].before(bar);
  var lc=document.createElement("div");lc.className="card";lc.innerHTML='<div class="fl"><h3>Products used for this date</h3><b id="uTot"></b></div><div id="uList"></div>';
  $("clist").parentNode.after(lc);
  var list=function(){var a=V().usage||[],t=0,o="";a.forEach(function(r,i){t+=+r.qty||0;o+='<div class="erow"><div class="n">'+h(r.item)+'</div><b>'+h(r.qty)+' pcs</b><button class="del" data-ud="'+i+'" aria-label="Delete entry">\u00d7</button></div>'});
    $("uTot").textContent=t+" pcs";$("uList").innerHTML=o||'<div class="empty">No products used for this date yet.</div>'};
  var re=window.renderExp;window.renderExp=function(){re();list()};
  $("uList").onclick=function(e){var b=e.target.closest("button");if(!b)return;arm(b,function(){D().usage.splice(+b.dataset.ud,1);save();list();renderHist()},"Delete?")};
  $("uSave").onclick=function(){
    var m=$("uMsg"),n=$("uName").value.trim(),q=Number($("uQty").value);
    m.style.color="var(--out)";
    if(!n||!(q>0)||q%1){m.textContent="Type the product and a whole number of pieces.";return}
    if(!V().duty){window.YKDuty(function(){$("uSave").click()});return}
    var d=D();(d.usage=d.usage||[]).push({item:n,qty:q,by:d.duty,ts:Date.now()});save();list();renderHist();
    $("uName").value="";$("uQty").value="";m.style.color="var(--good)";m.textContent="Saved."};
  list();
  bar.firstChild.click();
}

/* in-app styles for the duty sheet and branch request cards */
var st=document.createElement("style");st.textContent=".yk-ov{position:fixed;inset:0;z-index:9500;background:#0009;display:flex;align-items:flex-end;justify-content:center}.yk-sh{width:100%;max-width:520px;box-sizing:border-box;background:var(--card,#fff);color:var(--ink,#111);border-radius:24px 24px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));border-top:4px solid var(--red,#c8283e)}.yk-sh h3{margin:0 0 4px;font-size:19px}.yk-sh p{margin:0 0 14px;color:var(--muted,#776);font-size:13px}.yk-sh input{width:100%;box-sizing:border-box;height:50px;border:1.5px solid var(--line,#ddd);border-radius:14px;background:transparent;color:inherit;padding:0 14px;font:600 16px inherit}.yk-sh input:focus{outline:0;border-color:var(--red,#c8283e)}.yk-row{display:flex;gap:8px;margin-top:12px}.yk-row button{flex:1;min-height:46px;border-radius:14px;border:1px solid var(--line,#ddd);background:transparent;color:inherit;font-weight:800;font-size:14px}.yk-row button.go{background:var(--red,#c8283e);border-color:var(--red,#c8283e);color:#fff}.yk-row button:disabled{opacity:.45}.yk-c{background:var(--card,#fff);color:var(--ink,#111);border:1px solid var(--line,#ddd);border-left:5px solid var(--red,#c8283e);border-radius:16px;padding:12px 14px;margin:10px 0;font-size:14px}.yk-c small{display:block;color:var(--muted,#776)}";document.head.appendChild(st);

/* "Who is on duty?" bottom sheet */
window.YKDuty=function(done){
  if(document.querySelector(".yk-ov"))return;
  var me=window.YK&&window.YK.me,o=document.createElement("div");o.className="yk-ov";
  o.innerHTML='<form class="yk-sh" role="dialog" aria-modal="true" aria-label="Who is on duty"><h3>Who is on duty?</h3><p>Enter your name to continue. It is saved with this date\'s records.</p><input maxlength="40" autocomplete="off" aria-label="Your name" placeholder="Your name" value="'+h(me&&me.role!=="owner"?me.full_name:"")+'"><div class="yk-row"><button type="button">Cancel</button><button type="submit" class="go">Start duty</button></div></form>';
  var i=o.querySelector("input"),go=o.querySelector(".go"),chk=function(){go.disabled=!i.value.trim()};i.oninput=chk;chk();
  o.onclick=function(e){if(e.target===o||e.target.type==="button")o.remove()};
  o.firstChild.onsubmit=function(e){e.preventDefault();var n=i.value.trim();if(!n)return;o.remove();$("duty").value=n;$("duty").dispatchEvent(new Event("input"));if(done)done()};
  document.body.appendChild(o);if(!i.value)i.focus()};

/* Branch change requests: a card inside the page, for owner and staff */
var rows=[],err="",seen=null,busy=false;
var box=document.createElement("div");box.id="ykReq";
function html(own){
  if(own){
    if(err)return'<div class="yk-c">Could not load branch requests.<small>'+h(err)+'</small></div>';
    return rows.map(function(x){return'<div class="yk-c"><b>'+h(x.staff_name)+' wants to change branch</b><small>'+h(x.business)+': '+h(x.from_name)+' → '+h(x.to_name)+' · '+new Date(x.created_at).toLocaleString("en-PH")+'</small><div class="yk-row"><button type="button" data-r="'+h(x.id)+'" data-ok="">Reject</button><button type="button" class="go" data-r="'+h(x.id)+'" data-ok="1">Approve</button></div></div>'}).join("")}
  var x=rows[0];if(!x||(x.status!=="pending"&&localStorage.getItem("yk_hide")===String(x.id)))return"";
  return'<div class="yk-c"><b>Branch request: '+({pending:"waiting for owner approval",approved:"approved",rejected:"rejected"})[x.status]+'</b><small>'+h(x.from_name)+' → '+h(x.to_name)+'</small>'+(x.status==="pending"?'':'<div class="yk-row"><button type="button" data-hide="'+h(x.id)+'">Dismiss</button></div>')+'</div>'}
function place(){
  var me=window.YK&&window.YK.me;if(!me){box.remove();return}
  var own=me.role==="owner",t=html(own);
  if(box._t!==t){box._t=t;box.innerHTML=t}
  if(own){var m=document.querySelector(".ow .ob2");if(m&&box.parentNode!==m)m.prepend(box)}
  else{var a=[].filter.call(document.querySelectorAll("h3.sech"),function(e){return!e.closest(".ow")&&e.textContent==="Keep the day running"})[0];if(a&&box.previousSibling!==a)a.after(box)}}
async function poll(){
  var k=window.YK,me=k&&k.me,sb=k&&k.sb;if(!me||!sb||me.local||!navigator.onLine||busy){place();return}
  var own=me.role==="owner",q=sb.from("branch_requests").select("*").order("created_at",{ascending:false});
  var r=await(own?q.eq("status","pending"):q.eq("user_id",me.id).limit(1));
  if(r.error){err=r.error.message;place();return}err="";rows=r.data;
  if(own){var ids=rows.map(function(x){return String(x.id)});
    if(ids.some(function(i){return!seen||seen.indexOf(i)<0})){var n=document.createElement("div");n.className="o-ts top";n.style.zIndex=9600;n.textContent="New branch change request";document.body.appendChild(n);setTimeout(function(){n.remove()},3500);if(navigator.vibrate)navigator.vibrate(200)}
    seen=ids}
  place();
  var x=rows[0];if(!own&&x&&x.status==="approved"&&String(me.branch_id)!==x.to_branch){busy=true;if(!(await k.apply(x.to_branch)))busy=false}}
box.onclick=async function(e){var d=e.target.dataset;
  if(d.hide){localStorage.setItem("yk_hide",d.hide);place();return}
  if(!d.r)return;e.target.disabled=true;
  var r=await window.YK.sb.rpc("decide_branch",{rid:+d.r,ok:!!d.ok});
  if(r.error){e.target.disabled=false;e.target.closest(".yk-c").append("Not saved: "+r.error.message);return}
  rows=rows.filter(function(x){return String(x.id)!==d.r});place();poll()};
new MutationObserver(place).observe(document.body,{childList:true,subtree:true});
setInterval(poll,7000);setTimeout(poll,1500);
})();

/* Auto "In use": pieces left = stock (pcs) minus pieces used by this date's sales */
(function(){
var app=/\/shawarma\//.test(location.pathname)?"ysh":/\/takoyonke\//.test(location.pathname)?"tako":"";
if(!app)return;
/* [item name, {sale id: pieces used per sale}] */
var F={F01:1,F02:1,F03:1,F04:1,F3F:3};
var RULES=app==="ysh"?[
  [/large.*pita/i,{W551:1,W3F1:3}],
  [/jumbo.*pita/i,{W651:1}],
  [/^\s*pita\s*$/i,{W551:1,W651:1,W3F1:3}],
  [/^\s*buns?\s*$/i,{B551:1,B2F1:2,BWF1:1}],
  [/390\s*cc.*printed|^\s*rice ?bowls?\s*$/i,{R701:1,R3F1:3}],
  [/styro/i,{R901:1}],
  [/spag/i,{NAC1:1}],
  [/22\s*oz/i,mix(F)],
  [/220\s*cc/i,mix(F,{FSM:1})],
  [/390\s*cc.*plain/i,{FMD1:1}],
  [/520\s*cc/i,{FLG1:1}]
]:[
  [/half ?box/i,each([4,6])],
  [/spag/i,each([12])]
];
function mix(a,b){var o={},k;for(k in a)o[k+"1"]=a[k];for(k in b)o[k+"1"]=b[k];return o}
function each(sizes){var o={};["DC","HC","EB","KB","OB"].forEach(function(k){sizes.forEach(function(s){o[k+s]=1})});return o}
function apply(d){
  var changed=false;
  (d&&d.inv||[]).forEach(function(it){
    var r=RULES.filter(function(x){return x[0].test(it.n)})[0];if(!r)return;
    var b=it.b;if(b.t&&b.t!==b.au)return; /* typed by staff: leave it */
    var m=/^\s*(\d+)\s*(pcs?|pieces?)?\s*$/i.exec(it.a.t||""),v="";
    if(m){var used=0,k;for(k in r[1])used+=(+(d.sales||{})[k]||0)*r[1][k];v=Math.max(0,m[1]-used)+" pcs"}
    if(b.t!==v){b.t=v;changed=true}
    b.au=v});
  return changed}
var render=window.renderInv,store=window.save,fresh=window.newDay;
window.renderInv=function(){apply(V());render()};
window.save=function(){var c=apply(S.days[cur]);store();if(c&&!$i().contains(document.activeElement))render()};
function $i(){return document.getElementById("p-i")}
/* a new day starts with what was left */
window.newDay=function(date){var d=fresh(date);d.inv.forEach(function(it){if(it.b.au&&it.b.t===it.b.au){it.a.t=it.b.t;it.b.t="";delete it.b.au}});return d};
$i().addEventListener("change",function(){window.renderInv()});
window.renderInv();
})();
