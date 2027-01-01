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
    if(!V().duty){var w=(prompt("Who is on duty?")||"").trim().slice(0,40);if(!w)return;$("duty").value=w;$("duty").dispatchEvent(new Event("input"))}
    var d=D();(d.usage=d.usage||[]).push({item:n,qty:q,by:d.duty,ts:Date.now()});save();list();renderHist();
    $("uName").value="";$("uQty").value="";m.style.color="var(--good)";m.textContent="Saved."};
  list();
  bar.firstChild.click();
}

/* Branch change requests */
function modal(html){var o=document.createElement("div");o.className="xm";o.innerHTML="<div>"+html+'<br><button data-x="1">Close</button></div>';o.onclick=function(e){if(e.target===o||e.target.dataset.x)o.remove()};document.body.appendChild(o);return o}
var btn=document.createElement("button");btn.className="xf";btn.style.display="none";document.body.appendChild(btn);
var rows=[],busy=false;
async function poll(){
  var k=window.YK,me=k&&k.me,sb=k&&k.sb;if(!me||!sb||me.local||!navigator.onLine||busy){if(!me)btn.style.display="none";return}
  var own=me.role==="owner",q=sb.from("branch_requests").select("*").order("created_at",{ascending:false});
  var r=await(own?q.eq("status","pending"):q.eq("user_id",me.id).limit(1));if(r.error)return;rows=r.data;
  var x=rows[0];btn.style.display=x?"":"none";if(!x)return;
  btn.textContent=own?"Branch requests ("+rows.length+")":"Branch request: "+({pending:"Pending Approval",approved:"Approved",rejected:"Rejected"})[x.status];
  if(!own&&x.status==="approved"&&String(me.branch_id)!==x.to_branch){busy=true;if(!(await k.apply(x.to_branch)))busy=false}
}
btn.onclick=function(){
  if(window.YK.me.role!=="owner"){var x=rows[0];modal("<b>"+h(x.from_name)+" → "+h(x.to_name)+"</b><p>"+h(x.status)+"</p>");return}
  var o=modal("<h3>Branch change requests</h3>"+rows.map(function(x){return'<p><b>'+h(x.staff_name)+'</b><br>'+h(x.business)+': '+h(x.from_name)+' → '+h(x.to_name)+'<br><small>'+new Date(x.created_at).toLocaleString("en-PH")+' · Pending</small><br><button data-r="'+x.id+'" data-ok="1">Approve</button><button data-r="'+x.id+'" data-ok="">Reject</button></p>'}).join(""));
  o.addEventListener("click",async function(e){var d=e.target.dataset;if(!d.r)return;e.target.disabled=true;var r=await window.YK.sb.rpc("decide_branch",{rid:+d.r,ok:!!d.ok});if(r.error){alert(r.error.message);e.target.disabled=false;return}e.target.parentNode.remove();poll()})
};
setInterval(poll,7000);
})();
