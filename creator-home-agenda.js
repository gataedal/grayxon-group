/* Grayxon creator dashboard: next calendar activities and two latest announcements. */
(function(){
'use strict';
if(window.__gxCreatorHomeAgendaV1)return;window.__gxCreatorHomeAgendaV1=true;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Date.now(),dateOf=v=>{const d=v?new Date(v):null;return d&&Number.isFinite(d.getTime())?d:null;};
const dateLabel=d=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'numeric',month:'short'}).format(d);
const timeLabel=d=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit'}).format(d);
const TYPES={training:['ENTRENAMIENTO','🎥','#25d8d1'],event:['EVENTO','🎉','#25f4ee'],battle:['BATALLA','⚔️','#fe2c55'],mission:['MISIÓN','🎯','#d879c8'],plan:['PLAN DE TRABAJO','🎯','#d879c8'],task:['TAREA','▣','#c7a35b'],birthday:['CUMPLEAÑOS','🎂','#b6a0ff']};
function isCreatorDashboardContext(){return profile?.role==='creator'||(!profile?.role&&document.body.classList.contains('grayxon-creator-session'));}
function ensureStyles(){
 if(document.getElementById('gx-creator-home-agenda-v1'))return;
 const style=document.createElement('style');style.id='gx-creator-home-agenda-v1';
 style.textContent=".gx-home-agenda{width:100%;min-width:0;margin:18px 0 20px;color:#f5f7fb}.gx-home-agenda-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 2px 12px}.gx-home-agenda-title{display:flex;align-items:center;gap:10px;min-width:0}.gx-home-agenda-title>span{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid rgba(111,205,220,.2);border-radius:10px;background:rgba(66,170,190,.1);color:#9ceaf2;font-size:20px;line-height:1}.gx-home-agenda-title h2{margin:0;font-size:18px;font-weight:850;letter-spacing:-.025em}.gx-home-agenda-link{display:inline-flex;align-items:center;gap:7px;padding:5px 0;border:0;background:transparent;color:#b8c5d8;font:inherit;font-size:13px;font-weight:750;white-space:nowrap;cursor:pointer}.gx-home-agenda-link:hover{color:#66d9e8}.gx-home-agenda-link b{font-size:22px;font-weight:400;line-height:.7}.gx-home-agenda-layout{display:grid;grid-template-columns:minmax(180px,36%) minmax(0,1fr);gap:14px;align-items:stretch;min-width:0;min-height:222px;padding:12px;border:1px solid #303640;border-radius:22px;background:linear-gradient(145deg,#171b22 0%,#101319 55%,#0c1015 100%);box-shadow:0 12px 32px rgba(0,0,0,.18)}.gx-home-agenda-date-card{display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:196px;padding:20px 22px;border:1px solid rgba(78,213,226,.28);border-radius:19px;background:radial-gradient(ellipse at 12% 0%,rgba(112,237,244,.26),transparent 48%),linear-gradient(145deg,#176b78 0%,#12444f 48%,#102e39 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 10px 24px rgba(18,120,137,.12);color:#fff}.gx-home-agenda-weekday{margin:0 0 7px;color:#e7fbfc;font-size:clamp(17px,2vw,24px);font-weight:650;line-height:1.2}.gx-home-agenda-date-value{margin:0;color:#fff;font-size:clamp(30px,4vw,48px);font-weight:900;letter-spacing:-.055em;line-height:1.05;white-space:nowrap}.gx-home-agenda-date-divider{height:1px;margin:18px 0 15px;background:linear-gradient(90deg,rgba(108,235,242,.85),rgba(255,255,255,.15))}.gx-home-agenda-count{display:flex;align-items:center;gap:10px;color:#e8fbfc;font-size:14px;font-weight:650}.gx-home-agenda-count strong{color:#fff;font-size:27px;font-weight:900;line-height:1}.gx-home-agenda-agenda-panel{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 4px 7px 10px;border:1px solid #2b3039;border-radius:19px;background:linear-gradient(145deg,rgba(8,11,15,.55),rgba(20,24,31,.7))}.gx-home-agenda-upcoming-label{margin:1px 0 11px;color:#aeb8c8;font-size:13px;font-weight:850;letter-spacing:.045em}.gx-home-agenda-list{display:flex;flex-direction:column;gap:9px;min-width:0;min-height:0;max-height:164px;padding:0 7px 0 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#36c6d5 #252a33;scrollbar-gutter:stable}.gx-home-agenda-list::-webkit-scrollbar{width:6px}.gx-home-agenda-list::-webkit-scrollbar-track{border-radius:10px;background:#252a33}.gx-home-agenda-list::-webkit-scrollbar-thumb{border-radius:10px;background:linear-gradient(#5be0e8,#2694a5)}.gx-home-agenda-item{position:relative;display:grid;grid-template-columns:4px 54px minmax(0,1fr) 18px;align-items:center;gap:11px;flex:0 0 auto;min-width:0;min-height:58px;padding:7px 12px 7px 0;border:1px solid #292f38;border-radius:15px;background:linear-gradient(110deg,#22262d,#171b21);color:#f5f7fb;text-align:left;overflow:hidden;cursor:pointer;transition:border-color .18s ease,background .18s ease,transform .18s ease}.gx-home-agenda-item:before{content:'';align-self:stretch;grid-column:1;grid-row:1;background:var(--gx-agenda-accent,#25d8d1);border-radius:0 5px 5px 0}.gx-home-agenda-item:hover{border-color:var(--gx-agenda-accent,#25d8d1);background:linear-gradient(110deg,#292f37,#1b2027);transform:translateY(-1px)}.gx-home-agenda-icon{display:flex;align-items:center;justify-content:center;width:48px;height:46px;border-radius:13px;background:rgba(255,255,255,.055);font-size:23px}.gx-home-agenda-copy{display:flex;flex-direction:column;gap:4px;min-width:0}.gx-home-agenda-name{display:block;margin:0;color:#fff;font-size:14px;font-weight:800;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gx-home-agenda-meta{display:block;color:#aeb8c8;font-size:11px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gx-home-agenda-chevron{color:#8f9aaa;font-size:23px;line-height:1}.gx-home-agenda-empty{display:flex;align-items:center;justify-content:center;min-height:100px;padding:16px;border:1px dashed #303945;border-radius:14px;background:rgba(12,16,21,.55);color:#aeb8c5;font-size:12px;line-height:1.5;text-align:center}.gx-home-agenda-item.is-live{--gx-agenda-accent:#fe2c55!important;border-color:rgba(254,44,85,.62);background:linear-gradient(110deg,#29151d,#17151b)}.gx-home-agenda-item.is-live:before{background:#fe2c55}@media(max-width:650px){.gx-home-agenda{margin:16px 0 18px}.gx-home-agenda-head h2{font-size:16px}.gx-home-agenda-layout{grid-template-columns:minmax(112px,36%) minmax(0,1fr);gap:9px;min-height:198px;padding:9px;border-radius:18px}.gx-home-agenda-date-card{min-height:178px;padding:14px 12px;border-radius:15px}.gx-home-agenda-weekday{font-size:15px}.gx-home-agenda-date-value{font-size:clamp(25px,7vw,34px)}.gx-home-agenda-date-divider{margin:14px 0 12px}.gx-home-agenda-count{gap:7px;font-size:11px}.gx-home-agenda-count strong{font-size:23px}.gx-home-agenda-agenda-panel{padding:7px 3px 7px 8px;border-radius:15px}.gx-home-agenda-upcoming-label{font-size:11px;margin-bottom:9px}.gx-home-agenda-list{max-height:148px;gap:7px;padding-right:4px}.gx-home-agenda-item{grid-template-columns:3px 36px minmax(0,1fr) 12px;gap:7px;min-height:53px;padding:6px 7px 6px 0;border-radius:12px}.gx-home-agenda-icon{width:34px;height:36px;border-radius:10px;font-size:17px}.gx-home-agenda-name{font-size:11px}.gx-home-agenda-meta{font-size:9px}.gx-home-agenda-chevron{font-size:18px}.gx-home-agenda-title h2{font-size:16px}.gx-home-agenda-link{font-size:11px}}@media(max-width:380px){.gx-home-agenda-layout{grid-template-columns:minmax(104px,35%) minmax(0,1fr);gap:7px;padding:7px}.gx-home-agenda-date-card{padding:12px 9px}.gx-home-agenda-date-value{font-size:25px}.gx-home-agenda-count{font-size:10px}.gx-home-agenda-item{grid-template-columns:3px 30px minmax(0,1fr) 10px;gap:5px}.gx-home-agenda-icon{width:29px;height:32px;font-size:15px}}";
 style.textContent += '.gx-home-agenda-item.is-live{--gx-agenda-accent:#fe2c55!important;border-color:rgba(254,44,85,.62);background:linear-gradient(145deg,#1b1016,#0d0e13);box-shadow:0 0 0 1px rgba(254,44,85,.08),0 8px 24px rgba(254,44,85,.08)}.gx-home-agenda-item.is-live:before{background:#fe2c55}.gx-home-agenda-live-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:2px;padding-top:9px;border-top:1px solid rgba(254,44,85,.2)}.gx-home-agenda-live-label{display:inline-flex;align-items:center;gap:6px;color:#ff8295;font-size:10px;font-weight:900}.gx-home-agenda-live-label i{width:7px;height:7px;border-radius:50%;background:#fe2c55;box-shadow:0 0 9px #fe2c55;animation:gx-agenda-live-pulse 1.35s infinite}.gx-home-agenda-enter{display:inline-flex;align-items:center;justify-content:center;padding:6px 11px;border:1px solid rgba(254,44,85,.48);border-radius:8px;background:rgba(254,44,85,.14);color:#ff9aaa;font-size:10px;font-weight:900;white-space:nowrap}.gx-home-agenda-item.is-live:hover{border-color:#fe2c55;box-shadow:0 0 18px rgba(254,44,85,.15)}@keyframes gx-agenda-live-pulse{50%{opacity:.35;transform:scale(.8)}}';
 style.textContent += ".gx-home-agenda-item.is-live{min-width:0;align-items:stretch}.gx-home-agenda-item.is-live .gx-home-agenda-item-top,.gx-home-agenda-item.is-live .gx-home-agenda-name,.gx-home-agenda-item.is-live .gx-home-agenda-meta,.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{width:100%;min-width:0;box-sizing:border-box}.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{margin-top:auto;flex-wrap:nowrap}.gx-home-agenda-item.is-live .gx-home-agenda-enter{flex:0 0 auto}.gx-home-agenda-item.is-live .gx-home-agenda-live-label{min-width:0;white-space:nowrap}@media(max-width:560px){.gx-home-agenda-item.is-live{gap:9px;padding:11px 10px}.gx-home-agenda-item.is-live .gx-home-agenda-item-top{overflow:visible}.gx-home-agenda-item.is-live .gx-home-agenda-type{max-width:100%;min-width:0;white-space:normal;text-align:center}.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{gap:6px;padding-top:8px}.gx-home-agenda-item.is-live .gx-home-agenda-live-label{font-size:9px}.gx-home-agenda-item.is-live .gx-home-agenda-enter{padding:6px 8px;font-size:9px}}";
 style.textContent += ".gx-home-agenda-head{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 2px 1px;padding:0 3px 3px}.gx-home-agenda-title{gap:10px}.gx-home-agenda-title-icon{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border:1px solid rgba(91,220,232,.35);border-radius:12px;background:linear-gradient(145deg,rgba(58,197,211,.2),rgba(22,92,108,.12));color:#8cecf2;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 5px 16px rgba(30,175,190,.1)}.gx-home-agenda-title h2{font-size:17px}.gx-home-agenda-link{padding:4px 8px;border:1px solid rgba(132,155,174,.2);border-radius:10px;background:rgba(255,255,255,.035);font-size:12px}.gx-home-agenda-layout{grid-template-columns:minmax(160px,34%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:10px 12px;min-height:0;padding:12px 13px 13px}.gx-home-agenda-date-card{min-height:142px;padding:15px 18px;border-radius:16px}.gx-home-agenda-weekday{font-size:19px;margin-bottom:5px}.gx-home-agenda-date-value{font-size:clamp(29px,3.3vw,40px)}.gx-home-agenda-date-divider{margin:11px 0 10px}.gx-home-agenda-count strong{font-size:23px}.gx-home-agenda-agenda-panel{min-height:142px;padding:7px 4px 7px 9px;border-radius:16px}.gx-home-agenda-upcoming-label{margin:0 0 7px;font-size:11px}.gx-home-agenda-list{max-height:164px;gap:7px}.gx-home-agenda-item{min-height:48px;grid-template-columns:4px 42px minmax(0,1fr) 14px;gap:8px;padding:5px 9px 5px 0;border-radius:12px}.gx-home-agenda-icon{width:38px;height:38px;font-size:20px}.gx-home-agenda-name{font-size:12px}.gx-home-agenda-meta{font-size:10px}@media(max-width:650px){.gx-home-agenda-head{gap:6px;margin-bottom:0;padding:0 1px 2px}.gx-home-agenda-title{gap:7px}.gx-home-agenda-title-icon{width:30px;height:30px;border-radius:10px}.gx-home-agenda-title-icon svg{width:22px;height:22px}.gx-home-agenda-title h2{font-size:14px}.gx-home-agenda-link{padding:4px 6px;font-size:10px}.gx-home-agenda-layout{grid-template-columns:minmax(105px,35%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:8px;padding:9px 9px 10px;min-height:0}.gx-home-agenda-date-card{min-height:125px;padding:11px 10px;border-radius:13px}.gx-home-agenda-weekday{font-size:14px}.gx-home-agenda-date-value{font-size:clamp(23px,6.4vw,30px)}.gx-home-agenda-date-divider{margin:9px 0 8px}.gx-home-agenda-count{font-size:10px}.gx-home-agenda-count strong{font-size:20px}.gx-home-agenda-agenda-panel{min-height:125px;padding:6px 3px 6px 7px;border-radius:13px}.gx-home-agenda-upcoming-label{font-size:10px;margin-bottom:6px}.gx-home-agenda-list{max-height:141px;gap:6px}.gx-home-agenda-item{grid-template-columns:3px 30px minmax(0,1fr) 10px;gap:5px;min-height:43px;padding:4px 5px 4px 0}.gx-home-agenda-icon{width:28px;height:30px;font-size:15px}.gx-home-agenda-name{font-size:10px}.gx-home-agenda-meta{font-size:8px}.gx-home-agenda-chevron{font-size:16px}}@media(max-width:380px){.gx-home-agenda-title h2{font-size:12px}.gx-home-agenda-link{font-size:9px}.gx-home-agenda-layout{grid-template-columns:minmax(98px,34%) minmax(0,1fr);gap:7px;padding:8px}.gx-home-agenda-date-card{padding:10px 8px}.gx-home-agenda-date-value{font-size:22px}}";
 style.textContent += ".gx-home-agenda-layout.has-plan .gx-home-agenda-list{max-height:none;overflow-y:visible;scrollbar-gutter:auto}.gx-home-agenda-plan{align-items:start;min-height:0;padding-top:9px;padding-bottom:9px}.gx-home-agenda-plan .gx-home-agenda-copy{gap:6px;align-self:center;white-space:normal}.gx-home-agenda-plan .gx-home-agenda-name{white-space:normal;overflow:visible;text-overflow:clip}.gx-home-agenda-plan-targets{display:flex;flex-wrap:wrap;gap:6px;min-width:0}.gx-home-agenda-plan-target{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:4px 7px;border:1px solid rgba(216,121,200,.2);border-radius:8px;background:rgba(216,121,200,.075);color:#e9d8ec;font-size:10px;line-height:1.25}.gx-home-agenda-plan-target small{color:#b8a8bd;font-size:9px}.gx-home-agenda-plan-target strong{color:#fff;font-size:10px;font-weight:850;white-space:nowrap}@media(max-width:650px){.gx-home-agenda-plan{padding-top:7px;padding-bottom:7px}.gx-home-agenda-plan-targets{gap:4px}.gx-home-agenda-plan-target{padding:3px 5px;font-size:9px}.gx-home-agenda-plan-target small,.gx-home-agenda-plan-target strong{font-size:9px}}";
 document.head.appendChild(style);
}
function openCalendar(){try{if(typeof window.grayxonOpenCalendar==='function'){window.grayxonOpenCalendar();return;}}catch(error){console.error('No se pudo abrir el calendario desde Próximas actividades:',error);}const button=document.querySelector('#grayxonBottomNav [data-gx-bottom="calendar"]');if(button){button.click();return;}if(typeof nav==='function')nav('calendar');}
function ensureAgendaSection(){
 if(!isCreatorDashboardContext())return null;
 document.body.classList.add('grayxon-creator-session');
 const space=document.getElementById('space');if(!space)return null;
 let section=space.querySelector('#gxCreatorUpcomingActivities');
 const stack=space.querySelector('.gx-dashboard-featured-stack');
 if(!section){
  const host=stack?.querySelector('#gxCreatorEventHighlights')||document.createElement('div');host.id='gxCreatorEventHighlights';host.className='gx-home-agenda-list';host.hidden=false;
  const legacy=stack?.querySelector('#gxCreatorTrainingHighlight')||document.createElement('div');legacy.id='gxCreatorTrainingHighlight';legacy.hidden=true;
  section=document.createElement('section');section.id='gxCreatorUpcomingActivities';section.className='gx-home-agenda';section.setAttribute('aria-label','Próximas actividades');
  section.innerHTML='';
  const layout=document.createElement('div');layout.className='gx-home-agenda-layout';layout.innerHTML='<div class="gx-home-agenda-head"><div class="gx-home-agenda-title"><span class="gx-home-agenda-title-icon" aria-hidden="true"><svg viewBox="0 0 28 28" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="6.5" width="19" height="17" rx="4"/><path d="M9 4.5v4M19 4.5v4M5 11h18"/><path d="m14 13.5.9 2 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3.9-2Z" fill="currentColor" stroke="none"/></svg></span><h2>Próximas actividades</h2></div><button type="button" class="gx-home-agenda-link" data-gx-open-calendar>Ver calendario <b aria-hidden="true">›</b></button></div><div class="gx-home-agenda-date-card" id="gxCreatorAgendaDate" aria-live="polite"><p class="gx-home-agenda-weekday">Próximo día</p><p class="gx-home-agenda-date-value">-- ---</p><div class="gx-home-agenda-date-divider"></div><div class="gx-home-agenda-count"><strong>0</strong><span>Actividades</span></div></div><div class="gx-home-agenda-agenda-panel"><div class="gx-home-agenda-upcoming-label">PRÓXIMAS</div></div>';
  host.className='gx-home-agenda-list';host.setAttribute('aria-label','Lista desplazable de próximas actividades');layout.querySelector('.gx-home-agenda-agenda-panel').append(host);section.append(layout,legacy);if(stack)stack.replaceWith(section);else space.prepend(section);
 }
 if(section){const progress=space.querySelector('.gx-progress-section');if(progress)progress.remove();space.querySelectorAll('.creator-dashboard-grid [data-space-action="training"],.creator-dashboard-grid [data-space-action="missions"]').forEach(card=>card.remove());space.querySelectorAll('.creator-dashboard-grid').forEach(grid=>{if(!grid.children.length)grid.remove();});const dashboard=space.querySelector('.creator-dashboard,.creator-dashboard-fast');if(dashboard){Array.from(dashboard.children).forEach(child=>{if(child!==section&&!child.classList.contains('gx-recent-announcements'))child.remove();});}const calendarButton=section.querySelector('[data-gx-open-calendar]');if(calendarButton&&!calendarButton.dataset.gxBound){calendarButton.dataset.gxBound='1';calendarButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openCalendar();});}}
 return section;
}
let agendaRequest=null,agendaLoadedAt=new Map(),agendaRefreshQueued=false,agendaDirty=new Set();
const AGENDA_CACHE_TTL=300000;

