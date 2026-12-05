(function(){
  'use strict';
  if(window.__gxCreatorMyTeamV1) return;
  window.__gxCreatorMyTeamV1 = true;
  const FUNCTION_NAME = 'creator-team-contacts';
  const AGENCY_PHONE = '+57 312 628 3007';
  let lastLoad = null;
  function esc(value){return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function phoneHref(value){const digits=String(value||'').replace(/\D/g,'');return digits.length>=10?'https://wa.me/'+digits:'';}
  function initials(value){return String(value||'GX').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'GX';}
  function card(person,kind){
    const name=person?.name||(kind==='admin'?'Administrador':kind==='agency'?'GRAYXON GROUP':'Manager asignado');
    const role=person?.role||'';
    const avatar=kind==='agency'?'./assets/grayxon-logo.png':person?.avatar_url||'';
    const phone=person?.phone||(kind==='agency'?AGENCY_PHONE:'');
    const href=phoneHref(phone);
    return \`<article class="gx-my-team-card gx-my-team-\${kind}">
      <div class="gx-my-team-avatar">\${avatar?\`<img src="\${esc(avatar)}" alt="" loading="lazy" onerror="this.remove()">\`:\`<span>\${esc(initials(name))}</span>\`}</div>
      <div class="gx-my-team-copy"><span class="gx-my-team-role">\${esc(role)}</span><h2>\${esc(name)}</h2></div>
      \${href?\`<a class="gx-my-team-whatsapp" href="\${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="Contactar a \${esc(name)} por WhatsApp"><span aria-hidden="true">◉</span><span>WhatsApp</span></a>\`:'<span class="gx-my-team-no-contact">Contacto no disponible</span>'}
    </article>\`;
  }
  function styles(){
    if(document.getElementById('gx-my-team-styles'))return;
    const style=document.createElement('style');style.id='gx-my-team-styles';
    style.textContent=\`
      #my-team{width:100%;max-width:none;box-sizing:border-box}
      .gx-my-team-page{width:100%;max-width:none;margin:0;padding:4px 0 28px;box-sizing:border-box}
      .gx-my-team-heading{display:flex;align-items:center;gap:12px;margin:0 0 20px;padding:0 2px}
      .gx-my-team-heading-mark{width:4px;height:28px;border-radius:8px;background:linear-gradient(180deg,#b69aff,#5edbe2)}
      .gx-my-team-heading h1{margin:0;color:#f5f6f8;font-size:clamp(20px,3vw,27px);font-weight:800;letter-spacing:.055em}
      .gx-my-team-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;width:100%}
      .gx-my-team-card{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:13px;min-width:0;min-height:250px;padding:23px 17px 18px;box-sizing:border-box;border:1px solid #30323c;border-radius:19px;background:linear-gradient(155deg,#17191f 0%,#0d0f13 72%);box-shadow:0 12px 30px rgba(0,0,0,.18);text-align:center}
      .gx-my-team-avatar{display:grid;place-items:center;width:92px;height:92px;flex:0 0 92px;overflow:hidden;border:1px solid rgba(182,154,255,.45);border-radius:50%;background:linear-gradient(145deg,#25202f,#11151b);color:#d9caff;font-size:24px;font-weight:800}
      .gx-my-team-avatar img{display:block;width:100%;height:100%;object-fit:cover}
      .gx-my-team-agency .gx-my-team-avatar{border-radius:22px;background:#fff;padding:10px}
      .gx-my-team-copy{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%}
      .gx-my-team-role{color:#a99bc8;font-size:10px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
      .gx-my-team-copy h2{margin:0;color:#f4f5f7;font-size:17px;line-height:1.3;overflow-wrap:anywhere}
      .gx-my-team-whatsapp{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;margin-top:auto;padding:0 17px;border:1px solid rgba(74,204,165,.35);border-radius:12px;background:rgba(31,135,105,.12);color:#8de2c4;text-decoration:none;font-size:12px;font-weight:750}
      .gx-my-team-whatsapp:hover{background:rgba(31,135,105,.2);border-color:rgba(74,204,165,.6)}
      .gx-my-team-no-contact{margin-top:auto;color:#777f8b;font-size:11px}
      .gx-my-team-state{grid-column:1/-1;padding:22px;border:1px solid #292d35;border-radius:15px;background:#101216;color:#aeb4bf;text-align:center;font-size:13px}
      @media(max-width:760px){.gx-my-team-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.gx-my-team-card{min-height:226px;padding:18px 12px 15px}.gx-my-team-avatar{width:78px;height:78px;flex-basis:78px}}
      @media(max-width:480px){.gx-my-team-page{padding:0 0 22px}.gx-my-team-heading{margin-bottom:15px}.gx-my-team-grid{grid-template-columns:1fr;gap:10px}.gx-my-team-card{display:grid;grid-template-columns:66px minmax(0,1fr);grid-template-rows:auto auto;align-items:center;min-height:116px;padding:14px;gap:7px 13px;text-align:left}.gx-my-team-avatar{grid-row:1/3;width:64px;height:64px;flex-basis:64px}.gx-my-team-copy{align-self:end}.gx-my-team-copy h2{font-size:15px}.gx-my-team-role{font-size:9px}.gx-my-team-whatsapp,.gx-my-team-no-contact{grid-column:2;justify-self:start;align-self:start;min-height:34px;margin-top:0;padding:0 12px;font-size:11px}.gx-my-team-agency .gx-my-team-avatar{border-radius:17px}}
    \`;
    document.head.appendChild(style);
  }
  async function loadContacts(){
    if(lastLoad)return lastLoad;
    lastLoad=(async()=>{
      const client=window.GRAYXON_SUPABASE_CLIENT;const config=window.GRAYXON_CONFIG||{};
      const {data,error}=await client.auth.getSession();const token=data?.session?.access_token;
      if(error||!token)throw new Error('Tu sesión no está disponible. Vuelve a iniciar sesión.');
      const response=await fetch(\`\${config.SUPABASE_URL}/functions/v1/\${FUNCTION_NAME}\`,{method:'GET',headers:{'apikey':config.SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+token}});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||'No fue posible cargar los contactos del equipo.');
      return result;
    })().catch(error=>{lastLoad=null;throw error;});
    return lastLoad;
  }
  window.grayxonRenderMyTeam=async function(){
    styles();const root=document.getElementById('my-team');if(!root)return;
    root.innerHTML='<div class="gx-my-team-page"><div class="gx-my-team-heading"><span class="gx-my-team-heading-mark"></span><h1>GRAYXON · EQUIPO</h1></div><div class="gx-my-team-grid"><div class="gx-my-team-state">Cargando tu equipo…</div></div></div>';
    try{
      const data=await loadContacts();if(document.body.dataset.grayxonPage!=='my-team')return;
      const cards=[];if(data.manager)cards.push(card(data.manager,'manager'));
      cards.push(card(data.admin||{name:'Administrador',role:'Administrador'},'admin'));
      cards.push(card(data.agency||{name:'GRAYXON GROUP',role:'Agencia TikTok LIVE',phone:AGENCY_PHONE},'agency'));
      root.innerHTML='<div class="gx-my-team-page"><div class="gx-my-team-heading"><span class="gx-my-team-heading-mark"></span><h1>GRAYXON · EQUIPO</h1></div><div class="gx-my-team-grid">'+cards.join('')+'</div></div>';
    }catch(error){
      console.warn('Grayxon · Mi equipo:',error);
      root.innerHTML='<div class="gx-my-team-page"><div class="gx-my-team-heading"><span class="gx-my-team-heading-mark"></span><h1>GRAYXON · EQUIPO</h1></div><div class="gx-my-team-grid"><div class="gx-my-team-state">No pudimos cargar los datos de tu equipo. Inténtalo nuevamente.</div><div class="gx-my-team-card gx-my-team-agency"><div class="gx-my-team-avatar"><img src="./assets/grayxon-logo.png" alt=""></div><div class="gx-my-team-copy"><span class="gx-my-team-role">Agencia TikTok LIVE</span><h2>GRAYXON GROUP</h2></div><a class="gx-my-team-whatsapp" href="https://wa.me/573126283007" target="_blank" rel="noopener noreferrer">◉ WhatsApp</a></div></div></div>';
    }
  };
})();