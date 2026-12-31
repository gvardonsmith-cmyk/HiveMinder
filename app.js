const KEY='hivemind-data', $=id=>document.getElementById(id);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const today=()=>new Date().toLocaleDateString('en-CA');
const nice=d=>d?new Date(d+'T12:00').toLocaleDateString('en-GB'):'';
const fresh={hives:[1,2,3].map(i=>({id:'h'+i,name:'Hive '+i,brood:i==1?'Double brood':'Single brood',notes:i==1?'':'Make double brood in spring',logs:[]})),
shop:[{id:'s1',item:'1lb jars',qty:'',from:''},{id:'s2',item:'½lb jars',qty:'',from:''}],costs:[]};
let S=fresh, tab='Hives', year=today().slice(0,4);
try{S=JSON.parse(localStorage.getItem(KEY))||fresh}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{alert('Could not save on this device.')}draw()}

const card=h=>`<div class="card">${h}</div>`;
const btn=(t,a,id='',c='')=>`<button type="button" class="${c}" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const views={
Hives:()=>`<h2>Your hives</h2>`+S.hives.filter(h=>h.apiary==S.current).map(h=>{const l=[...h.logs].sort((a,b)=>b.date.localeCompare(a.date));
 return card(`<div class="row"><div><b>${esc(h.name)}</b><small>${esc(h.brood)}</small></div>${btn('Edit','hive',h.id)}</div>
 <p>${esc(h.notes)}</p>${swarmTag(h)}${l.slice(0,3).map(x=>`<div class="row"><small>${summary(x)}</small>${btn('×','dellog',x.id)}</div>`).join('')}
 <p>${btn('Log inspection','log',h.id,'p')}</p>${btn('Photos','photos',h.id)}`)}).join('')+btn('Add hive','hive'),
Shop:()=>`<h2>Shopping list</h2>`+card(S.shop.map(s=>`<div class="row ${s.done?'done':''}"><input type="checkbox" data-a="tick" data-id="${esc(s.id)}" ${s.done?'checked':''} aria-label="Bought"><span style="flex:1">${esc(s.item)} ${esc(s.qty)}<small>${esc(s.from)}</small></span>${btn('×','delshop',s.id)}</div>`).join('')||'Nothing to buy.')+btn('Add item','shop','','p'),
Costs:()=>{const ys=[...new Set([today().slice(0,4),...S.costs.map(c=>c.date.slice(0,4))])].sort().reverse();
 const l=S.costs.filter(c=>c.date.startsWith(year)).sort((a,b)=>b.date.localeCompare(a.date));
 const sum={};l.forEach(c=>sum[c.cat]=(sum[c.cat]||0)+c.amt);
 const gbp=n=>'£'+n.toFixed(2);
 return `<h2>Annual costs</h2><select id="y" aria-label="Year">${ys.map(y=>`<option ${y==year?'selected':''}>${esc(y)}</option>`).join('')}</select>`
 +card(`<h2>${gbp(l.reduce((t,c)=>t+c.amt,0))}</h2>`+Object.entries(sum).map(([k,v])=>`<div class="row"><span>${esc(k)}</span><b>${gbp(v)}</b></div>`).join(''))
 +l.map(c=>card(`<div class="row"><div>${esc(c.item)}<small>${nice(c.date)} ${esc(c.from)}</small></div><b>${gbp(c.amt)}</b>${btn('×','delcost',c.id)}</div>`)).join('')+btn('Add cost','cost','','p')},
Backup:()=>`<h2>Backup</h2>`+card(`<p>Your records stay on this device. Export a copy now and then.</p>${btn('Export backup','export','','p')}<label>Restore a backup (replaces everything)<input type="file" id="imp" accept=".json"></label>`)
+card('<b>Install</b><p>iPhone: Share, then Add to Home Screen. Android: browser menu, then Install app.</p>')};
function draw(){$('v').innerHTML=views[tab]();$('n').innerHTML=Object.keys(views).map(t=>btn(t,'tab',t,t==tab?'on':'')).join('')}

const field=(n,label,v='',type='text',extra='')=>`<label>${label}<input name="${n}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const pick=(n,label,opts,v)=>`<label>${label}<select name="${n}">${opts.map(o=>`<option ${o==v?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
const suppliers=['','Simon the Beekeeper','Old Castle Farm','Other'];
let submit;
function open(title,body,fn){submit=fn;$('f').innerHTML=`<h2>${title}</h2>${body}<div class="row"><button value="x" formnovalidate>Cancel</button><button class="p" value="ok">Save</button></div>`;$('d').returnValue='';$('d').showModal()}
$('f').addEventListener('submit',e=>{if(e.submitter.value=='ok'){submit(Object.fromEntries(new FormData($('f'))));save()}});

const drop=(arr,id)=>{if(!confirm('Delete this entry?'))return;const i=arr.findIndex(x=>x.id==id);if(i>-1)arr.splice(i,1);save()};
const actions={
tab:id=>{tab=id;draw();scrollTo(0,0)},
hive:id=>{const h=S.hives.find(x=>x.id==id);open(h?'Edit hive':'Add hive',field('name','Name',h?.name,'text','required')+pick('brood','Setup',['Single brood','Double brood'],h?.brood)+field('notes','Notes',h?.notes),d=>h?Object.assign(h,d):S.hives.push({id:uid(),logs:[],...d}))},
log:id=>open('Log inspection',field('date','Date',today(),'date','required')+pick('queen','Queen or eggs seen',['yes','no','not checked'])+pick('stores','Stores',['good','low','feeding'])+field('note','Notes'),d=>S.hives.find(x=>x.id==id).logs.push({id:uid(),...d})),
dellog:id=>drop(S.hives.find(h=>h.logs.some(l=>l.id==id)).logs,id),
shop:()=>open('Add item',field('item','Item','','text','required')+field('qty','Quantity')+pick('from','Supplier',suppliers)+'<small>Equipment: premium rather than fir, flat packed.</small>',d=>S.shop.push({id:uid(),...d})),
delshop:id=>drop(S.shop,id),
tick:id=>{const s=S.shop.find(x=>x.id==id);s.done=!s.done;save()},
cost:()=>open('Add cost',field('item','What was it?','','text','required')+field('amt','Amount (£)','','number','required min="0" step="0.01" inputmode="decimal"')+field('date','Date',today(),'date','required')+pick('cat','Category',['Equipment','Jars and labels','Feed','Treatments','Membership and insurance','Other'])+pick('from','Supplier',suppliers),d=>{d.amt=+d.amt;S.costs.push({id:uid(),...d});year=d.date.slice(0,4)}),
delcost:id=>drop(S.costs,id),
export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`hiveminder-${today()}.json`;a.click()}};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t)actions[t.dataset.a](t.dataset.id)});
document.addEventListener('change',async e=>{if(e.target.id=='y'){year=e.target.value;draw()}
 if(e.target.id=='imp'){try{const d=JSON.parse(await e.target.files[0].text());if(![d.hives,d.shop,d.costs].every(Array.isArray))throw 0;if(confirm('Replace all records with this backup?')){S=d;save()}}catch{alert('That file is not a HiveMinder backup.')}}});

