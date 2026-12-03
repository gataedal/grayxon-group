(()=> {
  const client=()=>window.GRAYXON_SUPABASE_CLIENT;
  const $=(root,sel)=>root.querySelector(sel);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const defaultBody=[
    "CONTRATO DE PRESTACIÓN DE SERVICIOS",
    "MANAGER DE CREADORES – TIKTOK LIVE",
    "Fecha: {{FECHA_CONTRATO}}",
    "",
    "Entre los suscritos a saber:",
    "",
    "GRAYXON GROUP S.A.S., sociedad legalmente constituida conforme a las leyes de la República de Colombia, identificada con NIT 901.941.999-8, representada legalmente por Edwar Alejandro Graciano Taborda, identificado con cédula de ciudadanía No. 1.036.957.250, quien para efectos del presente contrato se denominará GRAYXON;",
    "",
    "Y por otra parte:",
    "",
    "{{NOMBRE_COMPLETO}}, identificado(a) con cédula de ciudadanía No. {{DOCUMENTO}}, quien en adelante se denominará EL CONTRATISTA;",
    "",
    "Se celebra el presente Contrato de Prestación de Servicios, el cual se regirá por las siguientes cláusulas:",
    "",
    "PRIMERA — Objeto",
    "",
    "EL CONTRATISTA se obliga a prestar sus servicios a GRAYXON como Manager de creadores de TikTok LIVE, desarrollando actividades de reclutamiento, vinculación, acompañamiento, seguimiento, gestión y fortalecimiento del desempeño de los creadores asignados.",
    "",
    "SEGUNDA — Funciones",
    "",
    "EL CONTRATISTA deberá:",
    "- Vincular un mínimo de cinco (5) nuevos creadores mensuales a GRAYXON, procurando que cumplan los requisitos establecidos por la agencia.",
    "- Realizar el proceso de contacto, orientación y acompañamiento inicial de los nuevos creadores hasta completar su vinculación.",
    "- Gestionar y acompañar de manera continua a los creadores que conformen su equipo.",
    "- Hacer seguimiento al desempeño, actividad y resultados de los creadores asignados.",
    "- Incentivar la participación en dinámicas, eventos y estrategias de la agencia.",
    "- Realizar retroalimentaciones periódicas a los creadores.",
    "- Mantener comunicación activa y continua con su equipo.",
    "- Reportar novedades relevantes a la operación.",
    "- Conservar registro de conversaciones y gestión realizada con los creadores.",
    "- Cumplir los lineamientos operativos definidos por GRAYXON.",
    "- Participar en los procesos de capacitación y formación establecidos.",
    "- Reportar métricas de desempeño de los creadores asignados.",
    "- Cumplir con los sistemas de seguimiento y control definidos por GRAYXON.",
    "",
    "Parágrafo primero — Permanencia de los creadores vinculados: Los creadores que sean vinculados por EL CONTRATISTA y asignados a su equipo permanecerán bajo su gestión y harán parte de este de manera permanente. Su retiro de dicho equipo únicamente podrá realizarse cuando existan causas justificadas que lo hagan necesario, como infracciones a las normas de la plataforma, incumplimientos, sanciones, expulsiones u otras situaciones que ameriten su desvinculación conforme a los lineamientos de GRAYXON.",
    "",
    "Parágrafo segundo: La meta de cinco (5) vinculaciones mensuales corresponde a creadores nuevos efectivamente vinculados a GRAYXON, no únicamente a personas contactadas o prospectos.",
    "",
    "TERCERA — Modalidad",
    "",
    "El servicio será ejecutado de manera remota, mediante el uso de herramientas digitales y canales definidos por GRAYXON.",
    "",
    "CUARTA — Duración",
    "",
    "El presente contrato tendrá una duración indefinida y permanecerá vigente hasta que cualquiera de las partes decida darlo por terminado conforme a lo establecido en este contrato.",
    "",
    "QUINTA — Inducción y capacitación",
    "",
    "EL CONTRATISTA recibirá capacitación inicial y acompañamiento progresivo por parte de GRAYXON, así como acceso a herramientas, archivos y lineamientos necesarios para el desarrollo de sus funciones.",
    "",
    "SEXTA — Honorarios",
    "",
    "EL CONTRATISTA recibirá como compensación el CUARENTA POR CIENTO (40%) del saldo resultante una vez se hayan pagado los valores correspondientes a los creadores y las bonificaciones aplicables, de acuerdo con la operación de los creadores asignados a su gestión.",
    "",
    "Parágrafo:",
    "- El saldo se determinará después de efectuar los pagos a los creadores y las bonificaciones aplicables.",
    "- Del saldo resultante, corresponderá el CUARENTA POR CIENTO (40%) al CONTRATISTA y el SESENTA POR CIENTO (60%) a GRAYXON.",
    "- Los gastos operativos generales de GRAYXON serán asumidos con cargo a la participación del SESENTA POR CIENTO (60%) de la empresa y no se descontarán previamente para calcular la participación del CONTRATISTA.",
    "",
    "SÉPTIMA — Forma de pago",
    "",
    "Los pagos estarán sujetos a:",
    "- La recepción efectiva de ingresos por parte de la empresa.",
    "- La validación de la información operativa y financiera.",
    "",
    "GRAYXON realizará los pagos dentro de los plazos establecidos por la compañía.",
    "",
    "OCTAVA — Seguridad social",
    "",
    "EL CONTRATISTA será responsable de realizar sus aportes a seguridad social como trabajador independiente, conforme a la ley.",
    "",
    "NOVENA — Uso de accesos y herramientas",
    "",
    "GRAYXON podrá otorgar accesos a herramientas como:",
    "- Backstage de TikTok.",
    "- WhatsApp corporativo.",
    "- Sistemas internos.",
    "",
    "EL CONTRATISTA se compromete a:",
    "- Utilizar los accesos exclusivamente para fines de la operación.",
    "- No compartir credenciales.",
    "- No modificar configuraciones sin autorización.",
    "- No hacer uso indebido de la información.",
    "",
    "DÉCIMA — Confidencialidad",
    "",
    "EL CONTRATISTA se compromete a mantener absoluta reserva sobre toda la información de GRAYXON, incluyendo:",
    "- Información de creadores.",
    "- Ingresos.",
    "- Estrategias.",
    "- Estructura operativa.",
    "- Bases de datos.",
    "",
    "",
    "DÉCIMA PRIMERA — Exclusividad y conflicto de intereses",
    "",
    "EL CONTRATISTA no podrá:",
    "- Trabajar con agencias similares sin autorización.",
    "- Prestar servicios a terceros utilizando información de GRAYXON.",
    "- Participar en actividades que representen conflicto de interés.",
    "",
    "DÉCIMA SEGUNDA — Protección de la operación",
    "",
    "EL CONTRATISTA se compromete a:",
    "- No captar creadores de GRAYXON para proyectos externos.",
    "- No redirigir creadores a otras agencias.",
    "- No utilizar información de la empresa para beneficio propio o de terceros.",
    "",
    "Esta obligación se mantiene incluso después de la terminación del contrato.",
    "",
    "DÉCIMA TERCERA — Cláusula penal",
    "",
    "El incumplimiento dará lugar al pago de una suma equivalente a diez (10) salarios mínimos legales mensuales vigentes, sin perjuicio de acciones adicionales.",
    "",
    "DÉCIMA CUARTA — Terminación",
    "",
    "El contrato podrá darse por terminado por cualquiera de las partes mediante notificación escrita con una antelación mínima de cinco (5) días hábiles, salvo casos de incumplimiento grave.",
    "",
    "DÉCIMA QUINTA — Naturaleza del contrato",
    "",
    "El presente contrato es de prestación de servicios y no genera relación laboral.",
    "",
    "DÉCIMA SEXTA — Legislación aplicable",
    "",
    "El contrato se regirá por las leyes de la República de Colombia.",
    "",
    "DÉCIMA SÉPTIMA — Entrega de información y empalme",
    "",
    "EL CONTRATISTA se obliga a:",
    "- Notificar su decisión por escrito.",
    "- Realizar empalme con el nuevo responsable.",
    "- Entregar toda la información de su gestión.",
    "- Garantizar continuidad operativa.",
    "",
    "DÉCIMA OCTAVA — Propiedad de la operación",
    "",
    "Se deja constancia de que:",
    "- Los creadores pertenecen a GRAYXON.",
    "- Las cuentas, accesos y bases de datos son propiedad de la empresa.",
    "- La estructura operativa es de GRAYXON.",
    "",
    "EL CONTRATISTA no tendrá ningún derecho sobre estos activos.",
    "",
    "DÉCIMA NOVENA — Restricción de vinculación con terceros relacionados",
    "",
    "EL CONTRATISTA se obliga a no prestar servicios, directa o indirectamente, a socios, exempleados, aliados o terceros relacionados con GRAYXON cuando implique uso de información o estructura de la empresa.",
    "",
    "Esta restricción se mantendrá durante el contrato y por doce (12) meses posteriores a su terminación.",
    "",
    "El incumplimiento dará lugar a la aplicación de la cláusula penal.",
    "",
    "El contrato entrará en vigor a partir del día {{DIA_INICIO}} de {{MES_INICIO}} de {{ANIO_INICIO}}.",
    "",
    "En constancia se firma el presente contrato en la República de Colombia.",
    "",
    "GRAYXON GROUP S.A.S.",
    "Representante Legal: Edwar Alejandro Graciano Taborda",
    "C.C. 1.036.957.250",
    "",
    "Firma: __________________________________________",
    "",
    "EL CONTRATISTA",
    "Nombre: {{NOMBRE_COMPLETO}}",
    "C.C. {{DOCUMENTO}}",
    "",
    "Firma: __________________________________________",
    "",
    "Correo: gerencia@grayxongroup.com",
    "Teléfono: 301 749 9132"
  ].join('\n');
  let root=null,templates=[],contracts=[],activeTab='new';
  const vars=['NOMBRE_COMPLETO','DOCUMENTO','FECHA_CONTRATO','DIA_INICIO','MES_INICIO','ANIO_INICIO'];
  const styles=`
    .gxc-wrap{display:grid;gap:16px;color:#f3f4f6}.gxc-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.gxc-tabs{display:flex;gap:7px;flex-wrap:wrap}.gxc-tab,.gxc-btn{border:1px solid #343941;border-radius:10px;background:#15181d;color:#e8ebef;padding:10px 13px;font-weight:700;cursor:pointer}.gxc-tab.active,.gxc-btn.primary{background:#e6e7e9;color:#090a0b;border-color:#e6e7e9}.gxc-panel{border:1px solid #30343b;background:#0d0f12;border-radius:15px;padding:17px}.gxc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.gxc-field{display:grid;gap:6px;min-width:0}.gxc-field.full{grid-column:1/-1}.gxc-field label{font-size:12px;color:#aeb5bf}.gxc-field input,.gxc-field select,.gxc-field textarea{width:100%;min-width:0;background:#080a0d;border:1px solid #39404a;border-radius:9px;padding:11px;color:#f5f6f8}.gxc-field textarea{min-height:180px;resize:vertical;line-height:1.5}.gxc-field textarea.gxc-template-body{min-height:430px;font-family:ui-monospace,monospace;font-size:12px}.gxc-muted{color:#9ba3af;font-size:12px;line-height:1.55}.gxc-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:14px}.gxc-list{display:grid;gap:9px}.gxc-row{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px solid #2b3038;border-radius:11px;padding:12px;background:#101318}.gxc-row strong{display:block;font-size:13px}.gxc-row small{display:block;color:#9ba3af;margin-top:4px}.gxc-empty{border:1px dashed #39404a;border-radius:12px;padding:25px;text-align:center;color:#9ba3af}.gxc-status{font-size:10px;border:1px solid #46505c;border-radius:99px;padding:5px 8px;color:#c9d0d9;white-space:nowrap}.gxc-note{padding:11px;border:1px solid #6b552b;background:#1c180f;border-radius:10px;color:#e5d3a4;font-size:12px;line-height:1.5;margin-bottom:12px}
    .gxc-preview-overlay{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.82);padding:20px;overflow:auto;display:flex;justify-content:center;align-items:flex-start}
    .gxc-preview-shell{width:min(100%,920px);margin:auto}
    .gxc-preview-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;color:#fff}
    .gxc-document{background:#fff;color:#191919;box-shadow:0 12px 45px rgba(0,0,0,.35);font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;overflow:hidden}
    .gxc-document-header{min-height:112px;padding:16px 28px;background:radial-gradient(ellipse at 18% 15%,rgba(255,255,255,.1),transparent 42%),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(115deg,#101112,#292a2b 48%,#101112);border-bottom:4px solid #e4b34e;display:flex;align-items:center;justify-content:space-between;gap:16px}
    .gxc-document-header img{display:block;width:min(52%,360px);max-height:78px;object-fit:contain;object-position:left center}
    .gxc-document-nit{color:#eee;font-size:13px;white-space:nowrap}
    .gxc-document-content{padding:34px 56px 42px;overflow-wrap:anywhere}
    .gxc-document .contract-meta{font-size:11px;color:#777;text-align:right;margin-bottom:18px}
    .gxc-document .doc-title{text-align:center;font-size:20px;font-weight:800;margin:0 0 3px}
    .gxc-document .doc-subtitle{text-align:center;font-size:15px;font-weight:700;margin:0 0 22px}
    .gxc-document .clause-heading{font-weight:800;margin:18px 0 7px}
    .gxc-document .paragraph{margin:0 0 9px;text-align:justify}
    .gxc-document .line-gap{height:6px}
    .gxc-document .bullet{display:flex;gap:8px;margin:0 0 6px 16px}
    .gxc-document .bullet span:first-child{font-weight:800}
    .gxc-document .signature-table{width:100%;border-collapse:collapse;margin-top:30px;table-layout:fixed}
    .gxc-document .signature-table td{width:50%;vertical-align:top;padding:0 18px 0 0}
    .gxc-document .signature-table td+td{padding:0 0 0 18px}
    .gxc-document .signature-heading{font-weight:800;margin:0 0 8px}
    .gxc-document .signature-detail{font-size:12px;margin:0 0 5px}
    .gxc-document .signature-line{margin:58px 0 8px;font-size:12px}
    .gxc-document .sig-gap{height:5px}
    .gxc-document-footer{min-height:66px;padding:16px 22px;background:linear-gradient(110deg,#101112,#292a2b 50%,#101112);border-top:4px solid #e4b34e;color:#eee;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px}
    @media(max-width:650px){.gxc-preview-overlay{padding:8px}.gxc-document-header{min-height:82px;padding:12px 14px}.gxc-document-header img{width:54%;max-height:55px}.gxc-document-nit{font-size:10px}.gxc-document-content{padding:22px 18px 28px;font-size:12px}.gxc-document .doc-title{font-size:16px}.gxc-document .doc-subtitle{font-size:12px}.gxc-document .signature-table td{padding-right:8px}.gxc-document .signature-table td+td{padding-left:8px}.gxc-document .signature-line{margin-top:38px;font-size:10px}.gxc-document-footer{font-size:11px;min-height:58px}}
    @media(max-width:650px){.gxc-grid{grid-template-columns:1fr}.gxc-field.full{grid-column:auto}.gxc-row{align-items:flex-start;flex-direction:column}.gxc-actions{justify-content:stretch}.gxc-actions button{flex:1}}`;
  function installStyles(){if(document.getElementById('gxc-styles'))return;const st=document.createElement('style');st.id='gxc-styles';st.textContent=styles;document.head.appendChild(st);}
  function shell(){root.innerHTML=`<div class="gxc-wrap"><div class="gxc-top"><div><h2 style="margin:0 0 5px">Gestión de contratos</h2><div class="gxc-muted">Plantillas, generación de documentos e historial administrativo</div></div><span class="gxc-status">Solo ADMIN</span></div><div class="gxc-tabs"><button class="gxc-tab" data-tab="new">＋ Generar contrato</button><button class="gxc-tab" data-tab="templates">Plantillas</button><button class="gxc-tab" data-tab="history">Historial</button></div><div id="gxc-content"></div></div>`;root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;renderTab()});}
  async function load(){const c=client();if(!c)throw new Error('No está disponible la conexión segura con Supabase.');const [t,h]=await Promise.all([c.from('gx_contract_templates').select('*').order('created_at',{ascending:false}),c.from('gx_contracts').select('*').order('created_at',{ascending:false}).limit(100)]);if(t.error)throw t.error;if(h.error)throw h.error;templates=t.data||[];contracts=h.data||[];}
  function field(name,label,type='text',full=false,required=false,value=''){return `<div class="gxc-field ${full?'full':''}"><label for="gxc-${name}">${label}</label><input id="gxc-${name}" name="${name}" type="${type}" ${required?'required':''} value="${esc(value)}"></div>`;}
  function renderTab(){
    root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===activeTab));
    const host=$ (root,'#gxc-content');
    if(activeTab==='new')host.innerHTML=newContractView();
    if(activeTab==='templates')host.innerHTML=templatesView();
    if(activeTab==='history')host.innerHTML=historyView();
    bindTab();
  }
  function newContractView(){
    const activeTemplates=templates.filter(t=>t.active);
    if(!activeTemplates.length)return `<div class="gxc-empty"><strong>${templates.length?'No hay plantillas activas.':'No hay plantillas creadas todavía.'}</strong><p>${templates.length?'Activa una plantilla desde la pestaña Plantillas para poder generar contratos.':'Primero crea una plantilla en la pestaña Plantillas. Puedes partir de un documento base y personalizarlo.'}</p><button class="gxc-btn primary" data-go-templates>${templates.length?'Gestionar plantillas':'Crear primera plantilla'}</button></div>`;
    return `<div class="gxc-panel"><div class="gxc-note">El contrato se generará y podrás revisarlo directamente aquí en el portal. La generación no equivale a firma electrónica.</div><form id="gxc-new-form"><div class="gxc-grid"><div class="gxc-field full"><label>Plantilla contractual</label><select name="template_id" required>${activeTemplates.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>${field('party_name','Nombre completo','text',false,true)}${field('party_document','Documento de identidad','text',false,true)}${field('party_email','Correo electrónico','email')}${field('party_address','Dirección','text')}${field('cargo','Cargo / servicio')}${field('start_date','Fecha de inicio','date',false,true,today())}${field('end_date','Fecha de finalización (si aplica)','date')}${field('ciudad_firma','Ciudad de firma','text',false,false,'Medellín, Antioquia')}${field('vigencia','Vigencia','text',false,false,'Indefinida, salvo terminación conforme al contrato')}${field('remuneracion','Remuneración y forma de pago','text',true)}<div class="gxc-field full"><label>Obligaciones específicas / condiciones particulares</label><textarea name="obligaciones_especificas" placeholder="Incluye las condiciones particulares de este contrato"></textarea></div><div class="gxc-field full"><label>Texto de la plantilla</label><div class="gxc-muted">Los campos se reemplazan automáticamente. Variables disponibles: ${vars.map(v=>'{{'+v+'}}').join(', ')}</div></div></div><div class="gxc-actions"><button class="gxc-btn primary" type="submit">Generar contrato</button></div></form></div>`;
  }
  function templatesView(){return `<div class="gxc-panel"><h3 style="margin-top:0">Crear o editar plantilla</h3><form id="gxc-template-form"><input type="hidden" name="id"><div class="gxc-grid"><div class="gxc-field"><label>Nombre de la plantilla</label><input name="name" required value="Contrato de prestación de servicios — Manager (base editable)"></div><div class="gxc-field"><label>Descripción</label><input name="description" value="Plantilla inicial editable. Revisar y ajustar contra el contrato aprobado antes de usar."></div><div class="gxc-field full"><label>Contenido contractual</label><textarea class="gxc-template-body" name="body" required placeholder="Escribe aquí el contrato e incluye variables como {{NOMBRE_COMPLETO}} y {{DOCUMENTO}}">${esc(defaultBody)}</textarea></div></div><div class="gxc-actions"><button type="button" class="gxc-btn" data-reset-template>Limpiar</button><button class="gxc-btn primary" type="submit">Guardar plantilla</button></div></form></div><div class="gxc-panel"><h3 style="margin-top:0">Plantillas guardadas</h3><div class="gxc-list">${templates.length?templates.map(t=>`<div class="gxc-row"><div><strong>${esc(t.name)}</strong><small>${esc(t.description||'Sin descripción')} · ${t.active?'Activa':'Inactiva'}</small></div><div class="gxc-actions" style="margin:0"><button class="gxc-btn" data-edit-template="${t.id}">Editar</button><button class="gxc-btn" data-toggle-template="${t.id}">${t.active?'Desactivar':'Activar'}</button></div></div>`).join(''):'<div class="gxc-empty">Aún no hay plantillas.</div>'}</div></div>`;}
  function historyView(){return `<div class="gxc-panel"><h3 style="margin-top:0">Contratos generados</h3><div class="gxc-list">${contracts.length?contracts.map(c=>`<div class="gxc-row"><div><strong>${esc(c.contract_number)} · ${esc(c.party_name)}</strong><small>${esc(c.template_name)} · ${esc(c.party_document)} · ${new Date(c.created_at).toLocaleDateString('es-CO')}</small></div><div class="gxc-actions" style="margin:0"><span class="gxc-status">${esc(c.status)}</span><button class="gxc-btn" data-view-contract="${c.id}">Ver contrato</button>${c.party_email?`<button class="gxc-btn primary" data-send-contract="${c.id}">Enviar por correo</button>`:'<span class="gxc-muted">Sin correo registrado</span>'}</div></div>`).join(''):'<div class="gxc-empty">Todavía no se han generado contratos.</div>'}</div></div>`;}
  function bindTab(){
    $(root,'[data-go-templates]')?.addEventListener('click',()=>{activeTab='templates';renderTab()});
    $(root,'[data-reset-template]')?.addEventListener('click',()=>{$(root,'#gxc-template-form').reset();$(root,'#gxc-template-form [name=id]').value=''});
    $(root,'#gxc-template-form')?.addEventListener('submit',saveTemplate);
    root.querySelectorAll('[data-edit-template]').forEach(b=>b.onclick=()=>editTemplate(b.dataset.editTemplate));
    root.querySelectorAll('[data-toggle-template]').forEach(b=>b.onclick=()=>toggleTemplate(b.dataset.toggleTemplate));
    $(root,'#gxc-new-form')?.addEventListener('submit',generateContract);
    root.querySelectorAll('[data-view-contract]').forEach(b=>b.onclick=()=>showSavedContract(b.dataset.viewContract));
    root.querySelectorAll('[data-send-contract]').forEach(b=>b.onclick=()=>sendContractEmail(b.dataset.sendContract));
  }
  async function saveTemplate(e){e.preventDefault();const f=new FormData(e.currentTarget),id=f.get('id');const payload={name:f.get('name').trim(),description:f.get('description').trim()||null,body:f.get('body'),updated_at:new Date().toISOString()};const q=id?client().from('gx_contract_templates').update(payload).eq('id',id):client().from('gx_contract_templates').insert(payload);const {error}=await q;if(error)return alert(error.message);await refresh();alert('Plantilla guardada correctamente.');}
  function editTemplate(id){const t=templates.find(x=>x.id===id);if(!t)return;const f=$(root,'#gxc-template-form');for(const k of ['id','name','description','body'])f.elements[k].value=t[k]||'';f.scrollIntoView({behavior:'smooth',block:'start'});}
  async function toggleTemplate(id){const t=templates.find(x=>x.id===id);if(!t)return;const {error}=await client().from('gx_contract_templates').update({active:!t.active,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert(error.message);await refresh();}
  async function generateContract(e){
    e.preventDefault();
    const f=new FormData(e.currentTarget),template=templates.find(t=>t.id===f.get('template_id'));
    if(!template)return alert('Selecciona una plantilla activa.');
    const startDate=new Date(String(f.get('start_date'))+'T12:00:00');
    const values={NOMBRE_COMPLETO:f.get('party_name'),DOCUMENTO:f.get('party_document'),FECHA_CONTRATO:new Date().toLocaleDateString('es-CO'),DIA_INICIO:startDate.toLocaleDateString('es-CO',{day:'2-digit'}),MES_INICIO:startDate.toLocaleDateString('es-CO',{month:'long'}),ANIO_INICIO:startDate.toLocaleDateString('es-CO',{year:'numeric'})};
    let rendered=template.body;
    for(const [k,v] of Object.entries(values))rendered=rendered.replaceAll('{{'+k+'}}',String(v||'').trim());
    const contractNumber='GX-'+new Date().getFullYear()+'-'+Date.now().toString().slice(-7);
    const payload={template_id:template.id,template_name:template.name,contract_number:contractNumber,party_name:String(f.get('party_name')).trim(),party_document:String(f.get('party_document')).trim(),party_email:String(f.get('party_email')||'').trim()||null,party_address:String(f.get('party_address')||'').trim()||null,start_date:f.get('start_date')||null,end_date:f.get('end_date')||null,variables:values,rendered_body:rendered,status:'generated'};
    const submit=e.currentTarget.querySelector('button[type="submit"]');
    if(submit)submit.disabled=true;
    try{
      const {data,error}=await client().from('gx_contracts').insert(payload).select('*').single();
      if(error)throw error;
      await load();
      activeTab='history';
      renderTab();
      showContractPreview(data);
    }catch(error){alert('No fue posible generar el contrato: '+(error.message||'Error desconocido'));}
    finally{if(submit)submit.disabled=false;}
  }
  async function sendContractEmail(id){
    const c=contracts.find(x=>x.id===id);
    if(!c?.party_email)return alert('Este contrato no tiene un correo de destinatario.');
    if(!confirm('¿Enviar el contrato '+c.contract_number+' a '+c.party_email+' desde gerencia@grayxongroup.com?'))return;
    const buttons=[...root.querySelectorAll('[data-send-contract]')];
    buttons.forEach(b=>b.disabled=true);
    try{
      const {data,error}=await client().functions.invoke('send-contract-email',{body:{contract_id:id}});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      await refresh();
      alert([data?.message||'Contrato enviado correctamente.',data?.warning].filter(Boolean).join('\n'));
    }catch(error){alert('No fue posible enviar el contrato: '+(error.message||'Error desconocido'));}
    finally{buttons.forEach(b=>b.disabled=false);}
  }
  function showSavedContract(id){const c=contracts.find(x=>x.id===id);if(c)showContractPreview(c);}
  function showContractPreview(c){
    root.querySelector('.gxc-preview-overlay')?.remove();
    const overlay=document.createElement('div');
    overlay.className='gxc-preview-overlay';
    overlay.innerHTML=`<div class="gxc-preview-shell"><div class="gxc-preview-toolbar"><div><strong>Vista previa del contrato</strong><div class="gxc-muted">${esc(c.contract_number)} · ${esc(c.party_name)}</div></div><button type="button" class="gxc-btn" data-close-preview>Cerrar</button></div><article class="gxc-document"><header class="gxc-document-header"><img src="${window.location.origin}/assets/grayxon-logo.png" alt="Grayxon Group"><div class="gxc-document-nit">NIT 901.941.999-8</div></header><main class="gxc-document-content"><div class="contract-meta">Documento: ${esc(c.contract_number)} · Generado: ${new Date(c.created_at||Date.now()).toLocaleDateString('es-CO')}</div>${formatContractBody(c.rendered_body)}</main><footer class="gxc-document-footer">Correo: gerencia@grayxongroup.com&nbsp;&nbsp; | &nbsp;&nbsp;Tel: 301 749 9132</footer></article></div>`;
    root.appendChild(overlay);
    overlay.querySelector('[data-close-preview]').onclick=()=>overlay.remove();
    overlay.addEventListener('click',event=>{if(event.target===overlay)overlay.remove();});
    const closeOnEscape=event=>{if(event.key==='Escape'){overlay.remove();document.removeEventListener('keydown',closeOnEscape);}};
    document.addEventListener('keydown',closeOnEscape);
  }
  function formatContractBody(text){
    const lines=String(text||'').split(/\r?\n/);
    const signatureAt=lines.findIndex(line=>line.trim()==='GRAYXON GROUP S.A.S.');
    const bodyLines=signatureAt>=0?lines.slice(0,signatureAt):lines;
    const signatures=signatureAt>=0?lines.slice(signatureAt).filter(line=>!/^\s*(Correo|Teléfono):/i.test(line)):[];
    const renderLine=(line,index)=>{
      const value=line.trim();
      if(!value)return '<div class="line-gap" aria-hidden="true"></div>';
      if(index===0)return '<div class="doc-title">'+esc(value)+'</div>';
      if(index===1)return '<div class="doc-subtitle">'+esc(value)+'</div>';
      if(/^(PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/.test(value)||/^DÉCIMA (PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|OCTAVA|NOVENA|DÉCIMA)( —|$)/.test(value))return '<div class="clause-heading">'+esc(value)+'</div>';
      if(value.startsWith('Parágrafo'))return '<p class="paragraph"><strong>'+esc(value.split(':')[0])+(value.includes(':')?':':'')+'</strong>'+esc(value.includes(':')?value.slice(value.indexOf(':')+1):'')+'</p>';
      if(value.startsWith('- '))return '<div class="bullet"><span>•</span><span>'+esc(value.slice(2))+'</span></div>';
      return '<p class="paragraph">'+esc(value)+'</p>';
    };
    let html=bodyLines.map(renderLine).join('');
    if(signatures.length){
      const marker=signatures.indexOf('EL CONTRATISTA');
      const left=marker>=0?signatures.slice(0,marker):signatures;
      const right=marker>=0?signatures.slice(marker):[];
      const renderSignature=arr=>arr.map(line=>{
        const v=line.trim();if(!v)return '<div class="sig-gap"></div>';
        if(v==='GRAYXON GROUP S.A.S.'||v==='EL CONTRATISTA')return '<div class="signature-heading">'+esc(v)+'</div>';
        if(v.startsWith('Firma:'))return '<div class="signature-line">'+esc(v)+'</div>';
        return '<div class="signature-detail">'+esc(v)+'</div>';
      }).join('');
      html+='<table class="signature-table"><tr><td>'+renderSignature(left)+'</td><td>'+renderSignature(right)+'</td></tr></table>';
    }
    return html;
  }
  function printContract(c,existingWindow=null){
    const w=existingWindow||window.open('','_blank');
    if(!w)return alert('El navegador bloqueó la ventana. Permite ventanas emergentes para generar el documento.');
    const date=esc(c.variables?.FECHA_CONTRATO||new Date(c.created_at||Date.now()).toLocaleDateString('es-CO'));
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.contract_number)}</title><style>
      @page{size:letter;margin:29mm 17mm 24mm}
      *{box-sizing:border-box}
      html,body{margin:0;padding:0;background:#fff}
      body{font-family:Arial,Helvetica,sans-serif;color:#191919;font-size:9.5pt;line-height:1.42}
      .page-header{position:fixed;top:-29mm;left:-17mm;right:-17mm;height:23mm;background-color:#171819;background-image:radial-gradient(ellipse at 18% 15%,rgba(255,255,255,.10),transparent 42%),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(115deg,#101112 0%,#292a2b 48%,#101112 100%);overflow:hidden}
      .page-header img{position:absolute;left:6mm;top:1mm;width:89mm;height:20mm;object-fit:contain;object-position:left center;z-index:1}
      .page-header .nit{position:absolute;right:6mm;top:11mm;color:#e1e1e1;font-size:10pt;letter-spacing:.2px;z-index:1}
      .page-header:after{content:'';position:absolute;left:0;right:0;bottom:0;height:.8mm;background:#e4b34e}
      .page-date{display:none}
      .page-footer{position:fixed;bottom:-24mm;left:-17mm;right:-17mm;height:17mm;background-color:#171819;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(110deg,#101112,#292a2b 50%,#101112);border-top:.8mm solid #e4b34e;color:#e2e2e2;display:flex;align-items:center;justify-content:center;font-size:9pt;letter-spacing:.1px}
      .content{overflow-wrap:anywhere;font-size:9.5pt;line-height:1.42}
      .doc-title{text-align:center;font-size:15pt;font-weight:800;letter-spacing:.2px;margin:0 0 1.5mm}
      .doc-subtitle{text-align:center;font-size:10.5pt;font-weight:700;margin:0 0 5mm}
      .clause-heading{font-weight:800;margin:3.6mm 0 1.3mm;break-after:avoid;page-break-after:avoid}
      .paragraph{margin:0 0 1.7mm;text-align:justify;orphans:3;widows:3}
      .line-gap{height:1mm}
      .bullet{display:flex;gap:6px;margin:0 0 1.2mm 4mm;break-inside:avoid;page-break-inside:avoid}
      .bullet span:first-child{font-weight:800}
      .signature-table{width:100%;border-collapse:collapse;margin-top:7mm;table-layout:fixed;break-inside:avoid;page-break-inside:avoid}
      .signature-table td{width:50%;vertical-align:top;padding:0 5mm 0 0}
      .signature-table td+td{padding:0 0 0 5mm}
      .signature-heading{font-weight:800;margin:0 0 2mm}
      .signature-detail{font-size:8.5pt;margin:0 0 1mm}
      .signature-line{margin:15mm 0 2mm;font-size:8.5pt;white-space:normal}
      .sig-gap{height:1mm}
      .contract-meta{font-size:8pt;color:#777;text-align:right;margin-bottom:3mm}
      .page-number{position:fixed;bottom:-21mm;right:0;font-size:7.5pt;color:#ddd}
      .page-number:after{content:'Página ' counter(page)}
      @media screen{
        body{width:215.9mm;min-height:279.4mm;margin:0 auto;padding:29mm 17mm 24mm;box-shadow:0 0 14px #999;position:relative}
        .page-header{top:0;left:0;right:0;height:23mm}
        .page-footer{bottom:0;left:0;right:0}
        .content{min-height:226mm;padding-top:1mm}
      }
      @media print{.content{orphans:3;widows:3}}
      </style></head><body><header class="page-header"><img src="${window.location.origin}/assets/grayxon-logo.png" alt="Grayxon Group"><div class="nit">NIT 901.941.999-8</div></header><main><div class="contract-meta">Documento: ${esc(c.contract_number)} · Generado: ${new Date(c.created_at||Date.now()).toLocaleDateString('es-CO')}</div><div class="content">${formatContractBody(c.rendered_body)}</div></main><footer class="page-footer">Correo: gerencia@grayxongroup.com&nbsp;&nbsp; | &nbsp;&nbsp;Tel: 301 749 9132</footer><div class="page-number"></div><script>window.onload=()=>{const logo=document.querySelector('.page-header img');const ready=logo?.decode?logo.decode().catch(()=>{}):Promise.resolve();ready.then(()=>setTimeout(()=>window.print(),500));};<\/script></body></html>`);
    w.document.close();
  }
  async function refresh(){try{await load();renderTab()}catch(e){root.innerHTML='<div class="gxc-empty">No fue posible cargar los contratos: '+esc(e.message)+'</div>';}}
  async function mount(){root=document.getElementById('gxContractsModule');if(!root)return;installStyles();root.innerHTML='<div class="gxc-empty">Cargando módulo de contratos…</div>';try{await load();shell();renderTab()}catch(e){root.innerHTML='<div class="gxc-empty">No fue posible cargar el módulo. Verifica que la migración de contratos esté instalada en Supabase. <br><small>'+esc(e.message)+'</small></div>';}}
  window.GXContracts={mount};
})();