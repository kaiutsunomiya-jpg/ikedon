const $=s=>document.querySelector(s);
const icons={home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 4h2"/>',wallet:'<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2"/><path d="M3 8h17a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a4 4 0 0 1 0-8h4M16 12h.01"/>',flight:'<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',esim:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4m-3 14h2M9 11a4 4 0 0 1 6 0m-5 2a2.8 2.8 0 0 1 4 0m-2 2h.01"/>',insurance:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',hotel:'<path d="M3 18v-8m18 8v-5a3 3 0 0 0-3-3h-6v6m-9 0h18M3 18v2m18-2v2"/><circle cx="7.5" cy="12.5" r="2.5"/>',ktx:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M12 3v7m-4 8-2 3m10-3 2 3M9 14h.01M15 14h.01"/>',chevron:'<path d="m9 18 6-6-6-6"/>',back:'<path d="m12 19-7-7 7-7M5 12h14"/>',edit:'<path d="m14 5 5 5M4 20l4-1 12-12a2 2 0 0 0-3-3L5 16l-1 4Z"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4 4L19 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',lock:'<rect x="5" y="11" width="14" height="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4m-4 4v3"/>',trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',receipt:'<path d="M5 3v18l3-2 4 2 4-2 3 2V3l-3 2-4-2-4 2-3-2Z"/><path d="M8 9h8m-8 4h8m-8 4h4"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',logout:'<path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h10"/>'};
const icon=(n,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[n]||icons.info}</svg>`;
const cats={flight:{name:'航空券',fields:['航空会社','便名','出発日時','出発空港・ターミナル','到着日時','到着空港・ターミナル','予約番号','座席・荷物','URL','メモ']},esim:{name:'eSIM',fields:['サービス名','プラン','利用期間','データ容量','APN','設定方法','URL','メモ']},insurance:{name:'保険情報',fields:['保険会社','保険名','証券番号','補償期間','補償内容','緊急連絡先','URL','メモ']},hotel:{name:'ホテル情報',fields:['ホテル名','住所','チェックイン','チェックアウト','予約番号','電話番号','URL','メモ']},ktx:{name:'慶州行きKTX',fields:['列車番号','出発日時','出発駅','到着日時','到着駅','号車・座席','予約番号','URL','メモ']}};
const blank=()=>({meta:{title:'韓国旅行',startDate:'',endDate:'',nights:0,days:0},overview:{},itinerary:{},expenses:{}});
let data=blank(), page='overview', detail=null, editing=false, draft=null, original=null, mode='loading', user=null, online=false, loaded=false, api=null, db=null, auth=null, unsub=null, connUnsub=null, busy=false, authEpoch=0, loadError='', toastTimer;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entries=v=>v&&typeof v==='object'?Object.entries(v).filter(([,x])=>x&&typeof x==='object'):[];
const uid=()=>crypto.randomUUID?crypto.randomUUID():`${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
let role=null, roleReady=false, roleUnsubs=[], roleValues={};
const canWrite=()=>role==='editor'&&roleReady&&mode==='ready'&&loaded&&!busy&&!!user;
const editBtn=(...args)=>role==='editor'&&roleReady?btn(...args):'<span></span>';
const dis=()=>canWrite()?'':'disabled';
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200)}
const btn=(action,ico,label,disabled=false)=>`<button class="icon-btn" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled?'disabled':''}>${icon(ico)}</button>`;
function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s}
function dateList(a,b){if(!validDate(a)||!validDate(b)||a>b)return [];const d=new Date(a+'T00:00:00Z'),end=new Date(b+'T00:00:00Z'),out=[];while(d<=end&&out.length<=366){out.push(d.toISOString().slice(0,10));d.setUTCDate(d.getUTCDate()+1)}return out.length>366?[]:out}
const fmtDate=s=>validDate(s)?s.replaceAll('-','/'):'';
const money=n=>'₩'+Number(n||0).toLocaleString('ja-JP');
function notice(){if(mode==='setup')return `<div class="notice warn">${icon('lock')} Firebase未接続・プレビュー</div>`;if(mode==='loading')return `<div class="notice">${icon('info')} 接続中…</div>`;if(mode==='error')return `<div class="notice warn">${icon('info')} ${esc(loadError||'接続できません')}</div>`;if(mode==='ready')return `<div class="notice ${online?'':'warn'}"><span class="sync-dot ${online&&loaded?'online':''}"></span>${loadError?esc(loadError):!loaded?'データ読込中…':pending.length?`未同期 ${pending.length}件${online?'・同期中':'・端末に保存'}`:online?'同期済み':(role==='viewer'?'オフライン・閲覧専用':'オフライン・閲覧／編集可')}</div>`;return ''}
function render({keepScroll=false}={}){
 const m=$('#main'), oldCal=$('.calendar-shell'), x=oldCal?.scrollLeft||0,y=oldCal?.scrollTop||0;
 const oldScroll=window.scrollY;
 m.className='';
 if(mode!=='ready'||!loaded||!roleReady){
  $('#header').innerHTML='';$('#nav').hidden=true;$('#nav').style.display='none';m.className='auth-page';
  const signIn=mode==='login', denied=mode==='ready'&&!!loadError;
  const status=mode==='setup'?'Firebase未設定':mode==='error'?(loadError||'接続できません'):denied?loadError:'接続中…';
  m.innerHTML=`<section class="login"><img class="login-photo" src="./icons/rabbit-192.png" alt="韓国旅行のアイコン"><div class="login-brand">KOREA · TRIP</div><h1>韓国旅行</h1>${signIn?`<form id="login-form"><label class="field-input">メールアドレス<input name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label class="field-input">パスワード<input name="password" type="password" autocomplete="current-password" required></label><div class="error" id="login-error" role="alert" aria-live="polite"></div><button class="primary" type="submit">ログイン</button></form>`:`<div class="auth-status" role="status">${esc(status)}</div>${denied?`<button class="primary" data-action="logout">${icon('logout')} ログアウト</button>`:mode==='error'||mode==='setup'?`<button class="secondary" data-action="reload">再読み込み</button>`:user?`<button class="secondary" data-action="logout">ログアウト</button>`:''}`}</section>`;return
 }
 $('#nav').hidden=false;$('#nav').style.display='';
 if(role!=='editor'&&page==='expenses'){page='overview';detail=null;closeDialog()}
 const tabs=[['overview','home','概要'],['itinerary','calendar','旅程'],...(role==='editor'?[['expenses','wallet','会計']]:[])];
 $('#nav').innerHTML=tabs.map(([p,i,n])=>`<button data-action="tab:${p}" ${p===page?'aria-current="page"':''}><span class="nav-icon">${icon(i)}</span>${n}</button>`).join('');
 if(page==='overview'&&detail){$('#header').innerHTML=`${btn('back','back','戻る')}<h1>${esc(cats[detail].name)}</h1>${editing?`<button class="plain-btn" type="submit" form="detail-form" ${dis()}>${icon('check')} 保存</button>`:editBtn('edit-detail','edit','編集',!canWrite())}`;m.innerHTML=editing?detailForm():detailView()}
 else if(page==='overview'){$('#header').innerHTML=`<div class="brand">KOREA<span> · </span>TRIP</div>${btn('settings','settings','設定')}`;m.innerHTML=overview()}
 else if(page==='itinerary'){$('#header').innerHTML=`<h1>旅程</h1>${btn('settings','settings','設定')}`;m.className='calendar-page';m.innerHTML=itinerary()}
 else{$('#header').innerHTML=`<h1>会計</h1>${editBtn('new-expense','plus','支出を追加',!canWrite())}`;m.innerHTML=expenses()}
 if(role==='viewer'){$('#header').insertAdjacentHTML('beforeend','<span class="role-tag">閲覧専用</span>');}
 if(keepScroll){window.scrollTo(0,oldScroll);const cal=$('.calendar-shell');if(cal){cal.scrollLeft=x;cal.scrollTop=y}}
 else window.scrollTo(0,0);
}
function overview(){const m=data.meta||{},dates=dateList(m.startDate,m.endDate);return `<section class="hero"><div class="small">TRIP OVERVIEW</div>${editBtn('edit-meta','edit','旅行概要を編集',!canWrite())}<h2>${esc(m.title||'韓国旅行')}</h2><div class="dates">${dates.length?`${fmtDate(m.startDate)} – ${fmtDate(m.endDate)}`:'日程未登録'}</div><div class="duration">${dates.length?`${dates.length-1}泊${dates.length}日`:'— 泊 — 日'}</div></section><div class="section-label">旅行情報</div><div class="menu">${Object.entries(cats).map(([k,c])=>{const n=entries(data.overview?.[k]).length;return `<button class="menu-item" data-action="detail:${k}"><span class="tile ${k}">${icon(k)}</span><span class="menu-label">${c.name}<span class="sub" style="display:block">${n?n+'件':'未登録'}</span></span>${icon('chevron','chev')}</button>`}).join('')}</div>${notice()}<div class="version">v14.0</div>`}
function valueHTML(v){const s=String(v??'');if(/^https?:\/\/[^\s]+$/i.test(s)){try{const u=new URL(s);if(['http:','https:'].includes(u.protocol))return `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${esc(s)}</a>`}catch{}}return esc(s)}
function detailView(){const rs=entries(data.overview?.[detail]);return `${rs.length?rs.map(([id,r],i)=>`<section class="panel"><h2>${esc(r.title||`${cats[detail].name} ${i+1}`)}</h2>${entries(r.fields).filter(([,f])=>String(f.value??'').trim()).map(([,f])=>`<div class="field"><div class="field-label">${esc(f.label)}</div><div class="field-value">${valueHTML(f.value)}</div></div>`).join('')||'<div class="notice">未入力</div>'}</section>`).join(''):`<div class="empty">${icon(detail)}まだ情報がありません。</div>`}${notice()}`}
function newRecord(){return {title:'',fields:Object.fromEntries(cats[detail].fields.map((label,i)=>['f'+i,{label,value:''}]))}}
function detailForm(){return `<form id="detail-form"><div class="row-between"><span class="section-label">登録情報</span><button type="button" class="plain-btn" data-action="cancel-edit">キャンセル</button></div>${entries(draft).map(([id,r],i)=>`<section class="edit-record" data-record="${esc(id)}"><div class="row-between"><h3>情報 ${i+1}</h3><button class="plain-btn danger" type="button" data-action="remove-record:${esc(id)}" aria-label="情報を削除">${icon('trash')}</button></div><label class="field-input">見出し<input data-title value="${esc(r.title)}" placeholder="例：往路・1泊目" maxlength="100"></label>${entries(r.fields).map(([fid,f])=>`<div class="custom-field" data-field="${esc(fid)}"><div><label class="field-input">項目名<input data-label value="${esc(f.label)}" maxlength="100" required></label><label class="field-input">内容<textarea data-value maxlength="12000" rows="2">${esc(f.value)}</textarea></label></div><button type="button" class="icon-btn danger" data-action="remove-field:${esc(id)}:${esc(fid)}" aria-label="項目を削除">${icon('trash')}</button></div>`).join('')}<button type="button" class="secondary" data-action="add-field:${esc(id)}">${icon('plus')} 項目追加</button></section>`).join('')}<button type="button" class="secondary" data-action="add-record">${icon('plus')} 情報を追加</button><div class="form-actions"><button class="primary" type="submit" ${dis()}>${icon('check')} 保存</button></div></form>${notice()}`}
function captureDraft(){if(!editing)return;for(const r of document.querySelectorAll('[data-record]')){const id=r.dataset.record;if(!draft[id])continue;draft[id].title=r.querySelector('[data-title]').value;for(const f of r.querySelectorAll('[data-field]')){draft[id].fields[f.dataset.field]={label:f.querySelector('[data-label]').value,value:f.querySelector('[data-value]').value}}}}
function mins(s){if(!/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(s||''))return NaN;const [h,m]=s.split(':').map(Number);return h*60+m}
const kindSet=new Set(['transport','food','sight','hotel','undecided']);
let calendarZoom=100;
function itinerary(){const ds=dateList(data.meta?.startDate,data.meta?.endDate);if(!ds.length)return `<div class="empty">${icon('calendar')}旅行日程を登録すると<br>タイムテーブルが表示されます。</div><div style="padding:0 18px">${role==='editor'?`<button class="secondary" data-action="edit-meta" ${dis()}>${icon('edit')} 日程を登録</button>`:''}${notice()}</div>`;
 const all=entries(data.itinerary),week=['日','月','火','水','木','金','土'];
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const headers=ds.map(d=>`<div class="day-header"><span class="day-num">${Number(d.slice(5,7))}/${Number(d.slice(8,10))}</span><span class="day-week">${week[new Date(d+'T00:00:00Z').getUTCDay()]}曜日</span></div>`).join('');
 const z=calendarZoom/100, hour=110*z, laneWidth=192*z;
 const axisWidth=Math.round(56*z), headerHeight=Math.round(57*z);
 const layouts=ds.map(d=>{
   const es=all.filter(([,e])=>e.date===d&&Number.isFinite(mins(e.start))&&Number.isFinite(mins(e.end))&&mins(e.end)>mins(e.start)&&mins(e.end)>360&&mins(e.start)<1440).map(([id,e])=>{
     const start=Math.max(360,mins(e.start)),end=Math.min(1440,mins(e.end));
     const lines=Math.max(2,Math.ceil(Array.from(e.title||'予定').length/10));
     return {id,e,start,end,minHeight:Math.max(62,28+lines*17+(e.place?15:0))};
   }).sort((a,b)=>a.start-b.start||b.end-a.end);
   // Only genuine time overlaps need separate lanes. Connected overlap groups
   // use their own lane count, so unrelated events occupy the full day width.
   let group=[],ends=[],groupEnd=-1,count=1;
   const finish=()=>{for(const item of group)item.count=ends.length;count=Math.max(count,ends.length);group=[];ends=[];groupEnd=-1;};
   for(const item of es){if(group.length&&item.start>=groupEnd)finish();let lane=ends.findIndex(end=>end<=item.start);if(lane<0)lane=ends.length;ends[lane]=item.end;item.lane=lane;group.push(item);groupEnd=Math.max(groupEnd,item.end);}
   if(group.length)finish();return {d,es,count};
 });
 // A shared, piecewise time axis expands only where short events need room.
 // Every date uses identical coordinates for the same time.
 const events=layouts.flatMap(l=>l.es), hours=Array.from({length:19},(_,i)=>360+i*60);
 const times=[...new Set([...hours,...events.flatMap(e=>[e.start,e.end])])].sort((a,b)=>a-b);
 const positions=new Map([[360,0]]), ending=new Map();
 for(const e of events){if(!ending.has(e.end))ending.set(e.end,[]);ending.get(e.end).push(e);}
 for(let i=1;i<times.length;i++){const t=times[i],prev=times[i-1];let y=positions.get(prev)+(t-prev)*hour/60;for(const e of ending.get(t)||[])y=Math.max(y,positions.get(e.start)+e.minHeight*z+4*z);positions.set(t,y);}
 const total=positions.get(1440);
 const axis=hours.slice(0,-1).map((t,i)=>`<div class="time-label" style="height:${positions.get(hours[i+1])-positions.get(t)}px">${String(i+6).padStart(2,'0')}:00</div>`).join('')+`<span class="time-end" style="top:${total-12*z}px">24:00</span>`;
 const lines=hours.slice(0,-1).map(t=>`<div class="hour-line" style="top:${positions.get(t)}px"></div>`).join('');
 const widths=layouts.map(l=>`minmax(${l.count*laneWidth}px,${l.count}fr)`).join(' ');
 const cols=layouts.map(({d,es})=>`<div class="day-col ${d===today?'today':''}">${lines}${es.map(({id,e,start,end,lane,count})=>`<button class="event ${kindSet.has(e.kind)?e.kind:''}" data-action="event:${esc(id)}" style="top:${positions.get(start)+z}px;height:${positions.get(end)-positions.get(start)-3*z}px;left:calc(${lane/count*100}% + ${3*z}px);width:calc(${100/count}% - ${6*z}px)" title="${esc(e.title)}"><strong>${esc(e.title||'予定')}</strong><span class="event-time">${esc(e.start)}–${esc(e.end)}</span>${e.place?`<span class="event-place">${esc(e.place)}</span>`:''}</button>`).join('')}</div>`).join('');
 return `<div class="calendar-caption">${fmtDate(ds[0])} – ${fmtDate(ds.at(-1))} · 韓国時間</div><div class="zoom-bar"><span aria-hidden="true">−</span><input id="calendar-zoom" type="range" min="45" max="100" step="1" value="${calendarZoom}" aria-label="旅程の拡大倍率"><span aria-hidden="true">＋</span><output id="zoom-value">${calendarZoom}%</output></div><div class="calendar-shell" tabindex="0" aria-label="旅程表。縦横にスクロールできます"><div class="calendar-grid" style="--timeline-height:${total}px;--zoom:${z};--header-height:${headerHeight}px;grid-template-columns:${axisWidth}px ${widths};min-width:max(100%,${axisWidth+layouts.reduce((n,l)=>n+l.count*laneWidth,0)}px)"><div class="corner">KST</div>${headers}<div class="time-axis">${axis}</div>${cols}</div></div><div style="padding:0 18px">${notice()}</div>`}

