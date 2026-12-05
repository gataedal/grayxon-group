(function(){
  'use strict';
  if(window.__gxCreatorMyTeamV2) return;
  window.__gxCreatorMyTeamV2 = true;
  const FUNCTION_NAME = 'creator-team-contacts';
  const AGENCY_PHONE = '+57 312 628 3007';
  function esc(value){return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function phoneHref(value){const digits=String(value||'').replace(/\D/g,'');return digits.length>=11?'https://wa.me/'+digits:'';}
  function initials(value){return String(value||'GX').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'GX';}
  function card(person,kind){
    const name=person?.name||(kind==='admin'?'Administrador':kind==='agency'?'GRAYXON GROUP':'Manager asignado');
    const teamName=kind==='manager'?(String(person?.team_name||'Equipo por confirmar').replace(/^team\s+/i,'').trim()||'Equipo por confirmar'):name;
    const title=kind==='manager'?name+' - '+teamName:teamName;
    const subtitle=kind==='manager'?'Manager asignado':'';
    const role=person?.role||(kind==='agency'?'Agencia TikTok LIVE':kind==='admin'?'Administrador':'Manager asignado');
    const avatar=kind==='agency'?'./assets/grayxon-logo.png':person?.avatar_url||'';
    const phone=person?.phone||(kind==='agency'?AGENCY_PHONE:'');
    const href=phoneHref(phone);
    return '<article class="gx-my-team-card gx-my-team-'+kind+'">'+
      '<div class="gx-my-team-avatar">'+(avatar?'<img src="'+esc(avatar)+'" alt="" loading="lazy" onerror="this.remove()">':'<span>'+esc(initials(name))+'</span>')+'</div>'+
      '<div class="gx-my-team-copy">'+(kind==='manager'?'<h2>'+esc(title)+'</h2><span class="gx-my-team-role gx-my-team-manager-label">'+esc(subtitle)+'</span>':'<span class="gx-my-team-role">'+esc(role)+'</span><h2>'+esc(title)+'</h2>')+'</div>'+
      (href?'<a class="gx-my-team-whatsapp" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer" aria-label="Contactar a '+esc(name)+' por WhatsApp"><span aria-hidden="true">◉</span><span>WhatsApp</span></a>':'<span class="gx-my-team-no-contact">Contacto no disponible</span>')+
    '</article>';
  }
  function styles(){
    if(document.getElementById('gx-my-team-styles'))return;
    const style=document.createElement('style');style.id='gx-my-team-styles';
    style.textContent=[
      '#my-team{width:100%;max-width:none;min-width:0;box-sizing:border-box}',
      '.gx-my-team-page{width:100%;max-width:none;margin:0;padding:4px 0 28px;box-sizing:border-box}',
      '.gx-my-team-heading{display:flex;align-items:center;gap:13px;margin:0 0 20px;padding:4px 0 18px;border-bottom:1px solid #29323c;min-height:0}',
      '.gx-my-team-heading h1{order:1;margin:0;color:#25dce1;font-size:clamp(16px,2.4vw,20px);font-weight:850;letter-spacing:.22em;line-height:1.25}',
      '#my-team .gx-my-team-heading .gx-creator-section-kicker{color:#25dce1!important;font-size:clamp(15px,2.2vw,19px)!important;font-weight:850!important;letter-spacing:.16em!important;line-height:1.25!important;text-transform:uppercase!important}',
      '#my-team .gx-my-team-heading #gxCreatorBackButton{position:absolute!important;right:0!important;top:0!important;transform:none!important;display:grid!important;place-items:center!important;z-index:6!important}',
      '.gx-my-team-manager-label{align-self:center;width:100%;text-align:center;letter-spacing:.04em!important;text-transform:none!important;font-size:10px!important;color:#b8a9d9!important}',
      '.gx-my-team-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:10px;width:100%}',
      '.gx-my-team-card{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;min-width:0;min-height:112px;padding:12px 10px;box-sizing:border-box;border:1px solid #30323c;border-radius:15px;background:linear-gradient(155deg,#17191f 0%,#0d0f13 72%);box-shadow:0 9px 22px rgba(0,0,0,.16);text-align:left}',
      '.gx-my-team-avatar{display:grid;place-items:center;width:52px;height:52px;flex:0 0 52px;overflow:hidden;border:1px solid rgba(182,154,255,.45);border-radius:50%;background:#000;color:#d9caff;font-size:16px;font-weight:800}',
      '.gx-my-team-avatar img{display:block;width:100%;height:100%;object-fit:cover}',
      ' .gx-my-team-agency .gx-my-team-avatar{border-radius:50%;background:#000;padding:5px;border-color:#4b4658}',
      '.gx-my-team-agency .gx-my-team-avatar img{object-fit:contain}',
      '.gx-my-team-copy{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;width:auto;flex:1}',
      '.gx-my-team-role{color:#b8a9d9;font-size:9px;font-weight:850;letter-spacing:.1em;text-transform:uppercase;line-height:1.35}',
      '.gx-my-team-copy h2{margin:0;color:#f4f5f7;font-size:clamp(12px,1.5vw,17px);line-height:1.25;overflow-wrap:anywhere}',
      '.gx-my-team-subtitle{margin:0;color:#9299a5;font-size:10px;line-height:1.3;overflow-wrap:anywhere}',
      '.gx-my-team-whatsapp{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:0 0 auto;min-height:32px;margin:0;padding:0 9px;box-sizing:border-box;border:1px solid rgba(74,204,165,.35);border-radius:10px;background:rgba(31,135,105,.12);color:#8de2c4;text-decoration:none;font-size:10px;font-weight:750;white-space:nowrap}',
      '.gx-my-team-no-contact{display:flex;align-items:center;justify-content:center;min-height:30px;color:#777f8b;font-size:9px;text-align:left}',
      '.gx-my-team-state{grid-column:1/-1;padding:16px;border:1px solid #292d35;border-radius:14px;background:#101216;color:#aeb4bf;text-align:center;font-size:12px}',
      '@media(max-width:620px){.gx-my-team-page{padding-top:0}.gx-my-team-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;overflow:visible;padding:0}.gx-my-team-card{display:grid;grid-template-columns:38px minmax(0,1fr);grid-template-areas:"avatar copy" "contact contact";align-items:center;gap:7px;min-height:0;padding:10px 8px;border-radius:13px}.gx-my-team-avatar{grid-area:avatar;width:38px;height:38px;flex-basis:38px}.gx-my-team-copy{grid-area:copy;gap:3px}.gx-my-team-role{font-size:7px;letter-spacing:.055em}.gx-my-team-copy h2{font-size:11px;line-height:1.2}.gx-my-team-subtitle{font-size:8px}.gx-my-team-whatsapp,.gx-my-team-no-contact{grid-area:contact;width:100%;min-height:29px;margin-top:2px;padding:0 5px;font-size:9px;gap:4px;border-radius:9px}.gx-my-team-heading{gap:9px;margin-bottom:16px;padding-bottom:14px}.gx-my-team-heading h1{font-size:16px;letter-spacing:.14em}}',
    ].join('\n');
    document.head.appendChild(style);
  }
  async function loadContacts(){
    const client=window.GRAYXON_SUPABASE_CLIENT;const config=window.GRAYXON_CONFIG||{};
    if(!client)throw new Error('No se pudo conectar con tu sesión.');
    const {data,error}=await client.auth.getSession();const token=data?.session?.access_token;
    if(error||!token)throw new Error('Tu sesión no está disponible. Vuelve a iniciar sesión.');
    const response=await fetch(config.SUPABASE_URL+'/functions/v1/'+FUNCTION_NAME,{method:'GET',headers:{'apikey':config.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+token}});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.error||'No fue posible cargar los contactos del equipo.');
    return result;
  }
  function heading(){return '<div class="gx-my-team-heading"><h1>GRAYXON · MI EQUIPO</h1></div>';}
  window.grayxonRenderMyTeam=async function(){
    styles();const root=document.getElementById('my-team');if(!root)return;
    root.innerHTML='<div class="gx-my-team-page">'+heading()+'<div class="gx-my-team-grid"><div class="gx-my-team-state">Cargando tu equipo…</div></div></div>';
    try{
      const data=await loadContacts();if(document.body.dataset.grayxonPage!=='my-team')return;
      const cards=[];if(data.manager)cards.push(card(data.manager,'manager'));
      cards.push(card(data.admin||{name:'Administrador',role:'Administrador'},'admin'));
      cards.push(card(data.agency||{name:'GRAYXON GROUP',role:'Agencia TikTok LIVE',phone:AGENCY_PHONE},'agency'));
      root.innerHTML='<div class="gx-my-team-page">'+heading()+'<div class="gx-my-team-grid">'+cards.join('')+'</div></div>';
    }catch(error){
      console.warn('Grayxon · Mi equipo:',error);
      const fallbackCards=card({name:'Administrador',role:'Administrador'},'admin')+card({name:'GRAYXON GROUP',role:'Agencia TikTok LIVE',phone:AGENCY_PHONE},'agency');
      root.innerHTML='<div class="gx-my-team-page">'+heading()+'<div class="gx-my-team-grid"><div class="gx-my-team-state">No pudimos cargar los datos de contacto. Puedes volver a intentarlo más tarde.</div>'+fallbackCards+'</div></div>';
    }
  };
})();