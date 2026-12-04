/* Grayxon creator dashboard: next calendar activities and two latest announcements. */
(function(){
'use strict';
if(window.__gxCreatorHomeAgendaV1)return;window.__gxCreatorHomeAgendaV1=true;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Date.now(),dateOf=v=>{const d=v?new Date(v):null;return d&&Number.isFinite(d.getTime())?d:null;};
const dateLabel=d=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',weekday:'short',day:'numeric',month:'short'}).format(d);
const timeLabel=d=>new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit'}).format(d);
const TYPES={training:['ENTRENAMIENTO','🎥','#25d8d1'],event:['EVENTO','🎉','#25f4ee'],battle:['BATALLA','⚔️','#fe2c55'],mission:['MISIÓN','🎯','#d879c8'],task:['TAREA','▣','#c7a35b'],birthday:['CUMPLEAÑOS','🎂','#b6a0ff']};
function ensureStyles(){
 if(document.getElementById('gx-creator-home-agenda-v1'))return;
 const style=document.createElement('style');style.id='gx-creator-home-agenda-v1';
 style.textContent='.gx-home-agenda{width:100%;min-width:0;margin:18px 0 20px;color:#f5f7fb}.gx-home-agenda-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 2px 12px}.gx-home-agenda-title{display:flex;align-items:center;gap:10px;min-width:0}.gx-home-agenda-title>span{font-size:24px;line-height:1}.gx-home-agenda-title h2{margin:0;font-size:18px;font-weight:850;letter-spacing:-.025em}.gx-home-agenda-link{display:inline-flex;align-items:center;gap:7px;padding:5px 0;border:0;background:transparent;color:#38a5ff;font:inherit;font-size:13px;font-weight:750;white-space:nowrap;cursor:pointer}.gx-home-agenda-link b{font-size:22px;font-weight:400;line-height:.7}.gx-home-agenda-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}.gx-home-agenda-item{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:10px;min-width:0;min-height:116px;padding:13px 14px;border:1px solid #303943;border-radius:15px;background:linear-gradient(145deg,#111820,#0b0e13);color:#f5f7fb;text-align:left;overflow:hidden;cursor:pointer}.gx-home-agenda-item:before{content:\"\";position:absolute;inset:0 auto 0 0;width:3px;background:var(--gx-agenda-accent,#25f4ee)}.gx-home-agenda-item:hover{border-color:var(--gx-agenda-accent,#25f4ee)}.gx-home-agenda-item-top{display:flex;align-items:center;justify-content:flex-start;gap:8px;min-width:0}.gx-home-agenda-type{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:0 0 auto;min-width:max-content;max-width:100%;padding:5px 9px;border:1px solid color-mix(in srgb,var(--gx-agenda-accent,#25f4ee) 45%,transparent);border-radius:999px;background:color-mix(in srgb,var(--gx-agenda-accent,#25f4ee) 10%,transparent);color:#f5f7fb;font-size:9px;font-weight:900;letter-spacing:.045em;white-space:nowrap}.gx-home-agenda-date{color:#c2cad4;font-size:10px;font-weight:750;white-space:nowrap}.gx-home-agenda-name{display:-webkit-box;margin:0;color:#fff;font-size:14px;font-weight:850;line-height:1.25;overflow-wrap:anywhere;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.gx-home-agenda-meta{display:flex;align-items:center;gap:6px;color:#aeb8c5;font-size:10px;line-height:1.35}.gx-home-agenda-empty{grid-column:1/-1;padding:16px;border:1px solid #282f38;border-radius:14px;background:#0c1015;color:#aeb8c5;font-size:12px;line-height:1.5}.gx-home-agenda-empty button{margin-left:5px;padding:0;border:0;background:transparent;color:#38a5ff;font:inherit;font-weight:800;cursor:pointer}@media(max-width:560px){.gx-home-agenda{margin:16px 0 18px}.gx-home-agenda-head h2{font-size:16px}.gx-home-agenda-list{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gx-home-agenda-item{min-height:120px;padding:11px 10px;border-radius:13px}.gx-home-agenda-type{font-size:8px;padding:4px 6px}.gx-home-agenda-date{font-size:9px}.gx-home-agenda-name{font-size:12px}.gx-home-agenda-meta{font-size:9px;display:flex;flex-direction:column;align-items:flex-start;gap:3px}.gx-home-agenda-date{font-size:9px}}';
 style.textContent += '.gx-home-agenda-item.is-live{--gx-agenda-accent:#fe2c55!important;border-color:rgba(254,44,85,.62);background:linear-gradient(145deg,#1b1016,#0d0e13);box-shadow:0 0 0 1px rgba(254,44,85,.08),0 8px 24px rgba(254,44,85,.08)}.gx-home-agenda-item.is-live:before{background:#fe2c55}.gx-home-agenda-live-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:2px;padding-top:9px;border-top:1px solid rgba(254,44,85,.2)}.gx-home-agenda-live-label{display:inline-flex;align-items:center;gap:6px;color:#ff8295;font-size:10px;font-weight:900}.gx-home-agenda-live-label i{width:7px;height:7px;border-radius:50%;background:#fe2c55;box-shadow:0 0 9px #fe2c55;animation:gx-agenda-live-pulse 1.35s infinite}.gx-home-agenda-enter{display:inline-flex;align-items:center;justify-content:center;padding:6px 11px;border:1px solid rgba(254,44,85,.48);border-radius:8px;background:rgba(254,44,85,.14);color:#ff9aaa;font-size:10px;font-weight:900;white-space:nowrap}.gx-home-agenda-item.is-live:hover{border-color:#fe2c55;box-shadow:0 0 18px rgba(254,44,85,.15)}@keyframes gx-agenda-live-pulse{50%{opacity:.35;transform:scale(.8)}}';
 style.textContent += ".gx-home-agenda-item.is-live{min-width:0;align-items:stretch}.gx-home-agenda-item.is-live .gx-home-agenda-item-top,.gx-home-agenda-item.is-live .gx-home-agenda-name,.gx-home-agenda-item.is-live .gx-home-agenda-meta,.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{width:100%;min-width:0;box-sizing:border-box}.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{margin-top:auto;flex-wrap:nowrap}.gx-home-agenda-item.is-live .gx-home-agenda-enter{flex:0 0 auto}.gx-home-agenda-item.is-live .gx-home-agenda-live-label{min-width:0;white-space:nowrap}@media(max-width:560px){.gx-home-agenda-item.is-live{gap:9px;padding:11px 10px}.gx-home-agenda-item.is-live .gx-home-agenda-item-top{overflow:visible}.gx-home-agenda-item.is-live .gx-home-agenda-type{max-width:100%;min-width:0;white-space:normal;text-align:center}.gx-home-agenda-item.is-live .gx-home-agenda-live-actions{gap:6px;padding-top:8px}.gx-home-agenda-item.is-live .gx-home-agenda-live-label{font-size:9px}.gx-home-agenda-item.is-live .gx-home-agenda-enter{padding:6px 8px;font-size:9px}}";
 document.head.appendChild(style);
}
function openCalendar(){try{if(typeof window.grayxonOpenCalendar==='function'){window.grayxonOpenCalendar();return;}}catch(error){console.error('No se pudo abrir el calendario desde Próximas actividades:',error);}const button=document.querySelector('#grayxonBottomNav [data-gx-bottom="calendar"]');if(button){button.click();return;}if(typeof nav==='function')nav('calendar');}
function ensureAgendaSection(){
 if(document.body.classList.contains('gx-internal-session')||!document.body.classList.contains('grayxon-creator-session'))return null;
 const space=document.getElementById('space');if(!space)return null;
 let section=space.querySelector('#gxCreatorUpcomingActivities');
 const stack=space.querySelector('.gx-dashboard-featured-stack');
 if(!section&&stack){
  const host=stack.querySelector('#gxCreatorEventHighlights')||document.createElement('div');host.id='gxCreatorEventHighlights';host.className='gx-home-agenda-list';host.hidden=false;
  const legacy=stack.querySelector('#gxCreatorTrainingHighlight')||document.createElement('div');legacy.id='gxCreatorTrainingHighlight';legacy.hidden=true;
  section=document.createElement('section');section.id='gxCreatorUpcomingActivities';section.className='gx-home-agenda';section.setAttribute('aria-label','Próximas actividades');
  section.innerHTML='<div class="gx-home-agenda-head"><div class="gx-home-agenda-title"><span aria-hidden="true">▦</span><h2>Próximas actividades</h2></div><button type="button" class="gx-home-agenda-link" data-gx-open-calendar>Ver calendario <b aria-hidden="true">›</b></button></div>';
  section.append(host,legacy);stack.replaceWith(section);
 }
 if(section){const progress=space.querySelector('.gx-progress-section');if(progress&&section.previousElementSibling!==progress)progress.after(section);const calendarButton=section.querySelector('[data-gx-open-calendar]');if(calendarButton&&!calendarButton.dataset.gxBound){calendarButton.dataset.gxBound='1';calendarButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openCalendar();});}}
 return section;
}
let agendaRequest=null,agendaLoadedAt=new Map(),agendaRefreshQueued=false,agendaDirty=new Set();
const AGENDA_CACHE_TTL=45000;