function setCalendarZoom(value, anchorX=0, anchorY=0){
 const shell=$('.calendar-shell'),grid=$('.calendar-grid');if(!shell||!grid)return;
 const nextZoom=Math.max(45,Math.min(100,Math.round(value)));if(nextZoom===calendarZoom)return;
 const oldWidth=grid.scrollWidth,oldHeight=grid.scrollHeight,x=shell.scrollLeft,y=shell.scrollTop;
 calendarZoom=nextZoom;const template=document.createElement('template');template.innerHTML=itinerary();const next=template.content.querySelector('.calendar-grid');if(!next)return;
 grid.replaceWith(next);shell.scrollLeft=(x+anchorX)*next.scrollWidth/Math.max(1,oldWidth)-anchorX;shell.scrollTop=(y+anchorY)*next.scrollHeight/Math.max(1,oldHeight)-anchorY;
 $('#calendar-zoom').value=String(calendarZoom);$('#zoom-value').textContent=calendarZoom+'%';
}
document.addEventListener('input',ev=>{if(ev.target.id==='calendar-zoom')setCalendarZoom(Number(ev.target.value));});
// Custom touch pan/pinch with momentum on the stable calendar shell.
let calGesture=null, suppressTouchClickUntil=0, momentumFrame=0;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function stopMomentum(){if(momentumFrame)cancelAnimationFrame(momentumFrame);momentumFrame=0;}
function samplePan(g,t){g.samples.push({t,x:g.shell.scrollLeft,y:g.shell.scrollTop});while(g.samples.length>1&&g.samples[0].t<t-100)g.samples.shift();}
function coast(g,t){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!g.shell.isConnected||g.samples.length<2)return;
 const first=g.samples[0],last=g.samples.at(-1),dt=last.t-first.t;
 if(dt<8||t-last.t>90)return;
 const cap=v=>Math.max(-3,Math.min(3,v));let vx=cap((last.x-first.x)/dt),vy=cap((last.y-first.y)/dt);
 if(Math.hypot(vx,vy)<.08)return;
 const shell=g.shell;let prev=performance.now(),elapsed=0,x=shell.scrollLeft,y=shell.scrollTop;
 function tick(now){momentumFrame=0;if(!shell.isConnected||calGesture||document.hidden)return;
  const step=Math.min(40,Math.max(0,now-prev));prev=now;elapsed+=step;
  const decay=Math.exp(-step/260),distance=260*(1-decay);
  const maxX=Math.max(0,shell.scrollWidth-shell.clientWidth),maxY=Math.max(0,shell.scrollHeight-shell.clientHeight);
  x=Math.max(0,Math.min(maxX,x+vx*distance));y=Math.max(0,Math.min(maxY,y+vy*distance));
  shell.scrollLeft=x;shell.scrollTop=y;
  vx=(x===0&&vx<0||x===maxX&&vx>0)?0:vx*decay;vy=(y===0&&vy<0||y===maxY&&vy>0)?0:vy*decay;
  if(elapsed<2000&&Math.hypot(vx,vy)>.025)momentumFrame=requestAnimationFrame(tick);
 }
 momentumFrame=requestAnimationFrame(tick);
}
function pair(g){return Array.from(g.points.values()).slice(0,2)}
function beginPinch(g){const [a,b]=pair(g);g.distance=Math.max(1,gap(a,b));g.zoom=calendarZoom;g.moved=true;g.pinched=true;g.samples=[];}
document.addEventListener('pointerdown',e=>{const wasCoasting=!!momentumFrame;stopMomentum();if(e.pointerType!=='touch')return;const shell=e.target.closest('.calendar-shell');if(!shell)return;
 if(!calGesture||calGesture.shell!==shell){calGesture={shell,points:new Map(),moved:false,pinched:false,button:wasCoasting?null:e.target.closest('button.event'),first:{x:e.clientX,y:e.clientY},samples:[]};samplePan(calGesture,e.timeStamp);}
 const g=calGesture;g.points.set(e.pointerId,{x:e.clientX,y:e.clientY});try{shell.setPointerCapture(e.pointerId)}catch{}if(g.points.size===2)beginPinch(g);
},{passive:true});
document.addEventListener('pointermove',e=>{const g=calGesture;if(!g||!g.points.has(e.pointerId))return;const prev=g.points.get(e.pointerId);g.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(g.points.size>=2){const [a,b]=pair(g),r=g.shell.getBoundingClientRect();setCalendarZoom(g.zoom*gap(a,b)/g.distance,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);}
 else{if(gap(g.first,{x:e.clientX,y:e.clientY})>5)g.moved=true;if(g.moved){g.shell.scrollLeft-=e.clientX-prev.x;g.shell.scrollTop-=e.clientY-prev.y;if(!g.pinched)samplePan(g,e.timeStamp);}}
 if(e.cancelable)e.preventDefault();
},{passive:false});
function endCalendarPointer(e){const g=calGesture;if(!g||!g.points.has(e.pointerId))return;g.points.delete(e.pointerId);if(e.type==='pointercancel'){g.moved=true;g.pinched=true;}
 if(g.points.size>=2)beginPinch(g);if(g.points.size)return;
 calGesture=null;suppressTouchClickUntil=Date.now()+400;
 if(!g.moved&&!g.pinched&&g.button?.isConnected&&e.type==='pointerup')eventDialog(g.button.dataset.action.slice(6));
 else if(g.moved&&!g.pinched&&e.type==='pointerup')coast(g,e.timeStamp);
}
document.addEventListener('pointerup',endCalendarPointer);document.addEventListener('pointercancel',endCalendarPointer);document.addEventListener('lostpointercapture',endCalendarPointer);
document.addEventListener('wheel',stopMomentum,{passive:true});document.addEventListener('keydown',stopMomentum);document.addEventListener('visibilitychange',stopMomentum);
document.addEventListener('click',e=>{if(Date.now()<suppressTouchClickUntil&&e.target.closest('.calendar-shell')){e.preventDefault();e.stopImmediatePropagation();}},true);

