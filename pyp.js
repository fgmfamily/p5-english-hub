/* pyp.js | P5 hub add-on: Past Year Papers (Guided, Standard, Exam).
   No questions or answers are in this file. A parent adds a "P5_paper_..." file once; it is kept on this device and in the
   private Supabase bucket "p5-papers" (folder pyp). Written answers are marked by the Edge Function "ai-mark".
   Loaded by index.html after online.js. */
(function(){'use strict';
const KEY='p5online-2026',ATT='p5_hub_pyp_att_v1_',IDX='p5_hub_pyp_idx_v1',AIFN='/functions/v1/ai-mark';
const MODES={guided:['🟢 Guided','Hints on every question','Check each answer and read why','No timer'],
 standard:['🟡 Standard','Hints only when you ask','Check one section at a time','Timer shows time used'],
 exam:['🔴 Exam','No hints, no checking','Countdown, submits by itself','Marks shown only at the end']};
let msg='',P=null,A=null,si=0,timer=null,sel=null,busy=false,syncing=null;
const owner=()=>sess?sess.uid:'local';
const E=s=>esc(s==null?'':s);
const atts=()=>jget(ATT+owner(),{});
function saveAtt(){if(!A)return;A.t=Date.now();const a=atts();a[A.id]=A;if(!lsSet(ATT+owner(),JSON.stringify(a)))alert('The browser storage is full. Your answer was not saved.')}
function page(h,wide){document.body.classList.remove('inapp');document.body.classList.toggle('pywide',!!wide);$('#app').innerHTML=h}

/* ---------- paper files ---------- */
function db(mode,fn){return new Promise((ok,bad)=>{const q=indexedDB.open('p5_hub_pyp',1);
 q.onupgradeneeded=()=>q.result.createObjectStore('p',{keyPath:'key'});q.onerror=()=>bad(q.error);
 q.onsuccess=()=>{const d=q.result,t=d.transaction('p',mode),r=fn(t.objectStore('p'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=t.onabort=()=>{d.close();bad(t.error)}}})}
function open_(file){const b=atob(file.data),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i)^KEY.charCodeAt(i%KEY.length);return JSON.parse(new TextDecoder().decode(u))}
const index=()=>jget(IDX+'_'+owner(),{});
async function store(file){if(!file||file.p5paper!==1||!/^[a-z0-9_]+$/i.test(file.id))throw new Error('Not a P5 past-paper file');
 const p=open_(file);await db('readwrite',s=>s.put({key:owner()+'/'+file.id,file}));const i=index();i[file.id]=p.title;lsSet(IDX+'_'+owner(),JSON.stringify(i))}
async function load(id){if(P&&P.id===id&&P.own===owner())return P;const r=await db('readonly',s=>s.get(owner()+'/'+id));if(!r)return null;P=open_(r.file);P.own=owner();return P}
window.pyAdd=async function(inp){const no=[];let n=0;for(const f of inp.files){try{const text=await f.text(),file=JSON.parse(text);await store(file);n++;
  if(pprOn()){try{await pprPut(sess.uid+'/pyp/paper_'+file.id+'.json',text,'application/json')}catch(e){no.push(f.name+': saved on this device, not in cloud ('+e.message+')')}}}
 catch(e){no.push(f.name+': '+e.message)}}msg='Added '+n+' paper(s). '+no.join(' ');list()};
function sync(){if(!pprOn())return Promise.resolve();if(syncing)return syncing;
 syncing=(async()=>{const root=sess.uid+'/pyp',names=await pprLs(root);
  for(const f of names){const m=f.match(/^paper_(\w+)\.json$/);if(m&&!index()[m[1]])await store(await (await pprGet(root+'/'+f)).json())}
  let remote={};if(names.includes('att.json'))remote=await (await pprGet(root+'/att.json')).json();
  const a=atts();Object.keys(remote).forEach(k=>{if(!a[k]||(remote[k].t||0)>(a[k].t||0))a[k]=remote[k]});lsSet(ATT+owner(),JSON.stringify(a));
  if(Object.keys(a).length&&JSON.stringify(a)!==JSON.stringify(remote))await pprPut(root+'/att.json',JSON.stringify(a),'application/json')})()
 .catch(e=>{msg='Cloud: '+e.message}).then(()=>{syncing=null});return syncing}

/* ---------- parent PIN (same PIN as the Print tab) ---------- */
let fails=0,lockT=0;
function parent(done){if(Date.now()<pinUntil)return done();if(Date.now()<lockT)return alert('Too many wrong tries. Wait 30 seconds.');
 const h=hub(),v=prompt(h.pin?'Parent PIN':'Create a 4-digit parent PIN');if(v===null)return;if(!/^\d{4}$/.test(v))return alert('Type 4 digits.');
 if(!h.pin){if(prompt('Type the new PIN again')!==v)return alert('The PINs do not match.');h.pin=pinHash(v);hubSave(h)}
 else if(h.pin!==pinHash(v)){if(++fails>=3){fails=0;lockT=Date.now()+30000}return alert('Wrong PIN.')}
 fails=0;pinUntil=Date.now()+5*60000;done()}

/* ---------- marking ---------- */
const norm=s=>String(s||'').toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').replace(/ ([,.])/g,'$1').trim().replace(/[.!]+$/,'');
const word=s=>norm(s).replace(/^["']+|["',]+$/g,'');
const units=()=>P.sections.flatMap(s=>s.qs.map(q=>({q,s})));
const inScope=()=>units().filter(x=>!A.only||x.s.id===A.only);
function blank(q){const v=A.v[q.id];if(q.k==='order')return !v||!v.some(x=>x);if(q.k==='pick2')return !v||!v.length;if(q.k==='tf')return !v||!v.c;if(q.k==='synth')return !norm(v)||norm(v)===norm(q.start);return !norm(v)}
/* returns {s,src} or null when the answer needs AI judgement */
function local(q){const v=A.v[q.id],R=s=>({s,src:'auto'});if(blank(q))return R(0);
 if(q.k==='mc'||q.k==='letter')return R(q.a.includes(v)?q.m:0);
 if(q.k==='order')return R(q.a.every((x,i)=>v[i]===x)?q.m:0);
 if(q.k==='pick2')return R(v.slice(0,2).filter(x=>q.a.includes(x)).length);
 if(q.k==='edit')return R(word(v)===q.a[0]?q.m:0);
 if(q.k==='phrase')return R(word(v)===q.a[0]?q.m:0);
 if(q.k==='word')return q.a.includes(word(v))?R(q.m):null;
 if(q.k==='emotion')return q.also.includes(word(v))?R(q.m):null;
 if(q.k==='synth')return norm(v)===norm(q.a[0])?R(q.m):null;
 if(q.k==='tf'){if(v.c!==q.tf||!norm(v.r))return R(0);return null}
 return null}
const plain=h=>{const d=document.createElement('div');d.innerHTML=String(h).replace(/<\/p>/g,'\n').replace(/\{(\d+)\}/g,'___($1)___');return d.textContent.trim()};
async function askAI(list){
 if(!pprOn())throw new Error('Sign in and connect to the internet to use AI marking.');
 const ctx={};list.forEach(x=>{if(x.s.passage&&x.s.type!=='mc')ctx[x.s.id]=plain(x.s.passage)});
 const items=list.map(({q,s})=>{const v=A.v[q.id];return{id:q.id,section:s.id,type:q.k,question:q.k==='word'?'Blank ('+q.n+') in the passage. One word only.':q.q,
  mustUse:q.k==='synth'?(q.start?'begin with: '+q.start:'include: '+q.end):'',model:q.a.join(' / '),points:q.points||'',max:q.m,
  answer:String(q.k==='tf'?v.c+'. Reason: '+v.r:v).slice(0,600)}});
 const r=await sb(AIFN,{method:'POST',body:JSON.stringify({context:ctx,items})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(r.status===404?'AI marking is not set up yet (see the AI setup guide).':(j.error||'AI marking failed ('+r.status+')'));
 return Array.isArray(j.results)?j.results:[]}
/* mark a list of units; written answers that cannot be judged stay "pending" */
async function markList(list){const need=[];
 list.forEach(x=>{const old=A.res[x.q.id];if(old&&old.src!=='wait')return;const r=local(x.q);if(r)A.res[x.q.id]=r;else{A.res[x.q.id]={s:0,src:'wait'};need.push(x)}});
 saveAtt();if(!need.length)return'';
 try{const out=await askAI(need);need.forEach(({q})=>{const o=out.find(z=>String(z.id)===q.id);if(!o||!Number.isFinite(+o.score))return;
   A.res[q.id]={s:Math.max(0,Math.min(q.m,Math.round(+o.score))),src:'ai',fb:String(o.feedback||'').slice(0,600),tip:String(o.tip||'').slice(0,400)}});saveAtt();return''}
 catch(e){return e.message==='offline'?'No internet. Written answers are waiting for AI marking.':e.message}}
function totals(list){let s=0,o=0,w=0;list.forEach(({q})=>{const r=A.res[q.id];o+=q.m;if(r){if(r.src==='wait')w+=q.m;else s+=r.s}});return{s,o,w}}
const BANDS=[[90,1],[85,2],[80,3],[75,4],[65,5],[45,6],[20,7],[0,8]];
const al=(s,o)=>BANDS.find(b=>s*100/o>=b[0])[1];
const pct=(s,o)=>Math.floor(s*1000/o)/10;
const rate=p=>p>=75?['g','🟢 Strong']:(p>=50?['a','🟡 Practise']:['r','🔴 Weak']);

/* ---------- screens: list and paper home ---------- */
const head=(back,t)=>'<a class="link" href="'+back+'">← Back</a><h1>'+t+'</h1>';
function list(){clearInterval(timer);const i=index(),ids=Object.keys(i);
 page(head('#','📝 Past Year Papers')+(msg?'<div class="msg b">'+E(msg)+'</div>':'')+
 (ids.length?ids.map(id=>'<a class="prow" href="#/pyp/'+id+'"><span><b>'+E(i[id])+'</b><small>'+best(id)+'</small></span><span class="chip ok">Open</span></a>').join(''):'<div class="card"><p>No papers on this device yet.</p></div>')+
 '<div class="card"><h2>👪 Parent: add a paper</h2><ul><li>Choose a file whose name starts with P5_paper_</li><li>Only needed once when you are signed in</li></ul><label class="btn alt" style="text-align:center">Add paper file<input type="file" accept=".json" multiple style="display:none" onchange="pyAdd(this)"></label></div>')}
const mineAtt=id=>Object.values(atts()).filter(x=>x.p===id&&!x.del).sort((a,b)=>b.start-a.start);
function best(id){const d=mineAtt(id).filter(x=>x.done&&!x.only&&x.o);if(!d.length)return'Not completed yet';const l=d[0];return'Last: '+l.s+'/'+l.o+' · AL'+al(l.s,l.o)+(l.w?' (provisional)':'')+' · '+MODES[l.mode][0]}
function home(){clearInterval(timer);const all=mineAtt(P.id),open=all.filter(x=>!x.done),done=all.filter(x=>x.done),full=done.filter(x=>!x.only).reverse();
 let h=head('#/pyp',E(P.title))+(msg?'<div class="msg y">'+E(msg)+'</div>':'')+'<div class="card"><ul><li>Total: 90 marks</li><li>Time in Exam mode: 1 hour 50 minutes</li></ul></div>';
 open.forEach(x=>h+='<div class="card"><h2>⏸ Not finished: '+MODES[x.mode][0]+(x.only?' · '+E(secName(x.only)):'')+'</h2><div class="row"><a class="btn go" href="#/pyp/'+P.id+'/go/'+x.id+'">Continue</a><button class="btn alt" onclick="pyDrop(\''+x.id+'\')">Parent: delete</button></div></div>');
 h+='<div class="pymodes">'+Object.keys(MODES).map(m=>'<div class="card"><h2>'+MODES[m][0]+'</h2><ul>'+MODES[m].slice(1).map(t=>'<li>'+t+'</li>').join('')+'</ul><button class="btn go" onclick="pyStart(\''+m+'\')">Start '+m+'</button></div>').join('')+'</div>';
 if(full.length){h+='<div class="card"><h2>📈 My progress (whole paper)</h2><div class="pybars">'+full.slice(-10).map(x=>'<a href="#/pyp/'+P.id+'/res/'+x.id+'"><b>'+Math.round(x.s*100/x.o)+'%</b><i style="height:'+Math.max(4,x.s*100/x.o)+'px"></i><small>AL'+al(x.s,x.o)+(x.w?'*':'')+'<br>'+MODES[x.mode][0].slice(0,2)+' '+fmt(new Date(x.start)).slice(5)+'</small></a>').join('')+'</div><p class="mut">Tap a bar to see that result. * = provisional.</p></div>'}
 if(done.length)h+='<div class="card"><h2>Past results</h2>'+done.slice(0,12).map(x=>'<a class="prow" href="#/pyp/'+P.id+'/res/'+x.id+'"><span><b>'+MODES[x.mode][0]+(x.only?' practice · '+E(secName(x.only)):' · whole paper')+'</b><small>'+fmt(new Date(x.start))+'</small></span><span class="chip">'+x.s+'/'+x.o+'</span></a>').join('')+'</div>';
 page(h)}
const secName=id=>(P.sections.find(s=>s.id===id)||{}).name||id;
window.pyStart=function(mode,only){const now=Date.now();A={id:'a'+now.toString(36),p:P.id,mode,only:only||null,start:now,end:mode==='exam'?now+P.minutes*60000:0,v:{},res:{},hint:{},read:{},done:false,spent:0};saveAtt();si=0;sel=null;msg='';location.hash='#/pyp/'+P.id+'/go/'+A.id};
window.pyDrop=function(id){parent(()=>{const a=atts();a[id]={id,p:P.id,del:true,done:true,t:Date.now(),start:0};lsSet(ATT+owner(),JSON.stringify(a));sync();home()})};

/* ---------- answering ---------- */
const secs=()=>P.sections.filter(s=>!A.only||s.id===A.only);
const locked=q=>A.done||(A.res[q.id]&&A.res[q.id].src!=='wait')||!!A.res[q.id];
function resultBox(q){const r=A.res[q.id];if(!r)return'';
 if(r.src==='wait')return'<div class="pyfb a">⏳ Waiting for AI marking</div>';
 const c=r.s===q.m?'g':(r.s?'a':'r'),show=q.k==='mc'?'('+q.a[0]+') '+q.o[q.a[0]-1]:q.k==='letter'?q.a[0]+' = '+bankWord(q.a[0]):q.k==='tf'?q.tf+'. '+q.a[0]:q.k==='order'?q.a.join(', '):q.k==='pick2'?q.a.join(' and '):q.a[0];
 return'<div class="pyfb '+c+'"><b>'+(c==='g'?'✅':c==='a'?'🟠':'❌')+' '+r.s+' / '+q.m+(r.src==='ai'?' · marked by AI':r.src==='parent'?' · set by parent':'')+'</b><ul>'+
  (r.fb?'<li>'+E(r.fb)+'</li>':'')+(r.tip?'<li>💡 '+E(r.tip)+'</li>':'')+'<li>Answer: <b>'+E(show)+'</b></li><li>Why: '+E(q.why)+'</li></ul></div>'}
const bankWord=l=>{const s=P.sections.find(x=>x.bank),w=s&&s.bank.find(b=>b[0]===l);return w?w[1]:''};
function helpBtns(q){if(A.done||A.mode==='exam'||A.res[q.id])return'';
 return'<div class="pyhelp"><button class="pymini" onclick="pyHint(\''+q.id+'\')">💡 Hint</button>'+(A.mode==='guided'?'<button class="pymini ok" onclick="pyCheck(\''+q.id+'\')">✔ Check</button>':'')+'</div>'+(A.hint[q.id]?'<div class="pyfb h">💡 '+E(q.hint)+'</div>':'')}
function control(q){const v=A.v[q.id],dis=locked(q)?' disabled':'',id="'"+q.id+"'";
 if(q.k==='mc')return'<div class="pyopts">'+q.o.map((o,i)=>'<button class="pyopt'+(v===String(i+1)?' on':'')+'"'+dis+' onclick="pyPick('+id+',\''+(i+1)+'\')"><b>'+(i+1)+'</b>'+E(o)+'</button>').join('')+'</div>';
 if(q.k==='order')return'<div>'+q.items.map((t,i)=>'<label class="pyord"><select'+dis+' onchange="pyOrd('+id+','+i+',this.value)">'+['','1','2','3','4'].map(n=>'<option'+((v&&v[i]||'')===n?' selected':'')+'>'+n+'</option>').join('')+'</select><span>'+E(t)+'</span></label>').join('')+'</div>';
 if(q.k==='pick2')return'<div class="pychips">'+q.o.map(o=>'<button class="pyopt'+((v||[]).includes(o)?' on':'')+'"'+dis+' onclick="pyTwo('+id+',\''+o+'\')">'+o+'</button>').join('')+'</div>';
 if(q.k==='tf')return'<div class="pychips">'+['True','False'].map(o=>'<button class="pyopt'+(v&&v.c===o?' on':'')+'"'+dis+' onclick="pyTf('+id+',\''+o+'\')">'+o+'</button>').join('')+'</div><textarea rows="2" placeholder="Reason"'+dis+' oninput="pyReason('+id+',this.value)">'+E(v&&v.r)+'</textarea>';
 if(q.k==='synth')return'<div class="pyuse">Use: <b>'+(q.start?E(q.start)+' …':'… '+E(q.end)+' …')+'</b></div><textarea rows="3" spellcheck="false" autocapitalize="sentences"'+dis+' oninput="pyType('+id+',this.value)">'+E(v!==undefined?v:(q.start?q.start+' ':''))+'</textarea>';
 if(q.k==='text')return'<textarea rows="3" spellcheck="false" placeholder="Your answer"'+dis+' oninput="pyType('+id+',this.value)">'+E(v)+'</textarea>';
 return'<input class="pyin wide" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Your answer"'+dis+' value="'+E(v)+'" oninput="pyType('+id+',this.value)">'}
function inline(s,n){const q=s.qs.find(x=>x.id===n);if(!q)return'';const v=A.v[n]||'',r=A.res[n],c=r&&r.src!=='wait'?(r.s?' g':' r'):'';
 if(s.type==='bank')return'<button class="pyblank'+c+(sel===n?' on':'')+'"'+(locked(q)?' disabled':'')+' onclick="pySel(\''+n+'\')"><sup>'+n+'</sup> '+(v?E(v)+' · '+E(bankWord(v)):'&nbsp;')+'</button>';
 return'<span class="pyslot">'+(q.wrong?'<u>'+E(q.wrong)+'</u> ':'')+'<sup>'+n+'</sup><input class="pyin'+c+'" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"'+(locked(q)?' disabled':'')+' value="'+E(v)+'" oninput="pyType(\''+n+'\',this.value)"></span>'}
function need(s){return Math.min(90,Math.max(15,Math.round(plain(s.passage||'').split(/\s+/).length/6)))}
function work(){
 if(A.done){location.hash='#/pyp/'+P.id+'/res/'+A.id;return}
 if(A.end&&Date.now()>=A.end){finish(true);return}
 const list_=secs();si=Math.max(0,Math.min(si,list_.length-1));const s=list_[si],gate=A.mode!=='exam'&&s.passage&&!A.read[s.id];
 const old={};['pyL','pyR'].forEach(i=>{const e=document.getElementById(i);if(e)old[i]=e.scrollTop});const y=window.scrollY,same=document.getElementById('pyW')&&document.getElementById('pyW').dataset.s===s.id;
 let top='<div class="pytop"><a class="link" href="#/pyp/'+P.id+'">← Save and leave</a><b>'+MODES[A.mode][0]+'</b><span id="pyclock"></span></div><div class="pynav">'+list_.map((x,i)=>{const n=x.qs.filter(q=>!blank(q)).length;return'<button class="'+(i===si?'on':'')+(n===x.qs.length?' full':'')+'" onclick="pyGo('+i+')">'+E(x.name)+'<small>'+n+'/'+x.qs.length+'</small></button>'}).join('')+'</div>'+
  '<h2 class="pyh">'+E(s.name)+' <small>'+s.marks+' marks</small></h2><p class="pyins">'+E(s.instr)+'</p>'+(msg?'<div class="msg y">'+E(msg)+'</div>':'')+(A.mode==='guided'?'<div class="pyfb h">📘 '+E(s.lesson)+'</div>':'');
 let foot='<div class="pyfoot">'+(A.mode==='standard'&&s.qs.some(q=>!A.res[q.id])&&!gate?'<button class="btn go" onclick="pyCheckSec()">✔ Check this section</button>':'')+(si>0?'<button class="btn alt" onclick="pyGo('+(si-1)+')">◀ Previous</button>':'')+(si<list_.length-1?'<button class="btn" onclick="pyGo('+(si+1)+')">Next section ▶</button>':'')+'<button class="btn alt" onclick="pyFinish()">🏁 Finish and see marks</button></div>';
 const qcard=q=>'<div class="pyq"><div class="pyqh"><span class="pyno">'+E(q.n)+'</span><span>'+E(q.q)+' <small>['+q.m+'m]</small></span></div>'+control(q)+helpBtns(q)+resultBox(q)+'</div>';
 let body;
 if(gate)body='<div class="card pyread" id="pyL">'+s.passage.replace(/\{(\d+)\}/g,'<span class="pygap">____ ($1)</span>')+'</div><button class="btn go" id="pyready" disabled onclick="pyReady()">Read first…</button>';
 else if(s.type==='bank'||s.type==='edit'||s.type==='cloze'){
  const used=s.qs.map(q=>A.v[q.id]).filter(Boolean);
  const bank=s.bank?'<div class="pybank">'+s.bank.map(b=>'<button class="'+(used.includes(b[0])?'used':'')+'" onclick="pyWord(\''+b[0]+'\')"><b>'+b[0]+'</b> '+E(b[1])+'</button>').join('')+'<small>Tap a blank, then tap a word. Tap the same word again to remove it.</small></div>':'';
  const side=A.mode==='exam'?'':'<div class="pypane" id="pyR">'+s.qs.map(q=>'<div class="pyq slim"><div class="pyqh"><span class="pyno">'+q.n+'</span><span>'+E(A.v[q.id]?(s.bank?bankWord(A.v[q.id]):A.v[q.id]):'(blank)')+'</span></div>'+helpBtns(q)+resultBox(q)+'</div>').join('')+'</div>';
  body=bank+'<div class="'+(side?'pysplit':'')+'" ><div class="card pytext pypane" id="pyL">'+s.passage.replace(/\{(\d+)\}/g,(m,n)=>inline(s,n))+'</div>'+side+'</div>'}
 else if(s.passage)body='<div class="pysplit"><div class="card pytext pypane" id="pyL">'+s.passage+'</div><div class="pypane" id="pyR">'+s.qs.map(qcard).join('')+'</div></div>';
 else body='<div class="pylist">'+s.qs.map(qcard).join('')+'</div>';
 page('<div id="pyW" data-s="'+s.id+'">'+top+body+(gate?'':foot)+'</div>',true);
 if(same){Object.keys(old).forEach(i=>{const e=document.getElementById(i);if(e)e.scrollTop=old[i]});window.scrollTo(0,y)}else window.scrollTo(0,0);
 clearInterval(timer);let wait=gate?need(s):0,seen=false;
 const tick=()=>{const c=$('#pyclock');if(!c){clearInterval(timer);return}
  if(A.end){const left=Math.max(0,Math.round((A.end-Date.now())/1000));c.textContent='⏱ '+Math.floor(left/60)+':'+pad(left%60)+' left';c.className=left<600?'low':'';if(!left)finish(true)}
  else{A.spent++;if(A.mode==='standard')c.textContent='⏱ '+Math.floor(A.spent/60)+':'+pad(A.spent%60)}
  const b=$('#pyready');if(b){const p=$('#pyL');if(p.scrollTop+p.clientHeight>=p.scrollHeight-8&&p.getBoundingClientRect().bottom<=innerHeight+60)seen=true;if(wait>0)wait--;b.disabled=!(wait===0&&seen);b.textContent=wait?'Read first… '+wait+' s':(seen?'I have read it. Show the questions':'Scroll to the end of the text')}};
 if(A.end){const left=Math.max(0,Math.round((A.end-Date.now())/1000)),c=$('#pyclock');c.textContent='⏱ '+Math.floor(left/60)+':'+pad(left%60)+' left'}
 timer=setInterval(tick,1000)}
const q_=id=>units().find(x=>x.q.id===id);
const can=id=>A&&!A.done&&!A.res[id]&&!(A.end&&Date.now()>=A.end);
function set(id,v,redraw){if(!can(id))return;A.v[id]=v;saveAtt();if(redraw)work()}
window.pyType=(id,v)=>set(id,v.slice(0,600));
window.pyPick=(id,v)=>set(id,v,true);
window.pyOrd=(id,i,v)=>{const a=(A.v[id]||['','','','']).slice();a[i]=v;set(id,a,true)};
window.pyTwo=(id,o)=>{let a=(A.v[id]||[]).slice();a=a.includes(o)?a.filter(x=>x!==o):a.concat(o).slice(-2);set(id,a,true)};
window.pyTf=(id,c)=>set(id,Object.assign({r:''},A.v[id],{c}),true);
window.pyReason=(id,r)=>set(id,Object.assign({c:''},A.v[id],{r:r.slice(0,500)}));
window.pySel=id=>{sel=id;work()};
window.pyWord=l=>{const s=secs()[si];let id=sel&&s.qs.some(q=>q.id===sel)&&can(sel)?sel:null;if(!id){const q=s.qs.find(q=>can(q.id)&&!A.v[q.id]);id=q&&q.id}if(!id)return;
 if(A.v[id]===l){sel=id;return set(id,'',true)}
 s.qs.forEach(q=>{if(A.v[q.id]===l&&can(q.id))A.v[q.id]=''});A.v[id]=l;const nx=s.qs.find(q=>can(q.id)&&!A.v[q.id]);sel=nx?nx.id:null;saveAtt();work()};
window.pyGo=i=>{si=i;sel=null;msg='';work()};
window.pyReady=()=>{A.read[secs()[si].id]=1;saveAtt();work()};
window.pyHint=id=>{A.hint[id]=1;saveAtt();work()};
async function doMark(list){if(busy)return;busy=true;msg='';const at=A.id;if(list.some(x=>!local(x.q)))document.querySelectorAll('.pyfoot .btn,.pymini.ok').forEach(b=>{b.disabled=true;b.textContent='Marking…'});
 try{const err=await markList(list);msg=err}finally{busy=false}return A.id===at}
window.pyCheck=async id=>{const x=q_(id);if(blank(x.q))return alert('Answer it first.');if(await doMark([x])&&/\/go\//.test(location.hash))work()};
window.pyCheckSec=async()=>{const s=secs()[si],l=s.qs.map(q=>({q,s}));const n=l.filter(x=>blank(x.q)&&!A.res[x.q.id]).length;if(n&&!confirm(n+' question(s) are blank and will get 0. Check anyway?'))return;if(await doMark(l)&&/\/go\//.test(location.hash))work()};
window.pyFinish=()=>{if(busy)return;const n=inScope().filter(x=>blank(x.q)&&!A.res[x.q.id]).length;if(!confirm((n?n+' question(s) are blank. ':'')+'Finish now? You cannot change answers after this.'))return;finish()};
function keep(){const t=totals(inScope());A.s=t.s;A.o=t.o;A.w=t.w;saveAtt()}
async function finish(timeUp){if(A.done)return;clearInterval(timer);A.done=true;A.doneAt=Date.now();
 const l=inScope();l.forEach(x=>{if(!A.res[x.q.id]){const r=local(x.q);A.res[x.q.id]=r||{s:0,src:'wait'}}});keep();
 const at=A.id;msg=timeUp?'Time is up. Your paper was submitted.':'';
 page('<div class="card"><h2>⏳ Marking your paper…</h2><p>Keep this page open.</p></div>');
 const err=await markList(l);keep();sync();if(err)msg=err;const h='#/pyp/'+P.id+'/res/'+at;if(location.hash===h)result();else location.hash=h}

/* ---------- results ---------- */
function result(){clearInterval(timer);const l=inScope(),t=totals(l);let h=head('#/pyp/'+P.id,'📊 Results: '+MODES[A.mode][0]+(A.only?' practice':''))+(msg?'<div class="msg y">'+E(msg)+'</div>':'');
 const a=al(t.s,t.o),hints=Object.keys(A.hint).length;
 h+='<div class="card"><div class="row"><div class="stat"><b>'+t.s+'<small>/'+t.o+'</small></b><span>marks</span></div><div class="stat"><b>'+pct(t.s,t.o)+'%</b><span>score</span></div>'+(A.only?'':'<div class="stat"><b>AL'+a+'</b><span>'+(t.w?'provisional':'estimated')+'</span></div>')+'</div><ul>';
 if(!A.only){if(a>1){const th=BANDS.find(b=>b[1]===a-1)[0];h+='<li><b>'+(Math.ceil(th*t.o/100)-t.s)+' more mark(s)</b> to reach AL'+(a-1)+'</li>'}h+='<li>This AL is for this paper only. It is not a PSLE English grade.</li>'}
 if(A.mode!=='exam')h+='<li>Done with help ('+hints+' hint(s) used), so Exam mode may score lower</li>';
 h+='</ul>'+(t.w?'<div class="msg y">'+t.w+' mark(s) are still waiting for AI marking.</div><button class="btn go" onclick="pyRemark()">🤖 Mark with AI now</button>':'')+'</div>';
 const rows=secs().map(s=>{const x=totals(s.qs.map(q=>({q,s}))),prev=mineAtt(P.id).find(o=>o.done&&o.id!==A.id&&o.start<A.start&&!o.only&&o.parts&&o.parts[s.id]!==undefined);return{s,x,p:pct(x.s,x.o),prev:prev?prev.parts[s.id]:null}});
 if(A.done&&!t.w){const parts={};rows.forEach(r=>parts[r.s.id]=r.x.s);if(JSON.stringify(parts)!==JSON.stringify(A.parts)){A.parts=parts;keep()}}
 h+='<div class="card"><h2>Score for each part</h2><div class="pytbl"><table><tr><th>Part</th><th>Marks</th><th>%</th><th>Level</th><th>Last time</th></tr>'+rows.map(r=>{const k=r.x.w?['a','⏳ Waiting']:rate(r.p),d=r.prev===null||r.x.w?null:r.x.s-r.prev;return'<tr><td>'+E(r.s.name)+'</td><td><b>'+r.x.s+'/'+r.x.o+'</b>'+(r.x.w?' ⏳':'')+'</td><td>'+Math.round(r.p)+'</td><td class="'+k[0]+'">'+k[1]+'</td><td>'+(d===null?'–':(d>0?'⬆ +'+d:d<0?'⬇ '+d:'same'))+'</td></tr>'}).join('')+'</table></div></div>';
 const weak=rows.filter(r=>r.p<75&&!r.x.w).sort((p,q)=>p.p-q.p).slice(0,3);
 if(weak.length)h+='<div class="card"><h2>🎯 Work on these next</h2>'+weak.map(r=>'<div class="pyq"><b>'+E(r.s.name)+' · '+r.x.s+'/'+r.x.o+'</b><ul><li>'+E(r.s.lesson)+'</li></ul><button class="btn alt" onclick="pyStart(\'guided\',\''+r.s.id+'\')">Practise this part (Guided)</button></div>').join('')+'</div>';
 h+='<h2>Check every question</h2>'+secs().map(s=>'<details class="card"><summary><b>'+E(s.name)+'</b></summary>'+(s.passage?'<details><summary>Show the text</summary><div class="pytext">'+s.passage.replace(/\{(\d+)\}/g,'<span class="pygap">____ ($1)</span>')+'</div></details>':'')+s.qs.map(q=>{const v=A.v[q.id];const mineTxt=blank(q)?'(blank)':q.k==='mc'?'('+v+') '+q.o[v-1]:q.k==='letter'?v+' = '+bankWord(v):q.k==='tf'?v.c+'. '+v.r:Array.isArray(v)?v.join(', '):v;
  return'<div class="pyq"><div class="pyqh"><span class="pyno">'+E(q.n)+'</span><span>'+E(q.q||(q.wrong?'Correct the word: '+q.wrong:'Blank '+q.n))+'</span></div><div>Your answer: <b>'+E(mineTxt)+'</b></div>'+resultBox(q)+'<div class="pyhelp">'+Array.from({length:q.m+1},(_,i)=>'<button class="pymini" onclick="pySet(\''+q.id+'\','+i+')">Parent: give '+i+'</button>').join('')+'</div></div>'}).join('')+'</details>').join('');
 h+='<a class="btn go" href="#/pyp/'+P.id+'">Back to this paper</a>';const openD=[...document.querySelectorAll('#app details')].map(d=>d.open),y=window.scrollY,was=document.getElementById('pyRes');page('<div id="pyRes">'+h+'</div>');if(was){document.querySelectorAll('#app details').forEach((d,i)=>d.open=openD[i]);window.scrollTo(0,y)}else window.scrollTo(0,0)}
window.pySet=(id,n)=>parent(()=>{A.res[id]=Object.assign({},A.res[id],{s:n,src:'parent'});keep();sync();result()});
window.pyRemark=async()=>{if(busy)return;busy=true;msg='';const b=document.querySelector('#app .btn.go');if(b){b.disabled=true;b.textContent='Marking…'}try{msg=await markList(inScope());keep();sync()}finally{busy=false}result()};

/* ---------- plug into the hub without rewriting it ---------- */
const css=document.createElement('style');css.textContent=[
 'body.pywide #app{max-width:1200px;padding:10px}.pytop{display:flex;justify-content:space-between;align-items:center;gap:8px}#pyclock{font-weight:700}#pyclock.low{color:#c0392b}',
 '.pynav{display:flex;gap:6px;overflow-x:auto;padding:8px 0}.pynav button{flex:0 0 auto;border:2px solid #dbe2f1;background:#fff;color:#243154;border-radius:12px;padding:6px 10px;font:600 13px inherit;font-family:inherit}.pynav small{display:block;font-weight:400}.pynav button.full{background:#e8f7ee}.pynav button.on{border-color:#3b5bdb;background:#3b5bdb;color:#fff}',
 '.pyh{margin:4px 0}.pyh small{font-weight:400;opacity:.7}.pyins{margin:0 0 8px;color:#45537a}',
 '.pyq{background:#fff;color:#1d2745;border:1px solid #e2e7f3;border-radius:14px;padding:12px;margin:0 0 10px}.pyq.slim{padding:8px}.pyqh{display:flex;gap:10px;margin-bottom:8px;line-height:1.5}.pyno{flex:0 0 auto;min-width:30px;height:30px;border-radius:15px;background:#3b5bdb;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;padding:0 4px}',
 '.pyopts{display:grid;gap:6px}.pychips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.pyopt{display:flex;gap:10px;text-align:left;border:2px solid #dbe2f1;background:#fff;color:#1d2745;border-radius:10px;padding:10px 12px;font-size:16px;font-family:inherit}.pyopt.on{border-color:#3b5bdb;background:#eaf0ff;font-weight:700}',
 '.pyq textarea,.pyin{font:16px inherit;font-family:inherit;border:2px solid #c9d3ec;border-radius:10px;padding:8px;background:#fbfcff;color:#1d2745}.pyq textarea,.pyin.wide{width:100%;box-sizing:border-box}.pyin{width:9.5em;padding:4px 8px}.pyin.g,.pyblank.g{border-color:#2b8a3e;background:#e8f7ee}.pyin.r,.pyblank.r{border-color:#c92a2a;background:#fdecec}',
 '.pyslot{white-space:nowrap}.pyblank{border:2px dashed #7c8fc9;background:#f4f6ff;color:#1d2745;border-radius:8px;padding:3px 10px;margin:2px;min-width:6em;font:15px inherit;font-family:inherit}.pyblank.on{border-style:solid;border-color:#3b5bdb;box-shadow:0 0 0 3px #c5d2ff}',
 '.pybank{position:sticky;top:0;z-index:5;background:#243154;border-radius:12px;padding:8px;display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}.pybank button{border:0;border-radius:8px;padding:7px 10px;background:#fff;color:#1d2745;font:14px inherit;font-family:inherit}.pybank button.used{opacity:.35;text-decoration:line-through}.pybank small{color:#cfd8f5;width:100%}',
 '.pytext{line-height:2.1;font-size:16px;background:#fffdf7;color:#222}.pyread{max-height:55vh;overflow:auto;line-height:1.9;background:#fffdf7;color:#222}.pygap{white-space:nowrap}',
 '.pysplit{display:flex;gap:10px;align-items:flex-start}.pysplit>.pypane{flex:1;max-height:72vh;overflow:auto;margin:0}.pylist{max-width:760px}',
 '.pyln{text-indent:1.5em}.pypn{display:none}.pyl:not([data-n=""]):before{content:"line " attr(data-n);display:inline-block;text-indent:0;font:700 10px/1.4 sans-serif;background:#3b5bdb;color:#fff;border-radius:6px;padding:0 5px;margin-right:4px;vertical-align:2px}.pysrc{text-align:right;font-style:italic;font-size:13px}',
 '.pyposter{border:3px solid #3b5bdb;border-radius:18px;text-align:center;padding:10px;background:linear-gradient(#eef3ff,#fff);line-height:1.6}.pyposter h2{font-family:Georgia,serif;font-size:28px;margin:6px 0;letter-spacing:1px}.pyposter img{max-width:100%;mix-blend-mode:multiply}.pyprice{display:inline-block;border:2px solid #243154;border-radius:14px;padding:4px 18px;font-weight:700}',
 '.pyhelp{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.pymini{border:1px solid #c9d3ec;background:#fff;color:#243154;border-radius:20px;padding:5px 12px;font:13px inherit;font-family:inherit}.pymini.ok{background:#2b8a3e;color:#fff;border-color:#2b8a3e}',
 '.pyfb{border-radius:10px;padding:8px 10px;margin-top:8px;font-size:14px;line-height:1.5;color:#1d2745}.pyfb ul{margin:4px 0;padding-left:18px}.pyfb.g{background:#e8f7ee}.pyfb.a{background:#fff4e0}.pyfb.r{background:#fdecec}.pyfb.h{background:#eef3ff;margin-bottom:8px}',
 '.pyuse{margin-bottom:6px}.pyord{display:flex;gap:10px;align-items:center;margin:6px 0}.pyord select{font-size:18px;padding:4px}.pyfoot{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.pyfoot .btn{flex:1;min-width:150px}',
 '.pymodes{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}.pybars{display:flex;gap:10px;align-items:flex-end;overflow-x:auto}.pybars a{display:flex;flex-direction:column;align-items:center;text-decoration:none;color:inherit;min-width:56px;text-align:center}.pybars i{width:30px;background:#3b5bdb;border-radius:6px 6px 0 0}',
 '.pytbl{overflow-x:auto}.pytbl table{width:100%;border-collapse:collapse;font-size:14px}.pytbl td,.pytbl th{padding:7px 5px;border-bottom:1px solid #e2e7f3;text-align:left}.pytbl td.g{color:#2b8a3e}.pytbl td.a{color:#b26a00}.pytbl td.r{color:#c92a2a}',
 '@media(max-width:760px){.pysplit{flex-direction:column}.pysplit>.pypane{width:100%;box-sizing:border-box;max-height:42vh}.pybank button{padding:5px 7px;font-size:13px}.pybank small{display:none}}'].join('');
document.head.appendChild(css);
const card='<a class="prow" href="#/pyp"><span><b>📝 Past Year Papers</b><small>Guided, Standard and Exam, with scores and AL</small></span><span class="chip ok">Open</span></a>';
const oHome=homeView;homeView=function(){oHome();if(tab==='over'){const t=$('#app .tabs');if(t)t.insertAdjacentHTML('afterend',card)}};
const oRender=render;render=function(){if(view==='pyp'&&!(CLOUD&&!offlineOnly&&!sess))return;oRender()};
const oRoute=route;route=function(){clearInterval(timer);document.body.classList.remove('pywide');
 const m=location.hash.match(/^#\/pyp(?:\/(\w+)(?:\/(go|res)\/(\w+))?)?$/);
 if(!m||(CLOUD&&!offlineOnly&&!sess)||!booted)return oRoute();
 view='pyp';openId=null;
 (async()=>{const here=location.hash;try{
  if(!m[1]){list();await sync();if(location.hash===here)list();return}
  if(!await load(m[1])){await sync();if(!await load(m[1])){location.hash='#/pyp';return}}
  if(!m[2]){A=null;msg='';home();await sync();if(location.hash===here)home();return}
  const a=atts()[m[3]];if(!a||a.del){location.hash='#/pyp/'+m[1];return}
  if(!A||A.id!==a.id){A=a;si=0;sel=null}
  if(m[2]==='go'){msg='';work()}else if(!A.done){location.hash='#/pyp/'+P.id+'/go/'+A.id}else result()}
 catch(e){page(head('#','Past Year Papers')+'<div class="msg r">This screen could not open: '+E(e.message)+'</div>')}})()};
if(booted)route();
})();
