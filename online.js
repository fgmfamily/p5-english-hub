/* online.js | P5 hub add-on: answer the weekly and exam papers online.
   The questions are NOT in this file. A parent adds the "P5_online_pack" files once; they are kept on this device
   and in the private Supabase bucket "p5-papers". Loaded by index.html after its main script. */
(function(){'use strict';
const ATT='p5_hub_online_att_v1',IDX='p5_hub_online_idx_v1';
let msg='',tick=null,cur=null;
const owner=()=>sess?sess.uid:'';
function db(mode,fn){return new Promise((ok,bad)=>{const q=indexedDB.open('p5_hub_online',1);
 q.onupgradeneeded=()=>q.result.createObjectStore('p',{keyPath:'id'});q.onerror=()=>bad(q.error);
 q.onsuccess=()=>{const d=q.result,t=d.transaction('p',mode),r=fn(t.objectStore('p'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=t.onabort=()=>{d.close();bad(t.error)}}})}
const mine=x=>x&&(!x.own||x.own===owner());
const index=()=>{const i=jget(IDX,{});return i.own===owner()&&i.p?i.p:{}};
function setIndex(add){const p=Object.assign(index(),add);lsSet(IDX,JSON.stringify({own:owner(),p}))}
const attKey=()=>ATT+'_'+(owner()||'local');
const atts=()=>jget(attKey(),{});
const saveAtts=a=>{if(!lsSet(attKey(),JSON.stringify(a)))alert('The browser storage is full. This answer was not saved.')};

/* ---------- packs ---------- */
async function store(pack){if(!pack||pack.p5online!==1||!pack.papers)throw new Error('Not a P5 online pack');
 const add={};for(const id of Object.keys(pack.papers)){const p=pack.papers[id];await db('readwrite',s=>s.put({id,own:owner(),p}));add[id]={title:p.title,n:p.units.length,part:pack.part}}setIndex(add)}
window.olAdd=async function(inp){const files=[...inp.files];let ok=0;const no=[];msg='Adding… keep this page open';draw();
 for(const f of files){try{const text=await f.text(),pack=JSON.parse(text);await store(pack);ok++;
   if(pprOn()){try{await pprPut(sess.uid+'/online/part_'+(+pack.part)+'.json',text,'application/json')}catch(e){no.push(f.name+' (saved here, not in cloud: '+e.message+')')}}}
  catch(e){no.push(f.name+' ('+e.message+')')}}
 msg='Added '+ok+' pack file(s).'+(no.length?' Problems: '+no.join('; '):'');draw()};
async function pullPacks(){if(!pprOn())return;msg='Looking in your cloud…';draw();
 try{const names=await pprLs(sess.uid+'/online');let n=0;
  for(const f of names.filter(x=>/^part_\d+\.json$/.test(x))){msg='Downloading '+f+'…';draw();await store(await (await pprGet(sess.uid+'/online/'+f)).json());n++}
  msg=n?'Downloaded '+n+' pack file(s) from your cloud.':'No pack files in your cloud yet.'}
 catch(e){msg=e.message==='offline'?'No internet.':e.message}draw()}
window.olPull=pullPacks;
/* attempts: newest change per paper+part wins */
let syncing=null;
function sync(){if(!pprOn())return Promise.resolve();if(syncing)return syncing;
 syncing=(async()=>{const path=sess.uid+'/online/att.json',names=await pprLs(sess.uid+'/online');let remote={};
  if(names.includes('att.json'))remote=await (await pprGet(path)).json();
  const a=atts();Object.keys(remote).forEach(k=>{if(!a[k]||(remote[k].t||0)>(a[k].t||0))a[k]=remote[k]});saveAtts(a);
  if(Object.keys(a).length&&JSON.stringify(a)!==JSON.stringify(remote))await pprPut(path,JSON.stringify(a),'application/json')})()
 .catch(e=>{msg='Cloud: '+e.message}).then(()=>{syncing=null});return syncing}

/* ---------- parent PIN (same PIN as the Print tab) ---------- */
const parentOK=()=>Date.now()<pinUntil;
let pinDone=null,olFail=0,olLock=0;
function askPin(done){if(parentOK())return done();pinDone=done;const setup=!hub().pin;
 const box=document.createElement('div');box.id='olpin';box.className='olmod';
 box.innerHTML='<div class="card"><h2>🔒 '+(setup?'Create a parent PIN':'Parent PIN')+'</h2><ul><li>4 digits</li></ul><input type="password" id="olp1" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN">'+(setup?'<input type="password" id="olp2" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN again">':'')+'<div id="olpm" class="msg r" hidden></div><button class="btn" onclick="olPin()">OK</button><button class="btn alt" onclick="document.getElementById(\'olpin\').remove()">Cancel</button></div>';
 document.getElementById('app').appendChild(box)}
window.olPin=function(){const h=hub(),a=$('#olp1').value,m=$('#olpm'),say=t=>{m.hidden=false;m.textContent=t};
 if(Date.now()<olLock)return say('Too many wrong tries. Wait 30 seconds.');
 if(!/^\d{4}$/.test(a))return say('Type 4 digits.');
 if(!h.pin){if($('#olp2').value!==a)return say('The PINs do not match.');h.pin=pinHash(a);hubSave(h)}
 else if(h.pin!==pinHash(a)){if(++olFail>=3){olFail=0;olLock=Date.now()+30000}return say('Wrong PIN.')}
 olFail=0;pinUntil=Date.now()+5*60000;$('#olpin').remove();pinDone()};

/* ---------- marking ---------- */
function unscr(s){const K='p5online-2026',b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)^K.charCodeAt(i%K.length);return JSON.parse(new TextDecoder().decode(u))}
const base=s=>String(s).toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—−]/g,'-').replace(/\s+/g,' ').trim();
const loose=s=>base(s).replace(/[^a-z0-9+ -]/g,'').replace(/\s+/g,' ').trim();
/* returns 1 = right, 0 = wrong, -1 = a parent must decide */
function mark(it,v){const x=base(v);if(it.k==='write')return -1;
 if(it.k==='mc'||it.k==='punc')return it.a.some(a=>base(a)===x)?1:0;
 const end=s=>s.replace(/\s*\.$/,'');
 if(it.k==='open')return it.a.some(a=>end(base(a))===end(x))?1:-1;
 if(it.a.some(a=>base(a)===x||(loose(a)&&loose(a)===loose(v))))return 1;
 if(it.a.some(a=>/,|\.\.\.|…/.test(a)))return -1;
 return 0}
const total=r=>r.items.reduce((t,i)=>t+i.m,0);
const got=r=>r.items.reduce((t,i,n)=>t+(r.res[n]===1?i.m:0),0);
const waiting=r=>r.res.filter((x,n)=>x===-1&&r.items[n].m>0).length;
function paperScore(id){const x=index()[id],a=atts();if(!x)return null;let s=0,o=0,done=0,wait=0;
 for(let u=0;u<x.n;u++){const r=a[id+':'+u];if(r&&r.res){done++;s+=r.s;o+=r.o;wait+=r.w}}return{n:x.n,done,s,o,wait}}
function record(id){const p=paperScore(id);if(!p||p.done<p.n||p.wait||!p.o)return;const r=pprRec();r[id]={s:p.s,o:p.o,d:todayStr(),t:Date.now()};lsSet(PPR_REC,JSON.stringify(r));pprSync()}

/* ---------- screens ---------- */
const order=id=>id[0]==='w'?+id.slice(1):(id[0]==='m'?100:200)+ +id.slice(1);
const paint=h=>{document.body.classList.remove('inapp');$('#app').innerHTML=h};
function listView(){const x=index(),ids=Object.keys(x).sort((a,b)=>order(a)-order(b));
 let h='<button class="link" onclick="goHome()">← Home</button><h1>✍️ Answer papers online</h1>';
 if(msg)h+='<div class="msg b">'+esc(msg)+'</div>';
 if(!ids.length)h+='<div class="card"><h2>No questions added yet (parent)</h2><ul><li>Add the 3 pack files once</li></ul></div>';
 ids.forEach(id=>{const p=paperScore(id),c=p.done===0?['New','']:(p.done<p.n?[p.done+'/'+p.n+' parts','wait']:(p.wait?['Parent to check','wait']:[p.s+' / '+p.o,p.s/p.o>=.7?'ok':'wait']));
  h+='<a class="prow" href="#/online/'+id+'"><span><b>'+esc(x[id].title)+'</b><small>'+p.n+' parts</small></span><span class="chip '+c[1]+'">'+c[0]+'</span></a>'});
 h+='<div class="card"><h2>Parent</h2><label class="btn alt" style="text-align:center">➕ Add pack files<input type="file" accept=".json" multiple hidden onchange="olAdd(this)"></label>'+(pprOn()?'<button class="btn alt" onclick="olPull()">⬇ Get packs from my cloud</button>':'')+'</div>';paint(h)}
async function load(id){const f=await db('readonly',s=>s.get(id));return mine(f)?f.p:null}
async function partsView(id){const p=await load(id);if(location.hash!=='#/online/'+id)return;
 if(!p){msg='This paper is not on this device. A parent taps "Get packs from my cloud".';return listView()}
 const a=atts();let h='<a class="link" href="#/online">← All papers</a><h1>'+esc(p.title)+'</h1>';
 p.units.forEach((u,n)=>{const r=a[id+':'+n];h+='<a class="prow" href="#/online/'+id+'/'+n+'"><span><b>Part '+(n+1)+'</b><small>'+esc(u.sec)+'</small></span><span class="chip '+(r&&r.res?(r.w?'wait':'ok'):'')+'">'+(!r||!r.res?'New':(r.w?'Parent to check':(r.o?r.s+' / '+r.o:'Done')))+'</span></a>'});
 h+='<button class="btn alt" onclick="location.hash=\'#/paper/papers/'+id+'\'">📄 Original PDF (parent PIN)</button>';paint(h)}
const keyOf=()=>cur.id+':'+cur.n;
function field(it,n,v,off){const id='f'+n,d=off?' disabled':'';
 if(it.k==='mc')return '<div class="olmc">'+[1,2,3,4].map(i=>'<label><input type="radio" name="'+id+'" value="'+i+'"'+(v===String(i)?' checked':'')+d+'><span>('+i+')</span></label>').join('')+'</div>';
 if(it.k==='open'||it.k==='write')return '<textarea id="'+id+'" rows="'+(it.k==='write'?10:3)+'" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off"'+d+'>'+esc(v||'')+'</textarea>';
 return '<input type="text" id="'+id+'" value="'+esc(v||'')+'" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off"'+d+'>'}
const value=(it,n)=>it.k==='mc'?((document.querySelector('input[name=f'+n+']:checked')||{}).value||''):($('#f'+n).value.trim());
async function unitView(id,n){const p=await load(id);if(location.hash!=='#/online/'+id+'/'+n)return;if(!p||!p.units[n]){location.hash='#/online';return}
 cur={id,n,p,u:p.units[n]};const r=atts()[keyOf()];
 if(r&&r.res)return resultView();
 const read=r&&r.read;
 let h='<a class="link" href="#/online/'+id+'">← '+esc(p.title)+'</a><h1>Part '+(n+1)+'</h1><div class="mut">'+esc(cur.u.sec)+'</div><div class="olpg">'+cur.u.p.map(s=>'<img src="'+s+'" alt="question page">').join('')+'</div><div id="olend"></div>';
 h+=read?'<div id="olans"></div>':'<div class="card" id="olgate"><h2>📖 Read first</h2><ul><li>Read every page to the bottom</li><li>Answer boxes open after the reading time</li></ul><button class="btn" id="olgo" disabled>Reading…</button></div>';
 paint(h);window.scrollTo(0,0);
 if(read)return answers();
 let left=cur.u.r,seen=false;
 tick=setInterval(()=>{const b=$('#olgo'),e=$('#olend');if(!b||!e){clearInterval(tick);return}if(document.hidden)return;
  if(e.getBoundingClientRect().top<=window.innerHeight+40)seen=true;if(left>0)left--;
  const ready=left===0&&seen;b.disabled=!ready;b.textContent=ready?'I have read everything':(left?'Reading… '+left+' s':'Scroll to the bottom of the pages');},1000)
 $('#olgo').onclick=()=>{clearInterval(tick);const a=atts();a[keyOf()]={read:1,t:Date.now()};saveAtts(a);$('#olgate').outerHTML='<div id="olans"></div>';answers()}}
function answers(){const items=unscr(cur.u.key).items,d=(atts()[keyOf()]||{}).draft||[];
 $('#olans').innerHTML='<div class="card"><h2>✍️ Your answers</h2>'+items.map((it,i)=>'<div class="olq"><b>'+esc(it.l)+'</b>'+field(it,i,d[i])+'</div>').join('')+'<div id="olm" class="msg y" hidden></div><button class="btn" id="olsub">Submit and see answers</button></div>';
 const keep=()=>{const a=atts(),r=a[keyOf()];if(!r||r.res)return;r.draft=items.map(value);r.t=Date.now();saveAtts(a)};
 $('#olans').oninput=keep;$('#olans').onchange=keep;
 $('#olsub').onclick=()=>{const v=items.map(value),miss=[];
  items.forEach((it,i)=>{const t=v[i];if(!t||(it.k==='open'&&it.a[0].length>12&&t.length<3)||(it.k==='write'&&t.split(/\s+/).length<30))miss.push(it.l)});
  if(miss.length){const m=$('#olm');m.hidden=false;m.textContent='Not finished: '+miss.join(', ')+(items[0].k==='write'?' (write at least 30 words)':'');return}
  const res=items.map((it,i)=>mark(it,v[i])),rec={read:1,v,res,items:items.map(i=>({m:i.m})),d:todayStr(),t:Date.now(),try:1};
  rec.s=got(rec);rec.o=total(rec);rec.w=waiting(rec);const a=atts();a[keyOf()]=rec;saveAtts(a);record(cur.id);sync();resultView();window.scrollTo(0,0)}}
function resultView(){const r=atts()[keyOf()],k=unscr(cur.u.key),items=k.items,n=cur.n;
 let h='<a class="link" href="#/online/'+cur.id+'">← '+esc(cur.p.title)+'</a><h1>Part '+(n+1)+' results</h1><div class="card"><h2>'+(r.o?r.s+' / '+r.o:'Submitted')+'</h2>'+(r.w?'<div class="msg y">'+r.w+' answer(s) waiting for a parent to check</div>':'')+'</div><details class="card"><summary>Show the question pages</summary><div class="olpg">'+cur.u.p.map(s=>'<img src="'+s+'" alt="">').join('')+'</div></details><div class="card">';
 items.forEach((it,i)=>{const x=r.res[i];h+='<div class="olq"><b>'+(x===1?'✅':(x===0?'❌':'👪'))+' '+esc(it.l)+'</b><div>Yours: <span class="olv">'+esc(r.v[i])+'</span></div>'+(it.a.length?'<div class="ok">Answer: <span class="olv">'+esc(it.k==='mc'?'('+it.a[0]+')':it.a.join(' / '))+'</span></div>':'')+
  (it.m?'<div><button class="lk" onclick="olSet('+i+',1)">Parent: mark right</button> <button class="lk" onclick="olSet('+i+',0)">mark wrong</button></div>':'')+'</div>'});
 if(k.model)h+='<h2>Model answer</h2><div class="olpg"><img src="'+k.model+'" alt="model answer"></div>';
 h+='</div>'+(n+1<cur.p.units.length?'<a class="btn go" href="#/online/'+cur.id+'/'+(n+1)+'">Next part ▶</a>':'<a class="btn go" href="#/online">Back to all papers</a>')+'<button class="btn alt" onclick="olRetry()">Parent: allow another try</button>';paint(h)}
window.olSet=function(i,val){askPin(()=>{const a=atts(),r=a[keyOf()];r.res[i]=val;r.s=got(r);r.w=waiting(r);r.t=Date.now();saveAtts(a);record(cur.id);sync();const y=window.scrollY;resultView();window.scrollTo(0,y)})};
window.olRetry=function(){askPin(()=>{const a=atts();a[keyOf()]={read:0,t:Date.now(),try:2};saveAtts(a);sync();unitView(cur.id,cur.n)})};
function draw(){if(/^#\/online$/.test(location.hash))listView()}

/* ---------- plug into the hub without rewriting it ---------- */
const css=document.createElement('style');css.textContent='.olpg img{width:100%;display:block;border:1px solid #d9e1f2;border-radius:10px;margin:10px 0;background:#fff;-webkit-user-select:none;user-select:none}.olq{border-bottom:1px solid #e3e9f5;padding:10px 0}.olq input[type=text],.olq textarea,.olmod input{display:block;width:100%;font:inherit;font-size:17px;padding:11px;border:2px solid #d4ddf0;border-radius:10px;margin-top:6px}.olmc{display:flex;gap:8px;margin-top:6px}.olmc label{flex:1;text-align:center;border:2px solid #d4ddf0;border-radius:12px;padding:12px;font-weight:700}.olmc label:has(input:checked){border-color:#3a4fe0;background:#eef1ff}.olv{white-space:pre-wrap}.olmod{position:fixed;inset:0;background:rgba(10,20,60,.55);z-index:20;display:flex;align-items:center;justify-content:center;padding:16px}.olmod .card{max-width:360px;width:100%}';document.head.appendChild(css);
const card='<a class="prow" href="#/online"><span><b>✍️ Answer papers online</b><small>Weeks 1–52 and exam sets, marked in the app</small></span><span class="chip ok">Open</span></a>';
const oHome=homeView;homeView=function(){oHome();if(tab==='over'){const t=$('#app .tabs');if(t)t.insertAdjacentHTML('afterend',card)}};
const oPapers=papersView;papersView=async function(){await oPapers();if(view==='papers'){const t=$('#app .tabs');if(t&&!$('#app a[href="#/online"]'))t.insertAdjacentHTML('afterend',card)}};
const oPaper=paperView;paperView=function(back,id){if(parentOK())return oPaper(back,id);
 paint('<a class="link" href="#/papers">← Back to the list</a><div class="card"><h2>🔒 The original PDF shows answers</h2><button class="btn" id="olunl">Parent: open the PDF</button>'+(index()[id]?'<a class="btn go" href="#/online/'+esc(id)+'">✍️ Answer this paper online</a>':'')+'</div>');
 $('#olunl').onclick=()=>askPin(()=>oPaper(back,id))};
const oRender=render;render=function(){if(view==='online'&&!(CLOUD&&!offlineOnly&&!sess))return;oRender()};
const oRoute=route;route=function(){clearInterval(tick);
 const m=location.hash.match(/^#\/online(?:\/(\w+)(?:\/(\d+))?)?$/);
 if(!m||(CLOUD&&!offlineOnly&&!sess)||!booted)return oRoute();
 view='online';openId=null;
 if(!m[1]){listView();sync().then(()=>{if(location.hash==='#/online')listView()})}else if(m[2]===undefined)partsView(m[1]);else unitView(m[1],+m[2])};
if(booted)route();
})();