function expenses(){const rs=entries(data.expenses).filter(([,e])=>typeof e.amount==='number'&&e.amount>0).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0));const total=rs.reduce((sum,[,e])=>sum+e.amount,0);return `<section class="expense-total"><div class="small">現金支出 合計</div><div class="total">${money(total)}</div><div class="count">${rs.length}件 · KRW</div></section>${role==='editor'?`<button class="primary" data-action="new-expense" ${dis()}>${icon('plus')} 支出を追加</button>`:''}<div class="section-label">支出履歴</div>${rs.length?rs.map(([id,e])=>`<button class="expense-row" data-action="expense:${esc(id)}"><span class="tile">${icon('receipt')}</span><span class="description">${esc(e.description)}<span class="payer">${esc(e.payer)}</span></span><span class="amount">${money(e.amount)}</span>${icon('chevron','chev')}</button>`).join(''):`<div class="empty">${icon('wallet')}まだ記録がありません。</div>`}${notice()}`}
function showDialog(html){$('#dialog-body').innerHTML=html;const d=$('#dialog');if(!d.open)d.showModal()}
function closeDialog(){if($('#dialog').open)$('#dialog').close();$('#dialog-body').innerHTML=''}
function metaDialog(){if(!canWrite())return;const m=data.meta||{};showDialog(`<h2>旅行概要</h2><form id="meta-form"><label class="field-input">旅行名<input name="title" value="${esc(m.title||'韓国旅行')}" maxlength="100" required></label><div class="date-pair"><label class="field-input">出発日<input name="startDate" type="date" value="${esc(m.startDate)}" required></label><label class="field-input">帰国日<input name="endDate" type="date" value="${esc(m.endDate)}" required></label></div><div class="form-actions"><button type="button" class="secondary" data-action="close-dialog">閉じる</button><button class="primary" type="submit">保存</button></div></form>`)}
function expenseDialog(id){if(role!=='editor'||!roleReady)return;const e=id?data.expenses?.[id]:{};if(!e)return;const read=!canWrite();if(!id&&read)return;showDialog(`<h2>${id?'支出の詳細':'支出を追加'}</h2><form id="expense-form" data-id="${esc(id||'')}"><label class="field-input">内容<input name="description" value="${esc(e.description)}" maxlength="300" required ${read?'readonly':''}></label><label class="field-input">お金を出した人<input name="payer" value="${esc(e.payer)}" maxlength="100" required ${read?'readonly':''}></label><label class="field-input">金額（₩）<input name="amount" type="number" inputmode="numeric" min="1" max="999999999" step="1" value="${esc(e.amount)}" required ${read?'readonly':''}></label><div class="form-actions"><button class="secondary" type="button" data-action="close-dialog">閉じる</button>${read?'':'<button class="primary" type="submit">保存</button>'}</div>${id&&!read?`<button class="plain-btn danger" style="margin:12px auto 0;display:flex" type="button" data-action="delete-expense:${esc(id)}">${icon('trash')} 削除</button>`:''}</form>`)}
function eventDialog(id){const e=data.itinerary?.[id];if(!e)return;
 const details=[e.placeDetails||e.description,e.notes].filter(Boolean).join('\n');
 const link=e.mapUrl||e.googleMapsUrl||e.url;
 const rows=[['場所',e.place],['詳細',details],['Googleマップ',link],['到着地・移動先のGoogleマップ',e.secondaryMapUrl],['情報源リンク',e.sourceUrl]];
 showDialog(`<h2>${esc(e.title||'予定')}</h2><div class="panel"><div class="field"><div class="field-label">日時</div><div class="field-value">${fmtDate(e.date)} ${esc(e.start)} – ${esc(e.end)}</div></div>${rows.filter(([,v])=>v).map(([l,v])=>`<div class="field"><div class="field-label">${l}</div><div class="field-value event-detail-value">${l.includes('Googleマップ')?mapHTML(v):valueHTML(v)}</div></div>`).join('')}</div><button class="secondary" data-action="close-dialog">閉じる</button>`)}
