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
 <p>${esc(h.notes)}</p>${l.slice(0,3).map(x=>`<div class="row"><small>${summary(x)}</small>${btn('×','dellog',x.id)}</div>`).join('')}
 <p>${btn('Log inspection','log',h.id,'p')}</p>`)}).join('')+btn('Add hive','hive'),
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
const summary=x=>[nice(x.date)+' '+(x.time||''),...Object.entries(Q).map(([n,[t]])=>x[n]&&`${t}: ${x[n]}`),...Object.entries(N).map(([n,t])=>x[n]&&`${t}: ${x[n]}`),x.weather,x.temp&&x.temp+'°C',...(x.kit||[]),x.note].filter(Boolean).map(esc).join(' · ');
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
draw();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
