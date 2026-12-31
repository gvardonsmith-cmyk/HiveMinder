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
Hives:()=>`<h2>Your hives</h2>`+S.hives.map(h=>{const l=[...h.logs].sort((a,b)=>b.date.localeCompare(a.date));
 return card(`<div class="row"><div><b>${esc(h.name)}</b><small>${esc(h.brood)}</small></div>${btn('Edit','hive',h.id)}</div>
 <p>${esc(h.notes)}</p>${l.slice(0,3).map(x=>`<div class="row"><small>${nice(x.date)}: queen or eggs ${esc(x.queen)}, stores ${esc(x.stores)}. ${esc(x.note)}</small>${btn('×','dellog',x.id)}</div>`).join('')}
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
draw();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