function settings(){showDialog(`<h2>設定</h2>${user?`<div class="account">${esc(user.email||'ログイン中')}</div>`:''}${notice()}${pending.length?'<button class="secondary" data-action="retry-sync">同期を再試行</button>':''}${mode==='setup'?'<p class="settings-note">同梱のREADMEに従ってFirebaseを接続してください。</p>':''}${mode==='error'?'<button class="secondary" data-action="reload">再読み込み</button>':''}${user?`<button class="secondary" data-action="logout">${icon('logout')} ログアウト</button>`:''}<button style="margin-top:10px" class="secondary" data-action="close-dialog">閉じる</button>`)}
function leaveEdit(){if(!editing)return true;if(busy)return false;if(!confirm('編集を破棄しますか？'))return false;editing=false;draft=original=null;return true}
let pending=[], serverData=null, syncing=false, cacheKey='', syncError='';
function mapHTML(v){try{const u=new URL(v);if(u.protocol==='https:'&&(/^(maps\.app\.goo\.gl|goo\.gl|maps\.google\.[a-z.]+|(?:www\.)?google\.[a-z.]+)$/.test(u.hostname)))return `<a class="map-link" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">Google マップで開く ↗</a>`}catch{}return valueHTML(v)}
function overlay(base,queue){const out=normalize(structuredClone(base||{}));for(const op of queue){const parts=op.path.split('/').slice(1);let node=out;for(const k of parts.slice(0,-1))node=node[k]||(node[k]={});const key=parts.at(-1);if(op.method==='update'){node[key]||={};for(const [k,v] of Object.entries(op.val)){if(v===null)delete node[key][k];else node[key][k]=structuredClone(v)}}else if(op.val===null)delete node[key];else node[key]=structuredClone(op.val)}return out}
function persist(base=serverData,queue=pending){if(role==='viewer'&&base){base={...base};delete base.expenses;queue=[]}if(!cacheKey)throw Error('No user cache');localStorage.setItem(cacheKey,JSON.stringify({base,queue,role}));}
function refresh(){data=overlay(serverData,pending);if(role!=='editor')delete data.expenses;loaded=serverData!==null;if(editing)captureDraft();render({keepScroll:true})}
function restore(){try{const c=JSON.parse(localStorage.getItem(cacheKey)||'null');if(c&&c.base&&['editor','viewer'].includes(c.role)){role=c.role;roleReady=true;serverData=normalize(c.base);if(role==='viewer')delete serverData.expenses;pending=role==='editor'&&Array.isArray(c.queue)?c.queue:[];refresh()}}catch(e){console.warn(e)}}
async function flush(){if(role!=='editor'||!roleReady||syncing||!online||!user||!loaded||!pending.length)return;syncing=true;const epoch=authEpoch;try{while(role==='editor'&&roleReady&&online&&pending.length&&epoch===authEpoch){const op=pending[0];try{await api[op.method](api.ref(db,op.path),op.val)}catch(e){if(epoch===authEpoch){syncError='同期できません。権限・通信を確認し再試行してください。';loadError=syncError;refresh()}return}if(epoch!==authEpoch)return;const base=overlay(serverData,[op]),rest=pending.slice(1);try{persist(base,rest)}catch(e){loadError='端末の保存容量を確認してください';refresh();return}serverData=base;pending=rest;loadError='';refresh()}}finally{syncing=false;if(epoch!==authEpoch&&online)flush()}}
async function write(path,val,method='set'){if(!canWrite())return false;const next=[...pending,{path,val,method}];try{persist(serverData,next)}catch(e){toast('端末に保存できません。空き容量を確認してください');return false}pending=next;data=overlay(serverData,pending);toast(online?'端末に保存・同期中':'オフラインで保存しました');void flush();return true}
function resetState(){role=null;roleReady=false;roleValues={};for(const stop of roleUnsubs)stop();roleUnsubs=[];pending=[];serverData=null;cacheKey='';data=blank();page='overview';detail=null;editing=false;draft=original=null;loaded=false;online=false;loadError='';closeDialog()}
document.addEventListener('click',async ev=>{const b=ev.target.closest('button[data-action]');if(!b||b.disabled)return;const [a,k,f]=b.dataset.action.split(':');if(a==='tab'){if(k==='expenses'&&(role!=='editor'||!roleReady))return;if(!leaveEdit())return;page=k;detail=null;render()}else if(a==='detail'){detail=k;render()}else if(a==='back'){if(!leaveEdit())return;detail=null;render()}else if(a==='edit-detail'&&canWrite()){original=structuredClone(data.overview?.[detail]||{});draft=structuredClone(original);if(!entries(draft).length)draft[uid()]=newRecord();editing=true;render()}else if(a==='cancel-edit'){if(leaveEdit())render()}else if(['add-record','remove-record','add-field','remove-field'].includes(a)&&editing){captureDraft();if(a==='add-record')draft[uid()]=newRecord();if(a==='remove-record'&&confirm('この情報を削除しますか？'))delete draft[k];if(a==='add-field')draft[k].fields[uid()]={label:'',value:''};if(a==='remove-field')delete draft[k].fields[f];render({keepScroll:true})}else if(a==='settings')settings();else if(a==='edit-meta')metaDialog();else if(a==='new-expense')expenseDialog();else if(a==='expense')expenseDialog(k);else if(a==='event')eventDialog(k);else if(a==='close-dialog'&&!busy)closeDialog();else if(a==='reload')location.reload();else if(a==='retry-sync'){loadError='';void flush();render({keepScroll:true})}else if(a==='logout'&&!busy){try{if(pending.length){toast('未同期の編集があります。接続して同期後にログアウトしてください');return}if(cacheKey)localStorage.removeItem(cacheKey);await api.signOut(auth)}catch{toast('ログアウトできませんでした')}}else if(a==='delete-expense'&&canWrite()&&confirm('この支出を削除しますか？')){if(await write('trip/expenses/'+k,null)){closeDialog();render()}}});
document.addEventListener('submit',async ev=>{const form=ev.target;ev.preventDefault();if(form.id==='login-form'){const v=new FormData(form),b=form.querySelector('button');b.disabled=true;b.textContent='ログイン中…';try{await api.signInWithEmailAndPassword(auth,String(v.get('email')).trim(),String(v.get('password')))}catch(e){console.error(e);const err=$('#login-error');if(err)err.textContent='ログインできません。メールアドレスとパスワードをご確認ください。'}finally{b.disabled=false;b.textContent='ログイン'}return}
 if(!canWrite()){toast('編集権限または接続を確認してください');return}const v=new FormData(form);
 if(form.id==='meta-form'){const a=String(v.get('startDate')),b=String(v.get('endDate')),ds=dateList(a,b),title=String(v.get('title')).trim();if(!ds.length||!title){toast('日付と旅行名を確認してください（最大366日）');return}if(await write('trip/meta',{...data.meta,title,startDate:a,endDate:b,days:ds.length,nights:ds.length-1})){closeDialog();render()}}
 if(form.id==='detail-form'){captureDraft();const changes={};for(const [id,r] of entries(draft)){if(entries(r.fields).some(([,f])=>!f.label.trim())){toast('項目名を入力してください');return}if(JSON.stringify(r)!==JSON.stringify(original[id]))changes[id]=r}for(const [id] of entries(original))if(!(id in draft))changes[id]=null;if(!Object.keys(changes).length||await write('trip/overview/'+detail,changes,'update')){editing=false;draft=original=null;render()}}
 if(form.id==='expense-form'){const id=form.dataset.id||uid(),description=String(v.get('description')).trim(),payer=String(v.get('payer')).trim(),amount=Number(v.get('amount'));if(!description||!payer||!Number.isSafeInteger(amount)||amount<1||amount>999999999){toast('内容・支払者・金額をご確認ください');return}const now=Date.now();if(await write('trip/expenses/'+id,{description,payer,amount,createdAt:data.expenses?.[id]?.createdAt||now,updatedAt:now})){closeDialog();render()}}
});
$('#dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
function normalize(v){const b=blank();return {meta:{...b.meta,...(v?.meta||{})},overview:v?.overview||{},itinerary:v?.itinerary||{},expenses:v?.expenses||{}}}
async function init(){render();try{
 const {firebaseConfig:c}=await import('./firebase-config.js?v=14');if(!c.apiKey||!c.projectId||!c.databaseURL){mode='setup';render();return}
 const base='https://www.gstatic.com/firebasejs/11.10.0/';const [app,a,d]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);api={...a,...d};const instance=app.initializeApp(c);auth=a.getAuth(instance);db=d.getDatabase(instance);await a.setPersistence(auth,a.browserLocalPersistence);
 a.onAuthStateChanged(auth,u=>{authEpoch++;if(unsub)unsub();if(connUnsub)connUnsub();unsub=connUnsub=null;resetState();user=u;if(!u){mode='login';render();return}mode='ready';cacheKey='korea-trip-v7:'+c.projectId+':'+u.uid;restore();render();const epoch=authEpoch;let generation=0;
 function stopData(){generation++;if(unsub)unsub();unsub=null}
 function denied(message){stopData();role=null;roleReady=false;pending=[];serverData=null;data=blank();loaded=false;editing=false;draft=original=null;closeDialog();try{localStorage.removeItem(cacheKey)}catch{}loadError=message;render()}
 function watchData(next){stopData();const gen=generation;const keys=next==='editor'?['meta','overview','itinerary','expenses']:['meta','overview','itinerary'];let received={};const stops=[];unsub=()=>{for(const stop of stops)stop()};for(const key of keys){stops.push(d.onValue(d.ref(db,'trip/'+key),snap=>{if(epoch!==authEpoch||gen!==generation||role!==next)return;received[key]=snap.val();if(!keys.every(k=>Object.hasOwn(received,k)))return;serverData=normalize(received);if(next==='viewer')delete serverData.expenses;roleReady=true;loadError='';try{persist()}catch{loadError='端末キャッシュを保存できません'}refresh();if(online)void flush()},()=>{if(epoch===authEpoch&&gen===generation)denied('アクセス権がありません。設定を確認してください。')}))}}
 function watchRole(){for(const key of ['allowedUsers','viewOnlyUsers']){roleUnsubs.push(d.onValue(d.ref(db,key+'/'+u.uid),snap=>{if(epoch!==authEpoch||!online)return;roleValues[key]=snap.val()===true;if(Object.keys(roleValues).length!==2)return;const next=roleValues.allowedUsers?'editor':roleValues.viewOnlyUsers?'viewer':null;if(!next){denied('アクセス権がありません');return}if(next===role&&unsub)return;stopData();if(next!==role){editing=false;draft=original=null;closeDialog();if(next!=='editor'){pending=[];if(serverData)delete serverData.expenses;if(data)delete data.expenses;if(page==='expenses'){page='overview';detail=null}}}role=next;roleReady=false;loadError='';try{if(next==='viewer'){for(const version of ['v4','v6'])localStorage.removeItem('korea-trip-'+version+':'+c.projectId+':'+u.uid)}persist()}catch{}render();watchData(next)},()=>{if(epoch===authEpoch)denied('権限を確認できません')}))}}
 connUnsub=d.onValue(d.ref(db,'.info/connected'),s=>{if(epoch!==authEpoch)return;online=s.val()===true;if(editing)captureDraft();if(online){stopData();roleReady=false;roleValues={};for(const stop of roleUnsubs)stop();roleUnsubs=[];watchRole()}else if(role&&loaded){roleReady=true}render({keepScroll:true})});
 },()=>{mode='error';loadError='認証に接続できません';render()})
 }catch(e){console.error(e);mode='error';loadError='Firebaseに接続できません。通信・設定を確認してください。';render()}}
async function boot(){if('serviceWorker' in navigator&&location.protocol!=='file:'){try{await navigator.serviceWorker.register('./sw.js');await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,4000))]);if(!navigator.serviceWorker.controller)await Promise.race([new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true})),new Promise(r=>setTimeout(r,2000))])}catch(e){console.warn(e)}}init()}
boot();