function readAgendaCache(uid){
 try{const raw=localStorage.getItem('gx_creator_agenda_'+uid);if(!raw)return null;const saved=JSON.parse(raw);if(!saved||!Array.isArray(saved.items))return null;const items=saved.items.map(x=>({...x,date:dateOf(x.date)})).filter(x=>x.date);items.savedAt=Number(saved.savedAt)||0;return items;}
 catch(_){return null;}
}
function writeAgendaCache(uid,items){
 try{localStorage.setItem('gx_creator_agenda_'+uid,JSON.stringify({savedAt:Date.now(),items:items.map(x=>({...x,date:x.date.toISOString()}))}));}catch(_){}
}
function renderUpcoming(host,items){
 if(!host?.isConnected)return;
 if(!items.length){host.innerHTML='<div class="gx-home-agenda-empty">No tienes actividades próximas programadas. Cuando haya entrenamientos, eventos o nuevas actividades, aparecerán aquí.</div>';return;}
 host.innerHTML=items.map(x=>{const t=TYPES[x.type]||TYPES.event;return '<button type="button" class="gx-home-agenda-item'+(x.isLive?' is-live':'')+'" data-gx-agenda-type="'+esc(x.type)+'" data-gx-agenda-id="'+esc(x.id)+'" style="--gx-agenda-accent:'+(x.isLive?'#fe2c55':t[2])+'"><span class="gx-home-agenda-item-top"><span class="gx-home-agenda-type">'+t[1]+' '+t[0]+'</span></span><strong class="gx-home-agenda-name">'+esc(x.title)+'</strong><span class="gx-home-agenda-meta"><span class="gx-home-agenda-date">'+esc(dateLabel(x.date))+'</span>'+(x.isLive?'':'<span>◷ '+esc(timeLabel(x.date))+(x.meta?' · '+esc(x.meta):'')+'</span>')+'</span>'+(x.isLive?'<span class="gx-home-agenda-live-actions"><span class="gx-home-agenda-live-label"><i></i> En vivo</span><span class="gx-home-agenda-enter">Ingresar →</span></span>':'')+'</button>';}).join('');
 host.querySelectorAll('[data-gx-agenda-type]').forEach(card=>card.addEventListener('click',()=>{const type=card.dataset.gxAgendaType,id=card.dataset.gxAgendaId,item=items.find(x=>x.type===type&&String(x.id)===String(id));if(type==='training'){if(item?.isLive){if(typeof enterCreatorLiveTraining==='function'){enterCreatorLiveTraining(item.training||item);return;}currentLiveTraining=item;pendingLiveTrainingAutoStart={id:String(id)};}nav('live-training');}else if(type==='event'){gxPendingEventTarget=id;gxPendingEventTab='overview';gxPendingEventMatchTarget=null;gxEventsSelectedId=null;nav('events');}else if(type==='mission'){nav('missions');}else openCalendar();}));
}
async function loadUpcomingActivities(forceRefresh=false,silentRefresh=false){
 if(typeof ensureEventsGlobalRealtime==='function')ensureEventsGlobalRealtime();
 if(typeof ensureCreatorDashboardTrainingRealtime==='function')ensureCreatorDashboardTrainingRealtime();
 const section=ensureAgendaSection(),host=section?.querySelector('#gxCreatorEventHighlights'),uid=session?.user?.id;
 if(!host||!uid||profile?.role!=='creator'||current!=='space')return;
 ensureStyles();
 if(forceRefresh){agendaLoadedAt.delete(uid);agendaDirty.add(uid);if(!silentRefresh)try{localStorage.removeItem('gx_creator_agenda_'+uid);}catch(_){}}
 const cached=readAgendaCache(uid);
 const cacheAge=cached?Math.max(0,Date.now()-(cached.savedAt||0)):Infinity;
 if(cached)renderUpcoming(host,cached);
 const needsRefresh=agendaDirty.has(uid)||forceRefresh;
 const cacheFresh=!!cached&&cached.length>0&&cacheAge<AGENDA_CACHE_TTL;
 if(cacheFresh&&!needsRefresh)return;
 if(agendaRequest){if(forceRefresh)agendaRefreshQueued=true;return agendaRequest;}
 if(!cached||!cached.length)host.innerHTML='<div class="gx-home-agenda-empty" aria-live="polite">Cargando próximas actividades…</div>';
 agendaLoadedAt.set(uid,Date.now());
 const token=navGeneration,valid=()=>host.isConnected&&current==='space'&&session?.user?.id===uid&&token===navGeneration;
 const safe=async q=>{try{const r=await q;if(r.error){console.warn('Creator home agenda:',r.error.message);return [];}return r.data||[];}catch(e){console.warn('Creator home agenda:',e?.message||e);return [];}};
 let agendaRequestCompleted=false;
 agendaRequest=(async()=>{
 try{
  const start=new Date(now()-30*24*60*60*1000),end=new Date(now()+120*24*60*60*1000),from=start.toISOString(),to=end.toISOString();
  const isMobileAgenda=window.matchMedia('(max-width: 760px)').matches;
  if(isMobileAgenda){
   const [events,trainings]=await Promise.all([
    safe(sb.from('gx_events').select('id,title,event_type,status,audience,starts_at,ends_at').in('status',['published','in_progress','scheduled','upcoming']).gte('starts_at',from).lte('starts_at',to).order('starts_at',{ascending:true})),
    safe(sb.from('live_trainings').select('id,title,description,scheduled_at,room_name,started_at,ended_at,status,created_by,instructor_name,created_at').or('status.eq.live,and(status.eq.scheduled,scheduled_at.gte.'+from+',scheduled_at.lte.'+to+')').order('scheduled_at',{ascending:true}))
   ]);
   if(!valid())return;
   const items=[],push=(type,title,date,meta,id,extra={})=>{const d=dateOf(date);if(!d||(!extra.isLive&&d.getTime()<now()-60000)||d.getTime()>end.getTime())return;items.push({type,title:String(title||'Actividad'),date:d,meta:String(meta||''),id:id||'',...extra});};
   events.forEach(e=>{const st=dateOf(e.starts_at),en=dateOf(e.ends_at);if(!st||['finished','cancelled','completed'].includes(e.status)||(en&&en.getTime()<now()))return;push('event',e.title,st.getTime()<=now()?new Date():st,e.event_type||'Evento',e.id,{eventId:e.id});});
   trainings.forEach(t=>{const isLive=t.status==='live';push('training',t.title,isLive?(dateOf(t.started_at)||new Date()):(t.scheduled_at||new Date()),isLive?'En vivo ahora':(t.instructor_name||'Entrenamiento en vivo'),t.id,{isLive,training:t});});
   const renderFirstActivities=()=>{const unique=new Map();items.sort((a,b)=>a.date-b.date).forEach(x=>{const k=x.type+':'+x.id+':'+x.date.toISOString().slice(0,16);if(!unique.has(k))unique.set(k,x);});renderUpcoming(host,[...unique.values()].sort((a,b)=>a.date-b.date).slice(0,2));};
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
   const upcoming=[...unique.values()].sort((a,b)=>a.date-b.date).slice(0,2);
   writeAgendaCache(uid,upcoming);agendaLoadedAt.set(uid,Date.now());agendaDirty.delete(uid);renderUpcoming(host,upcoming);agendaRequestCompleted=true;
   return;
  }
  const [events,trainings,missions,matches,tasks]=await Promise.all([
   safe(sb.from('gx_events').select('id,title,event_type,status,audience,starts_at,ends_at').in('status',['published','in_progress','scheduled','upcoming']).gte('starts_at',from).lte('starts_at',to).order('starts_at',{ascending:true})),
   safe(sb.from('live_trainings').select('id,title,description,scheduled_at,room_name,started_at,ended_at,status,created_by,instructor_name,created_at').or('status.eq.live,and(status.eq.scheduled,scheduled_at.gte.'+from+',scheduled_at.lte.'+to+')').order('scheduled_at',{ascending:true})),
   safe(sb.from('missions').select('id,title,week_start,week_end,created_at,assigned_to,published').eq('published',true).eq('assigned_to',uid)),
   safe(sb.from('gx_event_matches').select('id,event_id,participant_a_id,participant_b_id,scheduled_at,status').eq('status','scheduled').gte('scheduled_at',from).lte('scheduled_at',to).order('scheduled_at',{ascending:true})),
   safe(sb.from('gx_tasks').select('id,title,status,starts_at,due_at').or('and(starts_at.gte.'+from+',starts_at.lte.'+to+'),and(due_at.gte.'+from+',due_at.lte.'+to+')'))
  ]);
  if(!valid())return;
  const items=[],push=(type,title,date,meta,id,extra={})=>{const d=dateOf(date);if(!d||(!extra.isLive&&d.getTime()<now()-60000)||d.getTime()>end.getTime())return;items.push({type,title:String(title||'Actividad'),date:d,meta:String(meta||''),id:id||'',...extra});};
  events.forEach(e=>{const st=dateOf(e.starts_at),en=dateOf(e.ends_at);if(!st||['finished','cancelled','completed'].includes(e.status)||(en&&en.getTime()<now()))return;push('event',e.title,st.getTime()<=now()?new Date():st,e.event_type||'Evento',e.id,{eventId:e.id});});
  // Igual que el calendario existente: la visibilidad de entrenamientos la determina RLS, no un filtro paralelo de audiencia.
  trainings.forEach(t=>{const isLive=t.status==='live';push('training',t.title,isLive?(dateOf(t.started_at)||new Date()):(t.scheduled_at||new Date()),isLive?'En vivo ahora':(t.instructor_name||'Entrenamiento en vivo'),t.id,{isLive,training:t});});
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
  const upcoming=[...unique.values()].sort((a,b)=>a.date-b.date).slice(0,2);
  writeAgendaCache(uid,upcoming);agendaLoadedAt.set(uid,Date.now());agendaDirty.delete(uid);renderUpcoming(host,upcoming);agendaRequestCompleted=true;
 }catch(error){console.warn('Creator home upcoming activities:',error?.message||error);if(host.isConnected&&!cached)host.innerHTML='<div class="gx-home-agenda-empty">No se pudieron cargar las próximas actividades. Volveremos a intentarlo más adelante.</div>';}
 finally{agendaRequest=null;if(!agendaRequestCompleted){agendaLoadedAt.delete(uid);if(current==='space'&&session?.user?.id===uid)Promise.resolve().then(()=>refreshAgenda(false));}if(agendaRefreshQueued){agendaRefreshQueued=false;Promise.resolve().then(()=>loadUpcomingActivities(true,true)).catch(()=>{});}}
 })();
 await agendaRequest;
}
window.loadCreatorDashboardEventHighlights=loadUpcomingActivities;
window.loadCreatorDashboardTrainingHighlight=loadUpcomingActivities;
function refreshAgenda(forceRefresh=false){if(document.body.classList.contains('gx-internal-session')||!document.body.classList.contains('grayxon-creator-session'))return;if(session?.user?.id&&profile?.role==='creator')bindAgendaRealtime();const section=ensureAgendaSection();if(section&&current==='space'&&profile?.role==='creator')loadUpcomingActivities(forceRefresh).catch(()=>{});}
let agendaRealtimeUserId=null,agendaRealtimeRetryTimer=null,agendaFallbackTimer=null;
function bindAgendaRealtime(){
 const uid=session?.user?.id;
 if(!uid||!sb?.channel)return;
 // La suscripción debe crearse después de autenticar al usuario. La versión
 // anterior se inicializaba al cargar el HTML, antes del login, y podía quedar
 // conectada sin el JWT del creador.
 if(window.__gxCreatorHomeAgendaRealtime&&agendaRealtimeUserId===uid)return;
 if(window.__gxCreatorHomeAgendaRealtime){
  try{sb.removeChannel(window.__gxCreatorHomeAgendaRealtime);}catch(_){}
  window.__gxCreatorHomeAgendaRealtime=null;
 }
 if(agendaRealtimeRetryTimer){clearTimeout(agendaRealtimeRetryTimer);agendaRealtimeRetryTimer=null;}
 agendaRealtimeUserId=uid;
 const invalidate=()=>{const activeUid=session?.user?.id;if(!activeUid)return;agendaDirty.add(activeUid);agendaLoadedAt.delete(activeUid);if(current==='space'&&profile?.role==='creator')loadUpcomingActivities(true,true).catch(()=>{});};
 try{
  const channel=sb.channel('gx-creator-home-agenda-refresh-'+uid)
   .on('postgres_changes',{event:'*',schema:'public',table:'live_trainings'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'live_training_audience'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'gx_events'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'gx_event_matches'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'gx_event_participants'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'missions'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'gx_tasks'},invalidate)
   .on('postgres_changes',{event:'*',schema:'public',table:'profile_details'},invalidate);
  window.__gxCreatorHomeAgendaRealtime=channel;
  channel.subscribe(status=>{
   if(status==='SUBSCRIBED')return;
   if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
    console.warn('Creator home agenda realtime:',status);
    if(session?.user?.id===uid){
     window.__gxCreatorHomeAgendaRealtime=null;
     if(agendaRealtimeRetryTimer)clearTimeout(agendaRealtimeRetryTimer);
     agendaRealtimeRetryTimer=setTimeout(()=>{agendaRealtimeRetryTimer=null;bindAgendaRealtime();},5000);
    }
   }
  });
 }catch(error){
  console.warn('Creator home agenda realtime:',error?.message||error);
  window.__gxCreatorHomeAgendaRealtime=null;
  if(agendaRealtimeRetryTimer)clearTimeout(agendaRealtimeRetryTimer);
  agendaRealtimeRetryTimer=setTimeout(()=>{agendaRealtimeRetryTimer=null;bindAgendaRealtime();},5000);
 }
 if(!agendaFallbackTimer){
  agendaFallbackTimer=setInterval(()=>{
   const activeUid=session?.user?.id;
   if(activeUid&&profile?.role==='creator'&&current==='space'&&!document.hidden){
    agendaDirty.add(activeUid);
    loadUpcomingActivities(true,true).catch(()=>{});
   }
  },30000);
 }
}
const ANNOUNCEMENT_CACHE_TTL=10*60*1000;
function announcementCacheKey(uid){return 'gx_creator_announcements_'+uid+'_'+String(profile?.team_id||'no-team');}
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
function renderAnnouncements(host,items){
 if(!host?.isConnected)return;
 if(!items.length){host.innerHTML='<div class="gx-recent-announcements-empty">Aquí aparecerán las novedades importantes de Grayxon.</div>';return;}
 host.innerHTML=items.map(a=>{const tag=String(a.label||'').trim(),body=String(a.body||'').replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').trim();return '<button type="button" class="gx-recent-announcement-card" data-gx-announcement-open="'+esc(a.id)+'"><span class="gx-recent-announcement-meta">'+(tag?'<span class="gx-recent-announcement-tag">'+esc(tag)+'</span>':'')+'<span class="gx-recent-announcement-age">'+announcementAge(a.created_at)+'</span></span><h3>'+esc(a.title||'Comunicado Grayxon')+'</h3><p>'+esc(body||'Conoce las novedades y avisos de Grayxon.')+'</p></button>';}).join('');
 items.forEach(a=>{if(!a.imageUrl||Number(a.imageExpiresAt||0)<=Date.now()+15000)return;const card=host.querySelector('[data-gx-announcement-open="'+CSS.escape(String(a.id))+'"]');if(card&&!card.querySelector('img')){const img=document.createElement('img');img.src=a.imageUrl;img.alt='';img.loading='lazy';card.prepend(img);}});
}
let announcementRequest=null;
window.gxLoadCreatorRecentAnnouncements=async function(){
 const host=document.getElementById('gxCreatorRecentAnnouncements'),uid=session?.user?.id;
 if(!host||!uid||profile?.role!=='creator')return;
 if(typeof gxCreatorRecentAnnouncementsStyles==='function')gxCreatorRecentAnnouncementsStyles();
 if(!document.getElementById('gx-creator-announcement-two-style')){const st=document.createElement('style');st.id='gx-creator-announcement-two-style';st.textContent='.gx-recent-announcements-track{grid-template-columns:repeat(2,minmax(0,1fr))!important}#space .gx-recent-announcements h2.gx-announcement-section-heading,#space .gx-recent-announcements h3.gx-announcement-section-heading{box-sizing:border-box!important;margin:0!important;padding:0!important;font-family:inherit!important;font-size:18px!important;font-weight:850!important;line-height:1.25!important;letter-spacing:-.025em!important;text-align:left!important;text-transform:none!important;white-space:normal!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:nowrap!important;gap:0!important;max-width:100%!important;width:auto!important;min-width:0!important;transform:none!important;rotate:none!important;position:static!important;top:auto!important;left:auto!important;float:none!important}#space .gx-recent-announcements .gx-announcement-section-heading>span{box-sizing:border-box!important;position:static!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;display:inline!important;float:none!important;width:auto!important;height:auto!important;min-width:0!important;max-width:100%!important;margin:0!important;padding:0!important;transform:none!important;rotate:none!important;translate:none!important;scale:none!important;writing-mode:horizontal-tb!important;text-orientation:mixed!important;white-space:normal!important;text-align:left!important;font-family:inherit!important;font-size:inherit!important;font-weight:inherit!important;line-height:inherit!important;letter-spacing:inherit!important;text-transform:none!important}.gx-recent-announcements .gx-announcement-section-heading:before,.gx-recent-announcements .gx-announcement-section-heading:after{content:none!important;display:none!important}.gx-announcement-megaphone{display:inline-flex;align-items:center;justify-content:center;flex:0 0 24px;width:24px;height:24px;margin-right:9px;color:#25f4ee;vertical-align:middle}@media(max-width:560px){.gx-recent-announcements-track{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}#space .gx-recent-announcements h2.gx-announcement-section-heading,#space .gx-recent-announcements h3.gx-announcement-section-heading{font-size:16px!important;line-height:1.25!important;font-weight:850!important}.gx-recent-announcement-card{min-height:142px;padding:39px 10px 11px}.gx-recent-announcement-card h3{font-size:12px!important;max-width:100%}.gx-recent-announcement-card p{font-size:9px;max-width:100%}.gx-recent-announcement-card img{width:65%;opacity:.48}}';document.head.appendChild(st);}
 const section=host.closest('.gx-recent-announcements');
 if(section){
  const heading=section.querySelector('h2,h3');
  if(heading){heading.classList.add('gx-announcement-section-heading');if(!heading.dataset.gxMegaphone){const label=(heading.textContent.trim().replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/,'').trim()||'Comunicados recientes');heading.innerHTML='<span class="gx-announcement-megaphone" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 13v-2Z"/><path d="M11.6 15.2 13 21l-3.5-1L7.7 14"/><path d="M21 9v6"/></svg></span><span>'+esc(label)+'</span>';heading.dataset.gxMegaphone='1';}}
  if(!section.dataset.gxBound){section.dataset.gxBound='1';section.addEventListener('click',e=>{if(e.target.closest('[data-gx-announcements-all]')||e.target.closest('[data-gx-announcement-open]'))nav('announcements');});}
 }
 const cached=readAnnouncementCache(uid);
 if(cached?.items?.length)renderAnnouncements(host,cached.items);
 const cacheFresh=!!cached&&Date.now()-cached.savedAt<ANNOUNCEMENT_CACHE_TTL;
 const cachedImageNeedsRenewal=!!cached?.items?.some(item=>item.imagePath&&Number(item.imageExpiresAt||0)<=Date.now()+15000);
 if(cacheFresh&&!cachedImageNeedsRenewal)return;
 if(announcementRequest)return announcementRequest;
 announcementRequest=(async()=>{
  try{
   const {data,error}=await sb.from('announcements').select('id,title,body,target_type,created_at,label,announcement_teams(team_id),announcement_attachments(id,file_name,mime_type,storage_path)').order('created_at',{ascending:false}).limit(60);
   if(error)throw error;
   const visible=(data||[]).filter(a=>a.target_type==='agency'?true:a.target_type==='managers'?false:(a.announcement_teams||[]).some(t=>t.team_id===profile?.team_id)).slice(0,2);
   const items=visible.map(a=>{const file=(a.announcement_attachments||[]).find(f=>f.mime_type?.startsWith('image/'));return {id:a.id,title:a.title,body:a.body,target_type:a.target_type,created_at:a.created_at,label:a.label,imagePath:file?.storage_path||null,imageUrl:null,imageExpiresAt:0};});
   if(!host.isConnected||session?.user?.id!==uid)return;
   const prior=readAnnouncementCache(uid);
   items.forEach(item=>{const old=prior?.items?.find(x=>String(x.id)===String(item.id));if(old&&old.imagePath===item.imagePath&&old.imageExpiresAt>Date.now()+15000){item.imageUrl=old.imageUrl;item.imageExpiresAt=old.imageExpiresAt;}});
   writeAnnouncementCache(uid,items);
   renderAnnouncements(host,items);
   for(const item of items){
    if(!item.imagePath||item.imageUrl&&item.imageExpiresAt>Date.now()+15000)continue;
    try{
     const {data:urlData,error:urlError}=await sb.storage.from(GX_ANNOUNCEMENT_BUCKET).createSignedUrl(item.imagePath,300,{download:false});
     if(urlError||!urlData?.signedUrl)continue;
     item.imageUrl=urlData.signedUrl;item.imageExpiresAt=Date.now()+280000;writeAnnouncementCache(uid,items);
     const card=host.querySelector('[data-gx-announcement-open="'+CSS.escape(String(item.id))+'"]');
     if(card&&!card.querySelector('img')){const img=document.createElement('img');img.src=item.imageUrl;img.alt='';img.loading='lazy';card.prepend(img);}
    }catch(imageError){console.warn('Imagen de comunicado:',imageError?.message||imageError);}
   }
  }catch(error){console.warn('Comunicados recientes del dashboard:',error);if(!cached?.items?.length&&host.isConnected)host.innerHTML='<div class="gx-recent-announcements-empty">No se pudieron cargar los comunicados ahora.</div>';}
  finally{announcementRequest=null;}
 })();
 return announcementRequest;
};

const start=()=>{ensureStyles();bindAgendaRealtime();const space=document.getElementById('space');if(space){const observer=new MutationObserver(()=>refreshAgenda());observer.observe(space,{childList:true});}refreshAgenda();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.addEventListener('focus',refreshAgenda);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAgenda();});
})();