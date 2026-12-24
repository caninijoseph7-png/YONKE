/* YONKE - Owner-managed Sale Menu (shared by Shawarma, Takoyonke and Yonketato).
   Each app sets window.CM_BIZ = "ysh" | "tako" | "yto" before loading this file.

   WHO: only the Owner can add / edit / remove sale items and manage categories (Owner dashboard > menu button).
        Employees only see the active items and categories in their Sales section and use them to record sales.
   SYNC: everything is saved on the phone first (works offline) and shared through the custom_menu table
        (see custom_menu.sql). Employee phones pick changes up instantly (realtime) and every 15 s as a fallback.
   HISTORY: editing a name or price creates a new version of the item; past sales keep the old name and price.
        Removing an item or a built-in item only hides it from the Sales screen; it is never deleted, so saved sales,
        history, inventory and dashboard totals are untouched. Category changes never touch sales records. */
(function(){
var B=window.CM_BIZ;if(!B)return;
var TAKO=B==="tako";
var LBL={ysh:"Yonke Shawarma",tako:"Takoyonke",yto:"Yonketato"}[B]||"this business";
var KEY="cm_"+B;
function $(i){return document.getElementById(i)}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v===null?d:v}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function pe(n){return"\u20b1"+Number(n||0).toLocaleString("en-PH",{maximumFractionDigits:2})}
function lc(s){return String(s||"").toLowerCase()}
function isOwner(){var u=window.TAKO_USER;return !!(u&&(u.role==="owner"||(window.OL&&OL.open())))}

/* ---------- local store ----------
   items: {id:{id,u,del,cur,c,src,revs:[{r,n,d,p}]}}   c = category ref ("" none, "b:<n>" built-in group, or custom category id)
   cats:  {id:{id,u,del,n,o}}
   defs:  {"i_<key>":{u,hide}, "g_<n>":{u,hide,n}}      overrides on built-in items / built-in groups
   dirty: {rowId:1}  rows waiting to be shared; rowId = item id | "cat_"+id | "def_"+key */
var st=jget(KEY,{});["items","cats","defs","dirty"].forEach(function(k){if(!st[k]||typeof st[k]!=="object")st[k]={}});
function persist(){jset(KEY,st)}
function uid(){return(Math.random().toString(36)+"000000").replace("0.","").slice(0,6).replace(/[^a-z0-9]/g,"x").padEnd(6,"x")}
function rowGet(r){return r.indexOf("cat_")===0?st.cats[r.slice(4)]:r.indexOf("def_")===0?st.defs[r.slice(4)]:st.items[r]}
function rowPut(r,a){if(r.indexOf("cat_")===0)st.cats[r.slice(4)]=a;else if(r.indexOf("def_")===0)st.defs[r.slice(4)]=a;else st.items[r]=a}
function touch(r){var o=rowGet(r);if(o)o.u=Date.now();st.dirty[r]=1}
function rk(id,r){return"c"+id+"_"+r+"_"}
function curRev(it){for(var i=0;i<it.revs.length;i++)if(it.revs[i].r===it.cur)return it.revs[i];return it.revs[it.revs.length-1]}
function activeItems(){var o=[];Object.keys(st.items).forEach(function(id){var it=st.items[id];if(it&&!it.del&&it.revs&&it.revs.length)o.push(it)});
  o.sort(function(a,b){return lc(curRev(a).n)<lc(curRev(b).n)?-1:1});return o}
function activeCats(){var o=[];Object.keys(st.cats).forEach(function(id){var c=st.cats[id];if(c&&!c.del&&c.n)o.push(c)});
  o.sort(function(a,b){return((a.o||0)-(b.o||0))||(lc(a.n)<lc(b.n)?-1:1)});return o}
function catById(id){var c=st.cats[id];return c&&!c.del?c:null}

/* ---------- built-in groups / items of this app ---------- */
var ORIG=[];                       /* original names of the built-in menu chips (Shawarma, Yonketato) */
function baseN(){return (!TAKO&&typeof GROUPS!=="undefined")?GROUPS.length:0}
function grabOrig(){var s=$("menuSeg");if(!s||TAKO)return;
  Array.prototype.forEach.call(s.children,function(b){if(b.hasAttribute("data-cmchip"))return;var n=+b.dataset.g;
    if(b.dataset.o0===undefined&&b.firstChild)b.dataset.o0=(b.firstChild.nodeValue||"").trim();ORIG[n]=b.dataset.o0})}
function gName(n){var d=st.defs["g_"+n];return(d&&d.n)||ORIG[n]||("Menu "+(n+1))}
function gHidden(n){var d=st.defs["g_"+n];return!!(d&&d.hide)}
/* default category for owner-added items that have none; a category the owner picks always wins */
var DEF=({ysh:{"shawarma wrap 2 for 100":"b:0","all meat":"b:0","pita fries drink":"b:1","burger fries drinks":"b:1"},
  yto:{"mojos platter":"b:3","hashbrown salad":"b:3","mojos solo":"b:3","hashbrown solo":"b:3","fries and drinks promo":"b:1"}})[B]||{};
function nm(s){return lc(s).replace(/\s+/g," ").trim()}
function catOf(it){return validRef(it.c||DEF[nm(curRev(it).n)]||"")}
function defHidden(k){
  if(B==="ysh"&&k==="AM15")return true;
  /* your own item with the same name and price replaces the built-in one, so it is never listed twice */
  if(!TAKO&&typeof ITEMS!=="undefined"&&ITEMS.some(function(x){return!x.cm&&x.k===k&&activeItems().some(function(i){var c=curRev(i);return nm(c.n)===nm(x.n)&&Number(c.p)===x.p[1]})}))return true;
  var d=st.defs["i_"+k];return!!(d&&d.hide)}
function builtinItems(){var o=[];
  if(TAKO){
    if(typeof ITEMS!=="undefined")ITEMS.forEach(function(it){var ps=Object.keys(it.p||{}).map(function(s){return it.p[s]});o.push({k:it.k,n:it.n,p:Math.min.apply(null,ps),multi:1,cat:"Sizes"})});
    if(typeof EXTRAS!=="undefined")EXTRAS.forEach(function(e){if(!e.cm)o.push({k:e.k,n:e.n,p:e.p,ref:e.g==="p"?"b:p":"b:a",cat:e.g==="p"?"Promo":"Add-ons"})});
  }else if(typeof ITEMS!=="undefined"){
    ITEMS.forEach(function(it){if(!it.cm&&!it.old)o.push({k:it.k,n:it.n,p:it.p[1],ref:"b:"+it.g,cat:gName(it.g)})});
  }
  return o}
function catLabel(ref){
  if(!ref)return TAKO?"Custom menu":"Other";
  if(ref.indexOf("b:")===0){var x=ref.slice(2);return TAKO?(x==="p"?"Promo":"Add-ons"):gName(+x)}
  var c=catById(ref);return c?c.n:(TAKO?"Custom menu":"Other")}
function validRef(ref){if(!ref)return"";if(ref.indexOf("b:")===0)return ref;return catById(ref)?ref:""}

/* ---------- every version of every item, as sale entries ---------- */
function entries(){var E=[];Object.keys(st.items).sort().forEach(function(id){var it=st.items[id];if(!it||!it.revs)return;
  it.revs.forEach(function(r){E.push({id:id,k:rk(id,r.r),n:r.n,d:r.d||"",p:Number(r.p)||0,ref:catOf(it),hide:!!it.del||r.r!==it.cur})})});return E}
var byId={},sig="",G=0,gmap=[];
function reindex(E){byId={};E.forEach(function(e){byId[e.k+"1"]=e})}
/* group index of a category ref (Shawarma / Yonketato): built-in n, "Other" = G, custom categories = G+1... */
function gOf(ref){
  if(ref&&ref.indexOf("b:")===0)return +ref.slice(2);
  for(var i=0;i<gmap.length;i++)if(gmap[i]===ref)return G+1+i;
  return G}

/* ---------- put the items into the app's own sales lists ---------- */
function plug(){
  var E=entries(),cats=activeCats();
  var s=JSON.stringify([E.map(function(e){return[e.k,e.n,e.d,e.p,e.hide,e.ref]}),cats.map(function(c){return[c.id,c.n,c.o]}),Object.keys(st.defs).map(function(k){return[k,st.defs[k].hide,st.defs[k].n]})]);
  reindex(E);
  if(s===sig&&sig!=="")return;sig=s;
  grabOrig();
  var i;
  if(TAKO){
    if(typeof EXTRAS==="undefined")return;
    var rank={};cats.forEach(function(c,n){rank[c.id]=n+1});
    var base=EXTRAS.filter(function(e){return!e.cm}),cm=[];
    E.forEach(function(e){cm.push({k:e.k,n:e.n,desc:e.d,p:e.p,g:e.ref==="b:p"?"p":e.ref==="b:a"?"a":"c",cat:e.ref,cm:1,hide:e.hide})});
    cm.sort(function(a,b){return(rank[a.cat]||0)-(rank[b.cat]||0)});
    var A=base.filter(function(e){return e.g==="a"}),P=base.filter(function(e){return e.g==="p"}),O=base.filter(function(e){return e.g!=="a"&&e.g!=="p"});
    var out=A.concat(cm.filter(function(e){return e.g==="a"}),P,cm.filter(function(e){return e.g==="p"}),O,cm.filter(function(e){return e.g==="c"}));
    EXTRAS.splice.apply(EXTRAS,[0,EXTRAS.length].concat(out));
  }else{
    if(typeof ITEMS==="undefined")return;
    G=baseN();gmap=cats.map(function(c){return c.id});
    var keep=ITEMS.filter(function(x){return!x.cm});
    E.forEach(function(e){var p={};p[1]=e.p;keep.push({k:e.k,n:e.n,desc:e.d,p:p,g:gOf(e.ref),cm:1,hide:e.hide})});
    var ix=keep.map(function(x,n){return[x,n]});ix.sort(function(a,b){return(a[0].g-b[0].g)||(a[1]-b[1])});
    ITEMS.splice.apply(ITEMS,[0,ITEMS.length].concat(ix.map(function(a){return a[0]})));
  }
  try{build();render()}catch(x){}
  dress();purge();
}
function hideRow(id,on){var row=$("box"+id);if(!row)return;if(on)row.setAttribute("data-cm","old");else row.removeAttribute("data-cm")}
function dress(){
  var E=entries(),first={},cats=activeCats();
  /* built-in items the owner removed */
  if(B==="ysh")hideRow("AM151",true);
  builtinItems().forEach(function(b){var on=defHidden(b.k);
    if(TAKO&&b.multi)SIZES.forEach(function(s){hideRow(b.k+s,on)});else hideRow(b.k+"1",on)});
  E.forEach(function(e){var row=$("box"+e.k+"1");if(!row)return;
    if(e.hide){row.setAttribute("data-cm","old");return}
    row.removeAttribute("data-cm");
    var sl=row.querySelector(".sl");
    if(sl&&e.d&&!sl.querySelector(".cm-d")){var s=document.createElement("small");s.className="cm-d";s.textContent=e.d;var am=sl.querySelector(".amt");sl.insertBefore(s,am)}
    if(TAKO){var sp=sl&&sl.querySelector("span");if(sp)sp.textContent=pe(e.p);
      if((e.ref===""||(e.ref&&e.ref.indexOf("b:")!==0))&&!first[e.ref||""])first[e.ref||""]=row}});
  if(TAKO){
    Array.prototype.forEach.call(document.querySelectorAll(".cm-h"),function(x){x.remove()});
    Object.keys(first).forEach(function(r){var row=first[r],h=document.createElement("div");h.className="xh cm-h";
      h.innerHTML=esc(catLabel(r))+"<small>"+esc(LBL)+"</small>";row.parentNode.insertBefore(h,row)});
  }else{
    var seg=$("menuSeg");if(!seg)return;
    /* built-in chips: owner rename / hide */
    Array.prototype.forEach.call(seg.children,function(b){if(b.hasAttribute("data-cmchip"))return;var n=+b.dataset.g;
      if(b.firstChild&&b.firstChild.nodeType===3&&b.firstChild.nodeValue!==gName(n))b.firstChild.nodeValue=gName(n);
      b.style.display=gHidden(n)?"none":""});
    /* custom chips: "Other" + one per owner category that has active items */
    Array.prototype.forEach.call(seg.querySelectorAll("[data-cmchip]"),function(b){b.remove()});
    var css="";for(var n=0;n<G+1+cats.length;n++)css+='#items[data-g="'+n+'"] .mg[data-g="'+n+'"]{display:block}';
    var st2=$("cmCss2");if(!st2){st2=document.createElement("style");st2.id="cmCss2";document.head.appendChild(st2)}
    st2.textContent=css+"#menuSeg{overflow-x:auto;scrollbar-width:none}#menuSeg::-webkit-scrollbar{display:none}#menuSeg button{flex:1 0 auto;padding:0 12px;white-space:nowrap}";
    var has={};E.forEach(function(e){if(!e.hide&&(e.ref===""||e.ref.indexOf("b:")!==0))has[gOf(e.ref)]=1});
    for(var g=G;g<G+1+cats.length;g++){if(!has[g])continue;
      var b=document.createElement("button");b.type="button";b.setAttribute("data-cmchip","1");b.setAttribute("data-g",g);
      b.innerHTML=esc(g===G?"Other":cats[g-G-1].n)+'<span class="n" id="mn'+g+'"></span>';seg.appendChild(b)}
    /* if the open menu was hidden or removed, jump to the first one still shown */
    if(typeof curMenu!=="undefined"){var cb=seg.querySelector('[data-g="'+curMenu+'"]');
      if(!cb||cb.style.display==="none"){var f=Array.prototype.filter.call(seg.children,function(x){return x.style.display!=="none"})[0];if(f)try{setMenu(+f.dataset.g)}catch(x){}}
      else try{setMenu(curMenu)}catch(x){}}
  }
  badge();
}
function badge(){
  if(TAKO||typeof V!=="function")return;
  try{var v=V(),sum={};entries().forEach(function(e){if(!e.hide)sum[gOf(e.ref)]=(sum[gOf(e.ref)]||0)+((v.order&&v.order[e.k+"1"])||0)});
    Array.prototype.forEach.call(document.querySelectorAll("[data-cmchip] .n"),function(el){var g=+el.id.slice(2);el.textContent=sum[g]||""})}catch(x){}
}
/* an item removed while still in a half-built order: take it out of the order so it cannot be sold */
function purge(){
  try{if(typeof V!=="function"||typeof D!=="function")return;var v=V(),o=v&&v.order;if(!o)return;
    var ids=[];
    entries().forEach(function(e){if(e.hide&&o[e.k+"1"])ids.push(e.k+"1")});
    builtinItems().forEach(function(b){if(!defHidden(b.k))return;
      if(TAKO&&b.multi)SIZES.forEach(function(s){if(o[b.k+s])ids.push(b.k+s)});else if(o[b.k+"1"])ids.push(b.k+"1")});
    if(!ids.length)return;var d=D();ids.forEach(function(id){d.order[id]=0;if(typeof syncLog==="function")syncLog(id,0)});
    if(typeof save==="function")save();render()}catch(x){}
}
/* order log: name, description and price of the custom item */
var _lab=window.lab;
if(typeof _lab==="function")window.lab=function(id){var e=byId[id];if(e)return e.n+(e.d?" \u2013 "+e.d:"")+" ("+pe(e.p)+")";return _lab(id)};
var _build=window.build;
if(typeof _build==="function")window.build=function(){var r=_build.apply(this,arguments);try{dress()}catch(e){}return r};
var _render=window.render;
if(typeof _render==="function")window.render=function(){var r=_render.apply(this,arguments);badge();return r};
/* every saved day remembers the name, description and price of the custom items sold that day */
var _save=window.save;
if(typeof _save==="function")window.save=function(){try{stamp()}catch(e){}return _save.apply(this,arguments)};
function stamp(){
  if(typeof S==="undefined"||!S.days)return;
  var day=window.cur||(typeof today==="function"?today():""),d=S.days[day];if(!d)return;
  var used={};["sales","order"].forEach(function(f){Object.keys(d[f]||{}).forEach(function(id){if(byId[id]&&d[f][id])used[id]=1})});
  Object.keys(used).forEach(function(id){var e=byId[id],c=(d.cx=d.cx||{})[id];
    if(!c||c.n!==e.n||c.d!==e.d||c.p!==e.p)d.cx[id]={n:e.n,d:e.d,p:e.p}});
}

/* ---------- the manage screen (Owner only) ---------- */
var css=document.createElement("style");css.textContent=
".srow[data-cm=\"old\"]{display:none!important}.cm-d{display:block;font-size:12px;color:var(--muted);line-height:1.3;margin-top:1px}"+
".cm-card{margin-top:10px}.cm-card h3{margin:0 0 4px;font-size:15px}.cm-card p{margin:0 0 10px;font-size:13px;color:var(--muted)}"+
".cm-ov{position:fixed;inset:0;z-index:9800;background:var(--bg);color:var(--ink);overflow:auto;padding:max(14px,env(safe-area-inset-top)) 14px calc(30px + env(safe-area-inset-bottom));font-family:inherit}"+
".cm-in{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px}"+
".cm-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.cm-top h2{margin:0;font-size:19px}.cm-top small{display:block;font-size:12px;color:var(--muted);font-weight:600}"+
".cm-x{height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);font-weight:700;color:var(--ink)}"+
".cm-tabs{display:flex;gap:4px;background:var(--track,var(--card));border-radius:14px;padding:4px}.cm-tabs button{flex:1;height:38px;border:0;border-radius:11px;background:transparent;color:var(--muted);font-weight:700;font-size:14px}.cm-tabs button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(32,27,24,.12)}"+
".cm-it{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px}.cm-it.off{opacity:.6}"+
".cm-r{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.cm-r b{font-size:15px;word-break:break-word}.cm-r span{font-weight:800;color:var(--red);white-space:nowrap}"+
".cm-it small{color:var(--muted);font-size:13px;line-height:1.35;word-break:break-word}.cm-tag{display:inline-block;align-self:flex-start;font-size:11px;font-weight:700;letter-spacing:.03em;padding:2px 8px;border-radius:99px;background:var(--track,var(--card2,var(--card)));color:var(--muted)}"+
".cm-b{display:flex;gap:8px}.cm-b button{flex:1;min-height:40px;border-radius:12px;border:1px solid var(--line);background:var(--card2,var(--card));font-weight:700;font-size:13px;color:var(--ink)}"+
".cm-b button.w{background:var(--red);color:#fff;border-color:var(--red)}"+
".cm-add{min-height:50px;border:0;border-radius:16px;background:var(--grad,var(--red));color:#fff;font-weight:800;font-size:15px}"+
".cm-h2{margin:8px 2px 0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}"+
".cm-f{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:8px}"+
".cm-f label{font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.04em;text-transform:uppercase}"+
".cm-f input,.cm-f textarea,.cm-f select{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:14px;background:var(--card2,var(--card));color:var(--ink);padding:12px 14px;font-size:16px;font-family:inherit}"+
".cm-f textarea{min-height:70px;resize:vertical}.cm-f input:focus,.cm-f textarea:focus,.cm-f select:focus{outline:0;border-color:var(--red)}"+
".cm-m{min-height:18px;font-size:13px;font-weight:600;color:var(--red);margin:0}.cm-s{font-size:12px;color:var(--muted);text-align:center;margin:4px 0 0}.cm-e{text-align:center;color:var(--muted);font-size:14px;padding:18px 6px}"+
".cm-ob{width:34px;height:34px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}";
document.head.appendChild(css);

var ov=null,tab="items",editing=null,ecat=null,note="";
function status(){
  if(!navigator.onLine)return"Offline \u00b7 saved on this phone, shared with employees when you are online.";
  if(note==="setup")return"Saved on this phone. Run custom_menu.sql in Supabase to share it with employee phones.";
  if(note==="owner")return"Not shared: this account is not the owner.";
  if(Object.keys(st.dirty).length)return"Saved on this phone \u00b7 sharing\u2026";
  return"Saved and shared. Employees see changes right away.";
}
function catSelect(sel){
  var o='<option value="">'+(TAKO?"Custom menu (no category)":"Other (no category)")+'</option>';
  if(TAKO){o+='<option value="b:a"'+(sel==="b:a"?" selected":"")+'>Add-ons</option><option value="b:p"'+(sel==="b:p"?" selected":"")+'>Promo</option>'}
  else for(var n=0;n<baseN();n++)o+='<option value="b:'+n+'"'+(sel==="b:"+n?" selected":"")+'>'+esc(gName(n))+'</option>';
  activeCats().forEach(function(c){o+='<option value="'+c.id+'"'+(sel===c.id?" selected":"")+'>'+esc(c.n)+'</option>'});
  return o}
function itemCard(it){var c=curRev(it);
  return'<div class="cm-it"><div class="cm-r"><b>'+esc(c.n)+'</b><span>'+pe(c.p)+'</span></div><span class="cm-tag">'+esc(catLabel(catOf(it)))+'</span>'+(c.d?'<small>'+esc(c.d)+'</small>':'')+
    '<div class="cm-b"><button type="button" data-ed="'+it.id+'">Edit</button><button type="button" data-dl="'+it.id+'">Remove</button></div></div>'}
function builtinCard(b){var off=defHidden(b.k);
  return'<div class="cm-it'+(off?" off":"")+'"><div class="cm-r"><b>'+esc(b.n)+'</b><span>'+(b.multi?"from ":"")+pe(b.p)+'</span></div><span class="cm-tag">'+esc(b.cat)+(off?" \u00b7 removed":"")+'</span>'+
    '<div class="cm-b">'+(b.multi||off?"":'<button type="button" data-edb="'+esc(b.k)+'">Edit</button>')+
    (off?'<button type="button" data-rs="'+esc(b.k)+'">Restore</button>':'<button type="button" data-rm="'+esc(b.k)+'">Remove</button>')+'</div></div>'}
function draw(){
  if(!ov)return;
  var h='<div class="cm-in"><div class="cm-top"><div><h2>Sale menu</h2><small>'+esc(LBL)+' \u00b7 Owner</small></div><button type="button" class="cm-x" data-x="1">Close</button></div>';
  if(editing!==null){
    var it=editing&&typeof editing==="string"&&editing.indexOf("def:")!==0?st.items[editing]:null,c,ref="";
    if(it){c=curRev(it);ref=catOf(it)}
    else if(editing&&editing.indexOf("def:")===0){var b=builtinItems().filter(function(x){return x.k===editing.slice(4)})[0]||{n:"",p:""};c={n:b.n,d:"",p:b.p};ref=b.ref||""}
    else c={n:"",d:"",p:""};
    h+='<div class="cm-f"><label for="cmN">Menu item name</label><input id="cmN" maxlength="40" autocomplete="off" value="'+esc(c.n)+'" placeholder="e.g. Cheese Burger">'+
      '<label for="cmC">Category</label><select id="cmC">'+catSelect(ref)+'</select>'+
      '<label for="cmD">Description (optional)</label><textarea id="cmD" maxlength="120" placeholder="e.g. Beef patty, cheese, lettuce">'+esc(c.d)+'</textarea>'+
      '<label for="cmP">Selling price (\u20b1)</label><input id="cmP" type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(c.p)+'" placeholder="0.00">'+
      (editing&&editing.indexOf("def:")===0?'<p class="cm-s" style="text-align:left">The original item is hidden from the Sales screen. Past sales keep its old name and price.</p>':'')+
      '<p class="cm-m" id="cmM"></p><div class="cm-b"><button type="button" data-x2="1">Cancel</button><button type="button" class="w" data-sv="1">'+(it?"Save changes":"Save item")+'</button></div></div>';
  }else if(ecat!==null){
    var cc=ecat&&ecat.indexOf("g:")===0?{n:gName(+ecat.slice(2))}:ecat?st.cats[ecat]:{n:""};
    h+='<div class="cm-f"><label for="cmCN">Category name</label><input id="cmCN" maxlength="30" autocomplete="off" value="'+esc(cc.n)+'" placeholder="e.g. Drinks">'+
      '<p class="cm-m" id="cmM"></p><div class="cm-b"><button type="button" data-x2="1">Cancel</button><button type="button" class="w" data-svc="1">'+(ecat?"Save name":"Add category")+'</button></div></div>';
  }else{
    h+='<div class="cm-tabs"><button type="button" data-tab="items" class="'+(tab==="items"?"on":"")+'">Items</button><button type="button" data-tab="cats" class="'+(tab==="cats"?"on":"")+'">Categories</button></div>';
    if(tab==="items"){
      var L=activeItems(),B2=builtinItems();
      h+='<button type="button" class="cm-add" data-add="1">+ Add menu item</button>';
      h+='<div class="cm-h2">Your items</div>'+(L.length?L.map(itemCard).join(""):'<div class="cm-e">No custom items yet.<br>Items you add here appear in the employee Sales section right away.</div>');
      h+='<div class="cm-h2">Built-in items</div>'+B2.map(builtinCard).join("");
    }else{
      var cs=activeCats(),counts={};activeItems().forEach(function(i){var r=catOf(i);counts[r]=(counts[r]||0)+1});
      h+='<button type="button" class="cm-add" data-addc="1">+ Add category</button>';
      h+='<div class="cm-h2">Your categories</div>'+(cs.length?cs.map(function(c){var n=counts[c.id]||0;
        return'<div class="cm-it"><div class="cm-r"><b>'+esc(c.n)+'</b><span>'+n+(n===1?" item":" items")+'</span></div><div class="cm-b"><button type="button" data-edc="'+c.id+'">Rename</button><button type="button" data-dlc="'+c.id+'" data-n="'+n+'">Delete</button></div></div>'}).join(""):'<div class="cm-e">No categories yet.<br>Create one, then assign items to it.</div>');
      if(!TAKO){h+='<div class="cm-h2">Built-in categories</div>';
        for(var n=0;n<baseN();n++){var hid=gHidden(n);h+='<div class="cm-it'+(hid?" off":"")+'"><div class="cm-r"><b>'+esc(gName(n))+'</b><span>'+(hid?"hidden":"")+'</span></div><div class="cm-b"><button type="button" data-edg="'+n+'">Rename</button><button type="button" data-hg="'+n+'">'+(hid?"Show":"Hide")+'</button></div></div>'}}
    }
    h+='<p class="cm-s">'+esc(status())+'</p>';
  }
  ov.innerHTML=h+'</div>';
}
function msg(t){var m=$("cmM");if(m)m.textContent=t||""}
function arm(t,label,fn){
  if(!t.dataset.armed){var o=t.textContent;t.dataset.armed=1;t.textContent=label;t.classList.add("w");setTimeout(function(){if(t.isConnected){delete t.dataset.armed;t.textContent=o;t.classList.remove("w")}},3000);return}
  fn()}
function redraw(){if(editing===null&&ecat===null)draw()}   /* background refresh never wipes a form the owner is typing in */
function changed(){persist();plug();draw();sync()}
function openMenu(){
  if(!isOwner()){try{if(typeof snack==="function")snack("Only the owner can manage the sale menu.")}catch(x){}return}
  if(ov){ov.remove();ov=null}
  ov=document.createElement("div");ov.className="cm-ov";document.body.appendChild(ov);editing=null;ecat=null;draw();
  ov.addEventListener("click",function(e){
    var t=e.target.closest("button");if(!t||!isOwner())return;var d=t.dataset;
    if(d.x){closeMenu();return}
    if(d.tab){tab=d.tab;draw();return}
    if(d.add){editing=false;draw();return}
    if(d.ed){editing=d.ed;draw();return}
    if(d.edb){editing="def:"+d.edb;draw();return}
    if(d.x2){editing=null;ecat=null;draw();return}
    if(d.addc){ecat=false;draw();return}
    if(d.edc){ecat=d.edc;draw();return}
    if(d.edg){ecat="g:"+d.edg;draw();return}
    if(d.dl){arm(t,"Tap again to remove",function(){var it=st.items[d.dl];if(it){it.del=1;touch(it.id);changed()}});return}
    if(d.rm){arm(t,"Tap again to remove",function(){var k="i_"+d.rm,o=st.defs[k]||{};o.hide=1;st.defs[k]=o;touch("def_"+k);changed()});return}
    if(d.rs){var k="i_"+d.rs,o=st.defs[k]||{};o.hide=0;st.defs[k]=o;touch("def_"+k);changed();return}
    if(d.hg){var gk="g_"+d.hg,go=st.defs[gk]||{};go.hide=go.hide?0:1;st.defs[gk]=go;touch("def_"+gk);changed();return}
    if(d.dlc){arm(t,(+d.n?"Tap again \u00b7 "+d.n+" item"+(+d.n===1?"":"s")+" move to Other":"Tap again to delete"),function(){var c=st.cats[d.dlc];if(c){c.del=1;touch("cat_"+c.id);changed()}});return}
    if(d.sv)saveItem();
    if(d.svc)saveCat();
  });
  sync();
}
function closeMenu(){if(ov){ov.remove();ov=null}editing=null;ecat=null}
function saveItem(){
  var n=$("cmN").value.trim().replace(/\s+/g," "),d=$("cmD").value.trim().replace(/\s+/g," "),ps=$("cmP").value.trim(),p=Math.round(parseFloat(ps)*100)/100,ref=$("cmC").value;
  if(!n){msg("Enter the item name.");return}
  if(!ps||isNaN(p)||p<=0){msg("Enter a selling price above 0.");return}
  if(p>100000){msg("That price looks too high.");return}
  var isDef=editing&&editing.indexOf("def:")===0,eid=editing&&!isDef?editing:null;
  var dup=activeItems().some(function(it){return it.id!==eid&&lc(curRev(it).n)===lc(n)})||builtinItems().some(function(b){return!defHidden(b.k)&&lc(b.n)===lc(n)&&!(isDef&&"def:"+b.k===editing)});
  if(dup){msg("An item with that name already exists.");return}
  var it;
  if(eid){
    it=st.items[eid];var c=curRev(it);
    if(c.n!==n||Number(c.p)!==p){var r=0;it.revs.forEach(function(x){if(x.r>r)r=x.r});it.revs.push({r:r+1,n:n,d:d,p:p});it.cur=r+1}   /* new version: past sales keep their old name and price */
    else c.d=d;
    it.c=ref;
  }else{
    var id=uid();while(st.items[id]||st.cats[id])id=uid();
    it=st.items[id]={id:id,del:0,cur:1,c:ref,revs:[{r:1,n:n,d:d,p:p}]};
    if(isDef){it.src=editing.slice(4);var k="i_"+it.src,o=st.defs[k]||{};o.hide=1;st.defs[k]=o;touch("def_"+k)}   /* original stays (hidden) so old sales still resolve */
  }
  touch(it.id);editing=null;changed();
  try{if(typeof snack==="function")snack("Saved to the "+LBL+" sales menu",true)}catch(x){}
}
function saveCat(){
  var n=$("cmCN").value.trim().replace(/\s+/g," ");
  if(!n){msg("Enter the category name.");return}
  var self=ecat&&ecat.indexOf("g:")===0?"g"+ecat.slice(2):ecat;
  var all=activeCats().filter(function(c){return c.id!==self}).map(function(c){return c.n});
  if(!TAKO)for(var i=0;i<baseN();i++)if("g"+i!==self)all.push(gName(i));
  if(all.some(function(x){return lc(x)===lc(n)})){msg("A category with that name already exists.");return}
  if(ecat&&ecat.indexOf("g:")===0){var k="g_"+ecat.slice(2),o=st.defs[k]||{};o.n=(n===ORIG[+ecat.slice(2)])?"":n;st.defs[k]=o;touch("def_"+k)}
  else if(ecat){var c=st.cats[ecat];c.n=n;touch("cat_"+c.id)}
  else{var id=uid();while(st.cats[id]||st.items[id])id=uid();var mx=0;activeCats().forEach(function(c){if((c.o||0)>mx)mx=c.o||0});
    st.cats[id]={id:id,del:0,n:n,o:mx+1};touch("cat_"+id)}
  ecat=null;changed();
}

/* ---------- share between phones ---------- */
var busy=false,chan=null;
async function sync(){
  if(busy||!navigator.onLine)return;var sb=window.YONKE_SB,rd=window.YONKE_READY;if(!sb||!rd)return;
  busy=true;
  try{
    if(!(await rd())){busy=false;return}
    var ids=Object.keys(st.dirty),i,r;
    if(!isOwner())ids=[]                          /* employees never write the menu */
    for(i=0;i<ids.length;i++){var row=rowGet(ids[i]);if(!row){delete st.dirty[ids[i]];continue}
      r=await sb.rpc("cm_save",{b:B,i:ids[i],d:row});
      if(r.error){var m=r.error.message||"";note=/owner only/i.test(m)?"owner":/cm_save|schema cache|does not exist|could not find/i.test(m)?"setup":"err";break}
      delete st.dirty[ids[i]];note=""}
    r=await sb.from("custom_menu").select("id,data").eq("biz",B);
    if(r.error){if(/custom_menu|schema cache|does not exist/i.test(r.error.message||""))note="setup"}
    else{(r.data||[]).forEach(function(row){var a=row.data,rid=row.id;if(!a)return;
      var l=rowGet(rid);
      if(rid.indexOf("cat_")!==0&&rid.indexOf("def_")!==0&&(!a.revs||!a.revs.length))return;
      if(!l||(a.u||0)>(l.u||0)){if(!(l&&st.dirty[rid]))rowPut(rid,a)}});
      if(!Object.keys(st.dirty).length&&note!=="setup")note=""}
    persist();plug();redraw();live();
  }catch(e){}
  busy=false;
}
/* instant updates: employees' phones refresh the moment the owner saves */
function live(){
  if(chan||!window.YONKE_SB||!window.YONKE_SB.channel)return;
  try{chan=window.YONKE_SB.channel("cm_"+B).on("postgres_changes",{event:"*",schema:"public",table:"custom_menu",filter:"biz=eq."+B},function(){sync()}).subscribe()}catch(e){chan=null}
}
window.addEventListener("online",function(){setTimeout(sync,800);redraw()});
window.addEventListener("offline",redraw);
document.addEventListener("visibilitychange",function(){if(!document.hidden)sync()});
window.addEventListener("focus",function(){sync()});
setInterval(sync,15000);

/* ---------- entry points (Owner only) ---------- */
/* The manager is opened only from the Owner menu ("Customize sale menu"). Nothing is added to the employee screens. */
function back(){if(editing!==null||ecat!==null){editing=null;ecat=null;draw();return}closeMenu()}
window.CM={open:openMenu,close:closeMenu,biz:B,sync:sync,isOpen:function(){return!!ov},back:back};
function boot(){grabOrig();plug();setTimeout(sync,1500)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
