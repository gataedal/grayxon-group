/* Grayxon Buzón — módulo aislado. No modifica Grayxon Trabajo ni sus tablas. */
(() => {
  'use strict';
  if (window.GXMailbox?.initialized) return;

  const BUCKET = 'gx-mailbox-files';
  const MAX_FILE_BYTES = 100 * 1024 * 1024;
  const state = { backendReady:false, backendCheckAt:0, open:false, loading:false, creators:[], teams:[], files:[], scope:'selected', selected:[], selectedTeams:[], selectAllCreators:false, recipientQuery:'', pickerOpen:false, messages:[], activeTab:'send', targetMessageId:null };
  const $ = (s, root=document) => root.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDate = value => { try { return new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)); } catch (_) { return ''; } };
  const fmtSize = value => { const n=Number(value)||0; return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'; };
  const userId = () => session?.user?.id || null;
  const role = () => profile?.role || null;
  const authorized = () => !!userId() && ['admin','manager','creator'].includes(role());

  function injectStyles() {
    if (!document.querySelector('link[data-gx-mailbox-css]')) {
      const link=document.createElement('link'); link.rel='stylesheet'; link.href='mailbox.css?v=11'; link.dataset.gxMailboxCss='1'; document.head.appendChild(link);
    }
  }
  function isRoleHomePage() {
    const homeByRole={creator:'space',manager:'manager',admin:'admin'};
    return document.body?.dataset?.grayxonPage===homeByRole[role()];
  }
  function ensureButton() {
    if (!state.backendReady || !authorized() || !isRoleHomePage()) { $('#gxMailboxOpen')?.remove(); return; }
    const existing=$('#gxMailboxOpen');
    if (existing) { if (existing.parentElement!==document.body) document.body.appendChild(existing); return; }
    const b=document.createElement('button');
    b.type='button'; b.id='gxMailboxOpen'; b.className='gx-mailbox-open';
    b.setAttribute('aria-label','Mi bandeja'); b.title='Mi bandeja';
    b.innerHTML='<span class="gx-mailbox-open-glow" aria-hidden="true"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5 12 3l8.5 4.5v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 12h5l1.7 2.2h3.6l1.7-2.2h5"/><path d="M8 8.5h8"/></svg><span class="gx-mailbox-open-label">Buzón</span><span class="gx-mailbox-count" hidden></span>';
    document.body.appendChild(b);
    b.addEventListener('click',()=>open());
    refreshBadge();
  }
  async function refreshBadge() {
    if (!state.backendReady || !authorized()) return;
    const b=$('#gxMailboxOpen'); if(!b)return;
    try {
      if(role()==='creator') {
        const {count,error}=await sb.from('gx_mailbox_recipients').select('id',{count:'exact',head:true}).eq('recipient_user_id',userId()).is('read_at',null);
        if(error) throw error;
        const badge=$('.gx-mailbox-count',b); badge.textContent=count>99?'99+':String(count||0); badge.hidden=!(count>0);
      } else b.querySelector('.gx-mailbox-count').hidden=true;
    } catch(e) { console.warn('Buzón: contador no disponible',e?.message||e); }
  }
  function ensureModal() {
    if($('#gxMailboxModal'))return;
    const modal=document.createElement('div');
    modal.id='gxMailboxModal'; modal.className='gx-mailbox-modal'; modal.hidden=true;
    modal.innerHTML='<section class="gx-mailbox-dialog" role="dialog" aria-modal="true" aria-labelledby="gxMailboxTitle"><header class="gx-mailbox-head"><h1 id="gxMailboxTitle">Mi bandeja</h1><button type="button" class="gx-mailbox-close" aria-label="Cerrar">×</button></header><div class="gx-mailbox-content" id="gxMailboxContent"></div></section>';
    document.body.appendChild(modal);
    modal.addEventListener('click',e=>{if(e.target.closest('.gx-mailbox-close'))close();});
    modal.addEventListener('click',handleClick);
    modal.addEventListener('change',handleChange);
    modal.addEventListener('input',handleInput);
    modal.addEventListener('focusin',e=>{if(e.target?.id==='gxMailboxRecipientSearch'){state.pickerOpen=true;renderRecipientPicker();}});
    modal.addEventListener('submit',handleSubmit);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.open)close();});
  }
  async function open(targetMessageId=null) {
    if(!authorized())return;
    if(targetMessageId) { state.targetMessageId=String(targetMessageId); state.activeTab='inbox'; }
    else { state.targetMessageId=null; }
    injectStyles(); ensureModal(); state.open=true;
    const modal=$('#gxMailboxModal'); modal.hidden=false; document.body.classList.add('gx-mailbox-open-state');
    await render();
    if(state.targetMessageId){const card=$('[data-mail-message-id="'+CSS.escape(state.targetMessageId)+'"]');card?.scrollIntoView({behavior:'smooth',block:'center'});card?.classList.add('gx-mailbox-push-target');}
  }
  function close() {
    state.open=false; const modal=$('#gxMailboxModal'); if(modal)modal.hidden=true;
    document.body.classList.remove('gx-mailbox-open-state');
    refreshBadge();
  }
  function loadingView(){ $('#gxMailboxContent').innerHTML='<div class="gx-mailbox-loading"><span class="gx-mailbox-spinner"></span><span>Cargando…</span></div>'; }
  function emptyView(text){ return '<div class="gx-mailbox-empty"><span class="gx-mailbox-empty-icon">▱</span><strong>'+esc(text)+'</strong></div>'; }

  async function loadCreators() {
    let query=sb.from('profiles').select('id,username,full_name,team_id,manager_id,role,active').eq('active',true);
    if(role()==='manager'){
      const {data:manager,error:managerError}=await sb.from('managers').select('id').eq('user_id',userId()).eq('active',true).maybeSingle();
      if(managerError)throw managerError;
      if(!manager?.id){state.creators=[];state.teams=[];return;}
      query=query.eq('role','creator').eq('manager_id',manager.id);
    } else if(role()!=='admin') {
      state.creators=[];state.teams=[];return;
    }
    const {data,error}=await query.order('username');
    if(error)throw error;
    state.creators=data||[];
    let teamQuery=sb.from('teams').select('id,name');
    if(role()==='manager'){
      const assigned=[...new Set(state.creators.map(c=>c.team_id).filter(Boolean))];
      if(!assigned.length){state.teams=[];state.selected=[];state.selectedTeams=[];state.recipientQuery='';return;}
      teamQuery=teamQuery.in('id',assigned);
    }
    const {data:teams,error:teamError}=await teamQuery.order('name');
    if(!teamError)state.teams=teams||[];
    state.selected=[];state.selectedTeams=[];state.selectAllCreators=false;state.recipientQuery='';state.pickerOpen=false;
  }
  async function loadInbox() {
    let query=sb.from('gx_mailbox_recipients')
      .select('id,message_id,read_at,delivered_at,message:gx_mailbox_messages!inner(id,title,body,message_type,related_mission_id,created_at,status,sender_id,sender_username,sender_avatar_url,files:gx_mailbox_files(id,file_name,mime_type,size_bytes,storage_path))')
      .eq('recipient_user_id',userId()).eq('message.status','sent');
    if(state.targetMessageId)query=query.eq('message_id',state.targetMessageId);
    const {data,error}=await query.order('delivered_at',{ascending:true});
    if(error)throw error;
    state.messages=data||[];
  }
  async function loadSent() {
    const {data,error}=await sb.from('gx_mailbox_messages')
      .select('id,title,body,message_type,related_mission_id,created_at,status').eq('sender_id',userId()).eq('status','sent').order('created_at',{ascending:false}).limit(100);
    if(error)throw error;
    const messages=(data||[]).reverse();
    if(!messages.length){state.messages=[];return;}
    const ids=messages.map(m=>m.id);
    const [recipients,files]=await Promise.all([
      sb.from('gx_mailbox_recipients').select('message_id,recipient_user_id,read_at').in('message_id',ids),
      sb.from('gx_mailbox_files').select('message_id,id,file_name,mime_type,size_bytes,storage_path').in('message_id',ids)
    ]);
    if(recipients.error)throw recipients.error;
    if(files.error)throw files.error;
    const users=[...new Set((recipients.data||[]).map(r=>r.recipient_user_id))];
    let profilesById={};
    if(users.length){const p=await sb.from('profiles').select('id,username,full_name').in('id',users);if(!p.error)profilesById=Object.fromEntries((p.data||[]).map(x=>[x.id,x]));}
    state.messages=messages.map(m=>({...m,recipients:(recipients.data||[]).filter(r=>r.message_id===m.id).map(r=>({...r,user:profilesById[r.recipient_user_id]||{}})),files:(files.data||[]).filter(f=>f.message_id===m.id)}));
  }
  async function sendMissionNotice({creatorId,title,body,missionId}={}) {
    if(!authorized()||!['admin','manager'].includes(role())) throw new Error('No tienes permiso para enviar misiones al Buzón.');
    if(!creatorId||!missionId) throw new Error('Falta el creador o la misión que se va a entregar.');
    const cleanTitle=String(title||'').trim().slice(0,120);
    const cleanBody=String(body||'').trim();
    if(!cleanTitle) throw new Error('La entrega necesita un título.');
    const [ownProfile,ownDetails]=await Promise.all([
      sb.from('profiles').select('username').eq('id',userId()).single(),
      sb.from('profile_details').select('avatar_url').eq('user_id',userId()).maybeSingle()
    ]);
    if(ownProfile.error) throw ownProfile.error;
    const {data:message,error:messageError}=await sb.from('gx_mailbox_messages').insert({
      sender_id:userId(),
      sender_username:ownProfile.data?.username||null,
      sender_avatar_url:ownDetails.data?.avatar_url||null,
      title:cleanTitle,
      body:cleanBody||null,
      message_type:'mission',
      related_mission_id:missionId,
      status:'draft'
    }).select('id').single();
    if(messageError) throw messageError;
    let sentCommitted=false;
    try {
      const recipient=await sb.from('gx_mailbox_recipients').insert({
        message_id:message.id,
        sender_id:userId(),
        recipient_user_id:creatorId
      });
      if(recipient.error) throw recipient.error;
      const sent=await sb.from('gx_mailbox_messages')
        .update({status:'sent',sent_at:new Date().toISOString()})
        .eq('id',message.id).eq('sender_id',userId()).select('id').maybeSingle();
      if(sent.error) throw sent.error;
      if(!sent.data?.id) throw new Error('No se confirmó la entrega de la misión.');
      sentCommitted=true;
      window.dispatchEvent(new Event('grayxon:mailbox-refresh'));
      return {ok:true,messageId:message.id};
    } catch(error) {
      if(!sentCommitted){
        const cleanup=await sb.from('gx_mailbox_messages').delete().eq('id',message.id).eq('sender_id',userId()).eq('status','draft');
        if(cleanup.error) console.error('Buzón: no se pudo limpiar el borrador de misión',cleanup.error);
      }
      throw error;
    }
  }

  async function render() {
    const root=$('#gxMailboxContent'); if(!root)return;
    if(!authorized()){root.innerHTML=emptyView('Inicia sesión para consultar tu bandeja.');return;}
    loadingView();
    try {
      if(role()==='creator'){await loadInbox();root.innerHTML=renderInbox();root.scrollTop=root.scrollHeight;}
      else if(state.activeTab==='inbox'){await loadInbox();root.innerHTML=renderSender();root.scrollTop=root.scrollHeight;}
      else {await Promise.all([loadCreators(),loadSent()]);root.innerHTML=renderSender();if(state.activeTab==='history')root.scrollTop=root.scrollHeight;}
    } catch(e) {
      console.error('Buzón:',e);
      root.innerHTML='<div class="gx-mailbox-error">No se pudo cargar Buzón. '+esc(e?.message||'Inténtalo nuevamente.')+'</div>';
    }
  }
  function colorClass(id,index) {
    const palette=['blue','violet','teal','rose','amber','indigo','green'];
    return 'gx-mailbox-tone-'+palette[(Number(index)||0)%palette.length];
  }
  function renderInbox() {
    if(!state.messages.length)return emptyView('Todavía no tienes mensajes ni archivos en tu bandeja.');
    return '<div class="gx-mailbox-list">'+state.messages.map((row,index)=>{
      const m=row.message||{},files=m.files||[],username=m.sender_username?'@'+m.sender_username:'@usuario';
      const avatar=m.sender_avatar_url?'<img src="'+esc(m.sender_avatar_url)+'" alt="" loading="lazy">':'<span>@</span>';
      const mission=m.message_type==='mission'&&m.related_mission_id;const body=m.body?'<p class="gx-mailbox-message-body">'+esc(m.body)+'</p>':'';const action=mission?'<div class="gx-mailbox-mission-action"><button type="button" class="gx-mailbox-open-mission" data-mail-open-mission="'+esc(m.related_mission_id)+'">Abrir misión <span aria-hidden="true">→</span></button></div>':'';return '<article class="gx-mailbox-card '+colorClass(m.id,index)+' '+(!row.read_at?'is-unread':'')+'" data-mail-recipient="'+esc(row.id)+'" data-mail-message-id="'+esc(m.id)+'"><div class="gx-mailbox-sender"><span class="gx-mailbox-sender-avatar">'+avatar+'</span><strong class="gx-mailbox-sender-username">'+esc(username)+'</strong></div><div class="gx-mailbox-card-top"><strong>'+esc(m.title||'Sin título')+'</strong><time>'+esc(fmtDate(m.created_at))+'</time></div>'+body+action+'<div class="gx-mailbox-files">'+files.map(fileMarkup).join('')+'</div><div class="gx-mailbox-card-foot">'+(!row.read_at?'<span class="gx-mailbox-unread-label">Nuevo</span>':'<span class="gx-mailbox-read-label">Recibido</span>')+'</div></article>';
    }).join('')+'</div>';
  }
  function fileMarkup(f) {
    const icon=String(f.mime_type||'').startsWith('video/')?'▶':String(f.mime_type||'').startsWith('image/')?'▧':f.mime_type==='application/pdf'?'PDF':'▤';
    return '<div class="gx-mailbox-file"><span class="gx-mailbox-file-icon">'+icon+'</span><span class="gx-mailbox-file-copy"><strong>'+esc(f.file_name)+'</strong><small>'+esc(fmtSize(f.size_bytes))+'</small></span><button type="button" class="gx-mailbox-view-file" data-mail-file="'+esc(f.id)+'" data-mail-path="'+esc(f.storage_path)+'" data-mail-name="'+esc(f.file_name)+'" data-mail-mime="'+esc(f.mime_type)+'">Ver</button></div>';
  }
  function recipientPickerMarkup() {
    const q=String(state.recipientQuery||'').trim().toLocaleLowerCase('es');
    const teams=state.teams.filter(t=>!q||t.name.toLocaleLowerCase('es').includes(q));
    const people=state.creators.filter(p=>{
      const hay=[p.username,p.full_name,p.role].filter(Boolean).join(' ').toLocaleLowerCase('es');
      return !q||hay.includes(q);
    }).slice(0,60);
    const allOption=role()==='admin'&&!q?'<button type="button" class="gx-mailbox-picker-option gx-mailbox-all-option" data-mail-all="1"><span><strong>Todos los creadores activos</strong><small>Enviar a todos los creadores activos</small></span></button>':'';
    const teamOptions=teams.map(t=>'<button type="button" class="gx-mailbox-picker-option" data-mail-team="'+esc(t.id)+'"><span><strong>'+esc(t.name)+'</strong><small>Equipo · '+state.creators.filter(p=>p.role==='creator'&&p.team_id===t.id).length+' creadores activos</small></span><span class="gx-mailbox-picker-check">'+(state.selectedTeams.includes(t.id)?'✓':'＋')+'</span></button>').join('');
    const peopleOptions=people.map(p=>'<button type="button" class="gx-mailbox-picker-option" data-mail-person="'+esc(p.id)+'"><span><strong>'+esc(p.full_name||p.username||'Usuario')+'</strong><small>@'+esc(p.username||'sin_usuario')+' · '+esc(({admin:'Administrador',manager:'Manager',creator:'Creador'})[p.role]||p.role||'Usuario')+'</small></span><span class="gx-mailbox-picker-check">'+(state.selected.includes(p.id)?'✓':'＋')+'</span></button>').join('');
    if(!allOption&&!teamOptions&&!peopleOptions)return '<div class="gx-mailbox-picker-empty">No encontramos coincidencias.</div>';
    return allOption+(teamOptions?'<div class="gx-mailbox-picker-section">Equipos</div>'+teamOptions:'')+(peopleOptions?'<div class="gx-mailbox-picker-section">Personas</div>'+peopleOptions:'');
  }
  function renderRecipientPicker() {
    const chips=$('#gxMailboxRecipientChips');
    if(chips){
      const allChip=state.selectAllCreators?'<span class="gx-mailbox-recipient-chip is-all">Todos los creadores activos<button type="button" data-mail-remove-all="1" aria-label="Quitar todos">×</button></span>':'';
      const teamChips=state.teams.filter(t=>state.selectedTeams.includes(t.id)).map(t=>'<span class="gx-mailbox-recipient-chip is-team">'+esc(t.name)+'<button type="button" data-mail-remove-team="'+esc(t.id)+'" aria-label="Quitar equipo">×</button></span>');
      const personChips=state.creators.filter(p=>state.selected.includes(p.id)).map(p=>'<span class="gx-mailbox-recipient-chip">'+esc(p.full_name||p.username||'Usuario')+'<button type="button" data-mail-remove-person="'+esc(p.id)+'" aria-label="Quitar persona">×</button></span>');
      chips.innerHTML=allChip+teamChips.join('')+personChips.join('');
    }
    const dropdown=$('#gxMailboxRecipientOptions');
    if(dropdown){dropdown.innerHTML=recipientPickerMarkup();dropdown.hidden=!state.pickerOpen;}
  }
  function renderSender() {
    const compose='<form class="gx-mailbox-compose" id="gxMailboxSendForm"><div class="gx-mailbox-field"><span>Destinatarios</span><div class="gx-mailbox-recipient-control" id="gxMailboxRecipientControl"><div class="gx-mailbox-recipient-chips" id="gxMailboxRecipientChips"></div><input id="gxMailboxRecipientSearch" type="search" autocomplete="off" placeholder="Busca equipos o personas…"><div id="gxMailboxRecipientOptions" class="gx-mailbox-recipient-options" hidden></div></div><small class="gx-mailbox-recipient-hint">Selecciona uno o varios equipos, personas o ambos. Los equipos incluyen a todos sus creadores activos.</small></div><label class="gx-mailbox-field"><span>Título</span><input id="gxMailboxTitleInput" maxlength="120" required placeholder="Escribe el título del envío"></label><label class="gx-mailbox-field"><span>Archivos</span><input id="gxMailboxFiles" type="file" multiple required></label><div id="gxMailboxFilePreview" class="gx-mailbox-file-preview"></div><div class="gx-mailbox-form-actions"><small>Hasta 100 MB por archivo.</small><button type="submit" class="gx-mailbox-send">Enviar archivos</button></div><p id="gxMailboxFeedback" class="gx-mailbox-feedback" aria-live="polite"></p></form>';
    const history=state.messages.length?'<div class="gx-mailbox-history">'+state.messages.map((m,index)=>'<article class="gx-mailbox-card '+colorClass(m.id,index)+'"><div class="gx-mailbox-card-top"><strong>'+esc(m.title)+'</strong><time>'+esc(fmtDate(m.created_at))+'</time></div>'+(m.body?'<p class="gx-mailbox-message-body">'+esc(m.body)+'</p>':'')+(m.message_type==='mission'?'<span class="gx-mailbox-mission-tag">Misión asignada</span>':'')+'<div class="gx-mailbox-files">'+(m.files||[]).map(fileMarkup).join('')+'</div><div class="gx-mailbox-recipients">'+(m.recipients||[]).map(r=>'<span><strong>'+esc(r.user.username?'@'+r.user.username:'@usuario')+'</strong> · '+esc(r.user.full_name||'')+' · '+(r.read_at?'Visto':'Pendiente')+'</span>').join('')+'</div></article>').join('')+'</div>':emptyView('Aún no has enviado archivos.');
    const tabs='<nav class="gx-mailbox-tabs" aria-label="Buzón"><button type="button" data-mail-tab="send" class="'+(state.activeTab==='send'?'is-active':'')+'">Enviar</button><button type="button" data-mail-tab="inbox" class="'+(state.activeTab==='inbox'?'is-active':'')+'">Recibidos</button><button type="button" data-mail-tab="history" class="'+(state.activeTab==='history'?'is-active':'')+'">Historial <span>'+state.messages.length+'</span></button></nav>';
    return tabs+(state.activeTab==='inbox'?renderInbox():state.activeTab==='send'?compose:history);
  }
  function selectedRecipients() {
    const ids=new Set(state.selected);
    if(role()==='admin'&&state.selectAllCreators)state.creators.filter(p=>p.role==='creator').forEach(p=>ids.add(p.id));
    state.creators.filter(p=>p.role==='creator'&&state.selectedTeams.includes(p.team_id)).forEach(p=>ids.add(p.id));
    return [...ids];
  }
  async function handleSubmit(e) {
    if(e.target?.id!=='gxMailboxSendForm')return;
    e.preventDefault();
    const feedback=$('#gxMailboxFeedback'),button=e.target.querySelector('[type=submit]');
    const title=$('#gxMailboxTitleInput')?.value.trim(),files=[...($('#gxMailboxFiles')?.files||[])],recipients=selectedRecipients();
    if(!title)return;
    if(!recipients.length){feedback.textContent='Selecciona al menos una persona o un equipo con destinatarios.';return;}
    if(!files.length){feedback.textContent='Adjunta al menos un archivo.';return;}
    const emptyFile=files.find(f=>f.size===0);
    if(emptyFile){feedback.textContent=emptyFile.name+' está vacío y no se puede adjuntar.';return;}
    const invalid=files.find(f=>f.size>MAX_FILE_BYTES);
    if(invalid){feedback.textContent=invalid.name+' supera el límite de 100 MB.';return;}
    button.disabled=true;button.textContent='Enviando…';feedback.textContent='Preparando archivos…';
    let messageId=null, sentCommitted=false; const uploadedPaths=[];
    try {
      const [ownProfile,ownDetails]=await Promise.all([
        sb.from('profiles').select('username').eq('id',userId()).single(),
        sb.from('profile_details').select('avatar_url').eq('user_id',userId()).maybeSingle()
      ]);
      if(ownProfile.error)throw ownProfile.error;
      const senderUsername=ownProfile.data?.username||null;
      const senderAvatarUrl=ownDetails.data?.avatar_url||null;
      const {data:message,error:messageError}=await sb.from('gx_mailbox_messages').insert({sender_id:userId(),sender_username:senderUsername,sender_avatar_url:senderAvatarUrl,title,status:'draft'}).select('id').single();
      if(messageError)throw messageError; messageId=message.id;
      const metadata=[];
      for(let i=0;i<files.length;i++){
        const f=files[i],safe=f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100),path=messageId+'/'+crypto.randomUUID()+'-'+safe;
        feedback.textContent='Subiendo '+(i+1)+' de '+files.length+'…';
        // Registrar la ruta antes de la petición: cubre timeouts donde el servidor
        // alcanza a guardar el objeto pero el navegador no recibe la confirmación.
        uploadedPaths.push(path);
        const {error}=await sb.storage.from(BUCKET).upload(path,f,{upsert:false,contentType:f.type||'application/octet-stream'});
        if(error)throw error;
        metadata.push({message_id:messageId,uploaded_by:userId(),storage_path:path,file_name:f.name,mime_type:f.type||'application/octet-stream',size_bytes:f.size});
      }
      const fileInsert=await sb.from('gx_mailbox_files').insert(metadata);if(fileInsert.error)throw fileInsert.error;
      const recipientInsert=await sb.from('gx_mailbox_recipients').insert(recipients.map(id=>({message_id:messageId,sender_id:userId(),recipient_user_id:id})));
      if(recipientInsert.error)throw recipientInsert.error;
      const sent=await sb.from('gx_mailbox_messages').update({status:'sent',sent_at:new Date().toISOString()}).eq('id',messageId).eq('sender_id',userId()).select('id').maybeSingle();
      if(sent.error)throw sent.error;
      if(!sent.data?.id)throw new Error('No se confirmó el cambio del mensaje a enviado.');
      sentCommitted=true;
      feedback.textContent='Archivos enviados correctamente.';
      await render();
    } catch(error) {
      console.error('Buzón envío:',error);
      if(sentCommitted){
        // El envío ya quedó confirmado en la base de datos: nunca borrar archivos
        // ni mostrar un fallo de envío por un error posterior al recargar la vista.
        alert('Los archivos sí fueron enviados. No se pudo actualizar la vista; vuelve a abrir Mi bandeja para consultar el historial.');
        return;
      }
      let cleanupFailed=false;
      if(messageId){
        if(uploadedPaths.length){
          const cleanup=await sb.storage.from(BUCKET).remove(uploadedPaths);
          if(cleanup.error){cleanupFailed=true;console.error('Buzón: no se pudieron limpiar archivos temporales',cleanup.error);}
        }
        // Si Storage no confirma la limpieza, conservar el borrador como ancla
        // privada para permitir una limpieza posterior; no dejar objetos huérfanos.
        if(!cleanupFailed){
          const discard=await sb.from('gx_mailbox_messages').delete().eq('id',messageId).eq('sender_id',userId()).eq('status','draft');
          if(discard.error)console.error('Buzón: no se pudo descartar el borrador',discard.error);
        }
      }
      feedback.textContent='No se pudo completar el envío: '+(error?.message||'Error inesperado')+'. '+(cleanupFailed?'El borrador se conservó de forma privada porque Storage no confirmó la limpieza.':'Se intentó limpiar el borrador y sus archivos temporales.');
    } finally { if(button.isConnected){button.disabled=false;button.textContent='Enviar archivos';} }
  }
  async function handleChange(e) {
    if(e.target?.id==='gxMailboxFiles'){
      const files=[...e.target.files||[]];
      $('#gxMailboxFilePreview').innerHTML=files.map(f=>'<span>'+esc(f.name)+' · '+esc(fmtSize(f.size))+'</span>').join('');
    }
  }
  function handleInput(e) {
    if(e.target?.id==='gxMailboxRecipientSearch'){
      state.recipientQuery=e.target.value;
      state.pickerOpen=true;
      renderRecipientPicker();
    }
  }
  async function handleClick(e) {
    const tab=e.target.closest('[data-mail-tab]');if(tab){state.activeTab=tab.dataset.mailTab;state.targetMessageId=null;await render();return;}
    const removePerson=e.target.closest('[data-mail-remove-person]');
    if(removePerson){state.selected=state.selected.filter(id=>id!==removePerson.dataset.mailRemovePerson);renderRecipientPicker();return;}
    if(e.target.closest('[data-mail-remove-all]')){state.selectAllCreators=false;renderRecipientPicker();return;}
    const removeTeam=e.target.closest('[data-mail-remove-team]');
    if(removeTeam){state.selectedTeams=state.selectedTeams.filter(id=>id!==removeTeam.dataset.mailRemoveTeam);renderRecipientPicker();return;}
    const choosePerson=e.target.closest('[data-mail-person]');
    if(choosePerson){const id=choosePerson.dataset.mailPerson;state.selected=state.selected.includes(id)?state.selected.filter(x=>x!==id):[...state.selected,id];state.selectAllCreators=false;renderRecipientPicker();return;}
    const chooseTeam=e.target.closest('[data-mail-team]');
    if(chooseTeam){const id=chooseTeam.dataset.mailTeam;state.selectedTeams=state.selectedTeams.includes(id)?state.selectedTeams.filter(x=>x!==id):[...state.selectedTeams,id];renderRecipientPicker();return;}
    if(e.target.closest('[data-mail-all]')){state.selectAllCreators=!state.selectAllCreators;state.selectedTeams=[];state.selected=[];renderRecipientPicker();return;}
    if(e.target.closest('#gxMailboxRecipientSearch')){state.pickerOpen=true;renderRecipientPicker();return;}
    if(!e.target.closest('#gxMailboxRecipientControl')&&state.pickerOpen){state.pickerOpen=false;renderRecipientPicker();}
    const missionAction=e.target.closest('[data-mail-open-mission]');
    if(missionAction){
      const missionId=missionAction.dataset.mailOpenMission;
      const card=missionAction.closest('[data-mail-recipient]');
      const row=card?state.messages.find(x=>x.id===card.dataset.mailRecipient):null;
      if(row&&!row.read_at){
        const readAt=new Date().toISOString();
        const read=await sb.from('gx_mailbox_recipients').update({read_at:readAt}).eq('id',row.id).eq('recipient_user_id',userId());
        if(!read.error){row.read_at=readAt;card.classList.remove('is-unread');refreshBadge();}
      }
      close();
      window.dispatchEvent(new CustomEvent('gx:open-mission',{detail:{missionId}}));
      return;
    }
    const card=e.target.closest('[data-mail-recipient]');
    if(card&&!e.target.closest('[data-mail-file]')){
      const id=card.dataset.mailRecipient;
      const row=state.messages.find(x=>x.id===id);
      if(row&&!row.read_at){const {error}=await sb.from('gx_mailbox_recipients').update({read_at:new Date().toISOString()}).eq('id',id).eq('recipient_user_id',userId());if(!error){row.read_at=new Date().toISOString();card.classList.remove('is-unread');$('.gx-mailbox-card-foot',card).innerHTML='<span class="gx-mailbox-read-label">Recibido</span>';refreshBadge();}}
    }
    const file=e.target.closest('[data-mail-file]');
    if(file){
      try {
        const parentCard=file.closest('[data-mail-recipient]');
        if(parentCard){
          const recipientId=parentCard.dataset.mailRecipient;
          const row=state.messages.find(x=>x.id===recipientId);
          if(row&&!row.read_at){
            const readAt=new Date().toISOString();
            const read=await sb.from('gx_mailbox_recipients').update({read_at:readAt}).eq('id',recipientId).eq('recipient_user_id',userId());
            if(read.error)throw read.error;
            row.read_at=readAt;
            parentCard.classList.remove('is-unread');
            $('.gx-mailbox-card-foot',parentCard).innerHTML='<span class="gx-mailbox-read-label">Recibido</span>';
            refreshBadge();
          }
        }
        const [viewLink,downloadLink]=await Promise.all([
          sb.storage.from(BUCKET).createSignedUrl(file.dataset.mailPath,300,{download:false}),
          sb.storage.from(BUCKET).createSignedUrl(file.dataset.mailPath,300,{download:true})
        ]);
        if(viewLink.error||!viewLink.data?.signedUrl)throw viewLink.error||new Error('No se pudo generar el enlace.');
        if(downloadLink.error||!downloadLink.data?.signedUrl)throw downloadLink.error||new Error('No se pudo generar el enlace de descarga.');
        const mime=file.dataset.mailMime||'',url=viewLink.data.signedUrl,downloadUrl=downloadLink.data.signedUrl,name=file.dataset.mailName||'archivo';
        if(mime.startsWith('image/')||mime.startsWith('video/')||mime==='application/pdf'){
          const viewer=document.createElement('div');viewer.className='gx-mailbox-viewer';
          const content=mime.startsWith('image/')?'<img src="'+esc(url)+'" alt="'+esc(name)+'">':mime.startsWith('video/')?'<video controls playsinline src="'+esc(url)+'"></video>':'<iframe title="'+esc(name)+'" src="'+esc(url)+'"></iframe>';
          viewer.innerHTML='<div class="gx-mailbox-viewer-panel"><div class="gx-mailbox-viewer-toolbar"><button type="button" class="gx-mailbox-viewer-close">Cerrar</button><a class="gx-mailbox-viewer-download" href="'+esc(downloadUrl)+'" target="_blank" rel="noopener" download="'+esc(name)+'">Descargar</a></div>'+content+'</div>';
          viewer.addEventListener('click',ev=>{if(ev.target===viewer||ev.target.closest('.gx-mailbox-viewer-close'))viewer.remove();});
          document.body.appendChild(viewer);
        } else {const a=document.createElement('a');a.href=downloadUrl;a.target='_blank';a.rel='noopener';a.click();}
      } catch(error){alert(error?.message||'No se pudo abrir el archivo.');}
    }
  }
  // Handle mailbox push clicks in an already-open authenticated portal.
  // This takes precedence over the generic notification navigation handler only for this destination.
  navigator.serviceWorker?.addEventListener('message', async event => {
    const data=event.data||{};
    if(data.type!=='GRAYXON_NOTIFICATION_NAVIGATE_REQUEST')return;
    let url;
    try { url=new URL(data.url,location.origin); } catch (_) { return; }
    if(url.searchParams.get('page')!=='mailbox'||url.searchParams.get('grayxonPush')!=='1')return;
    if(!authorized())return;
    event.stopImmediatePropagation();
    try {
      await open(url.searchParams.get('target'));
      const clean=url.pathname+url.hash;
      history.replaceState({},'',clean);
      event.ports?.[0]?.postMessage({authenticated:true,handled:true});
    } catch(error) {
      console.error('Buzón: no se pudo abrir desde push',error);
      event.ports?.[0]?.postMessage({authenticated:true,handled:false});
    }
  }, true);

  async function openIfAuthChanged() {
    if(!authorized()){ $('#gxMailboxOpen')?.remove(); if(state.open)close(); return; }
    if(!state.backendReady && Date.now()-state.backendCheckAt>5000){
      state.backendCheckAt=Date.now();
      try { const check=await sb.from('gx_mailbox_messages').select('id').limit(1); if(check.error) throw check.error; state.backendReady=true; }
      catch(e) { return; }
    }
    ensureButton();
  }
  async function boot() {
    injectStyles();
    const observer=new MutationObserver(()=>{openIfAuthChanged();});
    observer.observe(document.body,{attributes:true,attributeFilter:['class','data-grayxon-page']});
    let tries=0; const timer=setInterval(()=>{openIfAuthChanged();if(++tries>120)clearInterval(timer);},250);
    window.addEventListener('grayxon:mailbox-refresh',refreshBadge);
    openIfAuthChanged();
    const params=new URLSearchParams(location.search);
    if(params.get('grayxonPush')==='1'&&params.get('page')==='mailbox'){
      const target=params.get('target');
      const tryOpen=()=>{if(authorized()&&state.backendReady){open(target);return true;}return false;};
      if(!tryOpen()){
        const authObserver=new MutationObserver(()=>{if(tryOpen())authObserver.disconnect();});
        authObserver.observe(document.body,{attributes:true,attributeFilter:['class','data-grayxon-page']});
        let attempts=0;const wait=setInterval(()=>{if(tryOpen()||++attempts>=80){clearInterval(wait);authObserver.disconnect();}},250);
      }
      params.delete('grayxonPush');params.delete('page');params.delete('target');
      const clean=location.pathname+(params.toString()?'?'+params.toString():'')+location.hash;
      history.replaceState({},'',clean);
    }
  }

  window.GXMailbox={initialized:true,open,close,refreshBadge,render,sendMissionNotice};
  window.grayxonMailboxOpen=open;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();