function readAgendaCache(uid){
 try{const raw=localStorage.getItem('gx_creator_agenda_'+uid);if(!raw)return null;const saved=JSON.parse(raw);if(!saved||!Array.isArray(saved.items))return null;const items=saved.items.map(x=>({...x,date:dateOf(x.date)})).filter(x=>x.date);items.savedAt=Number(saved.savedAt)||0;return items;}
 catch(_){return null;}
}
function writeAgendaCache(uid,items){
 try{localStorage.setItem('gx_creator_agenda_'+uid,JSON.stringify({savedAt:Date.now(),items:items.map(x=>({...x,date:x.date.toISOString()}))}));}catch(_){}
}
function agendaDayKey(d){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
const PLAN_METRICS=[{key:'diamonds',label:'Diamantes',kind:'integer'},{key:'live_hours',label:'Horas LIVE',kind:'decimal',unit:'h'},{key:'valid_days',label:'Días válidos',kind:'integer'},{key:'battles',label:'Batallas',kind:'integer'},{key:'fan_club_members',label:'Miembros del club',kind:'integer'}];
function localAgendaDate(dayKey){const p=String(dayKey||'').slice(0,10).split('-').map(Number);if(p.length!==3||p.some(v=>!Number.isFinite(v)))return null;const d=new Date(p[0],p[1]-1,p[2],12);return Number.isFinite(d.getTime())?d:null;}
function dailyPlanTargets(plan,dayKey){
 const startKey=String(plan.start_date||'').slice(0,10),endKey=String(plan.target_date||'').slice(0,10),start=localAgendaDate(startKey),end=localAgendaDate(endKey),day=localAgendaDate(dayKey);
 if(!start||!end||!day||dayKey<startKey||dayKey>endKey)return [];
 const utc=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),days=Math.floor((utc(end)-utc(start))/86400000)+1,offset=Math.floor((utc(day)-utc(start))/86400000);
 if(days<1||offset<0||offset>=days)return [];
 const targets=plan.targets&&typeof plan.targets==='object'?plan.targets:{};
 return PLAN_METRICS.flatMap(metric=>{const total=Number(targets[metric.key]);if(!Number.isFinite(total)||total<=0)return [];const amount=metric.kind==='decimal'?total/days:Math.floor(((offset+1)*total)/days)-Math.floor((offset*total)/days);if(amount<=0)return [];const display=new Intl.NumberFormat('es-CO',{maximumFractionDigits:metric.kind==='decimal'?2:0}).format(amount)+(metric.unit?' '+metric.unit:'');return [{key:metric.key,label:metric.label,value:amount,display}];});
}
function planAgendaEntry(plan,todayKey,endKey){
 const startKey=String(plan.start_date||'').slice(0,10),targetKey=String(plan.target_date||'').slice(0,10);if(!startKey||!targetKey||targetKey<todayKey||startKey>endKey)return null;
 const dayKey=startKey>todayKey?startKey:todayKey,date=localAgendaDate(dayKey),dailyTargets=dailyPlanTargets(plan,dayKey);if(!date||!dailyTargets.length)return null;
 const start=localAgendaDate(startKey),end=localAgendaDate(targetKey),utc=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
 const totalDays=Math.floor((utc(end)-utc(start))/86400000)+1,dayNumber=Math.floor((utc(date)-utc(start))/86400000)+1;
 return {type:'plan',title:String(plan.title||'Plan de trabajo'),date,meta:'Día '+dayNumber+' de '+totalDays,id:plan.id,dailyTargets};
}
function renderUpcoming(host,items){
 if(!host?.isConnected)return;
 const dateCard=host.closest('.gx-home-agenda-layout')?.querySelector('#gxCreatorAgendaDate');
 const ordered=(items||[]).filter(x=>x?.date instanceof Date&&Number.isFinite(x.date.getTime())).sort((a,b)=>a.date-b.date);
 if(!ordered.length){if(dateCard){dateCard.querySelector('.gx-home-agenda-weekday').textContent='Sin actividades';dateCard.querySelector('.gx-home-agenda-date-value').textContent='—';dateCard.querySelector('.gx-home-agenda-count strong').textContent='0';}host.innerHTML='<div class="gx-home-agenda-empty">No tienes actividades próximas programadas. Cuando haya entrenamientos, eventos o nuevas actividades, aparecerán aquí.</div>';return;}
 const dayItems=ordered.slice(0,3),dayDate=dayItems[0].date;
 const layout=host.closest('.gx-home-agenda-layout');if(layout)layout.classList.toggle('has-plan',dayItems.some(item=>item.type==='plan'));
 if(dateCard){const weekday=new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'long'}).format(dayDate);const month=new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',month:'short'}).format(dayDate).replace(/\.$/,'').toUpperCase();const day=new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'2-digit'}).format(dayDate);dateCard.querySelector('.gx-home-agenda-weekday').textContent=weekday.charAt(0).toLocaleUpperCase('es-CO')+weekday.slice(1);dateCard.querySelector('.gx-home-agenda-date-value').textContent=day+' '+month;dateCard.querySelector('.gx-home-agenda-count strong').textContent=String(dayItems.length);}
 host.innerHTML=dayItems.map(x=>{
  const t=TYPES[x.type]||TYPES.event,accent=x.isLive?'#fe2c55':t[2];
  if(x.type==='plan'){const metrics=(x.dailyTargets||[]).map(m=>'<span class="gx-home-agenda-plan-target"><small>'+esc(m.label)+'</small><strong>'+esc(m.display)+'</strong></span>').join('');return '<button type="button" class="gx-home-agenda-item gx-home-agenda-plan" data-gx-agenda-type="plan" data-gx-agenda-id="'+esc(x.id)+'" style="--gx-agenda-accent:'+accent+'"><span class="gx-home-agenda-icon" aria-hidden="true">'+t[1]+'</span><span class="gx-home-agenda-copy"><strong class="gx-home-agenda-name">'+esc(x.title)+'</strong><span class="gx-home-agenda-meta">'+esc(x.meta||'Plan de trabajo')+'</span><span class="gx-home-agenda-plan-targets">'+metrics+'</span></span><span class="gx-home-agenda-chevron" aria-hidden="true">›</span></button>';}
  return '<button type="button" class="gx-home-agenda-item'+(x.isLive?' is-live':'')+'" data-gx-agenda-type="'+esc(x.type)+'" data-gx-agenda-id="'+esc(x.id)+'" style="--gx-agenda-accent:'+accent+'"><span class="gx-home-agenda-icon" aria-hidden="true">'+t[1]+'</span><span class="gx-home-agenda-copy"><strong class="gx-home-agenda-name">'+esc(x.title)+'</strong><span class="gx-home-agenda-meta">'+(x.isLive?'<span style="color:#ff8295">● En vivo ahora</span>':esc(timeLabel(x.date))+(x.meta?' · '+esc(x.meta):''))+'</span></span><span class="gx-home-agenda-chevron" aria-hidden="true">›</span></button>';
 }).join('');
 host.querySelectorAll('[data-gx-agenda-type]').forEach(card=>card.addEventListener('click',async()=>{const type=card.dataset.gxAgendaType,id=card.dataset.gxAgendaId,item=dayItems.find(x=>x.type===type&&String(x.id)===String(id));if(!item)return;if(type==='training'){if(item.isLive){if(typeof enterCreatorLiveTraining==='function'){enterCreatorLiveTraining(item.training||item);return;}currentLiveTraining=item.training||item;pendingLiveTrainingAutoStart={id:String(id)};}else{window.history.replaceState({page:'live-training'},'',`${window.location.pathname}${window.location.search}#live-training/${id}`);}nav('live-training');}else if(type==='event'){gxPendingEventTarget=item.eventId||id;gxPendingEventTab='overview';gxPendingEventMatchTarget=null;gxEventsSelectedId=null;nav('events');}else if(type==='battle'){if(!item.eventId)return openCalendar();gxPendingEventTarget=item.eventId;gxPendingEventMatchTarget=id;gxEventsActiveTab='missions';gxEventsSelectedId=null;nav('events');}else if(type==='mission'){pendingNotificationTarget={type:'missions',missionId:id,weekStart:null,weekEnd:null};nav('missions');}else if(type==='plan'){if(typeof window.grayxonOpenCreatorDeliveries==='function')window.grayxonOpenCreatorDeliveries();}else openCalendar();}));
}
async function loadUpcomingActivities(forceRefresh=false,silentRefresh=false){
 if(typeof ensureEventsGlobalRealtime==='function')ensureEventsGlobalRealtime();
 if(typeof ensureCreatorDashboardTrainingRealtime==='function')ensureCreatorDashboardTrainingRealtime();
 const section=ensureAgendaSection(),host=section?.querySelector('#gxCreatorEventHighlights'),uid=session?.user?.id;
 if(!host||!uid||!isCreatorDashboardContext()||current!=='space')return;
 ensureStyles();
 if(forceRefresh){agendaLoadedAt.delete(uid);agendaDirty.add(uid);if(!silentRefresh)try{localStorage.removeItem('gx_creator_agenda_'+uid);}catch(_){}}
 const cached=readAgendaCache(uid);
 const cacheAge=cached?Math.max(0,Date.now()-(cached.savedAt||0)):Infinity;
 if(cached)renderUpcoming(host,cached);
 const needsRefresh=agendaDirty.has(uid)||forceRefresh;
 const cacheFresh=!!cached&&cacheAge<AGENDA_CACHE_TTL;
 if(cacheFresh&&!needsRefresh)return;
 if(agendaRequest){if(forceRefresh)agendaRefreshQueued=true;return agendaRequest;}
 if(!cached||!cached.length)host.innerHTML='<div class="gx-home-agenda-empty" aria-live="polite">Cargando próximas actividades…</div>';
 agendaLoadedAt.set(uid,Date.now());
 const token=navGeneration,valid=()=>host.isConnected&&current==='space'&&session?.user?.id===uid&&token===navGeneration;
 const safe=async q=>{let timer=null;try{const r=await Promise.race([q,new Promise(resolve=>{timer=setTimeout(()=>resolve({data:[],error:{message:'La consulta tardó demasiado y se omitió para no bloquear el panel.'}}),10000);})]);if(r.error){console.warn('Creator home agenda:',r.error.message);return [];}return r.data||[];}catch(e){console.warn('Creator home agenda:',e?.message||e);return [];}finally{if(timer)clearTimeout(timer);}};
 let agendaRequestCompleted=false;
 agendaRequest=(async()=>{
 try{
  const start=new Date(now()-30*24*60*60*1000),end=new Date(now()+120*24*60*60*1000),from=start.toISOString(),to=end.toISOString();
  const isMobileAgenda=window.matchMedia('(max-width: 760px)').matches;
  if(isMobileAgenda){
   const todayKey=agendaDayKey(new Date()),endKey=agendaDayKey(end);
   const [events,trainings,plans]=await Promise.all([
    safe(sb.from('gx_events').select('id,title,event_type,status,audience,starts_at,ends_at').in('status',['published','in_progress','scheduled','upcoming']).gte('starts_at',from).lte('starts_at',to).order('starts_at',{ascending:true})),
    safe(sb.from('live_trainings').select('id,title,description,scheduled_at,room_name,started_at,ended_at,status,created_by,instructor_name,created_at').or('status.eq.live,and(status.eq.scheduled,scheduled_at.gte.'+from+',scheduled_at.lte.'+to+')').order('scheduled_at',{ascending:true})),
    safe(sb.from('gx_creator_action_plans').select('id,title,status,start_date,target_date,targets').eq('creator_user_id',uid).eq('status','active').not('sent_to_creator_at','is',null).lte('start_date',endKey).gte('target_date',todayKey).order('start_date',{ascending:true}))
   ]);
   if(!valid())return;
   const items=[],push=(type,title,date,meta,id,extra={})=>{const d=dateOf(date);if(!d||(!extra.isLive&&d.getTime()<now()-60000)||d.getTime()>end.getTime())return;items.push({type,title:String(title||'Actividad'),date:d,meta:String(meta||''),id:id||'',...extra});};
   events.forEach(e=>{const st=dateOf(e.starts_at),en=dateOf(e.ends_at);if(!st||['finished','cancelled','completed'].includes(e.status)||(en&&en.getTime()<now()))return;push('event',e.title,st.getTime()<=now()?new Date():st,e.event_type||'Evento',e.id,{eventId:e.id});});
   trainings.forEach(t=>{const isLive=t.status==='live';push('training',t.title,isLive?(dateOf(t.started_at)||new Date()):(t.scheduled_at||new Date()),isLive?'En vivo ahora':(t.instructor_name||'Entrenamiento en vivo'),t.id,{isLive,training:t});});
   plans.forEach(plan=>{const entry=planAgendaEntry(plan,todayKey,endKey);if(entry)push(entry.type,entry.title,entry.date,entry.meta,entry.id,{dailyTargets:entry.dailyTargets});});
   const renderFirstActivities=()=>{const unique=new Map();items.sort((a,b)=>a.date-b.date).forEach(x=>{const k=x.type+':'+x.id+':'+x.date.toISOString().slice(0,16);if(!unique.has(k))unique.set(k,x);});renderUpcoming(host,[...unique.values()].sort((a,b)=>a.date-b.date));};
   if(items.length)renderFirstActivities();
   const [missions,matches,tasks,detail]=await Promise.all([
    safe(sb.from('missions').select('id,title,week_start,week_end,created_at,assigned_to,published').eq('published',true).eq('assigned_to',uid)),
    safe(sb.from('gx_event_matches').select('id,event_id,participant_a_id,participant_b_id,scheduled_at,status').eq('status','scheduled').gte('scheduled_at',from).lte('scheduled_at',to).order('scheduled_at',{ascending:true})),
    safe(sb.from('gx_tasks').select('id,title,status,starts_at,due_at').or('and(starts_at.gte.'+from+',starts_at.lte.'+to+'),and(due_at.gte.'+from+',due_at.lte.'+to+')')),
    safe(sb.from('profile_details').select('birth_date').eq('user_id',uid).maybeSingle())
   ]);
   if(!valid())return;
   missions.forEach(m=>{const endDate=dateOf(m.week_end),startDate=dateOf(m.week_start||m.created_at);if(endDate&&endDate.getTime()<now())return;const d=startDate&&startDate.getTime()>now()?startDate:(endDate||startDate);if(d)push('mission',m.title,d,m.week_end?'Actividad de misión':'Misión asignada',m.id);});
   const matchParticipantIds=[...new Set(matches.flatMap(m=>[m.participant_a_id,m.participant_b_id]).filter(Boolean))];
   const participants=matchParticipantIds.length?await safe(sb.from('gx_event_participants').select('id,user_id').in('id',matchParticipantIds)):[];
   if(!valid())return;
   const mine=new Set(participants.filter(p=>p.user_id===uid).map(p=>p.id));
   matches.filter(m=>mine.has(m.participant_a_id)||mine.has(m.participant_b_id)).forEach(m=>push('battle','Batalla programada',m.scheduled_at,'Batalla',m.id,{eventId:m.event_id}));
   tasks.forEach(t=>{if(t.status==='completed')return;const status=({pending:'Pendiente',in_progress:'En progreso',blocked:'Bloqueada',submitted:'Entregada para revisión'}[t.status]||'Tarea');if(t.starts_at)push('task',t.title,t.starts_at,'Inicio · '+status,t.id);if(t.due_at&&(!t.starts_at||String(t.due_at).slice(0,10)!==String(t.starts_at).slice(0,10)))push('task','Vence · '+t.title,t.due_at,'Fecha límite · '+status,t.id);});
   const birth=detail?.birth_date;
   if(birth){const p=String(birth).slice(0,10).split('-');if(p.length===3){for(const y of [new Date().getFullYear(),new Date().getFullYear()+1]){const d=new Date(y,Number(p[1])-1,Number(p[2]),12);if(d.getTime()>=now()&&d.getTime()<=end.getTime())push('birthday','Tu cumpleaños',d,'¡Celebra con Grayxon!',uid);}}}
   if(!valid())return;
   const unique=new Map();items.sort((a,b)=>a.date-b.date).forEach(x=>{const k=x.type+':'+x.id+':'+x.date.toISOString().slice(0,16);if(!unique.has(k))unique.set(k,x);});
   const upcoming=[...unique.values()].sort((a,b)=>a.date-b.date);
   writeAgendaCache(uid,upcoming);agendaLoadedAt.set(uid,Date.now());agendaDirty.delete(uid);renderUpcoming(host,upcoming);agendaRequestCompleted=true;
   return;
  }
  const todayKey=agendaDayKey(new Date()),endKey=agendaDayKey(end);
  const [events,trainings,missions,matches,tasks,plans]=await Promise.all([
   safe(sb.from('gx_events').select('id,title,event_type,status,audience,starts_at,ends_at').in('status',['published','in_progress','scheduled','upcoming']).gte('starts_at',from).lte('starts_at',to).order('starts_at',{ascending:true})),
   safe(sb.from('live_trainings').select('id,title,description,scheduled_at,room_name,started_at,ended_at,status,created_by,instructor_name,created_at').or('status.eq.live,and(status.eq.scheduled,scheduled_at.gte.'+from+',scheduled_at.lte.'+to+')').order('scheduled_at',{ascending:true})),
   safe(sb.from('missions').select('id,title,week_start,week_end,created_at,assigned_to,published').eq('published',true).eq('assigned_to',uid)),
   safe(sb.from('gx_event_matches').select('id,event_id,participant_a_id,participant_b_id,scheduled_at,status').eq('status','scheduled').gte('scheduled_at',from).lte('scheduled_at',to).order('scheduled_at',{ascending:true})),
   safe(sb.from('gx_tasks').select('id,title,status,starts_at,due_at').or('and(starts_at.gte.'+from+',starts_at.lte.'+to+'),and(due_at.gte.'+from+',due_at.lte.'+to+')')),
   safe(sb.from('gx_creator_action_plans').select('id,title,status,start_date,target_date,targets').eq('creator_user_id',uid).eq('status','active').not('sent_to_creator_at','is',null).lte('start_date',endKey).gte('target_date',todayKey).order('start_date',{ascending:true}))
  ]);
  if(!valid())return;
  const items=[],push=(type,title,date,meta,id,extra={})=>{const d=dateOf(date);if(!d||(!extra.isLive&&d.getTime()<now()-60000)||d.getTime()>end.getTime())return;items.push({type,title:String(title||'Actividad'),date:d,meta:String(meta||''),id:id||'',...extra});};
  events.forEach(e=>{const st=dateOf(e.starts_at),en=dateOf(e.ends_at);if(!st||['finished','cancelled','completed'].includes(e.status)||(en&&en.getTime()<now()))return;push('event',e.title,st.getTime()<=now()?new Date():st,e.event_type||'Evento',e.id,{eventId:e.id});});
  // Igual que el calendario existente: la visibilidad de entrenamientos la determina RLS, no un filtro paralelo de audiencia.
  trainings.forEach(t=>{const isLive=t.status==='live';push('training',t.title,isLive?(dateOf(t.started_at)||new Date()):(t.scheduled_at||new Date()),isLive?'En vivo ahora':(t.instructor_name||'Entrenamiento en vivo'),t.id,{isLive,training:t});});
  plans.forEach(plan=>{const entry=planAgendaEntry(plan,todayKey,endKey);if(entry)push(entry.type,entry.title,entry.date,entry.meta,entry.id,{dailyTargets:entry.dailyTargets});});
  missions.forEach(m=>{const endDate=dateOf(m.week_end),startDate=dateOf(m.week_start||m.created_at);if(endDate&&endDate.getTime()<now())return;const d=startDate&&startDate.getTime()>now()?startDate:(endDate||startDate);if(d)push('mission',m.title,d,m.week_end?'Actividad de misión':'Misión asignada',m.id);});
  const matchParticipantIds=[...new Set(matches.flatMap(m=>[m.participant_a_id,m.participant_b_id]).filter(Boolean))];
  const [participants,detail]=await Promise.all([
   matchParticipantIds.length?safe(sb.from('gx_event_participants').select('id,user_id').in('id',matchParticipantIds)):Promise.resolve([]),
   safe(sb.from('profile_details').select('birth_date').eq('user_id',uid).maybeSingle())
  ]);
  const mine=new Set(participants.filter(p=>p.user_id===uid).map(p=>p.id));
  matches.filter(m=>mine.has(m.participant_a_id)||mine.has(m.participant_b_id)).forEach(m=>push('battle','Batalla programada',m.scheduled_at,'Batalla',m.id,{eventId:m.event_id}));
  tasks.forEach(t=>{if(t.status==='completed')return;const status=({pending:'Pendiente',in_progress:'En progreso',blocked:'Bloqueada',submitted:'Entregada para revisión'}[t.status]||'Tarea');if(t.starts_at)push('task',t.title,t.starts_at,'Inicio · '+status,t.id);if(t.due_at&&(!t.starts_at||String(t.due_at).slice(0,10)!==String(t.starts_at).slice(0,10)))push('task','Vence · '+t.title,t.due_at,'Fecha límite · '+status,t.id);});
  const birth=detail?.birth_date;
  if(birth){const p=String(birth).slice(0,10).split('-');if(p.length===3){for(const y of [new Date().getFullYear(),new Date().getFullYear()+1]){const d=new Date(y,Number(p[1])-1,Number(p[2]),12);if(d.getTime()>=now()&&d.getTime()<=end.getTime())push('birthday','Tu cumpleaños',d,'¡Celebra con Grayxon!',uid);}}}
  if(!valid())return;
  const unique=new Map();items.sort((a,b)=>a.date-b.date).forEach(x=>{const k=x.type+':'+x.id+':'+x.date.toISOString().slice(0,16);if(!unique.has(k))unique.set(k,x);});
  const upcoming=[...unique.values()].sort((a,b)=>a.date-b.date);
  writeAgendaCache(uid,upcoming);agendaLoadedAt.set(uid,Date.now());agendaDirty.delete(uid);renderUpcoming(host,upcoming);agendaRequestCompleted=true;
 }catch(error){console.warn('Creator home upcoming activities:',error?.message||error);if(host.isConnected&&!cached)host.innerHTML='<div class="gx-home-agenda-empty">No se pudieron cargar las próximas actividades. Volveremos a intentarlo más adelante.</div>';}
 finally{agendaRequest=null;if(!agendaRequestCompleted){agendaLoadedAt.delete(uid);if(current==='space'&&session?.user?.id===uid)Promise.resolve().then(()=>refreshAgenda(false));}if(agendaRefreshQueued){agendaRefreshQueued=false;Promise.resolve().then(()=>loadUpcomingActivities(true,true)).catch(()=>{});}}
 })();
 await agendaRequest;
}
window.loadCreatorDashboardEventHighlights=loadUpcomingActivities;
window.loadCreatorDashboardTrainingHighlight=loadUpcomingActivities;
let agendaFallbackTimer=null;
function ensureAgendaFallback(){
 if(agendaFallbackTimer)return;
 agendaFallbackTimer=setInterval(()=>{
  const activeUid=session?.user?.id;
  if(activeUid&&profile?.role==='creator'&&current==='space'&&!document.hidden){
   loadUpcomingActivities(true,true).catch(()=>{});
  }
 },300000);
}
function refreshAgenda(forceRefresh=false){
 if(!isCreatorDashboardContext())return;
 document.body.classList.add('grayxon-creator-session');
 if(session?.user?.id&&profile?.role==='creator')ensureAgendaFallback();
 const section=ensureAgendaSection();
 if(section&&current==='space'&&session?.user?.id&&isCreatorDashboardContext())loadUpcomingActivities(forceRefresh).catch(()=>{});
}
const ANNOUNCEMENT_CACHE_TTL=5*60*1000;
function announcementCacheKey(uid){return 'gx_creator_announcements_v3_'+uid+'_'+String(profile?.team_id||'no-team');}
function readAnnouncementCache(uid){
 try{const saved=JSON.parse(localStorage.getItem(announcementCacheKey(uid))||'null');if(!saved||!Array.isArray(saved.items))return null;return saved;}
 catch(_){return null;}
}
function writeAnnouncementCache(uid,items){
 try{localStorage.setItem(announcementCacheKey(uid),JSON.stringify({savedAt:Date.now(),items}));}catch(_){}
}
function announcementAge(d){
 const h=Math.max(0,Math.floor((Date.now()-new Date(d).getTime())/3600000));
 return h<1?'Ahora':h<24?'Hace '+h+' h':h<48?'Hace 1 día':'Hace '+Math.floor(h/24)+' días';
}
let announcementImageObserver=null;
const announcementImageLoads=new Map();
function attachAnnouncementImage(item,card,index){
 if(!card?.isConnected||card.querySelector('img')||!item.imageUrl||Number(item.imageExpiresAt||0)<=Date.now()+15000)return;
 const img=document.createElement('img');
 img.src=item.imageUrl;img.alt=String(item.title||'');img.loading='lazy';
 img.fetchPriority=index===0?'high':'low';img.decoding='async';card.prepend(img);
}
async function loadAnnouncementImage(item,card,index,uid){
 if(!uid||session?.user?.id!==uid||!card?.isConnected||!item.imagePath)return;
 if(item.imageUrl&&Number(item.imageExpiresAt||0)>Date.now()+15000){attachAnnouncementImage(item,card,index);return;}
 const key=String(uid)+':'+String(item.id);
 let pending=announcementImageLoads.get(key);
 if(!pending){
  pending=(async()=>{
   const bucket=sb.storage.from(GX_ANNOUNCEMENT_BUCKET);
   let signedResult=await bucket.createSignedUrl(item.imagePath,3600,{transform:{width:900,height:1600,resize:'contain',quality:70}});
   if(signedResult.error||!signedResult.data?.signedUrl)signedResult=await bucket.createSignedUrl(item.imagePath,3600,{download:false});
   const {data:urlData,error:urlError}=signedResult;
   if(urlError||!urlData?.signedUrl)throw urlError||new Error('No se pudo generar el enlace de la imagen.');
   item.imageUrl=urlData.signedUrl;item.imageExpiresAt=Date.now()+3480000;
   if(session?.user?.id!==uid)return;
   const saved=readAnnouncementCache(uid);
   const savedItem=saved?.items?.find(x=>String(x.id)===String(item.id));
   if(savedItem&&savedItem.imagePath===item.imagePath){
    savedItem.imageUrl=item.imageUrl;savedItem.imageExpiresAt=item.imageExpiresAt;
    writeAnnouncementCache(uid,saved.items);
   }
  })();
  announcementImageLoads.set(key,pending);
 }
 try{await pending;}finally{if(announcementImageLoads.get(key)===pending)announcementImageLoads.delete(key);}
 if(session?.user?.id===uid)attachAnnouncementImage(item,card,index);
}
function renderAnnouncements(host,items){
 if(!host?.isConnected)return;
 if(announcementImageObserver){announcementImageObserver.disconnect();announcementImageObserver=null;}
 if(!items.length){host.innerHTML='<div class="gx-recent-announcements-empty">Aquí aparecerán las novedades importantes de Grayxon.</div>';return;}
 host.innerHTML=items.map((a,i)=>{const tag=String(a.label||'').trim(),body=String(a.body||'').replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').trim(),category=/formaci|capacit|aprend/i.test(tag)?'gx-tag-training':/evento|battle|liga/i.test(tag)?'gx-tag-event':/recordatorio|urgente|aviso/i.test(tag)?'gx-tag-reminder':'gx-tag-general',layout=i===0?'gx-announcement-featured':'gx-announcement-compact';return '<button type="button" class="gx-recent-announcement-card '+layout+' '+category+'" data-gx-announcement-open="'+esc(a.id)+'"><span class="gx-recent-announcement-meta">'+(tag?'<span class="gx-recent-announcement-tag">'+esc(tag)+'</span>':'')+'<span class="gx-recent-announcement-age">'+announcementAge(a.created_at)+'</span></span><h3>'+esc(a.title||'Comunicado Grayxon')+'</h3><p>'+esc(body||'Conoce las novedades y avisos de Grayxon.')+'</p></button>';}).join('');
 const uid=session?.user?.id;
 if('IntersectionObserver' in window){
  announcementImageObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const card=entry.target;
    announcementImageObserver?.unobserve(card);
    const id=card.getAttribute('data-gx-announcement-open');
    const index=items.findIndex(x=>String(x.id)===String(id));
    const item=items[index];
    if(item)loadAnnouncementImage(item,card,index,uid).catch(error=>console.warn('Imagen de comunicado:',error?.message||error));
   });
  },{rootMargin:'180px 0px',threshold:0.01});
 }
 items.forEach((item,index)=>{
  if(!item.imagePath)return;
  const card=host.querySelector('[data-gx-announcement-open="'+CSS.escape(String(item.id))+'"]');
  if(!card)return;
  if(item.imageUrl&&Number(item.imageExpiresAt||0)>Date.now()+15000){attachAnnouncementImage(item,card,index);return;}
  if(announcementImageObserver)announcementImageObserver.observe(card);
  else if(index===items.findIndex(x=>x.imagePath))loadAnnouncementImage(item,card,index,uid).catch(error=>console.warn('Imagen de comunicado:',error?.message||error));
 });
}
let announcementRequest=null;
window.gxLoadCreatorRecentAnnouncements=async function(){
 const debugAnnouncements=new URLSearchParams(window.location.search).get('gxAnnouncementsDebug')==='1';
 const diag=(phase,detail='')=>{
  const message='[Grayxon announcements] '+phase+(detail?' · '+detail:'');
  console.info(message);
  if(!debugAnnouncements)return;
  const target=document.getElementById('gxCreatorRecentAnnouncements');
  if(!target)return;
  let status=target.querySelector('[data-gx-announcement-debug]');
  if(!status){status=document.createElement('div');status.dataset.gxAnnouncementDebug='1';status.style.cssText='margin-top:10px;padding:8px 10px;border:1px dashed #36b9c5;border-radius:9px;color:#9cecf0;font:11px/1.4 monospace;overflow-wrap:anywhere;';target.appendChild(status);}
  status.textContent='Diagnóstico comunicados: '+phase+(detail?' · '+detail:'');
 };
 try{
 const uid=session?.user?.id;
 const creatorContext=profile?.role==='creator'||document.body.classList.contains('grayxon-creator-session');
 const getHost=()=>document.getElementById('gxCreatorRecentAnnouncements');
 diag('invocado','sesión='+Boolean(uid)+'; perfil='+String(profile?.role||'sin perfil')+'; clase='+document.body.classList.contains('grayxon-creator-session'));
 if(!uid||!creatorContext){diag('salida inicial',!uid?'no hay uid de sesión':'no se reconoce contexto creador');return;}
 const waitForHost=(ms=8000)=>new Promise(resolve=>{
  const current=getHost();if(current?.isConnected){resolve(current);return;}
  const root=document.documentElement;if(!root){resolve(null);return;}
  let settled=false,timer=null;
  const observer=new MutationObserver(()=>{const live=getHost();if(live?.isConnected)finish(live);});
  const finish=live=>{if(settled)return;settled=true;observer.disconnect();if(timer)clearTimeout(timer);resolve(live?.isConnected?live:null);};
  observer.observe(root,{childList:true,subtree:true});
  timer=setTimeout(()=>finish(getHost()),ms);
 });
 diag('esperando contenedor');
 let host=await waitForHost();
 if(!host){diag('salida','el contenedor no apareció en 8 segundos');return;}
 diag('contenedor encontrado');
 if(typeof gxCreatorRecentAnnouncementsStyles==='function')gxCreatorRecentAnnouncementsStyles();
 if(!document.getElementById('gx-creator-announcement-two-style')){const st=document.createElement('style');st.id='gx-creator-announcement-two-style';st.textContent=`.gx-recent-announcements-track{grid-template-columns:minmax(0,1.08fr) minmax(0,1fr)!important;grid-template-rows:repeat(2,minmax(108px,1fr))!important}.gx-recent-announcement-card.gx-announcement-featured{grid-column:1!important;grid-row:1/span 2!important}.gx-recent-announcement-card.gx-announcement-compact{grid-column:2!important}#space .gx-recent-announcements h2.gx-announcement-section-heading,#space .gx-recent-announcements h3.gx-announcement-section-heading{box-sizing:border-box!important;margin:0!important;padding:0!important;font-family:inherit!important;font-size:18px!important;font-weight:850!important;line-height:1.25!important;letter-spacing:-.025em!important;text-align:left!important;text-transform:none!important;white-space:normal!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:nowrap!important;gap:0!important;max-width:100%!important;width:auto!important;min-width:0!important;transform:none!important;rotate:none!important;position:static!important;top:auto!important;left:auto!important;float:none!important}#space .gx-recent-announcements .gx-announcement-section-heading>span{box-sizing:border-box!important;position:static!important;inset:auto!important;display:inline!important;float:none!important;width:auto!important;height:auto!important;min-width:0!important;max-width:100%!important;margin:0!important;padding:0!important;transform:none!important;writing-mode:horizontal-tb!important;text-orientation:mixed!important;white-space:normal!important;text-align:left!important;font-family:inherit!important;font-size:inherit!important;font-weight:inherit!important;line-height:inherit!important;letter-spacing:inherit!important;text-transform:none!important}.gx-recent-announcements .gx-announcement-section-heading:before,.gx-recent-announcements .gx-announcement-section-heading:after{content:none!important;display:none!important}.gx-announcement-megaphone{color:#c5c9d0!important}
#space .gx-recent-announcements h2.gx-announcement-section-heading{white-space:nowrap!important;flex-wrap:nowrap!important;gap:9px!important}
#space .gx-recent-announcements .gx-announcement-section-heading>span.gx-announcement-megaphone{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 34px!important;width:34px!important;min-width:34px!important;max-width:34px!important;height:34px!important;min-height:34px!important;max-height:34px!important;margin:0!important;padding:0!important;border:1px solid rgba(91,220,232,.35)!important;border-radius:12px!important;background:linear-gradient(145deg,rgba(58,197,211,.2),rgba(22,92,108,.12))!important;color:#8cecf2!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 5px 16px rgba(30,175,190,.1)!important;white-space:nowrap!important}
#space .gx-recent-announcements .gx-announcement-section-heading>span.gx-announcement-megaphone svg{display:block!important;width:25px!important;height:25px!important;min-width:25px!important;max-width:25px!important;flex:0 0 25px!important}
#space .gx-recent-announcements .gx-announcement-section-heading>span:not(.gx-announcement-megaphone){display:inline-block!important;flex:0 0 auto!important;width:max-content!important;max-width:none!important;white-space:nowrap!important;overflow:visible!important}
@media(max-width:560px){
#space .gx-recent-announcements .gx-announcement-section-heading>span.gx-announcement-megaphone{flex-basis:30px!important;width:30px!important;min-width:30px!important;max-width:30px!important;height:30px!important;min-height:30px!important;max-height:30px!important;border-radius:10px!important}
#space .gx-recent-announcements .gx-announcement-section-heading>span.gx-announcement-megaphone svg{width:22px!important;height:22px!important;min-width:22px!important;max-width:22px!important;flex-basis:22px!important}
#space .gx-recent-announcements h2.gx-announcement-section-heading{gap:7px!important;font-size:16px!important}
}@media(max-width:560px){.gx-recent-announcements-track{grid-template-columns:minmax(0,1.04fr) minmax(0,1fr)!important;grid-template-rows:repeat(2,minmax(108px,1fr))!important;gap:7px!important}#space .gx-recent-announcements h2.gx-announcement-section-heading{font-size:16px!important}.gx-recent-announcement-card.gx-announcement-featured{grid-column:1!important;grid-row:1/span 2!important}.gx-recent-announcement-card.gx-announcement-compact{grid-column:2!important}}`;document.head.appendChild(st);}
 const section=host.closest('.gx-recent-announcements');
 if(section){
  const heading=section.querySelector('h2,h3');
  if(heading){heading.classList.add('gx-announcement-section-heading');if(!heading.dataset.gxMegaphone){const label=(heading.textContent.trim().replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/,'').trim()||'Comunicados recientes');heading.innerHTML='<span class="gx-announcement-megaphone" aria-hidden="true"><svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 13v-2Z"/><path d="M11.6 15.2 13 21l-3.5-1L7.7 14"/><path d="M21 9v6"/></svg></span><span>'+esc(label)+'</span>';heading.dataset.gxMegaphone='1';}}
  if(!section.dataset.gxBound){section.dataset.gxBound='1';section.addEventListener('click',e=>{if(e.target.closest('[data-gx-announcements-all]')||e.target.closest('[data-gx-announcement-open]'))nav('announcements');});}
 }
 const cached=readAnnouncementCache(uid);
 diag('caché',cached?'items='+cached.items.length+'; edad='+Math.max(0,Math.round((Date.now()-Number(cached.savedAt||0))/1000))+'s':'sin caché');
 if(cached?.items?.length)renderAnnouncements(host,cached.items);
 const cacheFresh=!!cached&&Date.now()-cached.savedAt<ANNOUNCEMENT_CACHE_TTL;
 const cachedImagesReady=!!cached?.items?.every(item=>Object.prototype.hasOwnProperty.call(item,'imagePath'));
 // Un caché antiguo sin metadatos de imagen no puede impedir que consultemos los adjuntos actuales.
 if(cacheFresh&&cachedImagesReady&&cached?.items?.length>0){diag('finalizado','caché vigente; tarjetas='+cached.items.length);return;}
 if(announcementRequest){diag('esperando solicitud compartida','hay una consulta en curso');return announcementRequest;}
 announcementRequest=(async()=>{
  try{
   diag('consultando Supabase','tabla announcements');
   const query=sb.from('announcements').select('id,title,body,target_type,created_at,label,announcement_teams(team_id),announcement_attachments(id,file_name,mime_type,storage_path)').order('created_at',{ascending:false}).limit(60);
   const {data,error}=await Promise.race([query,new Promise((_,reject)=>setTimeout(()=>reject(new Error('La consulta de comunicados tardó más de 12 segundos.')),12000))]);
   if(error)throw error;
   diag('consulta completada','filas='+((data||[]).length));
   const visible=(data||[]).filter(a=>a.target_type==='agency'?true:a.target_type==='managers'?false:(a.announcement_teams||[]).some(t=>t.team_id===profile?.team_id)).slice(0,3);
   diag('filtro aplicado','visibles='+visible.length+'; team_id='+String(profile?.team_id||'sin team_id'));
   const items=visible.map(a=>{const file=(a.announcement_attachments||[]).find(f=>f.mime_type?.startsWith('image/'));return {id:a.id,title:a.title,body:a.body,target_type:a.target_type,created_at:a.created_at,label:a.label,imagePath:file?.storage_path||null,imageUrl:null,imageExpiresAt:0};});
   host=getHost();
   if(!host?.isConnected)host=await waitForHost();
   if(!host?.isConnected||session?.user?.id!==uid){diag('salida antes de renderizar',!host?.isConnected?'el contenedor no está conectado tras la consulta':'la sesión cambió durante la consulta');return;}
   const prior=readAnnouncementCache(uid);
   items.forEach(item=>{const old=prior?.items?.find(x=>String(x.id)===String(item.id));if(old&&old.imagePath===item.imagePath&&old.imageExpiresAt>Date.now()+15000){item.imageUrl=old.imageUrl;item.imageExpiresAt=old.imageExpiresAt;}});
   writeAnnouncementCache(uid,items);
   renderAnnouncements(host,items);
   diag('renderizado','tarjetas='+items.length);
  }catch(error){diag('error',error?.message||String(error));console.warn('Comunicados recientes del dashboard:',error);const liveHost=getHost();if(!cached?.items?.length&&liveHost?.isConnected)liveHost.innerHTML='<div class="gx-recent-announcements-empty">No se pudieron cargar los comunicados ahora.</div>';diag('fin con error',error?.message||String(error));}
  finally{announcementRequest=null;diag('solicitud finalizada');}
 })();
 return announcementRequest;
 }catch(error){diag('error fuera de consulta',error?.message||String(error));console.warn('Preparación de comunicados recientes:',error);}
};
window.dispatchEvent(new Event('gx:creator-announcements-loader-ready'));

const start=()=>{ensureStyles();const space=document.getElementById('space');if(space){const observer=new MutationObserver(()=>refreshAgenda());observer.observe(space,{childList:true});}refreshAgenda();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.addEventListener('focus',()=>refreshAgenda(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAgenda();});
})();