document.head.insertAdjacentHTML('beforeend','<style>fieldset{border:1px solid var(--line);border-radius:12px;margin:10px 0}fieldset label{display:inline-block;margin:6px 14px 6px 0;color:var(--ink)}fieldset label input{display:inline;width:auto;margin:0 6px 0 0}dialog{max-height:88vh}</style>');
const radios=(n,t,o)=>`<fieldset><legend>${t}</legend>${o.map(v=>`<label><input type="radio" name="${n}" value="${v}">${v}</label>`).join('')}</fieldset>`;
const num=(n,t)=>field(n,t,'','number','min="0" step="any" inputmode="decimal"');
const Q={queen:['Queen',['Seen','Not seen']],eggs:['Eggs',['Seen','Not seen']],qc:['Queen cells',['None','Play cups','Swarm','Supersedure']],room:['Enough room',['Yes','No']],health:['Health',['Good','Concern']],varroa:['Varroa',['None','Low','High']],temper:['Temperament',['Calm','Nervy','Aggressive']],feed:['Feed',['None','Syrup','Fondant']]};
const N={qcn:'Number of queen cells',brood:'Brood frames',stores:'Stores frames',mites:'Varroa count',feedn:'Feed amount (litres or kg)',supers:'Supers on hive'};
const KIT=['Super','Queen Excluder','Brood Box','Eke'];
let kit=[],rec=null;
const r=n=>radios(n,...Q[n]), q=n=>num(n,N[n]);
const showKit=()=>$('kl').innerHTML=kit.map((k,i)=>`<div class="row"><span>${esc(k)}</span>${btn('×','delkit',i)}</div>`).join('');
const locate=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>ok(p.coords),no,{timeout:10000}));
const set=(n,v)=>{const e=$('f').elements[n];if(e)e.value=v};
async function weather(h){const f=$('f').elements.weather;
 try{const g=h.lat?h:S.apiaries.find(a=>a.id==h.apiary)||{};
  const c=g.lat?{latitude:g.lat,longitude:g.lon}:await locate();
  const j=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=mph`)).json();
  const w=j.current,k=w.weather_code;
  const sky=k==0?'Clear':k<4?'Cloudy':k<50?'Fog':k<70?'Rain':k<80?'Snow':k<85?'Showers':k<95?'Snow showers':'Thunder';
  if(f.isConnected&&!f.value){f.value=`${sky}, wind ${Math.round(w.wind_speed_10m)} mph`;set('temp',w.temperature_2m)}
 }catch{if(f.isConnected)f.placeholder='Not available, type it in'}}
function heard(text){
 const words={zero:0,one:1,two:2,to:2,three:3,four:4,for:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
 const t=text.toLowerCase().replace(/\b(zero|one|two|to|three|four|for|five|six|seven|eight|nine|ten|eleven|twelve)\b/g,w=>words[w]);
 const say=(re,n,v)=>{if(re.test(t))set(n,v)};
 say(/queen (was )?seen|saw the queen/,'queen','Seen');say(/queen not seen|no queen(?! cell)|didn't see the queen/,'queen','Not seen');
 say(/eggs? seen|saw eggs/,'eggs','Seen');say(/no eggs|eggs? not seen/,'eggs','Not seen');
 say(/no queen cells/,'qc','None');say(/play cups?/,'qc','Play cups');say(/swarm cells?/,'qc','Swarm');say(/supersedure/,'qc','Supersedure');
 say(/(enough|plenty of) room/,'room','Yes');say(/no room|not enough room/,'room','No');
 say(/health(y| is)? ?good|healthy/,'health','Good');say(/health concern|disease/,'health','Concern');
 for(const v of ['None','Low','High'])say(new RegExp('varroa (is )?'+v.toLowerCase()),'varroa',v);
 for(const v of ['Calm','Nervy','Aggressive'])say(new RegExp(v.toLowerCase()),'temper',v);
 say(/syrup/,'feed','Syrup');say(/fondant/,'feed','Fondant');say(/no feed/,'feed','None');
 for(const [n,re] of [['qcn','queen cells'],['brood','brood(?! box)(?: frames?)?'],['stores','stores(?: frames?)?'],['mites','(?:mite|varroa) count'],['feedn','(?:syrup|fondant)'],['supers','supers']]){
  const m=t.match(new RegExp(re+' (?:is |of )?(\\d+(?:\\.\\d+)?)'))||t.match(new RegExp('(\\d+) (?:frames? of )?'+re));if(m)set(n,m[1])}
 for(const m of t.matchAll(/(added|removed) (?:a |an |1 )?(super|queen excluder|brood box|eke|eek)/g))kit.push((m[1]=='added'?'Added ':'Removed ')+KIT.find(k=>k.toLowerCase()==m[2].replace('eek','eke')));
 showKit();const c=$('f').elements.note;c.value=(c.value+' '+text).trim()}
function stopRec(){const x=rec;rec=null;x?.stop();const b=$('mic');if(b)b.textContent='Record by voice'}
function startRec(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return alert('Voice is not supported in this browser. Try Chrome.');
 const x=new R();rec=x;x.lang='en-GB';
 x.onresult=e=>heard(e.results[0][0].transcript);
 x.onerror=e=>{if(e.error!='no-speech'){alert('Voice stopped: '+e.error);stopRec()}};
 x.onend=()=>{if(rec===x)x.start()};x.start();$('mic').textContent='Stop recording'}
$('d').addEventListener('close',stopRec);
function inspect(id){const h=S.hives.find(x=>x.id==id);kit=[];
 open('Inspect '+esc(h.name),`<p><button type="button" id="mic" class="p" data-a="mic">Record by voice</button><small>Say things like "queen seen, brood 6, stores 3, added a super".</small></p>`
 +`<small>${esc(h.w3w||'No what3words location set')} · ${esc(h.brood)}</small>`
 +field('date','Date',today(),'date','required')+field('time','Time',new Date().toTimeString().slice(0,5),'time')+field('weather','Weather')+field('temp','Temperature °C','','number','step="any"')
 +r('queen')+r('eggs')+r('qc')+q('qcn')+q('brood')+q('stores')+r('room')+r('health')+r('varroa')+q('mites')+r('temper')+r('feed')+q('feedn')+q('supers')
 +`<fieldset><legend>Added or removed equipment</legend><select id="ke" aria-label="Equipment">${KIT.map(k=>`<option>${k}</option>`).join('')}</select> ${btn('Added','kit','Added')} ${btn('Removed','kit','Removed')}<div id="kl"></div></fieldset>`
 +'<label>Comments<textarea name="note" rows="4"></textarea></label>',
 d=>{h.logs.push({id:uid(),...d,kit:[...kit]})});
 weather(h)}
const summary=x=>[nice(x.date)+' '+(x.time||''),...Object.entries(Q).map(([n,[t]])=>x[n]&&`${t}: ${x[n]}`+(x[n+'_info']?` (${x[n+'_info']})`:'')),...Object.entries(N).map(([n,t])=>x[n]&&`${t}: ${x[n]}`),x.weather,x.temp&&x.temp+'°C',...(x.kit||[]),x.note].filter(Boolean).map(esc).join(' · ');
Object.assign(actions,{log:inspect,
 mic:()=>rec?stopRec():startRec(),
 kit:a=>{kit.push(a+' '+$('ke').value);showKit()},
 delkit:i=>{kit.splice(+i,1);showKit()},
 gps:async()=>{try{const c=await locate();set('lat',c.latitude);set('lon',c.longitude);$('gps').textContent='Location saved'}catch{alert('Could not get your location. Check Chrome has permission.')}},
 hive:id=>{const h=S.hives.find(x=>x.id==id);open(h?'Edit hive':'Add hive',field('name','Hive number or name',h?.name,'text','required')
  +field('w3w','what3words location',h?.w3w,'text','placeholder="///word.word.word"')+'<p><a href="https://what3words.com" target="_blank" rel="noopener">Find my three words</a></p>'
  +`<p><button type="button" id="gps" data-a="gps">Save GPS for weather</button></p><input type="hidden" name="lat" value="${esc(h?.lat)}"><input type="hidden" name="lon" value="${esc(h?.lon)}">`
  +pick('brood','Configuration',['Single brood','Double brood'],h?.brood)+field('qyear','Queen year',h?.qyear,'number')+field('qhist','Queen history',h?.qhist)+field('notes','Notes',h?.notes),
  d=>h?Object.assign(h,d):S.hives.push({id:uid(),logs:[],apiary:S.current,...d}))}});

document.head.insertAdjacentHTML('beforeend','<style>body{font-size:18px}button,input,select,textarea{min-height:48px}.card{padding:18px}.card button.p{width:100%}fieldset label{padding:6px 0}nav button{padding:10px 2px;font-size:15px}a{color:inherit;font-weight:600}.links a{display:block;padding:14px 0}dialog{width:96vw}</style>');
const place=()=>{S.apiaries??=[{id:'a1',name:'Home apiary'}];if(!S.apiaries.some(a=>a.id==S.current))S.current=S.apiaries[0].id;S.hives.forEach(h=>h.apiary??=S.apiaries[0].id);return S.apiaries.find(a=>a.id==S.current)};
const mapUrl=a=>/^https:\/\//.test(a.loc||'')?a.loc:/^(\/\/\/)?[^\s.]+\.[^\s.]+\.[^\s.]+$/.test(a.loc||'')?'https://what3words.com/'+encodeURIComponent(a.loc.replaceAll('/','')):a.lat?`https://www.google.com/maps?q=${+a.lat},${+a.lon}`:'';
const hivesView=views.Hives;
views.Hives=()=>{const a=place(),u=mapUrl(a);return card(`<label>Apiary<select id="ap">${S.apiaries.map(x=>`<option value="${esc(x.id)}" ${x.id==a.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${u?`<p><a href="${esc(u)}" target="_blank" rel="noopener">Open in maps</a></p>`:''}<div class="row">${btn('Edit apiary','apiary',a.id)}${btn('New apiary','apiary')}</div>`)+hivesView()};
views.Help=()=>{const i=S.inspector||{};return '<h2>Help and contacts</h2>'+card('<div class="links"><a href="https://www.bbka.org.uk" target="_blank" rel="noopener">British Beekeepers Association</a><a href="https://nationalbeeunit.com" target="_blank" rel="noopener">National Bee Unit (BeeBase)</a><a href="https://nationalbeeunit.com/contact-us" target="_blank" rel="noopener">Find your local bee inspector</a><a href="tel:03003030094">Call the National Bee Unit: 0300 303 0094</a></div>')
+card(`<b>Your bee inspector</b><p>${esc(i.name||'Not added yet')}</p>${i.phone?`<p><a href="tel:${esc(i.phone.replace(/[^\d+]/g,''))}">Call ${esc(i.phone)}</a></p>`:''}${btn('Edit inspector','inspector','','p')}`)};
Object.assign(actions,{
 inspector:()=>open('Your bee inspector',field('name','Name',S.inspector?.name)+field('phone','Phone',S.inspector?.phone,'tel'),d=>S.inspector=d),
 apiary:id=>{const a=S.apiaries.find(x=>x.id==id);open(a?'Edit apiary':'New apiary',field('name','Apiary name',a?.name,'text','required')+field('loc','what3words or Google Maps link',a?.loc)
  +'<p><a href="https://what3words.com" target="_blank" rel="noopener">what3words</a> · <a href="https://maps.google.com" target="_blank" rel="noopener">Google Maps</a></p>'
  +`<p><button type="button" id="gps" data-a="gps">I'm here: save GPS</button></p><input type="hidden" name="lat" value="${esc(a?.lat)}"><input type="hidden" name="lon" value="${esc(a?.lon)}">`,
  d=>{const m=d.loc.match(/(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/);if(m){d.lat=m[1];d.lon=m[2]}
   if(a)Object.assign(a,d);else{const n={id:uid(),...d};S.apiaries.push(n);S.current=n.id}})}});
document.addEventListener('change',e=>{if(e.target.id=='ap'){S.current=e.target.value;save()}});

document.head.insertAdjacentHTML('beforeend','<style>h1 img{width:44px;height:44px;border-radius:10px;vertical-align:-8px;margin-right:10px}svg.c{width:100%;height:90px}.thumbs img{width:100%;border-radius:12px;margin:6px 0}.warn{color:#a3311f;font-weight:700}</style>');
document.querySelector('h1').insertAdjacentHTML('afterbegin','<img src="icon-192.png" alt="">');
const byDate=l=>[...l].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
const latest=(h,k)=>byDate(h.logs).reverse().find(x=>x[k])?.[k];
function alerts(h){const a=[],l=byDate(h.logs).pop(),m=new Date().getMonth();
 if(latest(h,'health')=='Concern')a.push('Health concern');if(latest(h,'varroa')=='High')a.push('High varroa');
 const st=latest(h,'stores');if(st!==undefined&&+st<3)a.push('Low stores');
 if(['Swarm','Supersedure'].includes(latest(h,'qc')))a.push(latest(h,'qc')+' cells');
 if(l?.queen=='Not seen'&&l?.eggs=='Not seen')a.push('No queen or eggs seen');
 if(m>=3&&m<=7&&(!l||Date.now()-new Date(l.date)>14*864e5))a.push('Inspection due');return a}
function chart(h,k,t){const p=byDate(h.logs).filter(x=>x[k]!==''&&x[k]!=null).slice(-12);if(!p.length)return `<small>${t}: no readings yet</small>`;
 const max=Math.max(1,...p.map(x=>+x[k])),w=300/p.length;
 return `<small>${t}: latest ${+p.at(-1)[k]}, highest ${max}</small><svg class="c" viewBox="0 0 300 90" preserveAspectRatio="none" role="img" aria-label="${t} over time">${p.map((x,i)=>`<rect x="${i*w+2}" y="${88-80*x[k]/max}" width="${w-4}" height="${80*x[k]/max+2}" rx="3" fill="#e3a21a"/>`).join('')}</svg>`}
const avg=(hs,k)=>{const v=hs.map(h=>latest(h,k)).filter(x=>x!==undefined);return v.length?(v.reduce((a,b)=>a+ +b,0)/v.length).toFixed(1):'none yet'};
const analysis=()=>{place();return '<h2>Analysis</h2>'+S.apiaries.map(a=>{const hs=S.hives.filter(h=>h.apiary==a.id);
 return `<h2>${esc(a.name)}</h2>`+card(`${hs.length} hives, ${hs.reduce((n,h)=>n+h.logs.length,0)} inspections<small>Average brood frames: ${avg(hs,'brood')}. Average stores frames: ${avg(hs,'stores')}. Hives needing attention: ${hs.filter(h=>alerts(h).length).length}.</small>`)
 +hs.map(h=>{const last=byDate(h.logs).pop(),seen=byDate(h.logs).reverse().find(x=>x.queen=='Seen'||x.eggs=='Seen');
 return card(`<b>${esc(h.name)}</b><p class="${alerts(h).length?'warn':''}">${esc(alerts(h).join(', ')||'No warnings')}</p><small>Last inspected: ${last?nice(last.date):'never'}. Queen or eggs last seen: ${seen?nice(seen.date):'not recorded'}.</small><small>Health: ${esc(latest(h,'health')||'not recorded')}. Varroa: ${esc(latest(h,'varroa')||'not recorded')}. Temperament: ${esc(latest(h,'temper')||'not recorded')}.</small>${chart(h,'brood','Brood frames')}${chart(h,'stores','Stores frames')}${chart(h,'mitesday','Daily mite drop')}`)}).join('')}).join('')+btn('Download Excel file','xlsx','','p')};
const help=views.Help,backup=views.Backup,hv=views.Hives,shop=views.Shop,costs=views.Costs;
Object.keys(views).forEach(k=>delete views[k]);
Object.assign(views,{Home:()=>{place();return '<h2>Apiaries</h2>'+S.apiaries.map(a=>{const hs=S.hives.filter(h=>h.apiary==a.id),n=hs.filter(h=>alerts(h).length).length;
 return card(`<b>${esc(a.name)}</b><small>${hs.length} hives${n?`, ${n} need attention`:''}</small><p class="row">${btn('Open','go',a.id,'p')}</p><div class="row">${btn('Edit','apiary',a.id)}${btn('Delete','delap',a.id)}</div>`)}).join('')+btn('Add apiary','apiary','','p')
 +help().replace('Help and contacts','Useful links')+'<h2>Analysis</h2>'+card(btn('See charts and hive health','tab','Analysis','p'))+backup()},Hives:hv,Analysis:analysis,Shop:shop,Costs:costs});
tab='Home';
let pics=[];
const shrink=async f=>{const b=await createImageBitmap(f),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.8))};
const db=()=>new Promise((ok,no)=>{const q=indexedDB.open('hiveminder',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const store=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('photos',mode),q=fn(t.objectStore('photos'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
function reveal(){$('f').querySelectorAll('fieldset input[type=radio]:checked').forEach(i=>{const fs=i.closest('fieldset');if(!fs.querySelector('textarea'))fs.insertAdjacentHTML('beforeend',`<textarea name="${i.name}_info" rows="2" style="width:100%" placeholder="More information" aria-label="More information"></textarea>`)})}
const heard0=heard;heard=t=>{heard0(t);reveal()};
const log0=actions.log;
Object.assign(actions,{
 log:id=>{log0(id);pics=[];$('f').lastElementChild.insertAdjacentHTML('beforebegin','<label>Take photos<input type="file" id="ph" accept="image/*" capture="environment"></label><small id="pc"></small>');
  const f=submit;submit=d=>{delete d.photos;f(d);const log=S.hives.find(h=>h.id==id).logs.at(-1),mine=pics;log.photos=mine.map(()=>uid());
   mine.forEach(async(p,i)=>{try{const blob=await p;await store('readwrite',s=>s.put(blob,log.photos[i]))}catch{alert('A photo could not be saved.')}})}},
 photos:async id=>{const h=S.hives.find(x=>x.id==id);let out='';for(const l of byDate(h.logs).reverse())for(const p of l.photos||[]){const b=await store('readonly',s=>s.get(p));if(b)out+=`<small>${nice(l.date)}</small><img src="${URL.createObjectURL(b)}" alt="Hive photo">`}
  open(esc(h.name)+' photos',`<div class="thumbs">${out||'No photos yet. Take them during an inspection.'}</div>`,()=>{})},
 go:id=>{S.current=id;tab='Hives';save();scrollTo(0,0)},
 delap:id=>{if(S.apiaries.length<2)return alert('Add another apiary before deleting this one.');const to=S.apiaries.find(a=>a.id!=id);
  if(!confirm(`Delete this apiary? Any hives in it move to ${to.name}.`))return;S.hives.forEach(h=>{if(h.apiary==id)h.apiary=to.id});S.apiaries=S.apiaries.filter(a=>a.id!=id);save()},
 csv:()=>{const keys=['date','time','weather','temp',...Object.keys(Q).flatMap(k=>[k,k+'_info']),...Object.keys(N),'kit','note'];
  const cell=v=>{v=String(v??'');if(/^[=+@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
  const rows=[['apiary','hive',...keys],...S.hives.flatMap(h=>h.logs.map(l=>[S.apiaries.find(a=>a.id==h.apiary)?.name,h.name,...keys.map(k=>[].concat(l[k]??'').join('; '))]))];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\n')],{type:'text/csv'}));a.download=`hiveminder-inspections-${today()}.csv`;a.click()}});
document.addEventListener('change',e=>{if(e.target.type=='radio')reveal();if(e.target.id=='ph'){for(const f of e.target.files)pics.push(shrink(f));e.target.value='';$('pc').textContent=pics.length+' photo(s) ready. Tap again to add more.'}});

Q.swarmed=['Swarmed since last visit',['Yes','No']];
function swarm(h){const l=byDate(h.logs),x=l.at(-1),m=new Date().getMonth()+1;
 if(!x||Date.now()-new Date(x.date)>21*864e5)return {c:'#8a8079',t:'No recent inspection',why:[]};
 let n=0;const why=[],add=(p,w)=>{n+=p;why.push(w)};
 const br=l.filter(i=>i.brood!==''&&i.brood!=null),b=br.at(-1),a=br.at(-2),cap=h.brood=='Double brood'?14:8;
 if(x.swarmed=='Yes')return {c:'#6b3fa0',t:'Swarmed: check the colony',why:['Recorded as swarmed']};
 if(x.qc=='Swarm')add(70,'Swarm queen cells seen');if(x.qc=='Play cups')add(20,'Play cups seen');
 if(x.room=='No')add(20,'Not enough room');
 if(b&&+b.brood>=cap)add(15,`Brood nest is full (${+b.brood} frames)`);
 if(a&&b.brood-a.brood>=2&&new Date(b.date)-new Date(a.date)<=21*864e5)add(15,`Brood growing fast (${+a.brood} to ${+b.brood} frames)`);
 if(h.qyear&&new Date().getFullYear()-h.qyear>=2)add(10,'Queen is 2 or more years old');
 if(l.slice(0,-1).some(i=>i.swarmed=='Yes'||i.qc=='Swarm')||/swarm/i.test(h.qhist||''))add(10,'Has swarmed or prepared to before');
 if(m>=4&&m<=7)add(15,'Swarming season');else if(x.qc!='Swarm')n=Math.round(n/2);
 return n>=60?{c:'#b3261e',t:'High swarm risk',why}:n>=30?{c:'#9a5b00',t:'Watch: swarm risk rising',why}:{c:'#2f6b34',t:'Low swarm risk',why}}
function swarmTag(h){const r=swarm(h);return `<div style="border-left:8px solid ${r.c};padding:4px 10px;margin:10px 0"><b style="color:${r.c}">${r.t}</b><small>${esc(r.why.join('. '))}</small>${btn('Swarm options','guide')}</div>`}
const pic=(stands,alt)=>`<svg viewBox="0 0 300 130" style="width:100%" role="img" aria-label="${alt}">${stands.map(([name,boxes],i)=>{const w=300/stands.length,x=i*w+8;return boxes.map((t,j)=>`<rect x="${x}" y="${82-j*30}" width="${w-16}" height="28" rx="4" fill="${/Super/.test(t)?'#f6d27a':'#e3a21a'}" stroke="#2e2620" stroke-width="2"/><text x="${x+w/2-8}" y="${101-j*30}" text-anchor="middle" font-size="11" fill="#2e2620">${t}</text>`).join('')+`<text x="${x+w/2-8}" y="125" text-anchor="middle" font-size="11" font-weight="bold" fill="currentColor">${name}</text>`}).join('')}</svg>`;
const G=[
['Prevent: give space (before queen cells)',[
 ['Inspect every 7 days from April to July. Look along frame edges and bottoms.',[['Your hive',['Brood box']]]],
 ['Add a super above a queen excluder before the bees run out of room.',[['Your hive',['Brood box','Super']]]],
 ['If the brood box is full, add a second brood box.',[['Your hive',['Brood box','Brood box','Super']]]]]],
['Artificial swarm (Pagden): queen cells seen',[
 ['Move the old hive at least 1 m to one side. Put an empty box with frames on the original spot.',[['Original spot',['New box']],['Moved aside',['Old brood']]]],
 ['Find the queen. Move her, on a frame with no queen cells, into the new box. Put the excluder and supers on it.',[['Original spot',['Queen','Super']],['Moved aside',['Cells + brood']]]],
 ['Flying bees return to the queen. In the old box keep one good queen cell.',[['Queen hive',['Queen','Super']],['New queen',['1 cell']]]],
 ['After 7 days, move the old box to the other side of the queen hive. Then leave it 3 to 4 weeks.',[['New queen',['1 cell']],['Queen hive',['Queen','Super']]]]]],
['Nucleus method: keep the old queen in a nuc',[
 ['Put the queen, 2 brood frames without queen cells, 2 food frames and extra shaken bees in a nuc.',[['Main hive',['Brood box','Super']],['Nuc',['Queen']]]],
 ['Close the nuc entrance loosely with grass and stand it well away.',[['Main hive',['Brood box','Super']],['Nuc',['Queen']]]],
 ['In the main hive keep one good open queen cell. After 7 days remove any new ones, then leave it alone.',[['Main hive',['1 cell','Super']],['Nuc',['Queen']]]]]],
['After a swarm has left',[
 ['If it is safe to reach, shake or brush the cluster into a box. Leave it nearby with a gap until evening.',[['Swarm box',['Swarm']]]],
 ['Hive the swarm in a box of foundation. Feed syrup after a day or two.',[['Swarm hive',['Swarm']]]],
 ['Check the parent hive. Keep one good queen cell to stop further swarms (casts).',[['Parent',['1 cell','Super']],['Swarm hive',['Swarm']]]],
 ['Wait about 3 to 4 weeks, then look for eggs from the new queen.',[['Parent',['New queen','Super']]]]]]];
Object.assign(actions,{guide:()=>{open('Swarm options','<small>Do not remove supersedure cells (often mid-frame) without checking: the colony may be replacing its queen.</small>'+G.map(([t,st])=>`<details class="card"><summary><b>${t}</b></summary>${st.map(([w,p],i)=>`<p>${i+1}. ${w}</p>${pic(p,w)}`).join('')}</details>`).join(''),()=>{});$('f').lastElementChild.innerHTML='<button class="p" value="x" formnovalidate>Close</button>'}});
const log1=actions.log;
actions.log=id=>{log1(id);$('f').querySelector('fieldset').insertAdjacentHTML('beforebegin',r('swarmed'))};
const an=views.Analysis;views.Analysis=()=>an()+'<h2>Swarm watch</h2>'+S.hives.map(h=>card(`<b>${esc(h.name)}</b>${swarmTag(h)}`)).join('');

document.head.insertAdjacentHTML('beforeend','<style>:root{--mute:#574b42}body{font-size:19px}small{font-size:16px}nav{padding-left:2px;padding-right:2px}nav button{font-size:14px;min-height:58px;padding:8px 0}input[type=radio],input[type=checkbox]{width:24px!important;height:24px;min-height:0;vertical-align:middle}fieldset label{display:inline-block;width:auto;padding:8px 0}.panel{border-left:5px solid var(--honey);padding-left:10px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.grid label{display:block;text-align:center;margin:0;font-size:16px}details summary{padding:10px 0;font-weight:700}</style>');
Q.qc=['Queen cells',['No','Yes']];Q.varroa=['Varroa',['N/A','Low','High','Yes']];Q.feed=['Feeding',['No','Yes']];
Object.assign(N,{qctype:'Queen cell type',diseases:'Diseases',feedtype:'Feed',feedn:'Amount fed',mitedays:'Days counted',mitesday:'Daily mite drop',mites:'Total mite count',supers:'Supers on hive'});
KIT.push('Rapid Feeder','Contact Feeder');
S.feeds??=['Granulated sugar','Invertbee syrup','Fondant'];
const DIS=['Varroa or deformed wings','American foulbrood (AFB)','European foulbrood (EFB)','Chalkbrood','Sacbrood','Nosema or dysentery','Chronic bee paralysis','Wax moth','Small hive beetle'];
const ticks=(n,list,type='checkbox')=>list.map(v=>`<label style="display:block"><input type="${type}" name="${n}" value="${esc(v)}"> ${esc(v)}</label>`).join('');
const panel=(n,v,h)=>`<div class="panel" data-for="${n}" data-val="${v}" hidden>${h}</div>`;
const supersOn=h=>{const v=latest(h,'supers');return v!==undefined?+v:Math.max(0,h.logs.flatMap(l=>l.kit||[]).reduce((n,k)=>n+(k=='Added Super'?1:k=='Removed Super'?-1:0),0))};
reveal=()=>{const f=$('f'),on=n=>f.querySelector(`[name="${n}"]:checked`)?.value;
 f.querySelectorAll('.panel').forEach(p=>p.hidden=on(p.dataset.for)!=p.dataset.val);
 f.querySelectorAll('fieldset input[type=radio]:checked').forEach(i=>{if(['qc','health','varroa','feed','feedtype','temper'].includes(i.name))return;const fs=i.closest('fieldset');if(!fs.querySelector('textarea'))fs.insertAdjacentHTML('beforeend',`<textarea name="${i.name}_info" rows="2" style="width:100%" placeholder="More information" aria-label="More information"></textarea>`)});
 const m=f.elements.mites,d=f.elements.mitedays;if(m&&$('md'))$('md').textContent=m.value&&+d.value>0?`Daily mite drop: ${(m.value/d.value).toFixed(1)}`:'Enter both to see the daily drop'};
const heard1=heard0;heard=t=>{heard1(t);const x=t.toLowerCase(),f=$('f'),tick=(n,v)=>{const e=[...f.querySelectorAll(`[name="${n}"]`)].find(i=>i.value==v);if(e)e.checked=true};
 if(/no queen cells/.test(x))tick('qc','No');else for(const [w,v] of [['swarm cell','Swarm'],['play cup','Play cups'],['supersedure','Supersedure']])if(x.includes(w)){tick('qc','Yes');tick('qct',v)}
 if(/no feed/.test(x))tick('feed','No');else if(/\b(fed|syrup|fondant)\b/.test(x))tick('feed','Yes');
 const a=x.match(/(?:temper|temperament|aggression) (?:is )?(10|[1-9])\b/),e=a&&[...f.querySelectorAll('[name=temper]')].find(i=>parseInt(i.value)==a[1]);if(e)e.checked=true;
 for(const k of ['Rapid Feeder','Contact Feeder'])for(const [w,l] of [['added','Added'],['removed','Removed']])if(new RegExp(w+' (a |the )?'+k.toLowerCase()).test(x))kit.push(l+' '+k);showKit();reveal()};
const scale=[10,9,8,7,6,5,4,3,2,1].map(n=>n+' '+['Severe','Hot','Touchy','Calm','Docile'][Math.ceil(n/2)-1]);
actions.log=id=>{const h=S.hives.find(x=>x.id==id);kit=[];pics=[];
 open('Inspect '+esc(h.name),`<p><button type="button" id="mic" class="p" data-a="mic">Record by voice</button></p>`
 +field('date','Date',today(),'date','required')+field('time','Time',new Date().toTimeString().slice(0,5),'time')+field('weather','Weather')+field('temp','Temperature °C','','number','step="any"')
 +r('swarmed')+r('queen')+r('eggs')+r('qc')+panel('qc','Yes',num('qcn','Number of queen cells')+'<fieldset><legend>Type</legend>'+ticks('qct',['Play cups','Supersedure','Swarm'])+'</fieldset>')
 +q('brood')+q('stores')+r('room')
 +r('health')+panel('health','Concern','<fieldset><legend>Tick all that apply</legend>'+ticks('dis',DIS)+'</fieldset><label>Details<textarea name="health_info" rows="3"></textarea></label><small class="warn">AFB, EFB or small hive beetle suspected? Tell the National Bee Unit straight away: 0300 303 0094.</small>')
 +r('varroa')+panel('varroa','Yes',num('mites','Total mite count')+num('mitedays','Number of days counted')+'<p id="md">Enter both to see the daily drop</p>')
 +'<fieldset><legend>Aggression (10 is docile, 1 is severe)</legend><div class="grid">'+scale.map(v=>`<label><input type="radio" name="temper" value="${v}"><br>${v}</label>`).join('')+'</div><small>10–9 stay on comb. 8–7 occasional head-butts. 6–5 running, a few stings. 4–3 follow you. 2–1 safety hazard.</small></fieldset>'
 +r('feed')+panel('feed','Yes','<fieldset><legend>What did you feed?</legend>'+ticks('feedtype',S.feeds,'radio')+'</fieldset>'+field('amt','Amount','','number','min="0" step="any"')+pick('unit','Unit',['g','kg','ml','litres']))
 +`<p><b>Supers on hive before this visit: ${supersOn(h)}</b></p>`+field('supers','Supers on hive now',supersOn(h),'number','min="0"')
 +`<fieldset><legend>Added or removed equipment</legend><select id="ke" aria-label="Equipment">${KIT.map(k=>`<option>${k}</option>`).join('')}</select> ${btn('Added','kit','Added')} ${btn('Removed','kit','Removed')}<div id="kl"></div></fieldset>`
 +'<label>Comments<textarea name="note" rows="4"></textarea></label><label>Take photos<input type="file" id="ph" accept="image/*" capture="environment"></label><small id="pc"></small>',
 d=>{const all=n=>[...$('f').querySelectorAll(`[name=${n}]:checked`)].map(e=>e.value),t=all('qct');
  if(d.qc=='Yes'){d.qctype=t;d.qc=['Swarm','Supersedure','Play cups'].find(v=>t.includes(v))||'Yes'}else delete d.qcn;
  if(d.health=='Concern')d.diseases=all('dis');else delete d.health_info;
  if(d.varroa=='Yes'&&d.mites&&+d.mitedays>0)d.mitesday=(d.mites/d.mitedays).toFixed(1);else{delete d.mites;delete d.mitedays}
  if(d.feed=='Yes'&&d.amt)d.feedn=d.amt+' '+d.unit;if(d.feed!='Yes')delete d.feedtype;
  delete d.qct;delete d.dis;delete d.amt;delete d.unit;delete d.photos;
  const mine=pics,log={id:uid(),...d,kit:[...kit],photos:mine.map(()=>uid())};h.logs.push(log);
  mine.forEach(async(p,i)=>{try{const b=await p;await store('readwrite',o=>o.put(b,log.photos[i]))}catch{alert('A photo could not be saved.')}})});
 weather(h)};
const bump=(k,n)=>{const e=$('f').elements.supers;if(k=='Super'&&e)e.value=Math.max(0,+e.value+n)};
actions.kit=a=>{const k=$('ke').value;kit.push(a+' '+k);bump(k,a=='Added'?1:-1);showKit()};
actions.delkit=i=>{const [k]=kit.splice(+i,1);bump(k.replace(/^\w+ /,''),k.startsWith('Added')?-1:1);showKit()};
actions.feeds=()=>open('Feed settings','<label>Your feeds, one per line<textarea name="list" rows="6">'+esc(S.feeds.join('\n'))+'</textarea></label>',d=>{S.feeds=d.list.split('\n').map(x=>x.trim()).filter(Boolean)});
const link=(t,u)=>`<p><a href="${u}" target="_blank" rel="noopener">${t} ›</a></p>`;
const BB='https://nationalbeeunit.com',GOV='https://www.gov.uk/guidance/honey-bees-protecting-them-from-pests-and-diseases';
const INFO=[['Varroa mite','Deformed wings, weak bees, patchy brood.','Count the mite drop and use an authorised treatment.'],['American foulbrood (notifiable)','Sunken, holed cappings; ropy larvae.','Call the National Bee Unit. Do not move or treat the colony.'],['European foulbrood (notifiable)','Twisted, discoloured open larvae.','Call the National Bee Unit. Do not move or treat the colony.'],['Chalkbrood','Hard white or grey mummified larvae.','Improve ventilation, replace affected comb, consider re-queening.'],['Sacbrood','Larvae like a fluid-filled sac.','Keep the colony strong; re-queen if it persists.'],['Nosema','Dysentery, slow spring build-up.','Change old comb and keep colonies strong.'],['Chronic bee paralysis','Trembling, hairless dark bees, dead bees outside.','Give space and ask your association for advice.'],['Wax moth','Webbing and tunnels in comb.','Keep colonies strong; store spare frames cold and airy.'],['Small hive beetle (notifiable)','Small dark beetles, slimy comb.','Call the National Bee Unit at once.']];
const resources=()=>{const i=S.inspector||{};return '<h2>Resources</h2>'
+card('<b class="warn">Asian hornet: report sightings at once</b>'+link('How to report and get the Asian Hornet Watch app','https://aphascience.blog.gov.uk/2023/09/06/hunting-for-the-asian-hornet')+link('BBKA Asian hornet hub','https://bbka.org.uk/asian-hornet')+link('Sightings map','https://www.bbka.org.uk/asian-hornet-incursion-map'))
+card('<b>My association</b>'+link('Petersfield Beekeepers','https://petersfieldbeekeepers.org.uk/'))
+card('<b>Official help</b>'+link('National Bee Unit and BeeBase',BB)+link('Find your bee inspector',BB+'/contact-us')+'<p><a href="tel:03003030094">Call 0300 303 0094</a></p>'+link('Pests and diseases guide',GOV)+link('Bee health and notifiable pests','https://www.gov.uk/bee-health')+link('BBKA','https://www.bbka.org.uk')+`<p>My inspector: ${esc(i.name||'not added')} ${esc(i.phone||'')}</p>`+btn('Edit inspector','inspector'))
+card('<b>Common diseases</b>'+INFO.map(([n,a,b])=>`<details><summary>${n}</summary><p>Signs: ${a}</p><p>Action: ${b}</p></details>`).join(''))+btn('Swarm options','guide','','p')};
actions.xlsx=async()=>{if(!window.XLSX)try{await new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';e.crossOrigin='anonymous';e.onload=ok;e.onerror=()=>{e.remove();no()};document.head.append(e)})}catch{return alert('Connect to the internet and try again.')}
 place();const ap=h=>S.apiaries.find(a=>a.id==h.apiary)?.name||'',hs=[...S.hives].sort((a,b)=>(ap(a)+a.name).localeCompare(ap(b)+b.name)),wb=XLSX.utils.book_new();
 const sheet=(name,rows)=>{if(rows.length<2)return;const w=XLSX.utils.aoa_to_sheet(rows);w['!cols']=rows[0].map(c=>({wch:Math.max(14,String(c).length+2)}));w['!autofilter']={ref:w['!ref']};XLSX.utils.book_append_sheet(wb,w,name)};
 const txt=v=>[].concat(v??'').join('; '),keys=[...new Set(['date','time','weather','temp','swarmed','queen','eggs','qc','qctype','qcn','brood','stores','room','health','diseases','health_info','varroa','mites','mitedays','mitesday','temper','feed','feedtype','feedn','supers','kit','note',...Object.keys(Q).map(k=>k+'_info')])];
 const names={date:'Date',time:'Time',weather:'Weather',temp:'Temp °C',kit:'Equipment changes',note:'Comments',health_info:'Health details'};
 sheet('Hive summary',[['Apiary','Hive','Setup','Queen year','Supers','Inspections','Last inspected','Swarm status','Warnings'],...hs.map(h=>[ap(h),h.name,h.brood,h.qyear||'',supersOn(h),h.logs.length,nice(byDate(h.logs).at(-1)?.date),swarm(h).t,alerts(h).join('; ')])]);
 sheet('Inspections',[['Apiary','Hive',...keys.map(k=>names[k]||Q[k]?.[0]||N[k]||(Q[k.replace('_info','')]?.[0]+' details'))],...hs.flatMap(h=>byDate(h.logs).map(l=>[ap(h),h.name,...keys.map(k=>txt(l[k]))]))]);
 sheet('Apiaries',[['Apiary','Location'],...S.apiaries.map(a=>[a.name,a.loc||''])]);
 sheet('Shopping',[['Item','Quantity','Supplier'],...S.shop.map(x=>[x.item,x.qty,x.from])]);
 sheet('Costs',[['Date','Item','Category','Supplier','Amount £'],...S.costs.map(c=>[c.date,c.item,c.cat,c.from,c.amt])]);
 XLSX.writeFile(wb,`HiveMinder-${today()}.xlsx`)};
document.addEventListener('input',e=>{if(['mites','mitedays'].includes(e.target.name))reveal()});
const an2=views.Analysis,hv2=views.Hives,home=()=>{place();return '<h2>My apiaries</h2>'+S.apiaries.map(a=>{const hs=S.hives.filter(h=>h.apiary==a.id);return card(`<b>${esc(a.name)}</b><small>${hs.length} hives</small><p>${btn('Open','go',a.id,'p')}</p><div class="row">${btn('Edit','apiary',a.id)}${btn('Delete','delap',a.id)}</div>`)}).join('')+btn('Add apiary','apiary','','p')+'<p>'+btn('Feed settings','feeds')+'</p>'};
Object.keys(views).forEach(k=>delete views[k]);
Object.assign(views,{Home:home,Hives:hv2,Analysis:an2,Resources:resources,Export:()=>'<h2>Export</h2>'+card('<p>All your records in an Excel file, with a separate tab for each type.</p>'+btn('Download Excel file','xlsx','','p'))+backup()});
draw();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
